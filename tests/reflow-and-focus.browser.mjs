import {test,expect} from './fixtures.mjs';

/** REFLOW AT 320 PX AND 200% ZOOM, FOCUS ORDER IN DIALOGS, THE PALETTE AND INSPECTOR WHEN NARROW (0.228 item 7,
 *  2026-12-12; docs/audits/section-508-audit.md). 200% zoom of a 1280 by 800 window is a 640 by 400 one, and 1.4.10's
 *  320 px is 1280 at 400%. Content that needs two dimensions to be used -- the workflow canvas, a map -- is excepted by
 *  1.4.10 itself, so it is left out of the sideways measure. Soft assertions, so one run lists every failure. */
test.use({serviceWorkers:'block'});

const VIEWS=['workflow','results','project','notes','manual','widgets','rules'];
const SIZES=[[640,400,'200% zoom'],[320,640,'320 px']];
// Two-dimensional content, excepted by 1.4.10, and what is drawn past its edge on purpose.
const EXCEPTED='.react-flow, .leaflet-container, .maplibregl-map, svg.vega, canvas, [data-two-dimensional]';

// Not counted: what is not shown (hidden, or a hover box at visibility:hidden), and what sits inside its own sideways-
// scrolling container that fits the window (the tab strip), which a keyboard reaches by focusing it.
const wider=(page,width)=>page.evaluate(([w,excepted])=>{
  const scrollsInside=e=>{for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){
    const o=getComputedStyle(a).overflowX;if(/auto|scroll/.test(o))return a.getBoundingClientRect().right<=w+1;}return false;};
  return [...document.querySelectorAll('body *')]
  .filter(e=>e.getClientRects().length&&!e.closest(excepted)&&!e.closest('dialog:not([open]),[hidden]')
    &&getComputedStyle(e).visibility!=='hidden'&&!scrollsInside(e)
    &&getComputedStyle(e).position!=='fixed'&&e.getBoundingClientRect().right>w+1&&e.getBoundingClientRect().left<w)
  .filter(e=>![...e.children].some(c=>c.getBoundingClientRect().right>w+1)) // the innermost, which is the cause
  .map(e=>`${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}${e.classList.length?'.'+[...e.classList].join('.'):''}`)
  .slice(0,8);},[width,EXCEPTED]);

test('every view reflows at 320 px and at 200% zoom: no sideways scroll outside the canvas and the map',async({page})=>{
  test.setTimeout(240000);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-isochrone');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  for(const [width,height,name] of SIZES){
    await page.setViewportSize({width,height});
    for(const view of VIEWS){
      const tab=page.locator(`[data-view="${view}"]`).first();
      if(await tab.evaluate(t=>t.hidden))continue; // Manual is a tab only while a manual page is open
      if(!await tab.isVisible()){expect.soft(false,`${name}: the ${view} tab is not visible`).toBe(true);continue;}
      await tab.click();await page.waitForTimeout(400);
      const sideways=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
      expect.soft(sideways,`${name}, ${view}: the page scrolls sideways`).toBeLessThanOrEqual(1);
      expect.soft(await wider(page,width),`${name}, ${view}: wider than the window`).toEqual([]);
    }
  }
});

test('the palette and the Inspector at 320 px: each reachable, nothing in them wider than the window',async({page})=>{
  test.setTimeout(120000);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-isochrone');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.setViewportSize({width:320,height:640});
  await page.locator('[data-view="workflow"]').first().click();
  const palette=page.locator('#node-library');
  if(!await palette.isVisible())await page.getByRole('button',{name:/widgets|palette|add a step/i}).first().click().catch(()=>{});
  await expect.soft(palette,'the palette can be shown at 320 px').toBeVisible();
  // BELOW 530 PX THE PALETTE IS A STRIP THAT SCROLLS SIDEWAYS ON PURPOSE, one direction only, which 1.4.10 allows: what is
  // held to it is that no tile is wider than the window and the last one is reached by the keyboard.
  if(await palette.isVisible()){
    const widest=await palette.locator('.palette-node').evaluateAll(ts=>Math.max(...ts.map(t=>t.getBoundingClientRect().width)));
    expect.soft(widest,'no palette tile wider than the window').toBeLessThanOrEqual(320);
    const last=palette.locator('.palette-node').last();
    await last.focus();
    const box=await last.boundingBox();
    expect.soft(box&&box.x>=-1&&box.x+box.width<=321,'the last tile scrolls into the window when focused').toBe(true);
  }
  const step=page.locator('.react-flow__node').first();
  await step.evaluate(el=>el.focus());await page.keyboard.press('Enter');
  const inspector=page.locator('#inspector');
  await expect.soft(inspector,'the Inspector opens at 320 px').toBeVisible();
  if(await inspector.isVisible()){
    expect.soft(await inspector.evaluate(p=>p.scrollWidth-p.clientWidth),'the Inspector scrolls sideways').toBeLessThanOrEqual(1);
    const box=await inspector.boundingBox();
    expect.soft(box.x>=-1&&box.x+box.width<=321,`the Inspector within the window (${Math.round(box.x)} to ${Math.round(box.x+box.width)})`).toBe(true);
  }
});

const DIALOGS=[
  {name:'Help',open:page=>page.locator('#help-button').click()},
  {name:'Identity',open:page=>page.locator('#identity-button').click()},
  {name:'Credentials',open:page=>page.locator('#credentials-button').click()},
  {name:'Configure… (Network isochrone)',open:async page=>{
    await page.locator('[data-view="workflow"]').first().click();
    const id=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='isochrone')?.id);
    await page.locator(`.react-flow__node[data-id="${id}"]`).click();
    await page.locator('#configure-step').click();
  }},
];

test('each dialog takes focus when it opens, keeps it inside while tabbing, and gives it back when it closes',async({page})=>{
  test.setTimeout(120000);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-isochrone');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  for(const d of DIALOGS){
    await d.open(page);
    const dialog=page.locator('dialog[open]').first();
    await expect(dialog,`${d.name} opens`).toBeVisible();
    expect.soft(await dialog.evaluate(x=>x.contains(document.activeElement)),`${d.name}: focus is inside on opening`).toBe(true);
    // Twenty presses of Tab, which goes round any of these dialogs at least once.
    const outside=[];
    for(let i=0;i<20;i++){
      await page.keyboard.press('Tab');
      const where=await dialog.evaluate(x=>x.contains(document.activeElement)?null:(document.activeElement?.id||document.activeElement?.tagName));
      if(where&&where!=='BODY')outside.push(where);
    }
    expect.soft(outside,`${d.name}: Tab never leaves the dialog for the page behind it`).toEqual([]);
    const visible=await page.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return true;
      const s=getComputedStyle(e);return s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0||s.boxShadow!=='none';});
    expect.soft(visible,`${d.name}: the focused control shows its focus`).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]'),`${d.name} closes on Escape`).toHaveCount(0);
    const back=await page.evaluate(()=>document.activeElement&&document.activeElement!==document.body);
    expect.soft(back,`${d.name}: focus goes back to the page, not to nowhere, when it closes`).toBe(true);
  }
});
