/** A STEP'S DATA IS TURNED INTO TEXT ONCE TO BE KEYED (0.228, item 5).
 *
 *  Measured after experiment 252: opening the DRC street network example, a save keyed the 119 MB network twice,
 *  0.7 s on the page's thread. `assignPayloadRefs` wrote the data out as text to see whether it was past
 *  INLINE_DATA_LIMIT, then `dataPayloadKey` wrote it out again to hash it. The size and the key now come from one text.
 *  The key is not cached per object, as a search's is: points and networks are edited in place, and a cached key
 *  would then name data that is no longer there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {assignPayloadRefs,dataPayloadKey,INLINE_DATA_LIMIT} from '../build/project.js';

const features=Array.from({length:2000},(_,i)=>({type:'Feature',properties:{name:`site ${i}`},geometry:{type:'Point',coordinates:[i/100,i/200]}}));

test('a large payload is written out as text once when it is keyed, and keeps the key it had',()=>{
  const plain={type:'FeatureCollection',features};
  assert.ok(JSON.stringify(plain).length>INLINE_DATA_LIMIT,'the fixture is past the inline limit');
  let written=0;
  const data={type:'FeatureCollection',features,toJSON(){written++;return {type:this.type,features:this.features};}};
  const workflow={nodes:[{type:'point_input',params:{data}}]};
  assignPayloadRefs(workflow);
  assert.equal(written,1,`the data was written out as text ${written} times to be keyed`);
  assert.equal(workflow.nodes[0].params.dataRef,dataPayloadKey(plain),'the key changed');
});

test('a small payload stays inline, written out once, and loses a key it was given',()=>{
  let written=0;
  const small={type:'FeatureCollection',features:features.slice(0,3)};
  const data={...small,toJSON(){written++;return small;}};
  const workflow={nodes:[{type:'point_input',params:{data,dataRef:'data-3-0000000000000000'}}]};
  assignPayloadRefs(workflow);
  assert.equal(written,1);
  assert.equal(workflow.nodes[0].params.dataRef,undefined);
});

test('data edited in place gets a new key on the next save',()=>{
  const data={type:'FeatureCollection',features:features.map(f=>({...f}))};
  const workflow={nodes:[{type:'point_input',params:{data}}]};
  assignPayloadRefs(workflow);const first=workflow.nodes[0].params.dataRef;
  data.features[0].properties.name='moved';
  assignPayloadRefs(workflow);
  assert.notEqual(workflow.nodes[0].params.dataRef,first,'an in-place edit kept the old key');
});

test('the size of a keyed payload is handed on, so the storage line does not write it out again',async()=>{
  const {heldPayloadBytes}=await import('../build/payload-store.js');
  let written=0;
  const plain={type:'FeatureCollection',features};
  const data={type:'FeatureCollection',features,toJSON(){written++;return plain;}};
  const workflow={nodes:[{type:'point_input',params:{data}}]};
  const sizes=new Map();
  assignPayloadRefs(workflow,(key,length)=>sizes.set(key,length));
  const key=workflow.nodes[0].params.dataRef;
  assert.equal(sizes.get(key),JSON.stringify(plain).length,'the size was not handed on');
  const {notePayloadBytes}=await import('../build/payload-store.js');
  notePayloadBytes(key,sizes.get(key));
  written=0;
  assert.equal(heldPayloadBytes(key,data),JSON.stringify(plain).length);
  assert.equal(written,0,'the size was measured again');
});
