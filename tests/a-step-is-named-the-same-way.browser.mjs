import {readFileSync} from 'node:fs';
import {test,expect} from './fixtures.mjs';

/** ONE GESTURE FOR NAMING A STEP (the practitioner, 2026-10-20: *"The Find Health Facilities widget label cannot be
 *  changed like Study Area, Street Network and Map. Let's move to standardize the labeling with 'Apply Label'
 *  button."*, and on 2026-12-21: *"Apply label should be standard on all widgets no exceptions"*). Three shapes were
 *  still in place on 2026-12-21, found while rebuilding the Ebola example through the interface: the standard form on
 *  most widgets, a form of its own on Study area, and a plain field on Map and Point table that took the name on
 *  change with no button at all.
 *
 *  THE LIST IS THE PALETTE, not a list written here: every widget a practitioner can add is checked, so a widget
 *  added later is covered without anybody remembering to add it. A widget that cannot be named by the standard form
 *  fails by name. */

test('every step is named by the same form, with its Apply label button',async({page})=>{
  test.setTimeout(900_000);
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  // AN EMPTY CANVAS OFFERS ONLY THE SOURCES (src/app.ts, renderLibrary): the rest of the palette appears once one is
  // placed, so the list is re-read after every addition and the walk ends when a pass offers nothing new.
  const palette=()=>page.locator('#node-library [data-add]').evaluateAll(els=>els.map(e=>e.dataset.add));
  const done=new Set(),missing=[],unnamed=[];
  for(let type=(await palette()).find(t=>!done.has(t));type!==undefined;type=(await palette()).find(t=>!done.has(t))){
    done.add(type);
    const before=new Set(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.map(n=>n.id)));
    await page.locator(`#node-library [data-add="${type}"]`).click();
    await expect.poll(async()=>(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes))
      .filter(n=>!before.has(n.id)).length,{message:`${type} is added`,timeout:60_000}).toBe(1);
    const added=(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes)).find(n=>!before.has(n.id));
    await page.locator(`.react-flow__node[data-id="${added.id}"]`).dispatchEvent('click');
    const form=page.locator('.inspector form[data-label-form]');
    if(await form.count()!==1||await form.locator('button[type="submit"]').count()!==1){missing.push(type);continue;}
    await expect(form.locator('button[type="submit"]'),`${type}: its Apply label button`).toHaveText(/Apply label/);
    // AND IT NAMES THE STEP: typed, applied, and the workflow says so.
    const name=`A ${type} named here`;
    await form.locator('input').fill(name);
    await form.locator('button[type="submit"]').click();
    const got=await expect.poll(async()=>(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes))
      .find(n=>n.id===added.id).params.label,{message:`${type} is renamed`,timeout:30_000}).toBe(name).catch(()=>unnamed.push(type));
    void got;
  }
  // AND THE WALK REACHED EVERY LIVE WIDGET, so "all of them" means all of them and not all the palette happened to
  // offer. A widget the palette never offers is a finding of its own: src/palette.ts says a widget nobody can add is
  // invisible.
  const live=JSON.parse(readFileSync(new URL('../widgets/classification.json',import.meta.url),'utf8'))
    .widgets.filter(w=>!w.retired).map(w=>w.nodeType);
  const unreached=live.filter(t=>!done.has(t));
  expect(unreached,`the palette never offered these live widgets: ${unreached.join(', ')}`).toEqual([]);
  expect(missing,`these widgets do not name a step with the standard label form: ${missing.join(', ')}`).toEqual([]);
  expect(unnamed,`these widgets have the form but it does not rename the step: ${unnamed.join(', ')}`).toEqual([]);
});
