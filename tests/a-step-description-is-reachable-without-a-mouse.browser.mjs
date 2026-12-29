import {test,expect} from './fixtures.mjs';

// WHAT THE HOVER TIPS SAY, REACHABLE (ui-5, 0.237; the practitioner, 2026-12-24: "Agree with 1-6 next"). WCAG 2.2 SC
// 1.4.13 asks that content shown on hover or focus can be hovered itself, dismissed without moving the pointer, and
// stays until then; and that a keyboard reaches it. A step's description showed on pointer hover only, vanished when the
// pointer moved onto it under a magnifier (pointer-events: none), and Escape did nothing. The output's kind showed only
// when a mouse hovered an 11 px connector, and a table's full list of columns only in the hover box.
const data={kind:'data-table',keys:['district','week'],valueField:'cases',rowCount:1,missingValueCount:0,
  rows:[{key:{district:'Goma',week:'2026-01-05'},value:3}]};
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Tips',nodes:[
  {id:'t',type:'table_input',x:40,y:40,params:{label:'Weekly cases',keys:data.keys,valueField:'cases',data}}],edges:[]};
const tip=page=>page.locator('.react-flow__node[data-id="t"] .hover-description');

test('a step\'s description shows on keyboard focus, can be hovered, and Escape dismisses it; the Inspector says what it gives',async({page})=>{
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  const node=page.locator('.react-flow__node[data-id="t"]');
  await expect(tip(page)).toBeHidden();
  // BY KEYBOARD: focused, the description shows.
  await node.focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
  await expect(node).toBeFocused();
  await expect(tip(page)).toBeVisible();
  // ESCAPE DISMISSES IT, focus kept where it was.
  await page.keyboard.press('Escape');
  await expect(tip(page)).toBeHidden();
  await expect(node).toBeFocused();
  // BY POINTER: hovered, it shows; the pointer moved onto the description, it stays.
  await page.locator('#inspector-content').click({position:{x:40,y:5}});
  await page.mouse.move(1,1);
  await node.hover();
  await expect(tip(page)).toBeVisible();
  const box=await tip(page).boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:6});
  await page.waitForTimeout(400);
  await expect(tip(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip(page)).toBeHidden();
  // IN THE INSPECTOR, for anyone who never hovers: what the step gives, and every column.
  await node.click();
  const gives=page.locator('#inspector-content [data-step-gives]');
  await expect(gives).toHaveText('Table');
  await expect(page.locator('#inspector-content [data-step-columns]')).toHaveText('Columns: district, week → cases');
});
