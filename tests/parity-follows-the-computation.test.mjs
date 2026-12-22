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

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// THE TWO DRIFTS ARE TWO (`lab-4`, Fieldwork's biostatistics audit of 2026-12-17, scheduled as 0.235 item 2). Its
// first draft reported one figure for a pair of different conditions. They move independently:
//   - behind the current release grows with every widget release, whatever the ledger records;
//   - no computation digest falls only as fixtures are refreshed, whatever the versions say.
// An entry can be in one, both or neither, so a single number says nothing about either. `validate:parity` states
// each with its own count; this holds the arithmetic those two lines are made of.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

test('validate:parity states each drift with its own count, and the counts are of the ledger it read',()=>{
  const out=execFileSync(process.execPath,['scripts/validate-parity.mjs'],{encoding:'utf8',cwd:new URL('../',import.meta.url)});
  const ledger=JSON.parse(readFileSync(new URL('../widgets/parity.json',import.meta.url),'utf8'));
  const total=ledger.entries.length;
  const noDigest=ledger.entries.filter(e=>!e.computation?.sha256).length;
  const said=out.match(/(\d+) of (\d+) entries record no computation digest/);
  assert.ok(said,`the digest count is not reported at all:\n${out.slice(-600)}`);
  assert.equal(Number(said[2]),total,'counted against a different number of entries than the ledger holds');
  assert.equal(Number(said[1]),noDigest,'the reported digest count is not the ledger\'s');
  // The other drift is reported too, as its own line and its own number, which is the whole point of the item.
  const behind=out.match(/(\d+) of (\d+) entries sit behind the widget's current release/);
  assert.ok(behind,'the release drift is not reported as a count');
  assert.notEqual(behind[1],said[1],'one number for both conditions is what this item exists to stop');
  // And the two are reported under one heading, so a reader meets them as a pair rather than finding one of them.
  assert.match(out,/The two drifts, counted apart:/);
});
