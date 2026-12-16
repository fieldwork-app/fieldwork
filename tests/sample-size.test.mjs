import test from 'node:test';
import assert from 'node:assert/strict';
import {normalQuantile,surveySampleSize,twoGroupSampleSize,sampleSizeSentence,SAMPLE_SIZES_FOR} from '../build/sample-size.js';

// A SAMPLE SIZE CALCULATOR IN STUDY DESIGN (the practitioner, 2026-12-15). The worked cases are those of the program
// these formulas were taken from; R's own values are the lab's check, not this file's.

test('the normal quantile is R’s: qnorm(0.975), qnorm(0.8), qnorm(1e-10)', () => {
  assert.ok(Math.abs(normalQuantile(0.975)-1.959963984540054)<1e-14);
  assert.ok(Math.abs(normalQuantile(0.8)-0.8416212335729143)<1e-14);
  assert.ok(Math.abs(normalQuantile(1e-10)-(-6.361340902404056))<1e-12);
  assert.equal(normalQuantile(0.5),0);
});

test('a survey’s proportion: 50% within 5 points, at seven confidence levels', () => {
  const at=c=>surveySampleSize({population:999999,expectedPercent:50,marginPercent:5,designEffect:1,clusters:1,confidencePercent:c}).total;
  // ROUNDED UP, NEVER TO THE NEAREST (found 2026-12-15, lab check 71): the program these formulas came from rounds to the
  // nearest, so 164.21 at 80% became 164, one fewer than the margin needs; epiR and the textbooks round up. At 99.99%
  // R's qnorm(0.99995) gives 1,513.67 before correction and 1,511.38 after, so 1,512.
  assert.deepEqual([80,90,95,97,99,99.9,99.99].map(at),[165,271,384,471,664,1082,1512]);
});

test('a survey in ten clusters with a design effect of 2: 74 in each, 740 in all', () => {
  const r=surveySampleSize({population:10000,expectedPercent:50,marginPercent:5,designEffect:2,clusters:10,confidencePercent:95});
  assert.equal(r.perCluster,74);assert.equal(r.total,740);
});

test('two groups: 5% among the unexposed, an odds ratio of 24, 80% power', () => {
  const r=twoGroupSampleSize('two-groups',{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:5,effect:{kind:'odds ratio',value:24}});
  assert.ok(Math.abs(r.p1-0.558139534883721)<1e-12);
  assert.ok(Math.abs(r.riskRatio-11.1627906976744)<1e-10);
  assert.deepEqual(r.methods.map(m=>[m.method,m.first,m.second,m.total]),
    [['Kelsey',13,13,26],['Fleiss',12,12,24],['Fleiss with continuity correction',16,16,32]]);
});

test('two groups, two unexposed for each exposed: 10% and an odds ratio of 2', () => {
  const r=twoGroupSampleSize('two-groups',{confidencePercent:95,powerPercent:80,ratio:2,baselinePercent:10,effect:{kind:'odds ratio',value:2}});
  assert.deepEqual(r.methods.map(m=>[m.first,m.second,m.total]),[[196,391,587],[205,410,615],[223,446,669]]);
});

test('cases and controls: 40% of controls exposed, an odds ratio of 10; and two controls a case, 20% and 3', () => {
  const one=twoGroupSampleSize('case-control',{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:40,effect:{kind:'odds ratio',value:10}});
  assert.deepEqual(one.methods.map(m=>[m.first,m.second,m.total]),[[17,17,34],[16,16,32],[20,20,40]]);
  const two=twoGroupSampleSize('case-control',{confidencePercent:95,powerPercent:80,ratio:2,baselinePercent:20,effect:{kind:'odds ratio',value:3}});
  assert.deepEqual(two.methods.map(m=>[m.first,m.second,m.total]),[[46,91,137],[47,93,140],[53,106,159]]);
});

test('a risk ratio or a percentage states the same effect', () => {
  const or=twoGroupSampleSize('two-groups',{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:10,effect:{kind:'odds ratio',value:2}});
  const pc=twoGroupSampleSize('two-groups',{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:10,effect:{kind:'percent',value:or.p1*100}});
  const rr=twoGroupSampleSize('two-groups',{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:10,effect:{kind:'risk ratio',value:or.riskRatio}});
  assert.deepEqual(pc.methods,or.methods);assert.deepEqual(rr.methods,or.methods);
});

test('what cannot be computed says why', () => {
  const base={confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:10};
  assert.throws(()=>twoGroupSampleSize('two-groups',{...base,effect:{kind:'odds ratio',value:1}}),/same/);
  assert.throws(()=>twoGroupSampleSize('two-groups',{...base,effect:{kind:'risk ratio',value:12}}),/not a proportion/);
  assert.throws(()=>twoGroupSampleSize('two-groups',{...base,powerPercent:100,effect:{kind:'odds ratio',value:2}}),/power/);
  assert.throws(()=>surveySampleSize({population:0,expectedPercent:50,marginPercent:5,designEffect:1,clusters:1,confidencePercent:95}),/population/);
});

test('the sentence carries every assumption beside the number', () => {
  const params={kind:'case-control',inputs:{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:40,effect:{kind:'odds ratio',value:10}}};
  const s=sampleSizeSentence(params,twoGroupSampleSize('case-control',params.inputs));
  for(const said of ['an odds ratio of 10','40% of controls exposed','80% power','95% confidence','1 control for each case','17 cases and 17 controls by Kelsey et al.','20 cases and 20 controls by Fleiss with a continuity correction'])
    assert.ok(s.includes(said),`${said} in: ${s}`);
  assert.deepEqual(SAMPLE_SIZES_FOR['cross-sectional'],['survey','two-groups']);
});

/** THREE BOUNDARIES AND ONE DESIGN THAT ARE NOT ANSWERS (PR #60 review, 2026-12-16). */
test('a power at or under half the alpha is refused, not answered with nobody',()=>{
  // za + zb is 0 at confidence 80, power 10, so Kelsey divided by nothing and gave 0 subjects.
  assert.throws(()=>twoGroupSampleSize('two-groups',{confidencePercent:80,powerPercent:10,ratio:1,
    baselinePercent:40,effect:{kind:'risk ratio',value:2}}),/power/i);
  // Below it, (za + zb)² squares a negative and the sizes come out inverted.
  assert.throws(()=>twoGroupSampleSize('two-groups',{confidencePercent:95,powerPercent:1,ratio:1,
    baselinePercent:40,effect:{kind:'risk ratio',value:2}}),/power/i);
});

test('a case-control study is not asked for a risk ratio',()=>{
  assert.throws(()=>twoGroupSampleSize('case-control',{confidencePercent:95,powerPercent:80,ratio:1,
    baselinePercent:40,effect:{kind:'risk ratio',value:2}}),/case-control|odds ratio/i);
  // The odds ratio it is asked for instead still works.
  const r=twoGroupSampleSize('case-control',{confidencePercent:95,powerPercent:80,ratio:1,
    baselinePercent:40,effect:{kind:'odds ratio',value:2}});
  assert.ok(r.methods.every(x=>x.total>0));
});

test('a survey asking for more than its population says so',()=>{
  const r=surveySampleSize({population:300,expectedPercent:50,marginPercent:5,designEffect:2,clusters:1,confidencePercent:95});
  assert.ok(r.total>300,'the design effect asks for more than the population holds');
  assert.equal(r.beyondPopulation,true,'and the result says so rather than reading as a sample of 337 from 300');
});
