import test from 'node:test';
import assert from 'node:assert/strict';
import {timeToEvent,timeToEventTable,timeToEventWords,timeToEventReceipt,dayOf,validateTimeToEvent} from '../build/time-to-event.js';

/** TIME TO EVENT (data-1, 0.237; experiment 265). The expected values are worked by hand from the Kaplan–Meier product,
 *  Greenwood's sum and the two-group log-rank statistic, written out here, not read back from the kernel. */
const near=(a,b,d=1e-9)=>assert.ok(Math.abs(a-b)<d,`${a} is not ${b}`);
const day=n=>new Date(Date.UTC(2015,4,1+n)).toISOString().slice(0,10);
const table=subjects=>({kind:'data-table',keys:['id','start','end','outcome'],valueField:'group',
  rows:subjects.map((s,i)=>({key:{id:String(i+1),start:s.start??day(0),end:s.end??'',outcome:s.outcome??''},value:s.group??''})),
  rowCount:subjects.length,missingValueCount:0});
const base={startField:'start',endField:'end',eventField:'outcome',eventValues:['died']};
// Days 2 died, 3 died, 3 recovered, 5 died, 8 recovered.
const five=[[2,'died'],[3,'died'],[3,'recovered'],[5,'died'],[8,'recovered']].map(([d,o])=>({end:day(d),outcome:o}));

test('the curve steps down only on event days, and counts events before censorings on the same day',()=>{
  const r=timeToEvent(table(five),{...base,riskAtDays:[4,9]});
  const g=r.groups[0];
  assert.deepEqual(g.curve.map(c=>[c.day,c.atRisk,c.events,c.censored]),[[2,5,1,0],[3,4,1,1],[5,2,1,0],[8,1,0,1]]);
  [0.8,0.6,0.3,0.3].forEach((s,i)=>near(g.curve[i].survival,s));
  assert.equal(g.median,5);assert.equal(g.personDays,21);assert.equal(g.events,3);
  near(g.risks[0].risk,0.4);
  assert.equal(g.risks[1].risk,null);assert.match(g.risks[1].reason,/followed 9 days/);
});

test('the interval is the exponential Greenwood interval',()=>{
  const g=timeToEvent(table(five),base).groups[0],s=0.6,v=(1/20+1/12)/Math.log(s)**2,z=1.959963984540054;
  near(g.curve[1].lower,s**Math.exp(z*Math.sqrt(v)),1e-12);near(g.curve[1].upper,s**Math.exp(-z*Math.sqrt(v)),1e-12);
});

test('a subject that cannot be timed is left out and counted by its reason, never refused',()=>{
  const r=timeToEvent(table([...five,{start:''},{start:'May 1'},{outcome:'died'},{end:'soon'},{outcome:'recovered'},{start:day(4),end:day(1)}]),base);
  assert.deepEqual(r.leftOut,{'no start':1,'start not a date':1,'event without an end date':1,'end not a date':1,
    'no end and no follow-up date':1,'ends before it starts':1});
  assert.equal(r.groups[0].subjects,5);assert.equal(r.subjects,11);
  assert.match(timeToEventWords(r).at(-1),/^6 of 11 left out/);
});

test('without an end date, a subject without the event is followed to the date follow-up ends',()=>{
  const r=timeToEvent(table([{end:day(2),outcome:'died'},{outcome:'recovered'}]),{...base,followUpEnds:day(10)});
  assert.deepEqual(r.groups[0].curve.map(c=>[c.day,c.censored]),[[2,0],[10,1]]);
});

test('the log-rank test between two groups matches the statistic worked by hand',()=>{
  const subjects=[...five.map(s=>({...s,group:'A'})),
    ...[[1,'died'],[1,'died'],[4,'recovered'],[6,'died']].map(([d,o])=>({end:day(d),outcome:o,group:'B'}))];
  const r=timeToEvent(table(subjects),{...base,groupBy:'group'});
  assert.deepEqual(r.groups.map(g=>g.name),['A','B']);
  // Pooled event days: 1 (d=2,n=9,nA=5), 2 (1,7,5), 3 (1,6,4), 5 (1,3,2), 6 (1,2,1).
  let O=0,E=0,V=0;
  for(const [d,n,nA,dA] of [[2,9,5,0],[1,7,5,1],[1,6,4,1],[1,3,2,1],[1,2,1,0]]){O+=dA;E+=d*nA/n;V+=n>1?d*(nA/n)*(1-nA/n)*(n-d)/(n-1):0;}
  near(r.logRank.chiSquare,(O-E)**2/V,1e-9);assert.equal(r.logRank.degreesOfFreedom,1);
  assert.ok(r.logRank.p>0&&r.logRank.p<1);
});

test('a subject with no group value is its own group, named for the column',()=>{
  const r=timeToEvent(table([{end:day(2),outcome:'died',group:'A'},{end:day(3),outcome:'died'}]),{...base,groupBy:'group'});
  assert.deepEqual(r.groups.map(g=>g.name),['A','No group']);
});

test('the table reads one row per group and day; the receipt names every measure it reports',()=>{
  const r=timeToEvent(table(five),{...base,riskAtDays:[4]});
  const t=timeToEventTable(r);
  assert.equal(t.rows.length,5*7);
  assert.deepEqual(t.rows.filter(r=>r.key.day==='0').map(r=>[r.key.measure,r.value]).slice(0,4),[['at risk',5],['events',0],['censored',0],['survival',1]]);assert.deepEqual(t.wide,{measureKey:'measure',subjectKeys:['day']});
  const receipt=timeToEventReceipt({id:'n1'},r,'run1','n0');
  for(const term of ['fw:TimeToEventEstimation','fw:medianDays "5"','fw:personDays "21"','fw:riskAtDay','fw:intervalMethod "exponential Greenwood"'])
    assert.ok(receipt.facts.includes(term),term);
  assert.match(receipt.method,/events are counted before censorings/);
});

test('dates keep their time of day and impossible dates are not dates',()=>{
  assert.equal(dayOf('2015-05-20T13:00:00'),dayOf('2015-05-20'));assert.equal(dayOf('2015-02-30'),undefined);
  assert.throws(()=>validateTimeToEvent({startField:'s',eventField:'e',eventValues:['x']}),/follow-up/);
});

test('a curve at exactly one half is at one half: rounding does not move the median a day later',()=>{
  // Found 2026-12-26 by searching, after lab check 98: 12 subjects whose survival on day 3 is exactly 1/2
  // (10/12 · 9/10 · 7/9 · 6/7), held as 0.5000000000000001, so the median was day 4.
  const subjects=[[1,1],[0,1],[8,0],[4,1],[2,1],[5,1],[3,1],[8,1],[11,0],[7,0],[0,1],[2,1]]
    .map(([d,e])=>({end:day(d),outcome:e?'died':'recovered'}));
  const g=timeToEvent(table(subjects),base).groups[0];
  assert.ok(g.curve.find(r=>r.day===3).survival>0.5,'the curve holds a little over one half, as floating point does');
  assert.equal(g.median,3);
});
