import test from 'node:test';
import assert from 'node:assert/strict';
import {selectRowsSql,groupTableSql} from '../build/sql-equivalent.js';
import {selectFirst} from '../build/select-rows.js';
import {groupTable} from '../build/group-table.js';
import {sqlRowsOf} from '../build/sql-equivalent.js';

/** WHERE A STEP AND ITS "AS SQL" PARTED COMPANY (PR #63's SQL audit, findings `sql-6`, `sql-9` and `sql-11`,
 *  reproduced 2026-12-17 and fixed here).
 *
 *  The Inspector's query is a teaching surface: a practitioner reads it to learn what the step did. A query that is
 *  nearly the step is worse than no query, because the difference is invisible until somebody runs both. */

const long=(keys,value,rows)=>({kind:'data-table',keys,valueField:value,
  rows:rows.map(([k,v])=>({key:k,value:v})),rowCount:rows.length,
  missingValueCount:rows.filter(([,v])=>v===null).length});

/** `sql-6`: a cell holding only spaces is not a value. The step skips it; the query's `<> ''` let it through, and
 *  `CAST('   ' AS REAL)` is 0, so it ranked ahead of every real number when the smallest were asked for. */
test('a cell of only spaces is not ranked, in the step or in its query',()=>{
  const scores=long(['site','score'],'cases',[
    [{site:'A',score:'5'},1],[{site:'B',score:'   '},2],[{site:'C',score:'3'},3]]);
  const p={label:'S',keyColumn:'score',values:[],first:{n:2,by:'score',order:'smallest'}};
  const kept=selectFirst(scores,p.first).table.rows.map(r=>r.key.site);
  assert.deepEqual(kept,['C','A'],'the step ranks 3 then 5, and skips the spaces');
  const {sql}=selectRowsSql(p,scores,'Scores');
  // The filter has to reject a cell that is blank once trimmed, not merely one that is exactly empty.
  assert.match(sql,/TRIM\(/);
  assert.doesNotMatch(sql,/"score" <> ''(?! )/);
});

/** `sql-9`: groups that tie. The step sorts with a stable sort, so tied groups keep the order they first came in;
 *  the query ordered by the number alone and left the tie to SQLite, which promises nothing. */
test('groups that tie are ordered by where they first came, in the query too',()=>{
  const periods=long(['period'],'cases',[
    [{period:'2020-02'},4],[{period:'2020-01'},6],[{period:'2020-02'},1]]);
  const p={label:'G',by:['period']};
  const order=groupTable(periods,p).table.rows.map(r=>r.key.period);
  assert.deepEqual(order,['2020-02','2020-01']);
  const {sql}=groupTableSql(p,periods,'Periods');
  // A tie-break that does not depend on SQLite's choice.
  assert.match(sql,/ORDER BY[\s\S]*MIN\(rowid\)/);
});

/** `sql-11`: the step refuses to total by every key column, because there is nothing left to total. The query did
 *  not refuse; it returned something runnable, so the Inspector offered SQL for a step that would not run. */
test('a total by every key column is refused by the step and by its query alike',()=>{
  const table=long(['region','age'],'cases',[
    [{region:'North',age:'0-4'},1],[{region:'South',age:'5-9'},2]]);
  const p={label:'G',by:['region','age']};
  let refused=false;
  try{groupTable(table,p);}catch{refused=true;}
  assert.ok(refused,'the step refuses this');
  const shown=groupTableSql(p,table,'Table');
  assert.equal(shown.sql,undefined,'so the Inspector shows no query');
  assert.ok(shown.notShown,'and says why');
});

/** `sql-4`: a wide file appended to a long one. The step melts the wide table -- one row per record per column -- and
 *  stacks those rows. The query selected the wide table's own columns, found neither the measure nor the value among
 *  them, and filled both with blanks: 2 rows where the step made 4, and every value gone. */
test('a wide file appended to a long one keeps its values in the query too',async()=>{
  const {createRequire}=await import('node:module');
  const SQL=await createRequire(import.meta.url)('sql.js')();
  const {appendTables,lineUpOf,appendLabel}=await import('../build/append-rows.js');
  const {appendRowsSql,sqlRowsOf}=await import('../build/sql-equivalent.js');
  const {ident}=await import('../build/sql-equivalent.js');
  const longT={kind:'data-table',keys:['district','measure'],valueField:'value',
    rows:[{key:{district:'A',measure:'2020'},value:1},{key:{district:'B',measure:'2021'},value:2}],
    rowCount:2,missingValueCount:0};
  const wide={kind:'data-table',keys:['district','measure'],valueField:'value',
    wide:{measureKey:'measure',subject:['district']},
    rows:[{key:{district:'C',measure:'2020'},value:3},{key:{district:'C',measure:'2021'},value:4},
      {key:{district:'D',measure:'2020'},value:5},{key:{district:'D',measure:'2021'},value:6}],
    rowCount:4,missingValueCount:0};
  const p={label:'A'};
  const step=appendTables([longT,wide],p,['Long','Wide']).table;
  assert.equal(step.rows.length,6);
  const {sql,notShown}=appendRowsSql(p,[longT,wide],['Long','Wide'],appendTables,lineUpOf,appendLabel);
  assert.ok(sql,notShown);
  // Run it, and compare with the step row for row.
  const db=new SQL.Database();
  for(const [table,name] of [[longT,'Long'],[wide,'Wide']]){
    const file=sqlRowsOf(table);
    db.run(`CREATE TABLE ${ident(name)} (${file.columns.map(c=>`${ident(c)} ${file.numbers.includes(c)?'REAL':'TEXT'}`).join(', ')})`);
    const insert=db.prepare(`INSERT INTO ${ident(name)} VALUES (${file.columns.map(()=>'?').join(', ')})`);
    for(const row of file.rows)insert.run(file.columns.map(c=>row[c]??null));
    insert.free();
  }
  const [got]=db.exec(sql);db.close();
  const asLine=v=>v.map(x=>x===null?'∅':String(x)).join(' | ');
  const stepLines=sqlRowsOf(step).rows.map(r=>asLine(sqlRowsOf(step).columns.map(c=>r[c]??null)));
  assert.deepEqual(got.values.map(asLine),stepLines);
});

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// WHAT FIXING sql-1 BROKE, found by Gemini's review of PR #64, 2026-12-18.
//
// On 2026-12-17 `sqlRowsOf` began loading a key column declared to hold numbers as a number. `file.numbers` had meant
// "the wide file's measure columns" to three generators, and it stopped meaning that the moment a numeric SUBJECT key
// could be in it. A wide file keyed by `year` then had `year` read as one of the columns it measures.

/** A wide file: one measure key naming the columns, a numeric subject key beside a text one. */
const wide=()=>({kind:'data-table',keys:['district','year','measure'],valueField:'cases',
  wide:{measureKey:'measure'},numericKeys:{year:'year'},
  rows:[
    {key:{district:'North',year:'2025',measure:'confirmed'},value:4},
    {key:{district:'North',year:'2025',measure:'suspected'},value:9},
    {key:{district:'South',year:'2026',measure:'confirmed'},value:2},
    {key:{district:'South',year:'2026',measure:'suspected'},value:7}],
  rowCount:4,missingValueCount:0});

test('a wide file\'s numeric subject key is not read as one of its measure columns',()=>{
  const table=wide();
  // Choosing among the file's columns keeps columns: `year` is not one of them, and must not be offered as one.
  const chosen=selectRowsSql({label:'S',keyColumn:'measure',values:['confirmed'],mode:'values'},table,'Cases');
  assert.match(chosen.sql,/SELECT "district", "year", "confirmed"/,
    'the subject keeps both its columns, and only the chosen measure comes with it');
  assert.doesNotMatch(chosen.sql,/"suspected"/,'the measure not chosen is dropped');
});

test('and is not totalled as though it were a measure',()=>{
  const totals=groupTableSql({label:'T',by:['district'],aggregate:'sum'},wide(),'Cases');
  assert.doesNotMatch(totals.sql??'',/SUM\("year"\)/,'a year is not a quantity to add up');
  assert.match(totals.sql??'',/SUM\("confirmed"\)/,'the measure columns are what is totalled');
});

/** A column that comes out empty on every row is still a column of numbers where an input had it as one: the step's
 *  own table has NULL there, and a text key would have '', which `Run it` reported as a difference. */
test('a numeric column that comes out empty on every row stays numeric',async()=>{
  const {createRequire}=await import('node:module');
  const {queryTables}=await import('../build/query-tables.js');
  const SQL=await createRequire(import.meta.url)('sql.js')();
  // Every row's `pop` is empty, so the query's output column has no number anywhere in it. The step's own table has
  // NULL there; a text key would have '', and `Run it` reported that as `the step has null, the query ''`.
  const empty={kind:'data-table',keys:['district','pop'],valueField:'cases',numericKeys:{pop:'people'},
    rows:[{key:{district:'A',pop:''},value:1},{key:{district:'B',pop:''},value:2}],rowCount:2,missingValueCount:0};
  const out=queryTables(SQL,[{table:empty,name:'people'}],
    {label:'Q',query:'SELECT "district", "pop" FROM "people"'});
  const file=sqlRowsOf(out.table);
  assert.ok(file.numbers.includes('pop'),'an input loaded it as REAL, so coming out empty does not demote it');
  assert.equal(file.rows[0].pop,null,'and an empty cell reads as NULL, as the step writes it');
});
