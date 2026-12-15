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

/** A CONTEXT LAYER IS NOT SHADED (Gemini on PR #59, 2026-12-15, carried to 0.232): districts outlined under a count
 *  choropleth carry no value, so they say nothing about what the shade is. The count, the shade's name and its colours
 *  are the shaded layers'. */
test('a count drawn over an unshaded context layer is still a count, with its name and colours',()=>{
  const counted={...layer({valueCounted:true,valueName:'Points inside',ramp:'Blues'}),
    features:layer().features.map(x=>({...x,id:'n'+x.id,value:2}))};
  const context=layer();
  const drawn=collectPolygonLayers([counted,context]);
  assert.equal(drawn.valueCounted,true);
  assert.equal(drawn.valueName,'Points inside');
  assert.equal(drawn.ramp,'Blues');
  assert.equal(countShadedOn(drawn),2);
});

test('a count shaded beside a shaded total is not one count',()=>{
  const counted={...layer({valueCounted:true}),features:layer().features.map(x=>({...x,id:'n'+x.id,value:2}))};
  const total={...layer(),features:layer().features.map(x=>({...x,id:'t'+x.id,value:9}))};
  assert.equal(collectPolygonLayers([counted,total]).valueCounted,undefined);
});
