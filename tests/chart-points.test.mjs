// EVERY ROW A MARK: Chart's dots, range, heat map and two-number forms (experiment 235).
import test from 'node:test';
import assert from 'node:assert/strict';
import {pointChart,pointProposals,suggestedSettings} from '../build/chart-points.js';
import {chartVegaSpec} from '../build/chart-vega.js';

/** Three places over three dates from two satellites; one value missing. */
const keys=['place','date','satellite'];
const at=(place,date,satellite,value)=>({key:{place,date,satellite},value});
const values={'A':[30,32,31],'B':[20,22,21],'C':[25,26,null]};
const rows=Object.entries(values).flatMap(([place,v])=>['2024-01-01','2024-01-09','2024-01-17'].flatMap((date,i)=>[
  at(place,date,'terra',v[i]),at(place,date,'aqua',v[i]===null?null:v[i]+3)]));
// More places than six colours, so `place` is a subject and not a colour.
const many=['D','E','F','G','H','I'].flatMap(place=>['2024-01-01','2024-01-09'].flatMap(date=>[at(place,date,'terra',10),at(place,date,'aqua',12)]));
const table={kind:'data-table',keys,valueField:'temperature',unit:'°C',primaryKey:['place','date','satellite'],rows:[...rows,...many],
  rowCount:rows.length+many.length,missingValueCount:2};

test('each form fits a table of places, dates and two satellites, and says why',()=>{
  const p=Object.fromEntries(pointProposals(table).map(x=>[x.form,x]));
  for(const form of ['dots','strip','heatmap','xy'])assert.ok(p[form].fits,`${form}: ${p[form].because}`);
  assert.match(p.xy.because,/two values of satellite/);
});

test('dots: every row a dot on the date axis, coloured by a column, the empty ones counted and not drawn',()=>{
  const c=pointChart(table,'dots',suggestedSettings(table,'dots'));
  assert.equal(c.points.rows.length,table.rows.length);
  assert.deepEqual(c.points.colours,['terra','aqua']);
  assert.equal(c.points.pickTitle,'place');
  assert.match(c.caption,/2 rows with no value, not drawn/);
});

test('strip: one row per place, highest median first, the order said',()=>{
  const c=pointChart(table,'strip',{rows:'place',colourBy:'satellite',pickBy:'place'});
  assert.deepEqual(c.points.order.slice(0,3),['A','C','B']);
  assert.match(c.caption,/ordered by each place's median, highest first/);
});

test('heat map: one satellite at a time, and two rows in one cell are refused by name',()=>{
  const c=pointChart(table,'heatmap',{rows:'place',along:'date',oneAtATime:'satellite'});
  assert.deepEqual(c.points.only,{title:'satellite',values:['terra','aqua']});
  assert.match(c.caption,/left blank/);
  assert.throws(()=>pointChart(table,'heatmap',{rows:'place',along:'date'}),/Two rows share place "A" and date "2024-01-01"/);
});

test('two numbers: two values of a column paired row by row, a pair with a value missing counted',()=>{
  const c=pointChart(table,'xy',{pairBy:'satellite',pairX:'terra',pairY:'aqua',matchOn:['place','date']});
  assert.equal(c.points.rows.length,8+12);
  assert.ok(c.points.rows.every(r=>r.y===r.x+3||r.y===r.x+2),'aqua is paired with its own place and date');
  assert.match(c.caption,/20 pairs that agree on place, date · 1 pair with a value missing, not drawn/);
  assert.throws(()=>pointChart(table,'xy',{pairBy:'satellite',pairX:'terra',pairY:'aqua',matchOn:['place']}),/cannot be paired one to one/);
});

test('more values than six colours are refused, naming the column',()=>{
  assert.throws(()=>pointChart(table,'dots',{along:'date',colourBy:'place'}),/place has 9 values, more than the 6 colours/);
});

test('each form is drawn by Vega-Lite with a list to pick a place from, and the heat map a choice of satellite',async()=>{
  const vl=await import('vega-lite');
  for(const form of ['dots','strip','heatmap','xy']){
    const s=suggestedSettings(table,form),spec=chartVegaSpec(pointChart(table,form,s),{label:'c',figure:form,points:s});
    const compiled=JSON.stringify(vl.compile(spec).spec);
    assert.match(compiled,/"input":"select"/,`${form} offers the list`);
    if(form==='heatmap')assert.match(compiled,/"input":"radio"/);
  }
});
