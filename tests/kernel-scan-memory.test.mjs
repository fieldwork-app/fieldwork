import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** THE SCAN'S MEMORY IS ITS OWN (the independent review of 2026-12-02, kernel-5). The scan grew its memory assuming the
 *  new pages followed its old ones; with another module's pages between, its arrays ran over them. The app gives the
 *  scan an instance of its own, so this was latent; the kernel now holds it without that. */
test('a scan that grows after another module has grown does not write over that module',async()=>{
  const k=(await WebAssembly.instantiate(readFileSync(new URL('../kernel/fieldwork-kernel.wasm',import.meta.url)),{})).instance.exports;
  assert.equal(k.scan_prepare(1,1,1,1,1,1,1),1);
  // Density's points, laid out after the scan's first pages, and filled with a pattern to check afterwards.
  const points=1000;assert.equal(k.density_prepare(points,10,10),1);
  const held=new Float64Array(k.memory.buffer,Number(k.density_ptr(0)),points*3);
  for(let i=0;i<held.length;i++)held[i]=i+0.5;
  // A scan big enough to need more pages than its first.
  const n=100_000;assert.equal(k.scan_prepare(n,n,1,1,1,1,1),1);
  const start=Number(k.scan_ptr(0)),end=Number(k.scan_ptr(14))+8;
  new Uint8Array(k.memory.buffer,start,end-start).fill(0xff);
  const after=new Float64Array(k.memory.buffer,Number(k.density_ptr(0)),points*3);
  let changed=0;for(let i=0;i<after.length;i++)if(after[i]!==i+0.5)changed++;
  assert.equal(changed,0,`${changed} of ${after.length} of density's values were written over by the scan`);
});
