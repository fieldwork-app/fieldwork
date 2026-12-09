import test from 'node:test';
import assert from 'node:assert/strict';
import {fitRegression,rowsOf,rowsWithResiduals,specFrom} from '../build/regression.js';

/** LINEAR REGRESSION AND RESIDUALS (experiment 247; the practitioner, 2026-12-08: "Add linear regression" and "Yes, in
 *  0.222" to residuals). Six places, read wide: heat on height. The values are statsmodels 0.15.0's OLS on the same rows. */
const places=[['A',1,1],['B',2,3],['C',3,2],['D',4,5],['E',5,4],['F',6,6]];
const rows=places.flatMap(([place,height,heat])=>[{key:{place,measure:'height'},value:height},{key:{place,measure:'heat'},value:heat}]);
const table={kind:'data-table',keys:['place','measure'],valueField:'value',rows,rowCount:rows.length,missingValueCount:0,
  wide:{keys:['place'],measureKey:'measure'}};
const params={label:'Heat on height',family:'linear',outcome:'heat',exposure:{column:'height',as:'numeric'},adjust:[],errors:'wald'};

test('a linear regression gives the difference per unit, its t interval and p, as statsmodels OLS does',()=>{
  const r=fitRegression(rowsOf(table),specFrom(params));
  const e=r.estimates[0];
  assert.equal(r.measure,'difference');
  assert.ok(Math.abs(e.ratio-0.8857142857142862)<1e-12,String(e.ratio));
  assert.ok(Math.abs(e.se-0.23211538298959905)<1e-12,String(e.se));
  assert.ok(Math.abs(e.lower-0.24125866677170282)<1e-9,String(e.lower));
  assert.ok(Math.abs(e.p-0.01884548104956269)<1e-9,String(e.p));
  assert.equal(r.residualDf,4);
  assert.ok(Math.abs(r.loglik- -7.120714374834743)<1e-12);
});

test('each row is given its fitted value and residual, keyed as the file\'s records are',()=>{
  const read=rowsOf(table);
  const r=fitRegression(read,specFrom(params));
  const out=rowsWithResiduals(table,read,r,'heat','linear');
  const value=(place,measure)=>out.rows.find(x=>x.key.place===place&&x.key.measure===measure)?.value;
  assert.ok(Math.abs(value('A','fitted')-1.2857142857142851)<1e-12);
  assert.ok(Math.abs(value('A','residual')-(1-1.2857142857142851))<1e-12);
  assert.equal(value('C','heat'),2);
  assert.deepEqual(out.wide,{keys:['place'],measureKey:'measure'});
  const residuals=places.map(([p])=>value(p,'residual'));
  assert.ok(Math.abs(residuals.reduce((a,b)=>a+b,0))<1e-12,'residuals of a model with an intercept sum to zero');
});

test('a row left out keeps its place with no fitted value; strata give no residuals; a linear model takes no profile',()=>{
  const gap={...table,rows:table.rows.map(r=>r.key.place==='C'&&r.key.measure==='heat'?{...r,value:null}:r)};
  const read=rowsOf(gap);
  const r=fitRegression(read,specFrom(params));
  assert.equal(r.rows.leftOut,1);
  const out=rowsWithResiduals(gap,read,r,'heat','linear');
  assert.equal(out.rows.find(x=>x.key.place==='C'&&x.key.measure==='residual').value,null);
  assert.throws(()=>rowsWithResiduals(gap,read,{...r,fitted:undefined},'heat','linear'),/strata/);
  assert.throws(()=>fitRegression(read,{...specFrom(params),errors:{kind:'profile'}}),/Student/);
});
