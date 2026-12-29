// Usage: copy into tests/ (the config's testDir), then
// PROBE_STRATA=10000,100000 PROBE_LEVELS=10000,100000 FIELDWORK_TEST_PORT=4197 FIELDWORK_BROWSERS=chromium npx playwright test tests/.probe-strata.browser.mjs --project=chromium --reporter=line
// Two-by-two pushed past the 1,024 strata and trend levels the kernel once held (0.237 item 34, 2026-12-27): a count
// table imported as a workflow, stratified or scored, run to a table; timed from Run to "Run complete" and from Results
// to the estimates drawn, with the heap.
import {test,expect} from './fixtures.mjs';
test.use({serviceWorkers:'block'});
const flow=(keys,rows,params)=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Pushed',nodes:[
  {id:'counts',type:'table_input',x:20,y:100,params:{label:'Counts',keys,valueField:'n',unit:'people',
    data:{kind:'data-table',keys,valueField:'n',unit:'people',primaryKey:keys,rowCount:rows.length,missingValueCount:0,rows}}},
  {id:'tbt',type:'two_by_two',x:320,y:100,params:{label:'Exposure and illness',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,...params}},
  {id:'out',type:'table_output',x:620,y:100,params:{label:'Exposure and illness'}}],
  edges:[{id:'e1',from:'counts',to:'tbt',port:'records'},{id:'e2',from:'tbt',to:'out',port:'table'}]});
const strata=n=>flow(['s','e','o'],Array.from({length:n},(_,i)=>[['y','ill',1+i%3],['y','well',2],['n','ill',1],['n','well',2+i%2]]
  .map(([e,o,value])=>({key:{s:`s${i}`,e,o},value}))).flat(),{exposureColumn:'e',exposed:'y',unexposed:'n',stratumColumn:'s'});
const levels=n=>flow(['d','o'],Array.from({length:n},(_,k)=>[{key:{d:String(k),o:'ill'},value:10+k%7},{key:{d:String(k),o:'well'},value:20}]).flat(),
  {exposureColumn:'d',exposed:String(n-1),unexposed:'0',trendScores:Array.from({length:n},(_,k)=>({value:String(k),score:k}))});
const probe=(what,n,make,shown)=>test(`${n} ${what}`,async({page})=>{
  test.setTimeout(900000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,80)));
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  // The import waited for as import-workflow.mjs does, with longer: 400,000 rows took more than its 60 s.
  const before=await page.evaluate(()=>Number(document.documentElement.dataset.imported??0));const t0=Date.now();
  await page.locator('#workflow-file').setInputFiles({name:'pushed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(make(n)))});
  await page.waitForFunction(b=>Number(document.documentElement.dataset.imported??0)>b,before,{timeout:600000,polling:1000});
  const imported=Date.now()-t0;
  await expect(page.locator('#run-button')).toBeEnabled({timeout:120000});
  const t=Date.now();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText(/Run complete|failed|could not|stopped/i,{timeout:800000});
  const ran=Date.now()-t,state=(await page.locator('#workflow-state').textContent({timeout:120000})).trim().slice(0,60);
  const t2=Date.now();await page.locator('[data-view="results"]').click();
  // A plain CSS wait, then the row read in the page: a :has(:text()) locator over a 50,000-row table was most of the time.
  const seen=await page.waitForFunction(s=>!!document.querySelector(s),shown,{timeout:300000,polling:200}).then(()=>'drawn',()=>'not drawn');
  const text=await page.evaluate(s=>{const t=document.querySelector(s);
    const row=[...(t?.querySelectorAll('tbody tr')??[])].find(r=>/Mantel-Haenszel/.test(r.querySelector('th')?.textContent??''));
    return (row??t)?.textContent??'';},shown);
  const heap=await page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1e6));
  console.log(`PROBE ${n} ${what}: import ${imported} ms; run ${ran} ms (${state}); results ${Date.now()-t2} ms, ${seen}: ${text.replace(/\s+/g,' ').slice(0,90)}; heap ${heap} MB; errors ${errors.join(' | ')||'none'}`);
});
for(const n of (process.env.PROBE_STRATA??'').split(',').filter(Boolean).map(Number))
  probe('strata',n,strata,'.two-by-two-estimates');
for(const n of (process.env.PROBE_LEVELS??'').split(',').filter(Boolean).map(Number))
  probe('trend levels',n,levels,'[data-trend]');
