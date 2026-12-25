import test from 'node:test';
import assert from 'node:assert/strict';
import proj4 from 'proj4';
import {writeArrayBuffer} from 'geotiff';
import {inspectRaster,readRasterWindow,rasterWindow,rasterOverhang,clipRaster,writeGeoTiff,encodeRaster} from '../build/raster.js';
import {sampleRasters} from '../build/sample-raster.js';
import {areaTotals,areaTotalsReceipt} from '../build/raster-areas.js';
import {gridLonLatBounds,boundaryInGrid,EDGE_TOLERANCE_M} from '../build/raster-crs.js';

/** gis-2 (decided 2026-12-25: every raster step reads a UTM raster). A WGS84 UTM GeoTIFF is read in its own grid, its
 *  cells never resampled; points and outlines are taken into the grid. A 100 by 100 grid of 10 m cells in zone 36 north,
 *  from easting 500,000 (the zone's central meridian, 33° E) and northing 11,000 (about 0.1° N); each cell holds
 *  row * 100 + column. The test's own proj4 says where a cell lies, as the lab will with pyproj. */
const CRS='EPSG:32636',utm=proj4('EPSG:4326','+proj=utm +zone=36 +datum=WGS84 +units=m +no_defs');
const W=100,H=100,origin=[500000,11000],resolution=[10,-10];
const cells=new Float32Array(W*H).map((_,i)=>Math.floor(i/W)*100+i%W);
const bytes=()=>writeGeoTiff(cells,W,H,origin,resolution,'utm test',CRS);
const lonLat=(x,y)=>utm.inverse([x,y]);
// A square in the grid, cells x 500,200-500,300 and y 10,500-10,600 (columns 20-29, rows 40-49), its corners in degrees.
const square=(x0,y0,x1,y1)=>({type:'Polygon',coordinates:[[lonLat(x0,y0),lonLat(x1,y0),lonLat(x1,y1),lonLat(x0,y1),lonLat(x0,y0)]]});
const params={label:'Totals',attribute:'total',valueUnit:'',over:'areas'};

test('a UTM GeoTIFF is read in its own grid: its CRS, origin and cell size in metres',async()=>{
  const m=await inspectRaster(new Blob([bytes()]));
  assert.equal(m.crs,CRS);
  assert.deepEqual(m.origin,origin);assert.deepEqual(m.resolution,resolution);
  assert.deepEqual(m.bounds,[500000,10000,501000,11000]);
  const r=await readRasterWindow(new Blob([bytes()]),m,[0,0,W,H]);
  assert.equal(r.values[0],0);assert.equal(r.values[W*H-1],9999);
});

test('a projected CRS other than WGS84 UTM is still refused, by name',async()=>{
  const other=writeArrayBuffer(new Float64Array([0]),{width:1,height:1,BitsPerSample:[64],SampleFormat:[3],ModelPixelScale:[10,10,0],
    ModelTiepoint:[0,0,0,4321000,3210000,0],GTModelTypeGeoKey:1,GTRasterTypeGeoKey:1,ProjectedCSTypeGeoKey:3035});
  await assert.rejects(()=>inspectRaster(new Blob([other])),/WGS84 UTM/);
});

test('its longitude and latitude box holds every corner of the grid',async()=>{
  const m=await inspectRaster(new Blob([bytes()]));
  const [w,s,e,n]=gridLonLatBounds(m);
  for(const [x,y] of [[500000,10000],[501000,10000],[501000,11000],[500000,11000]]){
    const [lon,lat]=lonLat(x,y);assert.ok(lon>=w-1e-12&&lon<=e+1e-12&&lat>=s-1e-12&&lat<=n+1e-12,`${lon}, ${lat}`);
  }
  assert.ok(w>=33-1e-9&&e<33.01&&s>0.09&&n<0.1);
});

test('a point is sampled in the cell its easting and northing fall in',async()=>{
  const m=await inspectRaster(new Blob([bytes()])),grid={metadata:m,values:cells};
  // Cell (row 0, column 50) at its centre; cell (row 99, column 3); and a point west of the grid.
  const points={type:'FeatureCollection',features:[[500505,10995],[500035,10005],[499990,10500]].map(([x,y],i)=>
    ({type:'Feature',id:`p${i}`,properties:{},geometry:{type:'Point',coordinates:lonLat(x,y)}}))};
  const r=sampleRasters(points,[grid],{attribute:'v'});
  assert.deepEqual(r.value.features.map(f=>f.properties.v),[50,9903,undefined]);
  assert.deepEqual(r.counts,{sampled:2,noData:0,outside:1,unlocated:0});
});

test('an outline is taken into the grid: a window of its cells, and its total by the cell-centre rule',async()=>{
  const m=await inspectRaster(new Blob([bytes()])),grid={metadata:m,values:cells};
  const area=square(500200,10500,500300,10600);
  assert.deepEqual(rasterWindow(m,area),[20,40,30,50]);
  let expected=0;for(let r=40;r<50;r++)for(let c=20;c<30;c++)expected+=r*100+c;
  const t=await areaTotals([{id:'a',geometry:area}],grid,params);
  assert.equal(t.value.features[0].properties.total,expected);assert.equal(t.value.features[0].properties.cells,100);
});

test('by share, a cell counts by the part of it in the outline, in eastings and northings',async()=>{
  const m=await inspectRaster(new Blob([bytes()])),grid={metadata:m,values:cells};
  // Half a cell in from each side: 9 x 9 whole cells, 36 halves along the sides and 4 quarters at the corners.
  const area=square(500205,10505,500295,10595);
  const t=await areaTotals([{id:'a',geometry:area}],grid,{...params,cellWeight:'covered'});
  assert.ok(Math.abs(t.value.features[0].properties.cells_covered-81)<1e-6,String(t.value.features[0].properties.cells_covered));
  assert.match(t.sentence,/in eastings and northings/);
  assert.match(areaTotalsReceipt({id:'s',type:'sample_raster',x:0,y:0,params:{...params,cellWeight:'covered'}},t.counts,'run','r').facts,
    /share of the cell the area covers, in eastings and northings/);
});

test('an edge straight in longitude and latitude is cut until it lies within a millimetre of the curve',()=>{
  assert.equal(EDGE_TOLERANCE_M,0.001);
  // A 0.5° edge along the parallel at 1° N, 55 to 110 km east of the meridian: in UTM it bows, and the pieces follow it.
  const g=boundaryInGrid({type:'Polygon',coordinates:[[[33.5,1],[34,1],[34,1.5],[33.5,1.5],[33.5,1]]]},{crs:CRS});
  const ring=g.coordinates[0],south=[];
  for(let i=1;i<ring.length;i++){const a=utm.inverse(ring[i-1]),b=utm.inverse(ring[i]);
    if(Math.abs(a[1]-1)<1e-9&&Math.abs(b[1]-1)<1e-9)south.push([ring[i-1],ring[i]]);}
  assert.ok(south.length>1,String(south.length));
  let worst=0;
  for(const [[ax,ay],[bx,by]] of south){const [,lat]=utm.inverse([(ax+bx)/2,(ay+by)/2]);worst=Math.max(worst,Math.abs(lat-1)*110574);}
  assert.ok(worst<=0.0011,`worst ${worst} m`);
});

test('the study area past the grid is said in kilometres',async()=>{
  const m=await inspectRaster(new Blob([bytes()]));
  const o=rasterOverhang(m,square(499000,10500,500300,10600));
  assert.equal(o.length,1);assert.equal(o[0].edge,'west');assert.ok(Math.abs(o[0].km-1)<1e-6,String(o[0].km));
});

test('a clipped UTM window is written in its zone and read back the same',async()=>{
  const m=await inspectRaster(new Blob([bytes()])),grid={metadata:m,values:cells};
  const clipped=clipRaster(grid,square(500200,10500,500300,10600));
  assert.equal(clipped.metadata.crs,CRS);assert.equal(clipped.mask.inside,100);
  const again=await inspectRaster(new Blob([encodeRaster(clipped)]));
  assert.equal(again.crs,CRS);assert.deepEqual(again.origin,[500200,10600]);
});

test('a UTM raster is drawn from a copy on longitude and latitude: a value keeps its cell, a count its total',async()=>{
  const {drawableGrid}=await import('../build/raster-drawable.js');
  const m=await inspectRaster(new Blob([bytes()])),grid={metadata:m,values:cells};
  const drawn=drawableGrid(grid,200,'value');
  assert.equal(drawn.metadata.crs,'EPSG:4326');
  // The drawn cell at a point holds the value of the UTM cell under it.
  const [lon,lat]=lonLat(500505,10995),c=Math.floor((lon-drawn.metadata.origin[0])/drawn.metadata.resolution[0]),r=Math.floor((lat-drawn.metadata.origin[1])/drawn.metadata.resolution[1]);
  assert.equal(drawn.values[r*drawn.metadata.width+c],50);
  // A count of one a cell: the copy's total is the grid's 10,000 to within its edges, and EPSG:4326 is drawn as it is.
  const ones={metadata:m,values:new Float32Array(W*H).fill(1)},copy=drawableGrid(ones,200,'count');
  let total=0;for(const v of copy.values)if(Number.isFinite(v))total+=v;
  assert.ok(Math.abs(total-10000)/10000<0.02,String(total));
  const plain={metadata:{...m,crs:'EPSG:4326'},values:cells};assert.equal(drawableGrid(plain,200,'value'),plain);
});
