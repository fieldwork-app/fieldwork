import {test,expect} from './fixtures.mjs';
import {seedWorkflow} from './seed-workflow.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE PRISMA 2020 FLOW DIAGRAM, from a kept search to the figure (the practitioner, 2026-12-10: "Yes in this batch").
 *  Find literature's kept search, Appraise works' decisions, Appraisal summaries' flow, and a Chart set to draw it in
 *  Configure…. Made-up works; no network. */
const at='2026-12-10T10:00:00.000Z',by={name:'Test Practitioner'};
const work=(k,title)=>({key:k,doi:k,title,year:2021,authors:'A',ids:{},foundIn:['openalex'],authorships:[{name:'A'}]});
const works=[work('10.1/a','Bats near gold mines'),work('10.1/b','Miners and fruit bats'),work('10.1/c','A commentary')];
const search={query:{blocks:[[{concept:'reservoir',term:'bats'}]]},startedAt:at,endedAt:at,by,
  sources:[{source:'openalex',request:'r',startedAt:at,endedAt:at,outcome:'answered',received:4,reported:4}],works};
const decision=(w,stage,d,reasons=[])=>({work:w,stage,decision:d,reasons,by,at});
const decisions=[decision('10.1/a','title-abstract','include'),decision('10.1/b','title-abstract','include'),
  decision('10.1/c','title-abstract','exclude'),decision('10.1/a','full-text','include',['population']),
  decision('10.1/b','full-text','exclude',['setting'])];

test.use({serviceWorkers:'block'});
test('a kept search and its decisions drawn as the PRISMA 2020 flow diagram, chosen in Chart’s Draw',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  await seedWorkflow(page,{nodes:[
    {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
      data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'reservoir',term:'bats'},value:null}]}}},
    {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
      sources:['openalex'],search:{items:[search]}}},
    {id:'appraise',type:'appraise_works',x:600,y:20,params:{label:'Appraise works',appraisal:{decisions}}},
    {id:'flow',type:'appraised_works_table',x:900,y:20,params:{label:'Appraisal summaries',mart:'flow'}},
    {id:'chart',type:'chart_output',x:1200,y:20,params:{label:'Flow of works'}}],
    edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'},
      {id:'c',from:'appraise',to:'flow',port:'works'},{id:'d',from:'flow',to:'chart',port:'records'}]});
  await page.locator('[data-view="workflow"]').click();
  // A first run, so Draw can say which forms suit the table.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60_000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="chart"]').click();
  await page.locator('#inspector-content #configure-step').click();
  await expect(page.locator('#chart-figure optgroup[label="Suits these data"] option[value="flow"]')).toHaveCount(1);
  await page.locator('#chart-figure').selectOption('flow');
  await expect(page.locator('[data-draw-because]')).toContainText('route, stage, box and reason name each box of the flow');
  await expect(page.locator('#chart-config svg.prisma-flow')).toContainText('Reports of included studies (n = 1)');
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('as a PRISMA 2020 flow diagram');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60_000});
  await page.locator('[data-view="results"]').click();
  const svg=page.locator('#bars-panel svg.prisma-flow');
  for(const said of ['OpenAlex (n = 4)','Duplicate records removed (n = 1)','Records screened (n = 3)','Records excluded (n = 1)',
    'Reports assessed for eligibility (n = 2)','Reports excluded (n = 1)','Setting (n = 1)','Reports of included studies (n = 1)'])
    await expect(svg).toContainText(said);
  await expect(page.locator('#result-metrics')).toContainText('1 report of included studies');
  await page.screenshot({path:'test-results/prisma-flow.png',fullPage:true});
  expect(errors).toEqual([]);
});
