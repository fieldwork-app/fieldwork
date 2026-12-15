/** VALUES TYPED FOR A MAP'S CLASSES (PR #59's review, 2026-12-15). "At values I give" split on every comma, so a
 *  population typed as 1,000 was read as two values, 0 and 1, and the classes were Under 0, 0 to under 1, 1 or more. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readClassValues} from '../build/class-values.js';

test('a thousands separator is part of the number',()=>{
  assert.deepEqual(readClassValues('1,000'),[1000]);
  assert.deepEqual(readClassValues('1,000, 5,000'),[1000,5000]);
  assert.deepEqual(readClassValues('1,250,000'),[1250000]);
});
test('values apart by a comma and a space, a semicolon or a space are apart',()=>{
  assert.deepEqual(readClassValues('5, 10'),[5,10]);
  assert.deepEqual(readClassValues('10;5'),[5,10]);
  assert.deepEqual(readClassValues('0.5 1 1'),[0.5,1]);
  assert.deepEqual(readClassValues('5,10'),[5,10]);
});
