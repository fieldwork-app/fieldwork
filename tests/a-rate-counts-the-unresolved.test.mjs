import test from 'node:test';
import assert from 'node:assert/strict';
import {computeRate,rateTable,rateChart,rateReceipt,validateRateNode,resolvedSentence,fromWideTable} from '../build/rate.js';
import {rateEquationNote} from '../build/equations.js';

/** A CASE FATALITY RATIO MID-OUTBREAK (fepi-3, 0.236). Deaths over every notified case count the still-ill as survivors,
 *  so the ratio falls while a wave grows. Rate names the cases whose outcome is not yet known, and beside the figure over
 *  every case gives the figure among the outcomes known, with the unresolved count. Neither is withheld. */
const options=over=>({numeratorField:'deaths',denominatorField:'cases',groupBy:'district',denominatorUnit:'people',
  rateKind:'proportion',multiplier:100,minimumDenominator:0,numeratorPeriod:'2025',denominatorVintage:'2025',
  unresolvedField:'in hospital',...over});
const record=(id,district,deaths,cases,unresolved)=>({id,properties:{district,deaths,cases,'in hospital':unresolved}});
const near=(a,b,d=1e-3)=>assert.ok(Math.abs(a-b)<d,`${a} is not ${b}`);

test('each group has its figure over every case and among the outcomes known, with the unresolved count',()=>{
  const r=computeRate([record('a','A',30,100,40),record('b','B',10,50,0)],options());
  const [a,b]=r.rows;
  assert.equal(a.rate,30);assert.deepEqual(a.resolved,{unresolved:40,known:60,rate:50});
  assert.equal(b.rate,20);assert.equal(b.resolved.rate,20);
  assert.deepEqual(r.resolvedOverall,{unresolved:40,known:110,rate:40/110*100});
});

test('records of one group add their unresolved; one blank makes the group\'s count unknown, never zero',()=>{
  const r=computeRate([record('a1','A',10,40,10),record('a2','A',20,60,30),record('b','B',10,50,'')],options());
  assert.deepEqual(r.rows[0].resolved,{unresolved:40,known:60,rate:50});
  assert.equal(r.rows[1].rate,20,'the figure over every case stands');
  assert.equal(r.rows[1].resolved.rate,null);assert.match(r.rows[1].resolved.reason,/blank is not read as zero/);
  assert.equal(r.resolvedOverall.rate,null);assert.match(r.resolvedOverall.reason,/Some groups/);
});

test('an unresolved case cannot also be a death, and no outcome known gives no figure: each said, neither refused',()=>{
  const r=computeRate([record('a','A',30,50,25),record('b','B',0,10,10)],options());
  assert.equal(r.rows[0].rate,60);assert.match(r.rows[0].resolved.reason,/cannot also be counted in the numerator/);
  assert.equal(r.rows[1].resolved.rate,null);assert.match(r.rows[1].resolved.reason,/No case has a known outcome/);
});

test('for a proportion only: a ratio naming an unresolved count is refused, at the run and on save',()=>{
  assert.throws(()=>computeRate([record('a','A',3,10,1)],options({rateKind:'ratio'})),/proportion only/);
  assert.throws(()=>validateRateNode({id:'r',type:'rate',params:options({rateKind:'ratio'})}),/proportion only/);
  assert.doesNotThrow(()=>validateRateNode({id:'r',type:'rate',params:options()}));
});

test('with an interval, the figure among the outcomes known has its own, by the same rule',()=>{
  const r=computeRate([record('a','A',30,100,40)],options({interval:true}));
  const f=r.rows[0].resolved;
  // Clopper-Pearson for 30 of 60.
  near(f.lower,36.81,0.01);near(f.upper,63.19,0.01);assert.equal(f.intervalMethod,'exact (Clopper-Pearson)');
});

test('without an unresolved count nothing changes: no figure, no sentence',()=>{
  const r=computeRate([record('a','A',30,100,40)],options({unresolvedField:undefined}));
  assert.equal(r.rows[0].resolved,undefined);assert.equal(r.resolvedOverall,undefined);
  assert.equal(resolvedSentence(r),undefined);assert.equal(rateTable(r).sentence,undefined);
});

test('the table keeps the figure over every case and says both beside it; the chart, receipt and note say them too',()=>{
  const r=computeRate([record('a','A',30,100,40),record('b','B',10,50,0)],options());
  const t=rateTable(r);
  assert.deepEqual(t.rows.map(x=>x.value),[30,20],'the table is the rate as it was');
  assert.equal(t.sentence,'40 of 150 cases have no outcome yet (in hospital). Counted as though none of them will be in deaths, '
    +'26.67 per 100 people; among the 110 whose outcome is known, 36.36 per 100 people. While outcomes are pending, neither is the final figure.');
  assert.match(rateChart(r).caption,/40 of 150 unresolved; among outcomes known, 36\.36 per 100 people/);
  const receipt=rateReceipt({id:'r'},r,'run','src');
  assert.match(receipt.facts,/fw:unresolvedField "in hospital"/);
  assert.match(receipt.facts,/fw:unresolvedCount "40"\^\^xsd:decimal; fw:outcomeKnownCount "60"\^\^xsd:decimal; fw:resolvedRateValue "50"/);
  assert.match(receipt.method,/in hospital counts the cases whose outcome is not yet known/);
  const note=rateEquationNote(r,'r');
  assert.match(note.text,/40 of the 150 cases have no outcome yet \(in hospital\)/);
  assert.match(note.text,/\\frac\{40\}\{150 - 40\}/);
});

test('a wide table must hold the unresolved column it names',()=>{
  const table={kind:'data-table',keys:['district','deaths','cases'],valueField:'in hospital',rows:[{key:{district:'A',deaths:3,cases:10},value:2}],rowCount:1,missingValueCount:0};
  assert.doesNotThrow(()=>fromWideTable(table,['deaths','cases','district','in hospital']));
  assert.throws(()=>fromWideTable(table,['deaths','cases','district','admitted']),/no "admitted" column/);
});
