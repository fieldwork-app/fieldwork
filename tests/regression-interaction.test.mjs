import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Parser,Store} from 'n3';
import {validateGraph} from '../scripts/validate-ontology.mjs';
import {fitRegression,specFrom,regressionSentence,regressionTable,regressionReceipt,fitEachExposure} from '../build/regression.js';

/** ONE DECLARED INTERACTION (audit finding ds-7; the practitioner, 2026-12-19, yes). Synthetic rows and statsmodels
 *  0.15.0's fits of `x * m` (tests/fixtures/interaction-reference.py): each coefficient, standard error and p of the
 *  main effects and the interaction, and the exposure within each level of a categorical modifier from the covariance. */
const {rows,reference}=JSON.parse(readFileSync('tests/fixtures/interaction-reference.json','utf8'));
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);
const byTerm=(r,term)=>{const e=r.estimates.find(x=>x.term===term);assert.ok(e,`no estimate ${term}: ${r.estimates.map(x=>x.term)}`);return e;};

const poisson={family:'poisson',outcome:'cases',exposure:{column:'temp',as:'numeric'},adjust:[{column:'zone',as:'categorical'}],
  offset:'logpop',errors:'wald',interaction:{modifier:'zone'}};
test('numeric exposure by categorical modifier, Poisson with an offset: R\'s columns and statsmodels\' estimates',()=>{
  const r=fitRegression(rows,specFrom(poisson)),ref=reference.poisson;
  assert.deepEqual(r.columns,['(Intercept)','temp','zonehills','zoneplain','temp:zonehills','temp:zoneplain']);
  for(const [ours,theirs] of [['temp','temp'],['zonehills','zone[T.hills]'],['temp:zonehills','temp:zone[T.hills]'],['temp:zoneplain','temp:zone[T.plain]']]){
    const e=byTerm(r,ours);
    close(e.coefficient,ref.params[theirs],1e-8,`${ours} coefficient`);close(e.se,ref.bse[theirs],1e-7,`${ours} se`);
    close(e.p,ref.pvalues[theirs],1e-6,`${ours} p`);
  }
  for(const level of ['coast','hills','plain']){
    const e=r.estimates.find(x=>x.within?.modifierLevel===level);
    close(Math.log(e.ratio),ref.within[level].coef,1e-8,`within ${level}`);close(e.se,ref.within[level].se,1e-7,`within ${level} se`);
    assert.equal(e.shown,`temp, where zone is ${level}`);
  }
  assert.equal(byTerm(r,'temp:zonehills').shown,'temp × zone: hills');
});

test('categorical by categorical, logistic: the exposure\'s levels within each modifier level, R\'s x:m order',()=>{
  const params={family:'logistic',outcome:'ill',cases:['yes'],controls:['no'],exposure:{column:'sex',as:'categorical'},
    adjust:[{column:'age',as:'categorical'}],errors:'wald',interaction:{modifier:'age'}};
  const r=fitRegression(rows,specFrom(params)),ref=reference.logistic;
  assert.deepEqual(r.columns.slice(-2),['sexM:age60+','sexM:age<40']);
  for(const [ours,theirs] of [['sexM','sex[T.M]'],['sexM:age60+','sex[T.M]:age[T.60+]'],['sexM:age<40','sex[T.M]:age[T.<40]']]){
    const e=byTerm(r,ours);close(e.coefficient,ref.params[theirs],1e-7,ours);close(e.se,ref.bse[theirs],1e-6,`${ours} se`);
  }
  for(const level of ['40-59','<40','60+']){
    const e=r.estimates.find(x=>x.within?.modifierLevel===level);
    close(Math.log(e.ratio),ref.within[level].coef,1e-7,`within ${level}`);close(e.se,ref.within[level].se,1e-6,`within ${level} se`);
  }
});

test('numeric by numeric, linear: the product column and statsmodels\' OLS, with no within-level estimates',()=>{
  const params={family:'linear',outcome:'bp',exposure:{column:'dose',as:'numeric'},adjust:[{column:'weight',as:'numeric'}],
    errors:'wald',interaction:{modifier:'weight'}};
  const r=fitRegression(rows,specFrom(params)),ref=reference.linear;
  assert.deepEqual(r.columns,['(Intercept)','dose','weight','dose:weight']);
  for(const term of ['dose','weight','dose:weight']){const e=byTerm(r,term);
    close(e.coefficient,ref.params[term],1e-8,term);close(e.se,ref.bse[term],1e-7,`${term} se`);
    close(e.lower,ref.lower[term],1e-7,`${term} lower`);close(e.upper,ref.upper[term],1e-7,`${term} upper`);}
  assert.equal(r.estimates.filter(e=>e.within).length,0);
});

test('the sentence says the exposure\'s estimate is at the modifier\'s reference, and gives each level\'s',()=>{
  const r=fitRegression(rows,specFrom(poisson)),s=regressionSentence(r,poisson);
  assert.match(s,/for temp, where zone is coast, its reference/);
  assert.match(s,/The effect of temp is allowed to differ by zone \(an interaction\)/);
  assert.match(s,/where zone is hills, [\d.]+ \(95% [\d.]+ to [\d.]+\)/);
  const lin={family:'linear',outcome:'bp',exposure:{column:'dose',as:'numeric'},adjust:[{column:'weight',as:'numeric'}],errors:'wald',interaction:{modifier:'weight'}};
  assert.match(regressionSentence(fitRegression(rows,specFrom(lin)),lin),/for dose, where weight is 0/);
  const table=regressionTable(r);
  assert.ok(table.rows.some(x=>x.key.term==='temp × zone: hills'));
  assert.ok(table.rows.some(x=>x.key.term==='temp, where zone is plain'));
});

test('the receipt names the modifier and each estimate\'s role, and conforms to the shapes',async()=>{
  const r=fitRegression(rows,specFrom(poisson));
  const receipt=regressionReceipt({id:'m'},r,poisson,'r1','src',false);
  assert.match(receipt.facts,/fw:interactionModifier "zone"/);
  assert.match(receipt.facts,/fw:withinModifierLevel "hills"/);
  const report=await validateGraph(new Store(new Parser().parse(receipt.facts)));
  assert.equal(report.conforms,true,report.results.map(x=>`${x.path?.value} ${x.message}`).join('\n'));
});

test('a modifier the model is not adjusted for, a spline, or a combination no row has is refused with the reason',()=>{
  assert.throws(()=>fitRegression(rows,specFrom({...poisson,interaction:{modifier:'sex'}})),/must also be a variable the model is adjusted for/);
  assert.throws(()=>fitRegression(rows,specFrom({...poisson,exposure:{column:'temp',as:'spline',df:3}})),/numeric and categorical/);
  const sparse=rows.map(x=>x.zone==='hills'&&x.sex==='M'?{...x,sex:'F'}:x);
  const p={family:'poisson',outcome:'cases',exposure:{column:'sex',as:'categorical'},adjust:[{column:'zone',as:'categorical'}],offset:'logpop',errors:'wald',interaction:{modifier:'zone'}};
  assert.throws(()=>fitRegression(sparse,specFrom(p)),/No row has sex: M together with zone: hills/);
});

test('without an interaction nothing changes, and one model per exposure carries it to each model',()=>{
  const {interaction:_,...plain}=poisson;
  const r=fitRegression(rows,specFrom(plain));
  assert.deepEqual(r.columns,['(Intercept)','temp','zonehills','zoneplain']);
  assert.ok(r.estimates.every(e=>!e.interaction&&!e.within));
  const models=fitEachExposure(rows.map(x=>({...x,temp2:x.temp+1})),{...poisson,exposureColumns:['temp','temp2']});
  for(const m of models)assert.ok(m.result.columns.includes(`${m.column}:zonehills`));
  assert.ok(models.every(m=>m.result.estimates.filter(e=>e.q!==undefined).length===0));
});
