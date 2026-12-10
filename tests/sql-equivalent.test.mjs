import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {selectRowsSql,groupTableSql,sqlRowsOf,ident} from '../build/sql-equivalent.js';
import {selectRows,selectRange,selectFirst} from '../build/select-rows.js';
import {groupTable} from '../build/group-table.js';

/** THE SQL SHOWN IS THE STEP (experiment 248, question 6, 2026-12-09). Each query shown in a table step's Inspector is
 *  run in SQLite, the sql.js build Fieldwork ships, on the step's input, and its rows compared with the step's own. */
const require=createRequire(import.meta.url);
const SQL=await require('sql.js')();

/** The input loaded as the query reads it: the file's columns, numbers as numbers, rows in the file's order. */
function run(table,name,sql){
  const db=new SQL.Database(),file=sqlRowsOf(table);
  db.run(`CREATE TABLE ${ident(name)} (${file.columns.map(c=>`${ident(c)} ${file.numbers.includes(c)?'REAL':'TEXT'}`).join(', ')})`);
  const insert=db.prepare(`INSERT INTO ${ident(name)} VALUES (${file.columns.map(()=>'?').join(', ')})`);
  for(const row of file.rows)insert.run(file.columns.map(c=>row[c]));
  insert.free();
  const [result]=db.exec(sql);db.close();
  return result?result.values.map(v=>Object.fromEntries(result.columns.map((c,i)=>[c,v[i]]))):[];
}
const near=(a,b)=>a===null||b===null||a===undefined||b===undefined?a==b:typeof a==='number'||typeof b==='number'?Math.abs(Number(a)-Number(b))<=1e-9*Math.max(1,Math.abs(Number(b))):String(a)===String(b);
/** The step's rows against the query's, column by column, in order unless `anyOrder`. */
function same(expected,got,columns,anyOrder=false){
  const line=r=>columns.map(c=>{const v=r[c];return v===null||v===undefined?'∅':typeof v==='number'?Number(v.toPrecision(12)):String(v);}).join(' | ');
  const e=expected.map(line),g=got.map(line);
  if(anyOrder){e.sort();g.sort();}
  assert.deepEqual(g,e);
  for(const r of expected)for(const c of columns)assert.ok(expected.length===got.length);
}

const long=(keys,value,rows)=>({kind:'data-table',keys,valueField:value,rows:rows.map(([k,v])=>({key:k,value:v})),rowCount:rows.length,missingValueCount:rows.filter(([,v])=>v===null).length});
const cases=long(['region','age','year','onset'],'cases',[
  [{region:'North',age:'5-9',year:'2019',onset:'2024-01-03'},4],
  [{region:'South',age:'0-4',year:'2021',onset:'2024-01-05T14:00'},7],
  [{region:'North',age:'0-4',year:'9',onset:'2024-01-02'},2.5],
  [{region:'East',age:'10-14',year:'10',onset:''},null],
  [{region:'South',age:'5-9',year:'2020',onset:'2024-01-04'},1.1],
  [{region:'North',age:'10-14',year:'',onset:'2024-01-01'},6],
  [{region:'',age:'0-4',year:'2022',onset:'2024-01-06'},3],
  [{region:'South',age:'10-14',year:'2023',onset:'2024-01-07'},null],
]);
const melted=(county,district,v)=>Object.entries(v).map(([m,x])=>({key:{county,district,measure:m},value:x}));
const wide={kind:'data-table',keys:['county','district','measure'],valueField:'value',missingValueCount:1,
  rows:[...melted('Alpha','a1',{male:10,female:12}),...melted('Alpha','a2',{male:5,female:null}),...melted('Beta','b1',{male:7,female:8}),...melted('Beta','b2',{male:1,female:2})],
  wide:{measureKey:'measure',subjectKeys:['county','district']}};
wide.rowCount=wide.rows.length;

const checkSelect=(table,params,result,anyOrder=false)=>{
  const shown=selectRowsSql(params,table,'Input');
  assert.ok(shown.sql,shown.notShown);
  const file=sqlRowsOf(result.table);
  same(file.rows,run(table,'Input',shown.sql),file.columns,anyOrder);
};
test('Select rows: values kept in the order named, numbers and text',()=>{
  const p={label:'S',keyColumn:'region',values:['South','North']};
  checkSelect(cases,p,selectRows(cases,'region',p.values));
  const q={label:'S',keyColumn:'year',values:['2021','9']};
  checkSelect(cases,q,selectRows(cases,'year',q.values));
});
test('Select rows: leaving out keeps the rows whose cell is empty',()=>{
  const p={label:'S',keyColumn:'region',values:['North'],leaveOut:true};
  checkSelect(cases,p,selectRows(cases,'region',p.values,true));
  // A number column's empty cell is NULL: a record with no female count is kept when 12 is left out.
  const w={label:'S',keyColumn:'female',values:['12'],leaveOut:true};
  checkSelect(wide,w,selectRows(wide,'female',['12'],true));
});
test('Select rows: a range of numbers, and of dates taking the whole last day',()=>{
  const p={label:'S',keyColumn:'year',values:[],range:{from:'10',to:'2020'}};
  checkSelect(cases,p,selectRange(cases,'year','10','2020'));
  const d={label:'S',keyColumn:'onset',values:[],range:{from:'2024-01-02',to:'2024-01-05'}};
  checkSelect(cases,d,selectRange(cases,'onset','2024-01-02','2024-01-05'));
});
test('Select rows: the first by a value in each group, ties kept',()=>{
  const tied=long(['region','id'],'cases',[[{region:'N',id:'1'},5],[{region:'N',id:'2'},9],[{region:'N',id:'3'},9],[{region:'S',id:'4'},2],[{region:'S',id:'5'},null],[{region:'S',id:'6'},3]]);
  const first={n:1,by:'cases',order:'largest',within:['region']};
  const p={label:'S',keyColumn:'cases',values:[],first};
  const shown=selectRowsSql(p,tied,'Input'),got=run(tied,'Input',shown.sql).map(({rank,...r})=>r);
  const file=sqlRowsOf(selectFirst(tied,first).table);
  same(file.rows,got,file.columns,true);
  const byYear={n:2,by:'year',order:'smallest'};
  const q={label:'S',keyColumn:'year',values:[],first:byYear};
  const rows=run(cases,'Input',selectRowsSql(q,cases,'Input').sql).map(({rank,...r})=>r),want=sqlRowsOf(selectFirst(cases,byYear).table);
  same(want.rows,rows,want.columns,true);
});
test('Select rows on a wide file: a column of the file keeps whole records; its columns themselves are columns',()=>{
  const p={label:'S',keyColumn:'county',values:['Beta']};
  checkSelect(wide,p,selectRows(wide,'county',['Beta']));
  const c={label:'S',keyColumn:'measure',values:['female']};
  const shown=selectRowsSql(c,wide,'Input'),got=run(wide,'Input',shown.sql);
  assert.deepEqual(Object.keys(got[0]),['county','district','female']);
  assert.equal(got.length,4);
});
test('Select rows: a cell listing several values is not shown as SQL',()=>{
  assert.ok(selectRowsSql({label:'S',keyColumn:'region',values:['N'],separator:';'},cases,'Input').notShown);
});

const checkGroup=(table,params,columns)=>{
  const shown=groupTableSql(params,table,'Input');
  assert.ok(shown.sql,shown.notShown);
  const result=groupTable(table,params),got=run(table,'Input',shown.sql);
  return {result,got,shown};
};
test('Total within groups: sum, an empty cell making its group unknown, and excluded on request',()=>{
  for(const excludeMissing of [false,true]){
    const p={label:'T',by:['region'],excludeMissing};
    const {result,got}=checkGroup(cases,p);
    same(sqlRowsOf(result.table).rows,got,['region','cases']);
  }
});
test('Total within groups: count, mean, minimum and maximum; groups in the order of their numbers',()=>{
  for(const aggregate of ['count','mean','minimum','maximum']){
    const p={label:'T',by:['age'],aggregate,excludeMissing:true};
    const {result,got}=checkGroup(cases,p);
    const file=sqlRowsOf(result.table);
    same(file.rows,got,file.columns);
  }
});
test('Total within groups: two columns, one numbered and one not, each in its order',()=>{
  const p={label:'T',by:['region','age'],excludeMissing:false};
  const {result,got}=checkGroup(cases,p);
  same(sqlRowsOf(result.table).rows,got,['region','age','cases']);
});
test('Total within groups: a key column of numbers totalled',()=>{
  const p={label:'T',by:['region'],total:'year',excludeMissing:true};
  const {result,got}=checkGroup(cases,p);
  same(sqlRowsOf(result.table).rows,got,['region','year']);
});
test('Total within groups on a wide file: each column totalled; a count counts records',()=>{
  const p={label:'T',by:['county'],excludeMissing:false};
  const {result,got}=checkGroup(wide,p);
  // The step's result is one row per county and column; the query's one row per county with a column each.
  const pivot=new Map();for(const r of result.table.rows){const k=r.key.county;pivot.set(k,{...(pivot.get(k)??{county:k}),[r.key.measure]:r.value});}
  same([...pivot.values()],got,['county','male','female']);
  const c={label:'T',by:['county'],aggregate:'count'};
  const counted=checkGroup(wide,c);
  same(sqlRowsOf(counted.result.table).rows,counted.got,['county','rows']);
});
test('Total within groups: shares, each row beside its group, and the median are said as not shown',()=>{
  assert.ok(groupTableSql({label:'T',by:['region'],share:{within:[]}},cases,'Input').notShown);
  assert.ok(groupTableSql({label:'T',by:['region'],beside:true},cases,'Input').notShown);
  assert.ok(groupTableSql({label:'T',by:['region'],aggregate:'median'},cases,'Input').notShown);
});

// PR #40'S REVIEW (Gemini, 2026-12-09): each test below failed before its fix.
test('Select rows: the first by a value, on a table that already has a column named rank',()=>{
  const t=long(['id','rank'],'score',[[{id:'a',rank:'100'},10],[{id:'b',rank:'1'},50],[{id:'c',rank:'2'},30]]);
  const first={n:1,by:'score',order:'smallest'};
  const got=run(t,'Input',selectRowsSql({label:'S',keyColumn:'score',values:[],first},t,'Input').sql);
  const want=sqlRowsOf(selectFirst(t,first).table);
  assert.deepEqual(Object.keys(got[0]??{}).sort(),[...want.columns].sort(),'the same columns, no more');
  same(want.rows,got,want.columns);
});
test('Total within groups: the groups in order when the step before is named "first"',()=>{
  const p={label:'T',by:['region','age'],excludeMissing:false};
  const shown=groupTableSql(p,cases,'first'),got=run(cases,'first',shown.sql);
  same(sqlRowsOf(groupTable(cases,p).table).rows,got,['region','age','cases']);
});
// PR #40'S FINAL REVIEW (Gemini, 2026-12-09): SQLite matches names whatever their case, so Rank and First collide too.
test('Select rows: the first by a value, on a table that has a column named Rank',()=>{
  const t=long(['id','Rank'],'score',[[{id:'a',Rank:'100'},10],[{id:'b',Rank:'1'},50],[{id:'c',Rank:'2'},30]]);
  const first={n:1,by:'score',order:'smallest'};
  const got=run(t,'Input',selectRowsSql({label:'S',keyColumn:'score',values:[],first},t,'Input').sql);
  const want=sqlRowsOf(selectFirst(t,first).table);
  same(want.rows,got,want.columns);
});
test('Total within groups: the groups in order when the step before is named "First"',()=>{
  const p={label:'T',by:['region','age'],excludeMissing:false};
  const shown=groupTableSql(p,cases,'First'),got=run(cases,'First',shown.sql);
  same(sqlRowsOf(groupTable(cases,p).table).rows,got,['region','age','cases']);
});
test('Select rows: a range of numbers on a column with no values is read as numbers, not dates',()=>{
  const t=long(['id','age'],'cases',[[{id:'a',age:''},1],[{id:'b',age:''},2]]);
  const shown=selectRowsSql({label:'S',keyColumn:'age',values:[],range:{from:'0',to:'30'}},t,'Input');
  assert.ok(!/substr|whole day/.test(shown.sql),shown.sql);
});
