import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {planSql,emptyPlan} from '../build/query-builder.js';
import {queryTables} from '../build/query-tables.js';
import {sqlRowsOf} from '../build/sql-equivalent.js';

/** QUERY TABLES WITH SQL'S BUILDER (experiment 248, 2026-12-10). Each part of the form writes its clause, the query it
 *  writes runs in the step and gives the rows meant, and each SQLite pitfall the form closes is closed in the SQL. */
const SQL=await createRequire(import.meta.url)('sql.js')();
const long=(keys,value,rows)=>({kind:'data-table',keys,valueField:value,rows:rows.map(([k,v])=>({key:k,value:v})),rowCount:rows.length,missingValueCount:rows.filter(([,v])=>v===null).length});
const tasks=long(['Task','District'],'hours',[[{Task:'1',District:'North'},4],[{Task:'2',District:'North'},2],[{Task:'3',District:'South'},5],[{Task:'4',District:''},null]]);
const districts=long(['District'],'people',[[{District:'North'},2000],[{District:'South'},1000],[{District:'West'},3]]);
const inputs=[{table:tasks,name:'Tasks'},{table:districts,name:'Districts'}];
const shapes=inputs.map(i=>({name:i.name,...sqlRowsOf(i.table)}));
const T=(column,table=0)=>({table,column});
const run=plan=>{const {sql,problem}=planSql(plan,shapes);assert.equal(problem,undefined);
  const made=queryTables(SQL,inputs,{label:'Q',query:sql});const file=sqlRowsOf(made.table);
  return {sql,columns:file.columns,rows:file.rows.map(r=>file.columns.map(c=>r[c]))};};

test('the empty form writes every column of the first table, and runs',()=>{
  const r=run(emptyPlan());
  assert.equal(r.sql,'SELECT "Tasks"."Task",\n       "Tasks"."District",\n       "Tasks"."hours"\nFROM "Tasks"');
  assert.equal(r.rows.length,4);
});

test('a join keeps or leaves out the rows without a match, the joined key once',()=>{
  const plan={...emptyPlan(),join:{table:1,left:'District',right:'District',unmatched:'keep'}};
  const kept=run(plan);
  assert.match(kept.sql,/LEFT JOIN "Districts" ON "Tasks"\."District" = "Districts"\."District"/);
  assert.deepEqual(kept.columns,['Task','District','hours','people']);
  assert.equal(kept.rows.length,4);
  const dropped=run({...plan,join:{...plan.join,unmatched:'drop'}});
  assert.match(dropped.sql,/^FROM "Tasks"\nJOIN /m);
  assert.equal(dropped.rows.length,3);
});

test('keep rows: a number compared as a number, text as text, empty for a key and a number alike',()=>{
  // As text, '10' < '9'; the form writes 9 as a number.
  const more=run({...emptyPlan(),where:[{column:T('hours'),compare:'more than',value:'3'}]});
  assert.match(more.sql,/WHERE "Tasks"\."hours" > 3$/m);
  assert.deepEqual(more.rows.map(r=>r[0]),['1','3']);
  const named=run({...emptyPlan(),where:[{column:T('District'),compare:'is',value:"North's"}]});
  assert.match(named.sql,/= 'North''s'/);assert.equal(named.rows.length,0);
  assert.equal(run({...emptyPlan(),where:[{column:T('District'),compare:'is empty',value:''}]}).rows.length,1);
  assert.equal(run({...emptyPlan(),where:[{column:T('hours'),compare:'is empty',value:''}]}).rows.length,1);
  assert.match(planSql({...emptyPlan(),where:[{column:T('hours'),compare:'is',value:'four'}]},shapes).problem,/holds numbers; "four" is not one/);
});

test('summaries within groups, a ratio as the sum over the sum with 1.0 first, HAVING on the expression, empty cells last',()=>{
  const plan={...emptyPlan(),join:{table:1,left:'District',right:'District',unmatched:'drop'},group:[T('District')],
    columns:[{kind:'count of rows',as:'Tasks held'},{kind:'sum',column:T('hours'),as:'Hours'},
      {kind:'divided by',column:T('hours'),over:T('people',1),times:1000,as:'Hours per 1,000'}],
    having:[{output:'Hours',compare:'at least',value:'5'}],order:[{output:'Hours per 1,000',descending:true}]};
  const r=run(plan);
  assert.match(r.sql,/1\.0 \* 1000 \* SUM\("Tasks"\."hours"\) \/ SUM\("Districts"\."people"\)/);
  assert.match(r.sql,/HAVING SUM\("Tasks"\."hours"\) >= 5/);
  assert.match(r.sql,/ORDER BY "Hours per 1,000" DESC NULLS LAST/);
  assert.deepEqual(r.columns,['District','Tasks held','Hours','Hours per 1,000']);
  // South 5 hours over 1,000 people; North 6 over 4,000 (each task's row brings 2,000).
  assert.deepEqual(r.rows,[['South',1,5,5],['North',2,6,1.5]]);
  // Whole numbers divided as whole numbers would give 0 for 4 hours over 2,000 people.
  const whole=run({...emptyPlan(),join:{table:1,left:'District',right:'District',unmatched:'drop'},where:[{column:T('Task'),compare:'is',value:'1'}],
    columns:[{kind:'as it is',column:T('Task'),as:'Task'},{kind:'divided by',column:T('hours'),over:T('people',1),as:'per person'}]});
  assert.deepEqual(whole.rows,[['1',0.002]]);
});

test('a total over every row, and what the form refuses to write',()=>{
  assert.deepEqual(run({...emptyPlan(),columns:[{kind:'sum',column:T('hours'),as:'All hours'}]}).rows,[[11]]);
  const p=plan=>planSql(plan,shapes).problem;
  // A column neither grouped nor summarised beside a summary: SQLite would take one row's, unsaid.
  assert.match(p({...emptyPlan(),columns:[{kind:'as it is',column:T('Task'),as:'Task'},{kind:'sum',column:T('hours'),as:'h'}]}),/must be grouped by or summarised/);
  assert.match(p({...emptyPlan(),columns:[{kind:'sum',column:T('District'),as:'s'}]}),/holds no numbers/);
  assert.match(p({...emptyPlan(),group:[T('District')],columns:[{kind:'count of rows',as:'District'}]}),/Two columns of the result are named District/);
  assert.match(p({...emptyPlan(),columns:[{kind:'sum',column:T('people',1),as:'s'}]}),/choose a column of the tables read/);
  assert.match(p({...emptyPlan(),join:{table:0,left:'District',right:'District',unmatched:'keep'}}),/another table/);
  assert.match(p({...emptyPlan(),order:[{output:'Nope',descending:false}]}),/no column Nope/);
});

/** ORDER BY A COLUMN BOTH TABLES HAVE, AND EMPTY TEXT LAST (PR #42 review). Ordered by District on a join on District,
 *  the bare name was both tables' and SQLite refused it as ambiguous; and an empty key cell is '', not NULL, so NULLS
 *  LAST put it first, where the form says empty cells come last. */
test('order by a joined column names its table, and an empty text cell comes last either way',()=>{
  const joined=run({...emptyPlan(),join:{table:1,left:'District',right:'District',unmatched:'keep'},order:[{output:'District',descending:false}]});
  assert.deepEqual(joined.rows.map(r=>r[1]),['North','North','South','']);
  for(const descending of [false,true]){
    const r=run({...emptyPlan(),order:[{output:'District',descending}]});
    assert.equal(r.rows.at(-1)[1],'',`${descending?'descending':'ascending'}: the empty District last`);
  }
  const renamed=run({...emptyPlan(),columns:[{kind:'as it is',column:T('District'),as:'Area'},{kind:'as it is',column:T('Task'),as:'Task'}],order:[{output:'Area',descending:true}]});
  assert.deepEqual(renamed.rows.map(r=>r[0]),['South','North','North','']);
});
