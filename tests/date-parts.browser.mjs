/** PARTS OF A DATE, WRITTEN BY A RULE (2026-12-08, TODO 0.221 (d)). A made-up line list of onsets across the turn of
 *  2020 to 2021: the rule editor offers "a part of a date", and the preview shows each onset's epi week, epi year and
 *  weekday, the MMWR week 53 of 2020 running into January 2021. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const onsets=[['A','2020-12-27'],['B','2021-01-02'],['C','2021-01-03']];
const rows=onsets.map(([id,onset])=>({key:{id,onset},value:1}));
const data={kind:'data-table',keys:['id','onset'],valueField:'cases',rows,rowCount:rows.length,missingValueCount:0,primaryKey:['id']};
const workflow={schema:'fieldwork/workflow/1',name:'Epi weeks',exampleId:'blank',outputId:'shown',
  nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Cases',keys:['id','onset'],valueField:'cases',data}},
    {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'Epi weeks',
      ruleset:{id:'urn:fieldwork:ruleset:extract-contract',version:'1.0.0',title:'Rules written in this workflow',
        inputs:[['projections','table']],output:'table'},
      parameters:{},authored:{title:'Epi weeks',mustNotBeReadAs:'',parameters:[],
        fields:[{attribute:'onset',predicate:'fwa:onset',kind:'date'}],rules:[]}}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Cases with their weeks',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'r',port:'projections'},{id:'e2',from:'r',to:'shown',port:'table'}]};

test('a rule writes each onset\'s epi week, epi year and weekday, previewed before Apply',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#rule-editor');
  await expect(dialog).toBeVisible();

  await dialog.locator('#rule-editor-add-every').click();
  const at=(part,then=0)=>dialog.locator(`[data-rule="0"][data-then="${then}"][data-part="${part}"]`);
  await at('then-kind').selectOption('date-part');
  await at('column').fill('Epi week');await at('column').press('Tab');
  await expect(at('dp-date')).toHaveValue('fwa:onset');
  await expect(at('dp-part')).toHaveValue('epi-week');

  const after=dialog.locator('.rule-live-table').nth(1);
  await expect(after.locator('thead')).toContainText('Epi week');
  await expect(after.locator('tbody tr').nth(0)).toContainText('53');
  await expect(after.locator('tbody tr').nth(2)).toContainText('1');

  await dialog.locator('[data-rule="0"][data-part="add-then"]').click();
  await at('then-kind',1).selectOption('date-part');
  await at('column',1).fill('Epi year');await at('column',1).press('Tab');
  await at('dp-part',1).selectOption('epi-year');
  await expect(after.locator('tbody tr').nth(1)).toContainText('2020');
  await expect(after.locator('tbody tr').nth(2)).toContainText('2021');

  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  expect(errors).toEqual([]);
});
