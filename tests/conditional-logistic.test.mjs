import test from 'node:test';
import assert from 'node:assert/strict';
import {fitRegression,specFrom,regressionSentence} from '../build/regression.js';

/** CONDITIONAL LOGISTIC REGRESSION (item 28, 0.237; the practitioner, 2026-12-24: "Build matched, word C2.2"). A
 *  logistic model with its matched sets named as strata is fitted on the conditional likelihood within each set. The
 *  41 sets are 1:1, 1:2 and 1:3, with a numeric `age` beside the exposure; the reference is statsmodels'
 *  ConditionalLogit on the same rows, fitted by Newton's method to a score of 1e-15 (coefficients, standard errors,
 *  log-likelihood). Its default optimiser stops at a score of 2.4e-4, 4e-5 short on the coefficient. */
const SHAPES=[[1,0,1,6],[1,1,0,2],[1,1,1,3],[1,0,0,4],[2,0,1,5],[2,1,0,3],[2,2,1,2],[2,1,1,4],[3,0,1,4],[3,2,0,3],[3,1,0,2],[3,0,0,3]];
function rows(){
  const out=[];let set=0,k=0;
  for(const [m,x,e,count] of SHAPES)for(let i=0;i<count;i++){set++;
    out.push({set:`s${set}`,ill:'case',e:e?'yes':'no',age:(k++*7)%11});
    for(let j=0;j<m;j++)out.push({set:`s${set}`,ill:'control',e:j<x?'yes':'no',age:(k++*7)%11});}
  return out;
}
const near=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<=tol*Math.max(1,Math.abs(y)),`${x} against ${y}`);
const params={family:'logistic',outcome:'ill',cases:['case'],controls:['control'],exposure:{column:'e',as:'categorical',reference:'no'},
  strata:'set',errors:'wald',level:95};

test('a logistic model with matched sets as strata is conditional logistic regression, as statsmodels fits it',()=>{
  const r=fitRegression(rows(),specFrom(params));
  const e=r.estimates.find(x=>x.column==='e');
  near(e.coefficient,1.0193834969316948);near(e.se,0.40467067232218995);near(r.loglik,-39.05385610495207);
  assert.equal(r.columns.includes('(Intercept)'),false,'a conditional model has no intercept');
  assert.deepEqual(r.strata,{used:41,dropped:0,multiCase:0});
  const adjusted=fitRegression(rows(),specFrom({...params,adjust:[{column:'age',as:'numeric'}]}));
  near(adjusted.estimates.find(x=>x.column==='e').coefficient,1.019129023006806);
  near(adjusted.estimates.find(x=>x.column==='e').se,0.4048208776564534);
  near(adjusted.estimates.find(x=>x.column==='age').coefficient,-0.005063420130355587);
  near(adjusted.estimates.find(x=>x.column==='age').se,0.055376400176331476);
  near(adjusted.loglik,-39.04967527163802);
  assert.match(regressionSentence(r,params),/Conditional logistic regression/);
});

test('a set with two cases is left out and said; a set with no control says nothing and is dropped',()=>{
  const extra=[...rows(),{set:'two',ill:'case',e:'yes',age:3},{set:'two',ill:'case',e:'no',age:4},{set:'two',ill:'control',e:'no',age:5},
    {set:'alone',ill:'case',e:'yes',age:6}];
  const r=fitRegression(extra,specFrom(params));
  near(r.estimates.find(x=>x.column==='e').coefficient,1.0193834969316948);
  assert.deepEqual(r.strata,{used:41,dropped:1,multiCase:1});
  assert.match(regressionSentence(r,params),/1 set with more than one case left out/);
});

/** ITS PROFILE INTERVAL, where the exposure is the model's only column: holding it left a stratified fit with no column,
 *  which the kernel refused, and both limits fell on the estimate. The reference is where statsmodels' conditional
 *  log-likelihood falls by chi-square(1) at 95% over 2, found by scipy's brentq. */
test('the profile interval of a conditional model with one column, as statsmodels\' likelihood gives it',()=>{
  const r=fitRegression(rows(),specFrom({...params,errors:'profile'}));
  const e=r.estimates.find(x=>x.column==='e');
  near(e.lower,1.2784986462169519,1e-8);near(e.upper,6.35873337358449,1e-8);
});

test('conditional logistic regression refuses errors it does not compute, and an offset',()=>{
  assert.throws(()=>fitRegression(rows(),specFrom({...params,errors:'hac',hacLag:1})),/conditional logistic/i);
  assert.throws(()=>fitRegression(rows(),specFrom({...params,errors:'overdispersed'})),/conditional logistic/i);
});
