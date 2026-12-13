// EVERY WORKED EXAMPLE, OPENED ON A NEW DEVICE (0.228, TODO item 13; the practitioner, 2026-12-12: *"That first
// contact with the application needs to be very convincing and then repeatable."*).
//
//   node scripts/examples-on-a-new-device.mjs <port> [id-suffix ...] [--repos <folder>]
//
// Against a Fieldwork served at 127.0.0.1:<port>, each pinned catalogue example (or those whose id ends with an
// id-suffix) is opened in a fresh browser context: no storage, no cache, no service worker. Every workflow is run;
// where the run waits for a table to be fetched, Fetch and run is clicked, as a person would. Prints OK or STOP for each
// workflow, with the state and the message where it stopped, the hosts reached, and the files the example asked for
// that its repository does not hold at the pinned commit.
//
// The example's files are answered from its checkout at the pinned commit, a sibling of this repository unless
// --repos names the folder that holds them, so an unpushed pin can be checked. Every other service is reached for real,
// except map tiles, so a STOP can be a service's outage. Chromium only. It does not establish that a result is right,
// only that each workflow runs to the end.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
const FW=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=createRequire(FW+'/package.json')('playwright');
const args=process.argv.slice(2),at=args.indexOf('--repos');
const REPOS=at>=0?resolve(args.splice(at,2)[1]):resolve(FW,'..');
const [port,...only]=args;
if(!port){console.error('usage: node scripts/examples-on-a-new-device.mjs <port> [id-suffix ...] [--repos <folder>]');process.exit(2);}
const catalog=JSON.parse(readFileSync(FW+'/widgets/examples.json','utf8')).examples
  .filter(e=>!only.length||only.some(o=>e.id.endsWith(o)));
const b=await chromium.launch();
for(const e of catalog){
  const name=e.repository.split('/').pop(),DIR=`${REPOS}/${name}`;
  if(!existsSync(DIR)){console.log(`## ${e.id}: no checkout`);continue;}
  const ctx=await b.newContext({viewport:{width:1600,height:1000},serviceWorkers:'block'});
  const page=await ctx.newPage();
  const misses=new Set(),hosts=new Set();
  page.on('request',r=>{const h=new URL(r.url()).host;if(!/127\.0\.0\.1/.test(h))hosts.add(h);});
  await page.route(new RegExp(`raw\\.githubusercontent\\.com/[^/]+/${name}/`),route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    try{route.fulfill({status:200,body:execFileSync('git',['-C',DIR,'show',`${e.commit}:${decodeURIComponent(path)}`],{maxBuffer:1<<30,stdio:['ignore','pipe','ignore']}),headers:{'access-control-allow-origin':'*'}});}
    catch{misses.add(path);route.fulfill({status:404,body:''});}
  });
  await page.route(/tile\.openstreetmap\.org|basemaps\.cartocdn|arcgisonline\.com\/ArcGIS\/rest\/services\/World/,r=>r.abort('failed'));
  const base=`http://127.0.0.1:${port}`;
  const t0=Date.now();
  console.log(`## ${e.id.split(':').pop()} (${e.workflowCount} workflows)`);
  try{
    await page.goto(base+'/');await page.evaluate(()=>localStorage.clear());
    await page.goto(base+'/?example=blank');await page.waitForSelector('html[data-ready="true"]',{timeout:60000}).catch(()=>{});
    await page.locator('[data-view="project"]').click();
    await page.locator(`[data-open-example="${e.id}"]`).click();
    await page.locator(`[data-example-status="${e.id}"]`).filter({hasText:/digest matched|Opened/}).waitFor({state:'attached',timeout:300000});
    await page.locator('[data-view="workflow"]').click();
    const options=await page.locator('#workflow-select option').evaluateAll(o=>o.map(x=>[x.value,x.textContent]));
    for(const [value,wname] of options){
      await page.locator('#workflow-select').selectOption(value);await page.waitForTimeout(1000);
      const w0=Date.now();
      await page.locator('#run-button').click({timeout:60000});
      const done=page.locator('#workflow-state').filter({hasText:/Run complete|Not ready|failed|stopped/i});
      await done.waitFor({timeout:600000}).catch(()=>{});
      let state=(await page.locator('#workflow-state').textContent())?.trim();
      let note='';
      if(/Not ready/.test(state)){
        const fetchBtn=page.locator('#toast').getByRole('button',{name:'Fetch and run'});
        if(await fetchBtn.count()){note='(fetched) ';await fetchBtn.click();
          await page.locator('#workflow-state').filter({hasText:/Run complete|failed|stopped/i}).waitFor({timeout:600000}).catch(()=>{});
          state=(await page.locator('#workflow-state').textContent())?.trim();}
      }
      const toast=/Run complete/.test(state)?'':(await page.locator('#toast').textContent().catch(()=>''))?.trim().slice(0,260);
      console.log(`  ${/Run complete/.test(state)?'OK  ':'STOP'} ${note}${wname.slice(0,80)} [${((Date.now()-w0)/1000).toFixed(1)} s]${toast?`\n       ${state} :: ${toast}`:''}`);
    }
  }catch(err){console.log(`  ERROR ${err.message.split('\n')[0]}`);}
  console.log(`  hosts: ${[...hosts].join(', ')}${misses.size?`\n  missing in repo: ${[...misses].join(', ')}`:''}  [${((Date.now()-t0)/1000).toFixed(0)} s]`);
  await ctx.close();
}
await b.close();
