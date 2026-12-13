/** EVERY GROUND SHEET IS A LAYER (0.228, found pushing the port caps, 2026-12-12). A Map takes up to four ground sheets,
 *  `ground` to `ground_4`, and the layer list knew only `ground`: a second georeferenced sheet was drawn and listed nowhere,
 *  so it could not be renamed, reordered or switched off, and reached no receipt; the failure the module records for
 *  Rwanda's three rasters (2026-11-14). Every port of each kind is now read from the one test of that kind. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mapLayerList} from '../build/map-layer-list.js';

const map={id:'map',type:'map_output',x:0,y:0,params:{label:'Map',groundInputCount:3,rasterInputCount:2}};
const edges=[{from:'south',to:'map',port:'ground'},{from:'north',to:'map',port:'ground_2'},{from:'east',to:'map',port:'ground_3'},
  {from:'r1',to:'map',port:'raster'},{from:'r2',to:'map',port:'raster_2'}];

test('a map lists each ground sheet and each raster connected to it',()=>{
  const listed=mapLayerList(map,edges,id=>id).map(l=>l.port).toSorted();
  assert.deepEqual(listed,['ground','ground_2','ground_3','raster','raster_2']);
});

test('each kind of numbered port counts to its own maximum and no further',async()=>{
  const {isPolygonPort,MAX_POLYGON_LAYERS}=await import('../build/polygon-layers.js');
  const {isRasterPort,isGroundPort,MAX_RASTER_LAYERS,MAX_GROUND_LAYERS}=await import('../build/raster-panels.js');
  for(const [is,base,max] of [[isPolygonPort,'polygons',MAX_POLYGON_LAYERS],[isRasterPort,'raster',MAX_RASTER_LAYERS],[isGroundPort,'ground',MAX_GROUND_LAYERS]]){
    assert.ok(is(base)&&is(`${base}_2`)&&is(`${base}_${max}`),`${base} up to ${max}`);
    assert.ok(!is(`${base}_1`)&&!is(`${base}_${max+1}`)&&!is(`${base}_02`)&&!is(`${base}x`),`${base} past ${max}`);
  }
});
