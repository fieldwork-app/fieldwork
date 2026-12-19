import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';
import {labReader,labHasCommit} from '../scripts/lab-source.mjs';

/** PARITY IS ABOUT THE PINNED LAB, NOT THE CLONE BESIDE THIS ONE (0.234 item 6, 2026-12-17).
 *
 *  `widgets/parity.json` pins the Validation Lab commit each claim is about, and CI checks the lab out at that pin.
 *  A local `validate:parity` read the sibling working copy instead. A result file whose CONTENT differs fails on its
 *  digest, so that much was safe; what it could not catch is a result file that exists in the working copy and not in
 *  the pin -- a lab check written but unpushed, or pushed but unpinned. The digest matches, the check passes, and the
 *  ledger records parity against a commit that does not hold the evidence.
 *
 *  These build a small git repository rather than reaching for the real lab, so the test says the same thing on any
 *  machine and never depends on what somebody left in their checkout. */

const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{encoding:'utf8'});

function labAtTwoStates(){
  const root=mkdtempSync(join(tmpdir(),'fw-lab-'));
  git(root,'init','-q');
  git(root,'config','user.email','test@example.invalid');
  git(root,'config','user.name','Test');
  mkdirSync(join(root,'results'),{recursive:true});
  writeFileSync(join(root,'results','check-1.json'),'{"check":"pinned"}\n');
  git(root,'add','-A');git(root,'commit','-qm','pinned state');
  const commit=git(root,'rev-parse','HEAD').trim();
  // The working copy then moves on, as a clone does while somebody writes the next check.
  writeFileSync(join(root,'results','check-1.json'),'{"check":"working copy"}\n');
  writeFileSync(join(root,'results','check-2.json'),'{"check":"never pinned"}\n');
  return {root,commit};
}

test('the evidence is read out of the pinned commit, not the working copy',async()=>{
  const {root,commit}=labAtTwoStates();
  try{
    const reader=labReader({lab:root,commit});
    assert.equal(JSON.parse(await reader.read('results/check-1.json')).check,'pinned');
    assert.ok(reader.fromPin);
    assert.match(reader.describe(),/pinned commit/);
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('a result file the pin does not hold is a failure, not a pass',async()=>{
  const {root,commit}=labAtTwoStates();
  try{
    const reader=labReader({lab:root,commit});
    // THE CASE THE DIGEST CANNOT CATCH: present in the clone, absent from the pin.
    // The old strategy, spelled out so the defect is visible rather than described: reading the filesystem finds the
    // file and hands back content a digest would happily match. This assertion is what the fix has to change.
    const asItWas=await readFile(join(root,'results','check-2.json'),'utf8');
    assert.equal(JSON.parse(asItWas).check,'never pinned');
    // Reading the pin raises instead, exactly as a missing file did, so the entry is reported rather than verified
    // against something the pin does not hold.
    await assert.rejects(()=>reader.read('results/check-2.json'));
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('reading the working copy is possible, and says that is what it did',async()=>{
  const {root,commit}=labAtTwoStates();
  try{
    const reader=labReader({lab:root,commit,workingCopy:true});
    assert.equal(JSON.parse(await reader.read('results/check-1.json')).check,'working copy');
    assert.equal(reader.fromPin,false);
    // A run that read the clone must never be reported as a run about the pin.
    assert.match(reader.describe(),/NOT the pin/);
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('a pin the checkout does not hold is detected before anything is read',async()=>{
  const {root}=labAtTwoStates();
  try{
    assert.equal(await labHasCommit(root,'0'.repeat(40)),false);
    assert.equal(await labHasCommit(join(root,'no-such-place'),'0'.repeat(40)),false);
  }finally{rmSync(root,{recursive:true,force:true});}
});
