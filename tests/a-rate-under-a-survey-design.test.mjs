import test from 'node:test';
import assert from 'node:assert/strict';
import {computeRate,rateTable,rateReceipt} from '../build/rate.js';

/** RATE UNDER A SURVEY'S DESIGN (data-2, 2026-12-27; stat-1's order, decided 2026-12-19: "C", intervals from the
 *  weights, strata and clusters themselves). Where the table declares a weight, a stratum or a cluster, each group's rate
 *  is the ratio of its weighted events to its weighted units, with a Taylor-linearized standard error, its interval and
 *  its design effect, estimated within the whole design. Eight records in two strata, one of one cluster; every figure
 *  is svy 2026.1.1's (estimation.ratio, deff "wr", Singleton "center", and estimation.prop with Korn and Graubard). */
const LONELY=[[1,1,0,0],[0,2,0,0],[1,1,0,1],[1,1,0,1],[0,2,0,2],[0,1,0,2],[1,3,1,3],[0,1,1,3]];
const Y=[1,0,2,1,0,1,3,0],X=[2,1,3,1,2,2,4,1],G=['x','y','x','y','x','x','y','x'];
const DESIGN={weight:'w',stratum:'h',cluster:'c'};
const records=(value=i=>Y[i],units=i=>X[i])=>LONELY.map((r,i)=>({id:`r${i}`,properties:{
  g:G[i],y:value(i),x:units(i),w:r[1],h:`h${r[2]}`,c:`c${r[3]}`}}));
const options=(o={})=>({numeratorField:'y',denominatorField:'x',groupBy:'g',denominatorUnit:'other',rateKind:'proportion',multiplier:1,
  minimumDenominator:0,numeratorPeriod:'2026',denominatorVintage:'2026',interval:true,...o});
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);

test('each group\'s rate is its weighted events over its weighted units, with svy\'s standard error and design effect',()=>{
  const result=computeRate(records(),options(),undefined,DESIGN);
  const [x,y]=result.rows;
  assert.equal(x.label,'x');
  close(x.survey.rate,1/3,1e-14,'x ratio');close(x.survey.se,0.14958791130929178,1e-12,'x se');
  close(x.survey.designEffect,0.9666666666666667,1e-12,'x deff');assert.equal(x.survey.degreesOfFreedom,2);
  close(x.survey.lower,-0.3102915015991114,1e-9,'x lower');close(x.survey.upper,0.976958168265778,1e-9,'x upper');
  close(y.survey.rate,2/3,1e-14,'y ratio');close(y.survey.se,0.12171612389003691,1e-12,'y se');
  // Group y has no record in cluster c2: three clusters in two strata, one degree of freedom.
  assert.equal(y.survey.degreesOfFreedom,1);close(y.survey.upper,2.2132166565070794,1e-9,'y upper');
  assert.match(y.survey.intervalMethod,/^t on 1 degree of freedom/);
  close(result.survey.overall.rate,0.5185185185185185,1e-14,'overall');close(result.survey.overall.se,0.12964958730392717,1e-12,'overall se');
  close(result.survey.overall.designEffect,1.1990144193894772,1e-12,'overall deff');
  // The plain rate stays: 1+2+0+1+0 of 2+3+2+2+1 for x.
  assert.equal(x.rate,4/10);
  assert.deepEqual(result.survey.lonely,['h1']);assert.equal(result.survey.leftOut,0);
});

test('a proportion of records counted 0 or 1 out of 1 takes Korn and Graubard\'s interval, scaled by the multiplier',()=>{
  const result=computeRate(records(i=>LONELY[i][0],()=>1),options({rateKind:'proportion',multiplier:100,denominatorUnit:'people'}),undefined,DESIGN);
  const [x]=result.rows;
  close(x.survey.rate,100/3,1e-12,'x percent');close(x.survey.se,28.32788618662658,1e-10,'x se');
  close(x.survey.lower,3.362184549950862e-03,1e-7,'x KG lower');close(x.survey.upper,99.41942873164232,1e-7,'x KG upper');
  assert.equal(x.survey.intervalMethod,'Korn and Graubard');
  close(result.survey.overall.lower,1.0332636319791932,1e-7,'overall KG lower');
});

test('a record with no usable weight is in no survey figure, and counted; the plain rate still holds it',()=>{
  const rs=records();rs[0].properties.w='';
  const result=computeRate(rs,options(),undefined,DESIGN);
  assert.equal(result.survey.leftOut,1);
  assert.equal(result.rows[0].numerator,4);
  assert.match(result.survey.sentence,/1 record with no usable weight, stratum or cluster is in no survey figure/);
});

test('the table carries the survey figures, named as such; the receipt holds the design and each group\'s',()=>{
  const result=computeRate(records(),options(),undefined,DESIGN);
  const table=rateTable(result);
  assert.equal(table.interval.estimate,'survey per 1 other');
  const x=table.rows.filter(r=>r.key.g==='x');
  assert.deepEqual(x.map(r=>r.key.statistic),['survey per 1 other','survey lower 95%','survey upper 95%']);
  close(x[0].value,1/3,1e-14,'x in the table');
  const plain=rateTable(computeRate(records(),options({interval:false}),undefined,DESIGN));
  assert.equal(plain.valueField,'survey per 1 other');close(plain.rows[0].value,1/3,1e-14,'x without the interval');
  const receipt=rateReceipt({id:'r'},result,'run','t');
  assert.match(receipt.facts,/fw:surveyWeightField "w"; fw:surveyStratumField "h"; fw:surveyClusterField "c"/);
  assert.match(receipt.facts,/fw:surveyDesignEffect "0\.9666666666666/);
  assert.match(receipt.method,/Taylor linearization/);
});

test('no design declared, nothing changes',()=>{
  const result=computeRate(records(),options());
  assert.equal(result.survey,undefined);assert.equal(result.rows[0].survey,undefined);
  assert.equal(rateTable(result).interval.estimate,'per 1 other');
});
