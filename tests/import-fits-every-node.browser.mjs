import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** AN IMPORTED WORKFLOW IS FITTED WHOLE (2026-12-08). Verify (WebKit, CI) found 7-1-7's second node half under the
 *  Inspector after an import over Hagelloch: Hagelloch has a node with the id "cases", the canvas carried its measured
 *  size to the imported "cases", and the fit ran while that was the only node counted as measured, so it framed "cases"
 *  alone at the largest zoom. The order that does it: the opening workflow's fit is waiting for an animation frame when
 *  the import asks for its own; the old frame then fires before React draws the import, clears the import's request, and
 *  leaves React Flow a fit it settles on the first node it measures. The test holds animation frames until the import's
 *  toast appears, which is that order every time. Every node of an imported workflow is inside the canvas. */
const HOLD_FRAMES=()=>{
  const raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window),held=new Map();
  let hold=true,next=1e9;
  window.requestAnimationFrame=cb=>{if(!hold)return raf(cb);held.set(++next,cb);return next;};
  window.cancelAnimationFrame=id=>{if(!held.delete(id))caf(id);};
  new MutationObserver(()=>{if(!hold||!document.body?.textContent?.includes('Workflow imported'))return;
    hold=false;const due=[...held.values()];held.clear();for(const cb of due)cb(performance.now());})
    .observe(document,{subtree:true,childList:true,characterData:true});
};
function workflow(){
  const data={kind:'data-table',keys:['id','dt_onset'],valueField:'n',rows:[{key:{id:'A',dt_onset:'2015-05-11'},value:1}],rowCount:1,missingValueCount:0};
  return {schema:'fieldwork/workflow/1',name:'Two steps',nodes:[
    {id:'cases',type:'table_input',x:20,y:20,params:{label:'Cases',keys:data.keys,valueField:'n',data}},
    {id:'timely',type:'apply_ruleset',x:320,y:20,params:{label:'7-1-7 timeliness',parameters:{detectionTarget:7,notificationTarget:1,responseTarget:7},
      ruleset:{id:'urn:fieldwork:ruleset:seven-one-seven',version:'1.0.0',title:'7-1-7 timeliness',inputs:[['records','table']],output:'table'}}}],
    edges:[{id:'e1',from:'cases',to:'timely',port:'records'}]};
}

test('A workflow imported over one that shares a node id is fitted with every node inside the canvas',async({page})=>{
  const errors=collectPageErrors(page);
  await page.addInitScript(HOLD_FRAMES);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await expect(page.locator('.react-flow__node[data-id="cases"]')).toBeVisible();
  await page.locator('#workflow-file').setInputFiles({name:'two.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow()))});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.react-flow__node[data-id="timely"]')).toBeVisible();
  await expect.poll(async()=>page.evaluate(()=>{
    const pane=document.querySelector('.react-flow').getBoundingClientRect();
    return [...document.querySelectorAll('.react-flow__node')].every(n=>{const r=n.getBoundingClientRect();
      return r.left>=pane.left-1&&r.right<=pane.right+1&&r.top>=pane.top-1&&r.bottom<=pane.bottom+1;});
  }),{timeout:5000}).toBe(true);
  expect(errors).toEqual([]);
});
