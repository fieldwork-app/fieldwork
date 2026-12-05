import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {streets} from './pbf-fixture.mjs';

/** AN EXTRACT READ IN PIECES (0.216). Street network loaded the chosen .osm.pbf whole, and a browser will not hand a
 *  page 7.98 GB at once: Africa's extract failed with "The file could not be read" over any study area. The file is now
 *  read a block at a time where it sits. The town is written by the test, in the snow example's Soho. */
test.use({serviceWorkers:'block'});

async function openNetwork(page){
  await page.goto('/?example=snow-isochrone');
  await expect(page.locator('#workflow-state')).toContainText(/Ready to run|Run complete/,{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="network"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#network-config');
  await dialog.locator('#network-input-method').selectOption('extract');
  return dialog;
}

test('an extract is read where it sits, never loaded into the page whole',async({page})=>{
  const errors=collectPageErrors(page);
  await page.addInitScript(()=>{
    const whole=[];(window).__wholeReads=whole;const read=Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer=function(){if(this instanceof File)whole.push(this.name);return read.call(this);};
  });
  const dialog=await openNetwork(page);
  const {file}=streets([-0.1372,51.5124]);
  await dialog.locator('#network-extract').setInputFiles({name:'soho.osm.pbf',mimeType:'application/octet-stream',buffer:Buffer.from(file)});
  await expect(dialog.locator('[data-network-acquired]')).toContainText(/\d+ junctions and \d+ directed streets read from the extract/,{timeout:30000});
  expect(await page.evaluate(()=>window.__wholeReads)).toEqual([]);
  expect(errors).toEqual([]);
});

test('a file that cannot be read is named, with its size',async({page})=>{
  const dialog=await openNetwork(page);
  await dialog.locator('#network-extract').setInputFiles({name:'notes.osm.pbf',mimeType:'application/octet-stream',buffer:Buffer.alloc(2500,7)});
  await expect(dialog.locator('#network-act-failure')).toContainText('notes.osm.pbf, 2.5 KB:',{timeout:30000});
});
