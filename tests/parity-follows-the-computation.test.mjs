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

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// WHAT A DECLARATION REACHES BUT DOES NOT NAME: THE KERNEL AND THE LIBRARIES (`digest-1`'s second limb, the practitioner
// 2026-12-23: "Kernel and library versions only"). Measured first: check 53 names src/aberration.ts alone and never
// moved while the kernel it calls changed in 13 of 200 commits. The imports are followed to find what is reached; only
// the built kernel and the library versions are digested, never the helper files met on the way (that was the other
// choice, and it flipped checks 69 and 73 on 43 of the 200).
const reachFiles={
  'src/count.ts':Buffer.from("import {kernel} from './kernel.js';\nimport {helper} from './helper.js';\nimport type {T} from 'vega';"),
  'src/helper.ts':Buffer.from("import proj4 from 'proj4';\nconst x=await import('@turf/jsts/sub');"),
  'src/kernel.ts':Buffer.from("import {KERNEL_BASE64} from './kernel-bytes.js';"),
  'src/plain.ts':Buffer.from('export const plain=1;'),
  'kernel/fieldwork-kernel.wasm':Buffer.from('kernel v1'),
  'package-lock.json':Buffer.from(JSON.stringify({packages:{'node_modules/proj4':{version:'2.23.0'},'node_modules/@turf/jsts':{version:'2.7.2'},'node_modules/vega':{version:'6.4.2'}}})),
};
const reachRead=path=>reachFiles[path]??null;
const lockWith=(name,version)=>{const lock=JSON.parse(reachFiles['package-lock.json']);lock.packages['node_modules/'+name].version=version;return Buffer.from(JSON.stringify(lock));};

test('a declaration records the kernel and the library versions its imports reach, not the helpers on the way',async()=>{
  const {declaredComputation}=await import('../scripts/computation-digest.mjs');
  const c=declaredComputation('src/count.ts#count',reachRead);
  assert.deepEqual(c.files,['src/count.ts']);
  assert.deepEqual(c.reaches,{kernel:'kernel/fieldwork-kernel.wasm',libraries:['@turf/jsts@2.7.2','proj4@2.23.0']},
    'a type-only import runs nothing and is left out; a dynamic import and a subpath count as their package');
  assert.deepEqual(declaredComputation('src/plain.ts',reachRead).reaches,{kernel:null,libraries:[]});
  assert.equal(declaredComputation('kernel/src/moran.rs',path=>path==='kernel/src/moran.rs'?Buffer.from('m'):reachRead(path)).reaches.kernel,
    'kernel/fieldwork-kernel.wasm','a named Rust module runs as the built kernel');
});

test('a rebuilt kernel or a library upgrade puts the evidence behind; a library it does not reach does not',async()=>{
  const {declaredComputation}=await import('../scripts/computation-digest.mjs');
  const entry={computation:declaredComputation('src/count.ts#count',reachRead)};
  assert.equal(parityCurrency(entry,reachRead),'current');
  const kept={...reachFiles};
  reachFiles['kernel/fieldwork-kernel.wasm']=Buffer.from('kernel v2');
  assert.equal(parityCurrency(entry,reachRead),'computation-changed','the kernel was rebuilt');
  Object.assign(reachFiles,kept);
  reachFiles['package-lock.json']=lockWith('proj4','2.24.0');
  assert.equal(parityCurrency(entry,reachRead),'computation-changed','a library it reaches moved');
  Object.assign(reachFiles,kept);
  reachFiles['package-lock.json']=lockWith('vega','6.4.3');
  assert.equal(parityCurrency(entry,reachRead),'current','vega is imported for its types only');
  Object.assign(reachFiles,kept);
  reachFiles['src/helper.ts']=Buffer.from("import proj4 from 'proj4';\nconst x=await import('@turf/jsts/sub');\n// reworded");
  assert.equal(parityCurrency(entry,reachRead),'current','a helper is not digested, only what it reaches');
  Object.assign(reachFiles,kept);
});

test('an entry recorded before the reach was digested is read as it was recorded',()=>{
  const entry={computation:computationOf('src/count.ts#count',reachRead)};
  assert.equal(entry.computation.reaches,undefined);
  reachFiles['kernel/fieldwork-kernel.wasm']=Buffer.from('kernel v3');
  assert.equal(parityCurrency(entry,reachRead),'current','its digest never covered the kernel, so a rebuild cannot move it');
  reachFiles['kernel/fieldwork-kernel.wasm']=Buffer.from('kernel v1');
});
