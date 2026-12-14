/** APPLY RULESET SAYS WHAT IT DOES, AND AS SQL (Apply ruleset, 2026-12-12). The practitioner: "Rulesets should allow
 *  for descriptions (text field) of what it does"; and, of a ruleset over a table, "should it show the SQL too?". The
 *  description is written in the rule editor, kept, and shown in the Inspector; a published ruleset's own is shown; once
 *  the table has arrived, the Inspector shows the query that gives the step's table. A made-up line list. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const keys=['id','note'];
const rows=[['A','cough and fever',38.4],['B','rash',36.9],['C','',null]].map(([id,note,v])=>({key:{id,note},value:v}));
const data={kind:'data-table',keys,valueField:'temp',rows,rowCount:rows.length,missingValueCount:1,primaryKey:['id']};
const workflow=params=>({schema:'fieldwork/workflow/1',name:'Described',exampleId:'blank',outputId:'shown',
  nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Visits',keys,valueField:'temp',data}},
    {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'Rules',parameters:{},...params}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Shown',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'r',port:params.ruleset.inputs[0][0]},{id:'e2',from:'r',to:'shown',port:'table'}]});
const load=async(page,w)=>{
  await page.goto('/?example=blank');await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
};

test('rules written on a step: a description written in the editor is kept and shown; their SQL once the table arrives',async({page})=>{
  const errors=collectPageErrors(page);
  await load(page,workflow({ruleset:{id:'urn:fieldwork:ruleset:written-in-this-workflow',version:'1.0.0',title:'Rules written in this workflow',
    inputs:[['subjects','table']],output:'table'},authored:{title:'Rules',mustNotBeReadAs:'a diagnosis',parameters:[],
    fields:[{attribute:'note',predicate:'fwa:note',kind:'term'}],
    rules:[{any:[{all:[{field:'fwa:note',comparator:'contains',value:'cough'}]}],then:[{predicate:'fwa:symptom',value:'fwa:Cough'}]}]}}));
  const inspector=page.locator('#inspector');
  await expect(inspector.locator('[data-ruleset-description]')).toHaveCount(0);
  await page.locator('#configure-step').click();
  const dialog=page.locator('#rule-editor');
  await dialog.locator('#rule-description').fill('Marks a visit whose note mentions a cough.');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  await expect(inspector.locator('[data-ruleset-description]')).toHaveText('What it does. Marks a visit whose note mentions a cough.');
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params.authored.description);
  expect(kept).toBe('Marks a visit whose note mentions a cough.');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="r"]').click();
  await expect(inspector.locator('pre.sql-equivalent')).toContainText(`WHEN ("note" <> '' AND (instr(lower("note"), 'cough') > 0)) THEN 'Cough'`);
  await expect(inspector.locator('pre.sql-equivalent')).toContainText('FROM "Visits";');
  expect(errors).toEqual([]);
});

/** THE PUBLISHED EXTRACT'S CONTRACT AS A QUERY (experiment 254, 2026-12-13): As SQL shows the contract's checks as their
 *  own query, above the rules', and a third family is run and named rather than refused. */
test('the published projection extract shows its contract as a query, and a table with a third family is run, not refused',async({page})=>{
  const errors=collectPageErrors(page);
  const ar6=['site_id','scenario','basis','family','year','quantile'];
  const row=(site,family,v)=>({key:{site_id:site,scenario:'ssp245',basis:'medium',family,year:'2100',quantile:'0.5'},value:v});
  const t={kind:'data-table',keys:ar6,valueField:'value_mm',unit:'millimetre',rows:[row('145','with_vlm',650),row('260','with_gia',590)],rowCount:2,missingValueCount:0};
  const pin={id:'urn:fieldwork:ruleset:extract-contract',version:'1.0.0',title:'Published projection extract',inputs:[['projections','table']],output:'table'};
  const w={schema:'fieldwork/workflow/1',name:'AR6',exampleId:'blank',outputId:'shown',nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Projections',keys:ar6,valueField:'value_mm',data:t}},
    {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'What the projections are',parameters:{},ruleset:pin}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Shown',inputMode:'table'}}],
    edges:[{id:'e1',from:'t',to:'r',port:'projections'},{id:'e2',from:'r',to:'shown',port:'table'}]};
  await load(page,w);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="r"]').click();
  const inspector=page.locator('#inspector');
  const contract=inspector.locator('pre.sql-equivalent[aria-label="The contract’s checks as SQL"], pre.sql-equivalent[aria-label="The contract\'s checks as SQL"]');
  await expect(contract).toContainText(`NOT IN ('with_vlm', 'without_vlm')`);
  // Its key columns as the step reads them, the table's keys, not its columns in the file (review of PR #50).
  await expect(contract).toContainText(`WHERE k.name NOT IN ('site_id', 'scenario', 'basis', 'family', 'year', 'quantile')`);
  await expect(inspector.locator('pre.sql-equivalent').nth(1)).toContainText(`contract: the query above.`);
  expect(errors).toEqual([]);
});
