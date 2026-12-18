import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {queryTables,queryRefusal,sameNames} from '../build/query-tables.js';
import {selectRowsSql,groupTableSql,appendRowsSql,relateTableSql,sqlRowsOf} from '../build/sql-equivalent.js';
import {selectRows} from '../build/select-rows.js';
import {groupTable} from '../build/group-table.js';
import {appendTables,lineUpOf,appendLabel} from '../build/append-rows.js';
import {relateTable,relateShape} from '../build/relate-table.js';
import {normaliseName} from '../build/deduplicate-points.js';

/** QUERY TABLES WITH SQL (experiment 248, admission review 2026-12-10). Its first reference is the four table steps: each
 *  step's As SQL, run through this step on the step's own inputs, must give the step's own table. */
const SQL=await createRequire(import.meta.url)('sql.js')();
const long=(keys,value,rows,unit)=>({kind:'data-table',keys,valueField:value,...(unit?{unit}:{}),rows:rows.map(([k,v])=>({key:k,value:v})),rowCount:rows.length,missingValueCount:rows.filter(([,v])=>v===null).length});
const cases=long(['region','age'],'cases',[
  [{region:'North',age:'5-9'},4],[{region:'South',age:'0-4'},7],[{region:'North',age:'0-4'},2.5],
  [{region:'East',age:'10-14'},null],[{region:'South',age:'5-9'},1.1],[{region:'',age:'0-4'},3]],'cases');
const zones=long(['region','zone'],'n',[[{region:'north',zone:'Z1'},0],[{region:'South',zone:'Z2'},0],[{region:'East',zone:'Z3'},0]]);
const late=long(['region','age'],'cases',[[{region:'West',age:'0-4'},5]],'cases');

/** The step's table and the query's, row by row, as the query reads a table. */
const line=(file,r)=>file.columns.map(c=>{const v=r[c];return v===null||v===undefined||v===''?'∅':typeof v==='number'?String(Number(v.toPrecision(12))):String(v);}).join(' | ');
function same(stepTable,queried){
  const a=sqlRowsOf(stepTable),b=sqlRowsOf(queried);
  assert.deepEqual(b.columns,a.columns);
  assert.deepEqual(b.rows.map(r=>line(b,r)),a.rows.map(r=>line(a,r)));
}
const through=(inputs,sql)=>queryTables(SQL,inputs.map(([table,name])=>({table,name})),{label:'Q',query:sql});

test('each table step\'s As SQL, run through this step, gives the step\'s table',()=>{
  const s={label:'S',keyColumn:'region',values:['North'],leaveOut:true};
  same(selectRows(cases,'region',s.values,true).table,through([[cases,'Line list']],selectRowsSql(s,cases,'Line list').sql).table);
  const g={label:'G',by:['age'],aggregate:'median',excludeMissing:true};
  same(groupTable(cases,g).table,through([[cases,'Line list']],groupTableSql(g,cases,'Line list').sql).table);
  const a={label:'A'};
  const appended=appendTables([cases,late],a,['Line list','Late']).table;
  same(appended,through([[cases,'Line list'],[late,'Late']],appendRowsSql(a,[cases,late],['Line list','Late'],appendTables,lineUpOf,appendLabel).sql).table);
  const r0={label:'R',on:'region',bring:'zone'},r={...r0,unmatched:{decision:'empty',signature:relateShape(cases,zones,r0).signature}};
  same(relateTable(cases,zones,r).table,through([[cases,'Line list'],[zones,'Zones']],relateTableSql(r,cases,zones,'Line list','Zones',relateTable,normaliseName).sql).table);
});

test('what no step does: groups above a threshold with HAVING, and a table joined with itself',()=>{
  const having=through([[cases,'Line list']],'SELECT region, SUM(cases) AS total FROM "Line list" WHERE region <> \'\' GROUP BY region HAVING SUM(cases) > 7 ORDER BY region');
  assert.deepEqual(having.table.rows.map(r=>[r.key.region,r.value]),[['South',8.1]]);
  const pairs=through([[cases,'Line list']],'SELECT a.region, a.age AS first_age, b.age AS second_age FROM "Line list" a JOIN "Line list" b ON a.region = b.region AND a.age < b.age ORDER BY 1, 2');
  assert.deepEqual(pairs.table.keys,['region','first_age','second_age']);
  assert.equal(pairs.table.valueField,'');
  assert.equal(pairs.rowsOut,2);
});

test('the result\'s columns: one of numbers is the value, several make a wide table, units passed through or declared',()=>{
  const one=through([[cases,'Line list']],'SELECT region, cases FROM "Line list"');
  assert.equal(one.table.valueField,'cases');assert.equal(one.table.unit,'cases');assert.deepEqual(one.unitless,[]);
  const several=queryTables(SQL,[{table:cases,name:'Line list'}],{label:'Q',
    query:'SELECT region, SUM(cases) AS cases, COUNT(*) AS rows_held, 1.0 * SUM(cases) / COUNT(*) AS per_row FROM "Line list" GROUP BY region',units:{per_row:'cases per row'}});
  assert.deepEqual(several.table.wide,{measureKey:'measure',subjectKeys:['region']});
  assert.deepEqual(sqlRowsOf(several.table).columns,['region','cases','rows_held','per_row']);
  assert.deepEqual(several.newColumns,['rows_held','per_row']);
  assert.deepEqual(several.unitless,['rows_held']);
  assert.equal(several.table.columns.per_row.unit,'cases per row');
  assert.match(several.sentence,/No unit for rows_held/);
  // A column holding numbers and words is a key: its numbers are written as text.
  const mixed=through([[cases,'Line list']],'SELECT CASE WHEN cases > 3 THEN cases ELSE \'few\' END AS cases_or_few FROM "Line list"');
  assert.deepEqual(mixed.table.keys,['cases_or_few']);
});

test('a query that does not only read, or is not one statement, is refused, saying why',()=>{
  assert.match(queryRefusal(''),/Write a query/);
  assert.match(queryRefusal('-- a note\nDELETE FROM "Line list"'),/starts with "DELETE"/);
  assert.equal(queryRefusal('/* the count */ WITH t AS (SELECT 1) SELECT * FROM t'),null);
  assert.throws(()=>through([[cases,'Line list']],'SELECT 1; SELECT 2'),/one statement, and this one has more/);
  assert.equal(through([[cases,'Line list']],'SELECT 1 AS one; -- done').rowsOut,1);
  assert.throws(()=>through([[cases,'Line list']],'WITH gone AS (SELECT 1) DELETE FROM "Line list"'),/changed rows/);
  assert.throws(()=>through([[cases,'Line list']],'SELECT * FROM "Cases"'),/no such table: Cases/);
  assert.throws(()=>through([[cases,'Line list']],'SELECT region, age AS REGION FROM "Line list"'),/Two columns of the result are called/);
  assert.match(sameNames(['Line list','line list']),/Two tables are named "Line list"/);
});

test('a query giving no rows gives an empty table, not a refusal',()=>{
  const none=through([[cases,'Line list']],'SELECT region, cases FROM "Line list" WHERE cases > 100');
  assert.equal(none.rowsOut,0);assert.equal(none.table.rowCount,0);
});

/** A TABLE OF KEYS (PR #42 review): a list, or a query's result with no column of numbers, has no value column. It was
 *  read with a column named "" of numbers, which SELECT * then gave back. */
test('a table of keys is read with its own columns and no column named ""',()=>{
  const list={kind:'data-table',keys:['region','zone'],valueField:'',rows:[{key:{region:'North',zone:'Z1'},value:null}],rowCount:1,missingValueCount:0};
  assert.deepEqual(sqlRowsOf(list),{columns:['region','zone'],numbers:[],rows:[{region:'North',zone:'Z1'}]});
  const all=through([[list,'Zones']],'SELECT * FROM "Zones"');
  assert.deepEqual(all.table.keys,['region','zone']);
  const again=through([[all.table,'Zones']],'SELECT * FROM "Zones"');
  assert.deepEqual(again.table.keys,['region','zone'],'a table of keys a query made reads back the same');
});

/** A STATEMENT WITH WITH THAT CHANGES NOTHING STILL CHANGES (PR #42 review): `WITH … DELETE … WHERE 0` changed no row, so
 *  the count of changes did not catch it, and it gave a table of no columns. The database is read-only once the inputs
 *  are in, so a statement that would write is refused whether or not it touches a row. */
test('a WITH that deletes, updates or inserts is refused even when it touches no row',()=>{
  for(const q of ['WITH x AS (SELECT 1) DELETE FROM "Line list" WHERE 0',
    'WITH x AS (SELECT 1) UPDATE "Line list" SET cases = 0 WHERE 0',
    'WITH x AS (SELECT 1) INSERT INTO "Line list" SELECT * FROM "Line list" WHERE 0'])
    assert.throws(()=>through([[cases,'Line list']],q),/only reads/,q);
});

test('a comment holding -- inside /* */ does not hide the query',()=>{
  assert.equal(queryRefusal('/* -- a note */\nSELECT 1'),null);
  assert.equal(through([[cases,'Line list']],'/* -- a note */\nSELECT region FROM "Line list"').rowsOut,6);
});

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// WHAT FIXING sql-1 BROKE IN Relate, found by Gemini's review of PR #64, 2026-12-18. Empty cells in a declared numeric
// column now arrive as NULL, and `COALESCE(b."as", <label>)` could not tell a row that found NOTHING from a row that
// MATCHED and brought an empty number. It wrote the unmatched label over a matched row's empty value; the step keeps
// it empty. The query is a teaching surface, so a wrong value in it is worse than no query at all.

/** A right table whose brought column is declared numeric, with one matched key holding no number. */
const beds=long(['region','beds'],'n',[
  [{region:'north',beds:'40'},0],[{region:'South',beds:''},0],[{region:'East',beds:'12'},0]]);
beds.numericKeys={beds:'beds'};

test('a matched row that brings an empty number keeps it empty, under a label for the unmatched',()=>{
  const r0={label:'R',on:'region',bring:'beds'};
  const r={...r0,unmatched:{decision:'keep',label:'not surveyed',signature:relateShape(cases,beds,r0).signature}};
  const step=relateTable(cases,beds,r).table;
  const sql=relateTableSql(r,cases,beds,'Line list','Beds',relateTable,normaliseName).sql;
  assert.ok(sql,'the step is shown as SQL');
  // The label belongs only to rows that found nothing. South matched; its bed count is simply absent.
  assert.doesNotMatch(sql,/COALESCE\("?second"?\."beds"/,'the brought column is no longer coalesced');
  assert.match(sql,/CASE WHEN .* IS NULL THEN/,'whether the row matched is what decides the label');
  same(step,through([[cases,'Line list'],[beds,'Beds']],sql).table);
});

test('and a case with no match at all still takes the label',()=>{
  const r0={label:'R',on:'region',bring:'zone'};
  const r={...r0,unmatched:{decision:'keep',label:'no zone',signature:relateShape(cases,zones,r0).signature}};
  same(relateTable(cases,zones,r).table,
    through([[cases,'Line list'],[zones,'Zones']],relateTableSql(r,cases,zones,'Line list','Zones',relateTable,normaliseName).sql).table);
});
