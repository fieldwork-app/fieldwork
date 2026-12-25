import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {lessonsAtPin} from '../scripts/lesson-pin.mjs';

/** A LESSON IS READ AT THE COMMIT ITS LEDGER PINS (ped-6, 0.237): validate:lab-notebooks read dive-deeper's working
 *  files, so a lesson written and not committed, or committed after the pin, passed here and 404s for a reader of
 *  the pinned site. The pin's age is reported, never failed on (emergence-cannot-be-mandated). */
// Away from the machine's own git settings: a global notebook filter would rewrite these files as they are added.
const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{encoding:'utf8',env:{...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1',
  GIT_AUTHOR_NAME:'t',GIT_AUTHOR_EMAIL:'t@example.org',GIT_COMMITTER_NAME:'t',GIT_COMMITTER_EMAIL:'t@example.org'}}).trim();
const repo=()=>{
  const dir=mkdtempSync(join(tmpdir(),'lesson-pin-'));
  git(dir,'init','-q','-b','main');mkdirSync(join(dir,'content'));
  writeFileSync(join(dir,'content/a.ipynb'),'{}');git(dir,'add','.');git(dir,'commit','-q','-m','a');
  const pin=git(dir,'rev-parse','HEAD');
  writeFileSync(join(dir,'content/b.ipynb'),'{}');git(dir,'add','.');git(dir,'commit','-q','-m','b');
  return {dir,pin};
};

test('a lesson the pinned commit does not hold is a problem, even when the checkout has it',()=>{
  const {dir,pin}=repo();
  try{
    const read=lessonsAtPin(dir,pin,['a.ipynb','b.ipynb']);
    assert.deepEqual(read.missing,['b.ipynb']);
    assert.equal(read.known,true);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('the pin\'s age is counted in commits behind the checkout, and is not a problem',()=>{
  const {dir,pin}=repo();
  try{
    const read=lessonsAtPin(dir,pin,['a.ipynb']);
    assert.deepEqual(read.missing,[]);
    assert.equal(read.behind,1);
    assert.match(read.date,/^\d{4}-\d{2}-\d{2}$/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('a pin the checkout does not know is said, not guessed at',()=>{
  const {dir}=repo();
  try{
    const read=lessonsAtPin(dir,'0'.repeat(40),['a.ipynb']);
    assert.equal(read.known,false);
    assert.deepEqual(read.missing,[]);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
