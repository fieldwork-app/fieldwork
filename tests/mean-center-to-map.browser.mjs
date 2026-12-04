import {test,expect} from './fixtures.mjs';
import {runOpened} from './run-opened.mjs';
test.use({serviceWorkers:'block'});

/** A MEAN CENTRE IS DRAWN AS A POINT LAYER (Copilot on #20, 2026-12-04). A map's points ports accept one, and the
 *  per-port pickers once offered it; when the Inspector kept only "Add a layer", which matched types exactly, there was
 *  no way left to connect one from the Inspector, and dragging it to the map's port was refused too. */
test('a mean centre can be added to a map from its Inspector, and is drawn on a points port',async({page})=>{
  await page.goto('/?example=snow-geoprivacy');
  await runOpened(page,{timeout:45000});
  const w=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  const map=w.nodes.find(n=>n.type==='map_output');
  const center=w.nodes.find(n=>n.type==='mean_center');
  w.edges=w.edges.filter(e=>!(e.from===center.id&&e.to===map.id));
  await page.locator('#workflow-file').setInputFiles({name:'unlinked.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${map.id}"]`).click();
  const add=page.locator('#inspector-content #map-add-layer');
  await expect(add.locator(`option[value="${center.id}"]`)).toHaveCount(1);
  await add.selectOption(center.id);
  await expect.poll(()=>page.evaluate(([from,to])=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).edges
    .filter(e=>e.from===from&&e.to===to).map(e=>e.port),[center.id,map.id])).toEqual([expect.stringMatching(/^points/)]);
});
