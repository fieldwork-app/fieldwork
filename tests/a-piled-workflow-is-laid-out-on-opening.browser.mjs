import {test,expect} from './fixtures.mjs';

/** A WORKFLOW OPENED WITH ITS WIDGETS ON TOP OF ONE ANOTHER IS LAID OUT (0.228, 2026-12-12). The practitioner: *"when I
 *  launch the gallery worked example many workflows have all the widgets on top of one another. Not nice impression for
 *  a user seeing it for the first time."* 38 of the gallery's 46 workflows opened so. Laid out once, on opening, where
 *  two widgets overlap; a workflow whose widgets do not is left where its author put them. */
const pts=(id,label,x,y)=>({id,type:'point_input',x,y,params:{label,data:{type:'FeatureCollection',
  features:[{type:'Feature',id:'p',properties:{name:'P'},geometry:{type:'Point',coordinates:[29,1]}}]}}});
const wf=(name,at)=>({schema:'fieldwork/workflow/1',name,exampleId:'blank',
  nodes:[pts('a','Cases',...at[0]),pts('b','Clinics',...at[1]),
    {id:'d',type:'measure_distance',x:at[2][0],y:at[2][1],params:{label:'Distance',unit:'kilometres'}}],
  edges:[{id:'e1',from:'a',to:'d',port:'points'},{id:'e2',from:'b',to:'d',port:'candidates'}]});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
const overlap=page=>page.locator('.react-flow__node').evaluateAll(els=>{
  const r=els.map(e=>e.getBoundingClientRect());
  return r.some((a,i)=>r.some((b,j)=>j>i&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom));});
const open=async(page,workflow)=>{
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await expect(page.locator('.react-flow__node')).toHaveCount(3);
};

test('widgets on top of one another are laid out when the workflow opens, and Undo puts them back',async({page})=>{
  await open(page,wf('Piled',[[40,40],[40,40],[60,50]]));
  await expect.poll(()=>overlap(page)).toBe(false);
  // Without a message over the canvas: the steps a person reaches for first stay clear.
  await expect(page.locator('#toast')).not.toContainText('on top of one another');
  for(const id of ['a','b','d'])await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  const w=await saved(page);
  expect(w.nodes.find(n=>n.id==='d').x).toBeGreaterThan(w.nodes.find(n=>n.id==='a').x);
  await page.locator('#undo-button').click();
  await expect.poll(async()=>(await saved(page)).nodes.map(n=>[n.x,n.y])).toEqual([[40,40],[40,40],[60,50]]);
});

test('a workflow whose widgets only touch opens where its author put them',async({page})=>{
  // Steps about 140 px tall placed 120 apart touch, as an author's close arrangement does (the census example's 15%).
  const at=[[0,0],[0,120],[700,200]];
  await open(page,wf('Placed',at));
  await page.waitForTimeout(800);
  expect((await saved(page)).nodes.map(n=>[n.x,n.y])).toEqual(at);
});
