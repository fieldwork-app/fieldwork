import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A LITERATURE SEARCH IS KEPT IN THE PAYLOAD STORE, as a satellite catalog search is (experiment 182). Every page read
 *  (0.210), three terms gave 25,634 works and an 85 MB search, and local storage holds about 5 MB: a search kept inline
 *  could not be saved, and the node was lost on reload. Here 6,000 made-up works, about 7 MB. */
const works=Array.from({length:6000},(_,i)=>({key:`10.1/w${i}`,doi:`10.1/w${i}`,title:`Work ${i} `+'x'.repeat(600),year:2020+i%6,
  authors:'A. Author, B. Author',ids:{},foundIn:['openalex'],openAccess:true,abstract:'y'.repeat(500)}));
const search={query:{blocks:[[{concept:'c',term:'field epidemiology'}]]},startedAt:'2026-11-30T00:00:00Z',endedAt:'2026-11-30T00:01:00Z',
  by:{name:'Test Practitioner'},sources:[{source:'openalex',request:'https://api.openalex.org/works',startedAt:'2026-11-30T00:00:00Z',
    endedAt:'2026-11-30T00:01:00Z',outcome:'answered',received:6000,reported:6000}],works};
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'A large search',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,
      rows:[{key:{concept:'c',term:'field epidemiology'},value:null}]}}},
  {id:'lit',type:'find_literature_for_terms',x:320,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},
  {id:'works',type:'table_output',x:640,y:20,params:{label:'Works found'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'works',port:'table'}]};

test.use({serviceWorkers:'block'});
test('a search larger than local storage is kept in the payload store and read back after a reload',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'large.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.react-flow__node[data-id="lit"]')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>{const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1')||'{}');
    const lit=w.nodes?.find(n=>n.id==='lit');return lit?{inline:!!lit.params.search,ref:lit.params.searchRef??''}:null;}),{timeout:30000})
    .toEqual({inline:false,ref:expect.stringMatching(/^search-1-/)});
  await page.reload();await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="lit"]').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('6,000 works kept',{timeout:30000});
  expect(errors).toEqual([]);
});
