import {test,expect} from './fixtures.mjs';

// THE CANVAS IN EVERY THEME (ui-1, 0.237; the practitioner, 2026-12-24: "Agree with 1-6 next"). WCAG 2.2 SC 1.4.11 asks
// 3:1 of a line or a control against what is behind it, and 1.4.3 asks 4.5:1 of a glyph read as text. The connections
// were fixed light-mode hexes: 2.05:1 in Light, 2.18:1 in High contrast, and a selected connection 1.86:1 in Dark, harder
// to see than an unselected one. Measured as drawn, from the computed colours, in each theme.
const lum=([r,g,b])=>{const f=c=>{c/=255;return c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);};
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05);};
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Contrast',nodes:[
  {id:'t',type:'table_input',x:20,y:40,params:{label:'Cases',keys:[],valueField:'',data:{kind:'data-table',keys:[],valueField:'',rows:[],rowCount:0,missingValueCount:0}}},
  {id:'s',type:'case_series',x:360,y:40,params:{label:'Cases by week',source:'table',dateField:'',dateKind:'onset',period:'week'}},
  {id:'c',type:'chart_output',x:700,y:40,params:{label:'Epidemic curve'}}],
  edges:[{id:'e1',from:'t',to:'s',port:'cases'},{id:'e2',from:'s',to:'c',port:'records'}]};

// 'device' follows the computer's setting, here dark: its colours come from a media query, not from the theme's name.
for(const theme of ['light','dark','contrast','device'])test(`connections, selected connections and step icons read against the canvas in the ${theme} theme`,async({page})=>{
  if(theme==='device')await page.emulateMedia({colorScheme:'dark'});
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(([f,t])=>{localStorage.clear();localStorage.setItem('fieldwork.theme.v1',t);
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},[flow,theme]);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  await expect(page.locator('.react-flow__edge')).toHaveCount(2);
  const measure=()=>page.evaluate(()=>{
    const rgb=s=>{const m=/rgba?\(([^)]+)\)/.exec(s);return m?m[1].split(',').slice(0,3).map(Number):null;};
    const canvas=rgb(getComputedStyle(document.querySelector('.react-flow')).backgroundColor);
    const edge=id=>rgb(getComputedStyle(document.querySelector(`.react-flow__edge[data-id="${id}"] .react-flow__edge-path`)).stroke);
    const icons=[...document.querySelectorAll('.react-flow .node .node-icon')].map(el=>{const s=getComputedStyle(el);
      return {role:el.closest('.node').dataset.nodeRole,fg:rgb(s.color),bg:rgb(s.backgroundColor)};});
    return {canvas,e1:edge('e1'),e2:edge('e2'),icons};});
  const before=await measure();
  // Each unselected connection, 3:1 against the canvas.
  for(const e of [before.e1,before.e2])expect(ratio(e,before.canvas),`${theme} connection`).toBeGreaterThanOrEqual(3);
  // Each step's icon, 4.5:1 against its own box.
  expect(before.icons.length).toBe(3);
  for(const i of before.icons)expect(ratio(i.fg,i.bg),`${theme} ${i.role} icon`).toBeGreaterThanOrEqual(4.5);
  // A SELECTED CONNECTION is easier to see, never harder.
  await page.locator('.react-flow__edge[data-id="e1"] .react-flow__edge-interaction').dispatchEvent('click');
  await expect(page.locator('.react-flow__edge[data-id="e1"]')).toHaveClass(/selected/);
  const after=await measure();
  expect(ratio(after.e1,after.canvas),`${theme} selected connection`).toBeGreaterThanOrEqual(Math.max(3,ratio(before.e1,before.canvas)));
});
