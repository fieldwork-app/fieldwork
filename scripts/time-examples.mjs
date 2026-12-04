// HOW FAST EACH WORKED EXAMPLE LOADS, AND WHERE THE TIME GOES (0.213, item 0; the practitioner, 2026-12-03: "We should
// time how fast worked examples load and figure out what can slow them down."). The baseline the gains audit measures
// against (docs/audits/efficiency-and-effectiveness-gains.md).
//
// For each pinned example, in each browser asked for, cold (a fresh browser context: empty cache, no service worker)
// then warm (the same context again): the time from navigation to a usable page (html[data-ready]) and to the example
// open (its "opened" message), both from the start of navigation, the requests and bytes by host during the open, and, in Chromium, the page's JavaScript
// heap at the end. Each repeated --runs times; the median is reported.
//
// Run on the practitioner's laptop, never during a gate. Against the live site, keep --runs low: GitHub Pages rate-limits
// a machine that loads it heavily (each load is about 285 requests), which is reported as rate limited.
// Nothing is written but the --out file.
//
//   node scripts/time-examples.mjs [--base <site URL; package.json homepage by default>] [--browsers chromium,webkit]
//        [--runs 3] [--only south-london-1854,oswego-1940] [--out timing.json]
import {chromium,webkit} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';

const arg=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>0?process.argv[i+1]:fallback;};
const base=arg('base',JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).homepage);
const browsers=arg('browsers','chromium').split(',');
const runs=Number(arg('runs','3'));
const only=arg('only','')?.split(',').filter(Boolean);
const out=arg('out',null);
const OPEN_LIMIT_MS=Number(arg('limit','180000'));

const examples=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
  .map(e=>({id:e.id,slug:e.id.slice(e.id.lastIndexOf(':')+1),title:e.title}))
  .filter(e=>!only?.length||only.includes(e.slug));
const median=xs=>{const s=xs.filter(Number.isFinite).toSorted((a,b)=>a-b);return s.length?s[Math.floor((s.length-1)/2)]:null;};
const engines={chromium,webkit};

async function once(context,browserName,example){
  const page=await context.newPage();
  const byHost={};let requests=0;
  page.on('requestfinished',async request=>{
    requests++;const host=new URL(request.url()).host;
    let bytes=0;try{bytes=(await request.sizes()).responseBodySize;}catch{}
    const h=byHost[host]??={requests:0,bytes:0};h.requests++;h.bytes+=bytes;});
  // Every message is recorded with its time from the start of navigation, by a script that runs before the page's own:
  // a small example can finish opening before the page says it is ready, and its message be gone by then.
  await page.addInitScript(()=>{window.__said=[];const seen=new Set();
    // Sampled every 20 ms rather than watched for new elements: the page reuses its message element and changes its text.
    // The example's own status line too: a later message can replace "opened" within one sample (population models,
    // 2026-12-03, where a step's failure follows the open).
    setInterval(()=>{for(const t of document.querySelectorAll('.toast,[data-example-status]')){const text=t.textContent||'';
      if(text&&!seen.has(text)){seen.add(text);window.__said.push({at:performance.now(),text});}}},20);});
  let response;
  try{response=await page.goto(new URL(`?example=${example.slug}`,base).href,{waitUntil:'commit',timeout:OPEN_LIMIT_MS});}
  catch(error){await page.close();return {ready:null,open:null,outcome:`not loaded: ${String(error.message).split('\n')[0].slice(0,100)}`,requests,byHost,heapMB:null};}
  // GitHub Pages answers heavy loading with HTTP 429 and a page of its own, which never becomes ready: that is the
  // host's limit, not Fieldwork's time, and is kept as such.
  if(response?.status()===429){await page.close();return {ready:null,open:null,outcome:'rate limited (HTTP 429)',requests,byHost,heapMB:null};}
  // Attached, not visible: the mark is on <html>, whose visibility says nothing. A page that never becomes ready is a
  // result, kept as one, not a stop.
  try{await page.waitForSelector('html[data-ready]',{state:'attached',timeout:OPEN_LIMIT_MS});}
  catch{const state=await page.evaluate(()=>({url:location.href,readyState:document.readyState,controlled:!!navigator.serviceWorker?.controller,
      rateLimited:/rate limit exceeded/i.test(document.body?.innerText??'')}))
      .catch(error=>({unresponsive:String(error.message).slice(0,80)}));
    await page.close();return {ready:null,open:null,outcome:state.rateLimited?'rate limited (the host\'s page)':`never ready ${JSON.stringify(state)}`,requests,byHost,heapMB:null};}
  const ready=await page.evaluate(()=>Math.round(performance.now()));
  let open=null,outcome='timed out';
  try{const said=await page.waitForFunction(()=>window.__said.find(s=>/opened\. It is on this device|^Opened .* digest matched|could not|refused|failed/i.test(s.text)),null,{timeout:OPEN_LIMIT_MS});
    const s=await said.jsonValue();open=Math.round(s.at);outcome=/opened\. It is on this device|^Opened .* digest matched/.test(s.text)?'opened':s.text.slice(0,160);}catch{}
  let heapMB=null;
  if(browserName==='chromium'){try{const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
    const {metrics}=await cdp.send('Performance.getMetrics');heapMB=Math.round(metrics.find(m=>m.name==='JSHeapUsedSize').value/1e5)/10;}catch{}}
  await page.close();
  return {ready,open,outcome,requests,byHost,heapMB};
}

const results=[];
for(const browserName of browsers){
  const browser=await engines[browserName].launch();
  for(const example of examples){
    const cold=[],warm=[];
    for(let r=0;r<runs;r++){
      const context=await browser.newContext();
      cold.push(await once(context,browserName,example));
      warm.push(await once(context,browserName,example));
      await context.close();
    }
    const summary=xs=>({readyMs:median(xs.map(x=>x.ready)),openMs:median(xs.map(x=>x.open)),
      outcomes:[...new Set(xs.map(x=>x.outcome))],requests:median(xs.map(x=>x.requests)),
      mb:median(xs.map(x=>Object.values(x.byHost).reduce((n,h)=>n+h.bytes,0)/1e6)),heapMB:median(xs.map(x=>x.heapMB)),
      byHost:xs[0].byHost});
    const row={example:example.slug,browser:browserName,cold:summary(cold),warm:summary(warm)};
    results.push(row);
    const f=v=>v==null?'—':v.toLocaleString('en');
    console.log([row.browser,row.example,`ready ${f(row.cold.readyMs)}/${f(row.warm.readyMs)} ms`,
      `open ${f(row.cold.openMs)}/${f(row.warm.openMs)} ms`,`${f(row.cold.requests)} req`,
      `${row.cold.mb?.toFixed(1)} MB`,`heap ${f(row.cold.heapMB)} MB`,row.cold.outcomes.join('; ')].join(' · '));
  }
  await browser.close();
}
const record={base,measuredAt:new Date().toISOString(),runs,machine:{platform:process.platform,arch:process.arch,
  cpus:(await import('node:os')).cpus().length,memoryGB:Math.round((await import('node:os')).totalmem()/1e9)},results};
if(out)writeFileSync(out,JSON.stringify(record,null,1));
