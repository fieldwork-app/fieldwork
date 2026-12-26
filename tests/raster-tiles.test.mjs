import test from 'node:test';
import assert from 'node:assert/strict';
import {writeArrayBuffer} from 'geotiff';
import {inspectRaster,readRasterWindow} from '../build/raster.js';
import {planTiles,readTiles,reachesArea,tilesSentence,tileMapLabels,uncoveredCells,uncoveredSentence} from '../build/raster-tiles.js';
globalThis.FileReader??=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onload({target:this});},error=>{this.error=error;this.onerror(error);});}};

/** TILES LAID SIDE BY SIDE (Raster input 0.19.0, 2026-12-12). Four tiles of one degree, 4 by 4 cells each, named as
 *  DeltaDTM names them, by the south-west corner; a cell's value says which tile and which cell it is, and -9999 is no
 *  data, as in DeltaDTM. */
const tile=(west,north,{cell=0.25,offset=0,value=(c,r)=>west*100+north*10+r*4+c+0.5,blank=[]}={})=>{
  const n=Math.round(1/cell),cells=new Float32Array(n*n);
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)cells[r*n+c]=blank.includes(r*n+c)?-9999:value(c,r);
  return new Blob([writeArrayBuffer(cells,{width:n,height:n,BitsPerSample:[32],SampleFormat:[3],SamplesPerPixel:[1],PhotometricInterpretation:1,
    ModelPixelScale:[cell,cell,0],ModelTiepoint:[0,0,0,west+offset,north,0],GeographicTypeGeoKey:4326,GTModelTypeGeoKey:2,GTRasterTypeGeoKey:1,
    GDAL_NODATA:'-9999'})]);
};
const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
const opened=async blobs=>Promise.all(Object.entries(blobs).map(async([name,blob])=>({name,blob,metadata:await inspectRaster(blob)})));
const reader=files=>async(i,window)=>(await readRasterWindow(files[i].blob,files[i].metadata,window)).values;

test('a study area across a tile edge is read from both tiles, cell for cell, and nothing else',async()=>{
  const files=await opened({'N14E120.tif':tile(120,15,{blank:[6]}),'N14E121.tif':tile(121,15),'N13E120.tif':tile(120,14),'N13E121.tif':tile(121,14)});
  // Manila's shape: across the meridian at 121, inside 14 to 15.
  const area=box(120.6,14.3,121.4,14.9);
  const reaching=files.filter(f=>reachesArea(f.metadata,area));
  assert.deepEqual(reaching.map(f=>f.name),['N14E120.tif','N14E121.tif']);
  const plan=planTiles(reaching,area);
  assert.deepEqual([plan.metadata.width,plan.metadata.height],[4,3],'columns 120.5 to 121.5, rows 15 to 14.25');
  assert.deepEqual(plan.metadata.origin,[120.5,15]);
  assert.deepEqual(plan.metadata.bounds,[120.5,14.25,121.5,15]);
  assert.equal(plan.parts.length,2);
  const {values,counts}=await readTiles(plan,reader(reaching));
  const expected=[];
  for(let r=0;r<3;r++)for(const [west,c] of [[120,2],[120,3],[121,0],[121,1]])expected.push(west===120&&r*4+c===6?NaN:west*100+150+r*4+c+0.5);
  assert.deepEqual([...values],expected);
  assert.equal(counts.noData,1,'the one -9999 cell, and no other');
  assert.equal(counts.files,2);
  assert.match(tilesSentence(reaching.map(f=>f.name),plan,counts),/^2 files laid side by side \(N14E120\.tif, N14E121\.tif\): 4 by 3 cells, 1 with no value\.$/);
});

test('a padding of one cell reaches into the next tile, and the window stays within the files',async()=>{
  const files=await opened({'a.tif':tile(120,15),'b.tif':tile(121,15)});
  const area=box(120.8,14.3,120.95,14.9),plan=planTiles(files,area,1);
  assert.deepEqual(plan.metadata.bounds,[120.5,14,121.25,15]);
  const alone=await opened({'a.tif':tile(120,15)});
  assert.deepEqual(planTiles(alone,box(120.8,13.5,121.5,14.9)).metadata.bounds,[120.75,14,121,15],'an area past the files is read where they reach');
});

test('two files giving a cell different values are counted; no data never covers a value',async()=>{
  const files=await opened({'first.tif':tile(120,15,{value:()=>1}),'second.tif':tile(120,15,{value:()=>2,blank:[0]})});
  const plan=planTiles(files,box(120.1,14.1,120.9,14.9)),{values,counts}=await readTiles(plan,reader(files));
  assert.equal(values[0],1,'the second file had no data there');
  assert.equal(values[1],2,'otherwise the later file');
  assert.equal(counts.twice,15);assert.equal(counts.differing,15);
  assert.match(tilesSentence(files.map(f=>f.name),plan,counts),/15 cells were given different values by two files; the later file's is kept\./);
});

test('files that would need resampling stop, naming both',async()=>{
  const coarse=await opened({'fine.tif':tile(120,15),'coarse.tif':tile(121,15,{cell:0.5})});
  assert.throws(()=>planTiles(coarse,box(120.5,14.5,121.5,14.9)),/coarse\.tif has cells of 0\.5 by 0\.5 degrees, fine\.tif of 0\.25 by 0\.25 degrees\. .*resampling/);
  const offset=await opened({'on.tif':tile(120,15),'off.tif':tile(121,15,{offset:0.1})});
  assert.throws(()=>planTiles(offset,box(120.5,14.5,121.5,14.9)),/off\.tif's cells are offset from on\.tif's by part of a cell/);
  const away=await opened({'away.tif':tile(130,15)});
  assert.throws(()=>planTiles(away,box(120.5,14.5,121.5,14.9)),/None of the chosen files reaches the study area/);
});

/** EACH FILE'S NAME ON THE MAP (the practitioner, 2026-12-12: the tiles should carry the filename, to map name to tile).
 *  The whole name where it fits; else the name without what every shown name shares, cut at a separator; else its place
 *  in the list; nothing where not even that fits. */
test('a file is labelled on the map by its name, its own part of the name, or its place in the list',()=>{
  const names=['DeltaDTM_v1_1_N14E120.tif','DeltaDTM_v1_1_N14E121.tif','DeltaDTM_v1_1_N13E120.tif'];
  const wide=tileMapLabels(names,names.map(()=>({w:400,h:200})));
  assert.deepEqual(wide,{labels:names,prefix:'',suffix:'',numbered:false});
  const mid=tileMapLabels(names,names.map(()=>({w:120,h:120})));
  assert.deepEqual(mid,{labels:['N14E120','N14E121','N13E120'],prefix:'DeltaDTM_v1_1_',suffix:'.tif',numbered:false});
  const small=tileMapLabels(names,[{w:120,h:120},{w:30,h:30},{w:5,h:5}]);
  assert.deepEqual(small,{labels:['N14E120','2',''],prefix:'DeltaDTM_v1_1_',suffix:'.tif',numbered:true});
  // A shared part is cut at a separator: N14E12 is not taken as shared by N14E120 and N14E121.
  assert.deepEqual(tileMapLabels(names.slice(0,2),[{w:120,h:120},{w:120,h:120}]).labels,['N14E120','N14E121']);
  // One file: nothing is shared, so a name too long is numbered.
  assert.deepEqual(tileMapLabels(['DeltaDTM_v1_1_N14E120.tif'],[{w:60,h:60}]),{labels:['1'],prefix:'',suffix:'',numbered:true});
});

/** GEMINI'S REVIEW OF PR #45 (2026-12-13), findings 2, 5 and 7. */
const arcsecond=(west,north)=>({name:`N${north-1}E${west}.tif`,metadata:{origin:[west,north],resolution:[1/3600,-1/3600],width:3600,height:3600,
  bounds:[west,north-1,west+1,north],blockWidth:256,blockHeight:256,bytesPerPixel:4,sampleFormat:3,bits:32,noData:-9999,gdal:null,band:null,geoKeys:{}}});
test('two files with the study area in the gap between them stop, as files that do not reach it stop',()=>{
  assert.throws(()=>planTiles([arcsecond(120,15),arcsecond(122,15)],box(121.2,14.2,121.8,14.8)),/None of the chosen files reaches the study area/);
});
test('the window over one-arcsecond tiles is the cells the area covers, the rounding of a degree in floating point aside',()=>{
  // (120.3 − 120) × 3600 is 1079.9999999999898 in floating point: the window took column 1079, outside the area, as
  // rasterio's window rounded by the lab (check 68) does not.
  const plan=planTiles([arcsecond(120,15),arcsecond(121,15)],box(120.3,14.3,121.7,14.7));
  assert.deepEqual(plan.window,[1080,1080,6120,2520]);
});
test('a window part of which lies in none of the chosen files says how many cells have no file',()=>{
  const plan=planTiles([arcsecond(120,15),arcsecond(122,15)],box(120.9,14.5,122.1,14.6));
  assert.equal(uncoveredCells(plan),3600*360,'the degree between the two files, 360 rows of it');
  assert.match(uncoveredSentence(plan),/^1,296,000 cells of the window lie in none of the chosen files, so they have no values\.$/);
  assert.equal(uncoveredCells(planTiles([arcsecond(120,15),arcsecond(121,15)],box(120.9,14.5,121.1,14.6))),0);
});

test('files in two UTM zones are not laid side by side (gis-2)',()=>{
  const m=(crs,x)=>({crs,width:4,height:4,origin:[x,1620000],resolution:[20,-20],bounds:[x,1619920,x+80,1620000]});
  assert.throws(()=>planTiles([{name:'51.tif',metadata:m('EPSG:32651',280000)},{name:'52.tif',metadata:m('EPSG:32652',280080)}],box(121,14.6,121.01,14.61)),
    /52\.tif is in EPSG:32652, 51\.tif in EPSG:32651\. .*resampling, which is not built/);
});
