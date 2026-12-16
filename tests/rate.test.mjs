import test from 'node:test';
import assert from 'node:assert/strict';
import {Store,Parser} from 'n3';
import {computeRate,rateTable,rateChart,rateReceipt} from '../build/rate.js';
import {proportionIntervalMethod} from '../build/diagnostic-accuracy.js';
import {validateGraph} from '../scripts/validate-ontology.mjs';

const record=(id,properties)=>({id,properties});
const houses=[
  record('h1',{deaths:3,any_death:1,houses:1,distance:10}),
  record('h2',{deaths:1,any_death:1,houses:1,distance:40}),
  record('h3',{deaths:0,any_death:0,houses:1,distance:45}),
  record('h4',{deaths:2,any_death:1,houses:1,distance:120}),
  record('h5',{deaths:0,any_death:0,houses:1,distance:130}),
];
const base={numeratorField:'deaths',denominatorField:'houses',denominatorUnit:'houses',rateKind:'ratio',
  multiplier:100,minimumDenominator:1,numeratorPeriod:'1854 outbreak',denominatorVintage:'1855 map'};

test('a rate states what its denominator counts, and refuses without it', () => {
  assert.throws(()=>computeRate(houses,{...base,denominatorUnit:'units'}),/deaths per house is not a mortality rate/);
  assert.throws(()=>computeRate(houses,{...base,numeratorField:''}),/what is being counted/);
  assert.throws(()=>computeRate(houses,{...base,denominatorField:''}),/population at risk/);
  assert.throws(()=>computeRate(houses,{...base,numeratorPeriod:' '}),/period the numerator covers/);
  assert.throws(()=>computeRate(houses,{...base,denominatorVintage:''}),/vintage of the denominator/);
  assert.throws(()=>computeRate(houses,{...base,rateKind:'percentage'}),/proportion.*or a ratio/s);
});

test('a proportion may not exceed one; the same data as a ratio may', () => {
  // Three deaths in one house is more than one death per house, which is a ratio, not a proportion.
  assert.throws(()=>computeRate(houses,{...base,rateKind:'proportion'}),
    /A proportion cannot exceed one|do not describe the same thing/);
  const ratio=computeRate(houses,base);
  assert.equal(ratio.overall,120);   // 6 deaths in 5 houses, per 100 houses
  const share=computeRate(houses,{...base,numeratorField:'any_death',rateKind:'proportion'});
  assert.equal(share.overall,60);    // 3 of 5 houses had a death
});

test('banding groups a numeric attribute and keeps the order of the bands', () => {
  const banded=computeRate(houses,{...base,groupBy:'distance',bandWidth:50});
  assert.deepEqual(banded.rows.map(r=>[r.label,r.numerator,r.denominator]),
    [['0–50',4,3],['100–150',2,2]]);
  assert.ok(Math.abs(banded.rows[0].rate-400/3)<1e-9,String(banded.rows[0].rate));
});

test('a denominator of zero or below the stated minimum yields counts and no rate', () => {
  const sparse=[...houses,record('h6',{deaths:1,houses:0,distance:300})];
  const result=computeRate(sparse,{...base,groupBy:'distance',bandWidth:50});
  const empty=result.rows.find(r=>r.denominator===0);
  assert.equal(empty.rate,null);
  assert.match(empty.reason,/not a rate/);
  const guarded=computeRate(houses,{...base,groupBy:'distance',bandWidth:50,minimumDenominator:3});
  const suppressed=guarded.rows.find(r=>r.denominator<3);
  assert.equal(suppressed.rate,null);
  assert.match(suppressed.reason,/below the stated minimum/);
  assert.equal(suppressed.numerator,2);   // the counts are still reported
  assert.equal(guarded.suppressed,1);
});

test('a value that is not a number is refused rather than treated as zero', () => {
  assert.throws(()=>computeRate([record('x',{deaths:'',houses:1})],base),/no numeric "deaths"/);
  assert.throws(()=>computeRate([record('x',{deaths:1,houses:'many'})],base),/no numeric "houses"/);
  assert.throws(()=>computeRate([record('x',{deaths:-1,houses:1})],base),/negative count/);
});

test('numerator and denominator vintages are compared, not assumed to match', () => {
  assert.equal(computeRate(houses,base).vintagesAgree,false);
  assert.equal(computeRate(houses,{...base,denominatorVintage:'1854 outbreak'}).vintagesAgree,true);
  assert.match(rateChart(computeRate(houses,base)).caption,/different vintages/);
});

test('the result is a table and a chart, and its receipt conforms', async () => {
  const result=computeRate(houses,{...base,groupBy:'distance',bandWidth:50});
  const table=rateTable(result);
  // Named by what it was grouped by (2026-12-08): distance in bands of 50 m.
  assert.deepEqual(table.keys,['distance band']);
  assert.equal(table.valueField,'per 100 houses');
  assert.equal(rateChart(result).bins.length,2);
  const facts=rateReceipt({id:'rate'},result,'r1','source').facts;
  const report=await validateGraph(new Store(new Parser().parse(facts)));
  assert.equal(report.conforms,true,report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
  assert.match(facts,/fw:denominatorUnit "houses"/);
  assert.match(facts,/fw:rateKind "ratio"/);
  assert.match(facts,/fw:vintagesAgree false/);
  assert.match(facts,/fw:numeratorPeriod "1854 outbreak"/);
  // A receipt that does not say what the denominator counts must not conform.
  assert.equal((await validateGraph(new Store(new Parser().parse(facts.replace(/fw:denominatorUnit "houses"; /g,''))))).conforms,false);
});

/** VINTAGES COMPARED ON THE YEAR (experiment 230, 2026-11-24). The comparison was `numeratorPeriod ===
 *  denominatorVintage` as text, so a census stated at one precision and cases stated at another were reported as two
 *  vintages for one year. Census tables holds four precisions, which is where this was noticed. */
const dated=(numeratorPeriod,denominatorVintage)=>computeRate(houses,{...base,numeratorPeriod,denominatorVintage});

test('THE DEFECT: a denominator of 2022-08 and a numerator of 2022 are one year, not two vintages',()=>{
  const r=dated('2022','2022-08');   // cases of 2022, Rwanda's census of August 2022
  assert.equal(r.vintagesAgree,true);
  assert.equal(r.vintageGap,0);
  assert.doesNotMatch(rateChart(r).caption,/vintage/,'nothing to say, so nothing said');
});

test('a gap is reported with its size, because one year and forty-one are different findings',()=>{
  const near=dated('2025','2022');
  assert.equal(near.vintagesAgree,false);
  assert.equal(near.vintageGap,3);
  assert.match(rateChart(near).caption,/vintages 3 years apart/);
  // DR Congo's census is of 1984 and the population rasters are of 2025.
  const far=dated('2025','1984-07-01');
  assert.equal(far.vintageGap,41);
  assert.match(rateChart(far).caption,/vintages 41 years apart/);
  assert.match(rateChart(dated('2023','2022')).caption,/vintages 1 year apart/,'one year, singular');
});

test('periods no year can be read from keep the comparison they had',()=>{
  // NOT A REGRESSION. Someone who typed the same words in both fields meant them to agree, and did agree before the
  // year comparison existed; failing to read a year out of either is no reason to start contradicting them.
  assert.equal(dated('1854 outbreak','1854 outbreak').vintagesAgree,true);
  assert.equal(dated('1854 outbreak','1855 map').vintagesAgree,false);
  assert.equal(dated('1854 outbreak','1855 map').vintageGap,null,'no readable years, so no distance');
  assert.match(rateChart(dated('1854 outbreak','1855 map')).caption,/different vintages/,
    'said without a size, because the size is unknown');
});

test('the receipt carries the gap where there is one, and omits it where there is none',()=>{
  assert.match(rateReceipt({id:'rate'},dated('2025','2022'),'r1','source').facts,/fw:vintageGapYears "3"/);
  assert.doesNotMatch(rateReceipt({id:'rate'},dated('1854 outbreak','1855 map'),'r1','source').facts,/fw:vintageGapYears/);
});

/** NO OVERALL WHERE A GROUP HAS CASES AND NO POPULATION (an outside review of 0.212.0, 2026-12-03). Group A has 8 cases of
 *  10 people, group B 5 cases and a population of 0. B's rate was blank, but its 5 cases were still added to the total
 *  and the Methods note said 13 of 10, "130 per 100 people", a proportion above one. The overall is withheld, the group
 *  that causes it named, and the note says so instead of an equation. */
test('a group with cases and no population withholds the overall, and the note says which group',async()=>{
  const {rateEquationNote}=await import('../build/equations.js');
  const records=[{id:'a',properties:{group:'A',cases:8,people:10}},{id:'b',properties:{group:'B',cases:5,people:0}}];
  const result=computeRate(records,{numeratorField:'cases',denominatorField:'people',groupBy:'group',denominatorUnit:'people',
    rateKind:'proportion',multiplier:100,minimumDenominator:0,numeratorPeriod:'2024',denominatorVintage:'2024'});
  assert.equal(result.rows.find(r=>r.group==='A').rate,80);
  assert.equal(result.rows.find(r=>r.group==='B').rate,null);
  assert.equal(result.overall,null);
  assert.match(result.overallWithheld,/B/);
  const note=rateEquationNote(result,'rate');
  assert.ok(note,'the note says why there is no overall, rather than saying nothing');
  assert.doesNotMatch(note.text,/130/);
  assert.match(note.text,/B/);
  // A group with no cases and no population adds nothing to either total, so the overall stands.
  const quiet=computeRate([...records.slice(0,1),{id:'c',properties:{group:'C',cases:0,people:0}}],{numeratorField:'cases',
    denominatorField:'people',groupBy:'group',denominatorUnit:'people',rateKind:'proportion',multiplier:100,minimumDenominator:0,
    numeratorPeriod:'2024',denominatorVintage:'2024'});
  assert.equal(quiet.overall,80);
});

/** EVERY OBSERVATION IN ONE CATEGORY IS NOT WILSON'S INTERVAL (PR #60 review, 2026-12-16). From 300 the kernel's
 *  interval is Wilson's, except where the category holds every observation: there it keeps the reference program's
 *  convention and reports 100% to 100%, while Wilson's own lower bound at 300 of 300 is 0.987357. Shown as "Wilson
 *  score · z = 1.96" beside "at the exact quantile: 0.99 to 1.00", the two read as a rounding difference rather than
 *  as two different rules. The number stays, because the lab checked it; the method says which rule it followed. */
test('the method names the convention where a category holds every observation',()=>{
  assert.equal(proportionIntervalMethod(300,300),'all observations (100% by convention)');
  assert.equal(proportionIntervalMethod(300,299),'Wilson score');
  assert.equal(proportionIntervalMethod(100,100),'exact (Clopper-Pearson)');
});
