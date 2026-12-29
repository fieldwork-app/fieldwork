/** `TABLES`: risk, risk ratio, odds ratio and risk difference, on Snow's people.
 *
 *  The expected values are computed in the test from the cell counts rather than pasted as
 *  literals where a formula would do, EXCEPT the four cells and the two headline ratios, which are
 *  stated as numbers so that a change to the arithmetic cannot quietly agree with itself. Check 28
 *  is where these are compared against an independent implementation; this file only asserts that
 *  the application computes what this project says it computes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {computeTwoByTwo,SMALL_CELL} from '../build/two-by-two.js';

// The three-stratum table the relate-and-group chain derives. 16 of 32 sub-districts were supplied
// by BOTH companies, which is Snow's own confounding: that stratum is not an exposure group and
// the 2x2 leaves it out by name.
const CONTINGENCY=[
  ['Southwark and Vauxhall Company only','died',844],
  ['Southwark and Vauxhall Company only','survived',166810],
  ['Lambeth Company and Southwark and Vauxhall Company','died',652],
  ['Lambeth Company and Southwark and Vauxhall Company','survived',299497],
  ['Lambeth Company only','died',18],
  ['Lambeth Company only','survived',19115],
];
const contingency=(rows=CONTINGENCY)=>({kind:'data-table',
  keys:['water_supply','outcome'],valueField:'people',unit:'people',
  rows:rows.map(([water_supply,outcome,value])=>({key:{water_supply,outcome},value})),
  rowCount:rows.length,missingValueCount:0});
const REQUEST={exposureColumn:'water_supply',
  exposed:'Southwark and Vauxhall Company only',
  unexposed:'Lambeth Company only',
  outcomeColumn:'outcome',caseValue:'died',nonCaseValue:'survived',level:95};
const run=(over={},rows)=>computeTwoByTwo(contingency(rows),{...REQUEST,...over});
const named=(result,name)=>result.estimates.find(e=>e.name===name);

test('the four cells and the margins of the two named groups',()=>{
  const r=run();
  assert.deepEqual(r.cells,{exposedCases:844,exposedNonCases:166810,
    unexposedCases:18,unexposedNonCases:19115});
  assert.equal(r.exposedTotal,167654);
  assert.equal(r.unexposedTotal,19133);
  assert.equal(r.caseTotal,862);
  assert.equal(r.total,186787,'the two named groups, NOT the whole table');
});

test('the risk ratio, with its method named',()=>{
  const e=named(run(),'risk ratio');
  assert.equal(e.method,'Katz log');
  assert.equal(e.unavailable,null);
  assert.equal(e.value.toFixed(4),'5.3511');
  assert.equal(e.lower.toFixed(4),'3.3557');
  assert.equal(e.upper.toFixed(4),'8.5328');
  assert.equal(e.level,95);
  // THE SUBJECT is what the note must name. The first draft said "not comparable with a rate
  // ratio", which named the wrong difference: the houses risk ratio is 8.4019 against the rate
  // ratio's 8.40, agreeing to two decimals, while the people risk ratio is 5.35. What moves the
  // number is what is being counted, and that is what a reader must be told.
  assert.ok(e.notes.some(note=>/A risk per people\./.test(note)),e.notes.join(' | '));
  assert.ok(e.notes.some(note=>/a house rather than a person/.test(note)));
});

test('the odds ratio, with its method named',()=>{
  const e=named(run(),'odds ratio');
  assert.equal(e.method,'Wald log');
  assert.equal(e.value.toFixed(4),'5.3731');
  assert.equal(e.lower.toFixed(4),'3.3679');
  assert.equal(e.upper.toFixed(4),'8.5720');
  // Both risks are well under 10% here, so the two ratios nearly agree -- and the result says so
  // rather than letting a reader conclude they are the same quantity.
  assert.ok(e.notes.some(note=>/close to the risk ratio/.test(note)));
});

test('the risk difference is symmetric, because a difference is not a ratio',()=>{
  const r=run(),e=named(r,'risk difference');
  assert.equal(e.method,'Wald unpooled');
  assert.equal(e.value,r.riskExposed-r.riskUnexposed);
  assert.ok(Math.abs((e.upper-e.value)-(e.value-e.lower))<1e-12,
    'equal distance either side, unlike a log interval');
  assert.equal((e.value*1000).toFixed(3),'4.093');
});

test('every estimate names its method and carries a sourced conventional label',()=>{
  for(const e of run().estimates){
    assert.ok(e.method&&!/^(default|standard|auto)$/.test(e.method),`${e.name} names its method`);
    // READ OFF A SOURCE, NEVER FROM MEMORY. These were transcribed from a classic two-by-two results panel on
    // 2026-10-26, a rendering rather than the original program -- so the source is asserted with the label. A label whose provenance went
    // unstated would let a deduction be read as a verification.
    assert.ok(e.conventionalLabel,`${e.name} carries a label`);
    assert.equal(e.conventionalLabelSource,'results-panel');
    assert.notEqual(e.conventionalLabelSource,'original-program','nobody has read the original program itself');
    assert.equal(e.level,95);
  }
  assert.deepEqual(run().estimates.map(e=>e.conventionalLabel),
    ['Risk Ratio (RR)','Odds Ratio (cross product)','Risk Difference (RD%)','Odds Ratio (conditional MLE)','Odds Ratio (conditional MLE)'],
    'the panel\'s own strings, including the qualifier that distinguishes the cross-product odds '
    +'ratio from the conditional MLE one printed beside it');
  assert.deepEqual(run().estimates.map(e=>e.name),
    ['risk ratio','odds ratio','risk difference','odds ratio, conditional MLE','odds ratio, conditional MLE'],'in the order a trained reader reads them');
});

test('the stratum left out is named, because a silent exclusion is how a 2x2 misleads',()=>{
  const r=run();
  assert.deepEqual(r.strataLeftOut,['Lambeth Company and Southwark and Vauxhall Company']);
  assert.ok(r.warnings.some(w=>/left out of this comparison/.test(w)));
  assert.ok(r.warnings.some(w=>/in neither group/.test(w)));
});

test('a zero reference count takes the risk ratio and leaves the risk difference',()=>{
  const rows=CONTINGENCY.map(([s,o,v])=>
    s==='Lambeth Company only'&&o==='died'?[s,o,0]:[s,o,v]);
  const r=run({},rows);
  const rr=named(r,'risk ratio');
  assert.equal(rr.value,null);
  assert.match(rr.unavailable,/has 0 died/);
  assert.match(rr.unavailable,/assumption rather than a measurement/);
  assert.equal(rr.method,'Katz log','the method is stated even with no value');
  // And so is the label: an unavailable estimate still tells a reader which row of the familiar
  // layout it corresponds to, which is what lets them see that it is absent rather than missing.
  assert.equal(rr.conventionalLabel,'Risk Ratio (RR)');
  assert.equal(rr.conventionalLabelSource,'results-panel');
  assert.equal(named(r,'odds ratio').value,null);
  assert.match(named(r,'odds ratio').unavailable,/reciprocal of every cell/);
  const rd=named(r,'risk difference');
  assert.equal(rd.unavailable,null,'a difference is defined with a zero cell');
  assert.equal(rd.value,844/167654);
});

test('a small cell is reported rather than refused',()=>{
  const rows=CONTINGENCY.map(([s,o,v])=>
    s==='Lambeth Company only'&&o==='died'?[s,o,SMALL_CELL-1]:[s,o,v]);
  const r=run({},rows);
  assert.ok(named(r,'risk ratio').value>0,'still computed');
  assert.ok(r.warnings.some(w=>/doing most of the work/.test(w)));
});

test('an empty cell is unknown, not zero',()=>{
  const table=contingency();
  table.rows.find(r=>r.key.water_supply==='Lambeth Company only'
    &&r.key.outcome==='died').value=null;
  assert.throws(()=>computeTwoByTwo(table,REQUEST),/empty cell is unknown, not zero/);
});

test('a missing cell is refused, and says it is not a zero',()=>{
  const rows=CONTINGENCY.filter(([s,o])=>!(s==='Lambeth Company only'&&o==='died'));
  assert.throws(()=>run({},rows),/A two-by-two needs all four cells/);
});

test('an ungrouped table is refused, because a cell is not one number',()=>{
  const rows=[...CONTINGENCY,['Southwark and Vauxhall Company only','died',1]];
  assert.throws(()=>run({},rows),/so the cell is not one number/);
});

test('a table of rates is refused, because these estimates need counts',()=>{
  const rows=CONTINGENCY.map(([s,o,v])=>[s,o,v/1000]);
  assert.throws(()=>run({},rows),/not a whole number/);
});

test('a group compared with itself is refused',()=>{
  assert.throws(()=>run({unexposed:REQUEST.exposed}),/risk ratio of 1 by construction/);
});

test('an interval level this does not compute is refused by name',()=>{
  assert.throws(()=>run({level:97}),/not an interval level this computes/);
});

/** THE TESTS INSIDE TWO-BY-TWO (experiment 237, step 1; the practitioner, 2026-12-01: the tests sit within the
 *  two-by-two). The chi-squares recomputed here from their textbook formulas; the exact p values on [[3,1],[1,3]] stated
 *  as numbers, as scipy.stats.fisher_exact gives them (0.4857142857 two-sided, 0.2428571429 one-sided), so a change to
 *  the kernel cannot quietly agree with itself. Check 28's successor in the lab compares the rest. */
const tests=(result,name)=>result.tests.find(t=>t.name===name);
test('Pearson, Mantel-Haenszel and Yates on Snow\'s people; Fisher and mid-P on a small table',()=>{
  const r=run();
  const [a,b,c,d]=[844,166810,18,19115],n=a+b+c+d,den=(a+b)*(c+d)*(a+c)*(b+d),x=a*d-b*c;
  assert.ok(Math.abs(tests(r,'chi-square, uncorrected').statistic-n*x*x/den)<1e-6*n*x*x/den);
  assert.ok(Math.abs(tests(r,'chi-square, Mantel-Haenszel').statistic-(n-1)*x*x/den)<1e-6*(n-1)*x*x/den);
  const y=Math.abs(x)-n/2;assert.ok(Math.abs(tests(r,'chi-square, corrected').statistic-n*y*y/den)<1e-6*n*y*y/den);
  assert.equal(tests(r,'chi-square, uncorrected').method,'Pearson chi-square');
  assert.ok(tests(r,'chi-square, uncorrected').twoTailed<1e-10);
  assert.equal(tests(r,'Fisher exact').statistic,null);
  const small=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill',3],['y','well',1],['n','ill',1],['n','well',3]].map(([e,o,value])=>({key:{e,o},value}))},
    {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95});
  assert.ok(Math.abs(tests(small,'Fisher exact').twoTailed-0.4857142857142857)<1e-12);
  assert.ok(Math.abs(tests(small,'Fisher exact').oneTailed-0.24285714285714285)<1e-12);
  assert.ok(Math.abs(tests(small,'chi-square, uncorrected').statistic-2)<1e-12);
  assert.ok(Math.abs(tests(small,'chi-square, uncorrected').twoTailed-0.15729920705028513)<1e-9);
  assert.ok(Math.abs(tests(small,'mid-P exact').oneTailed-0.12857142857142856)<1e-12);
  // Expected counts of 2 each: the chi-squares lean on an approximation, said.
  assert.deepEqual(small.expected,[2,2,2,2]);
  assert.ok(small.warnings.some(w=>/smallest expected count is 2.00/.test(w)));
});
test('with no case in either group the tests have no value, and say why',()=>{
  const none=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill',0],['y','well',5],['n','ill',0],['n','well',7]].map(([e,o,value])=>({key:{e,o},value}))},
    {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95});
  for(const t of none.tests){assert.equal(t.statistic,null);assert.match(t.unavailable,/No subject is "ill"/);}
});

/** STRATA (experiment 237, step 2): one table per value of a third column, the Mantel-Haenszel ratios and tests across
 *  them, and Breslow-Day's test of their odds ratios. The figures as statsmodels' StratifiedTable gives them for the same
 *  three tables (oddsratio_pooled and its confint, riskratio_pooled, test_null_odds, test_equal_odds), stated as numbers. */
test('stratified by a third column: the strata, Mantel-Haenszel across them, and Breslow-Day',()=>{
  const S=[['young',10,90,5,95],['old',30,70,12,88],['mid',8,40,4,50]];
  const rows=S.flatMap(([age,a,b,c,d])=>[['y','ill',a],['y','well',b],['n','ill',c],['n','well',d]].map(([e,o,value])=>({key:{age,e,o},value})));
  const r=computeTwoByTwo({kind:'data-table',keys:['age','e','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows},
    {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,stratumColumn:'age'});
  assert.deepEqual(r.cells,{exposedCases:48,exposedNonCases:200,unexposedCases:21,unexposedNonCases:233},'the crude table is the strata added up');
  assert.deepEqual(r.strata.strata.map(s=>s.value),['mid','old','young']);
  assert.equal(r.strata.informative,3);
  const near=(x,y,tol=1e-9)=>assert.ok(Math.abs(x-y)<=tol*Math.max(1,Math.abs(y)),`${x} against ${y}`);
  const or=named(r,'odds ratio, Mantel-Haenszel');
  near(or.value,2.7275950605208457);near(or.lower,1.5684627301128298);near(or.upper,4.743354541578762);
  assert.equal(or.method,'Robins-Breslow-Greenland');
  near(named(r,'risk ratio, Mantel-Haenszel').value,2.3342776203966005);
  const t=name=>r.tests.find(x=>x.name===name);
  near(t('chi-square, Mantel-Haenszel, across strata').statistic,13.246741755147204);
  near(t('chi-square, Mantel-Haenszel, across strata, corrected').statistic,12.307758365693994);
  near(t('Breslow-Day, odds ratios alike across strata').statistic,0.36436145282388815);
  near(t('Breslow-Day, odds ratios alike across strata').twoTailed,0.8334507002492286);
  near(t('Breslow-Day-Tarone, odds ratios alike across strata').statistic,0.3641911227986067);
  // A stratum column that is the exposure itself, or holds one value, is refused.
  assert.throws(()=>computeTwoByTwo({kind:'data-table',keys:['age','e','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows},
    {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,stratumColumn:'e'}),/third column/);
});

/** ONE CASE AND SEVERAL CONTROLS (item 28, fepi-6's first half, 0.237): sets of 1:1, 1:2 and 1:3 together. Each set is
 *  a stratum, and the figures are statsmodels' StratifiedTable over the 41 sets: the Mantel-Haenszel odds ratio, its
 *  Robins-Breslow-Greenland interval, and the Mantel-Haenszel chi-square uncorrected and corrected. */
test('matched sets of one case and several controls: the Mantel-Haenszel odds ratio over the sets, every control kept',()=>{
  const shapes=[[1,0,1,6],[1,1,0,2],[1,1,1,3],[1,0,0,4],[2,0,1,5],[2,1,0,3],[2,2,1,2],[2,1,1,4],[3,0,1,4],[3,2,0,3],[3,1,0,2],[3,0,0,3]];
  const rows=[];let s=0;
  for(const [m,x,e,k] of shapes)for(let i=0;i<k;i++){s++;rows.push({key:{set:`s${s}`,e:e?'y':'n',o:'case'},value:null});
    for(let j=0;j<m;j++)rows.push({key:{set:`s${s}`,e:j<x?'y':'n',o:'control'},value:null});}
  rows.push({key:{set:'lone',e:'y',o:'case'},value:null});
  const table={kind:'data-table',keys:['set','e','o'],valueField:'v',rowCount:rows.length,missingValueCount:0,rows};
  const r=computeTwoByTwo(table,{exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',
    level:95,rowsAreSubjects:true,matchColumn:'set'});
  assert.equal(r.matched.shape,'sets');
  assert.equal(r.matched.included,41);assert.equal(r.matched.excluded['no control'],1);
  assert.deepEqual(r.matched.byControls,{1:15,2:14,3:12},'the sets counted by how many controls each holds');
  const near=(x,y,tol=1e-9)=>assert.ok(Math.abs(x-y)<=tol*Math.max(1,Math.abs(y)),`${x} against ${y}`);
  const m=named(r,'odds ratio, matched sets');
  near(m.value,2.6666666666666665);near(m.lower,1.2283625904858153);near(m.upper,5.789097751909458);
  assert.equal(r.estimates.some(e=>e.name==='odds ratio, matched pairs'),false,'the pairs\' ratio is for pairs only');
  const t=name=>r.tests.find(x=>x.name===name);
  near(t('Mantel-Haenszel, matched sets').statistic,6.794055201698515);near(t('Mantel-Haenszel, matched sets').twoTailed,0.009146191348877175);
  near(t('Mantel-Haenszel, matched sets, corrected').statistic,5.813163481953292);
  near(t('Mantel-Haenszel, matched sets, corrected').twoTailed,0.015906655122917668);
  assert.equal(r.tests.some(x=>/McNemar/.test(x.name)),false,'McNemar is for pairs');
  assert.equal(r.total,41+15*1+14*2+12*3,'the crude table is the subjects of the sets');
});

/** MATCHED PAIRS (experiment 237, step 3): a line list's sets, each one case and one control. The figures as statsmodels'
 *  mcnemar (uncorrected, corrected, exact) and scipy's beta and binom give them for 15 case-only and 5 control-only pairs,
 *  stated as numbers; sets that are not pairs left out by reason. */
test('matched pairs: the discordant pairs, the matched odds ratio and McNemar, sets not pairs counted',()=>{
  const rows=[];let s=0;const pair=(ce,ke)=>{s++;rows.push({key:{set:`s${s}`,e:ce?'y':'n',o:'case'},value:null},{key:{set:`s${s}`,e:ke?'y':'n',o:'control'},value:null});};
  for(let i=0;i<10;i++)pair(1,1);for(let i=0;i<15;i++)pair(1,0);for(let i=0;i<5;i++)pair(0,1);for(let i=0;i<20;i++)pair(0,0);
  // A set of two cases and one control: left out, for the exact conditional likelihood it needs (item 28).
  rows.push({key:{set:'x1',e:'y',o:'case'},value:null},{key:{set:'x1',e:'n',o:'case'},value:null},{key:{set:'x1',e:'n',o:'control'},value:null});
  rows.push({key:{set:'x2',e:'',o:'case'},value:null},{key:{set:'x2',e:'n',o:'control'},value:null},{key:{set:'',e:'y',o:'case'},value:null});
  const table={kind:'data-table',keys:['set','e','o'],valueField:'v',rowCount:rows.length,missingValueCount:0,rows};
  const request={exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:95,rowsAreSubjects:true,matchColumn:'set'};
  const r=computeTwoByTwo(table,request);
  assert.deepEqual(r.matched.pairs,{both:10,caseOnly:15,controlOnly:5,neither:20});
  assert.equal(r.matched.included,50);
  assert.equal(r.matched.excluded['more than one case'],1);assert.equal(r.matched.shape,'pairs');assert.equal(r.matched.excluded['a missing value'],1);
  assert.equal(r.matched.unmatchedRows,1);
  assert.equal(r.total,100,'the crude table is the subjects of the pairs');
  const near=(x,y,tol=1e-9)=>assert.ok(Math.abs(x-y)<=tol*Math.max(1,Math.abs(y)),`${x} against ${y}`);
  const m=named(r,'odds ratio, matched pairs');
  near(m.value,3);near(m.lower,1.036469620489419);near(m.upper,10.551149707628424);
  const t=name=>r.tests.find(x=>x.name===name);
  near(t('McNemar, uncorrected').statistic,5);near(t('McNemar, uncorrected').twoTailed,0.025347318677468252);
  near(t('McNemar, corrected').statistic,4.05);near(t('McNemar, corrected').twoTailed,0.0441713449084427);
  near(t('exact, matched pairs').twoTailed,0.04138946533203125);near(t('mid-P exact, matched pairs').twoTailed,0.026603698730468757);
  // A count table cannot be matched; matched sets and strata are not named together.
  assert.throws(()=>computeTwoByTwo(table,{...request,rowsAreSubjects:false}),/line list/);
  assert.throws(()=>computeTwoByTwo(table,{...request,stratumColumn:'e'}),/not both/);
});

/** A GROUP WITH NOBODY IN IT (found 2026-11-15 on Salmonella's andobst2): said without a risk, which a case-control study
 *  has none of, and saying when the exposure column is empty in every row. */
test('an empty exposure column, and a group nobody is in, are said as such and name no risk',()=>{
  const list=(values)=>({kind:'data-table',keys:['x','o'],valueField:'n',rowCount:values.length,missingValueCount:0,
    rows:values.map(([x,o])=>({key:{x,o},value:1}))});
  const request={exposureColumn:'x',exposed:'1',unexposed:'0',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:95,rowsAreSubjects:true};
  assert.throws(()=>computeTwoByTwo(list([['','case'],['','control']]),request),e=>/x is empty in every row/.test(e.message)&&!/risk/.test(e.message));
  assert.throws(()=>computeTwoByTwo(list([['0','case'],['0','control']]),request),e=>/No subject is "1" in x/.test(e.message)&&!/risk/.test(e.message));
});

/** A STRATUM WITH NO COMPARISON IN IT (lab check 58's first run, on MERS's age classes): three of eight strata have
 *  nobody dead or nobody of one sex, and the kernel's Breslow-Day came out undefined over all eight. Over the five that
 *  hold a comparison, statsmodels' test_equal_odds gives 1.9326755975759577, and 1.930477386920102 with Tarone's
 *  correction. */
test('Breslow-Day over the strata that hold a comparison, as MERS\'s age classes need',()=>{
  const S=[['10-20',0,1,0,0],['20-29',0,2,0,5],['30-39',0,16,0,7],['40-49',1,18,0,11],['50-59',2,21,1,10],['60-69',4,15,2,12],['70-79',5,9,2,9],['80-89',2,3,0,4]];
  const rows=S.flatMap(([age,a,b,c,d])=>[['M','Dead',a],['M','Alive',b],['F','Dead',c],['F','Alive',d]].map(([sex,o,value])=>({key:{age,sex,o},value})));
  const r=computeTwoByTwo({kind:'data-table',keys:['age','sex','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows},
    {exposureColumn:'sex',exposed:'M',unexposed:'F',outcomeColumn:'o',caseValue:'Dead',nonCaseValue:'Alive',level:95,stratumColumn:'age'});
  assert.equal(r.strata.informative,5);
  const t=name=>r.tests.find(x=>x.name===name);
  const near=(x,y)=>assert.ok(Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(y)),`${x} against ${y}`);
  near(t('Breslow-Day, odds ratios alike across strata').statistic,1.9326755975759577);
  near(t('Breslow-Day-Tarone, odds ratios alike across strata').statistic,1.930477386920102);
  near(t('chi-square, Mantel-Haenszel, across strata').statistic,2.1335686407675865);
  near(named(r,'odds ratio, Mantel-Haenszel').value,2.2692171392604576);
});

/** COPILOT'S REVIEW OF PR #16, items 1 to 5, each failing before its fix. */
const countTable=(S,col='s')=>{const rows=S.flatMap(([s,a,b,c,d])=>[['y','ill',a],['y','well',b],['n','ill',c],['n','well',d]]
  .map(([e,o,value])=>({key:{[col]:s,e,o},value})));return {kind:'data-table',keys:[col,'e','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows};};
const REQ={exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95};
test('a stratum where everyone is a case still counts in the Mantel-Haenszel risk ratio (Copilot, PR #16)',()=>{
  const r=computeTwoByTwo(countTable([['p',10,90,5,95],['q',100,0,10,0]]),{...REQ,stratumColumn:'s'});
  assert.ok(Math.abs(named(r,'risk ratio, Mantel-Haenszel').value-62/51)<1e-12,`${named(r,'risk ratio, Mantel-Haenszel').value} against 62/51`);
});
test('an estimate with a value and an incomplete interval says so, and the receipt writes no null (Copilot, PR #16)',async()=>{
  const {twoByTwoReceipt}=await import('../build/two-by-two.js');
  const rows=[];let s=0;const pair=(ce,ke)=>{s++;rows.push({key:{set:`s${s}`,e:ce?'y':'n',o:'ill'},value:1},{key:{set:`s${s}`,e:ke?'y':'n',o:'well'},value:1});};
  for(let i=0;i<6;i++)pair(1,0);for(let i=0;i<2;i++)pair(0,1);
  const r=computeTwoByTwo({kind:'data-table',keys:['set','e','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows},
    {...REQ,level:90,rowsAreSubjects:true,matchColumn:'set'});
  const m=named(r,'odds ratio, matched pairs');
  assert.equal(m.value,3);assert.match(m.intervalUnavailable,/95%/);
  const facts=twoByTwoReceipt({id:'n'},r,'run','src').facts;
  assert.doesNotMatch(facts,/"null"/);assert.match(facts,/fw:intervalUnavailable/);
});
test('matched tests beyond the kernel\'s reach say so, not NaN (Copilot, PR #16)',async()=>{
  const {matchedFigures}=await import('../build/two-by-two-matched.js');
  const f=matchedFigures({column:'set',pairs:{both:0,caseOnly:60000,controlOnly:50000,neither:0},sets:110000,included:110000,
    excluded:{},unmatchedRows:0},95);
  for(const t of f.tests){assert.ok(t.unavailable||(Number.isFinite(t.twoTailed)&&(t.statistic===null||Number.isFinite(t.statistic))),`${t.name}: ${t.statistic} ${t.twoTailed}`);}
});
test('the strata table follows the design: no risk ratio under case-control, prevalence names cross-sectionally (Copilot, PR #16)',async()=>{
  const {readUnderDesign,DESIGN_LICENCES,includedMeasures}=await import('../build/study-design.js');
  const {twoByTwoStrataMarkup}=await import('../build/two-by-two-view.js');
  const r=computeTwoByTwo(countTable([['p',10,90,5,95],['q',30,70,12,88]]),{...REQ,stratumColumn:'s'});
  const read=design=>{const p={design};return readUnderDesign(r,{design,licence:DESIGN_LICENCES[design],unitOfAnalysis:'person',sentence:'',
    included:includedMeasures(p),withheld:[]});};
  const cc=twoByTwoStrataMarkup(read('case-control'),String);
  assert.match(cc,/odds ratio/);assert.doesNotMatch(cc,/risk ratio/);
  const cs=twoByTwoStrataMarkup(read('cross-sectional'),String);
  assert.match(cs,/prevalence ratio/);assert.match(cs,/prevalence odds ratio/);
});
// Since 2026-12-27 the kernel enumerates every table (the practitioner: "Remove all three"), so the table that was
// once called infinite, and then said to be past 100,000 tables, has its estimate: one, with an interval around it.
test('a conditional MLE over 200,001 tables is computed, not called infinite (Copilot, PR #16)',()=>{
  const r=computeTwoByTwo(countTable([['p',100000,100000,100000,100000]]).rows.length?{kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill'],['y','well'],['n','ill'],['n','well']].map(([e,o])=>({key:{e,o},value:100000}))}:null,REQ);
  for(const e of r.estimates.filter(e=>e.name==='odds ratio, conditional MLE')){
    assert.equal(e.unavailable,null,e.unavailable);assert.ok(Math.abs(e.value-1)<1e-9,String(e.value));assert.ok(e.lower<1&&e.upper>1);}
});
// The kernel held 1,024 strata and refused more, which Copilot's review of PR #16 had made say so; since 2026-12-27 its
// room grows to the table (the practitioner: "Grow on demand now"), so 5,000 strata are computed.
test('5,000 strata are computed, past the 1,024 the kernel once held',()=>{
  const S=Array.from({length:5000},(_,i)=>[`s${i}`,1,1,1,1]);
  const r=computeTwoByTwo(countTable(S),{...REQ,stratumColumn:'s'});
  for(const name of ['odds ratio, Mantel-Haenszel','risk ratio, Mantel-Haenszel']){
    const e=named(r,name);assert.equal(e.unavailable,null,e.unavailable);assert.ok(Math.abs(e.value-1)<1e-9,String(e.value));}
  for(const t of r.tests.filter(t=>/Mantel-Haenszel, across strata/.test(t.name)))assert.equal(t.unavailable,null,t.unavailable);
});
test('the dialog preview counts the cells and computes no statistic (Copilot, PR #16)',async()=>{
  const {cellsMarkup}=await import('../build/two-by-two-mapping.js');
  const S=Array.from({length:20},(_,i)=>[`s${i}`,2000,2000,2000,2000]);
  const t0=performance.now();
  const html=cellsMarkup(countTable(S),{label:'',...REQ,stratumColumn:'s'},String);
  const took=performance.now()-t0;
  assert.match(html,/40,000/,'the strata added up');
  assert.ok(took<300,`took ${Math.round(took)} ms; it took 3.8 s computing every statistic`);
});
test('strata are read in one pass: an ID column on 50,000 rows is quick (Copilot, PR #16)',async()=>{
  const {twoByTwoCells}=await import('../build/two-by-two.js');
  const rows=Array.from({length:50000},(_,i)=>({key:{id:`p${i}`,e:i%2?'y':'n',o:i%3?'well':'ill'},value:1}));
  const t0=performance.now();
  try{twoByTwoCells({kind:'data-table',keys:['id','e','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows},
    {...REQ,rowsAreSubjects:true,stratumColumn:'id'});}catch{}
  const took=performance.now()-t0;assert.ok(took<1500,`took ${Math.round(took)} ms`);
});
test('the Methods note writes no zero for a missing Mantel-Haenszel bound (Copilot, PR #16)',async()=>{
  const {twoByTwoEquationNote}=await import('../build/equations.js');
  const r=computeTwoByTwo(countTable([['p',10,90,5,95],['q',30,70,12,88]]),{...REQ,stratumColumn:'s'});
  const e=named(r,'odds ratio, Mantel-Haenszel');e.upper=null;e.intervalUnavailable='The upper bound of its interval is infinite.';
  const text=twoByTwoEquationNote(r,'n').text;
  assert.doesNotMatch(text,/\\text\{ to \} 0 \\quad/);assert.match(text,/upper bound of its interval is infinite/);
});
test('with nobody of one outcome the conditional MLE is said to be not estimable, not past a limit (Copilot, PR #16)',()=>{
  const r=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill',10],['y','well',0],['n','ill',20],['n','well',0]].map(([e,o,value])=>({key:{e,o},value}))},REQ);
  for(const e of r.estimates.filter(e=>e.name==='odds ratio, conditional MLE')){assert.doesNotMatch(e.unavailable,/100,000/);assert.match(e.unavailable,/well/);}
});
test('the Methods note writes the across-strata Mantel-Haenszel chi-square over the strata, not the crude cells (Copilot, PR #16)',async()=>{
  const {twoByTwoEquationNote}=await import('../build/equations.js');
  const r=computeTwoByTwo(countTable([['young',10,90,5,95],['old',30,70,12,88],['mid',8,40,4,50]]),{...REQ,stratumColumn:'s'});
  const text=twoByTwoEquationNote(r,'n').text;
  const across=text.slice(text.indexOf('**chi-square, Mantel-Haenszel, across strata**'));
  assert.ok(across.length<text.length,'the across-strata test is in the note');
  const first=across.split('\n\n**')[0];
  assert.match(first,/\\sum_i/,'its formula sums over the strata');assert.match(first,/= 13\.25/);
  assert.doesNotMatch(first,/\(a\+b\)\(c\+d\)\(a\+c\)\(b\+d\)/,'not the one-table formula');
  const corrected=text.slice(text.indexOf('**chi-square, Mantel-Haenszel, across strata, corrected**')).split('\n\n**')[0];
  assert.match(corrected,/\\sum_i/);assert.match(corrected,/= 12\.31/);
});
test('the Methods note writes the Yates correction stopping at zero, as the kernel computes it (Copilot, PR #16)',async()=>{
  const {twoByTwoEquationNote}=await import('../build/equations.js');
  const r=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill',1],['y','well',1],['n','ill',1],['n','well',1]].map(([e,o,value])=>({key:{e,o},value}))},REQ);
  const yates=r.tests.find(t=>t.method==='Yates corrected chi-square');assert.equal(yates.statistic,0);
  const text=twoByTwoEquationNote(r,'n').text;
  const line=text.slice(text.indexOf('\\chi^2_{\\mathrm{Yates}}')).split('$$')[0];
  assert.match(line,/\\max\\left\(0,/,'the correction stops at zero');assert.match(line,/= 0(\.00)?$/);
});
test('the Methods note says why a matched odds ratio has no interval at 90% (Copilot, PR #16)',async()=>{
  const {twoByTwoEquationNote}=await import('../build/equations.js');
  const rows=[];let s=0;const pair=(ce,ke)=>{s++;rows.push({key:{set:`s${s}`,e:ce?'y':'n',o:'case'},value:null},{key:{set:`s${s}`,e:ke?'y':'n',o:'control'},value:null});};
  for(let i=0;i<15;i++)pair(1,0);for(let i=0;i<5;i++)pair(0,1);for(let i=0;i<5;i++)pair(0,0);
  const r=computeTwoByTwo({kind:'data-table',keys:['set','e','o'],valueField:'v',rowCount:rows.length,missingValueCount:0,rows},
    {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:90,rowsAreSubjects:true,matchColumn:'set'});
  const m=named(r,'odds ratio, matched pairs');assert.ok(m.intervalUnavailable,'the result says why');
  const text=twoByTwoEquationNote(r,'n').text;
  assert.ok(text.includes(m.intervalUnavailable),'the note says it too');
});
test('a zero Mantel-Haenszel ratio is zero, its log interval undefined, not a zero divisor (Copilot, PR #16)',()=>{
  const r=computeTwoByTwo(countTable([['p',0,10,5,5],['q',0,8,4,6]]),{...REQ,stratumColumn:'s'});
  for(const name of ['odds ratio, Mantel-Haenszel','risk ratio, Mantel-Haenszel']){
    const e=named(r,name);
    assert.equal(e.unavailable,null,name);assert.equal(e.value,0,name);
    assert.equal(e.lower,null);assert.equal(e.upper,null);
    assert.match(e.intervalUnavailable,/zero/);assert.match(e.intervalUnavailable,/logarithm/);
    assert.doesNotMatch(e.intervalUnavailable,/divides by/);
  }
});
test('an infinite matched odds ratio keeps its finite lower bound in what Results and the receipt show (Copilot, PR #16)',()=>{
  const rows=[];let s=0;const pair=(ce,ke)=>{s++;rows.push({key:{set:`s${s}`,e:ce?'y':'n',o:'case'},value:null},{key:{set:`s${s}`,e:ke?'y':'n',o:'control'},value:null});};
  for(let i=0;i<15;i++)pair(1,0);for(let i=0;i<5;i++)pair(0,0);
  const r=computeTwoByTwo({kind:'data-table',keys:['set','e','o'],valueField:'v',rowCount:rows.length,missingValueCount:0,rows},
    {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:95,rowsAreSubjects:true,matchColumn:'set'});
  const m=named(r,'odds ratio, matched pairs');
  assert.ok(Math.abs(m.lower-3.5867)<1e-3,`${m.lower}`);
  assert.match(m.unavailable,/infinite/);assert.match(m.unavailable,/3\.5867/,'the bound is in the reason Results and the receipt carry');
});
test('a stratum with no exposed case has odds and risk ratios of zero, not dashes (Copilot, PR #16)',()=>{
  const r=computeTwoByTwo(countTable([['p',0,10,5,5],['q',3,7,2,8]]),{...REQ,stratumColumn:'s'});
  const p=r.strata.strata.find(s=>s.value==='p');
  assert.equal(p.oddsRatio,0);assert.equal(p.riskRatio,0);
  // Only a zero denominator leaves a ratio without a value: b or c for the odds ratio, c or a group for the risk ratio.
  const q=computeTwoByTwo(countTable([['p',4,0,5,5],['q',3,7,0,8]]),{...REQ,stratumColumn:'s'}).strata.strata;
  assert.equal(q.find(s=>s.value==='p').oddsRatio,null);assert.ok(q.find(s=>s.value==='p').riskRatio>0);
  assert.equal(q.find(s=>s.value==='q').oddsRatio,null);assert.equal(q.find(s=>s.value==='q').riskRatio,null);
});
test('a count past the safe-integer range does not freeze the exact computations, and says so (Copilot, PR #16)',async()=>{
  const {spawnSync}=await import('node:child_process');
  const script=`const {computeTwoByTwo}=await import('./build/two-by-two.js');
    const rows=[['y','ill',1e16],['y','well',1],['n','ill',1],['n','well',1]].map(([e,o,value])=>({key:{e,o},value}));
    const r=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,rows},
      {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95});
    console.log(JSON.stringify({tests:r.tests.filter(t=>/exact/i.test(t.method)).map(t=>t.unavailable),
      mle:r.estimates.filter(e=>e.name==='odds ratio, conditional MLE').map(e=>e.unavailable)}));`;
  const run=spawnSync(process.execPath,['--input-type=module','-e',script],{timeout:20000,encoding:'utf8'});
  assert.equal(run.signal,null,'it finished rather than being stopped');
  const out=JSON.parse(run.stdout.trim().split('\n').pop());
  assert.ok(out.tests.length>=2&&out.mle.length===2);
  for(const why of [...out.tests,...out.mle])assert.match(why,/9,007,199,254,740,991/);
});
test('the several-exposure table skips the exact enumeration it does not show, and its first estimates are unchanged (Copilot, PR #16)',async()=>{
  const {computeExposures}=await import('../build/exposure-table.js');
  const rows=[];for(let i=0;i<400;i++)rows.push({key:{f1:i%3?'y':'n',f2:i%5?'y':'n',o:i%7?'well':'ill'},value:1});
  const table={kind:'data-table',keys:['f1','f2','o'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows};
  const request={exposureColumn:'f1',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,rowsAreSubjects:true};
  const several=computeExposures(table,request,['f1','f2'],r=>r);
  for(const row of several.rows){
    assert.equal(row.result.estimates.some(e=>e.name==='odds ratio, conditional MLE'),false,'no conditional MLE');
    assert.equal(row.result.tests.some(t=>/exact/i.test(t.method)),false,'no exact test');
    const whole=computeTwoByTwo(table,{...request,exposureColumn:row.column});
    assert.deepEqual(row.result.estimates[0],whole.estimates[0]);
  }
  // One exposure alone still has them.
  const one=computeTwoByTwo(table,request);
  assert.ok(one.estimates.some(e=>e.name==='odds ratio, conditional MLE'));assert.ok(one.tests.some(t=>t.method==='Fisher exact'));
});
test('Fisher and mid-P keep their precision at large counts (Copilot, PR #16)',()=>{
  // (1e15, 1, 1, 1): three tables, weighted K(K-1)/2, 2K and 1 with K = 1e15 + 1. The log-gamma differences gave 5.07e-14.
  const r=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill',1e15],['y','well',1],['n','ill',1],['n','well',1]].map(([e,o,value])=>({key:{e,o},value}))},REQ);
  const K=1e15+1,all=K*(K-1)/2+2*K+1,expected=(2*K+1)/all;
  const fisher=r.tests.find(t=>t.method==='Fisher exact');
  assert.ok(Math.abs(fisher.twoTailed-expected)<=1e-9*expected,`${fisher.twoTailed} against ${expected}`);
  assert.ok(Math.abs(fisher.oneTailed-expected)<=1e-9*expected,`${fisher.oneTailed}`);
});
test('the conditional MLE keeps its precision at large counts (Copilot, PR #16)',()=>{
  const r=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill',1e15],['y','well',1],['n','ill',1],['n','well',1]].map(([e,o,value])=>({key:{e,o},value}))},REQ);
  const expected=Math.sqrt(1e15*(1e15+1)/2);
  for(const e of r.estimates.filter(e=>e.name==='odds ratio, conditional MLE'))
    assert.ok(Math.abs(e.value-expected)<=1e-9*expected,`${e.value} against ${expected}`);
});
test('the Methods note describes each exact test as it is computed: Fisher one- and two-tailed, mid-P one-tailed, matched tests binomial (Copilot, PR #16)',async()=>{
  const {twoByTwoEquationNote}=await import('../build/equations.js');
  const r=computeTwoByTwo({kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,
    rows:[['y','ill',3],['y','well',1],['n','ill',1],['n','well',3]].map(([e,o,value])=>({key:{e,o},value}))},REQ);
  const mid=r.tests.find(t=>t.method==='mid-P exact');assert.ok(Math.abs(mid.oneTailed-0.1286)<1e-4,`${mid.oneTailed}`);
  const text=twoByTwoEquationNote(r,'n').text;
  assert.doesNotMatch(text,/mid-P, the same with half/,'mid-P is not the two-tailed ranking');
  assert.match(text,/mid-P[^.]*one-tailed[^.]*smaller tail[^.]*half/i);
  assert.match(text,/Fisher's two-tailed p sums every table as probable as this one or less/);
  assert.doesNotMatch(text,/binomial/,'no matched pairs, no binomial sentence');
  const rows=[];let s=0;const pair=(ce,ke)=>{s++;rows.push({key:{set:`s${s}`,e:ce?'y':'n',o:'case'},value:null},{key:{set:`s${s}`,e:ke?'y':'n',o:'control'},value:null});};
  for(let i=0;i<15;i++)pair(1,0);for(let i=0;i<5;i++)pair(0,1);
  const m=computeTwoByTwo({kind:'data-table',keys:['set','e','o'],valueField:'v',rowCount:rows.length,missingValueCount:0,rows},
    {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:95,rowsAreSubjects:true,matchColumn:'set'});
  assert.match(twoByTwoEquationNote(m,'n').text,/binomial[^.]*discordant pairs[^.]*twice the smaller tail/i);
});
