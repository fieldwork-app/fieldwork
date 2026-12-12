/** A CANCELLED BLOB IS SET ASIDE ONLY WHERE IT WAS SEEN (Gemini's review of PR #43, 2026-12-11): in WebKit, and as a page
 *  is left. Anywhere else the same wording is what an early revokeObjectURL gives, a defect a test should report. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {collectPageErrors} from './page-errors.mjs';

const BLOB='Fetch API cannot load blob:http://127.0.0.1:4174/0b6f0c2e-4a3b-4c1d-9e8f-123456789abc due to access control checks.';
const fakePage=engine=>{
  const handlers={};const frame={};
  return {page:{on:(event,fn)=>{(handlers[event]??=[]).push(fn);},mainFrame:()=>frame,
      context:()=>({browser:()=>({browserType:()=>({name:()=>engine})})})},
    emit:(event,value)=>(handlers[event]??[]).forEach(fn=>fn(value)),
    navigation:{isNavigationRequest:()=>true,frame:()=>frame}};
};

test('in Chromium a cancelled-blob message is reported', () => {
  const f=fakePage('chromium');const errors=collectPageErrors(f.page);
  f.emit('request',f.navigation);f.emit('pageerror',{name:'TypeError',message:BLOB});
  assert.deepEqual(errors,[BLOB]);
});

test('in WebKit it is set aside as the page is left, and reported when no navigation is under way', () => {
  const f=fakePage('webkit');const errors=collectPageErrors(f.page);
  f.emit('pageerror',{name:'TypeError',message:BLOB});
  assert.deepEqual(errors,[BLOB]);
  f.emit('request',f.navigation);f.emit('pageerror',{name:'TypeError',message:BLOB});
  assert.deepEqual(errors,[BLOB]);
});
