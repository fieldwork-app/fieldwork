import test from 'node:test';
import assert from 'node:assert/strict';
import {chartVegaSpec} from '../build/chart-vega.js';

/** A BAR BELOW ZERO IS DRAWN INSIDE THE PLOT (the chart gallery audit, 2026-12-06, row `bar_negative`).
 *
 *  A negative value has been accepted since 2026-10-31 (the practitioner: "There should be a way to present bars with
 *  positive and negative values"), but the scale was held to start at zero, so Snow's change from 1849 to 1854 drew
 *  Lambeth's -125 from the baseline outward: below the plot, or over the category labels when horizontal. Run in Vega,
 *  so the scale is the one a reader sees, not the one the specification hopes for. */
const bins=[{key:'sv',label:'Southwark and Vauxhall',count:197},{key:'lam',label:'Lambeth',count:-125},{key:'both',label:'Both',count:40}];
const chart=b=>({field:'count',caption:'Change in deaths, 1849 to 1854',total:0,bins:b,measure:'value',unit:'Change in deaths'});

async function drawn(spec,axis){
  const vl=await import('vega-lite'),vega=await import('vega');
  const view=new vega.View(vega.parse(vl.compile(spec).spec),{renderer:'none'});
  await view.runAsync();
  const domain=view.scale(axis).domain(),range=view.scale(axis).range();
  const rects=view.scenegraph().root.items[0].items.filter(i=>i.marktype==='rect').flatMap(m=>m.items).filter(i=>i.datum?.key);
  view.finalize();
  return {domain,range,rects};
}

for(const orientation of ['vertical','horizontal']){
  test(`a negative value's bar is inside the plot, from zero, ${orientation}`,async()=>{
    const axis=orientation==='vertical'?'y':'x';
    const {domain,range,rects}=await drawn(chartVegaSpec(chart(bins),{label:'C',renderer:'vega-lite',orientation},{}),axis);
    assert.ok(domain[0]<=-125,`the scale reaches -125: ${domain}`);
    const [lo,hi]=[Math.min(...range),Math.max(...range)];
    for(const r of rects){
      const [a,b]=axis==='y'?[r.y,r.y+r.height]:[r.x,r.x+r.width];
      assert.ok(a>=lo-0.5&&b<=hi+0.5,`${r.datum.key} drawn within ${lo}–${hi}, at ${a}–${b}`);
    }
  });
}
test('a chart of counts still starts at zero',async()=>{
  const {domain}=await drawn(chartVegaSpec(chart(bins.map(b=>({...b,count:Math.abs(b.count)+50}))),{label:'C',renderer:'vega-lite',orientation:'vertical'},{}),'y');
  assert.equal(domain[0],0);
});
