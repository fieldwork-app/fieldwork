import test from 'node:test';
import assert from 'node:assert/strict';
import {readDateIn,COLUMN_DATE_FORMS} from '../build/date-forms.js';
import {declaredDates,findingsSummary} from '../build/data-table.js';

// A DATE IN THE FORM ITS COLUMN DECLARES (fepi-1, second half; the practitioner, 2026-12-24: "Agree with plan"): the
// form is said in Describe columns…, never guessed; a cell that does not fit is a finding, passed on as written.
const read=(raw,form)=>readDateIn(raw,form);

test('each declared form reads its own dates, and only its own', () => {
  assert.deepEqual(COLUMN_DATE_FORMS,['day/month/year','month/day/year','day month-name year','excel-serial','dhis2-week']);
  assert.deepEqual(read('03/04/2026','day/month/year'),{iso:'2026-04-03'});
  assert.deepEqual(read('03/04/2026','month/day/year'),{iso:'2026-03-04'});
  assert.deepEqual(read('3.4.2026','day/month/year'),{iso:'2026-04-03'});
  assert.deepEqual(read('18-03-2026 14:05','day/month/year'),{iso:'2026-03-18T14:05'});
  assert.deepEqual(read('18-Mar-2026','day month-name year'),{iso:'2026-03-18'});
  assert.deepEqual(read('18 march 2026','day month-name year'),{iso:'2026-03-18'});
  // Excel's 1900 system: 1 is 1900-01-01, 60 the 29 February 1900 Excel invents, 61 is 1 March.
  assert.deepEqual(read('46099','excel-serial'),{iso:'2026-03-18'});
  assert.deepEqual(read(46099.5,'excel-serial'),{iso:'2026-03-18T12:00'});
  assert.deepEqual(read('61','excel-serial'),{iso:'1900-03-01'});
  assert.deepEqual(read('1','excel-serial'),{iso:'1900-01-01'});
  assert.ok('unreadable' in read('60','excel-serial'));
  // A DHIS2 week is read as its first day.
  assert.deepEqual(read('2024W12','dhis2-week'),{iso:'2024-03-18'});
  assert.deepEqual(read('2025W1','dhis2-week'),{iso:'2024-12-30'});
  assert.deepEqual(read('2023SunW1','dhis2-week'),{iso:'2023-01-01'});
  assert.deepEqual(read('2025SatW1','dhis2-week'),{iso:'2025-01-04'});
  assert.ok('unreadable' in read('2021W53','dhis2-week'),'2021 has no ISO week 53');
});

test('a cell that does not fit is unreadable, with the reason; nothing is guessed', () => {
  assert.match(read('31/02/2026','day/month/year').unreadable,/not a day/);
  assert.match(read('13/25/2026','month/day/year').unreadable,/not a day/);
  assert.match(read('03/04/26','day/month/year').unreadable,/two-digit year/);
  assert.match(read('2026-04-03x','day/month/year').unreadable,/not day\/month\/year/);
  assert.match(read('18-Mrz-2026','day month-name year').unreadable,/not day month-name year/);
  assert.match(read('abc','excel-serial').unreadable,/not an Excel serial/);
});

test('an ISO date in a declared column is already read, and a blank is absent', () => {
  // Excel's own date cells arrive as year-month-day, beside text cells in the declared form.
  for(const form of COLUMN_DATE_FORMS)assert.deepEqual(read('2026-03-18',form),{iso:'2026-03-18'});
  assert.deepEqual(read('  ','day/month/year'),{blank:true});
  assert.deepEqual(read(null,'day/month/year'),{blank:true});
});

const table={kind:'data-table',keys:['id','onset'],valueField:'cases',rowCount:3,missingValueCount:0,
  rows:[{key:{id:'a',onset:'03/04/2026'},value:1},{key:{id:'b',onset:'31/02/2026'},value:1},{key:{id:'c',onset:''},value:1}]};

test('the table hands on each date read, a cell that does not fit as written, and a finding for it', () => {
  const {table:out,findings}=declaredDates(table,{onset:{dateForm:'day/month/year',origin:'practitioner',confirmed:true}});
  assert.deepEqual(out.rows.map(r=>r.key.onset),['2026-04-03','31/02/2026','']);
  assert.deepEqual(out.dateForms,{onset:'day/month/year'});
  assert.equal(findings.length,1);
  assert.equal(findings[0].kind,'unreadable-value');
  assert.deepEqual(findings[0].rows,[2]);
  assert.match(findings[0].text,/"31\/02\/2026" in onset is not a day written day\/month\/year/);
  // Summed as a date not in its form, never as a value that is not a number.
  assert.equal(findingsSummary({findings}),'1 date not in its column\u2019s declared form');
  // The file is never changed.
  assert.equal(table.rows[0].key.onset,'03/04/2026');
  // Undeclared, or proposed and not accepted, nothing is read.
  assert.equal(declaredDates(table,{onset:{dateForm:'day/month/year',origin:'dictionary',confirmed:false}}).table,table);
  assert.equal(declaredDates(table,{}).table,table);
});

// A YEAR-MONTH-DAY CELL IS READ AS IT IS ONLY WHERE IT IS A DAY (Gemini's review of validation-lab PR #35, 2026-12-24):
// it was passed through on its shape alone, so 2026-02-30 and 25:99 reached the steps after as dates.
test('a year-month-day cell that is not a day, or not a time, is unreadable in every form', () => {
  for(const form of COLUMN_DATE_FORMS){
    assert.match(read('2026-02-30',form).unreadable,/not a day/);
    assert.match(read('2026-13-01',form).unreadable,/not a day/);
    assert.match(read('2026-01-01T25:99',form).unreadable,/not hh:mm/);
    assert.match(read('2026-03-18 14:05:60',form).unreadable,/not hh:mm/);
    assert.deepEqual(read('2024-02-29T23:59',form),{iso:'2024-02-29T23:59'});
    assert.deepEqual(read('2024-02-29 23:59:59',form),{iso:'2024-02-29T23:59'});
  }
});
