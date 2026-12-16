import {test,expect} from './fixtures.mjs';
import assert from 'node:assert/strict';
import {writeArrayBuffer} from 'geotiff';

/** A WEB MERCATOR GEOTIFF THROUGH RASTER INPUT'S DIALOG (0.20.0, 2026-12-15): the dialog says the file is read from Web
 *  Mercator, with the file's own size; Apply keeps a window on latitude and longitude, and the step keeps the file's own
 *  grid beside it. A grid of 30 m cells over Manila, each cell's value its row * 1000 + column in the file. */
const R=6378137,yOf=lat=>R*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const width=80,height=120,cell=30,x0=120.98*Math.PI/180*R,y0=yOf(14.62);
const cells=new Float32Array(width*height);for(let r=0;r<height;r++)for(let c=0;c<width;c++)cells[r*width+c]=r*1000+c;
const mercator=Buffer.from(writeArrayBuffer(cells,{width,height,BitsPerSample:[32],SampleFormat:[3],SamplesPerPixel:[1],PhotometricInterpretation:1,
  ModelPixelScale:[cell,cell,0],ModelTiepoint:[0,0,0,x0,y0,0],GTModelTypeGeoKey:1,ProjectedCSTypeGeoKey:3857,GTRasterTypeGeoKey:1}));
const AREA={type:'Polygon',coordinates:[[[120.985,14.60],[121.0,14.60],[121.0,14.615],[120.985,14.615],[120.985,14.60]]]};
const workflow={schema:'fieldwork/workflow/1',name:'Canopy heights',nodes:[
  {id:'area',type:'study_area',x:20,y:40,params:{label:'Manila',source:'drawn',selectionMode:'polygon',geometry:AREA}},
  {id:'heights',type:'raster_input',x:320,y:40,params:{label:'Canopy heights'}}],
  edges:[{id:'area-heights',from:'area',to:'heights',port:'area'}]};

test('a Web Mercator GeoTIFF is said as one in the dialog, and kept as a window on latitude and longitude',async({page})=>{
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'heights.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="heights"]').click();
  await page.locator('#prepare-raster').click();
  await page.locator('#raster-file').setInputFiles({name:'heights-3857.tif',mimeType:'image/tiff',buffer:mercator});
  await expect(page.locator('#raster-status')).toContainText(`read from Web Mercator (${width} × ${height} in the file) onto latitude and longitude`);
  await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled();
  await page.locator('#raster-dialog #config-apply').click();await expect(page.locator('#raster-dialog')).toHaveCount(0);
  const step=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='heights'));
  const {asset}=step.params;
  assert.equal(asset.metadata.crs,'EPSG:4326');
  assert.equal(asset.source.metadata.sourceProjection.crs,'EPSG:3857');
  assert.deepEqual([asset.source.metadata.sourceProjection.width,asset.source.metadata.sourceProjection.height],[width,height]);
  const degrees=cell/R*180/Math.PI;
  assert.ok(Math.abs(asset.metadata.resolution[0]-degrees)<1e-15&&asset.metadata.resolution[1]===-asset.metadata.resolution[0],'square cells in degrees');
  // The window is inside the file, on its columns.
  const [c0,,c1]=asset.window;assert.ok(c0>0&&c1<width,`columns ${c0} to ${c1}`);
});
