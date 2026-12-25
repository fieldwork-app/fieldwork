import test from 'node:test';
import assert from 'node:assert/strict';
import {readDateIn,MONTH_NAMES} from '../build/date-forms.js';

// A MONTH NAMED IN ENGLISH, FRENCH, SPANISH OR PORTUGUESE (fepi-1 follow-up, 0.237). The day's order is still declared,
// never guessed; only the month's name may be in any of the four, because no name or abbreviation in one means another
// month in another. Line lists from Kinshasa, Bogotá or Recife write their months in their own language.
const read=raw=>readDateIn(raw,'day month-name year');

test('a month is read by its name or abbreviation in each of the four languages, accents optional', () => {
  assert.deepEqual(read('18 mars 2026'),{iso:'2026-03-18'});
  assert.deepEqual(read('3 février 2026'),{iso:'2026-02-03'});
  assert.deepEqual(read('3 fevrier 2026'),{iso:'2026-02-03'});
  assert.deepEqual(read('15-août-2025'),{iso:'2025-08-15'});
  assert.deepEqual(read('1 déc. 2025'),{iso:'2025-12-01'});
  assert.deepEqual(read('7 juil 2025'),{iso:'2025-07-07'});
  assert.deepEqual(read('18 marzo 2026'),{iso:'2026-03-18'});
  assert.deepEqual(read('2-ene-2026'),{iso:'2026-01-02'});
  assert.deepEqual(read('9 setiembre 2025'),{iso:'2025-09-09'});
  assert.deepEqual(read('24 dic 2025'),{iso:'2025-12-24'});
  assert.deepEqual(read('18 março 2026'),{iso:'2026-03-18'});
  assert.deepEqual(read('5-fev-2026'),{iso:'2026-02-05'});
  assert.deepEqual(read('12 out 2025'),{iso:'2025-10-12'});
  assert.deepEqual(read('25 dez 2025'),{iso:'2025-12-25'});
  assert.deepEqual(read('18-Mar-2026'),{iso:'2026-03-18'});
  assert.deepEqual(read('18 MAI 2026'),{iso:'2026-05-18'});
});

test('no name means two months, and a name in another language is still unreadable', () => {
  const seen=new Map();
  for(const [month,names] of MONTH_NAMES.entries())for(const name of names){
    assert.ok(!seen.has(name)||seen.get(name)===month,`${name} names month ${seen.get(name)} and month ${month+1}`);
    seen.set(name,month);
  }
  assert.equal(MONTH_NAMES.length,12);
  assert.match(read('18-Mrz-2026').unreadable,/not day month-name year/);
  assert.match(read('18 Juni 2026').unreadable,/not day month-name year/);
  assert.match(read('31 février 2026').unreadable,/not a day/);
});
