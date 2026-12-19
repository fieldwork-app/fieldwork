import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** RELATE OFFERS A WIDE FILE'S COLUMNS BEFORE A RUN (0.223, the practitioner's order: "then relate dialog"). Brazil's
 *  incidence workflow: one file read wide, cases and population each selected and totalled by municipality, then Relate
 *  brings the population beside the cases. Before the workflow had run, Bring across offered "variable", the melt's own
 *  key, and not "pop": the file's columns were read from the run's table only. The file's own settings say them. */
const rows=(municipio,casos,pop)=>[{key:{municipio,variable:'casos'},value:casos},{key:{municipio,variable:'pop'},value:pop}];
const table=kept=>({id:'t',type:'table_input',x:20,y:120,params:{label:'Dengue',keys:['municipio','variable'],valueField:'value',
  wide:{keys:['municipio'],valueFields:['casos','pop'],measureKey:'variable'},
  data:{kind:'data-table',keys:['municipio','variable'],valueField:'value',rowCount:kept?4:0,missingValueCount:0,
    rows:kept?[...rows('Areal',923,11765),...rows('Aperibé',267,10893)]:[]}}});
const workflow=kept=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Relate before a run',nodes:[table(kept),
  {id:'sc',type:'select_rows',x:300,y:20,params:{label:'Cases',keyColumn:'variable',values:['casos']}},
  {id:'gc',type:'group_table',x:560,y:20,params:{label:'Cases by municipality',by:['municipio','variable']}},
  {id:'sp',type:'select_rows',x:300,y:240,params:{label:'Population',keyColumn:'variable',values:['pop']}},
  {id:'gp',type:'group_table',x:560,y:240,params:{label:'Population by municipality',by:['municipio','variable'],aggregate:'maximum'}},
  {id:'r',type:'relate_table',x:820,y:120,params:{label:'Population beside the cases',on:'municipio',bring:'',normalisation:'exact'}}],
  edges:[{id:'a',from:'t',to:'sc',port:'records'},{id:'b',from:'sc',to:'gc',port:'records'},{id:'c',from:'t',to:'sp',port:'records'},
    {id:'d',from:'sp',to:'gp',port:'records'},{id:'e',from:'gc',to:'r',port:'records'},{id:'f',from:'gp',to:'r',port:'related'}]});

for(const [name,kept] of [['rows kept in the project',true],['rows fetched on a run, as Brazil\'s are',false]])
test(`Bring across offers the file's "pop" before a run, ${name}`,async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow(kept)))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#relate-config');
  await expect(dialog).toBeVisible();
  const offered=(await dialog.locator('#relate-bring option').evaluateAll(os=>os.map(o=>o.value))).filter(Boolean);
  expect(offered).toContain('pop');
  expect(offered).not.toContain('variable');
  expect(offered).not.toContain('casos');
  // AND THE AS SQL TAB IS THERE WHILE Bring across IS STILL EMPTY (Gemini's review of PR #64, 2026-12-18). Relate's
  // early returns omitted `tabs`, so the tab the Inspector names disappeared exactly while a practitioner was choosing
  // what to bring -- the moment they are most likely to open it to see what the step will do.
  await expect(dialog.locator('[data-config-tab="sql"]')).toBeVisible();
  await dialog.locator('[data-config-tab="sql"]').click();
  await expect(dialog.locator('#relate-config-panel-sql')).toContainText('run the workflow');
  expect(errors).toEqual([]);
});
