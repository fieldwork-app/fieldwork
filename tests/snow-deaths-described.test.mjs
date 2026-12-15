import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {snowDeathsExample} from '../build/john-snow.js';

// DEATHS AT EACH ADDRESS, OVERALL AND BY THE NEAREST PUMP ON FOOT (TODO 0.232; the practitioner, 2026-12-15: "can be
// both?", then "Nearest pump by walking distance"). The expected numbers were worked out apart from Fieldwork: numpy on
// examples/john-snow/points.json, and for the nearest pump networkx's Dijkstra over examples/john-snow/network.json with
// WGS84 geodesics for the two straight legs (address to its nearest junction, the pump's junction to the pump), the
// three legs Measure distance sums. Sample standard deviation; quartiles by numpy's default, R's type 7. Every address
// in the file has at least one death, so these describe stricken houses, not each house's risk.
const at=(table,{column,group,by,statistic})=>table.rows.find(r=>r.key.column===column&&(by?r.key[by]===group:true)
  &&r.key.statistic===statistic)?.value;
const close=(a,b,what,tol=5e-4)=>assert.ok(a!==undefined&&Math.abs(a-b)<tol,`${what}: ${a}, expected ${b}`);
// The study area's contract confirmed, as tests/catchments.test.mjs confirms it.
const ready=async()=>[{subject:'urn:fieldwork:area:study',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];
let run;
const tableOf=async id=>{
  run??=await executeWorkflow(validateWorkflow(JSON.parse(JSON.stringify(snowDeathsExample()))),ready);
  const table=run.outputs.find(o=>o.nodeId===id);
  assert.ok(table?.rows,`${id} made a table`);
  return table;
};

test('deaths at each address: 250 addresses, 489 deaths, 1 to 15 each', async () => {
  const t=await tableOf('describe-deaths-table');
  const s=statistic=>at(t,{column:'DEATHS',statistic});
  assert.equal(s('n'),250);
  close(s('mean'),1.956,'mean');close(s('standard deviation'),1.5735,'sd');
  for(const [statistic,v] of [['median',1],['lower quartile',1],['upper quartile',2],['minimum',1],['maximum',15]])close(s(statistic),v,statistic);
});

test('by the nearest pump on foot: Broadwick Street 175 addresses and 370 deaths, as networkx gives them', async () => {
  const t=await tableOf('describe-by-pump-table');
  const by='nearest_name';
  for(const [group,[n,mean,median,min,max,walk]] of Object.entries({
    'Broadwick Street':[175,2.1143,1,1,15,185.4],'Kingly Street':[44,1.8409,1.5,1,8,147.5],
    'Bridle Lane':[29,1.2414,1,1,4,282.9],'Warwick Street':[2,1,1,1,1,236.5]})){
    const s=(column,statistic)=>at(t,{column,group,by,statistic});
    assert.equal(s('point_DEATHS','n'),n,`${group} n`);
    close(s('point_DEATHS','mean'),mean,`${group} mean`);close(s('point_DEATHS','median'),median,`${group} median`);
    close(s('point_DEATHS','minimum'),min,`${group} minimum`);close(s('point_DEATHS','maximum'),max,`${group} maximum`);
    close(s('distance','median'),walk,`${group} median walk`,0.5);
  }
  for(const none of ['Rupert Street','Ramillies Place'])
    assert.equal(at(t,{column:'point_DEATHS',group:none,by,statistic:'n'}),undefined,`${none} is nearest no address on foot`);
});
