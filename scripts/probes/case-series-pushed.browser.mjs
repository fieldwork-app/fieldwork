// Usage: PROBE_SIZES=50000,100000,150000 FIELDWORK_TEST_PORT=4197 npx playwright test --config=playwright.config.mjs scripts/probes/case-series-pushed.browser.mjs
// (copy into tests/ to run: the config's testDir is tests). Cases by period pushed in Chromium (0.237 item 34, 2026-12-27):
// 30 cases in March 2024 and one date pushed back by the hour, imported as a workflow, run to a Chart; timed from Run to
// "Run complete" and from Results to the bars drawn, with the heap. The numbers it gave are in widgets/caps.json, series-periods.
import {test,expect} from './fixtures.mjs';
import {importWorkflow} from './import-workflow.mjs';
const keys=['id','onset'];
const make=(typo,period)=>{
  const rows=[...Array.from({length:30},(_,i)=>({key:{id:String(i+1),onset:`2024-03-${String(i+1).padStart(2,'0')}${period==='hour'?'T10:00':''}`},value:1})),
    {key:{id:'31',onset:typo},value:1}];
  return {nodes:[{id:'list',type:'table_input',x:0,y:0,params:{label:'Cases',keys,valueField:'n',
      data:{kind:'data-table',keys,valueField:'n',primaryKey:['id'],rowCount:rows.length,missingValueCount:0,rows}}},
    {id:'curve',type:'case_series',x:300,y:0,params:{label:'Cases',source:'table',rowAsCase:true,dateField:'onset',dateKind:'onset',period}},
    {id:'chart',type:'chart_output',x:600,y:0,params:{label:'Curve'}}],
    edges:[{id:'e1',from:'list',to:'curve',port:'cases'},{id:'e2',from:'curve',to:'chart',port:'records'}]};
};
const before=n=>new Date(Date.UTC(2024,2,1,10)-(n-720)*3600000).toISOString().slice(0,16);
for(const n of (process.env.PROBE_SIZES??'100000,200000,300000,450000,600000').split(',').map(Number))
  test(`${n} periods by the hour`,async({page})=>{
    test.setTimeout(900000);
    await page.goto('/');await page.waitForSelector('html[data-ready]');
    await importWorkflow(page,{schema:'fieldwork/workflow/1',name:'Long series',exampleId:'blank',...make(before(n),'hour')});
    await expect(page.locator('#run-button')).toBeEnabled({timeout:60000});
    const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,80)));
    const t=Date.now();
    await page.locator('#run-button').click();
    await expect(page.locator('#workflow-state')).toContainText(/Run complete|failed|could not|stopped/i,{timeout:800000});
    const ran=Date.now()-t,state=(await page.locator('#workflow-state').textContent({timeout:120000})).trim().slice(0,50);
    const t2=Date.now();await page.locator('[data-view="results"]').click();
    const n0=n;await page.waitForFunction(m=>document.querySelectorAll('svg rect, svg path').length>m,Math.min(n0/2,20000),{timeout:300000,polling:1000}).catch(()=>{});
    const marks=await page.evaluate(()=>document.querySelectorAll('svg rect, svg path').length);
    const heap=await page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1e6));
    console.log(`PROBE ${n}: run ${ran} ms (${state}); results ${Date.now()-t2} ms; heap ${heap} MB; ${marks} marks; errors ${errors.join(' | ')||'none'}`);
  });
