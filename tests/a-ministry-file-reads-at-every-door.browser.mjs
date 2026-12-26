import {test,expect} from './fixtures.mjs';
import {zipSync,strToU8} from 'fflate';
import {collectPageErrors} from './page-errors.mjs';
import {storedArea} from './stored-area.mjs';
import {runOpened} from './run-opened.mjs';
import {geoPackage} from './polygon-geopackage-fixture.mjs';

/** THE SAME FILE READS AT EVERY DOOR (gis-1, 2026-12-25). The GIS audit found Study area reading GeoJSON only, Polygon
 *  layer reading no KML, and Line layer reading no GeoPackage. An outbreak perimeter drawn in Google Earth arrives as a
 *  polygon KML; a ministry's districts and a national road layer as GeoPackages. The KML readers use the browser's
 *  DOMParser, so they are tested here; the GeoPackage line reader also has node tests in the `.test.mjs` of this name.
 *
 *  The polygons are made up: two health zones beside each other, one with a hole, named in `ExtendedData` the way a
 *  ministry's KML carries its codes. */
const ring=(x,y,d)=>[[x,y],[x+d,y],[x+d,y+d],[x,y+d],[x,y]].map(p=>p.join(',')).join(' ');
const KML=`<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document>
  <Placemark><name>Zone one</name><ExtendedData><Data name="zone"><value>Alpha</value></Data></ExtendedData>
    <Polygon><outerBoundaryIs><LinearRing><coordinates>${ring(-0.08,51.5,0.02)}</coordinates></LinearRing></outerBoundaryIs>
      <innerBoundaryIs><LinearRing><coordinates>${ring(-0.075,51.505,0.005)}</coordinates></LinearRing></innerBoundaryIs></Polygon></Placemark>
  <Placemark><name>Zone two</name><ExtendedData><SchemaData><SimpleData name="zone">Beta</SimpleData></SchemaData></ExtendedData>
    <Polygon><outerBoundaryIs><LinearRing><coordinates>${ring(-0.06,51.5,0.02)}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>
  <Placemark><name>A pump</name><Point><coordinates>-0.1,51.5</coordinates></Point></Placemark>
</Document></kml>`;

const openArea=async page=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=hagelloch');
  await runOpened(page,{timeout:120000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="village"]').click();
  await expect(page.locator('#configure-step')).toBeVisible({timeout:45000});
  await page.locator('#configure-step').click();
  await page.locator('#area-file-source summary').click();
};

test('Study area reads a KML of health zones, holes and ExtendedData names kept',async({page})=>{
  const errors=collectPageErrors(page);
  await openArea(page);
  await page.locator('#area-file-name-key').fill('zone');
  await page.locator('#area-file-input').setInputFiles({name:'zones.kml',mimeType:'application/vnd.google-earth.kml+xml',buffer:Buffer.from(KML)});
  await expect(page.locator('#area-file-status')).toContainText('2 boundaries read from zones.kml');
  await expect(page.locator('#area-file-status')).toContainText('1 feature skipped');
  await expect(page.locator('#area-file-layer-row')).toBeHidden();
  await page.locator('#area-boundary-pick').selectOption([{index:0},{index:1}]);
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('outlines as published');
  await page.locator('#area-dialog #config-apply').click();
  const saved=await storedArea(page);
  expect(saved.boundary.units.map(u=>u.name)).toEqual(['Alpha','Beta']);
  expect(saved.boundary.source).toContain('zones.kml');
  // THE HOLE IS KEPT: Zone one has its outline and one inner ring.
  expect(saved.geometry.coordinates.map(p=>p.length)).toEqual([2,1]);
  expect(errors).toEqual([]);
});

test('Study area reads a GeoPackage, and offers its other polygon layer',async({page})=>{
  const errors=collectPageErrors(page);
  await openArea(page);
  await page.locator('#area-file-name-key').fill('district');
  await page.locator('#area-file-input').setInputFiles({name:'admin.gpkg',mimeType:'application/geopackage+sqlite3',
    buffer:Buffer.from(geoPackage({parishes:true}).export())});
  await expect(page.locator('#area-file-status')).toContainText('3 boundaries read from admin.gpkg, layer districts');
  await expect(page.locator('#area-boundary-pick')).toContainText('Islands');
  await expect(page.locator('#area-file-layer option')).toHaveText(['districts','parishes']);
  await page.locator('#area-file-name-key').fill('parish');
  await page.locator('#area-file-layer').selectOption('parishes');
  await expect(page.locator('#area-file-status')).toContainText('2 boundaries read from admin.gpkg, layer parishes');
  await expect(page.locator('#area-boundary-pick')).toContainText('North');
  expect(errors).toEqual([]);
});

test('Polygon layer reads KML and KMZ, and Line layer reads a GeoPackage of roads',async({page})=>{
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  const kmz=[...zipSync({'doc.kml':strToU8(KML.replace(/<Placemark><name>A pump.*?<\/Placemark>/s,''))})],gpkg=[...geoPackage({roads:true}).export()];
  const read=await page.evaluate(async({kml,kmz,gpkg})=>{
    const {readFileFeatures}=await import('/build/polygon-input-ui.js');
    const {readLineFile}=await import('/build/vector-files.js');
    const draft=bytes=>readFileFeatures(bytes,{inputMethod:'file',nameField:'zone',kinds:[],marginM:0,areas:[],decisions:{hidden:[],clipped:false,names:{},merges:[]}});
    const polygonsOnly=kml.replace(/<Placemark><name>A pump.*?<\/Placemark>/s,'');
    const fromKml=await draft(new TextEncoder().encode(polygonsOnly)),fromKmz=await draft(new Uint8Array(kmz));
    // A PIN AMONG THE ZONES is refused by what it is, as a point in a GeoJSON polygon layer is.
    const refused=await draft(new TextEncoder().encode(kml)).then(()=>'',e=>e.message);
    let layers=[];
    const lines=await readLineFile(new File([new Uint8Array(gpkg)],'roads.gpkg'),undefined,l=>{layers=l;});
    return {refused,kml:fromKml.map(f=>f.name),kmz:fromKmz.map(f=>f.name),lines:lines.features.map(f=>f.properties.name),source:lines.source,layers};
  },{kml:KML,kmz,gpkg});
  expect(read.kml).toEqual(['Alpha','Beta']);
  expect(read.refused).toMatch(/Feature 3 is a Point/);
  expect(read.kmz).toEqual(['Alpha','Beta']);
  expect(read.lines).toEqual(['Main road','Track']);
  expect(read.source).toBe('GeoPackage layer "roads"');
  expect(read.layers).toEqual(['roads']);
});
