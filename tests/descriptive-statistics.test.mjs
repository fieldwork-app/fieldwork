/** DESCRIPTIVE STATISTICS OF A TABLE'S COLUMNS (experiment 257, 2026-12-14).
 *
 *  A made-up line list of six people: age (one not recorded), sex, district written as a code, and outcome (one not
 *  recorded). The numbers are worked by hand; the quartiles are R's, `quantile(x, c(.25, .5, .75))`, type 7, its default:
 *  for 20, 30, 40, 50, 60 they are 30, 40, 50; for 20, 30, 50 they are 25, 30, 40; for 40, 60 they are 45, 50, 55. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {describeTable,quantile7,ALL,NOT_RECORDED} from '../build/descriptive-statistics.js';

const people=[
  {id:'1',sex:'F',district:'1',outcome:'recovered',age:30},
  {id:'2',sex:'M',district:'1',outcome:'died',age:40},
  {id:'3',sex:'F',district:'2',outcome:'recovered',age:50},
  {id:'4',sex:'M',district:'2',outcome:'recovered',age:null},
  {id:'5',sex:'F',district:'1',outcome:'',age:20},
  {id:'6',sex:'M',district:'2',outcome:'died',age:60},
];
const lineList={kind:'data-table',keys:['id','sex','district','outcome'],valueField:'age',
  rows:people.map(({age,...key})=>({key,value:age})),rowCount:6,missingValueCount:1};
const nominal={district:{scale:'nominal'}};
const cell=(t,where)=>{const rows=t.rows.filter(r=>Object.entries(where).every(([k,v])=>k==='statistic'?true:r.key[k]===v));
  return Object.fromEntries(rows.map(r=>[r.key.statistic,r.value]));};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} is not ${b}`);

test('a column of numbers: n, not recorded, mean, standard deviation, median, quartiles and range',()=>{
  const {table}=describeTable(lineList,{columns:['age']});
  const s=cell(table,{column:'age'});
  assert.equal(s.n,5);assert.equal(s[NOT_RECORDED],1);
  near(s.mean,40);near(s['standard deviation'],Math.sqrt(250));
  assert.deepEqual([s['lower quartile'],s.median,s['upper quartile'],s.minimum,s.maximum],[30,40,50,20,60]);
  assert.deepEqual(table.shownWide.measureKey,'statistic');
});

test('R type 7 quartiles at the ends and between order statistics',()=>{
  assert.equal(quantile7([20,30,50],0.25),25);assert.equal(quantile7([20,30,50],0.75),40);
  assert.equal(quantile7([7],0.25),7);
});

test('a column of categories: each value’s n and percent of the recorded values, and not recorded apart',()=>{
  const {table}=describeTable(lineList,{columns:['outcome']});
  const of=v=>cell(table,{column:'outcome',value:v});
  assert.deepEqual(table.rows.filter(r=>r.key.statistic==='n').map(r=>r.key.value),['recovered','died',NOT_RECORDED]);
  assert.deepEqual(of('recovered'),{n:3,percent:60});assert.deepEqual(of('died'),{n:2,percent:40});
  assert.deepEqual(of(NOT_RECORDED),{n:1,percent:null});
});

test('a code is not a quantity: a district declared nominal is categories; undeclared, it is read from its values and said',()=>{
  const declared=describeTable(lineList,{columns:['district']},nominal);
  assert.equal(declared.described[0].kind,'categories');assert.equal(declared.described[0].read,'declared');
  assert.ok(!/read from/.test(declared.sentence));
  const read=describeTable(lineList,{columns:['district']});
  assert.equal(read.described[0].kind,'numbers');assert.equal(read.described[0].read,'values');
  assert.match(read.sentence,/district has no declared scale and was read from its values/);
});

test('two columns: age by sex, each group beside All',()=>{
  const {table,sentence}=describeTable(lineList,{columns:['age'],by:'sex'});
  assert.deepEqual([...new Set(table.rows.map(r=>r.key.sex))],[ALL,'F','M']);
  const f=cell(table,{column:'age',sex:'F'}),m=cell(table,{column:'age',sex:'M'});
  near(f.mean,100/3);near(f['standard deviation'],Math.sqrt(700/3));
  assert.deepEqual([f['lower quartile'],f.median,f['upper quartile']],[25,30,40]);
  assert.deepEqual([m.n,m[NOT_RECORDED],m.mean,m['lower quartile'],m.median,m['upper quartile']],[2,1,50,45,50,55]);
  assert.match(sentence,/by sex/);assert.match(sentence,/Nothing here tests a difference/);
});

test('two categorical columns: a value’s percent of each group, or of the value across the groups',()=>{
  const byGroup=describeTable(lineList,{columns:['outcome'],by:'sex'}).table;
  assert.deepEqual(cell(byGroup,{column:'outcome',value:'recovered',sex:'F'}),{n:2,percent:100});
  assert.deepEqual(cell(byGroup,{column:'outcome',value:'died',sex:'F'}),{n:0,percent:0});
  const byValue=describeTable(lineList,{columns:['outcome'],by:'sex',percentOf:'value'}).table;
  near(cell(byValue,{column:'outcome',value:'recovered',sex:'F'}).percent,200/3);
  near(cell(byValue,{column:'outcome',value:'recovered',sex:'M'}).percent,100/3);
  assert.equal(cell(byValue,{column:'outcome',value:'recovered',sex:ALL}).percent,100);
});

test('three columns: outcome by sex within district',()=>{
  const {table,sentence}=describeTable(lineList,{columns:['outcome'],by:'sex',within:'district'},nominal);
  assert.deepEqual(table.keys,['column','kind','value','district','sex','statistic']);
  assert.deepEqual(cell(table,{column:'outcome',value:'recovered',district:'1',sex:'F'}),{n:1,percent:100});
  assert.deepEqual(cell(table,{column:'outcome',value:NOT_RECORDED,district:'1',sex:'F'}),{n:1,percent:null});
  assert.deepEqual(cell(table,{column:'outcome',value:'died',district:'2',sex:'M'}),{n:1,percent:50});
  assert.match(sentence,/within district/);
});

test('a record with no value in the by column is a group of its own, not dropped',()=>{
  const gap={...lineList,rows:lineList.rows.map((r,i)=>i===0?{...r,key:{...r.key,sex:''}}:r)};
  const {table,noBy,sentence}=describeTable(gap,{columns:['age'],by:'sex'});
  // In the order first met: record 1, the first F, has no sex now, so M comes first.
  assert.equal(noBy,1);assert.deepEqual([...new Set(table.rows.map(r=>r.key.sex))],[ALL,'M','F',NOT_RECORDED]);
  assert.equal(cell(table,{column:'age',sex:NOT_RECORDED}).n,1);
  assert.match(sentence,/1 record with no sex is a group of its own/);
});

test('refused: a by column the table lacks, and by and within the same',()=>{
  assert.throws(()=>describeTable(lineList,{by:'region'}),/no "region" column/);
  assert.throws(()=>describeTable(lineList,{by:'sex',within:'sex'}),/the same column/);
});

test('every column by default, the by and within columns left out of what is described',()=>{
  const {described}=describeTable(lineList,{by:'sex'},nominal);
  assert.deepEqual(described.map(d=>[d.column,d.kind]),[['id','numbers'],['district','categories'],['outcome','categories'],['age','numbers']]);
});

// PR #59 REVIEW (2026-12-15): three defects, each failing here before its repair.
test('the value column is not also a key column: the table this makes can be described again',()=>{
  const {table}=describeTable(lineList,{columns:['outcome']});
  assert.ok(!table.keys.includes(table.valueField),`${table.valueField} is both a key and the value column`);
  const again=describeTable(table,{columns:['value']}).table;
  const levels=new Set(again.rows.map(r=>r.key.value).filter(v=>v!==NOT_RECORDED));
  assert.ok(levels.has('recovered')&&levels.has('died'),'the levels were overwritten by their numbers');
});

test('a real value All or not recorded is not taken for the step’s own groups',()=>{
  const t={kind:'data-table',keys:['id','arm'],valueField:'age',rowCount:5,missingValueCount:0,rows:[
    {key:{id:'1',arm:'All'},value:10},{key:{id:'2',arm:'All'},value:20},{key:{id:'3',arm:'Partial'},value:30},
    {key:{id:'4',arm:'not recorded'},value:40},{key:{id:'5',arm:''},value:50}]};
  const made=describeTable(t,{columns:['age'],by:'arm'});
  const groups=[...new Set(made.table.rows.map(r=>r.key.arm))];
  assert.equal(groups.length,5,`groups ${groups.join(' | ')}`);
  const ids=made.table.rows.map(r=>made.table.keys.map(k=>r.key[k]).join('\u0001'));
  assert.equal(new Set(ids).size,ids.length,'two rows have the same keys');
  const n=g=>made.table.rows.find(r=>r.key.arm===g&&r.key.statistic==='n').value;
  assert.equal(n('All'),2,'the real All group holds its own two records');
  assert.equal(n('Partial'),1);assert.equal(n('not recorded'),1,'the real not recorded value holds its own record');
  const everyone=groups.find(g=>g!=='All'&&g!=='Partial'&&g!=='not recorded'&&n(g)===5);
  assert.ok(everyone,'a group of every record is still there, under a name of its own');
});

test('no column chosen is refused, not read as every column',()=>{
  assert.throws(()=>describeTable(lineList,{columns:[]}),/Choose at least one column/);
});

/** THE MODE OF A COLUMN OF NUMBERS (the practitioner, 2026-12-16: "descriptive stats has no mode").
 *
 *  A wide row holds one cell for each statistic, so a tie cannot be a list. The practitioner settled it the same day:
 *  the mode is the SMALLEST of the values that tie, and "values tied as mode" says how many tied, so a column with two
 *  modes never reads as a column with one. Where no value repeats, there is no mode: both are empty. */
test('the mode is the most frequent value, the smallest where several tie, with the tie counted',()=>{
  const ages=[4,4,7,9,9,2];
  const table={kind:'data-table',keys:['id'],valueField:'age',
    rows:ages.map((age,i)=>({key:{id:String(i)},value:age})),rowCount:ages.length,missingValueCount:0};
  const s=cell(describeTable(table,{columns:['age']}).table,{column:'age'});
  assert.equal(s.mode,4,'4 and 9 both occur twice; the smaller is the mode');
  assert.equal(s['values tied as mode'],2);

  const one=[4,4,7,9,2];
  const unique=cell(describeTable({...table,rows:one.map((age,i)=>({key:{id:String(i)},value:age})),rowCount:one.length},
    {columns:['age']}).table,{column:'age'});
  assert.equal(unique.mode,4);assert.equal(unique['values tied as mode'],1);

  // No value repeats: there is no mode to report, and the tie count is empty too, not 5.
  const distinct=[1,2,3,4,5];
  const none=cell(describeTable({...table,rows:distinct.map((age,i)=>({key:{id:String(i)},value:age})),rowCount:distinct.length},
    {columns:['age']}).table,{column:'age'});
  assert.equal(none.mode,null);assert.equal(none['values tied as mode'],null);
});
