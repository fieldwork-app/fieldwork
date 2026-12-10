import {test,expect} from './fixtures.mjs';
import {inMapSettings} from './map-settings.mjs';
import {encodeRaster} from '../build/raster.js';
import {runOpened} from './run-opened.mjs';

// RELIEF ON A MAP (Map's manual, History: hillshade, 2026-12-10). The practitioner chose hillshade as a way Map draws a
// height raster, alone or under its colours, over a new widget. A ridge running north to south, lit from the north-west:
// its west face is drawn brighter than its east face, and the figure says how it was lit.
const ridge=()=>{
  const width=160,height=120,values=new Float32Array(width*height);
  for(let r=0;r<height;r++)for(let c=0;c<width;c++)values[r*width+c]=400-4*Math.abs(c-80);
  return encodeRaster({metadata:{width,height,origin:[-0.18,51.55],resolution:[0.0005,-0.0005]},values});
};
/** The drawn image's middle row, its west and east quarters, each as the mean of its drawn pixels' [r, g, b]; and whether
 *  every drawn pixel in them is grey. The raster is kept over the study area only, so the image is narrower than the
 *  file; the ridge (longitude -0.14) is a third of the way in from its west edge. */
const quarters=(page,drawn='#map image')=>page.evaluate(async(drawn)=>{
  const found=document.querySelector(drawn),image=new Image();image.src=found.getAttribute('href')??found.getAttribute('src');await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d');context.drawImage(image,0,0);
  const row=context.getImageData(0,Math.floor(image.height/2),image.width,1).data,q=Math.floor(image.width/4);
  const mean=(from,to)=>{const sum=[0,0,0];let n=0,grey=true;
    for(let x=from;x<to;x++){const at=x*4;if(!row[at+3])continue;n++;for(let k=0;k<3;k++)sum[k]+=row[at+k];
      if(row[at]!==row[at+1]||row[at+1]!==row[at+2])grey=false;}
    return {rgb:sum.map(v=>v/n),n,grey};};
  return {west:mean(0,q),east:mean(image.width-q,image.width)};},drawn);
const bright=({rgb})=>rgb[0]+rgb[1]+rgb[2];

test('a Map draws a height raster as hillshade, under its colours or alone',async({page})=>{
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('[data-add="raster_input"]').click();
  await page.locator('#connect-area').selectOption('study');
  await page.locator('#prepare-raster').click();
  await page.locator('#raster-file').setInputFiles({name:'ridge.tif',mimeType:'image/tiff',buffer:Buffer.from(ridge())});
  await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled();
  await page.locator('#raster-source-sourceURL').fill('https://example.org/ridge');
  await page.locator('#raster-source-citation').fill('Synthetic ridge');
  await page.locator('#raster-source-units').fill('m');
  await page.locator('#raster-dialog #config-apply').click();
  await expect(page.locator('#raster-dialog')).toHaveCount(0);
  const source=JSON.parse(await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'))).nodes.find(n=>n.type==='raster_input');

  await page.locator('[data-add="map_output"]').click();
  const map=JSON.parse(await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'))).nodes.filter(n=>n.type==='map_output').at(-1);
  await page.locator(`.react-flow__node[data-id="${map.id}"]`).click();
  await page.locator('#map-add-layer').selectOption(source.id);
  await page.locator(`.react-flow__node[data-id="${map.id}"]`).click();
  await inMapSettings(page,d=>d.locator('#raster-relief').selectOption('under'));

  await page.locator('[data-view="results"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator(`[data-output="${map.id}"]`).click();

  // UNDER THE COLOURS: the key and, below it, how the relief was lit -- all inside the frame, which had been 295 high
  // while the key was drawn from 300 down.
  const svg=page.locator('#map');
  await expect(svg.locator('image')).toHaveCount(1);
  await expect(svg).toContainText('colours multiplied by a hillshade, lit from 315° (north-west) at 45°');
  await expect(svg.locator('[data-scale-key]')).toHaveCount(1);
  const fits=await page.evaluate(()=>{const svg=document.querySelector('#map'),height=svg.viewBox.baseVal.height;
    return [...svg.querySelectorAll('[data-scale-key] text, text')].every(t=>{const b=t.getBBox();return b.y+b.height<=height;});});
  expect(fits).toBe(true);
  const under=await quarters(page);
  expect(under.west.n).toBeGreaterThan(0);expect(under.east.n).toBeGreaterThan(0);
  expect(bright(under.west)).toBeGreaterThan(bright(under.east));
  await page.screenshot({path:'test-results/map-hillshade-under.png'});

  // ALONE: grey, no colour key, the lighting said instead.
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${map.id}"]`).click();
  await inMapSettings(page,d=>d.locator('#raster-relief').selectOption('hillshade'));
  await page.locator('[data-view="results"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator(`[data-output="${map.id}"]`).click();
  await expect(svg).toContainText('hillshade, lit from 315° (north-west) at 45°');
  await expect(svg.locator('[data-scale-key]')).toHaveCount(0);
  // The key above the figure names what is drawn, not colour classes that are not.
  const key=page.locator('#map-communication-key');
  await expect(key).toContainText('hillshade, darker facing away from the north-west light');
  await expect(key).not.toContainText('m: up to');
  const alone=await quarters(page);
  expect(alone.west.grey&&alone.east.grey).toBe(true);
  expect(bright(alone.west)).toBeGreaterThan(bright(alone.east));
  await page.screenshot({path:'test-results/map-hillshade-alone.png'});

  // ON THE INTERACTIVE MAP the same drawing: grey, the west face the brighter.
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${map.id}"]`).click();
  await inMapSettings(page,d=>d.locator('#polygon-presentation').selectOption('interactive'));
  await page.locator('[data-view="results"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator(`[data-output="${map.id}"]`).click();
  await expect(page.locator('img.raster-result-image')).toHaveCount(1);
  const live=await quarters(page,'img.raster-result-image');
  expect(live.west.grey&&live.east.grey).toBe(true);
  expect(bright(live.west)).toBeGreaterThan(bright(live.east));
});
