// WHERE EACH WORKED EXAMPLE'S TIME GOES (0.228, item 5; 0.213's baseline asked for it: "the time divided among the
// network, reading and parsing its files, the kernel, the widgets' runs and drawing, so the fix goes where the time is").
//
// Chromium only: the split is a CPU profile of the page's main thread, which only Chromium's DevTools protocol gives.
// For each pinned example, in a fresh browser context (empty cache, no service worker), two phases each profiled on
// their own: OPEN, from navigation to the example's "opened" message, and RUN, from pressing Run workflow to the run's
// end. Every sample's frame is traced through the build's source maps to the file it was written in, and each file is
// put in one kind by the rules in KINDS below. Time the main thread was idle is WAITING: the network, the device's
// store, workers and decompression, which this profile cannot tell apart; the bytes fetched are given beside it.
// Work in workers is not on the main thread and is not in the split. Each example is repeated --runs times; for each
// phase the run with the median total is kept whole, so its kinds add up.
//
// Run on the practitioner's laptop, never during a gate. Nothing is written but the --out file.
//
//   node scripts/split-example-time.mjs [--base http://localhost:4198/] [--runs 3] [--only drc-street-networks]
//        [--out split.json] [--top 6]
import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const arg=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>0?process.argv[i+1]:fallback;};
const base=arg('base','http://localhost:4198/');
const runs=Number(arg('runs','3'));
const only=arg('only','')?.split(',').filter(Boolean);
const out=arg('out',null);
const top=Number(arg('top','6'));
const LIMIT_MS=Number(arg('limit','600000'));
const root=fileURLToPath(new URL('..',import.meta.url));

const examples=JSON.parse(readFileSync(`${root}widgets/examples.json`,'utf8')).examples
  .map(e=>e.id.slice(e.id.lastIndexOf(':')+1)).filter(slug=>!only?.length||only.includes(slug));

// THE KINDS, first match wins, tested against the source file a frame was written in (or the profile's own names).
const KINDS=[
  ['waiting',f=>f==='(idle)'],
  ['garbage collection',f=>f==='(garbage collector)'],
  ['kernel',f=>f.startsWith('wasm://')||/\.wasm\b/.test(f)||/(^|\/)src\/kernel[^/]*\.ts$/.test(f)||/(^|\/)kernel\//.test(f)],
  ['checks and rules',f=>/eye-\d|validate|validation|n3|ontology|shacl|rules?(-|\.ts)|ruleset|evidence|receipt|semantics/i.test(f)],
  ['reading and parsing',f=>/parse|reader|read-|-read|csv|xlsx|sheet|geojson|gzip|inflate|pbf|osm|extract|netcdf|h5wasm|geotiff|tiff|dataset|payload|store|storage|kept-runs|project|hydrate|digest|idb/i.test(f)],
  // app.ts holds the shell, the dialogs and the run's loop together, so it is given whole rather than guessed at.
  ['app.ts, mixed',f=>/(^|\/)src\/app\.ts$/.test(f)],
  ['drawing and the interface',f=>/maplibre|react|scheduler|xyflow|zustand|map-|-map|chart|vega|cytoscape|render|canvas|draw|legend|svg|figure|-ui\.ts$|inspector|notes|toast|dialog|view|palette|panel|card|layout|\.tsx$/i.test(f)],
  ['widgets’ runs',f=>/(^|\/)src\//.test(f)],
  ['the browser’s own work',f=>f==='(program)'||f==='(native)'],
];
const kindOf=f=>KINDS.find(([,test])=>test(f))?.[0]??'other';

// A SOURCE MAP, decoded once per file: for each generated line, its segments' columns and sources.
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const maps=new Map();
function mapOf(path){
  if(maps.has(path))return maps.get(path);
  let map=null;
  if(existsSync(`${path}.map`)){
    const raw=JSON.parse(readFileSync(`${path}.map`,'utf8'));
    const lines=[];let src=0;
    for(const line of raw.mappings.split(';')){
      const segs=[];let col=0;
      for(const seg of line.split(',')){
        if(!seg)continue;
        const v=[];let shift=0,value=0;
        for(const ch of seg){const d=B64.indexOf(ch);value+=(d&31)<<shift;if(d&32)shift+=5;else{v.push(value&1?-(value>>>1):value>>>1);value=0;shift=0;}}
        col+=v[0];if(v.length>1)src+=v[1];segs.push([col,src]);
      }
      lines.push(segs);
    }
    map={lines,sources:raw.sources.map(s=>s.replace(/^(\.\.\/)+/,''))};
  }
  maps.set(path,map);return map;
}
function sourceOf(frame){
  const {url,functionName,lineNumber,columnNumber}=frame;
  if(!url)return functionName.startsWith('(')?functionName:'(native)';
  if(url.startsWith('wasm://'))return url;
  let path;try{const u=new URL(url);if(!url.startsWith(base))return u.host;path=root+decodeURIComponent(u.pathname.replace(/^\//,''));}catch{return url;}
  const map=mapOf(path);
  if(!map)return path.slice(root.length);
  const segs=map.lines[lineNumber]??[];
  let lo=0,hi=segs.length-1,hit=-1;
  while(lo<=hi){const mid=(lo+hi)>>1;if(segs[mid][0]<=columnNumber){hit=mid;lo=mid+1;}else hi=mid-1;}
  return hit<0?path.slice(root.length):map.sources[segs[hit][1]]??path.slice(root.length);
}

// SELF TIME BY SOURCE FILE: each sample's time to the node it landed in.
function split(profile){
  const byId=new Map(profile.nodes.map(n=>[n.id,n]));
  const byFile=new Map();
  profile.samples.forEach((id,i)=>{
    const ms=(profile.timeDeltas[i+1]??0)/1000;
    const file=sourceOf(byId.get(id).callFrame);
    byFile.set(file,(byFile.get(file)??0)+ms);
  });
  const kinds={};for(const [file,ms] of byFile){const k=kindOf(file);(kinds[k]??={ms:0,files:[]}).ms+=ms;kinds[k].files.push([file,ms]);}
  for(const k of Object.values(kinds)){k.ms=Math.round(k.ms);k.files=k.files.toSorted((a,b)=>b[1]-a[1]).slice(0,top).map(([f,ms])=>[f,Math.round(ms)]);}
  return {totalMs:Math.round([...byFile.values()].reduce((a,b)=>a+b,0)),kinds};
}

async function once(browser,slug){
  const context=await browser.newContext({viewport:{width:1600,height:1000}});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});
  let bytes=0,requests=0;
  page.on('requestfinished',async request=>{requests++;try{bytes+=(await request.sizes()).responseBodySize;}catch{}});
  page.on('dialog',d=>d.dismiss());
  await page.addInitScript(()=>{window.__said=[];const seen=new Set();
    setInterval(()=>{for(const t of document.querySelectorAll('.toast,[data-example-status]')){const text=t.textContent||'';
      if(text&&!seen.has(text)){seen.add(text);window.__said.push({at:performance.now(),text});}}},20);});
  const result={slug};
  await cdp.send('Profiler.start');
  const t0=Date.now();
  await page.goto(new URL(`?example=${slug}`,base).href,{waitUntil:'commit'});
  try{const said=await page.waitForFunction(()=>window.__said.find(s=>/opened\. It is on this device|^Opened .* digest matched|could not|refused|failed/i.test(s.text)),null,{timeout:LIMIT_MS});
    result.openText=(await said.jsonValue()).text.slice(0,120);}catch{result.openText='timed out';}
  result.openMs=Date.now()-t0;result.openRequests=requests;result.openMB=Math.round(bytes/1e5)/10;
  result.open=split((await cdp.send('Profiler.stop')).profile);
  // THE RUN, from pressing Run to the state line saying it ended.
  bytes=0;requests=0;
  await page.waitForTimeout(500);
  await cdp.send('Profiler.start');
  const t1=Date.now();
  await page.locator('#run-button').click();
  try{await page.waitForFunction(()=>/complete|failed|stopped|waiting|could not/i.test(document.querySelector('#workflow-state')?.textContent??'')
      &&!/running/i.test(document.querySelector('#workflow-state')?.textContent??''),null,{timeout:LIMIT_MS});
    result.runText=(await page.locator('#workflow-state').innerText()).slice(0,120);}catch{result.runText='timed out';}
  // WHY A RUN FAILED, in the page's own words: the last failure message shown after Run was pressed.
  if(/failed/i.test(result.runText))result.runText+=': '+(await page.evaluate(()=>window.__said.at(-1)?.text??'')).slice(0,240);
  result.runMs=Date.now()-t1;result.runRequests=requests;result.runMB=Math.round(bytes/1e5)/10;
  result.run=split((await cdp.send('Profiler.stop')).profile);
  try{await cdp.send('Performance.enable');const {metrics}=await cdp.send('Performance.getMetrics');
    result.heapMB=Math.round(metrics.find(m=>m.name==='JSHeapUsedSize').value/1e6);}catch{}
  await context.close();
  return result;
}

const medianBy=(xs,f)=>xs.toSorted((a,b)=>f(a)-f(b))[Math.floor((xs.length-1)/2)];
const browser=await chromium.launch();
const results=[];
for(const slug of examples){
  const tries=[];for(let r=0;r<runs;r++)tries.push(await once(browser,slug));
  const open=medianBy(tries,t=>t.openMs),run=medianBy(tries,t=>t.runMs);
  const row={slug,openMs:open.openMs,openText:open.openText,openRequests:open.openRequests,openMB:open.openMB,open:open.open,
    runMs:run.runMs,runText:run.runText,runRequests:run.runRequests,runMB:run.runMB,run:run.run,heapMB:run.heapMB,
    allOpenMs:tries.map(t=>t.openMs),allRunMs:tries.map(t=>t.runMs)};
  results.push(row);
  const line=phase=>Object.entries(row[phase].kinds).toSorted((a,b)=>b[1].ms-a[1].ms).filter(([,k])=>k.ms>=20)
    .map(([k,v])=>`${k} ${v.ms}`).join(', ');
  console.log(`${slug}\n  open ${row.openMs} ms (${row.openMB} MB): ${line('open')}\n  run  ${row.runMs} ms: ${line('run')} · ${row.runText}`);
}
await browser.close();
const os=await import('node:os');
const record={base,measuredAt:new Date().toISOString(),runs,machine:{platform:process.platform,arch:process.arch,cpus:os.cpus().length,
  memoryGB:Math.round(os.totalmem()/1e9)},kinds:KINDS.map(([k])=>k),results};
if(out)writeFileSync(out,JSON.stringify(record,null,1));
