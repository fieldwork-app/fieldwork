import test from 'node:test';
import assert from 'node:assert/strict';
import * as vl from 'vega-lite';
import * as vega from 'vega';
import {chartVegaSpec} from '../build/chart-vega.js';
import {validateWorkflow} from '../build/core.js';

/** FOUND IN REVIEW OF 0.219 (pull request 25, 2026-12-07), each a test that failed before its repair. */
const day=i=>new Date(Date.UTC(2020,0,1+i)).toISOString().slice(0,10);
const draw=async spec=>{const view=new vega.View(vega.parse(vl.compile(spec).spec),{renderer:'none'});const svg=await view.toSVG();view.finalize();return svg;};
const grouped=n=>({caption:'Cases by day and district',field:'count',categoryTitle:'Day',groupedBy:'district',panels:['North','South'],temporal:false,
  bins:Array.from({length:n},(_,i)=>['North','South'].map((panel,j)=>({key:`d${i}`,label:`Day ${String(i).padStart(4,'0')}`,count:(i+j)%5,panel,order:i}))).flat()});

for(const figure of ['stacked','series',undefined]){
  test(`two thousand days are drawn as ${figure??'panels'} by Vega, not refused by it`,async()=>{
    // A sort list became one expression as long as the list, which overflowed the stack: Chart's single bars were
    // repaired in 0.219, and these three still sorted by a list.
    const svg=await draw(chartVegaSpec(grouped(2000),{renderer:'vega-lite',...(figure?{figure}:{}),panelsBy:'district'}));
    assert.ok(svg.length>1000);
  });
}

test('a marked date is drawn at its own bar when the bars are ordered by size',()=>{
  // The dates arrive from a table with no period order, so largest-first moves them; the line followed the old order.
  const chart={caption:'Cases by day',field:'count',categoryTitle:'Day',barOrder:'largest',
    bins:[1,5,2,9,3].map((count,i)=>({key:day(i),label:day(i),count}))};
  const spec=chartVegaSpec(chart,{renderer:'vega-lite',markedDates:[{date:day(2),label:'Pump closed'}]});
  const rule=spec.layer.find(l=>l.mark?.type==='rule'&&l.data?.values?.[0]?.date);
  assert.equal(rule.data.values[0].displayLabel,day(2));
});

test('a line below zero over bars that are not is inside the plot',()=>{
  const chart={caption:'Change',field:'count',categoryTitle:'Area',bins:[3,5,2].map((count,i)=>({key:`a${i}`,label:`Area ${i}`,count}))};
  const spec=chartVegaSpec(chart,{renderer:'vega-lite',level:{at:'value',value:-4,label:'Floor'}});
  const bars=spec.layer.find(l=>l.mark?.type==='bar');
  assert.notDeepEqual(bars.encoding.y.scale,{domainMin:0},'the axis is not held at zero');
});

test('a shaded period whose day is not a date is refused when the workflow is read',()=>{
  const workflow={schema:'fieldwork/workflow/1',id:'w',name:'w',nodes:[{id:'c',type:'chart_output',x:0,y:0,params:{label:'Chart',renderer:'vega-lite',
    periods:[{from:'2020-01-01',to:'2020-13-45x',label:'Holiday'}]}}],edges:[]};
  assert.throws(()=>validateWorkflow(workflow),/period/i);
});

test('a malformed period day does not stop panels being drawn',()=>{
  const chart={...grouped(5),temporal:true,bins:grouped(5).bins.map(b=>({...b,label:day(b.order)}))};
  assert.doesNotThrow(()=>chartVegaSpec(chart,{renderer:'vega-lite',panelsBy:'district',periods:[{from:'2020-01-02',to:'not a day',label:'x'}]}));
});

test('labels of periods on horizontal bars are set apart by the bars they sit at, not by their length',()=>{
  // Two periods three bars apart on twenty horizontal bars, 38 px each: their labels are 114 px apart down the chart,
  // and were measured as if along a 280 px axis by their width, so the second was set a row lower.
  const chart={caption:'Cases by week',field:'count',categoryTitle:'Week',bins:Array.from({length:20},(_,i)=>({key:day(i*7),label:day(i*7),count:i+1,order:i}))};
  const spec=chartVegaSpec(chart,{renderer:'vega-lite',orientation:'horizontal',
    periods:[{from:day(0),to:day(7),label:'A long label for the first period'},{from:day(21),to:day(28),label:'Another long label'}]});
  const labels=spec.layer.filter(l=>l.mark?.type==='text'&&l.data?.values?.some(v=>/long label/.test(v.text)));
  assert.equal(labels.length,1,'both labels in one row');
});
