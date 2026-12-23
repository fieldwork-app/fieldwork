import test from 'node:test';
import assert from 'node:assert/strict';
import {computeRate,rateTable,rateChart,rateReceipt,readReference,validateRateNode} from '../build/rate.js';
import {rateEquationNote} from '../build/equations.js';

/** AGE STANDARDIZATION (fepi-3, 0.236). Two areas of 2,000 people each: A young, B old. B's crude rate is nearly twice A's;
 *  standardized to one reference, much of that is age. Every expected figure below is scipy 1.18.1's (stats.gamma.ppf for
 *  Fay and Feuer's bounds, stats.chi2.ppf for the exact Poisson ones), computed apart from Fieldwork. */
const options=over=>({numeratorField:'deaths',denominatorField:'people',groupBy:'area',denominatorUnit:'people',
  rateKind:'ratio',multiplier:1000,minimumDenominator:0,numeratorPeriod:'2025',denominatorVintage:'2025',
  standardize:'direct',stratumField:'age',referenceStratumColumn:'age',referencePopulationColumn:'people',...over});
const record=(id,area,age,deaths,people)=>({id,properties:{area,age,deaths,people}});
const records=[record('a1','A','young',10,1000),record('a2','A','old',40,1000),record('b1','B','young',5,500),record('b2','B','old',90,1500)];
// The reference as a table: the stratum a key column, the people and events beside it.
const referenceTable={kind:'data-table',keys:['age','deaths'],valueField:'people',rows:[
  {key:{age:'young',deaths:30},value:6000},{key:{age:'old',deaths:120},value:4000}],rowCount:2,missingValueCount:0};
const reference=o=>readReference(referenceTable,options(o));
const near=(a,b,rel=1e-9)=>assert.ok(Math.abs(a-b)<=rel*Math.abs(b),`${a} is not ${b}`);

test('direct: each area\'s stratum rates weighted by the reference\'s people, beside the crude rate',()=>{
  const r=computeRate(records,options(),reference());
  const [a,b]=r.rows;
  assert.equal(a.rate,25);assert.equal(b.rate,47.5,'the crude rates are unchanged');
  near(a.standardized.value,22);near(b.standardized.value,30);
  near(r.standardizedOverall.value,26.8);
  assert.equal(r.referenceStrata,2);
});

test('direct: Fay and Feuer\'s gamma interval, as scipy gives it',()=>{
  const r=computeRate(records,options({interval:true}),reference({interval:true}));
  const [a,b]=r.rows;
  near(a.standardized.lower,16.243117884211596);near(a.standardized.upper,29.330890080975053);
  near(b.standardized.lower,23.21047065468702);near(b.standardized.upper,39.2468169870516);
  near(r.standardizedOverall.lower,22.314767877767743);near(r.standardizedOverall.upper,32.157489671672955);
  assert.equal(a.lower,undefined,'a ratio has no crude interval of this kind');
});

test('indirect: events observed over those the reference\'s rates expect, with the exact Poisson interval',()=>{
  const o={standardize:'indirect',referenceEventsColumn:'deaths',interval:true};
  const r=computeRate(records,options(o),reference(o));
  const [a,b]=r.rows;
  assert.equal(a.standardized.observed,50);near(a.standardized.expected,35);near(a.standardized.value,1.4285714285714286);
  near(a.standardized.lower,1.0603132496417675);near(a.standardized.upper,1.883393333266766);
  near(b.standardized.expected,47.5);near(b.standardized.value,2);
  near(b.standardized.lower,1.6181194329122135);near(b.standardized.upper,2.4448962868116952);
  near(r.standardizedOverall.value,1.7575757575757576);near(r.standardizedOverall.expected,82.5);
  near(r.standardizedOverall.lower,1.4831497128023394);near(r.standardizedOverall.upper,2.0680582813112824);
});

test('the table carries the standardized figure, named as such, and the sentence names the crude beside it',()=>{
  const r=computeRate(records,options(),reference());
  const t=rateTable(r);
  assert.equal(t.valueField,'per 1,000 people, standardized by age');
  assert.deepEqual(t.rows.map(x=>x.value).map(v=>Math.round(v*1e9)/1e9),[22,30]);
  assert.match(t.sentence,/Standardized directly by age/);assert.match(t.sentence,/26\.8 per 1,000 people, against 36\.25 crude/);
  const c=rateChart(r);
  assert.match(c.caption,/direct, against the reference's 2 strata/);
  const indirect=rateTable(computeRate(records,options({standardize:'indirect',referenceEventsColumn:'deaths'}),reference({standardize:'indirect',referenceEventsColumn:'deaths'})));
  assert.equal(indirect.valueField,'observed over expected, by age');
  assert.match(indirect.sentence,/145 observed and 82\.5 expected: 1\.758/);
});

test('a stratum missing from an area gives that area no direct figure, and says so; its crude rate stands',()=>{
  const r=computeRate(records.filter(x=>x.id!=='b1'),options(),reference());
  const b=r.rows[1];
  assert.equal(b.rate,60);assert.equal(b.standardized.value,null);
  assert.match(b.standardized.reason,/No age "young" here.*not a rate of zero/);
  assert.match(rateTable(r).sentence,/1 group has no standardized figure/);
});

test('the sentence names each group with no standardized figure and why, groups sharing a reason together',()=>{
  // The figure's reason was in the receipt's N3 alone, while the sentence said "the result says why" (found building the
  // MERS hospitals' workflow, 2026-12-22): the table shows only a dash.
  const r=computeRate([...records,record('c1','C','old',1,5),record('d1','D','old',2,6)],options({minimumDenominator:10}),reference());
  const s=rateTable(r).sentence;
  assert.match(s,/2 groups have no standardized figure\. C: Denominator 5 is below the stated minimum of 10.*\. D: Denominator 6 is below/);
  assert.doesNotMatch(s,/the result says why/);
  const two=computeRate([...records,record('c1','C','old',1,5),record('d1','D','old',2,5)],options({standardize:'indirect',referenceEventsColumn:'deaths'}),
    ref([['young',30,6000],['old',0,4000]],{standardize:'indirect',referenceEventsColumn:'deaths'}));
  assert.match(rateTable(two).sentence,/C and D: The reference/);
});

test('a stratum the reference lacks, and a record with no stratum, each give the reason',()=>{
  const odd=computeRate([...records,record('a3','A','very old',3,100)],options(),reference());
  assert.equal(odd.rows[0].standardized.value,null);assert.match(odd.rows[0].standardized.reason,/reference has no "very old" stratum/);
  const blank=computeRate([...records,record('a3','A','',3,100)],options(),reference());
  assert.match(blank.rows[0].standardized.reason,/1 record has no age/);
  assert.equal(blank.rows[1].standardized.value!==null,true,'the other area is unaffected');
});

test('the reference is read as counts, repeated strata summed; the indirect method needs its events',()=>{
  const twice={...referenceTable,rows:[...referenceTable.rows,{key:{age:'old',deaths:0},value:1000}]};
  assert.deepEqual(readReference(twice,options()).find(s=>s.stratum==='old'),{stratum:'old',people:5000,events:null});
  assert.throws(()=>readReference({...referenceTable,rows:[{key:{age:'young',deaths:1},value:null}]},options()),/not a count of people/);
  assert.throws(()=>readReference(referenceTable,options({referencePopulationColumn:'persons'})),/no "persons" column/);
  assert.throws(()=>computeRate(records,options({standardize:'indirect'}),reference()),/its events in each stratum/);
  assert.throws(()=>computeRate(records,options()),/Connect a reference table/);
  assert.throws(()=>validateRateNode({type:'rate',params:{standardize:'sideways'}}),/directly or indirectly/);
});

test('the receipt and the Methods note record the method, the strata and each figure',()=>{
  const r=computeRate(records,options({interval:true}),reference({interval:true}));
  const receipt=rateReceipt({id:'rate'},r,'run','src');
  assert.match(receipt.facts,/fw:standardizationMethod "direct"; fw:stratumField "age"; fw:referenceStratumCount "2"/);
  assert.match(receipt.facts,/fw:standardizedValue "22(\.0+\d*)?"/);assert.match(receipt.facts,/fw:standardizedLower/);
  assert.match(receipt.method,/Fay and Feuer's 95% gamma interval/);
  const note=rateEquationNote(r,'rate');
  assert.match(note.text,/standardized directly by age/i);assert.match(note.text,/26\.8/);
});

test('a reference read from a file, held one row per measure, is read back onto one row per stratum',()=>{
  const rows=[['young',30,6000],['old',120,4000]].flatMap(([age,deaths,people])=>[
    {key:{age,measure:'deaths'},value:deaths},{key:{age,measure:'people'},value:people}]);
  const melted={kind:'data-table',keys:['age','measure'],valueField:'value',rows,rowCount:rows.length,missingValueCount:0,
    wide:{keys:['age'],valueFields:['deaths','people'],measureKey:'measure'}};
  const o={standardize:'indirect',referenceEventsColumn:'deaths'};
  assert.deepEqual(readReference(melted,options(o)),[{stratum:'young',people:6000,events:30},{stratum:'old',people:4000,events:120}]);
  near(computeRate(records,options(o),readReference(melted,options(o))).standardizedOverall.value,1.7575757575757576);
});

// THE EDGE CASES (the practitioner, 2026-12-22: "Make sure we test edge cases").
const indirect={standardize:'indirect',referenceEventsColumn:'deaths',interval:true};
const ref=(rows,o)=>readReference({kind:'data-table',keys:['age','deaths'],valueField:'people',rows:rows.map(([age,deaths,people])=>({key:{age,deaths},value:people})),rowCount:rows.length,missingValueCount:0},options(o));

test('an area with no events: a rate of 0, a lower bound of 0, and an upper bound from its largest weight',()=>{
  const none=records.map(r=>r.properties.area==='B'?{...r,properties:{...r.properties,deaths:0}}:r);
  const d=computeRate(none,options({interval:true}),reference({interval:true})).rows[1].standardized;
  assert.equal(d.value,0);assert.equal(d.lower,0);near(d.upper,4.426655344936723);
  const i=computeRate(none,options(indirect),reference(indirect)).rows[1].standardized;
  assert.equal(i.value,0);assert.equal(i.observed,0);assert.equal(i.lower,0);near(i.upper,0.07766062008660918);
});

test('two invariants: one stratum gives the crude rate, and a reference equal to the study gives a ratio of exactly 1',()=>{
  const old=records.filter(r=>r.properties.age==='old');
  // With the reference's other stratum missing here, there is no figure: a missing stratum is not a rate of zero.
  assert.equal(computeRate(old,options(),reference()).rows[0].standardized.value,null);
  const one=computeRate(old,options(),ref([['old',120,4000]]));
  near(one.rows[0].standardized.value,one.rows[0].rate);near(one.rows[1].standardized.value,one.rows[1].rate);
  // The study's own totals by age as the reference: the direct figure over every group is the crude, the ratio 1.
  const own=ref([['young',15,1500],['old',130,2500]],indirect);
  const r=computeRate(records,options(indirect),own);
  near(r.standardizedOverall.value,1);near(r.standardizedOverall.expected,145);
  near(computeRate(records,options(),ref([['young',15,1500],['old',130,2500]])).standardizedOverall.value,36.25);
});

test('a stratum named as a number matches the reference\'s text; spaces are trimmed; capitals are not guessed at',()=>{
  const numbered=records.map(r=>({...r,properties:{...r.properties,age:r.properties.age==='young'?0:65}}));
  near(computeRate(numbered,options(),ref([['0',30,6000],['65',120,4000]])).rows[0].standardized.value,22);
  const spaced=records.map(r=>({...r,properties:{...r.properties,age:` ${r.properties.age} `}}));
  near(computeRate(spaced,options(),reference()).rows[0].standardized.value,22);
  const capital=records.map(r=>r.id==='a1'?{...r,properties:{...r.properties,age:'Young'}}:r);
  assert.match(computeRate(capital,options(),reference()).rows[0].standardized.reason,/reference has no "Young" stratum/);
});

test('an area below the minimum, or with events and no people, has no standardized figure and says why',()=>{
  const small=computeRate(records,options({minimumDenominator:2001}),reference());
  assert.equal(small.rows[0].standardized.value,null);assert.match(small.rows[0].standardized.reason,/below the stated minimum of 2001/);
  const empty=computeRate([...records,record('c','C','old',3,0)],options(),reference());
  assert.equal(empty.rows[2].standardized.value,null);assert.match(empty.rows[2].standardized.reason,/No denominator/);
  assert.equal(empty.standardizedOverall.value,null);assert.match(empty.standardizedOverall.reason,/C has events and no population/);
});

test('events that are not whole have a ratio but no exact interval, and say why; a reference of no people weights nothing',()=>{
  const weighted=records.map(r=>r.id==='a1'?{...r,properties:{...r.properties,deaths:10.5}}:r);
  const a=computeRate(weighted,options(indirect),reference(indirect)).rows[0].standardized;
  near(a.value,50.5/35);assert.equal(a.lower,undefined);assert.match(a.intervalReason,/not whole numbers/);
  const r=computeRate(records,options(),ref([['young',0,0],['old',0,0]]));
  assert.equal(r.rows[0].standardized.value,null);assert.match(r.rows[0].standardized.reason,/no people to weight by/);
  // In the indirect method, people here in a stratum the reference has no people in.
  const gap=computeRate(records,options(indirect),ref([['young',30,6000],['old',0,0]],indirect));
  assert.match(gap.rows[0].standardized.reason,/no people in "old"/);
});
