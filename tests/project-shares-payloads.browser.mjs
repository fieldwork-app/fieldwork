import {test,expect} from './fixtures.mjs';
import {downloadText} from './read-download.mjs';

// A PROJECT FILE CARRIES A SHARED INPUT ONCE (TODO, found 2026-11-30 building the open-access example: three workflows
// reading one 60 MB literature search carried it three times). A second workflow reuses the first one's input under
// From this project; the device keeps one copy, and so does the backup, by digest beside the workflows.
const CSV='date,site,count\n'+Array.from({length:3000},(_,i)=>`2023-06-${String(i%28+1).padStart(2,'0')},site ${i},${i%17}`).join('\n')+'\n';

test('a backup carries an input two workflows share once, and opens with it in both',async({page})=>{
  await page.goto('/?example=blank');
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Shared input');
  await page.locator('#project-subject-input').fill('One dataset, two workflows');
  await page.locator('#project-create').click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#table-file').setInputFiles({name:'visits.csv',mimeType:'text/csv',buffer:Buffer.from(CSV)});
  await page.locator('#table-dialog #config-apply').click();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes
    .find(n=>n.type==='table_input')?.params.dataRef)).toBeTruthy();
  await page.locator('#add-workflow').click();
  const reuse=page.locator('#node-library [data-sibling]').first();
  await expect(reuse).toBeVisible();
  await reuse.click();
  await expect(page.locator('#canvas .node')).toHaveCount(1);

  await page.locator('[data-view="project"]').click();
  const download=page.waitForEvent('download');
  await page.locator('.project-view-block').filter({hasText:'Shared input'}).first().locator('[data-export-project]').click();
  const text=await downloadText(await download);
  const document=JSON.parse(text);
  const flows=document.workflows.map(w=>w.document.workflow??w.document);
  const byRef=new Map();
  for(const [i,flow] of flows.entries())for(const node of flow.nodes){
    const ref=node.params?.dataRef;if(typeof ref!=='string')continue;
    if(!byRef.has(ref))byRef.set(ref,new Set());byRef.get(ref).add(i);
  }
  const shared=[...byRef].filter(([,workflows])=>workflows.size>1).map(([ref])=>ref);
  expect(shared.length).toBeGreaterThan(0);
  for(const ref of shared){
    expect(document.payloads?.[ref],`${ref} is carried beside the workflows`).toBeDefined();
    for(const flow of flows)for(const node of flow.nodes)if(node.params?.dataRef===ref)
      expect(node.params.data,`${ref} is not carried again in "${flow.name}"`).toBeUndefined();
  }

  // AND IT OPENS ON A DEVICE THAT HAS NEVER HELD IT: both workflows get the data back.
  await page.evaluate(async()=>{localStorage.clear();await new Promise(r=>{const q=indexedDB.deleteDatabase('fieldwork');q.onsuccess=q.onerror=q.onblocked=()=>r();});});
  await page.goto('/?example=blank');
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('#workflow-file').setInputFiles({name:'p.json',mimeType:'application/json',buffer:Buffer.from(text)});
  await expect(page.locator('#toast')).toContainText('imported with 2 workflows');
  await expect(page.locator('#toast')).not.toHaveClass(/failure/);
  await expect(page.locator('#canvas .node')).toHaveCount(1);
});
