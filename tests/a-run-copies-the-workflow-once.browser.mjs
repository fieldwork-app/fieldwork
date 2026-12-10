import {test,expect} from './fixtures.mjs';

/** PRESSING RUN, AND OPENING A WORKFLOW, COPY IT ONCE (2026-12-10). Each validation copies the whole workflow; on the DRC
 *  street-networks example, 119 MB, Run copied it three times and validated it twice before its first step, and opening
 *  it did the same, so the page took 13.9 s to take the click. Counted rather than timed: a count does not vary with the
 *  machine. */
const table=(id,label)=>({id,type:'table_input',x:0,y:0,params:{label,keys:['day'],valueField:'n',
  data:{kind:'data-table',keys:['day'],valueField:'n',rowCount:1,missingValueCount:0,rows:[{key:{day:'1'},value:3}]}}});
const copies=page=>page.evaluate(()=>globalThis.__fieldworkWorkflowCopies??0);

test('Run validates the workflow once, and the run uses that copy',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(nodes=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=[{id:'e',from:'t',to:'o',port:'table'}];delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    [table('t','Visits'),{id:'o',type:'table_output',x:300,y:0,params:{label:'Shown'}}]);
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  const before=await copies(page);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  expect(await copies(page)-before).toBe(1);
});

test('the run kept on the device holds its workflow\'s references, not its data, and shows again on reload',async({page})=>{
  // The kept run's record held the whole workflow beside its fingerprint, so deciding whether a kept run still applied
  // read the DRC example's 119 MB network back from the store, 1.6 s, and keeping a run wrote it again. The fingerprint
  // already says the workflow is the one open: its data is the open workflow's, by the same keys.
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-deaths');await page.waitForSelector('html[data-ready]');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await expect.poll(()=>page.evaluate(()=>new Promise(resolve=>{const open=indexedDB.open('fieldwork-runs');
    open.onsuccess=()=>{const db=open.result,all=db.transaction('runs').objectStore('runs').getAll();
      all.onsuccess=()=>resolve(all.result.filter(r=>r&&typeof r==='object'&&'fingerprint' in r)
        .map(r=>{const refs=r.workflow.nodes.filter(n=>typeof n.params?.dataRef==='string');return refs.length>0&&refs.every(n=>!('data' in n.params));}));};
    open.onerror=()=>resolve(null);})),{timeout:15000}).toEqual([true]);
  await page.reload();await page.waitForSelector('html[data-ready]');
  await expect(page.locator('#run-summary')).toContainText('kept from the run of',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  await page.locator('[data-output="spot-map"]').click();
  await expect(page.locator('#map .location[data-layer="pumps"]')).toHaveCount(8,{timeout:20000});
});
