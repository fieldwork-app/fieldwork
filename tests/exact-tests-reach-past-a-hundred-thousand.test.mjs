/** THE EXACT TESTS REACH AS FAR AS TIME TAKES THEM (0.237 item 34; the practitioner, 2026-12-27: "Remove all three").
 *  Fisher's exact test stopped where more than 100,000 tables share the margins, and the matched pairs' exact test and
 *  interval past 100,000 discordant pairs. Both were chosen numbers: at the limit the test took 6 ms and its interval
 *  340 ms, growing in step with the count (docs/audits/limits-outside-the-ledger.md, The 20 owed). Now only counts past
 *  the largest whole number a double holds are refused, as before. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {twoByTwoTests} from '../build/two-by-two.js';
import {matchedFigures} from '../build/two-by-two-matched.js';

test('Fisher and mid-P exact are given where more than 100,000 tables share the margins',()=>{
  // 240,000 people, half exposed and half ill: 120,001 tables share these margins.
  const tests=twoByTwoTests(60000,60000,59000,61000,'Y','N').filter(t=>/exact/.test(t.name));
  assert.equal(tests.length,2);
  for(const t of tests){
    assert.equal(t.unavailable,null,`${t.name}: ${t.unavailable}`);
    assert.ok(t.oneTailed>0&&t.oneTailed<0.01,`${t.name}: ${t.oneTailed}`);
  }
});

test('the matched pairs\u2019 exact test and interval are given past 100,000 discordant pairs',()=>{
  const m={column:'set',shape:'pairs',pairs:{both:10,caseOnly:61000,controlOnly:60000,neither:10},byControls:{1:121020},
    shapes:[],sets:121020,included:121020,excluded:{},unmatchedRows:0};
  const {estimates,tests}=matchedFigures(m,95);
  const or=estimates.find(e=>/matched pairs/.test(e.name));
  assert.ok(or.lower>1&&or.lower<61000/60000&&or.upper>61000/60000,`${or.lower} to ${or.upper}`);
  for(const t of tests.filter(t=>/exact/i.test(t.name)))assert.equal(t.unavailable,null,`${t.name}: ${t.unavailable}`);
});

test('a count past the largest whole number a double holds is still refused, and says so',()=>{
  const [t]=twoByTwoTests(2**53,1,1,1,'Y','N').filter(t=>/Fisher/.test(t.name));
  assert.match(t.unavailable,/largest whole number/);
});
