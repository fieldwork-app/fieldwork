import test from 'node:test';
import assert from 'node:assert/strict';
import {fitRegression,specFrom} from '../build/regression.js';

/** THE WIDTH THE KERNEL ACTUALLY HOLDS (Gemini's review of PR #65, note 1, 2026-12-21). `kernel/src/glm.rs` holds 64
 *  columns, and `kernel/src/negbin.rs` fits alpha beside the coefficients -- `if p + 1 > MAX_COLS { return ERR_SHAPE }`
 *  -- so a negative binomial holds 63. The check in `src/regression.ts` said 64 for every family, so a 64-column
 *  negative binomial passed it and met the kernel's shape error instead, which names neither the limit nor the reason.
 *
 *  A categorical column of L levels becomes L-1 indicators beside the intercept, so L levels is L columns. */
const rowsWithLevels=levels=>Array.from({length:levels*4},(_,i)=>({
  count:i%5,group:`g${i%levels}`}));

test('a 64-column model fits as a Poisson and is refused as a negative binomial, which fits alpha beside the columns',()=>{
  const params=family=>({family,outcome:'count',exposure:{column:'group',as:'categorical'},adjust:[],errors:'wald'});
  // 64 levels: 63 indicators and the intercept.
  const rows=rowsWithLevels(64);
  const poisson=fitRegression(rows,specFrom(params('poisson')));
  assert.equal(poisson.estimates.length,63,'the Poisson model holds all 63 indicators');
  assert.throws(()=>fitRegression(rows,specFrom(params('negbin'))),
    /64 columns; the kernel fits at most 63, because a negative binomial fits alpha beside them/,
    'the negative binomial says 63, and why');
});

test('a 63-column negative binomial fits, so the refusal is at the width and not below it',()=>{
  const rows=rowsWithLevels(63);
  const fit=fitRegression(rows,specFrom({family:'negbin',outcome:'count',
    exposure:{column:'group',as:'categorical'},adjust:[],errors:'wald'}));
  assert.equal(fit.estimates.length,62,'62 indicators and the intercept is 63 columns');
});
