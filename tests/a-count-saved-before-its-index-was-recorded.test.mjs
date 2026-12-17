import test from 'node:test';
import assert from 'node:assert/strict';
import {citationNote} from '../build/literature-search.js';

/** A SEARCH SAVED BEFORE 0.9.0 HAS COUNTS AND NO INDEXES, and the sentence has to survive that.
 *
 *  `citedBySource` arrived with `find_literature_for_terms` 0.9.0, in this batch. Every search kept before it has
 *  `citedBy` populated and `citedBySource` absent on every work -- measured on the pinned catalogue bundles
 *  `example-2026-open-access-epi-journals` (23,139 counted of 25,749, none attributed) and `example-2026-drc-ebola`
 *  (1,122 of 1,283, none attributed), each of which searched OpenAlex, Europe PMC and PMC.
 *
 *  Before this fix the single-index branch ran on an EMPTY index list and read `SOURCE_NAMES[undefined]`, so the
 *  receipt said "Citation counts are undefined's" -- found by a second reader on PR #63. The receipt's
 *  `fw:citationIndexCount` had the matching fault: it counted a Set that still held `undefined`, so a corpus with no
 *  recorded index at all asserted ONE index.
 *
 *  Nothing can recover whose those counts are. The sentence says so, which is the whole point of the pair. */

const work=(over)=>({key:'10.1/x',doi:'10.1/x',title:'T',authors:'A',ids:{},foundIn:['openalex'],...over});

test('a count whose index was never recorded is not attributed to an index',()=>{
  const said=citationNote([work({citedBy:41}),work({key:'b',doi:'b',citedBy:12}),work({key:'c',doi:'c'})]);
  // NOT "undefined's", and not any index's.
  assert.doesNotMatch(said[0],/undefined/);
  assert.doesNotMatch(said[0],/OpenAlex's|Europe PMC's/);
  // WHAT IS TRUE INSTEAD: the counts are there, and whose they are was not kept.
  assert.match(said[0],/saved before each count's index was recorded/);
  assert.match(said[0],/2 of 3 works/);
  assert.match(said[0],/1 work has no count, which is not a count of zero/);
});

test('counts with an index and counts without it are told apart',()=>{
  const said=citationNote([work({citedBy:41,citedBySource:'openalex'}),
    work({key:'b',doi:'b',citedBy:12}),work({key:'c',doi:'c',citedBy:7})]);
  // THE ONE THAT NAMES ITS INDEX is attributed to exactly that index, and to nothing else.
  assert.match(said[0],/Citation counts are OpenAlex's, for 1 of 3 works/);
  // THE TWO THAT DO NOT are reported separately, not folded into OpenAlex's tally.
  assert.match(said[0],/2 further counts were saved before their index was recorded/);
  assert.doesNotMatch(said[0],/for 3 of 3 works/);
});

test("one work without a count reads as one work, not as '1 works'",()=>{
  const said=citationNote([work({citedBy:41,citedBySource:'openalex'}),work({key:'b',doi:'b'})]);
  assert.match(said[0],/1 work has no count/);
  assert.doesNotMatch(said[0],/1 works have no count/);
});
