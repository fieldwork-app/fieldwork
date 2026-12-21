import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {runOpened} from './run-opened.mjs';
import {importWorkflow} from './import-workflow.mjs';
import {geoprivacyExample} from '../build/geoprivacy-example.js';

/** THE DONUT KEPT WITHIN A BOUNDARY AND OUT OF WATER (TODO item 41, 2026-12-20), in the app: the ports, the Preview by the
 *  run's own function, the Result, and the flag naming each point moved without them. Snow's 250 deaths, a block that
 *  leaves some of them outside, and a pond inside it. */
const rect=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
const workflow=()=>{
  const w=geoprivacyExample();
  const layer=(id,label,box,x,y)=>({id,type:'polygon_input',x,y,params:{label,data:{features:[{type:'Feature',id,properties:{name:label},geometry:rect(...box)}]}}});
  w.nodes.push(layer('block','Block',[-0.1395,51.5122,-0.1335,51.5155],0,700),layer('pond','Pond',[-0.1370,51.5130,-0.1360,51.5140],0,850));
  w.edges.push({id:'block-move',from:'block',to:'move',port:'polygons'},{id:'pond-move',from:'pond',to:'move',port:'water'});
  return {...w,exampleId:'blank',name:'Donut kept within'};
};
test('a donut kept within a block and out of a pond says how many it kept, and flags each point it could not',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await importWorkflow(page,workflow());
  await runOpened(page,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  const widget=page.locator('.react-flow__node[data-id="move"]');
  await expect(widget.locator('.node')).toHaveClass(/alerting/);
  await widget.click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector).toContainText('inside the polygon it started in and out of the water');
  await expect(inspector.locator('.detail-row',{hasText:'Kept inside'})).toContainText(/\d+ of 250 points/);
  await expect(inspector.locator('[data-not-kept]')).toContainText('Not inside any polygon to begin with');
  await expect(page.locator('.inspector-alert')).toContainText('Not kept inside');
  await expect(page.locator('.inspector-alert')).toContainText('of 250 points moved without the boundary');
  await page.locator('#alert-details').click();
  const alert=page.locator('#alert-dialog');
  await expect(alert.locator('thead')).toContainText('Point');
  await expect(alert.locator('tbody tr').first()).toContainText('Moved location');
  await expect(alert.locator('tbody tr').first()).toContainText('Its original lies in no polygon of the boundary');
  await alert.locator('#config-cancel').click();
  // THE PREVIEW MOVES THEM AS THE RUN DOES, with the block and the pond.
  await inspector.locator('#configure-step').click();
  const d=page.locator('#donut-dialog');
  await expect(d).toContainText(/Kept inside: \d+ of 250 points/);
  expect(errors).toEqual([]);
});
