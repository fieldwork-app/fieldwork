import test from 'node:test';
import assert from 'node:assert/strict';
import {describeTable,ALL} from '../build/descriptive-statistics.js';

/** DESCRIPTIVE STATISTICS UNDER A DECLARED DESIGN (stat-1, 0.237). Eight records in two strata, A of three clusters and
 *  B of one, each with a group, a 0/1 vaccinated and an age. The figures are svy 2026.1.1's, `by="g"`, Singleton
 *  "center", deff "wr", ci_method "korn-graubard"; a group's standard error was also worked from the formulas by hand. */
const people=[
  ['1',1,1,'A','a1','x',30],['2',0,2,'A','a1','y',40],['3',1,1,'A','a2','x',55],['4',1,1,'A','a2','y',20],
  ['5',0,2,'A','a3','x',61],['6',0,1,'A','a3','x',33],['7',1,3,'B','b1','y',47],['8',0,1,'B','b1','x',29]];
const table={kind:'data-table',keys:['id','vaccinated','w','h','c','g'],valueField:'age',primaryKey:['id'],
  rows:people.map(([id,vaccinated,w,h,c,g,age])=>({key:{id,vaccinated:String(vaccinated),w,h,c,g},value:age})),rowCount:8,missingValueCount:0};
const scales={w:{role:'weight'},h:{role:'stratum'},c:{role:'cluster'},vaccinated:{scale:'nominal'},id:{scale:'nominal'}};
const cell=(t,where)=>Object.fromEntries(t.rows.filter(r=>Object.entries(where).every(([k,v])=>r.key[k]===v)).map(r=>[r.key.statistic,r.value]));
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);

test('a number is estimated under the design, in each group within the whole design',()=>{
  const r=describeTable(table,{columns:['age','vaccinated'],by:'g'},scales);
  const all=cell(r.table,{column:'age',g:ALL});
  close(all['survey mean'],42.5,1e-14,'mean');close(all['survey standard error'],3.4798527267687636,1e-12,'se');
  close(all['design effect'],0.5501284478096268,1e-12,'deff');assert.equal(all['survey degrees of freedom'],2);
  const x=cell(r.table,{column:'age',g:'x'});
  close(x['survey mean'],44.833333333333336,1e-14,'x mean');close(x['survey standard error'],5.870844997754097,1e-12,'x se');
  close(x['survey lower 95% limit'],19.573126077810695,1e-10,'x lower');close(x['survey upper 95% limit'],70.09354058885597,1e-10,'x upper');
  const y=cell(r.table,{column:'age',g:'y'});
  // Group y holds no record in cluster a3: one degree of freedom, where the design has two.
  assert.equal(y['survey degrees of freedom'],1);close(y['survey lower 95% limit'],-20.487379569531143,1e-9,'y lower');
  // The plain mean is still there, unweighted.
  close(all.mean,(30+40+55+20+61+33+47+29)/8,1e-14,'the plain mean');
});

test('a category\u2019s percent under the design takes Korn and Graubard\u2019s interval',()=>{
  const r=describeTable(table,{columns:['vaccinated'],by:'g'},scales);
  const x=cell(r.table,{column:'vaccinated',value:'1',g:'x'});
  close(x['survey percent'],100/3,1e-12,'x percent');close(x['survey standard error'],28.32788618662658,1e-10,'x se');
  close(x['survey lower 95% limit'],0.003362184549950862,1e-7,'x KG lower');close(x['survey upper 95% limit'],99.41942873164232,1e-7,'x KG upper');
  close(x['design effect'],1.444444444444444,1e-12,'x deff');
  const all=cell(r.table,{column:'vaccinated',value:'1',g:ALL});
  close(all['survey percent'],50,1e-12,'percent');close(all['survey standard error'],19.982631347136331,1e-10,'se');
  close(all['design effect'],1.1180555555555558,1e-12,'deff');
});

test('the design is said: its columns, the method, the lonely stratum, and the design columns are not described',()=>{
  const r=describeTable(table,{by:'g'},scales);
  assert.deepEqual(r.described.map(d=>d.column).sort(),['age','id','vaccinated']);
  assert.deepEqual(r.design,{weight:'w',stratum:'h',cluster:'c',level:95,leftOut:0,lonely:['B']});
  assert.match(r.sentence,/under the declared design \(weight w, stratum h and cluster c\)/);
  assert.match(r.sentence,/h B has one cluster, centred on the overall mean/);
  assert.match(r.sentence,/Korn and Graubard/);
});

test('a record with no usable weight is in no survey figure, counted, and never refused',()=>{
  const gapped={...table,rows:table.rows.map((row,i)=>i===1?{...row,key:{...row.key,w:''}}:row)};
  const r=describeTable(gapped,{columns:['age']},scales);
  assert.equal(r.design.leftOut,1);assert.match(r.sentence,/1 record with no usable weight, stratum or cluster is in no survey figure/);
  const all=cell(r.table,{column:'age'});
  assert.equal(all.n,8,'the plain figures keep every record');
  assert.ok(Number.isFinite(all['survey mean']));
});

test('no design declared, nothing changes',()=>{
  const r=describeTable(table,{columns:['age']},{vaccinated:{scale:'nominal'}});
  assert.equal(r.design,undefined);
  assert.ok(!r.table.rows.some(row=>String(row.key.statistic).startsWith('survey')));
  assert.doesNotMatch(r.sentence,/design/);
});
