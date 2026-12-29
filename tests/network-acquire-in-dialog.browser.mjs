import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

// The practitioner, 2026-12-03: "Street network widget Inspector panel still has lots of config items on the panel
// itself, not on the config dialog." Getting the network -- the download, the endpoint check, the extract, the file and
// its JSON editor -- is now in Configure…, under "Get the network". What it gets waits in the dialog; Apply keeps it.
const XML='<graphml><key id="crs" attr.name="crs"/><key id="x" attr.name="x"/><key id="y" attr.name="y"/><key id="l" attr.name="length"/>'
  +'<graph edgedefault="directed"><data key="crs">EPSG:4326</data><node id="a"><data key="x">-.136</data><data key="y">51.513</data></node>'
  +'<node id="b"><data key="x">-.135</data><data key="y">51.513</data></node><edge source="a" target="b"><data key="l">70</data></edge></graph></graphml>';

test('the panel holds no acquisition; a file read in Configure… is kept on Apply',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('[data-add="network_input"]').click();
  const panel=page.locator('#inspector-content');
  await expect(panel.locator('#configure-step')).toBeVisible();
  for(const id of ['network-upload','network-extract','download-network','check-endpoints','network-json'])
    await expect(panel.locator(`#${id}`),id).toHaveCount(0);

  await panel.locator('#configure-step').click();
  const dialog=page.locator('#network-config');
  await expect(dialog.locator('[data-config-section="get the network"]')).toBeVisible();
  await dialog.locator('#network-upload').setInputFiles({name:'tiny.graphml',mimeType:'application/xml',buffer:Buffer.from(XML)});
  await expect(dialog.locator('[data-network-acquired]')).toContainText('2 junctions and 1 directed streets read from the file');
  // Not on the step until Apply.
  await expect(panel).toContainText('No network yet.');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  await expect(panel).toContainText('2 junctions and 1 directed streets, saved on this step');

  // A file that cannot be read is said in the dialog, and the step keeps what it held.
  await panel.locator('#configure-step').click();
  await dialog.locator('#network-upload').setInputFiles({name:'bad.graphml',mimeType:'application/xml',buffer:Buffer.from(XML.replace('EPSG:4326','EPSG:3857'))});
  await expect(dialog.locator('#network-act-failure')).toContainText('WGS84');
  await dialog.locator('#config-cancel').click();
  await expect(dialog).toBeHidden();
  await expect(panel).toContainText('2 junctions and 1 directed streets, saved on this step');
  expect(errors).toEqual([]);
});

// The practitioner, 2026-12-03: "Geofabrik download for street network seems to be not working". The file links
// redirected over http, which Chrome blocks; they open the region's https page instead.
test('the extract links open the region page over https, from Configure…',async({page})=>{
  await page.goto('/?example=snow-isochrone');
  await expect(page.locator('#workflow-state')).toContainText(/Ready to run|Run complete/,{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="network"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#network-config');
  await dialog.locator('#network-input-method').selectOption('extract');
  const links=dialog.locator('[data-extract-page]');
  await expect(links.first()).toHaveAttribute('href','https://download.geofabrik.de/europe/united-kingdom/england/greater-london/index.html');
  await expect(links.first()).not.toHaveAttribute('download',/.*/);
  await expect(page.locator('#inspector-content [data-extract-page]')).toHaveCount(0);
});

// THE EDITED JSON IS READ WHATEVER ITS LENGTH (0.237 item 34; the practitioner, 2026-12-27: "Push the files, keep the
// guard"). A 2 MB refusal stood after the text was already in the box; 33 MB parses there in about 0.1 s in Chromium.
// What costs is drawing the box, and the measured JSON_EDITOR_ELEMENT_LIMIT already decides whether it is offered.
test('an edit to the network JSON larger than 2 MB is used',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('[data-add="network_input"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#network-config');
  await dialog.locator('#network-upload').setInputFiles({name:'tiny.graphml',mimeType:'application/xml',buffer:Buffer.from(XML)});
  await expect(dialog.locator('[data-network-acquired]')).toContainText('2 junctions and 1 directed streets read from the file');
  await dialog.locator('details:has(#network-json) summary').click();
  const size=await dialog.locator('#network-json').evaluate(box=>{
    const net=JSON.parse(box.value),[a]=net.nodes,[e]=net.edges;
    for(let i=0;i<12000;i++){net.nodes.push({...a,id:`extra-${i}`});net.edges.push({...e,from:a.id,to:`extra-${i}`});}
    box.value=JSON.stringify(net,null,2);return box.value.length;});
  expect(size).toBeGreaterThan(2_000_000);
  await dialog.locator('#save-network').click();
  await expect(dialog.locator('#network-act-failure')).toHaveCount(0);
  await expect(dialog.locator('[data-network-acquired]')).toContainText('12,002 junctions');
  expect(errors).toEqual([]);
});
