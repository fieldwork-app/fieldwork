import {test,expect} from './fixtures.mjs';

/** ONE GESTURE FOR NAMING A STEP (the practitioner, 2026-10-20: *"The Find Health Facilities widget label cannot be
 *  changed like Study Area, Street Network and Map. Let's move to standardize the labeling with 'Apply Label'
 *  button."*). Three shapes were still in place on 2026-12-21, found while rebuilding the Ebola example through the
 *  interface: the standard form on most widgets, a form of its own on Study area, and a plain field on Map and Point
 *  table that took the name on change with no button at all. Checked here on a widget of each shape, so a fourth
 *  cannot arrive unnoticed. */
const WIDGETS=['study_area','map_output','table_output','chart_output','buffer_point','find_health_facilities',
  'clip_points_to_area','line_input','regression','point_input'];

test('every step is named by the same form, with its Apply label button',async({page})=>{
  test.setTimeout(240_000);
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  for(const type of WIDGETS){
    const before=new Set(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.map(n=>n.id)));
    await page.locator(`#node-library [data-add="${type}"]`).click();
    await expect.poll(async()=>(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes))
      .filter(n=>!before.has(n.id)).length,{message:`${type} is added`,timeout:60_000}).toBe(1);
    const added=(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes)).find(n=>!before.has(n.id));
    await page.locator(`.react-flow__node[data-id="${added.id}"]`).dispatchEvent('click');
    const form=page.locator('.inspector form[data-label-form]');
    await expect(form,`${type}: the Inspector names the step with the standard label form`).toHaveCount(1);
    await expect(form.locator('button[type="submit"]'),`${type}: its Apply label button`).toHaveText(/Apply label/);
    // AND IT NAMES THE STEP: typed, applied, and the canvas says so.
    const name=`A ${type} named here`;
    await form.locator('input').fill(name);
    await form.locator('button[type="submit"]').click();
    await expect.poll(async()=>(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes))
      .find(n=>n.id===added.id).params.label,{message:`${type} is renamed`,timeout:30_000}).toBe(name);
  }
});
