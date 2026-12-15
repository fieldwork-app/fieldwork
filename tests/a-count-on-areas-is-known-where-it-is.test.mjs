/** A COUNT ON AREAS, KNOWN WHERE IT IS ONE (PR #59's re-review, 2026-12-15). Points inside, summarized into areas, is a
 *  count and was never flagged on a map; a total of a field summed into a layer that said it was a count kept the flag;
 *  a second polygon layer dropped it; and a layer with categories, drawn by category, was flagged as a shaded count. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizePolygons} from '../build/catchments.js';
import {collectPolygonLayers} from '../build/polygon-layers.js';
import {countShadedOn} from '../build/run-outputs.js';

const square=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]]});
const layer=(extra={})=>({features:[{id:'a',name:'A',geometry:square(0,0)},{id:'b',name:'B',geometry:square(1,0)}],crs:'EPSG:4326',method:'m',notes:[],...extra});
const points={type:'FeatureCollection',features:[
  {id:'1',geometry:{type:'Point',coordinates:[0.5,0.5]},properties:{people:3}},
  {id:'2',geometry:{type:'Point',coordinates:[1.5,0.5]},properties:{people:4}}]};

test('points inside is a count; a total of a field is not, whatever the layer said',()=>{
  assert.equal(summarizePolygons(layer(),points,{label:'s',boundary:'exclude'}).valueCounted,true);
  assert.equal(summarizePolygons(layer({valueCounted:true}),points,{label:'s',boundary:'exclude',valueField:'people'}).valueCounted,undefined);
});

test('two counting layers drawn together are still a count',()=>{
  const counted=f=>({...layer({valueCounted:true}),features:layer().features.map(x=>({...x,id:f+x.id,value:2}))});
  assert.equal(collectPolygonLayers([counted('n'),counted('s')]).valueCounted,true);
});

test('a layer with categories is drawn by category, so no count is shaded on it',()=>{
  const shaded={...layer({valueCounted:true}),features:[{id:'a',geometry:square(0,0),value:3},{id:'b',geometry:square(1,0),value:4}]};
  assert.equal(countShadedOn(shaded),2);
  const partly={...shaded,features:[{...shaded.features[0],category:'North'},shaded.features[1]]};
  assert.equal(countShadedOn(partly),0);
});
