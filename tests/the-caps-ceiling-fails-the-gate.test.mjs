/** THE CEILING ON CHOSEN DISCOVERY CAPS FAILS THE GATE (found 2026-12-27, 0.237 item 34). `scripts/validate-caps.mjs`
 *  pushed the ceiling's two problems -- more discovery caps resting on an unmeasured number than the ceiling, or fewer
 *  -- after it had already decided whether to exit, so neither ever failed. The rule says the ceiling "may never be
 *  raised"; until this, nothing held it. Run on a copy of the ledger whose ceiling is one below the count. */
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

test('the ledger as it stands passes',()=>{assert.equal(run(l=>l).status,0);});
test('a ceiling below the chosen discovery caps fails',()=>{
  const r=run(l=>({...l,chosenDiscoveryCeiling:l.chosenDiscoveryCeiling-1}));
  assert.equal(r.status,1,r.stdout+r.stderr);assert.match(r.stderr,/against a ceiling/);});
test('a ceiling above them fails too, so it is lowered',()=>{
  const r=run(l=>({...l,chosenDiscoveryCeiling:l.chosenDiscoveryCeiling+1}));
  assert.equal(r.status,1,r.stdout+r.stderr);assert.match(r.stderr,/Lower it/);});
// A DERIVED NUMBER STILL COUNTS (moved here 2026-12-29, when the last derived discovery cap was decided and the live
// ledger stopped holding one): a discovery cap derived rather than measured or decided is over a ceiling of 0.
test('a derived discovery cap counts against the ceiling',()=>{
  const r=run(l=>({...l,caps:l.caps.map(c=>c.id==='attempt-seconds'?{...c,basis:'derived'}:c)}));
  assert.equal(r.status,1,r.stdout+r.stderr);assert.match(r.stderr,/against a ceiling/);});
