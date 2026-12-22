import test from 'node:test';
import assert from 'node:assert/strict';
import {latestPeriodDeclaredFor} from '../build/study-design.js';
import {caseSeries,seriesChart,seriesTable} from '../build/case-series.js';

/** S4, WHETHER THE LATEST PERIOD IS COMPLETE (0.234 item 4, the reach audit's sharpest single opportunity).
 *
 *  An incomplete last bar reads as a decline. Study design asks it -- "Is the latest period complete, given reporting
 *  delay?" -- and until this was written `case_series` could not see the answer: it had no `design` port and called
 *  nothing, so a practitioner who had answered S4.2 still got a curve whose final bar looked like a fall in cases.
 *
 *  Read through `designFor`, the same walk `shape_table_as_network`'s counting question uses, which is the mechanism
 *  `docs/directions.json` settled on 2026-10-28: an edge wins, otherwise walk upstream, and refuse two DIFFERENT
 *  answers.
 *
 *  S4 IS NOT GATED BY THE DESIGN. Surveillance left the list of designs on 2026-11-01 -- "surveillance will be in
 *  stage 2 as a source" -- so S1 to S11 are asked under any design whose source answer (SRC) is a surveillance
 *  system. The helper therefore asks `designQuestions` whether S4 was put at all, rather than re-deciding it, because
 *  a stale answer must not outlive the source that brought the question.
 *
 *  Nothing here refuses anything: an incomplete period is said, never dropped (`diagnose-never-refuse-data`), and no
 *  nowcast is invented, because no method for one has been decided (`no-limits-without-decision`). */

const SURVEILLANCE={option:'SRC.1'};
const design=(answers,overrides={})=>({id:'design',type:'study_design',
  params:{label:'Study design',design:'case-series',period:'2026',unitOfAnalysis:'case',note:'',answers,...overrides}});
const series=()=>({id:'series',type:'case_series',
  params:{label:'Cases by period',dateField:'onset',dateKind:'onset',period:'week'}});

const wired=(answers,overrides)=>({nodes:[design(answers,overrides),series()],
  edges:[{from:'design',to:'series',port:'design'}]});
const twoStepsDown=answers=>({
  nodes:[design(answers),{id:'mid',type:'select_rows',params:{label:'Select rows by value',mode:'is'}},series()],
  edges:[{from:'design',to:'mid',port:'records'},{from:'mid',to:'series',port:'points'}]});

test('an answered S4 reaches a step wired to the declaration',()=>{
  assert.deepEqual(latestPeriodDeclaredFor(wired({SRC:SURVEILLANCE,S4:{option:'S4.2'}}),'series'),
    {latest:'incomplete',nodeId:'design'});
  assert.deepEqual(latestPeriodDeclaredFor(wired({SRC:SURVEILLANCE,S4:{option:'S4.1'}}),'series'),
    {latest:'complete',nodeId:'design'});
});

test('and reaches one two steps downstream, by the walk rather than by an edge',()=>{
  assert.deepEqual(latestPeriodDeclaredFor(twoStepsDown({SRC:SURVEILLANCE,S4:{option:'S4.2'}}),'series'),
    {latest:'incomplete',nodeId:'design'});
});

test('"not sure" is an answer of its own, because it withholds a decline claim',()=>{
  assert.deepEqual(latestPeriodDeclaredFor(wired({SRC:SURVEILLANCE,S4:{option:'S4.3'}}),'series'),
    {latest:'not-stated',nodeId:'design'});
});

test('an unanswered S4, and no declaration at all, reach nothing',()=>{
  assert.equal(latestPeriodDeclaredFor(wired({SRC:SURVEILLANCE}),'series'),undefined);
  assert.equal(latestPeriodDeclaredFor(wired({SRC:SURVEILLANCE,S4:{option:''}}),'series'),undefined);
  assert.equal(latestPeriodDeclaredFor({nodes:[series()],edges:[]},'series'),undefined);
});

test('an S4 answer left behind by a source that is no longer surveillance reaches nothing',()=>{
  // The question was never put under this source, so the answer is stale rather than current. Answers survive a
  // change of source on purpose, which is exactly why the gate is asked and not assumed.
  assert.equal(latestPeriodDeclaredFor(wired({SRC:{option:'SRC.6'},S4:{option:'S4.2'}}),'series'),undefined);
  assert.equal(latestPeriodDeclaredFor(wired({S4:{option:'S4.2'}}),'series'),undefined);
});

test('a declaration whose answers contradict it still governs, the latest period included (decision 3 revised, 2026-12-19)',()=>{
  assert.equal(latestPeriodDeclaredFor(wired({SRC:SURVEILLANCE,S4:{option:'S4.2'},A1:{option:'A1.1'}},
    {design:'cohort'}),'series')?.latest,'incomplete');
});

const points=dates=>({type:'FeatureCollection',features:dates.map((d,i)=>({type:'Feature',id:`r${i+1}`,
  properties:{name:`Case ${i+1}`,onset:d},geometry:{type:'Point',coordinates:[0,0]}}))});
const threeWeeks=()=>caseSeries(points(['2026-01-05','2026-01-06','2026-01-12','2026-01-13','2026-01-19']),
  {dateField:'onset',dateKind:'onset',period:'week',weightField:null,splitBy:null});

test('the series carries the declaration, and the last bin is the one marked',()=>{
  const made={...threeWeeks(),latestPeriod:'incomplete'};
  const table=seriesTable(made);
  assert.equal(table.rowCount,3,'three weeks of cases');
  assert.equal(table.series.latestPeriod,'incomplete');
  const chart=seriesChart(made);
  assert.equal(chart.bins.length,3);
  assert.equal(chart.bins.at(-1).incomplete,true,'the final bar is the one reporting delay has not caught up with');
  assert.ok(chart.bins.slice(0,-1).every(b=>!b.incomplete),'and no earlier bar is marked');
});

test('a complete series marks no bar, so a mark always means something',()=>{
  assert.ok(seriesChart({...threeWeeks(),latestPeriod:'complete'}).bins.every(b=>!b.incomplete));
  assert.ok(seriesChart(threeWeeks()).bins.every(b=>!b.incomplete),'and an undeclared series marks none either');
});

// AND THE FIGURE SAYS SO, because a chart is handed on without the run that made it. A fainter bar nobody was told
// about is a difference rather than a finding, so both renderers carry the sentence as well as the mark.
test('the drawn chart says the last period is still being reported, and marks that bar',async()=>{
  const {chartMarkup}=await import('../build/chart-output.js');
  const {stillReportedNote}=await import('../build/chart-vega.js');
  const chart=seriesChart({...threeWeeks(),latestPeriod:'incomplete'});
  assert.match(stillReportedNote(chart),/^The last period, Week beginning 2026-01-19, is still being reported/);
  for(const orientation of ['horizontal','vertical']){
    const html=chartMarkup(chart,t=>t,orientation);
    assert.match(html,/is still being reported/,`${orientation}: the sentence is on the figure`);
    assert.match(html,/bar-incomplete/,`${orientation}: and the bar it is about is marked`);
    assert.equal(html.match(/bar-incomplete/g).length,1,`${orientation}: only the last bar`);
    assert.match(html,/Week beginning 2026-01-19 \(so far\)/,`${orientation}: the label says so in words`);
  }
});

test('a complete or unstated series says nothing and marks nothing',async()=>{
  const {chartMarkup}=await import('../build/chart-output.js');
  const {stillReportedNote}=await import('../build/chart-vega.js');
  for(const made of [{...threeWeeks(),latestPeriod:'complete'},{...threeWeeks(),latestPeriod:'not-stated'},threeWeeks()]){
    const chart=seriesChart(made);
    assert.equal(stillReportedNote(chart),undefined);
    assert.doesNotMatch(chartMarkup(chart,t=>t,'horizontal'),/still being reported|bar-incomplete|\(so far\)/);
  }
});

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// WHAT GEMINI'S REVIEW OF PR #64 FOUND, 2026-12-18: four ways S4's answer was read wrong off `bins.at(-1)`.

const split=dates=>({type:'FeatureCollection',features:dates.map(([d,ward],i)=>({type:'Feature',id:`r${i+1}`,
  properties:{name:`Case ${i+1}`,onset:d,ward},geometry:{type:'Point',coordinates:[0,0]}}))});
const twoWards=()=>caseSeries(split([['2026-01-05','North'],['2026-01-06','North'],['2026-01-12','North'],
  ['2026-01-13','South'],['2026-01-19','North'],['2026-01-20','North'],['2026-01-21','North']]),
  {dateField:'onset',dateKind:'onset',period:'week',weightField:null,splitBy:'ward'});

test('a split series reads the latest period across every group, not the last group alone',async()=>{
  const {latestPeriodReading}=await import('../build/case-series.js');
  const made=twoWards();
  // `splitBins` lays the bins out group by group: North's three weeks, then South's three. So `bins.at(-1)` is
  // SOUTH's count in the last week -- zero here, because South's only case was the week before.
  assert.equal(made.bins.at(-1).group,'South','the fixture reproduces the layout the bug depended on');
  assert.equal(made.bins.at(-1).count,0,'and the last bin really is empty');
  const reading=latestPeriodReading(made);
  assert.equal(reading.count,3,'three cases in the last week, both wards together');
  assert.equal(reading.label,'Week beginning 2026-01-19');
});

test('an unsplit series reads the same way, so the fix did not change the simple case',async()=>{
  const {latestPeriodReading}=await import('../build/case-series.js');
  const reading=latestPeriodReading(threeWeeks());
  assert.equal(reading.count,1);
  assert.equal(reading.label,'Week beginning 2026-01-19');
});

test('a rising tail is not called a fall',async()=>{
  const {latestPeriodReading}=await import('../build/case-series.js');
  // Two cases in the first week, three in the last: the latest period is the highest the series has reached.
  const rising=caseSeries(points(['2026-01-05','2026-01-06','2026-01-19','2026-01-20','2026-01-21']),
    {dateField:'onset',dateKind:'onset',period:'week',weightField:null,splitBy:null});
  assert.equal(latestPeriodReading(rising).fell,false,'nothing fell, so no fall may be asserted');
  // And one that does fall still says so.
  // CONSECUTIVE WEEKS: three then one. An empty week in between would make the last period a RISE from zero, which
  // is what a first draft of this test got wrong -- and the code was right about it.
  const falling=caseSeries(points(['2026-01-05','2026-01-06','2026-01-07','2026-01-12']),
    {dateField:'onset',dateKind:'onset',period:'week',weightField:null,splitBy:null});
  assert.equal(latestPeriodReading(falling).fell,true);
});

test('a folded cycle has no latest period, so no bar is marked in one',()=>{
  // Counted by weekday, the last bucket is Sunday -- a bucket every week falls into, with no end to wait for.
  const byWeekday=caseSeries(points(['2026-01-05','2026-01-06','2026-01-12','2026-01-13','2026-01-19']),
    {dateField:'onset',dateKind:'onset',period:'weekday',weightField:null,splitBy:null});
  const chart=seriesChart({...byWeekday,latestPeriod:'incomplete'});
  assert.ok(chart.bins.every(b=>!b.incomplete),'no weekday is "still being reported"');
  const byMonth=caseSeries(points(['2026-01-05','2026-02-06','2026-12-12']),
    {dateField:'onset',dateKind:'onset',period:'month-of-year',weightField:null,splitBy:null});
  assert.ok(seriesChart({...byMonth,latestPeriod:'incomplete'}).bins.every(b=>!b.incomplete),'nor is December');
});

test('the stacked and series figures dim the period they say is still being reported',async()=>{
  const {stackedVegaSpec,seriesVegaSpec,stillReportedNote}=await import('../build/chart-vega.js');
  const chart=seriesChart({...twoWards(),latestPeriod:'incomplete'});
  assert.match(stillReportedNote(chart),/still being reported/,'the sentence is there to be matched');
  for(const [name,spec] of [['stacked',stackedVegaSpec(chart,{figure:'stacked',panelsBy:'ward'},{})],
      ['series',seriesVegaSpec(chart,{figure:'series',panelsBy:'ward',seriesMarks:{North:'bar',South:'bar'}},{})]]){
    const json=JSON.stringify(spec);
    assert.match(json,/"incomplete":true/,`${name}: the bar it is about carries the flag`);
    assert.match(json,/"fillOpacity"/,`${name}: and is drawn fainter, as the single-series bars are`);
  }
  // A LINE HAS NO FILL TO DIM, and dimming its stroke would read as a second series, so it carries the flag and the
  // sentence without the fainter mark.
  const lines=JSON.stringify(seriesVegaSpec(chart,{figure:'series',panelsBy:'ward'},{}));
  assert.match(lines,/"incomplete":true/);
  assert.doesNotMatch(lines,/"fillOpacity"/);
});
