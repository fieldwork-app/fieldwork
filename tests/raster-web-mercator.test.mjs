import test from 'node:test';
import assert from 'node:assert/strict';
import {writeArrayBuffer} from 'geotiff';
import {inspectRaster,readRasterWindow,openStripReader} from '../build/raster.js';
import {planTiles,readTiles} from '../build/raster-tiles.js';
globalThis.FileReader??=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onload({target:this});},error=>{this.error=error;this.onerror(error);});}};

/** RASTER INPUT READS WEB MERCATOR (0.10.0, the practitioner, 2026-12-15: "Raster reprojects"). A small Mercator grid over
 *  Manila, 30 m cells, each cell's value its own row and column (row * 1000 + column), so a cell read back says where
 *  in the file it came from. CHMv2's tiles are 1.19 m cells in this coordinate system. */
const R=6378137,latitudeOf=y=>(2*Math.atan(Math.exp(y/R))-Math.PI/2)*180/Math.PI,yOf=lat=>R*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const mercator=({x0=120.98*Math.PI/180*R,y0=yOf(14.62),cell=30,width=40,height=60,firstRow=0,keys={}}={})=>{
  const cells=new Float32Array(width*height);
  for(let r=0;r<height;r++)for(let c=0;c<width;c++)cells[r*width+c]=(r+firstRow)*1000+c;
  return new Blob([writeArrayBuffer(cells,{width,height,BitsPerSample:[32],SampleFormat:[3],SamplesPerPixel:[1],PhotometricInterpretation:1,
    ModelPixelScale:[cell,cell,0],ModelTiepoint:[0,0,0,x0,y0-firstRow*cell,0],GTModelTypeGeoKey:1,ProjectedCSTypeGeoKey:3857,GTRasterTypeGeoKey:1,...keys})]);
};
const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});

test('a Web Mercator GeoTIFF is read onto square cells of latitude and longitude, as wide as its columns',async()=>{
  const m=await inspectRaster(mercator());
  assert.equal(m.crs,'EPSG:4326');
  assert.equal(m.sourceProjection.crs,'EPSG:3857');
  assert.equal(m.width,40,'one column of longitude for each column of the file');
  const degrees=30/R*180/Math.PI;
  assert.ok(Math.abs(m.resolution[0]-degrees)<1e-15&&m.resolution[1]===-m.resolution[0],'square in degrees');
  assert.ok(Math.abs(m.origin[0]-120.98)<1e-12,'the first column starts where the file does');
  // Rows counted from the equator: the grid's north edge is a whole number of cells from it.
  const fromEquator=m.origin[1]/degrees;assert.ok(Math.abs(fromEquator-Math.round(fromEquator))<1e-6);
  // A Mercator row at 14.6° is cos(14.6°) of a square cell: fewer rows on the new grid than the file has.
  assert.ok(m.height<60&&m.height>=Math.floor(60*Math.cos(14.6*Math.PI/180))-1,`${m.height} rows`);
});

test('each cell is the file\'s cell under its centre: the same column, the row whose span holds the centre\'s latitude',async()=>{
  const blob=mercator(),m=await inspectRaster(blob),cell=30,y0=yOf(14.62);
  const {values}=await readRasterWindow(blob,m,[0,0,m.width,m.height]);
  assert.equal(values.length,m.width*m.height);
  let rowsTaken=new Set();
  for(let r=0;r<m.height;r++){
    const centre=m.origin[1]+(r+0.5)*m.resolution[1];
    for(let c=0;c<m.width;c++){
      const v=values[r*m.width+c],row=Math.floor(v/1000),column=v-row*1000;
      assert.equal(column,c);
      // The file's row `row` spans these latitudes; the cell's centre is inside them.
      const north=latitudeOf(y0-row*cell),south=latitudeOf(y0-(row+1)*cell);
      assert.ok(centre<=north+1e-12&&centre>=south-1e-12,`row ${r}: centre ${centre} in file row ${row}, ${south} to ${north}`);
      rowsTaken.add(row);
    }
  }
  assert.ok(rowsTaken.size===m.height,'no row of the file taken twice');
});

test('a window, and a read in strips, give the cells the whole read gives',async()=>{
  const blob=mercator(),m=await inspectRaster(blob);
  const whole=(await readRasterWindow(blob,m,[0,0,m.width,m.height])).values;
  const window=[5,7,30,41],part=(await readRasterWindow(blob,m,window)).values,w=window[2]-window[0];
  for(let r=window[1];r<window[3];r++)for(let c=window[0];c<window[2];c++)
    assert.equal(part[(r-window[1])*w+c-window[0]],whole[r*m.width+c]);
  const reader=await openStripReader(blob,undefined,m);
  try{const strip=await reader.read([0,10,m.width,20]);
    for(let i=0;i<strip.length;i++)assert.equal(strip[i],whole[10*m.width+i]);}
  finally{reader.free();}
});

test('two Mercator tiles one above the other lie side by side, and read as the one file they were cut from',async()=>{
  const whole=mercator({height:60}),top=mercator({height:30}),bottom=mercator({height:30,firstRow:30});
  const [mw,mt,mb]=await Promise.all([whole,top,bottom].map(b=>inspectRaster(b)));
  const area=box(120.981,14.5,120.988,14.619);
  const files=[{name:'top.tif',blob:top,metadata:mt},{name:'bottom.tif',blob:bottom,metadata:mb}];
  const plan=planTiles(files,area);
  const {values}=await readTiles(plan,async(i,w)=>(await readRasterWindow(files[i].blob,files[i].metadata,w)).values);
  const one=planTiles([{name:'whole.tif',blob:whole,metadata:mw}],area);
  assert.deepEqual([plan.metadata.width,plan.metadata.height,...plan.metadata.origin],[one.metadata.width,one.metadata.height,...one.metadata.origin]);
  const {values:expected}=await readTiles(one,async(_i,w)=>(await readRasterWindow(whole,mw,w)).values);
  assert.deepEqual([...values],[...expected]);
});

// WGS84 UTM is read since gis-2 (2026-12-25), so the projection refused here is ETRS89 LAEA, which needs a datum shift.
test('another projected coordinate system is still refused, and the message names the ones it reads',async()=>{
  await assert.rejects(inspectRaster(mercator({keys:{ProjectedCSTypeGeoKey:3035}})),/WGS84 \(EPSG:4326\), WGS84 UTM \(EPSG:32601 to 32660 and 32701 to 32760\) or Web Mercator \(EPSG:3857\)/);
});

/** A FILE THAT DOES NOT SAY HOW ITS TIE POINT IS REGISTERED SAYS SO (PR #60 review, 2026-12-16). The refusal for a
 *  Mercator file at grid nodes ran before the one for a file that states no registration at all, so a GeoTIFF missing
 *  GTRasterTypeGeoKey was told it places its values at grid nodes -- which it never said. */
test('a Web Mercator GeoTIFF with no raster type is refused for what it does not say',async()=>{
  await assert.rejects(()=>inspectRaster(mercator({keys:{GTRasterTypeGeoKey:undefined}})),
    /does not say whether its tie point is a cell centre or a cell corner/);
  // The file that does say, and says grid nodes, is still refused for that.
  await assert.rejects(()=>inspectRaster(mercator({keys:{GTRasterTypeGeoKey:2}})),/places its values at grid nodes/);
});

/** A SEAM BETWEEN TWO TILES READS AS THE WHOLE FILE DOES (PR #60 review, 2026-12-16).
 *
 *  A row of the grid is kept by the file whose rows its centre falls in. Where a seam between two Mercator tiles lands
 *  exactly on a lattice centre, that centre sits on the northern tile's south edge: it was kept by the northern tile,
 *  whose own read then has nowhere to take it from and clamps it back to its last row, while the unsplit file takes it
 *  from the first row below the seam. Every cell of that row differed between a tiled read and an untiled one. */
test('a lattice centre on the seam of two tiles is read from the same file row as it is unsplit',async()=>{
  const cellM=30,cell=cellM/R*180/Math.PI;
  // A lattice centre near 14.6° N, and the Mercator y where it sits; the seam is put exactly there.
  const j=Math.round(14.6/cell-0.5),lat=(j+0.5)*cell,ySeam=yOf(lat);
  const above=20,below=20;
  const y0=ySeam+above*cellM;
  const whole=mercator({y0,cell:cellM,width:4,height:above+below});
  const north=mercator({y0,cell:cellM,width:4,height:above});
  const south=mercator({y0,cell:cellM,width:4,height:below,firstRow:above});// the builder puts the tie point at the seam

  const read=async blob=>{const m=await inspectRaster(blob);
    const g=await readRasterWindow(blob,m,[0,0,m.width,m.height]);
    return Array.from({length:m.height},(_,r)=>[Math.round((m.origin[1]-(r+0.5)*cell)/cell*1e6)/1e6,g.values[r*m.width]]);};

  const one=new Map((await read(whole)).map(([k,v])=>[k,v]));
  const tiled=[...await read(north),...await read(south)];
  for(const [latitude,value] of tiled){
    assert.ok(one.has(latitude),`the tiles keep a row at ${latitude} that the whole file does not`);
    assert.equal(value,one.get(latitude),`the row at ${latitude} came from a different row of the file`);
  }
  // And no row is kept twice or lost: the tiles together hold exactly the whole file's rows.
  assert.equal(tiled.length,one.size);
});
