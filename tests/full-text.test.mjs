import test from 'node:test';
import assert from 'node:assert/strict';
import {quoteSelector,findQuote,fetchFullText,plain,licenceName} from '../build/full-text.js';
import {keepMark,noteOnMark,noteInForce,decide} from '../build/appraise-works.js';

// A PAPER'S TEXT, MARKED (experiment 240). A kept passage is a W3C TextQuoteSelector: its words, with what stands before
// and after, so it is found again in a later copy of the text, at the right one of several places it occurs.
const para='The programme trained 40 residents. The programme trained 40 residents again in 2019, and 12 more in 2020.';

test('a passage is kept with what stands either side, and found again at its own place',()=>{
  const second=para.indexOf('The programme',5),s=quoteSelector(para,second,second+'The programme trained 40 residents'.length);
  assert.deepEqual([s.type,s.exact],['TextQuoteSelector','The programme trained 40 residents']);
  const end=second+'The programme trained 40 residents'.length;
  assert.equal(s.suffix,para.slice(end,end+32),'32 characters after');assert.equal(s.suffix.length,32);
  assert.equal(s.prefix,para.slice(second-32,second),'32 characters before');
  assert.equal(findQuote(para,s),second,'the second time the words occur, by its context');
  assert.equal(findQuote('A different paragraph.',s),-1);
  // A later copy with a word changed before it: the words are still found.
  const later=para.replace('residents.','fellows.');
  assert.equal(findQuote(later,s),later.indexOf('The programme',5));
  assert.throws(()=>quoteSelector(para,5,5),/Select some words/);
  assert.equal(plain('  a\n\t b  '),'a b');
});

test('not held and unavailable now are said apart, and a DOI is looked up first',async()=>{
  const asked=[];
  const answer=(status,body)=>async url=>{asked.push(url);return new Response(typeof body==='string'?body:JSON.stringify(body),{status});};
  const notHeld=await fetchFullText({doi:'10.1/x'},()=>{throw new Error('not read');},answer(200,{resultList:{result:[]}}));
  assert.equal(notHeld.status,'not-held');assert.match(asked[0],/search\?query=DOI%3A%2210\.1%2Fx%22/);
  const down=await fetchFullText({pmcid:'PMC1'},()=>{throw new Error('not read');},answer(503,'busy'));
  assert.equal(down.status,'unavailable');assert.match(down.said,/answered 503.*Try again/);
  const gone=await fetchFullText({pmcid:'PMC1'},()=>{throw new Error('not read');},answer(404,''));
  assert.equal(gone.status,'not-held');
  const offline=await fetchFullText({pmcid:'PMC1'},()=>{throw new Error('not read');},async()=>{throw new TypeError('Failed to fetch');});
  assert.equal(offline.status,'unavailable');
});

test('a kept passage and the note from it are kept with who and when; a decision keeps them',()=>{
  const by={name:'Test Practitioner'},sel=quoteSelector(para,0,10);
  assert.throws(()=>keepMark(undefined,{work:'w',pmcid:'PMC1',section:'Results',selector:sel,licence:'CC BY',read:'t'},undefined,'t'),/identity/);
  let a=keepMark(undefined,{work:'w',pmcid:'PMC1',section:'Results',selector:sel,licence:'CC BY',read:'2026-12-02T10:00:00Z'},by,'2026-12-02T10:00:00Z');
  assert.equal(a.marks[0].id,'mark-1');assert.equal(a.marks[0].by.name,'Test Practitioner');
  a=noteOnMark(a,'mark-1','Forty trained in the first cohort.',by,'2026-12-02T10:01:00Z');
  a=noteOnMark(a,'mark-1','Forty residents in the first cohort.',by,'2026-12-02T10:02:00Z');
  assert.equal(noteInForce(a,'mark-1').words,'Forty residents in the first cohort.');
  assert.equal(a.markNotes.length,2,'the earlier note stays');
  assert.throws(()=>noteOnMark(a,'mark-9','x',by,'t'),/not kept/);
  a=decide(a,{work:'w',stage:'title-abstract',decision:'include',reasons:['setting']},by,'2026-12-02T10:03:00Z');
  assert.equal(a.marks.length,1,'deciding keeps the passages');assert.equal(a.markNotes.length,2);
});

test('a licence named as a reader names it, the statement kept',()=>{
  // The statement Frontiers' JATS carries, as Europe PMC sent it on 2026-12-02 (experiment 240's trial).
  const frontiers='This is an open-access article distributed under the terms of the Creative Commons Attribution License (CC BY). The use, distribution or reproduction in other forums is permitted.';
  assert.equal(licenceName(frontiers),'CC BY');
  assert.equal(licenceName('x','https://creativecommons.org/licenses/by-nc/4.0/'),'CC BY-NC 4.0');
  assert.equal(licenceName('x','https://creativecommons.org/publicdomain/zero/1.0/'),'CC0');
  assert.equal(licenceName('All rights reserved.'),'All rights reserved.');
});
