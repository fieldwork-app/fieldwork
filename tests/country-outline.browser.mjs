import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE COUNTRY OUTLINE, FOR CONTEXT (2026-11-23). The practitioner, of a province drawn with nothing around it: *"when
 *  we pick admin boundary other than ADM0 ... we can have the option to include the ADM0 boundary as well for
 *  context."* It is drawn under everything, as a line with no fill, and nothing measures against it. */
const province={type:'Polygon',coordinates:[[[29,3],[30,3],[30,4],[29,4],[29,3]]]};
const country={type:'Polygon',coordinates:[[[28,2],[32,2],[32,5],[28,5],[28,2]]]};
const workflow=(withOutline,outlineStyle)=>({schema:'fieldwork/workflow/1',name:'Outline',exampleId:'blank',
  nodes:[{id:'area',type:'study_area',x:20,y:20,params:{label:'Haut-Uele',source:'drawn',selectionMode:'polygon',geometry:province,
      ...(withOutline?{countryOutline:{geometry:country,provenance:{boundaryID:'COD-ADM0-95928705',unitID:'COD-ADM0-95928705',
        unitName:'Democratic Republic of the Congo',source:'geoBoundaries',licence:'not stated',
        licenceSource:'www.openstreetmap.org/copyright',yearRepresented:'2022',canonical:'country',
        retrievedFrom:'https://example.invalid/COD-ADM0_simplified.geojson',retrievedAt:'2026-11-23T00:00:00.000Z',
        vertices:5,publishedHash:'0'.repeat(64)}}}:{})}},
    {id:'map',type:'map_output',x:320,y:20,params:{label:'Map',presentation:'plot',...(outlineStyle?{outlineStyle}:{})}}],
  edges:[{id:'e1',from:'area',to:'map',port:'area'}]});
const open=async(page,withOutline,outlineStyle)=>{
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(workflow(withOutline,outlineStyle)))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
};

test('a study area carrying a country outline draws it, as a line under everything',async({page})=>{
  const errors=collectPageErrors(page);
  await open(page,true);
  const outline=page.locator('#map path[data-country-outline]');
  await expect(outline).toHaveCount(1);
  // A LINE, NOT A SHADE: it encodes nothing, so it spends no fill.
  await expect(outline).toHaveAttribute('fill','none');
  // Drawn first, so nothing it crosses is hidden by it.
  const first=await page.locator('#map path').first().getAttribute('data-country-outline');
  expect(first).not.toBeNull();
  expect(errors).toEqual([]);
});

test('a study area without one draws no outline',async({page})=>{
  const errors=collectPageErrors(page);
  await open(page,false);
  await expect(page.locator('#map path[data-country-outline]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* DRAWN AS CHOSEN (0.216). The practitioner, 2026-12-05: "we should probably provide options for display - dashed,
 * solid, thick, thin, color, shade. The choice selected by the user depends on basemap used, and whether map is static or
 * interactive." Chosen in Map's Configure…, drawn at once, with nothing run again. */
test('the outline is drawn as the map chooses: line, thickness, colour and shade',async({page})=>{
  const errors=collectPageErrors(page);
  await open(page,true,{line:'solid',width:'thick',colour:'#aa3377',shade:true});
  const outline=page.locator('#map path[data-country-outline]');
  await expect(outline).toHaveAttribute('stroke','#aa3377');
  await expect(outline).not.toHaveAttribute('stroke-dasharray',/.+/);
  await expect(outline).toHaveAttribute('fill','#aa3377');
  expect(Number(await outline.getAttribute('fill-opacity'))).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('chosen in Configure…, the outline is redrawn without a run',async({page})=>{
  const errors=collectPageErrors(page);
  await open(page,true);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#map-config');
  await dialog.locator('#map-outline-line').selectOption('dotted');
  await dialog.locator('#map-outline-width').selectOption('medium');
  await dialog.locator('#map-outline-colour').fill('#004488');
  await dialog.locator('#map-outline-shade').check();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  await page.locator('[data-view="results"]').click();
  const outline=page.locator('#map path[data-country-outline]');
  await expect(outline).toHaveAttribute('stroke','#004488');
  await expect(outline).toHaveAttribute('stroke-linecap','round');
  await expect(outline).toHaveAttribute('stroke-dasharray',/^0 /);
  await expect(outline).toHaveAttribute('fill','#004488');
  await expect(page.locator('#workflow-state')).toContainText('Run complete');
  expect(errors).toEqual([]);
});

test('the interactive map draws the outline as chosen too',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  const w=workflow(true,{line:'solid',width:'thick',colour:'#aa3377',shade:true});
  w.nodes[1].params.presentation='interactive';
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('[data-country-outline="#aa3377 3.5 solid shaded"]')).toHaveCount(1,{timeout:20000});
  expect(errors).toEqual([]);
});
