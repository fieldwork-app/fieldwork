import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeWorks,citationNote} from '../build/literature-search.js';

/** A CITATION COUNT IS NOT A PROPERTY OF A WORK. Experiment 261's citation window question.
 *
 *  OpenAlex and Europe PMC both give one, and they are not the same number: each counts the citing works its own
 *  index holds. `mergeWorks` fills an absent field from whichever source has it, so a corpus searched in both carries
 *  some counts from one and some from the other, with nothing recording which. Added together they are not a total of
 *  anything, and the arithmetic looks perfectly ordinary.
 *
 *  So the count now travels with the source that gave it, as a PAIR: the two are copied together or not at all. That
 *  is the whole of the mechanism, and 261's section 1a is clear that it is a LIMITATION until something refuses to
 *  total two sources. Nothing refuses yet.
 *
 *  RETRACTION IS THREE-VALUED, not two. OpenAlex states it; Europe PMC's record, as read here, does not. A work found
 *  only in Europe PMC is NOT CHECKED, which is a different fact from not retracted, and undefined says so. */

const work=(over)=>({key:'10.1/x',doi:'10.1/x',title:'T',authors:'A',ids:{},foundIn:['openalex'],...over});

test('a citation count and the source that gave it travel together, or not at all',()=>{
  const fromOpenAlex=work({citedBy:41,citedBySource:'openalex'});
  const fromEuropePmc=work({citedBy:12,citedBySource:'europe-pmc',foundIn:['europe-pmc'],ids:{pmid:'9'}});
  // THE FIRST SOURCE'S COUNT STANDS, as it did before, and now says whose it is.
  const merged=mergeWorks([[fromOpenAlex],[fromEuropePmc]]);
  assert.equal(merged.length,1);
  assert.equal(merged[0].citedBy,41);
  assert.equal(merged[0].citedBySource,'openalex');
  // FILLED FROM THE SECOND SOURCE, the pair together: the count was absent, so the source must come with it.
  const filled=mergeWorks([[work({})],[fromEuropePmc]]);
  assert.equal(filled[0].citedBy,12);
  assert.equal(filled[0].citedBySource,'europe-pmc','a count filled from another source must not keep the first source’s name, or carry none');
  // A COUNT WITHOUT A SOURCE IS NOT CARRIED INTO ONE THAT HAS NEITHER: the pair is the unit.
  const unnamed=mergeWorks([[work({})],[work({citedBy:7,foundIn:['pmc'],ids:{pmcid:'PMC1'}})]]);
  assert.equal(unnamed[0].citedBy,undefined,'a count whose source is unknown is not a count this corpus can use');
  assert.equal(unnamed[0].citedBySource,undefined);
});

test('a work found in two indexes keeps one count, and the corpus can say which indexes it mixes',()=>{
  const corpus=mergeWorks([
    [work({key:'a',doi:'a',citedBy:41,citedBySource:'openalex'})],
    [work({key:'b',doi:'b',citedBy:12,citedBySource:'europe-pmc',foundIn:['europe-pmc']}),
     work({key:'c',doi:'c',foundIn:['europe-pmc']})]]);
  const sources=[...new Set(corpus.map(w=>w.citedBySource).filter(Boolean))].sort();
  assert.deepEqual(sources,['europe-pmc','openalex']);
  // THE FIGURE THAT IS NOT A TOTAL: added up, these are 53 of nothing. The test records that the arithmetic is
  // available and meaningless, which is why 1a asks for a refusal before calling this a check.
  assert.equal(corpus.reduce((t,w)=>t+(w.citedBy??0),0),53);
  assert.equal(corpus.filter(w=>w.citedBy===undefined).length,1,'a work no index gave a count for is not a zero');
});

test('not retracted and not checked are two different facts',()=>{
  const checked=work({isRetracted:false,retractedBy:'openalex'});
  const retracted=work({isRetracted:true,retractedBy:'openalex'});
  const unchecked=work({foundIn:['europe-pmc'],ids:{pmid:'9'}});
  assert.equal(mergeWorks([[checked]])[0].isRetracted,false);
  assert.equal(mergeWorks([[retracted]])[0].isRetracted,true);
  assert.equal(mergeWorks([[unchecked]])[0].isRetracted,undefined,'undefined is not checked, and must not read as false');
  // A SOURCE THAT CHECKED FILLS ONE THAT DID NOT, with its name, so "not retracted" always says who says so.
  const filled=mergeWorks([[work({key:'z',doi:'z',foundIn:['europe-pmc']})],[work({key:'z',doi:'z',isRetracted:true,retractedBy:'openalex'})]]);
  assert.equal(filled[0].isRetracted,true);
  assert.equal(filled[0].retractedBy,'openalex');
  // AND A STATED RETRACTION IS NOT OVERWRITTEN by a source that says nothing.
  const kept=mergeWorks([[work({key:'y',doi:'y',isRetracted:true,retractedBy:'openalex'})],[work({key:'y',doi:'y',foundIn:['europe-pmc']})]]);
  assert.equal(kept[0].isRetracted,true);
});

/** The column cannot say row by row what the number means, so the receipt does. */
test('the receipt says whose counts these are, and refuses to call two indexes a total',()=>{
  const one=citationNote([work({citedBy:41,citedBySource:'openalex'}),work({key:'b',doi:'b'})]);
  assert.match(one[0],/Citation counts are OpenAlex's, for 1 of 2 works/);
  // SUPERSEDED 2026-12-17 (PR #63 review): the sentence said "1 works have no count". One work has a count or has
  // none; the plural was a defect in the prose, not a fact this test was holding.
  assert.match(one[0],/1 work has no count, which is not a count of zero/);
  const two=citationNote([work({citedBy:41,citedBySource:'openalex'}),
    work({key:'b',doi:'b',citedBy:12,citedBySource:'europe-pmc',foundIn:['europe-pmc']})]);
  assert.match(two[0],/COME FROM 2 INDEXES and may not be added or compared/);
  assert.match(two[0],/OpenAlex counted 1/);
  assert.match(two[0],/Europe PMC counted 1/);
  // No counts at all: nothing is said about citations rather than a zero being implied.
  assert.deepEqual(citationNote([work({})]),[]);
});

test('the receipt counts what nobody checked for retraction, which is not what is clean',()=>{
  const said=citationNote([work({isRetracted:true,retractedBy:'openalex'}),
    work({key:'b',doi:'b',isRetracted:false,retractedBy:'openalex'}),
    work({key:'c',doi:'c',foundIn:['europe-pmc']})]);
  const line=said.find(t=>/Retraction/.test(t));
  assert.match(line,/1 marked retracted, 1 of 3 not checked/);
  assert.match(line,/Not checked is not the same as not retracted/);
  // Where no source checked at all, the sentence is not written: there is nothing to report but an absence the
  // coverage caveat already carries.
  assert.equal(citationNote([work({foundIn:['europe-pmc']})]).find(t=>/Retraction/.test(t)),undefined);
});
