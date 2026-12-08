import test from 'node:test';
import assert from 'node:assert/strict';
import {computeRate,rateTable,rateChart,rateReceipt,validateRateNode} from '../build/rate.js';

/** AN INTERVAL FOR A PROPORTION (0.220; experiment 245's gap: "an exact (Clopper-Pearson) or Wilson interval for a
 *  proportion"). The kernel's interval for a frequency: exact below a denominator of 300, Wilson from 300, at 95%.
 *  The expected limits are Clopper-Pearson's and Wilson's published values for these counts. */
const options=over=>({numeratorField:'resistant',denominatorField:'tested',groupBy:'study',denominatorUnit:'people',
  rateKind:'proportion',multiplier:100,minimumDenominator:0,numeratorPeriod:'2019',denominatorVintage:'2019',interval:true,...over});
const records=[
  {id:'a',properties:{study:'A',resistant:5,tested:40}},
  {id:'b',properties:{study:'B',resistant:150,tested:1000}},
  {id:'c',properties:{study:'C',resistant:0,tested:20}}];
const near=(a,b,d=1e-3)=>assert.ok(Math.abs(a-b)<d,`${a} is not ${b}`);

test('each group\'s proportion carries its 95% interval, exact below 300 and Wilson from 300, on the rate\'s scale',()=>{
  const r=computeRate(records,options());
  const [a,b,c]=r.rows;
  near(a.lower,4.186);near(a.upper,26.803);assert.equal(a.intervalMethod,'exact (Clopper-Pearson)');
  near(b.lower,12.921);near(b.upper,17.347);assert.equal(b.intervalMethod,'Wilson score');
  assert.equal(c.lower,0);near(c.upper,16.843);
});

test('no interval where none was asked, where there is no rate, or where the counts are not whole',()=>{
  assert.equal(computeRate(records,options({interval:undefined})).rows[0].lower,undefined);
  const few=computeRate(records,options({minimumDenominator:50})).rows[0];
  assert.equal(few.rate,null);assert.equal(few.lower,undefined);
  const part=computeRate([{id:'x',properties:{study:'X',resistant:2.5,tested:40}}],options()).rows[0];
  assert.equal(part.lower,undefined);assert.match(part.intervalReason,/whole/);
});

test('an interval is for a proportion: asked of a ratio, it is refused',()=>{
  assert.throws(()=>computeRate(records,options({rateKind:'ratio'})),/proportion/);
  assert.throws(()=>validateRateNode({id:'r',type:'rate',params:options({rateKind:'ratio'})}),/proportion/);
});

test('with an interval the table is one row per group and statistic, its interval declared; without, as it was',()=>{
  const t=rateTable(computeRate(records,options()));
  assert.deepEqual(t.keys,['group','statistic']);
  assert.deepEqual(t.interval,{column:'statistic',estimate:'per 100 people',lower:'lower 95%',upper:'upper 95%',level:95,ratio:false});
  assert.deepEqual(t.rows.filter(r=>r.key.group==='A').map(r=>r.key.statistic),['per 100 people','lower 95%','upper 95%']);
  const plain=rateTable(computeRate(records,options({interval:undefined})));
  assert.deepEqual(plain.keys,['group']);assert.equal(plain.interval,undefined);
});

test('its chart draws each estimate with its interval, and its receipt records the limits and the method',()=>{
  const r=computeRate(records,options());
  const chart=rateChart(r);
  assert.deepEqual(chart.interval,{estimate:'per 100 people',level:95,ratio:false});
  near(chart.bins[0].lower,4.186);near(chart.bins[0].upper,26.803);
  const facts=rateReceipt({id:'r'},r,'run','src').facts;
  assert.match(facts,/fw:intervalLower "4\.18/);assert.match(facts,/fw:intervalMethod "Wilson score"/);
  assert.match(facts,/fw:intervalLevel "95"/);
});
