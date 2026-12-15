import test from 'node:test';
import assert from 'node:assert/strict';
import {Store,Parser} from 'n3';
import {DESIGN_LICENCES,STUDY_DESIGNS,boxedMeasures,includedMeasures,notEstimable,readUnderDesign,studyDesignReceipt,
  studyDesignSentence,regressionMeasure,rateRatioMeasure} from '../build/study-design.js';
import {designQuestions} from '../build/study-design-questions.js';
import {computeTwoByTwo,twoByTwoSentence,twoByTwoReceipt,twoByTwoEstimateRows} from '../build/two-by-two.js';
import {twoByTwoEquationNote} from '../build/equations.js';
import {twoByTwoMarkup} from '../build/two-by-two-view.js';
import {validateGraph} from '../scripts/validate-ontology.mjs';

// SENSITIVITY, SPECIFICITY, PPV AND NPV, WHEN APPROPRIATE (the practitioner, 2026-12-15: "when appropriate can we add
// sensitivity and specificity, PPV to 2x2 computation?"; "Agree with study design based approach"): under a declared
// diagnostic accuracy design, the test's result in the rows and the reference standard's in the columns.
const row=(test,truth,value)=>({key:{test,truth},value});
const table={kind:'data-table',keys:['test','truth'],valueField:'n',missingValueCount:0,rowCount:4,
  rows:[row('positive','present',90),row('positive','absent',30),row('negative','present',10),row('negative','absent',870)]};
const request={label:'t',exposureColumn:'test',exposed:'positive',unexposed:'negative',
  outcomeColumn:'truth',caseValue:'present',nonCaseValue:'absent',level:95};
const params=(answers,extra={})=>({label:'d',design:'diagnostic-accuracy',period:'',unitOfAnalysis:'',note:'',answers,...extra});
const consecutive={DA1:{option:'DA1.1'}},chosen={DA1:{option:'DA1.2'}};
const declared=p=>{const included=includedMeasures(p),licence=DESIGN_LICENCES[p.design];
  return {kind:'study-design',design:p.design,period:'',unitOfAnalysis:licence.unitOfAnalysis,licence,sentence:'',
    included,withheld:boxedMeasures(p.design).filter(n=>!included.includes(n)),answers:p.answers};};
const read=(p,level=95)=>readUnderDesign(computeTwoByTwo(table,{...request,level}),declared(p));
const esc=v=>String(v);

test('diagnostic accuracy is a sixth design, and asks how people were enrolled', () => {
  assert.ok(STUDY_DESIGNS.includes('diagnostic-accuracy'));
  assert.deepEqual(DESIGN_LICENCES['diagnostic-accuracy'].estimates,
    ['sensitivity','specificity','positive predictive value','negative predictive value']);
  const da1=designQuestions(params({})).find(q=>q.id==='DA1');
  assert.ok(da1,'the enrolment question is asked');
  assert.deepEqual(da1.options.map(o=>o.id),['DA1.1','DA1.2','DA1.3']);
  assert.equal(designQuestions({design:'cohort',answers:{}}).some(q=>q.id==='DA1'),false);
});

test('enrolled as they came: all four, each a proportion with its interval', () => {
  const r=read(params(consecutive));
  const rows=twoByTwoEstimateRows(r);
  assert.deepEqual(rows.map(e=>e.name),['sensitivity','specificity','positive predictive value','negative predictive value']);
  const expect=[90/100,870/900,90/120,870/880];
  rows.forEach((e,i)=>{assert.ok(Math.abs(e.value-expect[i])<1e-12,e.name);
    assert.ok(e.interval&&e.interval.lower<e.value&&e.value<e.interval.upper,e.name);});
  // Exact below a denominator of 300, the Wilson score from 300: Rate's rule.
  assert.deepEqual(rows.map(e=>e.method),['exact (Clopper-Pearson)','Wilson score','exact (Clopper-Pearson)','Wilson score']);
  // Clopper-Pearson for 90 of 100, as R's binom.test(90,100)$conf.int gives it.
  assert.ok(Math.abs(rows[0].interval.lower-0.8237774)<1e-6&&Math.abs(rows[0].interval.upper-0.9509953)<1e-6,
    `${rows[0].interval.lower} ${rows[0].interval.upper}`);
  assert.deepEqual(r.reading.notEstimable,['risk ratio','odds ratio','risk difference']);
});

test('chosen by the reference result, or not stated: sensitivity and specificity only, and why', () => {
  for(const answers of [chosen,{}]){
    const p=params(answers),r=read(p);
    assert.deepEqual(twoByTwoEstimateRows(r).map(e=>e.name),['sensitivity','specificity']);
    assert.ok(notEstimable(p.design,p.answers).includes('positive predictive value'));
    assert.ok(r.reading.notEstimable.includes('negative predictive value'));
    const note=twoByTwoEquationNote(r,'n').text;
    assert.match(note,/Not reported under this design: .*positive predictive value, negative predictive value/);
  }
});

test('every surface says the measure: the sentence, the note’s formulas, the receipt and the table', () => {
  const r=read(params(consecutive));
  const sentence=twoByTwoSentence(r);
  assert.match(sentence,/^positive against negative: a sensitivity of 0\.90 \(95% interval 0\.82 to 0\.95, exact \(Clopper-Pearson\)\)/);
  assert.doesNotMatch(sentence,/present against/);
  const note=twoByTwoEquationNote(r,'n').text;
  for(const f of ['\\mathrm{Se} = \\frac{a}{a+c}','\\mathrm{Sp} = \\frac{d}{b+d}','\\mathrm{PPV} = \\frac{a}{a+b}','\\mathrm{NPV} = \\frac{d}{c+d}'])
    assert.ok(note.includes(f),f);
  assert.doesNotMatch(note,/\\mathrm\{(RR|OR|RD)\}/);
  const facts=twoByTwoReceipt({id:'n'},r,'run','src').facts;
  assert.match(facts,/fw:estimateName "sensitivity"/);
  assert.match(facts,/fw:estimateName "negative predictive value"/);
  const markup=twoByTwoMarkup(r,esc);
  assert.match(markup,/sensitivity/);assert.match(markup,/positive predictive value/);
  const estimates=markup.match(/<table class="two-by-two-estimates">.*?<\/table>/)[0];
  assert.doesNotMatch(estimates,/odds ratio|risk ratio/);
  assert.match(markup,/Not reported: risk ratio, odds ratio, risk difference\./);
});

test('at 90% each value stands and its interval says it is computed at 95% only', () => {
  const rows=twoByTwoEstimateRows(read(params(consecutive),90));
  for(const e of rows){assert.ok(e.value>0);assert.equal(e.interval,null);assert.match(e.unavailable,/95% only/);}
});

test('a regression and a rate ratio stop under it, saying what it estimates', () => {
  const d=declared(params(consecutive));
  assert.throws(()=>regressionMeasure(d,'logistic'),/sensitivity and specificity/);
  assert.throws(()=>regressionMeasure(d,'poisson'),/sensitivity and specificity/);
  assert.throws(()=>rateRatioMeasure(d),/sensitivity and specificity/);
});

test('the declaration’s sentence and receipt name it, its enrolment among the answers', async () => {
  const node={id:'d',type:'study_design',x:0,y:0,params:params(consecutive)};
  assert.match(studyDesignSentence(node),/^Declared as a diagnostic accuracy study\. /);
  const receipt=studyDesignReceipt(node,'run');
  assert.match(receipt.facts,/fw:studyDesignKind "diagnostic-accuracy"/);
  assert.match(receipt.facts,/fw:refinementAnswer "DA1\.1"/);
  const report=await validateGraph(new Store(new Parser().parse(receipt.facts)));
  assert.equal(report.conforms,true,report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
});
