import test from 'node:test';
import assert from 'node:assert/strict';
import proj4 from 'proj4';
import {runContourLines} from '../build/run-raster.js';

/** gis-2 (decided 2026-12-25: every raster step reads a UTM raster). Contour lines traces a UTM raster in its own grid,
 *  in metres, and takes each line and each area below a level back to longitude and latitude, as every layer is held.
 *  A 40 by 40 grid of 10 m cells in zone 51 north, by Manila (origin easting 280,000, northing 1,620,000); each cell
 *  holds its column, so the level 20.5 is a straight line between columns 20 and 21, at easting 280,210, 400 m long.
 *  The test's own proj4 says where that line lies, as the lab will with pyproj. */
const CRS='EPSG:32651',utm=proj4('EPSG:4326','+proj=utm +zone=51 +datum=WGS84 +units=m +no_defs');
const W=40,H=40,origin=[280000,1620000],resolution=[10,-10];
const values=new Float32Array(W*H).map((_,i)=>i%W);
const raster={metadata:{width:W,height:H,bands:1,origin,resolution,bounds:[280000,1619600,280400,1620000],crs:CRS,
  rasterType:'PixelIsArea',noData:'NaN'},values,
  asset:{sha256:'0'.repeat(64),window:[0,0,W,H],source:{filename:'utm.tif',metadata:{}},metadata:{width:W,height:H},provenance:{}}};
const node=params=>({id:'c',type:'contour_lines',x:0,y:0,params:{label:'Contours',interval:5,base:0,majorEvery:0,
  shape:'traced',toleranceM:0,levels:[20.5],...params}});
const ctx=n=>({node:n,receipts:[],runId:'r',inputs:{raster},workflow:{nodes:[n],edges:[{id:'e',from:'g',to:'c',port:'raster'}]}});
// THE LINE, by proj4: at easting 280,210 (half-way between the centres of columns 20 and 21), from the first row's
// centre to the last's.
const [lonTop,latTop]=utm.inverse([280210,1619995]),[lonBottom,latBottom]=utm.inverse([280210,1619605]);

test('a UTM raster’s contour line is in longitude and latitude, where its easting and northing lie',async()=>{
  const out=await runContourLines(ctx(node()));
  assert.equal(out.features.length,1);
  const line=out.features[0].geometry.coordinates;
  for(const [lon,lat] of line){
    assert.ok(lon>120&&lon<122&&lat>14&&lat<15,`${lon}, ${lat} is not by Manila`);
    // ON THE LINE proj4 gives, to a millimetre: the easting each position goes back to.
    assert.ok(Math.abs(utm.forward([lon,lat])[0]-280210)<0.001,`${lon}, ${lat}`);
  }
  const lats=line.map(p=>p[1]);
  assert.ok(Math.abs(Math.max(...lats)-latTop)<1e-8&&Math.abs(Math.min(...lats)-latBottom)<1e-8);
  assert.ok(Math.abs(Math.min(...line.map(p=>p[0]))-Math.min(lonTop,lonBottom))<1e-8);
});

test('its length is in kilometres on the ground: 390 m between the first and last cell centres',async()=>{
  const c=ctx(node());await runContourLines(c);
  const km=Number(/fw:lengthKm "?([\d.]+)/.exec(c.receipts[0].facts)?.[1]??/([\d.]+) km/.exec(c.receipts[0].method)?.[1]);
  assert.ok(Math.abs(km-0.39)<0.002,`${km} km`);
});

test('a simplified line is simplified in metres: a 1 m wiggle goes at a 5 m tolerance, and stays as traced',async()=>{
  // Every other row a tenth higher, so the line crosses a metre to the west on those rows: 40 positions as traced.
  const wiggle=new Float32Array(W*H).map((_,i)=>i%W+0.1*(Math.floor(i/W)%2));
  const at=n=>({...ctx(n),inputs:{raster:{...raster,values:wiggle}}});
  assert.equal((await runContourLines(at(node()))).features[0].geometry.coordinates.length,40);
  assert.equal((await runContourLines(at(node({shape:'simplified',toleranceM:5})))).features[0].geometry.coordinates.length,2);
});

test('the area below a level is in longitude and latitude, and its area in square metres',async()=>{
  const out=await runContourLines(ctx(node({yields:'below'})));
  assert.equal(out.features.length,1);
  const f=out.features[0];
  for(const [lon,lat] of f.geometry.coordinates.flat(2))assert.ok(lon>120&&lon<122&&lat>14&&lat<15,`${lon}, ${lat}`);
  // THE OUTLINE, BACK IN UTM by proj4: a rectangle whose east edge is the level's line, at easting 280,210; its area,
  // in square metres on the ground, is the rectangle's to within the scale of the projection there (under 0.1 %).
  const xy=f.geometry.coordinates.flat(2).map(p=>utm.forward(p));
  const xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]);
  assert.ok(Math.abs(Math.max(...xs)-280210)<0.001,`east edge at ${Math.max(...xs)}`);
  const box=(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys));
  assert.ok(Math.abs(f.areaSquareMetres-box)/box<0.001,`${f.areaSquareMetres} m² against ${box} m²`);
});
