import {test,expect} from './fixtures.mjs';

/** A COUNT NAMED FOR WHAT A ROW IS, RENAMED WHERE IT IS READ (PR #59's review, 2026-12-15). Saying in Describe columns…
 *  that each row is a visit names Cases by period's count "visits". A Rate after it, through Select rows, saved its
 *  numerator as "cases" and no longer found it. Saving the words renames the count in the steps after it. */
const keys=['id','date'];
const list={id:'list',type:'table_input',x:0,y:0,params:{label:'Visits',keys,valueField:'age',
  data:{kind:'data-table',keys,valueField:'age',primaryKey:['id'],rowCount:2,missingValueCount:0,
    rows:[{key:{id:'1',date:'2024-01-02'},value:30},{key:{id:'2',date:'2024-01-09'},value:40}]}}};
const nodes=[list,
  {id:'curve',type:'case_series',x:250,y:0,params:{label:'Visits by week',source:'table',rowAsCase:true,dateField:'date',dateKind:'onset',period:'week'}},
  {id:'pick',type:'select_rows',x:500,y:0,params:{label:'Some weeks',keyColumn:'period',values:[]}},
  {id:'rate',type:'rate',x:750,y:0,params:{label:'Rate',source:'table',tableForm:'wide',numeratorField:'cases',denominatorField:'population',
    denominatorUnit:'people',rateKind:'proportion',multiplier:1000,minimumDenominator:0,numeratorPeriod:'',denominatorVintage:''}}];
const edges=[{id:'e1',from:'list',to:'curve',port:'cases'},{id:'e2',from:'curve',to:'pick',port:'records'},{id:'e3',from:'pick',to:'rate',port:'records'}];

test('saying each row is a visit renames the count a Rate after Select rows reads',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},{nodes,edges});
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await expect(async()=>{await page.locator('.react-flow__node[data-id="list"]').click();
    await expect(page.locator('#describe-columns')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await page.locator('#describe-columns').click();
  const dialog=page.locator('#columns-dialog');
  await dialog.locator('#columns-record-one').fill('visit');
  await dialog.locator('#columns-record-many').fill('visits');
  await dialog.locator('#columns-save').click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='rate').params.numeratorField),
    {timeout:20000}).toBe('visits');
});
