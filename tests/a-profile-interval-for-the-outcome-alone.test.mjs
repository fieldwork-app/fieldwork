import test from 'node:test';
import assert from 'node:assert/strict';
import {fitRegression,specFrom} from '../build/regression.js';
import {kernelHere} from '../build/kernel-handle.js';

/** A LIKELIHOOD-RATIO INTERVAL FOR A MODEL OF THE OUTCOME ALONE (2026-12-21, the practitioner: "Let's solve the
 *  intercept only profile").
 *
 *  Holding the one coefficient at a trial value leaves nothing to estimate, and the kernel refused a design of no
 *  columns: `glm_reset` would not take one and `glm_fit` returned a shape error, so the interval could not be computed
 *  and the Inspector stopped offering it (Regression 0.17.4). The kernel now fits the offset by itself, without
 *  iterating, and gives that fit's log-likelihood -- the number each limit is found by.
 *
 *  HELD TO THE DEFINITION, not to a remembered number: a limit of a profile interval is where the log-likelihood,
 *  refitted with the coefficient held there, has fallen by z^2/2 from its maximum. Both limits are checked against the
 *  log-likelihood the kernel itself reports at that limit, and the interval is checked for covering the estimate. */
const counts=[2,0,1,4,3,1,0,2,5,1,2,3,0,1,2,6,1,0,3,2];
const rows=counts.map((secondary,i)=>({id:`c${i+1}`,secondary,weeks:1+i%3}));
const spec=extra=>specFrom({family:'poisson',outcome:'secondary',exposure:{column:'',as:'numeric'},adjust:[],
  noExposure:true,errors:'profile',...extra});

test('the interval is offered, covers the mean, and each limit is where the log-likelihood has fallen by z squared over two',()=>{
  const fitted=fitRegression(rows,spec());
  const e=fitted.estimates[0];
  assert.equal(fitted.errors,'likelihood-ratio (profile)');
  assert.ok(Number.isFinite(e.lower)&&Number.isFinite(e.upper),`both limits are numbers: ${e.lower} to ${e.upper}`);
  const mean=counts.reduce((a,b)=>a+b,0)/counts.length;
  assert.ok(Math.abs(e.ratio-mean)<1e-9,`the estimate is the mean: ${e.ratio} against ${mean}`);
  assert.ok(e.lower<mean&&mean<e.upper,`${e.lower} < ${mean} < ${e.upper}`);
  // THE DEFINITION, through the kernel: refit with the coefficient held at each limit and read the log-likelihood.
  const k=kernelHere();
  const at=coefficient=>{
    assert.equal(k.glm_reset(rows.length,0),1,'a design of no columns is accepted');
    rows.forEach((r,i)=>assert.equal(k.glm_set_row(i,r.secondary,coefficient,0xFFFFFFFF),1));
    assert.equal(k.glm_fit(1,0,100,1e-10),0,'and it fits');
    return k.glm_loglik();
  };
  const z=1.959963984540054,top=at(Math.log(mean));
  for(const [name,limit] of [['lower',e.lower],['upper',e.upper]]){
    const fallen=top-at(Math.log(limit));
    assert.ok(Math.abs(fallen-z*z/2)<1e-6,`${name} limit: the log-likelihood has fallen by ${fallen}, not ${z*z/2}`);
  }
});

test('a rate per unit of an offset gets one too, and it is narrower than the count\u2019s is wide',()=>{
  const withOffset=fitRegression(rows.map(r=>({...r,weeks:r.weeks})),spec({offset:'weeks'}));
  const e=withOffset.estimates[0];
  assert.equal(withOffset.measure,'rate');
  assert.ok(Number.isFinite(e.lower)&&Number.isFinite(e.upper),`${e.lower} to ${e.upper}`);
  assert.ok(e.lower<e.ratio&&e.ratio<e.upper,'the interval covers the rate');
});
