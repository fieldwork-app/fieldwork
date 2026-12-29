import {test,expect} from './fixtures.mjs';

// TARGETS EASY TO HIT (ui-6, 0.237; the practitioner, 2026-12-24: "Agree with 1-6 next"). WCAG 2.2 SC 2.5.8 asks 24 by
// 24 px of every target; the audit asked 32 of the chrome's buttons. Ports were 11 px, the zoom buttons 28, the icon
// buttons 29 and the output tabs about 27 tall. A port and a panel divider keep their drawn size and gain a hit area
// around it, so a press near one, not only on its few pixels, lands on it.
const data={kind:'data-table',keys:['week'],valueField:'cases',rowCount:1,missingValueCount:0,rows:[{key:{week:'2026-01-05'},value:3}]};
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Targets',nodes:[
  {id:'t',type:'table_input',x:40,y:40,params:{label:'Weekly cases',keys:data.keys,valueField:'cases',data}},
  {id:'s',type:'case_series',x:400,y:40,params:{label:'Cases by week',source:'table',dateField:'week',dateKind:'report',period:'week'}},
  {id:'out',type:'table_output',x:760,y:40,params:{label:'Cases by week'}}],
  edges:[{id:'e',from:'t',to:'s',port:'cases'},{id:'f',from:'s',to:'out',port:'table'}]};

test('ports and dividers are hit within 10 px of their centre, and the chrome\'s buttons are 32 px or more',async({page})=>{
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  // A PRESS 10 PX FROM A PORT'S CENTRE, outside its drawn dot, lands on the port.
  const near=await page.evaluate(()=>[...document.querySelectorAll('.react-flow__node .react-flow__handle')].map(h=>{
    const r=h.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    const hits=[[10,0],[-10,0],[0,10],[0,-10]].map(([dx,dy])=>document.elementFromPoint(x+dx,y+dy)?.closest('.react-flow__handle')===h);
    return {drawn:Math.round(r.width),hits};}));
  expect(near.length).toBeGreaterThanOrEqual(4);
  for(const port of near)expect(port.hits,`a port drawn ${port.drawn} px`).toEqual([true,true,true,true]);
  // A PANEL DIVIDER, likewise, 10 px either side of its middle.
  const dividers=await page.evaluate(()=>[...document.querySelectorAll('.panel-divider')].filter(d=>d.getBoundingClientRect().width>0).map(d=>{
    const r=d.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    return [-10,10].map(dx=>document.elementFromPoint(x+dx,y)?.closest('.panel-divider')===d);}));
  expect(dividers.length).toBeGreaterThan(0);
  for(const d of dividers)expect(d).toEqual([true,true]);
  // THE CHROME'S BUTTONS: zoom, the icon buttons that close dialogs, and the output tabs.
  const sizes=await page.evaluate(()=>({
    zoom:[...document.querySelectorAll('.zoom-controls button')].map(b=>{const r=b.getBoundingClientRect();return [r.width,r.height];})}));
  expect(sizes.zoom.length).toBeGreaterThan(0);
  for(const [w,h] of sizes.zoom){expect(w).toBeGreaterThanOrEqual(32);expect(h).toBeGreaterThanOrEqual(32);}
  // The output tabs, in Results, where they are shown.
  await page.locator('[data-view="results"]').click();
  const tabs=await page.evaluate(()=>[...document.querySelectorAll('#result-tabs button')].map(b=>b.getBoundingClientRect().height));
  expect(tabs.length).toBeGreaterThan(0);
  for(const h of tabs)expect(h).toBeGreaterThanOrEqual(32);
  const icon=await page.evaluate(()=>{const b=document.createElement('button');b.className='icon-button';b.textContent='×';
    document.body.append(b);const r=b.getBoundingClientRect();b.remove();return [r.width,r.height];});
  expect(icon[0]).toBeGreaterThanOrEqual(32);expect(icon[1]).toBeGreaterThanOrEqual(32);
});
