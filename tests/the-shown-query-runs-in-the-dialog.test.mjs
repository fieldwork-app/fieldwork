import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {sameRows} from '../build/sql-run-tab.js';
import {relateTableSql,sqlRowsOf,ident} from '../build/sql-equivalent.js';
import {relateTable,relateShape} from '../build/relate-table.js';
import {normaliseName} from '../build/deduplicate-points.js';
import {pointsAsTable} from '../build/core.js';
import {queryTables} from '../build/query-tables.js';

/** THE QUERY AS SQL SHOWS IS RUN IN THE CONFIGURE DIALOG, ON THE STEP'S OWN TABLES.
 *
 *  The practitioner, 2026-12-17: *"I am thinking more in the same configure dialog but a tab"*, and *"maximize its
 *  value for learning, and validation."* The learning half is the walkthrough; this is the validation half, and what
 *  it claims is only that two implementations gave the same rows on this data.
 *
 *  The fixture is Hagelloch's own 188 cases, because the step the practitioner was looking at is a SELF-JOIN -- the
 *  same table on both sides, each child matched to the child who infected them -- and a self-join is the case most
 *  likely to be got wrong by a query written from the outside. */
const require=createRequire(import.meta.url);
const SQL=await require('sql.js')();
const NAME='188 measles cases, one per child';
const cases=JSON.parse(readFileSync(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));
const table=pointsAsTable(cases);

/** THE QUERY RUN THE WAY THE DIALOG RUNS IT: through `queryTables`, the same function the Query tables with SQL step
 *  uses and the same one `wireSqlRun` calls. A second loader written here would test the test. */
const run=(sql,inputs=[{name:NAME,table}])=>queryTables(SQL,inputs,{label:'As SQL',query:sql}).table;

const request={on:'infector',rightOn:'case_ID',bring:'date_of_prodrome',bringAs:'infector_prodrome',normalisation:'exact'};
const params={label:'Each case’s infector',...request,
  unmatched:{decision:'keep',label:'no infector recorded',reason:'',
    signature:relateShape(table,table,request).signature}};

test('Hagelloch’s self-join: the query As SQL shows gives the table the step made, cell for cell',()=>{
  const {sql}=relateTableSql(params,table,table,NAME,NAME,relateTable,normaliseName);
  assert.ok(sql,'a query is shown');
  // A SELF-JOIN, not a recursive one: the same table on both sides of the join, one hop.
  assert.equal(sql.split(ident(NAME)).length-1,2,'the one table is named twice');
  assert.match(sql,/LEFT JOIN/,'the unmatched rows are kept, so the join is outer');
  // WHETHER THE ROW MATCHED, not whether the brought cell is empty (Gemini's review of PR #64, 2026-12-18): a child
  // whose infector IS recorded but has no prodrome date keeps an empty cell, as the step does.
  assert.match(sql,/CASE WHEN second\."key_1" IS NULL THEN 'no infector recorded' ELSE second\."infector_prodrome" END/);
  const step=relateTable(table,table,params).table;
  const got=run(sql);
  const check=sameRows(step,got);
  assert.deepEqual(check,{same:true,rows:188,columns:15});
});

test('the decision about unmatched rows is what turns the join from inner to outer',()=>{
  const dropped={...params,unmatched:{decision:'drop',reason:'',signature:params.unmatched.signature}};
  const {sql}=relateTableSql(dropped,table,table,NAME,NAME,relateTable,normaliseName);
  assert.doesNotMatch(sql,/LEFT JOIN/);
  assert.doesNotMatch(sql,/IS NULL THEN/);
  const step=relateTable(table,table,dropped).table;
  assert.equal(step.rows.length,184,'the 4 cases naming no infector leave');
  assert.deepEqual(sameRows(step,run(sql)),{same:true,rows:184,columns:15});
});

test('a difference is named, and a number is not different from the text of that number',()=>{
  const step=relateTable(table,table,params).table;
  const ten=run(`SELECT * FROM ${ident(NAME)} LIMIT 10`);
  assert.equal(sameRows(step,ten).same,false);
  assert.match(sameRows(step,ten).why,/column|rows/);
  // SQLite hands back a REAL where the step holds the string it read. That is a representation, not a result.
  const keys=['n'];
  const asText={kind:'data-table',keys,valueField:'',rowCount:1,missingValueCount:0,rows:[{key:{n:'7'},value:null}]};
  const asNumber={kind:'data-table',keys,valueField:'',rowCount:1,missingValueCount:0,rows:[{key:{n:7},value:null}]};
  assert.equal(sameRows(asText,asNumber).same,true);
  const other={kind:'data-table',keys,valueField:'',rowCount:1,missingValueCount:0,rows:[{key:{n:'8'},value:null}]};
  assert.match(sameRows(asText,other).why,/row 1 differs at "n"/);
});

test('a column the query does not produce is reported as a missing column, not as a wrong row',()=>{
  const keys=['a','b'];
  const step={kind:'data-table',keys,valueField:'',rowCount:1,missingValueCount:0,rows:[{key:{a:'1',b:'2'},value:null}]};
  const short={kind:'data-table',keys:['a'],valueField:'',rowCount:1,missingValueCount:0,rows:[{key:{a:'1'},value:null}]};
  assert.match(sameRows(step,short).why,/no "b" column/);
  const wide={kind:'data-table',keys:[...keys,'c'],valueField:'',rowCount:1,missingValueCount:0,
    rows:[{key:{a:'1',b:'2',c:'3'},value:null}]};
  assert.match(sameRows(step,wide).why,/"c" that the step's does not/);
});

/** WHAT THE COMPARISON MUST NOT FORGIVE (found 2026-12-18, in Gemini's review of batch 0.234).
 *
 *  Run it exists to tell somebody whether the query makes the step's table. Two differences it reported as agreement:
 *
 *  SPACES. Each cell was compared after `String(v).trim()`, which was there for the number-and-its-text case above and
 *  took whitespace with it. So a query that trims text the step kept, or leaves "   " where the step wrote "", was
 *  reported as "The same table". A number is still not different from the text of that number; a value with a space
 *  in it is a different value.
 *
 *  ORDER. The columns were compared as sets -- none missing, none extra -- so a query returning the right columns in
 *  the wrong order passed. A table is what a reader sees, and that is the columns in their order. */
const one=(keys,row)=>({kind:'data-table',keys,valueField:'',rowCount:1,missingValueCount:0,rows:[{key:row,value:null}]});

test('a space is a difference: the comparison does not trim the cells it compares',()=>{
  assert.equal(sameRows(one(['name'],{name:'Soho '}),one(['name'],{name:'Soho'})).same,false);
  assert.match(sameRows(one(['name'],{name:'Soho '}),one(['name'],{name:'Soho'})).why,/row 1 differs at "name"/);
  // An empty cell and a cell holding spaces are not the same cell either.
  assert.equal(sameRows(one(['name'],{name:''}),one(['name'],{name:'   '})).same,false);
  // And the number-and-its-text case is untouched.
  assert.equal(sameRows(one(['n'],{n:'7'}),one(['n'],{n:7})).same,true);
});

/** AND THE COLUMNS ARE COMPARED AS A SET, which is recorded here rather than fixed. Comparing them positionally was
 *  tried on 2026-12-18 and turned the self-join test above red: the step's table has "case_ID" where its own query has
 *  "gender", so Relate's generator and Relate's step order their columns differently. That is a real difference, and
 *  reporting it would make Run it say "not the same table" on a working example, so it is `sql-21` in the SQL audit
 *  and the practitioner's to decide. This test holds today's behaviour so that the day it changes is deliberate. */
test('the columns are compared as a set today, and the order difference is a recorded finding',()=>{
  const step=one(['a','b'],{a:'1',b:'2'});
  const swapped=one(['b','a'],{a:'1',b:'2'});
  assert.equal(sameRows(step,swapped).same,true,'sql-21: order is not compared yet');
});
