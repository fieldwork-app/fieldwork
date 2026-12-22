import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Parser,Store} from 'n3';
import {validateGraph} from '../scripts/validate-ontology.mjs';
import {fitRegression,specFrom,regressionReceipt} from '../build/regression.js';

/** EVERY FAMILY AND EVERY TERM ENTRY THE WIDGET OFFERS, HELD BY THE SHAPES (found 2026-12-20). The RegressionModel shape
 *  listed the families "logistic" and "poisson" and the entries "numeric", "categorical" and "spline", so a linear
 *  model's receipt, and one with a term entered as groups of equal size, did not conform, and no test fitted one. */
const {rows}=JSON.parse(readFileSync('tests/fixtures/interaction-reference.json','utf8'));
const conforms=async params=>{
  const r=fitRegression(rows,specFrom(params));
  const report=await validateGraph(new Store(new Parser().parse(regressionReceipt({id:'m'},r,params,'r1','src',false).facts)));
  assert.equal(report.conforms,true,`${params.family}, ${params.exposure.as}: `+report.results.map(x=>`${x.path?.value} ${x.message}`).join('\n'));
};

test('a linear model\'s receipt conforms to the shapes',()=>conforms({family:'linear',outcome:'bp',exposure:{column:'dose',as:'numeric'},adjust:[],errors:'wald'}));
test('a term entered as groups of equal size conforms to the shapes',()=>conforms({family:'poisson',outcome:'cases',exposure:{column:'temp',as:'quantiles',groups:4},adjust:[],offset:'logpop',errors:'wald'}));
test('logistic, Poisson and negative binomial receipts conform, a spline among the terms',async()=>{
  await conforms({family:'logistic',outcome:'ill',cases:['yes'],controls:['no'],exposure:{column:'sex',as:'categorical'},adjust:[{column:'age',as:'categorical'}],errors:'wald'});
  await conforms({family:'poisson',outcome:'cases',exposure:{column:'temp',as:'spline',df:3},adjust:[],offset:'logpop',errors:'wald'});
  await conforms({family:'negbin',outcome:'cases',exposure:{column:'temp',as:'numeric'},adjust:[{column:'zone',as:'categorical'}],offset:'logpop',errors:'wald'});
});
