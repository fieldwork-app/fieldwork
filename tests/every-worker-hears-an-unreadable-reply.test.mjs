import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';

/** EVERY WORKER HEARS AN UNREADABLE REPLY (the independent review of 2026-12-02, worker-8). A reply that cannot be
 *  deserialized fires `messageerror`, not `message` or `error`; with no handler the caller waited for ever. Each place
 *  the page makes a worker handles it, and the isochrone is shown failing rather than waiting. */
test('each worker the page makes has a messageerror handler',async()=>{
  const dir=new URL('../src/',import.meta.url),missing=[];
  for(const name of await readdir(dir)){
    if(!name.endsWith('.ts'))continue;
    const source=await readFile(new URL(name,dir),'utf8');
    if(/new Worker\(/.test(source)&&!/onmessageerror|reasoner\(/.test(source))missing.push(name);
  }
  assert.deepEqual(missing,[]);
});

test('an isochrone whose reply cannot be read fails, and says so',async()=>{
  class Unreadable{constructor(){setTimeout(()=>this.onmessage?.({data:{loaded:true}}),0);}
    postMessage(){setTimeout(()=>this.onmessageerror?.({}),0);}terminate(){}}
  globalThis.Worker=Unreadable;
  try{
    const {computeIsochrone}=await import('../build/catchment-executor.js');
    await assert.rejects(computeIsochrone({type:'FeatureCollection',features:[]},{nodes:[],edges:[]},{}),/could not be read/);
  }finally{delete globalThis.Worker;}
});
