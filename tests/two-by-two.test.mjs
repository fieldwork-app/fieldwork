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
