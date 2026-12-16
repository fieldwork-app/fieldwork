import test from 'node:test';
import assert from 'node:assert/strict';
import {designQuestions,samplingOf} from '../build/study-design-questions.js';
import {underSampling,surveySampleSize} from '../build/sample-size.js';
import {plannedSample} from '../build/study-design.js';

// HOW THE SAMPLE WAS DRAWN, named and carried into How many to study (the practitioner, 2026-12-15: "Do we also need to
// add sampling design?"; "Yes"). One question, X4, asked of a cross-sectional study and of any study whose data came
// from a survey; X6 follows a stratified, cluster or multistage sample; the calculator reads the answer.
const ids=params=>designQuestions(params).map(q=>q.id);
const answers=(src,x4)=>({...(src?{SRC:{option:src}}:{}),...(x4?{X4:{option:x4}}:{})});

test('the sampling question names each way a sample is drawn', () => {
  const q=designQuestions({design:'cross-sectional',answers:{}}).find(q=>q.id==='X4');
  assert.deepEqual(q.options.map(o=>o.label),['Simple random','Systematic: every kth from a list','Stratified','Cluster',
    'Multistage: clusters, then people within them','Convenience','Not sure / not stated']);
});

test('a survey as the source asks how its sample was drawn, whatever the design', () => {
  assert.ok(ids({design:'cross-sectional',answers:{}}).includes('X4'));
  assert.ok(!ids({design:'cohort',answers:answers('SRC.3')}).includes('X4'));
  assert.ok(ids({design:'cohort',answers:answers('SRC.2')}).includes('X4'));
  assert.ok(ids({design:'case-control',answers:answers('SRC.2')}).includes('X4'));
});

test('whether the analysis accounts for the design is asked of a stratified, cluster or multistage sample only', () => {
  for(const [x4,asked] of [['X4.1',false],['X4.2',false],['X4.3',true],['X4.4',true],['X4.5',true],['X4.6',false],['X4.7',false]])
    assert.equal(ids({design:'cross-sectional',answers:answers(null,x4)}).includes('X6'),asked,x4);
  const six=ids({design:'cross-sectional',answers:answers(null,'X4.4')});
  assert.equal(six.indexOf('X6'),six.indexOf('X4')+1);
});

test('the answer is read as simple, stratified, clustered or convenience, and an unknown answer as nothing', () => {
  assert.deepEqual(['X4.1','X4.2','X4.3','X4.4','X4.5','X4.6','X4.7',''].map(o=>samplingOf(o?{X4:{option:o}}:{})),
    ['simple','simple','stratified','clustered','clustered','convenience',undefined,undefined]);
});

const SURVEY={kind:'survey',inputs:{population:10000,expectedPercent:50,marginPercent:5,designEffect:2,clusters:10,confidencePercent:95}};

test('a simple random or systematic sample has no design effect and no clusters, whatever was typed', () => {
  const s=underSampling(SURVEY,'simple');
  assert.equal(s.inputs.designEffect,1);assert.equal(s.inputs.clusters,1);
  assert.equal(surveySampleSize(s.inputs).total,370);
  assert.equal(SURVEY.inputs.designEffect,2,'the typed inputs are kept, for a change of answer');
});

test('a stratified sample keeps its design effect and has no clusters; a clustered one keeps both', () => {
  const st=underSampling(SURVEY,'stratified');
  assert.equal(st.inputs.designEffect,2);assert.equal(st.inputs.clusters,1);
  assert.deepEqual(underSampling(SURVEY,'clustered').inputs,SURVEY.inputs);
  assert.deepEqual(underSampling(SURVEY,'convenience').inputs,SURVEY.inputs);
  assert.deepEqual(underSampling(SURVEY,undefined).inputs,SURVEY.inputs);
});

test('the receipt records the sizes under the sampling answered, and says which', () => {
  const planned=plannedSample({design:'cross-sectional',sampleSize:SURVEY,answers:answers(null,'X4.1')});
  assert.match(planned.facts,/fw:sampleSizeSampling "simple"/);
  assert.match(planned.facts,/fw:inputName "designEffect"; fw:inputValue "1"/);
  assert.match(planned.sentence,/^A sample of 370 was planned/);
  const clustered=plannedSample({design:'cross-sectional',sampleSize:SURVEY,answers:answers(null,'X4.4')});
  assert.match(clustered.sentence,/740/);
  assert.doesNotMatch(plannedSample({design:'cross-sectional',sampleSize:SURVEY,answers:{}}).facts,/sampleSizeSampling/);
});
