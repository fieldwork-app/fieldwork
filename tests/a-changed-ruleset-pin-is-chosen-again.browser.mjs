import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

/** A PIN NAMING OTHER RULES IS CHOSEN AGAIN IN CONFIGURE… (0.229, review of PR #50). A run refuses a pin whose digest
 *  is not this build's text, and says to choose the ruleset again in Configure…; Configure… resolved the pin the same
 *  way and threw, so the dialog never opened, and Apply on the same ruleset kept the old digest. Now the dialog opens
 *  and says so, and Apply pins this build's text, its wiring kept. */
const canonical=v=>Array.isArray(v)?`[${v.map(canonical).join(',')}]`:v&&typeof v==='object'
  ?`{${Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`:JSON.stringify(v);
const file=JSON.parse(readFileSync(new URL('../rulesets/seven-one-seven/1.0.0.json',import.meta.url),'utf8'));
const digest=createHash('sha256').update(canonical(file),'utf8').digest('hex');

function workflow(){
  const rows=[['A','2015-05-11','2015-05-20','2015-05-19']];
  const data={kind:'data-table',keys:['id','dt_onset','dt_diag','dt_report'],valueField:'n',
    rows:rows.map(([id,dt_onset,dt_diag,dt_report])=>({key:{id,dt_onset,dt_diag,dt_report},value:1})),rowCount:rows.length,missingValueCount:0};
  return {schema:'fieldwork/workflow/1',name:'7-1-7, pinned to other rules',nodes:[
    {id:'cases',type:'table_input',x:20,y:20,params:{label:'Cases',keys:data.keys,valueField:'n',data}},
    {id:'timely',type:'apply_ruleset',x:320,y:20,params:{label:'7-1-7 timeliness',parameters:{detectionTarget:7,notificationTarget:1,responseTarget:7},
      ruleset:{id:'urn:fieldwork:ruleset:seven-one-seven',version:'1.0.0',sha256:'0'.repeat(64),title:'7-1-7 timeliness',inputs:[['records','table']],output:'table'}}}],
    edges:[{id:'e1',from:'cases',to:'timely',port:'records'}]};
}

test('Configure… opens on a pin naming other rules, and Apply pins this build\'s, keeping the wiring',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'seven.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow()))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="timely"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#ruleset-config');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('names other rules than this build');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  expect(saved.nodes.find(n=>n.id==='timely').params.ruleset.sha256).toBe(digest);
  expect(saved.edges.some(e=>e.to==='timely')).toBe(true);
  expect(errors).toEqual([]);
});
