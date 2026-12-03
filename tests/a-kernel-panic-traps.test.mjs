import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';

/** A KERNEL PANIC TRAPS (the independent review of 2026-12-02, kernel-1). The panic handler was `loop {}`: any bounds check
 *  that failed spun the calling thread for ever instead of stopping. Reached here through R6: a density grid of 65,536
 *  by 65,536 wraps its size to 0 on wasm32, and the run's first write past that empty grid fails its bounds check. Run
 *  in a worker, so a spin fails the test rather than stopping it. */
test('a failed bounds check in the kernel stops with a trap, not a spin',async()=>{
  const wasm=new URL('../kernel/fieldwork-kernel.wasm',import.meta.url);
  const worker=new Worker(`import {readFileSync} from 'node:fs';import {workerData,parentPort} from 'node:worker_threads';
    const k=(await WebAssembly.instantiate(readFileSync(new URL(workerData)),{})).instance.exports;
    try{k.density_prepare(1,65536,65536);
      new Float64Array(k.memory.buffer,Number(k.density_ptr(0)),3).set([10,10,1]);
      k.density_run(2);parentPort.postMessage('returned');}
    catch(e){parentPort.postMessage(e instanceof WebAssembly.RuntimeError?'trapped: '+e.message:'threw: '+e);}`,{eval:true,workerData:wasm.href});
  const result=await Promise.race([new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);}),
    new Promise(resolve=>setTimeout(()=>resolve('still spinning after 3 s'),3000))]);
  await worker.terminate();
  assert.match(result,/^trapped: unreachable/);
});
