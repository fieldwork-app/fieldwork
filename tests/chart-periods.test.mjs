import test from 'node:test';
import assert from 'node:assert/strict';
import * as vl from 'vega-lite';
import * as vega from 'vega';
import {chartVegaSpec} from '../build/chart-vega.js';

/** LABELLED PERIODS BEHIND A DATED CHART (experiment 244, the first gap family, 2026-12-07): an intervention, a holiday,
 *  recent weeks whose reports are still coming in. Vega-Lite's `layer_falkensee`. Until then a period could be shaded
 *  behind panels only, unlabelled, one at most (`shade`). */
const KEYS=['2024-07-01','2024-07-08','2024-07-15','2024-07-22','2024-07-29'];
// Labels that do not sort as the weeks do, so an axis re-sorted by Vega shows itself.
const LABELS=['Week of 1 Jul','Week of 8 Jul','Week of 15 Jul','Week of 22 Jul','Week of 29 Jul'];
const weekly={caption:'Cases by week',field:'count',categoryTitle:'Week',bins:KEYS.map((k,i)=>({key:k,label:LABELS[i],count:i+1,order:i}))};
const axisOrder=async spec=>{const view=new vega.View(vega.parse(vl.compile(spec).spec),{renderer:'none'});await view.runAsync();return view.scale('x').domain();};
const rects=spec=>(spec.layer??[]).filter(l=>l.mark?.type==='rect');

test('a period is shaded behind the bars it covers, whole bars, with its label',()=>{
  const spec=chartVegaSpec(weekly,{periods:[{from:'2024-07-08',to:'2024-07-20',label:'School holiday'}]});
  assert.equal(spec.layer[0].mark.type,'rect','behind the bars, so drawn first');
  const [r]=rects(spec);
  assert.deepEqual(r.data.values.map(v=>[v.displayLabel,v.end]),[['Week of 8 Jul','Week of 15 Jul']]);
  assert.equal(r.encoding.x.bandPosition,0);
  assert.equal(r.encoding.x2.bandPosition,1);
  const text=spec.layer.find(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.text==='School holiday');
  assert.ok(text,'the label is drawn');
});

test('several periods, each with its own label; one that starts before the chart starts at its first bar',()=>{
  const spec=chartVegaSpec(weekly,{periods:[{from:'2024-06-01',to:'2024-07-03',label:'Before'},{from:'2024-07-29',to:'2024-08-30',label:'Reports still coming in'}]});
  assert.deepEqual(rects(spec).flatMap(r=>r.data.values.map(v=>[v.displayLabel,v.end,v.text])),
    [['Week of 1 Jul','Week of 1 Jul','Before'],['Week of 29 Jul','Week of 29 Jul','Reports still coming in']]);
});

test('a period wholly outside the chart, or with its end before its start, is not drawn',()=>{
  const spec=chartVegaSpec(weekly,{periods:[{from:'2023-01-01',to:'2023-02-01',label:'Last year'},{from:'2024-07-20',to:'2024-07-10',label:'Backwards'}]});
  assert.equal(spec.layer,undefined,'nothing to layer, so drawn as before');
});

test('the bars keep their order when periods or marked dates are drawn over them',async()=>{
  assert.deepEqual(await axisOrder(chartVegaSpec(weekly,{periods:[{from:'2024-07-15',to:'2024-07-21',label:'x'}]})),LABELS);
  assert.deepEqual(await axisOrder(chartVegaSpec(weekly,{markedDates:[{date:'2024-07-16',label:'x'}]})),LABELS);
});

test('series together draw periods behind their series, in order',async()=>{
  const bins=KEYS.flatMap((k,i)=>['A','B'].map(s=>({key:`${k}|${s}`,label:LABELS[i],panel:s,count:i})));
  const chart={caption:'Visits by week',field:'count',categoryTitle:'Week',panels:['A','B'],groupedBy:'syndrome',bins};
  const spec=chartVegaSpec(chart,{figure:'series',panelsBy:'syndrome',periods:[{from:'2024-07-15',to:'2024-07-21',label:'Strike'}]});
  assert.equal(spec.layer[0].mark.type,'rect');
  assert.deepEqual(await axisOrder(spec),LABELS);
});

test('panels on a time axis draw each period behind every panel, its label on the first; an old shade is one unlabelled period',()=>{
  const rows=KEYS.flatMap((d,i)=>['count','pm25'].map(v=>({panel:v,label:d,count:i})));
  const chart={caption:'c',field:'count',temporal:true,panels:['count','pm25'],bins:rows.map((r,i)=>({key:String(i),...r}))};
  const spec=chartVegaSpec(chart,{panelsBy:'variable',periods:[{from:'2024-07-08',to:'2024-07-15',label:'Heat wave'}]});
  for(const panel of spec.vconcat)assert.equal(panel.layer[0].mark.type,'rect');
  assert.ok(spec.vconcat[0].layer.some(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.text==='Heat wave'));
  assert.ok(!spec.vconcat[1].layer.some(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.text==='Heat wave'));
  const old=chartVegaSpec(chart,{panelsBy:'variable',shade:{from:'2024-07-08',to:'2024-07-15'}});
  assert.equal(old.vconcat[0].layer[0].mark.type,'rect');
});

test('labels of periods close together are set on separate rows, not over each other',()=>{
  const spec=chartVegaSpec(weekly,{periods:[{from:'2024-07-08',to:'2024-07-08',label:'A long label for a short period'},{from:'2024-07-15',to:'2024-07-15',label:'Another long label'}]});
  const texts=spec.layer.filter(l=>l.mark?.type==='text'&&l.data?.values?.some(v=>/long label/.test(v.text)));
  const rowOf=t=>texts.find(l=>l.data.values.some(v=>v.text===t)).mark.dy;
  assert.notEqual(rowOf('A long label for a short period'),rowOf('Another long label'));
});

test('on panels too, labels of periods close together are set on separate rows',()=>{
  // THE WEST AFRICA EBOLA STORY MAP (the practitioner, 2026-12-16): each country's national surge shaded behind the
  // weekly genomes, the three windows starting 11 August, 15 September and 22 September 2014. On a 99-week axis the
  // last two begin about seven pixels apart, and the panels drew every label in one layer at the top of the first
  // panel, so "Sierra Leone" and "Guinea" were printed over each other. The bars' own path has set colliding labels a
  // row lower since 0.219; the panels' path never did.
  const weeks=Array.from({length:99},(_,i)=>new Date(Date.UTC(2013,11,30)+i*7*86_400_000).toISOString().slice(0,10));
  const rows=weeks.flatMap((d,i)=>['Guinea','Liberia','Sierra Leone'].map(c=>({panel:c,label:d,count:i%7})));
  const chart={caption:'Genomes by week',field:'count',temporal:true,panels:['Guinea','Liberia','Sierra Leone'],
    bins:rows.map((r,i)=>({key:String(i),...r}))};
  const spec=chartVegaSpec(chart,{panelsBy:'country',periods:[
    {from:'2014-08-11',to:'2014-10-06',label:'Liberia'},
    {from:'2014-09-15',to:'2014-12-29',label:'Sierra Leone'},
    {from:'2014-09-22',to:'2014-12-22',label:'Guinea'},
    {from:'2015-06-01',to:'2015-06-29',label:'A late window with room of its own'}]});
  const texts=spec.vconcat[0].layer.filter(l=>l.mark?.type==='text'&&l.data?.values?.length);
  const rowOf=t=>texts.find(l=>l.data.values.some(v=>v.text===t))?.mark.dy;
  assert.ok(texts.length,'the periods are labelled on the first panel');
  // The three surges begin within five weeks of each other, and each label is wider than the gap before the next.
  assert.equal(new Set(['Liberia','Sierra Leone','Guinea'].map(rowOf)).size,3,
    'labels that would be printed over each other are each a row lower');
  assert.equal(rowOf('A late window with room of its own'),rowOf('Liberia'),
    'a label with room before it keeps the top row');
  for(const panel of spec.vconcat.slice(1))
    assert.ok(!panel.layer.some(l=>l.mark?.type==='text'&&l.data?.values?.some(v=>v.text==='Guinea')),
      'each label is named once, on the first panel');
});

test('a series legend names each series in full',()=>{
  const bins=KEYS.flatMap((k,i)=>['gastrointestinal','rash'].map(s=>({key:k,label:k,panel:s,count:i})));
  const chart={caption:'Visits by day',field:'count',categoryTitle:'Day',panels:['gastrointestinal','rash'],groupedBy:'syndrome',bins};
  const legend=chartVegaSpec(chart,{figure:'series',panelsBy:'syndrome'}).layer[0].encoding.color.legend;
  assert.ok((legend.labelLimit??160)>=300,'room for a name such as gastrointestinal');
});
