// Usage: node scripts/probes/point-grid-pushed.mjs '[["Western Province, Rwanda","RWA/ADM1","Western Province",250]]'
// Point grid pushed end to end in the browser (0.237 item 34): a real boundary as the study area, Point grid with its
// two refusals raised in the code the page loads (the tree untouched), then a Map and a Table. Timed from Run to
// "Run complete", then to the map and table drawn, and whether the page still answers.
import {readFileSync,readdirSync} from 'node:fs';
const ROOT=new URL('../../',import.meta.url).pathname,B=new URL('../../../boundaries/',import.meta.url).pathname;
const {chromium}=await import(ROOT+'node_modules/playwright/index.mjs');
// The built file that holds a message: chunk names change with every build.
const chunkWith=text=>readdirSync(ROOT+'build/chunks').filter(f=>f.endsWith('.js')).find(f=>readFileSync(ROOT+'build/chunks/'+f,'utf8').includes(text));
const BASE=process.env.BASE||'http://127.0.0.1:4198',LIMIT=Number(process.env.LIMIT_MS||600000);
const CHUNK=chunkWith('too many grid cells');
// Cases as JSON: [[label, boundaries level, unit name, spacing in metres], ...]
const cases=JSON.parse(process.argv[2]);
const load=(dir,name)=>{const rows=readFileSync(B+dir+'/units.csv','utf8').trim().split('\n').map(l=>l.split(','));
  const h=rows[0],r=rows.find(x=>x[h.indexOf('shapeName')]===name);
  const g=JSON.parse(readFileSync(`${B}${dir}/parts/${r[h.indexOf('part')]}`,'utf8'));
  const f=g.type==='FeatureCollection'?g.features.find(x=>x.properties.shapeName===name)??g.features[0]:g.type==='Feature'?g:{geometry:g};
  return f.geometry;};
const browser=await chromium.launch({args:['--enable-precise-memory-info']});
for(const [label,dir,name,spacing] of cases){
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1600,height:1000}});
  await context.route(`**/build/chunks/${CHUNK}`,async route=>{const res=await route.fetch();
    route.fulfill({response:res,body:(await res.text()).replace('>1e4)throw','>1e12)throw').replace('>=2e3)throw','>=1e12)throw')});});
  await context.addInitScript(()=>{try{localStorage.setItem('fieldwork-seen-version-v1','0.237.0');}catch{}});
  const page=await context.newPage();
  const heap=()=>page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1e6)).catch(()=>null);
  const out={label,spacing};
  try{
    await page.goto(BASE+'/?example=blank');await page.waitForSelector('html[data-ready]',{timeout:120000});
    const geometry=load(dir,name);
    const w={schema:'fieldwork/workflow/1',name:'Grid',nodes:[
      {id:'area',type:'study_area',x:0,y:0,params:{label:label,source:'drawn',selectionMode:'polygon',geometry}},
      {id:'grid',type:'point_grid',x:300,y:0,params:{label:'Point grid',spacingM:spacing}},
      {id:'map',type:'map_output',x:600,y:0,params:{label:'Grid map'}},
      {id:'tab',type:'table_output',x:600,y:300,params:{label:'Grid table'}}],
      edges:[{id:'e1',from:'area',to:'grid',port:'area'},{id:'e2',from:'grid',to:'map',port:'points'},{id:'e3',from:'area',to:'map',port:'area'},
        {id:'e4',from:'grid',to:'tab',port:'points'}]};
    const before=await page.evaluate(()=>Number(document.documentElement.dataset.imported??0));
    await page.locator('#workflow-file').setInputFiles({name:'grid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
    await page.waitForFunction(b=>Number(document.documentElement.dataset.imported??0)>b,before,{timeout:120000});
    await page.locator('[data-view="workflow"]').click({timeout:30000}).catch(()=>{});
    let t=Date.now();
    await page.locator('#run-button').click({timeout:30000});
    await page.locator('#workflow-state').filter({hasText:/Run complete|failed|refused|cannot|Not ready|stopped/i}).waitFor({timeout:LIMIT});
    out.runMs=Date.now()-t;out.said=(await page.locator('#workflow-state').innerText()).trim().slice(0,160);out.heapAfterRunMB=await heap();
    if(/Run complete/.test(out.said)){
      t=Date.now();await page.locator('[data-view="results"]').click({timeout:LIMIT});
      await page.getByRole('tab',{name:'Grid map'}).click({timeout:LIMIT});
      await page.locator('#map-panel svg, #map-panel canvas, .catchment-leaflet').first().waitFor({timeout:LIMIT});
      out.mapMs=Date.now()-t;
      t=Date.now();await page.getByRole('tab',{name:'Grid table'}).click({timeout:LIMIT});
      await page.locator('#table-panel table').first().waitFor({timeout:LIMIT});out.tableMs=Date.now()-t;
      t=Date.now();await page.locator('[data-view="workflow"]').click({timeout:30000});out.answersMs=Date.now()-t;
      out.points=await page.evaluate(()=>{const s=document.querySelector('#table-panel')?.innerText.match(/([\d,]+)\s+(rows|records|points)/);return s?.[0]??null;});
      out.heapEndMB=await heap();
    }
  }catch(e){out.failed=String(e.message).split('\n')[0].slice(0,200);out.heapMB=await heap();}
  console.log(JSON.stringify(out));
  await context.close();
}
await browser.close();
