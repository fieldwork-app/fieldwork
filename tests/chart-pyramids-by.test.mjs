import test from 'node:test';
import assert from 'node:assert/strict';
import {tableChart} from '../build/chart-output.js';
import {chartVegaSpec} from '../build/chart-vega.js';

/** ONE PYRAMID PER CENSUS, ON A PERCENT SCALE (0.223, the practitioner, 2026-12-09: Kenya and Rwanda, each at the height of
 *  HIV and at the latest census). A wide file, census and age with a column for each sex, drawn as one pyramid per value
 *  of a further column, each side a percent of its own pyramid's people so 7 million and 47 million compare. */
const melted=(census,age,male,female)=>[{key:{census,age,measure:'male'},value:male},{key:{census,age,measure:'female'},value:female}];
const t={kind:'data-table',keys:['census','age','measure'],valueField:'value',missingValueCount:0,
  rows:[...melted('Big 2019','0-4',300,300),...melted('Big 2019','5-9',200,200),
    ...melted('Small 1991','0-4',30,10),...melted('Small 1991','5-9',40,20)],
  wide:{measureKey:'measure',subjectKeys:['census','age']}};
t.rowCount=t.rows.length;
const params={label:'P',keyColumn:'age',panelsBy:'measure',pyramidsBy:'census',figure:'pyramid'};

test('a wide file\'s two columns sit back to back, one pyramid per value of a further column',()=>{
  const chart=tableChart(t,'age','measure',{},undefined,'census');
  assert.deepEqual(chart.panels,['male','female']);
  assert.deepEqual(chart.facets,['Big 2019','Small 1991']);
  assert.equal(chart.facetedBy,'census');
  assert.deepEqual(chart.bins.filter(b=>b.facet==='Small 1991').map(b=>[b.label,b.panel,b.count]),
    [['0-4','male',30],['0-4','female',10],['5-9','male',40],['5-9','female',20]],'ages as the file has them, not joined to the census');
});

test('the further column must be another column of the table',()=>{
  assert.throws(()=>tableChart(t,'age','measure',{},undefined,'district'),/no "district" column/);
  assert.throws(()=>tableChart(t,'age','measure',{},undefined,'age'),/cannot be both/);
});

test('on a percent scale each pyramid sums to 100, its two sides together',()=>{
  const chart=tableChart(t,'age','measure',{},undefined,'census');
  const spec=chartVegaSpec(chart,{...params,pyramidScale:'percent'});
  assert.deepEqual(spec.facet.sort,['Big 2019','Small 1991'],'pyramids in the table\'s order');
  assert.equal(spec.columns,2,'two to a row');
  const of=facet=>spec.data.values.filter(v=>v.facet===facet);
  for(const facet of ['Big 2019','Small 1991'])
    assert.ok(Math.abs(of(facet).reduce((s,v)=>s+v.percent,0)-100)<1e-9,`${facet} sums to 100`);
  assert.deepEqual(of('Small 1991').map(v=>[v.band,v.group,v.signed]),[['0-4','male',-30],['0-4','female',10],['5-9','male',-40],['5-9','female',20]]);
  assert.deepEqual(of('Small 1991').map(v=>v.count),[30,10,40,20],'the count kept for the tooltip');
  assert.match(spec.spec.encoding.x.title,/percent/);
  assert.ok(spec.spec.encoding.tooltip.some(t=>t.field==='percent'));
});

test('on the count scale the pyramids share one axis of counts',()=>{
  const chart=tableChart(t,'age','measure',{},undefined,'census');
  const spec=chartVegaSpec(chart,params);
  assert.deepEqual(spec.data.values.filter(v=>v.facet==='Big 2019').map(v=>v.signed),[-300,300,-200,200]);
  assert.match(spec.spec.encoding.x.title,/count/);
});

test('one pyramid on a percent scale sums to 100',()=>{
  const one={...t,rows:t.rows.filter(r=>r.key.census==='Big 2019')};one.rowCount=one.rows.length;
  const chart=tableChart(one,'age','measure',{});
  const spec=chartVegaSpec(chart,{label:'P',keyColumn:'age',panelsBy:'measure',figure:'pyramid',pyramidScale:'percent'});
  assert.equal(spec.facet,undefined);
  assert.deepEqual(spec.data.values.map(v=>v.signed),[-30,30,-20,20],'1,000 people: 300 is 30 percent');
});
