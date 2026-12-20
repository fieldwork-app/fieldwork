import test from 'node:test';
import assert from 'node:assert/strict';
import {adjustedP,MULTIPLICITY_NAMES} from '../build/multiplicity.js';

/** ADJUSTED p, FOR MANY TESTS AT ONCE (audit finding stat-3; the practitioner, 2026-12-19: "Let's carry out the rest of
 *  the recommendations"). Holm's step-down and Benjamini and Hochberg's false discovery rate, against statsmodels 0.15.0
 *  `multipletests` ('holm', 'fdr_bh') on the same p-values, ties and the shuffles' floor of 0.001 included. */
const REF={"mixed":{"p":[0.001,0.008,0.039,0.041,0.042,0.06,0.074,0.205,0.212,0.216],"holm":[0.01,0.07200000000000001,0.312,0.312,0.312,0.312,0.312,0.615,0.615,0.615],"fdr":[0.01,0.04,0.084,0.084,0.084,0.1,0.10571428571428572,0.216,0.216,0.216]},
  "ties":{"p":[0.01,0.01,0.03,0.03,0.5,0.001,0.001],"holm":[0.05,0.05,0.09,0.09,0.5,0.007,0.007],"fdr":[0.0175,0.0175,0.035,0.035,0.5,0.0035,0.0035]},
  "floor":{"p":[0.001,0.001,0.001,0.001,0.001,0.002,0.004,0.5,0.9,1.0],"holm":[0.01,0.01,0.01,0.01,0.01,0.01,0.016,1.0,1.0,1.0],"fdr":[0.002,0.002,0.002,0.002,0.002,0.0033333333333333335,0.005714285714285715,0.625,1.0,1.0]},
  "one":{"p":[0.03],"holm":[0.03],"fdr":[0.03]}};

test('Holm and Benjamini-Hochberg agree with statsmodels to 1e-12, ties and the shuffles\' floor included',()=>{
  for(const [name,c] of Object.entries(REF))for(const method of ['holm','fdr']){
    const got=adjustedP(c.p,method);
    got.forEach((q,i)=>assert.ok(Math.abs(q-c[method][i])<=1e-12,`${name} ${method} ${i}: ${q} against ${c[method][i]}`));}
});

test('none returns the p-values as they are; a missing p is left missing and not counted among the tests',()=>{
  assert.deepEqual(adjustedP([0.2,0.01],'none'),[0.2,0.01]);
  const got=adjustedP([0.01,NaN,0.04],'holm');
  assert.ok(Number.isNaN(got[1]));
  assert.ok(Math.abs(got[0]-0.02)<1e-12&&Math.abs(got[2]-0.04)<1e-12,'two tests, not three');
  assert.deepEqual(Object.keys(MULTIPLICITY_NAMES),['none','holm','fdr']);
});
