import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {caseSeries,caseSeriesFromTable,seriesTable,seriesChart,seriesReceipt} from '../build/case-series.js';
import {reportingCompleteness,registerUnits,completenessSentence} from '../build/reporting-completeness.js';
import {parseCSV} from '../build/input-data.js';
import {dataTable} from '../build/data-table.js';

/** A WEEKLY COUNT THAT DROPS BECAUSE UNITS STOPPED REPORTING (fepi-4, 0.236). Three facilities report weekly counts; the
 *  second week only A reports, so the count falls from 30 to 10 with two of three units silent. A 0 is a report, a
 *  missing row is silence, and completeness is counted against a register (the practitioner, 2026-12-22) or, without
 *  one, against the units seen in the series, said as an upper bound. No count is withheld. */
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const weekly=dataTable(parseCSV('week,facility,cases\n2026-01-05,A,10\n2026-01-05,B,20\n2026-01-05,C,0\n2026-01-12,A,10\n2026-01-19,A,5\n2026-01-19,B,6\n2026-01-19,C,1\n2026-01-19,E,2'),
  {keys:['week','facility'],valueField:'cases'});
const register=dataTable(parseCSV('facility,district\nA,North\nB,North\nC,South\nD,South'),{keys:['facility'],valueField:'district'});
const options={dateField:'week',dateKind:'report',period:'week',unitField:'facility'};

test('each period names the units with a record in it, a count of 0 included, since a 0 is a report',()=>{
  const s=caseSeriesFromTable(weekly,options);
  assert.deepEqual(s.bins.map(b=>b.count),[30,10,14],'the counts are as they were');
  assert.deepEqual(s.reporting.periods.map(p=>p.units),[['A','B','C'],['A'],['A','B','C','E']]);
  assert.equal(s.reporting.unitlessRecords,0);
});

test('without a register, the units seen in the series are expected, and the sentence says it is an upper bound',()=>{
  const s=caseSeriesFromTable(weekly,options);
  const c=reportingCompleteness(s.reporting.periods,{unitField:'facility',unitlessRecords:0});
  assert.equal(c.expectedFrom,'series');assert.equal(c.expectedUnits,4);
  assert.deepEqual(c.periods.map(p=>p.completeness),[75,25,100]);
  assert.deepEqual(c.periods[1].silent,['B','C','E']);
  assert.deepEqual(c.periods.map(p=>p.belowTarget),[true,true,false],'below IDSR\'s 80%');
  assert.match(completenessSentence(c,'week'),/an upper bound/);
});

test('against a register, a unit that never reported is silent, and a unit not in it is named',()=>{
  const s=caseSeriesFromTable(weekly,options);
  const c=reportingCompleteness(s.reporting.periods,{unitField:'facility',unitlessRecords:0,register:{column:'facility',units:registerUnits(register,'facility')}});
  assert.equal(c.expectedFrom,'register');assert.equal(c.expectedUnits,4);
  assert.deepEqual(c.periods.map(p=>p.completeness),[75,25,75]);
  assert.deepEqual(c.periods[2].silent,['D'],'D never reported');
  assert.deepEqual(c.notInRegister,['E']);
  const said=completenessSentence(c,'week');
  assert.match(said,/from 25% to 75% of 4 units the register lists in facility/);
  assert.match(said,/Below the 80% target in 3 of 3: Week beginning 2026-01-05 75% \(silent: D\); Week beginning 2026-01-12 25% \(silent: B, C, D\)/);
  assert.match(said,/1 unit with records is not in the register: E/);
  assert.match(said,/In a list of cases alone/);
  // A target the practitioner sets.
  assert.deepEqual(reportingCompleteness(s.reporting.periods,{unitField:'facility',unitlessRecords:0,target:50,
    register:{column:'facility',units:registerUnits(register,'facility')}}).periods.map(p=>p.belowTarget),[false,true,false]);
  assert.throws(()=>reportingCompleteness(s.reporting.periods,{unitField:'facility',unitlessRecords:0,target:150}),/0 to 100/);
});

test('a register\'s column must exist and name a unit; a record with no unit is counted and said',()=>{
  assert.throws(()=>registerUnits(register,'clinic'),/no "clinic" column/);
  const byValue={kind:'data-table',keys:['district'],valueField:'facility',rowCount:2,missingValueCount:0,
    rows:[{key:{district:'North'},value:'A'},{key:{district:'North'},value:'B'}]};
  assert.deepEqual(registerUnits(byValue,'facility'),['A','B'],'the value column may name the units');
  const points={type:'FeatureCollection',features:[
    {type:'Feature',id:'1',geometry:null,properties:{onset:'2026-01-05',site:'A'}},
    {type:'Feature',id:'2',geometry:null,properties:{onset:'2026-01-06',site:''}}]};
  const s=caseSeries(points,{dateField:'onset',dateKind:'onset',period:'week',unitField:'site'});
  assert.equal(s.total,2);assert.equal(s.reporting.unitlessRecords,1);
  assert.match(completenessSentence(reportingCompleteness(s.reporting.periods,{unitField:'site',unitlessRecords:1}),'week'),/1 record has no site/);
});

test('a cycle has no completeness: every week falls on the same Sunday',()=>{
  assert.equal(caseSeriesFromTable(weekly,{...options,period:'weekday'}).reporting,undefined);
});

test('a run with a register connected: the sentence beside the table, the caption, the receipt and a limitation in Methods',async()=>{
  const w={schema:'fieldwork/workflow/1',name:'Weekly reports',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Weekly counts',keys:weekly.keys,valueField:'cases',data:weekly}},
    {id:'r',type:'table_input',x:0,y:200,params:{label:'Register',keys:register.keys,valueField:'district',data:register}},
    {id:'s',type:'case_series',x:200,y:0,params:{label:'Cases by week',source:'table',...options,registerColumn:'facility'}},
    {id:'o',type:'table_output',x:400,y:0,params:{label:'Table'}}],
    edges:[{id:'a',from:'t',to:'s',port:'cases'},{id:'b',from:'r',to:'s',port:'register'},{id:'c',from:'s',to:'o',port:'table'}]};
  const run=await executeWorkflow(validateWorkflow(w),reason);
  const table=run.tables.s;
  assert.match(table.sentence,/of 4 units the register lists in facility/);
  assert.deepEqual(table.rows.map(r=>r.value),[30,10,14],'no count withheld');
  const receipt=run.receipts.find(x=>x.nodeId==='s');
  assert.match(receipt.facts,/fw:expectedUnitsFrom "register"/);
  assert.match(receipt.facts,/fw:reportedUnitCount "1"\^\^xsd:integer; fw:expectedUnitCount "4"\^\^xsd:integer; fw:completenessPercent "25"\^\^xsd:decimal; fw:belowCompletenessTarget true; fw:silentUnits "B, C, D"/);
  assert.ok(run.machined?.s?.some(n=>n.id==='s:reporting-completeness'&&n.fn==='limitation'));
  // A register connected and its column not chosen: the run says so.
  const unnamed=structuredClone(w);delete unnamed.nodes[2].params.registerColumn;
  await assert.rejects(executeWorkflow(validateWorkflow(unnamed),reason),/register's column naming the units/);
});

test('the chart caption names the periods below the target; without a unit column nothing changes',()=>{
  const s=caseSeriesFromTable(weekly,options);
  s.completeness=reportingCompleteness(s.reporting.periods,{unitField:'facility',unitlessRecords:0});
  assert.match(seriesChart(s).caption,/reporting below 80% in 2 periods: Week beginning 2026-01-05 75%, Week beginning 2026-01-12 25%/);
  assert.match(seriesReceipt({id:'s'},s,'run','t').facts,/fw:expectedUnitsFrom "series"/);
  const plain=caseSeriesFromTable(weekly,{dateField:'week',dateKind:'report',period:'week'});
  assert.equal(plain.reporting,undefined);assert.equal(seriesTable(plain).sentence,undefined);
  assert.doesNotMatch(seriesChart(plain).caption,/reporting below/);
});
