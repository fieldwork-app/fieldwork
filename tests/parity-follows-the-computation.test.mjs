import test from 'node:test';
import assert from 'node:assert/strict';
import {computingFiles,computationOf,parityCurrency} from '../scripts/computation-digest.mjs';

/** PARITY FOLLOWS WHAT WAS COMPUTED, NOT THE VERSION STRING (0.227, item 1). A release that changes the Inspector's
 *  wording leaves the evidence standing; one that changes a computing file puts it behind. */
const files={'src/rate.ts':Buffer.from('rate v1'),'kernel/src/moran.rs':Buffer.from('moran v1')};
const read=path=>files[path]??null;

test('an implementation names its computing files, without the function or the generated build',()=>{
  assert.deepEqual(computingFiles('src/rate.ts#rateTable; kernel/src/moran.rs; build/rate.js'),['kernel/src/moran.rs','src/rate.ts']);
  assert.deepEqual(computingFiles(undefined),[]);
});

// EVERY FILE THE AUTHOR NAMED (`digest-1`, 2026-12-23). The declaration is prose with paths in it. A path it names is
// part of the computation wherever it sits -- road-times-001 names vendor/street-engine.wasm, 1 MB of its routing, and
// the digest used to keep only src/ and kernel/ -- and a parenthetical's commas are not part boundaries. A path that is
// not in the repository is an error at export, never a fixture quietly left without a digest.
test('every path an implementation names is digested, wherever it sits, and its prose is not split into parts',()=>{
  const road='vendor/street-engine.wasm (Graphways bf2184f as patched: graph.rs way_speed, clean_maxspeed and signal_direction, filters.rs way_passes_road_filter); src/street-engine.ts#networkFromBuffers; src/street-routes.ts#nearestAlongStreets';
  assert.deepEqual(computingFiles(road),['src/street-engine.ts','src/street-routes.ts','vendor/street-engine.wasm']);
  assert.deepEqual(computingFiles('twoByTwoTests; src/two-by-two.ts#twoByTwo; example-2015-mers-korea at its pinned commit'),['src/two-by-two.ts']);
});

test('an implementation naming a file that is not there is refused at export, by name',async()=>{
  const {declaredComputation}=await import('../scripts/computation-digest.mjs');
  assert.throws(()=>declaredComputation('src/rate.ts; src/gone.ts#f',read),/src\/gone\.ts/);
  assert.equal(declaredComputation('src/rate.ts#rateTable',read).files.length,1);
});

test('every implementation the exporter declares names files that are in this repository',()=>{
  const text=readFileSync(new URL('../scripts/export-validation-fixture.mjs',import.meta.url),'utf8');
  const declared=[...text.matchAll(/implementation:'([^']+)'/g)].map(m=>m[1])
    .concat([...text.matchAll(/base\('[^']+','[^']+','[^']+','([^']+)'/g)].map(m=>m[1]));
  const missing=[...new Set(declared.flatMap(computingFiles))].filter(path=>!existsSync(new URL('../'+path,import.meta.url)));
  assert.deepEqual(missing,[],'named in a fixture builder and not in this repository');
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
import {readFileSync,existsSync} from 'node:fs';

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
