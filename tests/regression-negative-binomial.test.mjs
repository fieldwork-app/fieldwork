import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Parser,Store} from 'n3';
import {validateGraph} from '../scripts/validate-ontology.mjs';
import {fitRegression,specFrom,regressionSentence,regressionReceipt,regressionTable,regressionsTable,regressionsSentence,fitEachExposure} from '../build/regression.js';

/** NEGATIVE BINOMIAL REGRESSION (NB2) through the widget (the practitioner, 2026-12-19: "Let's do that for negative
 *  binomial - Hagelloch and Brazil as examples"). The kernel's own tests hold the fit to statsmodels 0.15.0 on synthetic
 *  rows (kernel/src/negbin.rs); these hold the widget to it on the interaction fixture's counts, and on Hagelloch's
 *  secondary cases, measured with statsmodels 0.15.0 on 2026-12-19: alpha 3.926 (95% 2.421 to 5.430), k 0.255. */
const {rows}=JSON.parse(readFileSync('tests/fixtures/interaction-reference.json','utf8'));
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);

const cases=JSON.parse(readFileSync('examples/hagelloch-1861/cases.json','utf8')).features.map(f=>f.properties);
const infected=new Map();for(const c of cases)if(c.infector!==null&&c.infector!==undefined)infected.set(c.infector,(infected.get(c.infector)??0)+1);
const children=cases.map(c=>({secondary:infected.get(c.case_ID)??0,gender:c.gender??'',age:c.age,age_again:c.age}));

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

/** THE OUTCOME ALONE (2026-12-20; the practitioner, 2026-12-19, of Hagelloch: no exposure, k of the offspring
 *  distribution). statsmodels 0.15.0, sm.NegativeBinomial(secondary, ones), Newton to 1e-14, on all 188 children. */
const OFFSPRING={intercept:-0.02150620522096358,seIntercept:0.16222022559280647,alpha:3.925556368744851,seAlpha:0.767703422897,llf:-235.61901428769423};

test('Hagelloch with no exposure: the mean secondary cases per child, alpha and k, as statsmodels gives them (seen failing)',async()=>{
  const params={family:'negbin',outcome:'secondary',exposure:{column:'',as:'numeric'},adjust:[],errors:'wald',noExposure:true};
  const r=fitRegression(children,specFrom(params));
  assert.equal(r.rows.used,188);
  assert.equal(r.measure,'mean count');
  const e=r.estimates[0];
  close(e.coefficient,OFFSPRING.intercept,1e-7,'log mean');close(e.se,OFFSPRING.seIntercept,1e-6,'its standard error');
  close(r.alpha.value,OFFSPRING.alpha,1e-7,'alpha');close(r.alpha.se,OFFSPRING.seAlpha,1e-6,'alpha\'s standard error');
  close(r.loglik,OFFSPRING.llf,1e-10,'log-likelihood');
  const s=regressionSentence(r,params);
  assert.match(s,/^Negative binomial regression of secondary, with no exposure: mean count 0\.979 \(95% [\d.]+ to [\d.]+\) per row/);
  assert.match(s,/so k = 1 \/ alpha = 0\.255/);
  const receipt=regressionReceipt({id:'nb'},r,params,'r1','src',false);
  assert.match(receipt.facts,/fw:interceptOnly true/);
  assert.doesNotMatch(receipt.facts,/fw:exposureAttribute/);
  const report=await validateGraph(new Store(new Parser().parse(receipt.facts)));
  assert.equal(report.conforms,true,report.results.map(x=>`${x.path?.value} ${x.message}`).join('\n'));
});

test('no exposure is for a count, alone: logistic, an adjustment or strata are refused with the reason',()=>{
  const base={outcome:'secondary',exposure:{column:'',as:'numeric'},adjust:[],errors:'wald',noExposure:true};
  assert.throws(()=>fitRegression(children,specFrom({...base,family:'linear'})),/choose Poisson or negative binomial/);
  assert.throws(()=>fitRegression(children,specFrom({...base,family:'negbin',adjust:[{column:'gender',as:'categorical'}]})),/nothing to adjust/);
  assert.throws(()=>specFrom({...base,family:'negbin',exposureColumns:['a','b']}),/one model/);
  const poisson=fitRegression(children,specFrom({...base,family:'poisson'}));
  close(poisson.estimates[0].ratio,184/188,1e-9,'Poisson\'s mean is the mean');
});

/** ALPHA AND k IN THE TABLE, NOT ONLY IN THE SENTENCE (seen failing, 2026-12-20): Hagelloch's tab "Mean secondary cases
 *  and their spread" showed the mean alone, and Brazil's models fitted once per shift stated no alpha anywhere. Each
 *  model's alpha, its Wald interval and k are rows of their own, named apart from the estimate's interval. */
test('negative binomial\'s alpha and k are rows of the table, one model or one per exposure, and each model says its alpha (seen failing)',()=>{
  const params={family:'negbin',outcome:'secondary',exposure:{column:'',as:'numeric'},adjust:[],errors:'wald',noExposure:true};
  const r=fitRegression(children,specFrom(params));
  const t=regressionTable(r);
  const at=(term,statistic)=>t.rows.find(x=>x.key.term===term&&x.key.statistic===statistic)?.value;
  close(at('alpha','alpha'),OFFSPRING.alpha,1e-7,'alpha in the table');
  close(at('alpha','alpha lower 95%'),r.alpha.lower,1e-12,'its lower limit');
  close(at('alpha','alpha upper 95%'),r.alpha.upper,1e-12,'its upper limit');
  close(at('k','k'),1/OFFSPRING.alpha,1e-7,'k in the table');
  // The estimate's interval is still the estimate's: alpha's limits are not read as the mean's.
  assert.equal(t.interval.lower,'lower 95%');
  assert.equal(t.rows.filter(x=>x.key.statistic==='lower 95%').length,1);
  const each={family:'negbin',outcome:'secondary',exposure:{column:'age',as:'numeric'},exposureColumns:['age','age_again'],adjust:[],errors:'wald'};
  const models=fitEachExposure(children,each);
  const alone=fitRegression(children,specFrom({...each,exposureColumns:undefined}));
  const many=regressionsTable(models);
  for(const column of ['age','age_again']){
    const row=many.rows.find(x=>x.key.exposure===column&&x.key.term==='alpha'&&x.key.statistic==='alpha');
    assert.ok(row,`${column}: no alpha row`);close(row.value,alone.alpha.value,1e-9,`${column}'s alpha`);
    assert.equal(row.key.role,'dispersion');
  }
  assert.match(regressionsSentence(models,each),new RegExp(`age: [^,]*, 188 rows, alpha ${alone.alpha.value.toFixed(3)}, k ${(1/alone.alpha.value).toFixed(3)}`));
});
