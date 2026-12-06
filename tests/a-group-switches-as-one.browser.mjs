import {test,expect} from './fixtures.mjs';
import {importWorkflow} from './import-workflow.mjs';
import {collectPageErrors} from './page-errors.mjs';

/* A GROUP SWITCHES AS ONE (0.218; the practitioner, 2026-12-06, of the two journeys in the street networks example: "we
 * want the interactive map's layers grouped by case so we can click case 1's or case 2's path"). A group of rasters was
 * already one entry in the interactive map's layer list, switching its members together (Map's History, 2026-11-22);
 * a group of line, point or polygon layers only put its name before each member's, and each was switched alone. Line
 * layers were not in the managed order at all: each took its step's label, whatever Manage layers called it. */
const L=(id,coordinates)=>({type:'Feature',id,properties:{name:id},geometry:{type:'LineString',coordinates}});
const layer=(id,label,features)=>({id,type:'line_input',x:0,y:0,params:{label,inputMethod:'file',data:{kind:'lines',source:label,features}}});
const workflow=()=>({schema:'fieldwork/workflow/1',name:'Two journeys',nodes:[
  layer('road1','Case one by road',[L('nebbi-arua',[[31.09,2.48],[30.91,3.05]])]),
  layer('air1','Case one by air',[L('arua-entebbe',[[30.91,3.05],[32.45,0.04]])]),
  layer('road2','Case two by road',[L('ntoroko-kampala',[[30.54,1.06],[32.58,0.33]])]),
  {id:'map',type:'map_output',x:400,y:0,params:{label:'The journeys',linesInputCount:3,presentation:'interactive',
    layers:{lines:{group:'c1'},lines_2:{group:'c1',label:'Flight'}},layerGroups:[{id:'c1',label:'Case one',index:0}]}}],
  edges:[{id:'a',from:'road1',to:'map',port:'lines'},{id:'b',from:'air1',to:'map',port:'lines_2'},{id:'c',from:'road2',to:'map',port:'lines_3'}]});

test('a group of line layers is one entry in the map\'s layer list, switching its members together',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await importWorkflow(page,workflow(),'journeys.json');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  const entries=page.locator('.leaflet-control-layers-overlays label');
  await expect(entries.first()).toBeVisible({timeout:15000});
  const names=(await entries.allInnerTexts()).map(t=>t.trim());
  expect(names.filter(n=>n==='Case one'),'the group, once').toHaveLength(1);
  expect(names.some(n=>/Case one by|Flight/.test(n)),'its members are not listed one by one').toBe(false);
  expect(names,'the ungrouped layer by its own name').toContain('Case two by road');
  const lines=page.locator('.leaflet-overlay-pane path.leaflet-interactive');
  const before=await lines.count();
  await entries.filter({hasText:/^\s*Case one\s*$/}).locator('input').uncheck();
  await expect(lines).toHaveCount(before-2);
  await entries.filter({hasText:/^\s*Case one\s*$/}).locator('input').check();
  await expect(lines).toHaveCount(before);
  expect(errors).toEqual([]);
});
