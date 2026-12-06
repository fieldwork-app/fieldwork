import {test,expect} from './fixtures.mjs';
import {blankWorkflow} from '../build/study-area.js';
import {collectPageErrors} from './page-errors.mjs';

/* A NETWORK FROM A LINE LAYER (experiment 243, 0.217). A river reach or a ferry crossing is a line, not a street.
 * Street network's sixth way in builds its network from a connected Line layer each time the workflow runs, so a
 * distance can follow the water. */
const L=(id,coordinates)=>({type:'Feature',id,properties:{name:id},geometry:{type:'LineString',coordinates}});
const RIVER={kind:'lines',source:'two reaches',features:[L('up',[[30.0,1.0],[30.05,1.0],[30.1,1.0]]),L('down',[[30.1,1.0],[30.2,1.0]])]};
const point=(id,c)=>({type:'FeatureCollection',features:[{type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:c}}]});

test.use({serviceWorkers:'block'});

test('Street network built from a connected line layer measures along it', async({page})=>{
  const errors=collectPageErrors(page);
  const w=blankWorkflow();
  w.nodes=[{id:'river',type:'line_input',x:60,y:60,params:{label:'River',inputMethod:'file',data:RIVER}},
    {id:'net',type:'network_input',x:360,y:60,params:{label:'Along the river',inputMethod:'lines',data:{nodes:[],edges:[],source:'built when the workflow runs'}}},
    {id:'from',type:'point_input',x:60,y:220,params:{label:'Landing',data:point('landing',[30.0,1.0])}},
    {id:'to',type:'point_input',x:60,y:360,params:{label:'Market',data:point('market',[30.2,1.0])}},
    {id:'dist',type:'measure_distance',x:660,y:220,params:{label:'By boat',unit:'kilometres'}},
    {id:'tab',type:'table_output',x:960,y:220,params:{label:'Distance'}}];
  w.edges=[{id:'e1',from:'river',to:'net',port:'lines'},{id:'e2',from:'from',to:'dist',port:'points'},
    {id:'e3',from:'to',to:'dist',port:'candidates'},{id:'e4',from:'net',to:'dist',port:'network'},{id:'e5',from:'dist',to:'tab',port:'table'}];
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'river.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="net"]').click();
  await page.locator('#inspector-content #configure-step').click();
  await expect(page.locator('#network-config #network-input-method')).toHaveValue('lines');
  await expect(page.locator('#network-config')).toContainText('Connect a Line layer to this step');
  await expect(page.locator('#network-config #network-travel-mode')).toHaveCount(0);
  await page.keyboard.press('Escape');
  // THE RESULT SAYS WHAT IS BUILT, before and after a run (PR #23's review, 2026-12-06: it read "No network yet." after
  // every run, because the network is built at run time and never saved on the step).
  const inspector=page.locator('#inspector-content');
  await expect(inspector).toContainText('Built from the connected line layer each time the workflow runs.');
  await expect(inspector).toContainText('Line layer');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:30000});
  await page.locator('.react-flow__node[data-id="net"]').click();
  await expect(inspector).toContainText('4 junctions and 6 directed streets, built from the connected line layer in the last run.');
  await expect(inspector).not.toContainText('No network yet.');
  await page.locator('[data-view="results"]').click();
  await page.locator('[data-output="tab"]').click();
  await expect(page.locator('#table-panel')).toContainText('22.2');
  expect(errors).toEqual([]);
});
