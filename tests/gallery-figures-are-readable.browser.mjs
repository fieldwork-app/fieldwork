import {test,expect} from './fixtures.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** EVERY GALLERY FIGURE READS (the practitioner, 2026-12-20: "Each gallery chart should pass a readability test so we can
 *  adjust them", after "the phylogenetic tree in the gallery probably warrants a whole page treatment because it's hard
 *  to read"). Two qualities, each figure held to both on its own, as it is shown on a 1300 px screen:
 *  - its smallest visible text is at least 14 px as shown, the floor for the practitioner, who has low vision;
 *  - no two visible labels overlap.
 *  Text drawn on a canvas cannot be measured, so a figure drawn on one fails as unmeasured. Each figure's measures are
 *  written to the test's output as gallery-readability.json, so the figures can be adjusted one by one. On the charts
 *  example, checked out beside this repository at the commit the catalogue pins. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-charts/',import.meta.url);
const skip=existsSync(REPO)?false:'example-charts is not checked out beside this repository.';
const FLOOR=14;
/** EACH FIGURE'S CEILING ON HIDDEN MARKS (the practitioner, 2026-12-22: "Agree set per figure ceiling for pass mark"):
 *  the share of its point marks whose centre lies inside another mark, as measured on CEILINGS_MEASURED, rounded up to
 *  the next whole per cent. A figure fails only when it is more crowded than that; a figure not listed is held at
 *  none. A ceiling records today's crowding, it does not call it right: the figures above 10% are listed in TODO
 *  0.236 item 2 to be looked at one by one. Donut geomasking has none: its context points are drawn see-through, as the geoprivacy
 *  notebook NB01 draws them, and a mark drawn as context is not counted (48% hidden before, every dot at full strength). */
const CEILINGS_MEASURED='2026-12-22';
const CEILINGS={
  Notes:{'Scatterplot':0.19,'Filled Circles':0.31,'Line Chart with Markers and Invalid Values':0.25,'Line Chart with Varying Stroke Dash':0.29,
    'Line Chart with Confidence Interval Band':0.35,'Countries whose authors publish together':0.52,'Who writes together in Eurosurveillance':0.85},
  Draft:{'Scatterplot':0.23,'Filled Circles':0.36,'Line Chart with Markers and Invalid Values':0.25,'Line Chart with Varying Stroke Dash':0.29,
    'Line Chart with Confidence Interval Band':0.35,'Countries whose authors publish together':0.31,'Who writes together in Eurosurveillance':0.42}};
const ceilingOf=(where,name)=>CEILINGS[where][name]??0;

test('every figure in the charts example\u2019s gallery reads: 14 px text or more, no labels overlapping',async({page},info)=>{
  test.skip(!!skip,skip);test.setTimeout(900000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1300,height:1600});
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-charts\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="project"]').click();
  const id='urn:fieldwork:example:charts-from-the-worked-examples';
  await page.locator(`[data-open-example="${id}"]`).click();
  await expect(page.locator(`[data-example-status="${id}"]`)).toContainText('digest matched',{timeout:120000});
  await page.locator('[data-view="notes"]').click();
  const pending=page.locator('[data-run-pending]');
  if(await pending.count()){await pending.click();await expect(page.locator('.toast').last()).toContainText('ran',{timeout:800000});}
  await page.locator('[data-view="notes"]').click();
  await page.locator('#notes-view [data-notes-tab="gallery"]').click();
  const measure=async(where,file,shots)=>{
  const panel=page.locator(where);
  await expect(panel.locator('.pub-gallery > .pub-figure').first()).toBeVisible();
  // SETTLED: nothing still drawing, and the page's text the same on two reads a second apart (a first probe measured
  // figures mid-redraw, two drawings of one figure at once).
  await expect(panel.getByText(/^Drawing the (map|network|chart)/)).toHaveCount(0,{timeout:120000});
  let was='';
  await expect.poll(async()=>{const now=await panel.evaluate(el=>el.innerHTML.length+':'+el.querySelectorAll('svg text').length);
    const same=now===was;was=now;return same;},{timeout:120000,intervals:[1000]}).toBe(true);
  const figures=await panel.evaluate((_,where)=>[...document.querySelectorAll(`${where} .pub-gallery > .pub-figure`)].map((fig,i)=>{
    const seen=el=>{for(let e=el;e&&e!==fig;e=e.parentElement){const cs=getComputedStyle(e);
      if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0||e.getAttribute('opacity')==='0'||e.getAttribute('fill-opacity')==='0')return false;}return true;};
    // EVERY PIECE OF TEXT IN THE FIGURE ITSELF, the caption apart: SVG text at its drawn size times the drawing's scale,
    // HTML text at its computed size.
    const drawn=fig.querySelector('[data-figure]')??fig;
    const svgText=[...drawn.querySelectorAll('svg text')].filter(t=>t.textContent.trim()&&seen(t));
    const htmlText=[...drawn.querySelectorAll('*')].filter(e=>!e.closest('svg')&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&seen(e));
    const shown=t=>{const svg=t.ownerSVGElement,vb=svg?.viewBox?.baseVal,k=vb&&vb.width?svg.getBoundingClientRect().width/vb.width:1;
      return parseFloat(getComputedStyle(t).fontSize)*k;};
    const measured=[...svgText.map(t=>[shown(t),t]),...htmlText.map(e=>[parseFloat(getComputedStyle(e).fontSize),e])].filter(([px])=>px>0);
    const sizes=measured.map(([px])=>px);
    const smallest=sizes.length?Math.min(...sizes):null;
    const least=measured.find(([px])=>px===smallest)?.[1];
    const svg=drawn.querySelector('svg'),vb=svg?.viewBox?.baseVal;
    const boxes=svgText.map(t=>({t:t.textContent.trim().slice(0,30),r:t.getBoundingClientRect()})).filter(b=>b.r.width>0);
    const overlapping=[];
    for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){const p=boxes[a].r,q=boxes[b].r;
      if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1)overlapping.push([boxes[a].t,boxes[b].t]);}
    // MARKS HIDDEN BY MARKS (the practitioner, 2026-12-21, "Yes to 1 and 3": a crowding test beside the text test). A
    // point mark -- an SVG circle, or a Vega symbol -- whose centre lies inside another mark as shown cannot be told
    // apart from it: the tree's 1,610 tips were drawn 0.45 px apart at 2 px radius. Measured on a grid, so a figure of
    // thousands of marks is not compared pair by pair.
    // A MARK DRAWN AS CONTEXT, see-through under half (the practitioner, 2026-12-22: a few donuts highlighted and "the rest
    // as subdued", as the geoprivacy notebook NB01 draws them), is not read one by one, so it is not counted.
    const strength=m=>{let k=1;for(let e=m;e&&e!==fig;e=e.parentElement)k*=+getComputedStyle(e).opacity;return k;};
    const pts=[...drawn.querySelectorAll('svg circle, svg .mark-symbol path')].filter(m=>seen(m)&&!m.closest('.role-legend')&&strength(m)>=0.5)
      .map(m=>m.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0)
      .map(r=>({x:r.left+r.width/2,y:r.top+r.height/2,r:Math.min(r.width,r.height)/2}));
    const cell=Math.max(4,...pts.map(p=>p.r))*2,grid=new Map();
    pts.forEach((p,i)=>{const k=Math.floor(p.x/cell)+','+Math.floor(p.y/cell);(grid.get(k)??grid.set(k,[]).get(k)).push(i);});
    let hidden=0;
    pts.forEach((p,i)=>{const gx=Math.floor(p.x/cell),gy=Math.floor(p.y/cell);
      search:for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const j of grid.get((gx+dx)+','+(gy+dy))??[]){
        if(j===i)continue;const q=pts[j];if(Math.hypot(p.x-q.x,p.y-q.y)<q.r){hidden++;break search;}}});
    const caption=fig.querySelector('.pub-caption')?.textContent??'';
    return {n:i+1,name:/Figure \d+\.\s*([^.]*)/.exec(caption)?.[1]?.trim()??'',kind:fig.querySelector('[data-figure]')?.getAttribute('data-figure')??null,
      shownWidth:Math.round(fig.getBoundingClientRect().width),canvas:drawn.querySelectorAll('canvas').length,texts:sizes.length,
      smallestPx:smallest===null?null:+smallest.toFixed(1),smallestText:least?.textContent?.trim().slice(0,40)??null,drawnPx:vb?.width?Math.round(vb.width):null,svgShownPx:svg?Math.round(svg.getBoundingClientRect().width):null,overlaps:overlapping.length,overlapping:overlapping.slice(0,5),marks:pts.length,marksHidden:hidden,hiddenShare:pts.length?+(hidden/pts.length).toFixed(3):0};}),where);
  writeFileSync(info.outputPath(file),JSON.stringify(figures,null,1));
  if(process.env.GALLERY_SHOTS&&shots)for(const n of process.env.GALLERY_SHOTS.split(',').map(Number))
    await panel.locator('.pub-gallery > .pub-figure').nth(n-1).screenshot({path:`${process.env.GALLERY_SHOTS_DIR}/${file.replace('.json','')}-${n}.png`});
  const said=figures.flatMap(f=>[
    ...(f.canvas?[`${f.n} ${f.name}: drawn on a canvas, its text cannot be measured`]:[]),
    ...(f.smallestPx!==null&&f.smallestPx<FLOOR?[`${f.n} ${f.name}: smallest text ${f.smallestPx} px as shown ("${f.smallestText}"), at ${f.shownWidth} px wide, drawn ${f.drawnPx} px wide`]:[]),
    ...(f.overlaps?[`${f.n} ${f.name}: ${f.overlaps} pairs of labels overlap, such as ${f.overlapping.map(p=>`"${p[0]}" and "${p[1]}"`).slice(0,2).join(', ')}`]:[])]);
  return {figures,said};};
  // ON THE NOTES TAB, between the palette and the Inspector: one to a row where two do not fit.
  const notes=await measure('#notes-view [data-notes-panel="gallery"]','gallery-readability-notes.json',true);
  // IN DRAFT, the whole window: two to a row, the tree and the networks full width.
  await page.locator('#notes-view [data-publication]').first().click();
  await expect(page.locator('#publication-view .pub-kicker')).toHaveText('Gallery');
  const draft=await measure('#publication-view .publication-page','gallery-readability-draft.json',true);
  const [first,second]=await page.locator('#publication-view .pub-gallery > .pub-figure').evaluateAll(f=>f.slice(1,3).map(e=>e.getBoundingClientRect().toJSON()));
  expect(Math.abs(first.y-second.y)<2,'two charts to a row in Draft').toBe(true);
  // THE WHOLE TREE ON A PAGE OF ITS OWN (0.236 item 2): the gallery's tree is a summary, and its button opens every
  // tip, 5 px apart, with an axis; a clade's square collapses it and its wedge opens it again.
  const tree=page.locator('#publication-view .pub-gallery > .pub-figure').filter({has:page.locator('[data-figure="tree"]')}).first();
  await expect(tree.locator('.phylo-wedge').first()).toBeVisible();
  await tree.getByRole('button',{name:'Open the whole tree'}).click();
  const whole=page.locator('#whole-tree-dialog');
  await expect(whole).toBeVisible();
  const tips=()=>whole.locator('svg circle:not([r="5"])').count();
  const all=await tips();
  expect(all,'every tip drawn').toBeGreaterThan(1500);
  await expect(whole.getByText(/^(Distance from the root, |Date, from the tips)/)).toBeVisible();
  await whole.locator('rect.phylo-node').nth(1).click();
  await expect.poll(tips).toBeLessThan(all);
  await whole.locator('g.phylo-wedge').first().click();
  await expect.poll(tips).toBe(all);
  await whole.getByRole('button',{name:'Collapse as the summary does'}).click();
  await expect.poll(()=>whole.locator('g.phylo-wedge').count()).toBeGreaterThan(5);
  await page.keyboard.press('Escape');
  await expect(whole).toBeHidden();
  for(const [where,{figures,said}] of [['Notes',notes],['Draft',draft]]){
    expect(figures.length,`${where}: the gallery has its figures`).toBeGreaterThan(40);
    expect(said,`${where}: every figure reads`).toEqual([]);
    const crowded=figures.filter(f=>f.hiddenShare>ceilingOf(where,f.name)).map(f=>`${f.n} ${f.name}: ${f.marksHidden} of ${f.marks} marks `
      +`hidden (${Math.round(f.hiddenShare*100)}%), above its ceiling of ${Math.round(ceilingOf(where,f.name)*100)}% measured ${CEILINGS_MEASURED}`);
    expect(crowded,`${where}: no figure more crowded than its ceiling`).toEqual([]);
  }
  expect(errors).toEqual([]);
});
