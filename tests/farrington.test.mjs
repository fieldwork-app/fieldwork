import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {farrington,historicalLimits,NOUFAILY_SETTINGS,tTwoSided,negativeBinomialQuantile,logGamma,normalQ} from '../build/farrington.js';

/** FARRINGTON FLEXIBLE AND HISTORICAL LIMITS AGAINST R (0.212 item 4). The reference is R's surveillance 1.25.0 on a
 *  simulated weekly series of seven years with a seeded outbreak (tests/fixtures/farrington-reference.json, made by
 *  scripts/farrington-reference.R): farringtonFlexible with its defaults, with Noufaily's settings, and algo.cdc. */
const R=JSON.parse(readFileSync(new URL('./fixtures/farrington-reference.json',import.meta.url),'utf8'));
const close=(a,b,rel,what)=>{if(a===null||b===null||b===undefined){assert.equal(a,b??null,what);return;}
  assert.ok(Math.abs(a-b)<=rel*Math.max(Math.abs(b),1e-12),`${what}: ${a} against R's ${b}`);};

test('the helpers agree with R (each value printed by R 4, 2026-12-02)',()=>{
  close(normalQ(0.95),1.6448536269514715,1e-15,'qnorm');
  close(normalQ(0.9875),2.2414027276049464,1e-14,'qnorm');
  close(logGamma(10.5),13.940625219403763,1e-14,'lgamma');
  close(tTwoSided(-2.1,30),0.044242471262323529,1e-10,'pt');
  assert.equal(negativeBinomialQuantile(0.95,4.2,0.3),21);
});

for(const [name,settings] of [['delta',{}],['noufaily',NOUFAILY_SETTINGS]])
  test(`Farrington flexible, ${name}: upper limits, expected counts and alarms as R's`,()=>{
    const rows=farrington(R.observed,settings),ref=R[name];
    R.range.forEach((k,j)=>{const r=rows[k-1];
      close(r.upper,ref.upper[j],1e-7,`week ${k} upper`);
      close(r.expected,ref.expected[j],1e-7,`week ${k} expected`);
      close(r.phi,ref.phi[j],1e-7,`week ${k} phi`);
      assert.equal(r.signal?1:0,ref.alarm[j]??0,`week ${k} alarm`);});
  });

test('historical limits: the four-week count, its limit and alarms as R\'s algo.cdc',()=>{
  const rows=historicalLimits(R.observed);
  R.range.forEach((k,j)=>{const r=rows[k-1];
    close(r.count,R.cdc.aggr[j],0,`week ${k} count`);close(r.upper,R.cdc.upper[j],1e-12,`week ${k} upper`);
    assert.equal(r.signal?1:0,R.cdc.alarm[j],`week ${k} alarm`);});
});

test('in Detect unusual counts, the seasonal methods give R\'s signals, period by period, and are refused where they cannot apply',async()=>{
  const {detect,detectTable,detectSettings}=await import('../build/aberration.js');
  for(const [method,ref] of [['farrington',R.delta.alarm],['farrington-noufaily',R.noufaily.alarm],['historical-limits',R.cdc.alarm]]){
    const rows=detect(R.observed,{method});
    assert.deepEqual(R.range.map(k=>rows[k-1].signal?1:0),ref.map(a=>a??0),method);
    assert.equal(rows[0].signal,null,`${method}: nothing watched before enough years`);
  }
  const table={kind:'data-table',keys:['week'],valueField:'cases',rowCount:R.observed.length,missingValueCount:0,
    rows:R.observed.map((v,i)=>({key:{week:String(i+1)},value:v}))};
  const found=detectTable(table,{method:'farrington',timeField:'week'});
  assert.equal(found.series[0].signals.length,R.delta.alarm.filter(a=>a===1).length);
  assert.throws(()=>detectSettings({method:'historical-limits',periodsPerYear:12}),/weekly counts: 52/);
  assert.throws(()=>detectSettings({method:'farrington',window:30}),/less than half a year/);
});
