import test from 'node:test';
import assert from 'node:assert/strict';
import {DESIGN_QUESTIONS} from '../build/study-design-questions.js';

/** ITEM 28 (0.237; the practitioner, 2026-12-24: "Build matched, word C2.2"). Study design named two analyses and the
 *  application could not follow either. Matched case-control data now have their analysis here, so CC4.2 and CC4.3
 *  say where it is; varying follow-up has person-time rates here and survival curves not, so C2.2 says both plainly. */
const option=id=>DESIGN_QUESTIONS.flatMap(q=>q.options).find(o=>o.id===id);

// SURVIVAL CURVES HERE TOO since 2026-12-26 (data-1, experiment 265): C2.2 names Time to event, and no longer says to
// run them elsewhere.
test('a cohort with varying follow-up is told where its rates and its survival curves run',()=>{
  const c=option('C2.2').caveat;
  assert.match(c,/Rate with a denominator/);assert.match(c,/person-time/);
  assert.match(c,/Time to event/);assert.doesNotMatch(c,/elsewhere|not computed here/i);
});

test('matched controls are told where the matched analysis runs, and the two-by-two is no longer said to perform none',()=>{
  for(const id of ['CC4.2','CC4.3']){
    const c=option(id).caveat;
    assert.match(c,/Two-by-two/,id);assert.match(c,/conditional logistic regression/i,id);assert.match(c,/matched sets/i,id);
  }
  assert.doesNotMatch(option('CC4.2').caveat,/so it cannot perform either/);
});
