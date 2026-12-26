import test from 'node:test';
import assert from 'node:assert/strict';
import proj4 from 'proj4';
import {travelToPlaces,travelValue} from '../build/friction-travel.js';

/** gis-2 (decided 2026-12-25: every raster step reads a UTM raster). Travel over ground walks a UTM friction surface in
 *  its own grid: the origins and places are taken into it, and a cell is as wide as its resolution says, in metres, on
 *  every row. A 20 by 20 grid of 100 m cells in zone 51 north, by Manila; friction a minute per 100 m. The test's own
 *  proj4 places the points at cell centres. */
const CRS='EPSG:32651',utm=proj4('EPSG:4326','+proj=utm +zone=51 +datum=WGS84 +units=m +no_defs');
const W=20,H=20,origin=[280000,1622000];
const friction=()=>({metadata:{width:W,height:H,origin,resolution:[100,-100],bounds:[280000,1620000,282000,1622000],crs:CRS},
  values:new Float32Array(W*H).fill(0.01),asset:{sha256:'x',bytes:1,mediaType:'image/tiff',filename:'friction.tif'}});
// The centre of a cell, in longitude and latitude.
const at=(id,column,row)=>({type:'Feature',id,properties:{name:id},
  geometry:{type:'Point',coordinates:utm.inverse([origin[0]+(column+0.5)*100,origin[1]-(row+0.5)*100])}});
const points=(...f)=>({type:'FeatureCollection',features:f});

test('a place ten cells east of the origin is ten minutes away, and one ten cells south too',()=>{
  const out=travelToPlaces(friction(),points(at('post',2,2)),points(at('here',2,2),at('east',12,2),at('south',2,12)));
  assert.deepEqual(out.unreached,[]);
  assert.deepEqual(out.places.features.map(f=>f.properties.minutes),[0,10,10]);
});

test('a place outside the grid is outside the raster, by its easting',()=>{
  const out=travelToPlaces(friction(),points(at('post',2,2)),points(at('west',-1,2)));
  assert.deepEqual(out.unreached.map(u=>u.why),['outside the raster']);
});

test('the receipt says the cell is 100 m across, as the grid states it',()=>{
  const node={id:'t',type:'travel_over_ground',x:0,y:0,params:{label:'Walk',attribute:'minutes'}};
  const {receipt}=travelValue(friction(),points(at('post',2,2)),points(at('east',12,2)),node,'r','p');
  assert.match(receipt.method,/each 100 m across/);
  assert.doesNotMatch(receipt.method,/at the equator|from its latitude/);
});
