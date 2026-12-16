import test from 'node:test';
import assert from 'node:assert/strict';
import {shownName,SHOWN_NAME_LENGTH} from '../build/workflow-name.js';

// A NAME KEPT WHOLE, SHOWN TO 80 CHARACTERS (the practitioner, 2026-12-15: "We can add ... at 80 characters").
test('a name of 80 characters or fewer is shown as it is', () => {
  const eighty=[...'How does Manila’s projected rise grow, decade by decade, in each scenario? Yes it'].slice(0,80).join('');
  assert.equal([...eighty].length,SHOWN_NAME_LENGTH);
  assert.equal(shownName(eighty),eighty);
});

test('a longer name stops at 79 characters and an ellipsis, 80 in all', () => {
  const long='How does the projected rise at Manila grow, decade by decade, under each scenario, to 2150?';
  const shown=shownName(long);
  assert.ok(shown.endsWith('…'));
  assert.ok([...shown].length<=SHOWN_NAME_LENGTH);
  assert.ok(long.startsWith(shown.slice(0,-1)));
});
