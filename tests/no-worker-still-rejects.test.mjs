import test from 'node:test';
import assert from 'node:assert/strict';

/** WITHOUT A WORKER, A FAILURE IS STILL A REJECTION (the independent review of 2026-12-02, worker-11). Where `Worker` is
 *  missing, the isochrone and the space-time scan compute inline; an error there was thrown at the call, past a caller
 *  that waits with `.then(…, …)`, whose entry then stayed pending. Node has no Worker, so this is that path. */
const bad={type:'FeatureCollection',features:null};
const settle=call=>{try{return call().then(()=>'resolved',()=>'rejected');}catch{return Promise.resolve('thrown at the call');}};

test('the isochrone rejects',async()=>{
  const {computeIsochrone}=await import('../build/catchment-executor.js');
  assert.equal(await settle(()=>computeIsochrone(bad,{nodes:[],edges:[]},{})),'rejected');
});

test('the space-time scan rejects, and its replay',async()=>{
  const {computeSpaceTimeScan,computeSpaceTimeReplay}=await import('../build/space-time-scan.js');
  assert.equal(await settle(()=>computeSpaceTimeScan(bad,{})),'rejected');
  assert.equal(await settle(()=>computeSpaceTimeReplay(bad,{})),'rejected');
});
