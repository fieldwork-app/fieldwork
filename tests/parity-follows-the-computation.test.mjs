import test from 'node:test';
import assert from 'node:assert/strict';
import {computingFiles,computationOf,parityCurrency} from '../scripts/computation-digest.mjs';

/** PARITY FOLLOWS WHAT WAS COMPUTED, NOT THE VERSION STRING (0.227, item 1). A release that changes the Inspector's
 *  wording leaves the evidence standing; one that changes a computing file puts it behind. */
const files={'src/rate.ts':Buffer.from('rate v1'),'kernel/src/moran.rs':Buffer.from('moran v1')};
const read=path=>files[path]??null;

test('an implementation names its computing files, without the function or anything outside src and kernel',()=>{
  assert.deepEqual(computingFiles('src/rate.ts#rateTable; kernel/src/moran.rs; build/rate.js'),['kernel/src/moran.rs','src/rate.ts']);
  assert.deepEqual(computingFiles(undefined),[]);
});

test('the evidence stands while its computing files are unchanged, whatever the version',()=>{
  const computation=computationOf('src/rate.ts#rateTable; kernel/src/moran.rs',read);
  const entry={coversRelease:'0.8.1',computation};
  assert.equal(parityCurrency(entry,read),'current');
  files['src/rate.ts']=Buffer.from('rate v2');
  assert.equal(parityCurrency(entry,read),'computation-changed');
  files['src/rate.ts']=Buffer.from('rate v1');
});

test('a missing computing file reads as changed, and an entry without a digest as not recorded',()=>{
  assert.equal(computationOf('src/rate.ts; src/gone.ts',read).sha256,null);
  files['src/gone.ts']=Buffer.from('here at export');
  const entry={computation:computationOf('src/rate.ts; src/gone.ts',read)};
  delete files['src/gone.ts'];
  assert.equal(parityCurrency(entry,read),'computation-changed');
  assert.equal(parityCurrency({coversRelease:'0.1.0'},read),'not-recorded');
});

test('the catalogue keeps a check whose computation is unchanged, and marks one whose computation moved',async()=>{
  const {parityStanding}=await import('../build/catalog-ui.js');
  const entries=[{widget:'urn:fieldwork:widget:rate',check:'57-rate',coversRelease:'0.8.1'}];
  assert.equal(parityStanding(entries,'0.8.2',()=>'current').parity?.check,'57-rate');
  assert.equal(parityStanding(entries,'0.8.1',()=>'computation-changed').stale?.check,'57-rate');
  assert.equal(parityStanding(entries,'0.8.2',()=>'not-recorded').stale?.check,'57-rate');
  assert.equal(parityStanding(entries,'0.8.1',()=>'not-recorded').parity?.check,'57-rate');
});
