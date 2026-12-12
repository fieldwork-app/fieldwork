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
test('Total within groups: count, mean, minimum, maximum and median; groups in the order of their numbers',()=>{
  // The median of 5-9's two values is their mean: SQLite's MEDIAN, in the sql.js Fieldwork ships, takes it the same way.
  for(const aggregate of ['count','mean','minimum','maximum','median']){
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
test('Total within groups: a median over a group with an empty cell is unknown, as the step says',()=>{
  const {result,got}=checkGroup(cases,{label:'T',by:['region'],aggregate:'median',excludeMissing:false});
  same(sqlRowsOf(result.table).rows,got,['region','cases']);
});
test('Total within groups: shares and each row beside its group are said as not shown',()=>{
  assert.ok(groupTableSql({label:'T',by:['region'],share:{within:[]}},cases,'Input').notShown);
  assert.ok(groupTableSql({label:'T',by:['region'],beside:true},cases,'Input').notShown);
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

// APPEND ROWS AND RELATE A COLUMN (experiment 248, 2026-12-10): two and more inputs, each loaded under its step's name.
import {appendTables,lineUpOf,appendLabel} from '../build/append-rows.js';
import {relateTable,relateShape} from '../build/relate-table.js';
import {normaliseName} from '../build/deduplicate-points.js';
import {appendRowsSql,relateTableSql} from '../build/sql-equivalent.js';

function runMany(inputs,sql){
  const db=new SQL.Database();
  for(const [table,name] of inputs){const file=sqlRowsOf(table);
    db.run(`CREATE TABLE ${ident(name)} (${file.columns.map(c=>`${ident(c)} ${file.numbers.includes(c)?'REAL':'TEXT'}`).join(', ')})`);
    const insert=db.prepare(`INSERT INTO ${ident(name)} VALUES (${file.columns.map(()=>'?').join(', ')})`);
    for(const row of file.rows)insert.run(file.columns.map(c=>row[c]));insert.free();}
  const [result]=db.exec(sql);db.close();
  return result?result.values.map(v=>Object.fromEntries(result.columns.map((c,i)=>[c,v[i]]))):[];
}
const checkAppend=(tables,names,p)=>{
  const shown=appendRowsSql(p,tables,names,appendTables,lineUpOf,appendLabel);
  assert.ok(shown.sql,shown.notShown);
  const file=sqlRowsOf(appendTables(tables,p,names).table);
  same(file.rows,runMany(tables.map((t,i)=>[t,names[i]]),shown.sql),file.columns);
  return shown.sql;
};
const week1=long(['region','age'],'cases',[[{region:'North',age:'0-4'},4],[{region:'South',age:'5-9'},null]]);
const week2=long(['region','age'],'cases',[[{region:'East',age:'0-4'},2],[{region:'North',age:'5-9'},7.5]]);
const week3=long(['province','age','sex'],'cases',[[{province:'South',age:'0-4',sex:'F'},1],[{province:'North',age:'10-14',sex:'M'},3]]);
const counts=long(['region','age'],'count',[[{region:'West',age:'0-4'},9]]);
const other=(county,district,v)=>Object.entries(v).map(([m,x])=>({key:{county,district,measure:m},value:x}));
const wide2={kind:'data-table',keys:['county','district','measure'],valueField:'value',missingValueCount:0,
  rows:[...other('Gamma','g1',{male:3,under5:1}),...other('Gamma','g2',{male:4,under5:2})],wide:{measureKey:'measure',subjectKeys:['county','district']}};
wide2.rowCount=wide2.rows.length;

test('Append rows: two tables stacked, then three with the source named and a new key',()=>{
  checkAppend([week1,week2],['Week 1','Week 2'],{label:'A'});
  const sql=checkAppend([week1,week2,week3],['Week 1','Week 2','Week 3'],
    {label:'A',nameSource:true,sourceColumn:'week',labels:['1','2','3'],newKey:'id',stackUnder:[{table:2,column:'province',as:'region'}]});
  // Week 3's "sex" is a column the others have not got: empty on their rows.
  assert.match(sql,/'' AS "sex"/);assert.match(sql,/"province" AS "region"/);
});
test('Append rows: values under one name, and wide files whose columns differ',()=>{
  checkAppend([week1,counts],['Week 1','Counts'],{label:'A',valuesAs:'n'});
  const sql=checkAppend([wide,wide2],['Wide','Wide 2'],{label:'A',newKey:'record'});
  assert.match(sql,/NULL AS "under5"/);
});
test('Append rows: a refusal of the step is said, not a query',()=>{
  assert.throws(()=>appendRowsSql({label:'A'},[week1,counts],['Week 1','Counts'],appendTables,lineUpOf,appendLabel),/value column/);
});

const checkRelate=(left,right,p)=>{
  const shown=relateTableSql(p,left,right,'Line list','Districts',relateTable,normaliseName);
  assert.ok(shown.sql,shown.notShown);
  const file=sqlRowsOf(relateTable(left,right,p).table);
  same(file.rows,runMany([[left,'Line list'],[right,'Districts']],shown.sql),file.columns);
  return shown.sql;
};
const decide=(left,right,p,decision,label)=>{const {signature}=relateShape(left,right,p);
  return {...p,unmatched:{decision,signature,...(label!==undefined?{label}:{})}};};
const linelist=long(['district','week'],'cases',[
  [{district:'North-East',week:'1'},3],[{district:'  Kailahun',week:'1'},null],[{district:'BO',week:'2'},5],
  [{district:'Unknown',week:'2'},1],[{district:'',week:'3'},2],[{district:'north   east',week:'3'},4]]);
const districts=long(['name','type','code'],'population',[
  [{name:'north east',type:'rural',code:'NE'},1000],[{name:'Kailahun',type:'rural',code:'KL'},null],[{name:'Bo',type:'urban',code:'BO'},500],
  [{name:'Bo',type:'urban',code:'BO'},500],[{name:'Port Loko',type:'rural',code:'PL'},800]]);

test('Relate: keys folded as the step folds them; unmatched rows dropped, kept under a name, or kept empty',()=>{
  const p={label:'R',on:'district',rightOn:'name',bring:'type'};
  const sql=checkRelate(linelist,districts,decide(linelist,districts,p,'drop'));
  assert.match(sql,/REPLACE\(/);assert.match(sql,/ JOIN /);
  checkRelate(linelist,districts,decide(linelist,districts,{...p,alsoBring:['code'],bringAs:'setting'},'keep','not listed'));
  checkRelate(linelist,districts,decide(linelist,districts,p,'empty'));
});
test('Relate: the second table\'s value brought, empty where its only rows have none',()=>{
  checkRelate(linelist,districts,decide(linelist,districts,{label:'R',on:'district',rightOn:'name',bring:'population'},'empty'));
});
test('Relate: one row per match, in the second table\'s order; two key columns',()=>{
  const sites=long(['district','site'],'beds',[[{district:'Bo',site:'Hospital'},10],[{district:'bo',site:'Clinic'},2],[{district:'Kailahun',site:'Clinic'},1]]);
  checkRelate(linelist,sites,decide(linelist,sites,{label:'R',on:'district',bring:'site',several:'each'},'drop'));
  const left=long(['district','week'],'cases',[[{district:'Bo',week:'1'},1],[{district:'Bo',week:''},2],[{district:'Kailahun',week:'2'},3]]);
  const right=long(['district','week','alert'],'n',[[{district:'bo',week:'1',alert:'yes'},0],[{district:'Kailahun',week:'2',alert:'no'},0]]);
  checkRelate(left,right,decide(left,right,{label:'R',on:'district',alsoOn:['week'],bring:'alert'},'keep','none'));
});
test('Relate: a wide first table, its records kept as rows',()=>{
  const lookup=long(['district','zone'],'n',[[{district:'a1',zone:'Z1'},0],[{district:'b1',zone:'Z2'},0],[{district:'b2',zone:'Z2'},0]]);
  checkRelate(wide,lookup,decide(wide,lookup,{label:'R',on:'district',bring:'zone'},'keep','none'));
});
test('Relate: a wide second table, one of its columns brought and two more beside it (table-4)',()=>{
  const cases=long(['district'],'cases',[[{district:'g1'},3],[{district:'g2'},5],[{district:'g9'},1]]);
  const census=long(['district','measure'],'value',[[{district:'g1',measure:'total'},10],[{district:'g1',measure:'male'},4],
    [{district:'g1',measure:'female'},6],[{district:'g2',measure:'total'},20],[{district:'g2',measure:'male'},null],[{district:'g2',measure:'female'},11]]);
  census.wide={measureKey:'measure',subjectKeys:['district']};
  checkRelate(cases,census,decide(cases,census,{label:'R',on:'district',bring:'total',alsoBring:['male','female'],normalisation:'exact'},'empty'));
});
test('Relate: a key SQLite cannot fold as the step does is said, not shown',()=>{
  const left=long(['district'],'cases',[[{district:'ÉVORA'},1]]),right=long(['district','zone'],'n',[[{district:'évora',zone:'S'},0]]);
  const shown=relateTableSql({label:'R',on:'district',bring:'zone'},left,right,'Line list','Districts',relateTable,normaliseName);
  assert.equal(shown.sql,undefined);assert.match(shown.notShown,/ÉVORA/);
  const tab=long(['district'],'cases',[[{district:'Bo\t'},1]]),bo=long(['district','zone'],'n',[[{district:'Bo',zone:'S'},0]]);
  assert.match(relateTableSql({label:'R',on:'district',bring:'zone',normalisation:'exact'},tab,bo,'L','R',relateTable,normaliseName).notShown,/cannot fold/);
});
test('Relate: one row per match brings only the values a key has, not its empty one',()=>{
  const right=long(['name'],'population',[[{name:'Bo'},500],[{name:'bo'},null],[{name:'Bo'},600],[{name:'Kailahun'},null]]);
  const left=long(['district'],'cases',[[{district:'BO'},1],[{district:'Kailahun'},2]]);
  checkRelate(left,right,{label:'R',on:'district',rightOn:'name',bring:'population',several:'each'});
});

/** PR #42 REVIEW, Relate's SQL. Brought as a name the second table already has a column of: GROUP BY that name read the
 *  column, not the value brought. A kept category that looks like a number, on a column of text, stays text: '007' was
 *  written 007, and SQLite gave 7. */
test('Relate: brought under a name the second table has, and a kept category that looks like a number',()=>{
  const p={label:'R',on:'district',rightOn:'name',bring:'type'};
  const coded=long(['name','type','code'],'population',[[{name:'Bo',type:'urban',code:'BO'},1],[{name:'Bo',type:'urban',code:'B2'},2],[{name:'north east',type:'rural',code:'NE'},3]]);
  for(const several of [undefined,'each'])
    checkRelate(linelist,coded,decide(linelist,coded,{...p,bringAs:'code',...(several?{several}:{})},'drop'));
  checkRelate(linelist,districts,decide(linelist,districts,p,'keep','007'));
});

/** PR #42 REVIEW, Append rows' SQL. A column stacked under another name, where another table has a column of its old
 *  name: the moved column was also selected under its old name. */
test('Append rows: a column stacked under another name is not also kept under its own',()=>{
  const a=long(['region','province'],'cases',[[{region:'North',province:'P1'},1]]);
  const b=long(['province','age'],'cases',[[{province:'South',age:'0-4'},2]]);
  checkAppend([a,b],['A','B'],{label:'A',stackUnder:[{table:1,column:'province',as:'region'}]});
});
