/** THE NORMAL'S UPPER TAIL, at its edges (Gemini's review of PR #43, 2026-12-11): at z = 0 the fit gave 0.500000015, so a
 *  two-sided p of 1.00000003 reached receipts; below zero it was not the tail at all. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalUpper} from '../build/normal-tail.js';
import {moranBand} from '../build/moran-curve.js';

test('P(Z > 0) is one half, and a two-sided p is never above one', () => {
  assert.equal(normalUpper(0),0.5);
  for(const z of [0,1e-12,-1e-12,0.3,-0.3])assert.ok(2*normalUpper(Math.abs(z))<=1,`z ${z}`);
});

test('below zero the tail is one less the tail above', () => {
  for(const x of [0.5,1.96,3])assert.ok(Math.abs(normalUpper(-x)-(1-normalUpper(x)))<1e-15,`x ${x}`);
  assert.ok(Math.abs(normalUpper(-1.96)-0.9750021048517795)<2e-7);
  assert.ok(Math.abs(normalUpper(1.96)-0.024997895148220435)<2e-7);
});

test('a z not computed, as JSON carries it, falls in no band', () => {
  assert.equal(moranBand(null),undefined);
  assert.equal(moranBand(undefined),undefined);
  assert.equal(moranBand(NaN),undefined);
});
