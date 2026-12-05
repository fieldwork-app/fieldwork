import test from 'node:test';
import assert from 'node:assert/strict';
import {repositoryRecipients,confirmedPrints} from '../build/repository-recipients.js';

/** WHO A SHARED PROJECT IS SEALED FOR (the independent review of 2026-12-02, encryption-1): a key in project.json is sealed for only
 *  when GitHub publishes the member's signing key, or this device confirmed its print. */
const member=(login,extra={})=>({login,role:'co-author',since:'2026-12-01',...extra});
const check=(published=new Set())=>({verify:async(_a,_k,_s,sig)=>sig==='good',print:async key=>`print-${key}`,published:async m=>published.has(m.login),readable:async()=>true});

test('a signed key is sealed for when GitHub publishes the signing key, and otherwise waits to be confirmed',async()=>{
  const members=[member('ada',{name:'Ada',sealKey:'A',algorithm:'Ed25519',publicKey:'p',signature:'good'}),
    member('ben',{name:'Ben',sealKey:'B',algorithm:'Ed25519',publicKey:'q',signature:'good'})];
  const r=await repositoryRecipients(members,'ME',new Set(),check(new Set(['ada'])));
  assert.deepEqual(r.keys,['ME','A']);
  assert.deepEqual(r.unconfirmed,[{login:'ben',name:'Ben',key:'B'}]);
});

test('a given key is never vouched for by GitHub: confirmed here, or named',async()=>{
  const members=[member('rev',{givenKey:'G',givenBy:'Someone'})];
  const r=await repositoryRecipients(members,'ME',new Set(),check(new Set(['rev'])));
  assert.deepEqual(r.keys,['ME']);
  assert.deepEqual(r.unconfirmed,[{login:'rev',name:'rev',key:'G',givenBy:'Someone'}]);
  const ok=await repositoryRecipients(members,'ME',new Set(['print-G']),check());
  assert.deepEqual(ok.keys,['ME','G']);assert.deepEqual(ok.unconfirmed,[]);
});

test('a key whose signature does not check is not theirs: the given key stands in, or nothing',async()=>{
  const forged=member('jlt',{sealKey:'F',algorithm:'Ed25519',publicKey:'p',signature:'bad'});
  const r=await repositoryRecipients([forged],'ME',new Set(['print-F']),check(new Set(['jlt'])));
  assert.deepEqual(r.keys,['ME']);assert.deepEqual(r.without,['jlt']);
});

test('a project saved before prints were kept confirms what it last sealed for',()=>{
  assert.deepEqual([...confirmedPrints({sealedFor:'aaaa-bbbb,cccc-dddd'})],['aaaa-bbbb','cccc-dddd']);
  assert.deepEqual([...confirmedPrints({sealedFor:'aaaa-bbbb',confirmedKeys:['eeee']})],['eeee']);
  assert.deepEqual([...confirmedPrints(undefined)],[]);
});

/** encryption-5 (the independent review of 2026-12-02): a member's key that is not a key, anyone able to write to
 *  project.json can put one there, stopped every encrypted save for everyone with an opaque error. It is named and left
 *  out; the others are sealed for. */
test('a member key that is not a key is named and left out; the save goes on for the rest',async()=>{
  const members=[member('ada',{name:'Ada',givenKey:'not base64 at all!'}),member('ben',{name:'Ben',givenKey:'B'})];
  const strict={...check(),print:async key=>{if(key.includes(' '))throw new Error('InvalidCharacterError');return `print-${key}`;},
    readable:async key=>!key.includes(' ')};
  const r=await repositoryRecipients(members,'ME',new Set(['print-B']),strict);
  assert.deepEqual(r.keys,['ME','B']);
  assert.deepEqual(r.unreadable,['Ada']);
});
