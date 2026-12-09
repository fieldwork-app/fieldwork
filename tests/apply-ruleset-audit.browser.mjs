/** THE RULE EDITOR'S FINDINGS from the Apply ruleset audit of 2026-12-08 (docs/audits/apply_ruleset_audit-2026-12-08.md):
 *  ruleset-1, words rules with no otherwise could not be applied; ruleset-2, a column a rule computes was offered to a
 *  condition as a category, without "is more than"; ruleset-6, a setting could not be an operand, removing a part of a
 *  date's last condition removed the rule, and a part of a date could take an existing column's name. And the Inspector of
 *  a published ruleset shows its otherwise. Each test failed before its fix. A made-up line list. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const cases=[['A','2026-01-05','2026-01-09','cough and fever'],['B','2026-01-06','2026-01-20','rash'],['C','2026-01-07','2026-01-08','cough']];
const keys=['id','onset','report','note'];
const rows=cases.map(([id,onset,report,note])=>({key:{id,onset,report,note},value:1}));
const data={kind:'data-table',keys,valueField:'cases',rows,rowCount:rows.length,missingValueCount:0,primaryKey:['id']};
const fields=[{attribute:'onset',predicate:'fwa:onset',kind:'date'},{attribute:'report',predicate:'fwa:report',kind:'date'},
  {attribute:'note',predicate:'fwa:note',kind:'term'}];
const workflowWith=(authored,values={})=>({schema:'fieldwork/workflow/1',name:'Audit',exampleId:'blank',outputId:'shown',
  nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Cases',keys,valueField:'cases',data}},
    {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'Rules',
      ruleset:{id:'urn:fieldwork:ruleset:extract-contract',version:'1.0.0',title:'Rules written in this workflow',
        inputs:[['projections','table']],output:'table'},
      parameters:values,authored:{title:'Rules',mustNotBeReadAs:'a finding',parameters:[],fields,rules:[],...authored}}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Shown',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'r',port:'projections'},{id:'e2',from:'r',to:'shown',port:'table'}]});

const open=async(page,workflow)=>{
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#rule-editor');
  await expect(dialog).toBeVisible();
  return dialog;
};
const days={predicate:'fwa:days',column:'days',unit:'days',compute:{left:{field:'fwa:report'},operator:'minus',right:{field:'fwa:onset'}}};
const week={predicate:'fwa:c_week',column:'week',datePart:{date:'fwa:onset',part:'epi-week'}};

test('ruleset-1: a rule that looks for words, with no otherwise, is applied',async({page})=>{
  const errors=collectPageErrors(page);
  const dialog=await open(page,workflowWith({rules:[
    {any:[{all:[{field:'fwa:note',comparator:'contains',value:'cough'}]}],then:[{predicate:'fwa:symptom',value:'fwa:Cough'}]}]}));
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  expect(errors).toEqual([]);
});

test('ruleset-2: a computed column and a numbered part of a date are compared as numbers',async({page})=>{
  const errors=collectPageErrors(page);
  const dialog=await open(page,workflowWith({rules:[
    {any:[{all:[]}],then:[days]},
    {any:[{all:[]}],then:[week]},
    {any:[{all:[{field:'fwa:days',comparator:'greaterThan',value:7}]}],then:[{predicate:'fwa:late',value:'fwa:Late'}]},
    {any:[{all:[{field:'fwa:c_week',comparator:'greaterThan',value:1}]}],then:[{predicate:'fwa:later_week',value:'fwa:Yes'}]}]}));
  for(const r of [2,3]){
    const comparator=dialog.locator(`[data-rule="${r}"][data-part="comparator"]`);
    await expect(comparator.locator('option[value="greaterThan"]')).toHaveCount(1);
    await expect(comparator).toHaveValue('greaterThan');
  }
  // Case B waited 14 days: late. A and C did not.
  const after=dialog.locator('.rule-live-table').nth(1);
  await expect(after.locator('tbody tr').nth(1)).toContainText('Late');
  await expect(after.locator('tbody tr').nth(0)).not.toContainText('Late');
  expect(errors).toEqual([]);
});

test('ruleset-6: a setting is an operand, a part of a date keeps its rule without conditions, and needs a name of its own',async({page})=>{
  const errors=collectPageErrors(page);
  const dialog=await open(page,workflowWith({
    parameters:[{name:'target_days',meaning:'Most days from onset to report',unit:'unit:DAY',unitLabel:'days'}],
    rules:[
      {any:[{all:[]}],then:[{predicate:'fwa:over',column:'over',unit:'days',compute:{left:{field:'fwa:report'},operator:'minus',right:{field:'fwa:onset'}}}]},
      {any:[{all:[{field:'fwa:note',comparator:'equals',value:'fwa:rash'}]}],then:[week]}]},{target_days:7}));
  // A SETTING AS AN OPERAND.
  const right=dialog.locator('[data-rule="0"][data-then="0"][data-part="right-source"]');
  await expect(right.locator('option[value="setting:target_days"]')).toHaveCount(1);
  await right.selectOption('setting:target_days');
  await expect(right).toHaveValue('setting:target_days');
  // REMOVING THE LAST CONDITION of a part of a date leaves the rule, for every record.
  await dialog.locator('[data-rule="1"][data-part="drop-condition"]').click();
  await expect(dialog.locator('[data-rule="1"][data-then="0"][data-part="dp-part"]')).toHaveCount(1);
  // A NAME OF ITS OWN: "note" is a column of these records.
  const column=dialog.locator('[data-rule="1"][data-then="0"][data-part="column"]');
  await column.fill('note');await column.press('Tab');
  await expect(dialog).toContainText('"note" is already a column of these records');
  expect(errors).toEqual([]);
});

test('ruleset-3: the Inspector of a published ruleset counts its otherwise with its rules',async({page})=>{
  const errors=collectPageErrors(page);
  const workflow=workflowWith({});
  const node=workflow.nodes[1];
  node.params={label:'7-1-7',ruleset:{id:'urn:fieldwork:ruleset:seven-one-seven',version:'2.0.0',title:'7-1-7 timeliness',
    inputs:[['projections','table']],output:'table'},parameters:{detectionTarget:7,notificationTarget:1,responseTarget:7}};
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('.react-flow__node[data-id="r"]').click();
  await expect(page.locator('#inspector-content .standard-rules summary')).toContainText('otherwise');
  expect(errors).toEqual([]);
});
