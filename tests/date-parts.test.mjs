/** PARTS OF A DATE AS COLUMNS (2026-12-08, TODO 0.221 (d)). A rule writes a date's epi week and epi year, its month or
 *  its weekday, as a number or a name. Epi weeks follow the MMWR rule: a week runs Sunday to Saturday, and week 1 is the
 *  first week whose Wednesday falls in the year, so the epi year is the year of the week's Wednesday. The dates are the
 *  turns of the year where the rule and the calendar year disagree. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {datePartOf,DATE_PARTS} from '../build/date-parts.js';
import {dayNumber} from '../build/authored-application.js';
import {evaluateAuthored,evaluatedTable} from '../build/rule-evaluation.js';
import {authoredUnitProblems,computesValues} from '../build/authored-rules.js';

const on=(iso,part)=>datePartOf(dayNumber(iso),part);

test('epi week and epi year: Sunday to Saturday, the year of the week\'s Wednesday', () => {
  // 2021 begins on a Friday: its first days are in 2020's week 53, which runs 2020-12-27 to 2021-01-02.
  assert.deepEqual([on('2020-12-27','epi-week'),on('2020-12-27','epi-year')],[53,2020]);
  assert.deepEqual([on('2021-01-02','epi-week'),on('2021-01-02','epi-year')],[53,2020]);
  assert.deepEqual([on('2021-01-03','epi-week'),on('2021-01-03','epi-year')],[1,2021]);
  // 2024 begins on a Monday: its week 1 starts on 2023-12-31.
  assert.deepEqual([on('2023-12-30','epi-week'),on('2023-12-30','epi-year')],[52,2023]);
  assert.deepEqual([on('2023-12-31','epi-week'),on('2023-12-31','epi-year')],[1,2024]);
  assert.deepEqual([on('2024-01-06','epi-week'),on('2024-01-07','epi-week')],[1,2]);
  // 2014 has 53 weeks; 2015's week 1 starts 2015-01-04.
  assert.deepEqual([on('2015-01-03','epi-week'),on('2015-01-03','epi-year')],[53,2014]);
  assert.deepEqual([on('2015-01-04','epi-week'),on('2015-01-04','epi-year')],[1,2015]);
  assert.deepEqual([on('2025-12-31','epi-week'),on('2025-12-31','epi-year')],[53,2025]);
});

test('month and weekday, as numbers and as names; the weekday numbered from Monday, as Cases by period numbers it', () => {
  assert.equal(on('2024-02-29','month'),2);
  assert.equal(on('2024-02-29','month-name'),'February');
  assert.equal(on('2024-02-29','weekday'),4);
  assert.equal(on('2024-02-29','weekday-name'),'Thursday');
  assert.equal(on('2023-12-31','weekday'),7);
  assert.equal(on('2023-12-31','weekday-name'),'Sunday');
  assert.deepEqual([...DATE_PARTS],['epi-week','epi-year','month','month-name','weekday','weekday-name']);
});

const fields=[{attribute:'onset',predicate:'fwa:onset',kind:'date'},{attribute:'id',predicate:'fwa:id',kind:'term'}];
const records=[['A','2021-01-02'],['B','2021-01-03'],['C','']].map(([id,onset],i)=>({id,label:id,properties:{id,onset}}));
const always={any:[{all:[]}]};
const rule=then=>({...always,then});

test('a rule writes a date\'s parts as columns: numbers declared numeric with their unit, names as text', () => {
  const rules=[rule([{predicate:'fwa:week',column:'Epi week',datePart:{date:'fwa:onset',part:'epi-week'}},
    {predicate:'fwa:year',column:'Epi year',datePart:{date:'fwa:onset',part:'epi-year'}},
    {predicate:'fwa:day',column:'Weekday',datePart:{date:'fwa:onset',part:'weekday-name'}}])];
  assert.equal(computesValues({rules}),true);
  const out=evaluateAuthored(records,fields,rules);
  assert.deepEqual(out.records.map(r=>[r.values['Epi week'],r.values['Epi year'],r.values.Weekday]),
    [[53,2020,'Saturday'],[1,2021,'Sunday'],[undefined,undefined,undefined]]);
  // A record with no date has no parts, and says which date it lacked.
  assert.deepEqual(out.records[2].missing.map(m=>[m.column,m.operands]),
    [['Epi week',['onset']],['Epi year',['onset']],['Weekday',['onset']]]);
  const table={kind:'data-table',keys:['id','onset'],valueField:'',rows:records.map(r=>({key:{...r.properties},value:null})),
    rowCount:3,missingValueCount:3};
  const made=evaluatedTable(table,out);
  assert.deepEqual(made.numericKeys,{'Epi week':'week','Epi year':'year'});
  assert.deepEqual(made.rows.map(r=>r.key.Weekday),['Saturday','Sunday','']);
});

test('a part is taken only from a date: another column is refused, and says so', () => {
  const problems=authoredUnitProblems({fields,rules:[rule([{predicate:'fwa:week',datePart:{date:'fwa:id',part:'epi-week'}}])]});
  assert.equal(problems.length,1);
  assert.match(problems[0].says,/Rule 1: id is not a date/);
  const none=authoredUnitProblems({fields,rules:[rule([{predicate:'fwa:week',datePart:{date:'',part:'epi-week'}}])]});
  assert.match(none[0].says,/choose the column holding the date/);
});
