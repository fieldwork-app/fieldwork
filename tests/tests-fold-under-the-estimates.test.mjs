import test from 'node:test';
import assert from 'node:assert/strict';
import {computeTwoByTwo} from '../build/two-by-two.js';
import {twoByTwoMarkup} from '../build/two-by-two-view.js';

/** THE TESTS FOLD UNDER THE ESTIMATES (0.212 item 1; experiment 237). The estimates and their intervals are what the
 *  eye meets; the chi-squares and exact tests sit in a closed "Statistical tests" section after them, and no p value
 *  stands above an estimate. Where the smallest expected count is under 5, the section's own label says that Fisher's
 *  exact test applies, so the reader who opens it goes to that row. */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const table=rows=>({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,
  rows:rows.map(([e,o,value])=>({key:{e,o},value}))});
const REQUEST={exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95};
const fold=html=>/<details class="two-by-two-tests-fold"[^>]*>\s*<summary>([^<]*)<\/summary>\s*<table class="two-by-two-tests"/.exec(html);

test('the tests are folded, closed, after the estimates; small counts name Fisher\'s exact test',()=>{
  const small=twoByTwoMarkup(computeTwoByTwo(table([['y','ill',3],['y','well',1],['n','ill',1],['n','well',3]]),REQUEST),esc);
  const found=fold(small);
  assert.ok(found,'the tests table sits in a closed section');
  assert.ok(!/<details class="two-by-two-tests-fold"[^>]*\sopen/.test(small),'closed');
  assert.equal(found[1],'Statistical tests: the smallest expected count is under 5, so Fisher’s exact test applies');
  assert.ok(small.indexOf('two-by-two-estimates')<small.indexOf('two-by-two-tests-fold'),'after the estimates');
  // A p value as this markup writes one: a "p, …-tailed" heading or "p value". "mid-P exact" names an interval's method.
  assert.ok(!/(^|\s)p(,| value)/.test(small.slice(0,small.indexOf('two-by-two-tests-fold')).replace(/<[^>]+>/g,' ')),'no p value above');
  assert.match(small.slice(small.indexOf('two-by-two-tests-fold')),/p, two-tailed/);
  const large=twoByTwoMarkup(computeTwoByTwo(table([['y','ill',30],['y','well',10],['n','ill',10],['n','well',30]]),REQUEST),esc);
  assert.equal(fold(large)[1],'Statistical tests');
});
