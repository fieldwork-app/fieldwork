import {test,expect} from './fixtures.mjs';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';

/** THE STEP A RUN STOPS AT IS BROUGHT INTO VIEW (the practitioner, 2026-12-12: *"when the workflow stops at a node for any
 *  reason, then toast shows up, sometimes that happens in large workflows where the affected node highlighted in red
 *  halo may be out of site or zoomed out and too tiny. What needs to happen is when workflow stops at a node the canvas
 *  should zoom to the node at least 100% and center it so the user knows which widget is affected and reads the toast
 *  with it in view."*). The sea-level example's Manila workflow, the largest, fitted to the screen at under 100%: a table
 *  that waits to be fetched, then a raster whose window cannot be reached, each centred at 100%; and the third workflow's run stopped at a raster. Chromium. */
test.use({serviceWorkers:'block'});

const ID='urn:fieldwork:example:sea-level-rise-philippines';
const example=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id===ID);
const DIR=new URL('../../example-2026-sea-level-rise-philippines/',import.meta.url);
const LARGEST='Where is the ground below the 2100 sea level at Manila?';
const WAITS='AR6 projections at the gauges';
const THIRD='Which facilities stand on ground below the sea level projected for 2100?';

/** The canvas's zoom, and how far the node's centre is from the canvas's centre, in screen pixels. */
const placed=(page,label)=>page.evaluate(label=>{
  const pane=document.querySelector('.react-flow').getBoundingClientRect();
  const scale=Number(/scale\(([\d.]+)\)/.exec(document.querySelector('.react-flow__viewport').style.transform)?.[1]??0);
  const node=[...document.querySelectorAll('.react-flow__node')].find(n=>n.querySelector('.node-heading strong')?.textContent===label);
  const r=node.getBoundingClientRect();
  return {scale,dx:Math.abs(r.left+r.width/2-(pane.left+pane.width/2)),dy:Math.abs(r.top+r.height/2-(pane.top+pane.height/2))};
},label);

test('a step that waits, a fetch that fails and a run that stops are each centred at 100% or more',async({page,browserName})=>{
  test.skip(browserName==='webkit','the example tests run on Chromium');
  test.skip(!existsSync(new URL('.git',DIR)),'the example is not checked out beside this repository');
  test.setTimeout(300000);
  let windowsReachable=true,projectionsReachable=false;
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-sea-level-rise-philippines\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    if(path.endsWith('ar6-projections-philippine-gauges.csv')&&!projectionsReachable)return route.abort('internetdisconnected');
    if(path.startsWith('windows/')&&!windowsReachable)return route.abort('internetdisconnected');
    try{route.fulfill({status:200,body:execFileSync('git',['-C',DIR.pathname,'show',`${example.commit}:${decodeURIComponent(path)}`],{maxBuffer:1<<30}),
      headers:{'access-control-allow-origin':'*'}});}
    catch{route.fulfill({status:404,body:''});}
  });
  await page.route(/cdn\.proj\.org|tile\.openstreetmap\.org|basemaps\.cartocdn|arcgisonline/,route=>route.abort('failed'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:120000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#workflow-select').selectOption({label:LARGEST});
  await page.locator('#fit-button').click();
  await expect.poll(async()=>(await placed(page,WAITS)).scale,{message:'the whole workflow fits under 100%'}).toBeLessThan(1);

  // A STEP THAT WAITS: the projections are not fetched yet.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Not ready',{timeout:60000});
  await expect.poll(async()=>{const p=await placed(page,WAITS);return p.scale>=1&&p.dx<4&&p.dy<4;},
    {message:`${WAITS} is centred at 100% or more`,timeout:5000}).toBe(true);

  // A FETCH THAT FAILS brings its step into view too.
  await page.locator('#fit-button').click();
  await expect.poll(async()=>(await placed(page,WAITS)).scale).toBeLessThan(1);
  await page.locator('#toast').getByRole('button',{name:'Fetch and run'}).click();
  await expect(page.locator('#toast')).toContainText('could not be fetched',{timeout:60000});
  await expect.poll(async()=>{const p=await placed(page,WAITS);return p.scale>=1&&p.dx<4&&p.dy<4;},
    {message:'the step whose fetch failed is centred at 100% or more',timeout:5000}).toBe(true);

  // A RUN THAT STOPS: the third workflow, its projections fetched, its rasters' windows out of reach.
  windowsReachable=false;projectionsReachable=true;
  await page.locator('#workflow-select').selectOption({label:THIRD});
  await page.locator('#fit-button').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Not ready',{timeout:60000});
  await page.locator('#toast').getByRole('button',{name:'Fetch and run'}).click();
  await expect(page.locator('#workflow-state')).toContainText('Run failed',{timeout:120000});
  const stopped=/^“(.+?)” stopped the workflow/.exec(await page.locator('#toast').textContent()??'')?.[1];
  expect(stopped,'the run stopped at a named step').toBeTruthy();
  await expect.poll(async()=>{const p=await placed(page,stopped);return p.scale>=1&&p.dx<4&&p.dy<4;},
    {message:`${stopped} is centred at 100% or more`,timeout:5000}).toBe(true);
});
