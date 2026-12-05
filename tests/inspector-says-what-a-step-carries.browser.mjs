import {test,expect} from './fixtures.mjs';
import {blankWorkflow} from '../build/study-area.js';
import {collectPageErrors} from './page-errors.mjs';

/* WHAT A STEP CARRIES, COUNTED (0.215). The practitioner, 2026-12-05: "for inspector panels can we make it show counts
 * of what it carries? Example 1,000 points, 20 polygons, 200 rows, etc?" After a run, each step's Inspector opens its
 * Result with what the step gave; once the workflow changes, the count is of a run that no longer stands, and goes. */
const fc=n=>({type:'FeatureCollection',features:Array.from({length:n},(_,i)=>({type:'Feature',id:`p${i}`,properties:{name:`p${i}`},
  geometry:{type:'Point',coordinates:[30+i/1000,1.5]}}))});

test('each step\'s Result opens with what it carries, and a changed workflow drops it',async({page})=>{
  const errors=collectPageErrors(page);
  const w=blankWorkflow();
  w.nodes=[{id:'pts',type:'point_input',x:60,y:60,params:{label:'Cases',data:fc(1000)}},
    {id:'tab',type:'table_output',x:400,y:60,params:{label:'Cases table'}}];
  w.edges=[{id:'e1',from:'pts',to:'tab',port:'table'}];
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="pts"]').click();
  await expect(page.locator('#inspector-content [data-carried]')).toHaveCount(0);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText(/Run complete/i,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="pts"]').click();
  const line=page.locator('#inspector-content [data-carried]');
  await expect(line).toHaveText('Carries 1,000 points');
  // First in Result, where there is a Result.
  expect(await line.evaluate(el=>el.closest('[data-standard-section]')?.getAttribute('data-standard-section')??'none')).toBe('result');
  await page.locator('.react-flow__node[data-id="tab"]').click();
  await expect(page.locator('#inspector-content [data-carried]')).toContainText('1,000 rows');
  // A change to the workflow: the count was of the last run.
  page.on('dialog',d=>d.accept());
  await page.locator('#inspector-content').getByRole('button',{name:'Remove node'}).click();
  await expect(page.locator('.react-flow__node[data-id="tab"]')).toHaveCount(0);
  await page.locator('.react-flow__node[data-id="pts"]').click();
  await expect(page.locator('#inspector-content [data-carried]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
