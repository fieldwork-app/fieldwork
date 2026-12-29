/** A KERNEL LIMIT IS DECLARED IN THE LEDGER (0.237 item 34, 2026-12-27). The ledger read only TypeScript's
 *  `export const`, so a limit the kernel names in Rust could be listed as owed but never declared: a caps entry for it
 *  was "a cap that governs nothing". It now reads each watched Rust file's `MAX_*` constants, as caps-in-place finds them,
 *  and holds their values to the ledger's as it does TypeScript's. Run on a copy of the ledger. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const script=new URL('../scripts/validate-caps.mjs',import.meta.url).pathname;
const ledger=JSON.parse(readFileSync(new URL('../widgets/caps.json',import.meta.url),'utf8'));
const run=change=>{const dir=mkdtempSync(join(tmpdir(),'caps-'));const path=join(dir,'caps.json');
  writeFileSync(path,JSON.stringify(change(structuredClone(ledger))));
  return spawnSync(process.execPath,[script],{env:{...process.env,FIELDWORK_CAPS_LEDGER:path},encoding:'utf8'});};
const width=value=>({id:'test-width',constant:'MAX_STRATIFIED_EXACT_WIDTH',iri:ledger.caps[0].iri,value,unit:'cases',kind:'artefact',
  basis:'undderived',evidence:'A test.',refuses:'A test.',liftTest:'Not applicable: a test.'});
const watching=(l,value)=>{l.watchedFiles=[...l.watchedFiles.filter(f=>f!=='kernel/src/lib.rs'),'kernel/src/lib.rs'];
  l.caps=[...l.caps.filter(c=>c.constant!=='MAX_STRATIFIED_EXACT_WIDTH'),width(value)];return l;};

test('a Rust MAX_ constant in a watched file is read, so declaring it governs something',()=>{
  const r=run(l=>watching(l,4096));
  assert.doesNotMatch(r.stdout+r.stderr,/declares `MAX_STRATIFIED_EXACT_WIDTH`, which no watched file exports/);
});
test('its value is held to the ledger\u2019s',()=>{
  const r=run(l=>watching(l,1000));
  assert.match(r.stdout+r.stderr,/`MAX_STRATIFIED_EXACT_WIDTH` is 4,096 in kernel\/src\/lib\.rs and 1,000 in widgets\/caps\.json/);
});
test('a watched Rust file\u2019s undeclared MAX_ constant is named',()=>{
  const r=run(l=>watching(l,4096));
  assert.match(r.stdout+r.stderr,/kernel\/src\/lib\.rs exports `MAX_EXACT_COUNT`/);
});
