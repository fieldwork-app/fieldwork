import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Parser,Store} from 'n3';
import {validateGraph} from '../scripts/validate-ontology.mjs';
import {fitRegression,specFrom,regressionSentence,regressionReceipt} from '../build/regression.js';

/** NEGATIVE BINOMIAL REGRESSION (NB2) through the widget (the practitioner, 2026-12-19: "Let's do that for negative
 *  binomial - Hagelloch and Brazil as examples"). The kernel's own tests hold the fit to statsmodels 0.15.0 on synthetic
 *  rows (kernel/src/negbin.rs); these hold the widget to it on the interaction fixture's counts, and on Hagelloch's
 *  secondary cases, measured with statsmodels 0.15.0 on 2026-12-19: alpha 3.926 (95% 2.421 to 5.430), k 0.255. */
const {rows}=JSON.parse(readFileSync('tests/fixtures/interaction-reference.json','utf8'));
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);

const cases=JSON.parse(readFileSync('examples/hagelloch-1861/cases.json','utf8')).features.map(f=>f.properties);
const infected=new Map();for(const c of cases)if(c.infector!==null&&c.infector!==undefined)infected.set(c.infector,(infected.get(c.infector)??0)+1);
const children=cases.map(c=>({secondary:infected.get(c.case_ID)??0,gender:c.gender??''}));

/** statsmodels 0.15.0, smf.negativebinomial('secondary ~ gender'), Newton to 1e-14, on the 177 children with a gender. */
const HAGELLOCH={intercept:-0.06213178110700589,male:0.10380447750757363,alpha:3.8646723906102767,
  seIntercept:0.2436859265113043,seMale:0.33271676916357545,seAlpha:0.775909882958843,llf:-223.93833737606985};

test('Hagelloch: secondary cases per child by gender agree with statsmodels\' negative binomial, alpha and its error too',()=>{
  const params={family:'negbin',outcome:'secondary',exposure:{column:'gender',as:'categorical'},adjust:[],errors:'wald'};
  const r=fitRegression(children,specFrom(params));
  assert.equal(r.rows.used,177);
  assert.equal(r.rows.leftOut,11);
  const e=r.estimates[0];
  close(e.coefficient,HAGELLOCH.male,1e-7,'gender m');close(e.se,HAGELLOCH.seMale,1e-6,'its standard error');
  close(r.alpha.value,HAGELLOCH.alpha,1e-7,'alpha');close(r.alpha.se,HAGELLOCH.seAlpha,1e-6,'alpha\'s standard error');
  close(r.loglik,HAGELLOCH.llf,1e-10,'log-likelihood');
  assert.match(regressionSentence(r,params),/so k = 1 \/ alpha = 0\.259/);
});

test('a count fitted as negative binomial: rate ratio, alpha and k said, Wald on alpha, and the receipt conforms',async()=>{
  const params={family:'negbin',outcome:'cases',exposure:{column:'temp',as:'numeric'},adjust:[{column:'zone',as:'categorical'}],
    offset:'logpop',errors:'wald'};
  const r=fitRegression(rows,specFrom(params));
  assert.equal(r.measure,'rate ratio');
  assert.ok(r.alpha&&r.alpha.value>0,'alpha fitted');
  close(r.alpha.upper-r.alpha.value,r.alpha.value-r.alpha.lower,1e-12,'Wald on alpha\'s own scale');
  const s=regressionSentence(r,params);
  assert.match(s,/^Negative binomial regression of cases on temp/);
  assert.match(s,/Alpha [\d.]+ \(95% -?[\d.]+ to [\d.]+\): the variance is the mean plus [\d.]+ times its square, so k = 1 \/ alpha = [\d.]+/);
  assert.doesNotMatch(s,/Pearson dispersion/);
  const receipt=regressionReceipt({id:'nb'},r,params,'r1','src',false);
  assert.match(receipt.facts,/fw:modelFamily "negbin"/);
  assert.match(receipt.facts,/fw:negativeBinomialAlpha "/);
  const report=await validateGraph(new Store(new Parser().parse(receipt.facts)));
  assert.equal(report.conforms,true,report.results.map(x=>`${x.path?.value} ${x.message}`).join('\n'));
});

test('scaled and HAC intervals are refused for negative binomial, with the reason',()=>{
  for(const errors of ['overdispersed','hac'])
    assert.throws(()=>fitRegression(rows,specFrom({family:'negbin',outcome:'cases',exposure:{column:'temp',as:'numeric'},adjust:[],errors})),/allows for the extra spread itself/);
});

test('counts that vary less than Poisson allows: alpha 0, the Poisson estimates, and the sentence says so (seen failing)',()=>{
  const flat=Array.from({length:40},(_,i)=>({y:[5,6,5,7,6][i%5]+Math.floor(i/20),x:Math.floor(i/20)}));
  const nb=fitRegression(flat,specFrom({family:'negbin',outcome:'y',exposure:{column:'x',as:'numeric'},adjust:[],errors:'wald'}));
  const po=fitRegression(flat,specFrom({family:'poisson',outcome:'y',exposure:{column:'x',as:'numeric'},adjust:[],errors:'wald'}));
  assert.equal(nb.alpha.value,0);
  close(nb.estimates[0].ratio,po.estimates[0].ratio,1e-12,'the Poisson rate ratio');
  assert.match(regressionSentence(nb,{family:'negbin',outcome:'y',exposure:{column:'x',as:'numeric'},adjust:[],errors:'wald'}),/Alpha is 0: the counts vary no more than a Poisson model allows/);
});
