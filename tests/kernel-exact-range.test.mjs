import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';

/** THE KERNEL'S EXACT TESTS REFUSE COUNTS PAST 2^53 THEMSELVES (the independent review of 2026-12-02, kernel-3). They step
 *  through whole numbers one at a time, and past 2^53 adding one no longer changes a double, so (1e16, 1, 1, 1) looped
 *  for ever. TypeScript's `beyondExactRange` kept Fieldwork's callers out; the kernel guarded nothing. Run in a worker,
 *  so a loop fails the test rather than stopping it. */
test('the exact tests give no value, at once, for a count past 2^53',async()=>{
  const wasm=new URL('../kernel/fieldwork-kernel.wasm',import.meta.url);
  const worker=new Worker(`import {readFileSync} from 'node:fs';import {workerData,parentPort} from 'node:worker_threads';
    const k=(await WebAssembly.instantiate(readFileSync(new URL(workerData)),{})).instance.exports;
    const out={};
    for(const name of ['fisher_exact_left','fisher_exact_two_tailed','mid_p_exact_one_tailed','conditional_odds_ratio'])
      out[name]=k[name](1e16,1,1,1);
    out.fisher_lower=k.conditional_odds_ratio_fisher_lower(1e16,1,1,1,0.95);
    out.within=k.fisher_exact_two_tailed(2**53-10,1,1,1);
    parentPort.postMessage(JSON.stringify(out));`,{eval:true,workerData:wasm.href});
  const result=await Promise.race([new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);}),
    new Promise(resolve=>setTimeout(()=>resolve('still counting after 3 s'),3000))]);
  await worker.terminate();
  assert.notEqual(result,'still counting after 3 s');
  const out=JSON.parse(result);
  for(const name of ['fisher_exact_left','fisher_exact_two_tailed','mid_p_exact_one_tailed','conditional_odds_ratio','fisher_lower'])
    assert.equal(out[name],null,`${name} gave ${out[name]}`);
  // Just inside the range, a value is still given.
  assert.ok(Number.isFinite(out.within));
});
