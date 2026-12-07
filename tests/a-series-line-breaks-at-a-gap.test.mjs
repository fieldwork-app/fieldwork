import test from 'node:test';
import assert from 'node:assert/strict';
import {chartVegaSpec} from '../build/chart-vega.js';

/** A LINE BREAKS WHERE A VALUE IS MISSING (the chart gallery audit, 2026-12-06, row `line_skip_invalid_mid_overlay`).
 *
 *  Series together said "1 point with no value, left as gaps", and joined the line straight across the missing week,
 *  because the point was dropped from the data rather than kept with no value. Panels already broke the line. Run in
 *  Vega, which is what draws the line. */
const weeks=['2024-01','2024-02','2024-03','2024-04','2024-05'];
const bins=weeks.flatMap((w,i)=>['A','B'].map(p=>i===2&&p==='A'
  ?{key:`${p}${w}`,label:w,panel:p,count:0,missing:true}:{key:`${p}${w}`,label:w,panel:p,count:10+i}));
const chart={field:'count',caption:'Cases by week',total:0,bins,panels:['A','B'],groupedBy:'district',categoryTitle:'week'};

async function linePoints(spec){
  const vl=await import('vega-lite'),vega=await import('vega');
  const view=new vega.View(vega.parse(vl.compile(spec).spec),{renderer:'none'});
  await view.runAsync();
  const out=[];const walk=n=>{if(!n)return;if(n.marktype==='line')out.push(...n.items);(n.items||[]).forEach(walk);};
  walk(view.scenegraph().root);view.finalize();
  return out.map(it=>({series:it.datum.series??it.datum.panel,at:it.datum.displayLabel??it.datum.label,defined:it.defined!==false}));
}

for(const [form,params] of [['series together',{figure:'series',seriesMarks:{A:'line',B:'line'}}],['panels',{panelMarks:{A:'line',B:'line'}}]]){
  test(`${form}: the line is broken at the week with no value, and joined elsewhere`,async()=>{
    const spec=chartVegaSpec(chart,{label:'C',renderer:'vega-lite',panelsBy:'district',...params},{});
    const a=(await linePoints(spec)).filter(p=>p.series==='A');
    assert.deepEqual(a.map(p=>p.at),weeks,'every week is a point on the line, the missing one included');
    assert.deepEqual(a.map(p=>p.defined),[true,true,false,true,true],'the line stops at 2024-03 and starts again after it');
  });
}

// A STACK'S TOOLTIP SAYS WHAT ITS AXIS SAYS (the chart gallery audit, row `stacked_bar_weather`): a stack over categories
// that are not cases, such as visits by syndrome, had its axis retitled and its tooltip still read "cases".
test('stacked bars: the tooltip names the count as the axis does',()=>{
  const full=bins.map(b=>b.missing?{...b,missing:undefined,count:3}:b);
  const spec=chartVegaSpec({...chart,bins:full},{label:'C',renderer:'vega-lite',figure:'stacked',panelsBy:'district',yAxisTitle:'Visits'},{});
  const drawn=spec.layer?spec.layer[0]:spec;
  assert.equal(drawn.encoding.y.title,'Visits');
  assert.equal(drawn.encoding.tooltip.find(t=>t.field==='count').title,'Visits');
  const plain=chartVegaSpec({...chart,bins:full},{label:'C',renderer:'vega-lite',figure:'stacked',panelsBy:'district'},{});
  assert.equal(plain.encoding.tooltip.find(t=>t.field==='count').title,'Cases');
});
