import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** A SIZE THE KERNEL CANNOT HOLD IS REFUSED, NOT WRAPPED (the independent review of 2026-12-02, kernel-6). On wasm32 a size
 *  is 32 bits: each prepare's arithmetic wrapped past 4 GiB to a small number, the prepare said yes, and the run wrote
 *  past what it had. Each shape below needs just over 2^32 bytes and wrapped to a few bytes to a few hundred MB; each
 *  prepare must answer 0. A fresh instance per prepare, so one's memory does not decide another's. */
const wasm=readFileSync(new URL('../kernel/fieldwork-kernel.wasm',import.meta.url));
const shapes={
  abm_prepare:[1,2**28],
  cells_prepare:[2**27],
  density_prepare:[0,65536,65536],
  decl_prepare:[1,2**28,4,1,3],
  network_prepare:[0,2**30],
  geodesic_prepare:[2**28,0],
  relation_prepare:[0,0,2**28,0],
  travel_prepare:[65536,65537],
  scan_prepare:[1,32768,32768,1,1,1,1],
  detect_prepare:[(2**29+15)/31],
  zonal_prepare:[0,0,65536,8192,1,0],
};
for(const [name,args] of Object.entries(shapes))
  test(`${name}(${args.join(', ')}) needs more than 4 GiB and is refused`,async()=>{
    const k=(await WebAssembly.instantiate(wasm,{})).instance.exports;
    let answer;try{answer=k[name](...args);}catch(error){answer=`threw ${error.message}`;}
    assert.equal(answer,0);
  });
// Copilot's review of PR #19, 2026-12-04: a size just under 4 GiB passed the check, and rounding it up to whole 64 KiB
// pages wrapped to no pages at all: the prepare said yes with nothing held. 32 x 134,217,727 + 8 bytes is under 2^32.
test('cells_prepare(134217727) is just under 4 GiB, rounds past it to whole pages, and is refused',async()=>{
  const k=(await WebAssembly.instantiate(wasm,{})).instance.exports;
  let answer;try{answer=k.cells_prepare(134217727);}catch(error){answer=`threw ${error.message}`;}
  assert.equal(answer,0);
});
test('a shape that fits is still taken',async()=>{
  const k=(await WebAssembly.instantiate(wasm,{})).instance.exports;
  assert.equal(k.density_prepare(10,100,100),1);
  assert.equal(k.scan_prepare(100,10,5,10,20,50,99),1);
});
