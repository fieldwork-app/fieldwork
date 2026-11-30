import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** PR #13'S REVIEW, IN THE APPLICATION. A saved search is read back from a workflow anyone may share, so each of its
 *  works is untrusted: a year that is not a number is not drawn, and nothing in it becomes markup. And the Configure
 *  dialog's code, loaded on first use, can fail to arrive: the Inspector then says so, instead of nothing happening. */
test.use({serviceWorkers:'block'});
const work=(over)=>({key:'10.1/x',doi:'10.1/x',title:'A work',authors:'A. Author',venue:'A journal',foundIn:['openalex'],ids:{},...over});
const workflow=works=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Review 13',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'disease',term:'Ebola'},value:null}]}}},
  {id:'lit',type:'find_literature_for_terms',x:320,y:20,params:{label:'Find literature',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[{id:'s1',query:{blocks:[{concept:'disease',terms:['Ebola']}]},by:{name:'Someone'},
      startedAt:'2026-11-29T00:00:00.000Z',endedAt:'2026-11-29T00:00:01.000Z',
      sources:[{source:'openalex',request:'https://api.openalex.org/works',startedAt:'2026-11-29T00:00:00.000Z',endedAt:'2026-11-29T00:00:01.000Z',outcome:'answered',received:2,notes:[]}],
      works}]}}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'}]});
const open=async(page,wf)=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'r.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="lit"]').click();
};

test('a year from a shared workflow that is not a number is not drawn, and is never markup',async({page})=>{
  const errors=collectPageErrors(page);
  await open(page,workflow([work({year:'<b data-injected>2020</b>'}),work({key:'10.1/y',doi:'10.1/y',title:'Another',year:2021})]));
  await page.locator('#inspector-content #configure-step').click();
  const rows=page.locator('#literature-config [data-lit-work]');
  await expect(rows).toHaveCount(2);
  await expect(page.locator('#literature-config [data-injected]')).toHaveCount(0);
  await expect(rows.nth(0).locator('td').nth(1)).toHaveText('');
  await expect(rows.nth(1).locator('td').nth(1)).toHaveText('2021');
  expect(errors).toEqual([]);
});

test('when the Configure dialog cannot be loaded, the Inspector says so',async({page})=>{
  const errors=collectPageErrors(page);
  await page.route(/\/chunks\/literature-config-/,route=>route.abort('failed'));
  await open(page,workflow([work({year:2020})]));
  await page.locator('#inspector-content #configure-step').click();
  await expect(page.locator('#inspector-content [data-lit-load-error]')).toContainText('could not be loaded');
  await expect(page.locator('#inspector-content [data-lit-load-error]')).toContainText('Reload');
  await expect(page.locator('#literature-config')).toHaveCount(0);
  expect(errors).toEqual([]);
});
