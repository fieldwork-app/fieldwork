import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {importWorkflow} from './import-workflow.mjs';

/** A PREVIEW IS NOT A PICKER'S LIST (Gemini's review of PR #65, note 4). The donut's Preview moves the points the step
 *  would move and counts them, so it must see all of them: the picker's features stop at 500, and a count taken from
 *  the first 500 of a larger layer describes a run that would not happen.
 *
 *  600 points, over that line twice, held on the source: the Preview reads them whole. What must never happen again is
 *  a count of 500 where 600 points arrived.
 *
 *  A layer an upstream step COMPUTED cannot be counted short either, for a different reason: the run remembers such a
 *  layer only while it is small enough to name one by one (NAMEABLE, src/core.ts), so above 500 there is nothing to
 *  count and the Preview says it is waiting. That cap is the run's, not the preview's, and the practitioner's. */
const N=600;
const points=()=>({type:'FeatureCollection',features:Array.from({length:N},(_,i)=>({type:'Feature',id:`p${i+1}`,
  properties:{name:`Home ${i+1}`},geometry:{type:'Point',coordinates:[-0.14+0.00002*(i%30),51.513+0.00002*Math.floor(i/30)]}}))});
const donut={id:'move',type:'donut_geomask',x:400,y:100,params:{label:'Move',innerM:50,outerM:125,seed:42}};
const held=()=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Whole layer, held',
  nodes:[{id:'src',type:'point_input',x:0,y:100,params:{label:'Homes',data:points()}},donut],
  edges:[{id:'e1',from:'src',to:'move',port:'points'}]});

test('the donut\u2019s Preview counts all 600 points the source holds, not the first 500',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await importWorkflow(page,held());
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="move"]').click();
  await page.locator('#inspector-content #configure-step').click();
  await expect(page.locator('#donut-dialog')).toContainText(`${N} points would move.`);
  expect(errors).toEqual([]);
});
