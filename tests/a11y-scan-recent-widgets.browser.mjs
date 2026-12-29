import {test,expect} from './fixtures.mjs';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {scanner,report,scanInspectors} from './a11y-scanner.mjs';

/** THE WIDGETS ADDED IN 0.214 TO 0.226, SCANNED (0.228 item 7, 2026-12-12). tests/a11y-scan.browser.mjs scans six built-in
 *  examples, and none holds a widget added since 0.214. Here each of the seven is placed where it is used: Contour lines
 *  and Spatial autocorrelation in the Rio de Janeiro dengue example, Contour lines and Query tables with SQL in the
 *  sea-level example, Shape a table as a network and Network in the open-access example, each run; One row per value
 *  and Pool estimates, which no example uses, on a blank canvas from their own tests' made-up tables. Each step's
 *  Inspector and every dialog its buttons open, light theme, against WCAG 2.0 A and AA. Chromium, as the Inspector scan. */
test.use({serviceWorkers:'block'});

const catalogue=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples;
const EXAMPLES=[
  {id:'urn:fieldwork:example:brazil-dengue-rj-2024',widgets:['contour_lines','spatial_autocorrelation']},
  {id:'urn:fieldwork:example:sea-level-rise-philippines',widgets:['contour_lines','query_tables']},
  {id:'urn:fieldwork:example:open-access-epi-journals-2026',widgets:['shape_table_as_network','network_output']},
];

// The pinned bytes, from the example's own repository beside this one: the catalogue checks every file's digest.
const served=(example,page)=>{
  const folder=example.repository.split('/').pop(),dir=new URL(`../../${folder}/`,import.meta.url);
  return page.route(new RegExp(`raw\\.githubusercontent\\.com/digital-twin-ph/${folder}/`),route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    try{route.fulfill({status:200,body:execFileSync('git',['-C',dir.pathname,'show',`${example.commit}:${decodeURIComponent(path)}`],{maxBuffer:1<<30})});}
    catch{route.fulfill({status:404,body:''});}
  });
};

for(const {id,widgets} of EXAMPLES)test(`${id.split(':').pop()}: ${widgets.join(' and ')}, each Inspector and its dialogs`,async({page,browserName},info)=>{
  test.skip(browserName==='webkit','Inspector markup is scanned on Chromium, as in tests/a11y-scan.browser.mjs');
  const example=catalogue.find(e=>e.id===id);
  test.skip(!existsSync(new URL(`../../${example.repository.split('/').pop()}/.git`,import.meta.url)),'the example is not checked out beside this repository');
  test.setTimeout(900000);
  const found=[],scan=scanner(page,info,found),dialogsSeen=new Set();
  await served(example,page);
  await page.route(/tile\.openstreetmap\.org|basemaps\.cartocdn|arcgisonline/,route=>route.abort('failed'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${id}"]`).click();
  await expect(page.locator(`[data-example-status="${id}"]`)).toContainText('digest matched',{timeout:300000});
  for(const type of widgets){
    await page.locator('[data-view="widgets"]').click();
    const open=page.locator(`#widgets-view tr[data-widget="${type}"] [data-open-workflow]`).first();
    await expect(open).toBeEnabled({timeout:300000});
    await open.click();
    await expect(page.locator('#workflow-view')).toBeVisible();
    // A run hands each step its inputs, so the Inspector and its dialogs show what a practitioner sees after one.
    // A table fetched by hand waits for Fetch the table, as it does for a practitioner: each is fetched, then the run.
    for(let tries=0;tries<20;tries++){
      await page.locator('#run-button').click();
      await expect(page.locator('#workflow-state')).toContainText(/Run complete|Not ready|failed|stopped/i,{timeout:600000});
      if(!/Not ready/.test(await page.locator('#workflow-state').textContent()??''))break;
      // A table waiting to be fetched is one click, Fetch and run (2026-12-12).
      await page.locator('#toast').getByRole('button',{name:'Fetch and run'}).click();
      await expect(page.locator('#workflow-state')).toContainText(/Run complete|failed|stopped/i,{timeout:600000});
      break;
    }
    await expect(page.locator('#workflow-state')).toContainText('Run complete');
    const ids=await page.evaluate(t=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.filter(n=>n.type===t).map(n=>n.id),type);
    expect(ids.length,`${type} is in the workflow the Widgets view opened`).toBeGreaterThan(0);
    await scanInspectors(page,scan,{ids,label:`${id.split(':').pop()}`,theme:'light',dialogsSeen});
  }
  expect(report(info,found,`recent-${id.split(':').pop()}`)).toEqual([]);
});

// The four no example uses, from the made-up tables of tests/pool-estimates.browser.mjs, tests/one-row-per-value.browser.mjs,
// (2026-12-14) tests/descriptive-statistics.browser.mjs, described by sex, and (2026-12-26) a made-up line list followed to death.
const studies=[['S1',12,100],['S2',3,40],['S3',0,30],['S4',25,150],['S5',8,60]];
const poolRows=studies.flatMap(([study,events,total])=>[{key:{study,measure:'events'},value:events},{key:{study,measure:'total'},value:total}]);
const keys=['Task','Assigned to'];
const NODES=[
  {id:'studies',type:'table_input',x:40,y:40,params:{label:'Studies',keys:['study','measure'],valueField:'count',
    data:{kind:'data-table',keys:['study','measure'],valueField:'count',rows:poolRows,rowCount:poolRows.length,missingValueCount:0},
    wide:{keys:['study'],valueFields:['events','total'],measureKey:'measure'}}},
  {id:'pool',type:'pool_estimates',x:320,y:40,params:{label:'Pooled',estimator:'paule-mandel',hartungKnapp:true,
    studyField:'study',eventsField:'events',totalField:'total'}},
  {id:'tasks',type:'table_input',x:40,y:260,params:{label:'Tasks',keys,valueField:'n',
    data:{kind:'data-table',keys,valueField:'n',primaryKey:['Task'],
      rows:[[['1','Ana, Ben'],1],[['2','Ben'],1],[['3','Ana, Cy'],1]].map(([k,v])=>({key:Object.fromEntries(keys.map((c,i)=>[c,k[i]])),value:v})),
      rowCount:3,missingValueCount:0}}},
  {id:'split',type:'one_row_per_value',x:320,y:260,params:{label:'One row per person'}},
  {id:'people',type:'table_input',x:40,y:480,params:{label:'Line list',keys:['id','sex','outcome'],valueField:'age',
    data:{kind:'data-table',keys:['id','sex','outcome'],valueField:'age',primaryKey:['id'],
      rows:[['1','F','recovered',30],['2','M','died',40],['3','F','recovered',50],['4','M','',null]].map(([id,sex,outcome,age])=>({key:{id,sex,outcome},value:age})),
      rowCount:4,missingValueCount:1}}},
  {id:'describe',type:'descriptive_statistics',x:320,y:480,params:{label:'Described by sex',by:'sex'}},
  {id:'cohort',type:'table_input',x:40,y:700,params:{label:'Followed',keys:['id','admitted','ended','outcome'],valueField:'sex',
    data:{kind:'data-table',keys:['id','admitted','ended','outcome'],valueField:'sex',primaryKey:['id'],
      rows:[['1','2015-05-20','2015-05-30','died','F'],['2','2015-05-21','2015-06-10','discharged','M'],['3','2015-05-22','2015-06-01','died','M'],['4','2015-05-23','','','F']]
        .map(([id,admitted,ended,outcome,sex])=>({key:{id,admitted,ended,outcome},value:sex})),rowCount:4,missingValueCount:0}}},
  {id:'survival',type:'time_to_event',x:320,y:700,params:{label:'Days to death',startField:'admitted',endField:'ended',eventField:'outcome',
    eventValues:['died'],followUpEnds:'2015-07-01',groupBy:'sex',riskAtDays:[14]}}];
const EDGES=[{id:'e1',from:'studies',to:'pool',port:'studies'},{id:'e2',from:'tasks',to:'split',port:'records'},{id:'e3',from:'people',to:'describe',port:'records'},
  {id:'e4',from:'cohort',to:'survival',port:'records'}];

test('pool_estimates, one_row_per_value, descriptive_statistics and time_to_event, each Inspector and its dialogs',async({page,browserName},info)=>{
  test.skip(browserName==='webkit','Inspector markup is scanned on Chromium, as in tests/a11y-scan.browser.mjs');
  test.setTimeout(300000);
  const found=[],scan=scanner(page,info,found);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},{nodes:NODES,edges:EDGES});
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText(/Run complete|Not ready|failed/i,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  await scanInspectors(page,scan,{ids:['pool','split','describe','survival'],label:'blank',theme:'light'});
  expect(report(info,found,'recent-blank')).toEqual([]);
});
