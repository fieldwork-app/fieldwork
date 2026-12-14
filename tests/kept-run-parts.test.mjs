import test from 'node:test';
import assert from 'node:assert/strict';
import {splitRun,joinRun} from '../build/kept-runs.js';

/** A RUN KEPT IN PARTS COMES BACK WHOLE (0.213). Chromium refuses one stored value over 133 MB, and the open-access
 *  example's run serialized to 409 MB, so a run is stored as parts. Reassembled, it equals the run, and an object two
 *  outputs shared is one object again rather than two copies. */
test('a run split into parts joins back to the same run, with shared objects shared again',()=>{
  const literature={rows:Array.from({length:50},(_,i)=>({title:`work ${i}`}))};
  const raster={values:new Float32Array([1,2,3])};
  const run={runId:'r',provenanceN3:'@prefix x: <y>.',trace:[{nodeId:'a',type:'t',milliseconds:3}],
    outputs:Array.from({length:12},(_,i)=>({nodeId:`o${i}`,label:`Output ${i}`,view:'table',literature,rows:[{id:i}],raster})),
    tables:{a:{columns:['id'],rows:[{id:1}],literature}},machined:{a:[{section:'methods',text:'x'}]}};
  const {skeleton,parts}=splitRun(run);
  assert.ok(parts.length>10,'enough parts that text order and number order differ');
  assert.equal(parts.filter(p=>p===literature).length,1,'the shared table is one part');
  // The store gives parts back as copies: a structured clone of each, in their own values.
  const copies=parts.map(p=>structuredClone(p));
  const back=joinRun(structuredClone(skeleton),copies);
  assert.deepEqual(back,run);
  assert.equal(back.outputs[0].literature,back.outputs[11].literature);
  assert.equal(back.outputs[3].literature,back.tables.a.literature);
  assert.ok(back.outputs[0].raster.values instanceof Float32Array);
});

/** THE CONTOUR PREVIEW'S RASTER IS NOT KEPT (Gemini's review of PR #51, 2026-12-14): it shares its cells with a Map's
 *  raster, which the kept run stores in a part of its own, so the same cells were written to the device twice. */
test('a kept run leaves out the raster held for a contour preview, and keeps the Map\'s',()=>{
  const values=new Float32Array([1,2,3]);
  const run={runId:'r',provenanceN3:'',trace:[],outputs:[{nodeId:'map',label:'Map',view:'map',raster:{values}}],
    contourRasters:{contours:{grid:{values},range:{min:1,max:3},count:1}}};
  const {skeleton,parts}=splitRun(run);
  assert.equal(Object.hasOwn(skeleton,'contourRasters'),false);
  assert.equal(parts.filter(p=>p&&typeof p==='object'&&p.values===values).length,1,'the cells are in one part');
  assert.equal(joinRun(skeleton,parts).outputs[0].raster.values,values);
});
