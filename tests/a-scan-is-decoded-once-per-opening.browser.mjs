import {test,expect} from './fixtures.mjs';

/** A SCAN IS DECODED ONCE PER OPENING (TODO "Placing a scan: each number typed costs seconds", measured 2026-12-26).
 *  The point table's fields redrew the dialog with the scan written into its markup as a data URL: on Snow's Map 2,
 *  61 MB of text and 130 million pixels decoded again, about 3 s for every number typed. The image is now one element
 *  for the whole opening, carried across redraws. A clicked pixel still lands. */
test.use({serviceWorkers:'block'});
const workflow={schema:'fieldwork/workflow/1',name:'A plan',nodes:[
  {id:'plan',type:'map_image_input',x:20,y:20,params:{label:'A plan',image:{width:0,height:0,bytes:0,sha256:''},bounds:[0,0,0,0]}}],edges:[]};

test('typing a number keeps the scan’s element, and clicks on it still place the point',async({page})=>{
  await page.route(/tile\.openstreetmap\.org/,route=>route.abort('failed'));
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'plan.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="plan"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#map-image-config');
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=300;
    const g=c.getContext('2d');g.fillStyle='#ddd';g.fillRect(0,0,400,300);return c.toDataURL('image/png').split(',')[1];});
  await dialog.locator('#map-image-file').setInputFiles({name:'plan.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await dialog.locator('#map-image-placement').selectOption('points');
  await dialog.locator('#geo-add-point').click();
  await page.evaluate(()=>{document.querySelector('#geo-image').dataset.probe='first';});
  const row=dialog.locator('tr[data-geo-row="0"]');
  for(const [field,value] of [['lon','9.06'],['lat','48.54']]){
    await row.locator(`[data-geo-field="${field}"]`).fill(value);
    await row.locator(`[data-geo-field="${field}"]`).dispatchEvent('change');
    await page.evaluate(()=>new Promise(r=>setTimeout(r,0)));
  }
  await expect(row.locator('[data-geo-field="lat"]')).toHaveValue('48.540000');
  // THE SAME ELEMENT: a new one is the scan decoded again.
  expect(await page.evaluate(()=>document.querySelector('#geo-image')?.dataset.probe)).toBe('first');
  // A CLICK ON THE KEPT ELEMENT still places the pixel, once: its listeners are not doubled by the redraws.
  const box=await page.locator('#geo-image').boundingBox();
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  // Within 2 pixels of the centre: the scan is drawn scaled to the pane, so a screen pixel spans more than one of its own.
  await expect(row.locator('[data-geo-field="x"]')).not.toHaveValue('');
  for(const [field,centre] of [['x',200],['y',150]])
    expect(Math.abs(Number(await row.locator(`[data-geo-field="${field}"]`).inputValue())-centre)).toBeLessThan(2);
  await expect(page.locator('#geo-image-marks .geo-mark')).toHaveCount(1);
});
