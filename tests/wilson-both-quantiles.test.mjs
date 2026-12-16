import test from 'node:test';
import assert from 'node:assert/strict';
import {wilsonInterval,exactQuantileOf,KERNEL_WILSON_Z,EXACT_WILSON_Z,computeRate,rateReceipt} from '../build/rate.js';
import {diagnosticEstimates} from '../build/diagnostic-accuracy.js';
import {kernel} from '../build/kernel.js';
import {twoByTwoEstimatesMarkup} from '../build/two-by-two-view.js';

// WILSON'S INTERVAL AT BOTH QUANTILES, EACH NAMED (the practitioner, 2026-12-15: "For interval can't both be shown with
// provenance?"). The kernel computes Wilson's score at z = 1.96; lab check 70 found it so, within 1e-6 of the exact
// quantile. The kernel's stays the interval; the exact quantile's is shown beside it and recorded in the receipt.
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

test('the two quantiles: 1.96 as the kernel computes, and qnorm(0.975)', () => {
  assert.equal(KERNEL_WILSON_Z,1.96);
  assert.ok(Math.abs(EXACT_WILSON_Z-1.959963984540054)<1e-12);
});

test('at z = 1.96 the formula is the kernel’s; at the exact quantile it is statsmodels’ (870 of 900)', () => {
  const at196=wilsonInterval(870,900,1.96);
  assert.ok(Math.abs(at196.lower-kernel.frequency_ci_lower(870,900))<1e-12);
  assert.ok(Math.abs(at196.upper-kernel.frequency_ci_upper(870,900))<1e-12);
  // statsmodels proportion_confint(870, 900, method='wilson'), as lab check 70 recorded it.
  const exact=exactQuantileOf(870,900);
  assert.ok(Math.abs(exact.lower-0.9528138480605648)<1e-12,String(exact.lower));
  assert.ok(Math.abs(exact.upper-0.9765526816580512)<1e-12,String(exact.upper));
});

test('an exact (Clopper-Pearson) interval, below a denominator of 300, has no second quantile', () => {
  assert.equal(exactQuantileOf(90,100),undefined);
});

test('a diagnostic estimate on Wilson carries both, and the table names both', () => {
  const cells={exposedCases:90,exposedNonCases:30,unexposedCases:10,unexposedNonCases:870};
  const estimates=diagnosticEstimates(cells,95);
  const sp=estimates.find(e=>e.name==='specificity'),se=estimates.find(e=>e.name==='sensitivity');
  assert.equal(sp.method,'Wilson score');
  assert.ok(Math.abs(sp.exactQuantile.lower-0.9528138480605648)<1e-12);
  assert.equal(se.exactQuantile,undefined);
  const html=twoByTwoEstimatesMarkup({estimates},esc);
  assert.match(html,/data-exact-quantile>z = 1\.96; at the exact quantile, z = 1\.959964: /);
});

test('a rate on Wilson carries both, on its own scale, and its receipt records both', () => {
  const r=computeRate([{id:'b',properties:{study:'B',resistant:150,tested:1000}}],{numeratorField:'resistant',
    denominatorField:'tested',groupBy:'study',denominatorUnit:'people',rateKind:'proportion',multiplier:100,
    minimumDenominator:0,numeratorPeriod:'2019',denominatorVintage:'2019',interval:true});
  const row=r.rows[0],exact=wilsonInterval(150,1000,EXACT_WILSON_Z);
  assert.ok(Math.abs(row.exactQuantile.lower-exact.lower*100)<1e-9);
  assert.ok(Math.abs(row.exactQuantile.upper-exact.upper*100)<1e-9);
  assert.ok(Math.abs(row.lower-row.exactQuantile.lower)<1e-4,'the two differ by under 1e-6 a proportion');
  const facts=rateReceipt({id:'r'},r,'run','src').facts;
  assert.match(facts,/fw:intervalZ "1\.96"\^\^xsd:decimal; fw:exactQuantileZ "1\.95996398454005\d*"/);
  assert.match(facts,/fw:exactQuantileLower /);
});
