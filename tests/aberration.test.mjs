import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {detect,detectSettings} from '../build/aberration.js';

/** UNUSUAL COUNTS AGAINST R's surveillance PACKAGE (2026-11-21). A 40-day series with five days of excess (days 25 to 29),
 *  run through earsC and algo.cusum; their thresholds and signals kept in the fixture, so the agreement holds without R. */
const R=JSON.parse(readFileSync(new URL('./fixtures/aberration-r-surveillance.json',import.meta.url),'utf8'));
const x=R.series;
for(const [method,first] of [['C1',7],['C2',9]]){
  test(`EARS ${method}: R's thresholds to 1e-7 and its signals, period by period`,()=>{
    const ours=detect(x,{method:`ears-${method.toLowerCase()}`}).slice(first);
    assert.equal(ours.length,R[method].upper.length);
    ours.forEach((o,i)=>{assert.ok(Math.abs(o.threshold-R[method].upper[i])<1e-7,`day ${o.index}`);assert.equal(o.signal,!!R[method].alarm[i],`day ${o.index}`);});
    assert.ok(detect(x,{method:`ears-${method.toLowerCase()}`}).slice(0,first).every(o=>o.signal===null));
  });
}
test("EARS C3 by Hutwagner's definition: the day itself counts, so it signals on the outbreak's first day where R's bound does not",()=>{
  const ours=detect(x,{method:'ears-c3'}).slice(11);
  const differ=ours.filter((o,i)=>o.signal!==!!R.C3.alarm[i]).map(o=>o.index);
  assert.deepEqual(differ,[25]);
  assert.deepEqual(ours.filter(o=>o.signal).map(o=>o.index),[25,26,27,28,29]);
});
test("CUSUM: R's sums, bounds and signals",()=>{
  const ours=detect(x,{method:'cusum',baselinePeriods:7}).slice(7);
  ours.forEach((o,i)=>{assert.ok(Math.abs(o.statistic-R.cusum.cusum[i])<1e-12);assert.equal(o.threshold,R.cusum.upper[i]);assert.equal(o.signal,!!R.cusum.alarm[i]);});
  // RESET, after each signal, signals again only when the excess continues.
  assert.ok(detect(x,{method:'cusum',baselinePeriods:7,reset:true}).filter(o=>o.signal).length<ours.filter(o=>o.signal).length);
});
test('EWMA by its formula: the smoothed level, the widening limit, and the outbreak signalled',()=>{
  const rows=detect(x,{method:'ewma',baselinePeriods:7,lambda:0.3,L:3});
  const b=x.slice(0,7),m=b.reduce((a,c)=>a+c,0)/7,s=Math.sqrt(b.reduce((a,c)=>a+(c-m)**2,0)/6);
  let Z=m;
  rows.slice(7).forEach((o,j)=>{Z=0.3*x[o.index]+0.7*Z;const lim=m+3*s*Math.sqrt(0.3/1.7*(1-0.7**(2*(j+1))));
    assert.ok(Math.abs(o.statistic-Z)<1e-12&&Math.abs(o.threshold-lim)<1e-12);});
  assert.ok(rows.filter(o=>o.signal).every(o=>o.index>=25));
  assert.ok(rows.some(o=>o.signal&&o.index<=27));
});
test('settings and series refused in words (the kernel\'s codes, said by the host)',()=>{
  assert.throws(()=>detectSettings({method:'ears-c1',baseline:2}),/3 periods or more/);
  assert.throws(()=>detect([1,2,3],{method:'cusum',baselinePeriods:7}),/leaves none to watch/);
  assert.throws(()=>detect([0,0,0,0,0,0,0,1],{method:'cusum'}),/mean is 0/);
  assert.throws(()=>detect([1,-1,2],{method:'ears-c1'}),/0 or more/);
});

test("each method states its decision limit on the statistic's own scale",()=>{
  const at=(s)=>detect(x,s).find(r=>r.limit!==null);
  assert.ok(Math.abs(at({method:'ears-c1'}).limit-3.0902)<1e-3);
  assert.ok(Math.abs(at({method:'ears-c3'}).limit-1.95996)<1e-3);
  assert.equal(at({method:'cusum',baselinePeriods:7}).limit,2.26);
  const e=detect(x,{method:'ewma',baselinePeriods:7}).filter(r=>r.limit!==null);
  assert.ok(e.every(r=>r.limit===r.threshold)&&e[0].limit<e.at(-1).limit,'EWMA\'s limit widens');
});

/** A TABLE'S OWN "measure" COLUMN IS KEPT (an outside review of 0.212.0, 2026-12-03). Counts for North and South in a
 *  grouping column named `measure` came out under identical keys: the output's own `measure` column overwrote the
 *  table's, so the two series could not be told apart. The output's column is named apart where the name is taken. */
test('a grouping column named measure keeps its series apart',async()=>{
  const {detectTable,detectMeasureColumn}=await import('../build/aberration.js');
  const days=Array.from({length:30},(_,i)=>String(i+1).padStart(2,'0'));
  const rows=days.flatMap((d,i)=>[{key:{day:d,measure:'North'},value:3+(i%3)},{key:{day:d,measure:'South'},value:10+(i%4)}]);
  const table={kind:'data-table',keys:['day','measure'],valueField:'cases',rows,rowCount:rows.length,missingValueCount:0};
  const s={...detectSettings({method:'ears-c1'}),timeField:'day',groupField:'measure'};
  const found=detectTable(table,s);
  const column=detectMeasureColumn(s);
  assert.notEqual(column,'measure');
  assert.deepEqual(found.table.keys,['day','measure',column]);
  const keys=found.table.rows.map(r=>JSON.stringify(r.key));
  assert.equal(new Set(keys).size,keys.length,'every row has its own key');
  assert.deepEqual([...new Set(found.table.rows.map(r=>r.key.measure))].sort(),['North','South']);
  assert.equal(found.table.rows.find(r=>r.key.day==='01'&&r.key.measure==='South'&&r.key[column]==='observed').value,10);
  // Where the name is free the column is still `measure`, as every saved workflow has it.
  assert.equal(detectMeasureColumn({timeField:'day',groupField:'district'}),'measure');
});
