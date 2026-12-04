import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A STUDY AREA OF MANY PARTS OPENS IN ITS MAP (the practitioner, 2026-12-04, with a photograph of Edge's "This page isn't
 *  responding" over the open-access example: "Loading the world study area for literature example hangs Edge"). The
 *  world's countries are 31,309 polygons. The dialog drew each part as its own layer with its own canvas, each the size
 *  of the map, and each small part as its own pin: measured 2026-12-04, Configure… on that example held the page for
 *  more than 30 s and then crashed the tab in Chromium. 2,000 parts here, large and small, the same shape of problem. */
const square=(x,y,r)=>[[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r],[x-r,y-r]]];
const parts=[];
for(let i=0;i<2000;i++){const x=-80+(i%40)*4,y=-70+Math.floor(i/40)*2.8;parts.push(square(x,y,i%2?1.2:0.01));}
const workflow={schema:'fieldwork/workflow/1',name:'Many parts',
  nodes:[{id:'area',type:'study_area',x:20,y:20,params:{label:'Many parts',source:'drawn',selectionMode:'polygon',
    geometry:{type:'MultiPolygon',coordinates:parts}}}],edges:[]};

test('a study area of 2,000 parts opens in its map on one canvas, with no error',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'many.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="area"]').click({timeout:45000});
  await page.locator('#configure-step').click();
  const map=page.locator('#area-dialog #area-map');
  await expect(map).toHaveAttribute('data-drawn-parts','2000',{timeout:60000});
  // Every part is drawn, the large as outlines and the small as pins, and all of them on one canvas.
  expect(Number(await map.getAttribute('data-drawn-pins'))).toBeGreaterThan(0);
  expect(await map.locator('canvas').count()).toBe(1);
  expect(await map.locator('.leaflet-overlay-pane svg path').count()).toBe(0);
  expect(errors).toEqual([]);
});
