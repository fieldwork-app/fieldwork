import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** TWO-BY-TWO UNDER THE DECLARED DESIGN (data-2, 2026-12-27). Eight made-up people in two strata, one of one cluster,
 *  the weight, stratum and cluster said in Describe columns… on Tabular data. The Inspector says the measures are
 *  estimated under that design; the run's estimates hold each measure under the design after its unweighted one, and the
 *  result says each group's weighted risk. The figures are svy's, pinned in tests/a-two-by-two-under-a-survey-design.test.mjs. */
const keys=['id','g','ill','w','h','c'];
const people=[['1','x','yes',1,'A','a1'],['2','y','no',2,'A','a1'],['3','x','yes',1,'A','a2'],['4','y','yes',1,'A','a2'],
  ['5','x','no',2,'A','a3'],['6','x','no',1,'A','a3'],['7','y','yes',3,'B','b1'],['8','x','no',1,'B','b1']];
const said=(extra)=>({confirmed:true,origin:'practitioner',...extra});
const list={id:'list',type:'table_input',x:0,y:0,params:{label:'People',keys,valueField:'rows',
  columns:{w:said({role:'weight'}),h:said({role:'stratum'}),c:said({role:'cluster'})},
  data:{kind:'data-table',keys,valueField:'rows',primaryKey:['id'],
    rows:people.map(p=>({key:Object.fromEntries(keys.map((c,i)=>[c,String(p[i])])),value:1})),rowCount:8,missingValueCount:0}}};
const tbt={id:'tbt',type:'two_by_two',x:250,y:0,params:{label:'Ill by group',exposureColumn:'g',exposed:'x',unexposed:'y',
  outcomeColumn:'ill',caseValue:'yes',nonCaseValue:'no',level:95,rowsAreSubjects:true}};
const shown={id:'shown',type:'table_output',x:500,y:0,params:{label:'shown'}};
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});

test('Two-by-two adds each measure under the design declared on the table, beside the unweighted one',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[list,tbt,shown],edges:[edge('list','tbt','records'),edge('tbt','shown','table')]});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  const step=page.locator('.react-flow__node[data-id="tbt"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText(
    'and under the survey’s declared design (weight w, stratum h, cluster c).');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  const estimates=page.locator('main table.two-by-two-estimates').first();
  const names=await estimates.locator('tbody th').allTextContents();
  // Each under the design right after its unweighted one: undeclared, so the arithmetic's names.
  const at=names.indexOf('ratio of row proportions');
  expect(at).toBeGreaterThanOrEqual(0);
  expect(names[at+1]).toBe('ratio of row proportions, under the survey’s design');
  const weighted=estimates.locator('tbody tr').nth(at+1);
  await expect(weighted).toContainText('0.50');
  await expect(weighted).toContainText('Taylor linearization, t on 2 degrees of freedom');
  await expect(page.locator('main').getByText('33.3% of "x" (95% interval 0% to 99.4%) and 66.7% of "y"').first()).toBeVisible();
  expect(errors).toEqual([]);
});
