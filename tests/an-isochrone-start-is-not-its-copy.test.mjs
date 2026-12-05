import test,{mock} from 'node:test';
import assert from 'node:assert/strict';

/** AN ISOCHRONE'S START IS NOT ITS COPY (the independent review of 2026-12-02, worker-4). The 4-second check that the
 *  worker started ran from its creation to its first word, which it said only once the network had been copied to it:
 *  4.4 s at a million junctions, measured in Node, so a large network was reported as a broken offline cache. The
 *  worker now says it has loaded before anything is copied. */
const empty={type:'FeatureCollection',features:[]};
class SlowCopy{
  // Loads at once; the copy of the network, and so its first word about it, takes 5 s.
  constructor(){setTimeout(()=>this.onmessage?.({data:{loaded:true}}),0);}
  postMessage(){setTimeout(()=>{this.onmessage({data:{alive:true}});this.onmessage({data:{value:empty}});},5000);}
  terminate(){}
}
class NeverLoads{constructor(){}postMessage(){}terminate(){}}

test('a network that takes 5 s to copy is not reported as a worker that never started',async()=>{
  mock.timers.enable({apis:['setTimeout']});
  globalThis.Worker=SlowCopy;
  try{
    const {computeIsochrone}=await import('../build/catchment-executor.js');
    const answer=computeIsochrone({type:'FeatureCollection',features:[]},{nodes:[],edges:[]},{});
    let settled;answer.then(v=>{settled={value:v};},e=>{settled={error:e.message};});
    mock.timers.tick(1);await Promise.resolve();
    for(let t=0;t<6000;t+=500){mock.timers.tick(500);await new Promise(r=>setImmediate(r));}
    assert.deepEqual(settled,{value:empty});
  }finally{mock.timers.reset();delete globalThis.Worker;}
});

test('a worker that never loads is still reported after 4 s',async()=>{
  mock.timers.enable({apis:['setTimeout']});
  globalThis.Worker=NeverLoads;
  try{
    const {computeIsochrone}=await import('../build/catchment-executor.js');
    const answer=computeIsochrone({type:'FeatureCollection',features:[]},{nodes:[],edges:[]},{});
    let settled;answer.then(v=>{settled={value:v};},e=>{settled={error:e.message};});
    for(let t=0;t<4500;t+=500){mock.timers.tick(500);await new Promise(r=>setImmediate(r));}
    assert.match(settled?.error??'',/did not start/);
  }finally{mock.timers.reset();delete globalThis.Worker;}
});

test('the built worker says it has loaded before anything is sent to it',async()=>{
  const {readFile}=await import('node:fs/promises');const vm=await import('node:vm');
  const source=await readFile(new URL('../build/catchment-worker.js',import.meta.url),'utf8');
  const said=[];const self={postMessage:m=>said.push(m)};
  vm.runInNewContext(source,{self,console});
  assert.equal(JSON.stringify(said),JSON.stringify([{loaded:true}]));
});
