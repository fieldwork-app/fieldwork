import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
test.use({serviceWorkers:'block'});

/** POPULATION BY AGE AND SEX, AND AT 1 KM (0.212 item 3). Raster input's population picker offers WorldPop Global2's
 *  age-and-sex files and its 1 km files beside the 100 m totals; the link is the file WorldPop lists, and the citation is
 *  that file's own dataset. Each sex of all ages is offered only at 100 m, where WorldPop publishes it. */
const workflow={schema:'fieldwork/workflow/1',name:'Gaborone',
  nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'Gaborone',source:'drawn',selectionMode:'bbox',countries:['BWA'],
      geometry:{type:'Polygon',coordinates:[[[25.85,-24.75],[26.05,-24.75],[26.05,-24.55],[25.85,-24.55],[25.85,-24.75]]]}}},
    {id:'raster',type:'raster_input',x:300,y:200,params:{label:'Raster input'}}],
  edges:[{id:'e1',from:'area',to:'raster',port:'area'}]};
const G='https://data.worldpop.org/GIS/AgeSex_structures/Global_2015_2030/R2025A/2025/BWA/v1/';

test('the picker gives one sex and age group at 100 m or 1 km, with its own dataset',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'g.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="raster"]').click({timeout:45000});
  await page.locator('#prepare-raster').click();
  const raster=page.locator('#raster-dialog');
  await expect(raster.locator('#population-what')).toHaveValue('total');
  await raster.locator('#population-year').selectOption('2025');
  await expect(raster.locator('#population-download')).toHaveAttribute('href',/\/Population\/Global_2015_2030\/R2025A\/2025\/BWA\/v1\/100m\/constrained\/bwa_pop_2025_CN_100m_R2025A_v1\.tif$/);
  await raster.locator('#population-what').selectOption('ageSex');
  await raster.locator('#population-sex').selectOption('f');
  await raster.locator('#population-age').selectOption('00');
  await raster.locator('#population-year').selectOption('2025');
  await expect(raster.locator('#population-download')).toHaveAttribute('href',G+'100m/constrained/bwa_f_00_2025_CN_100m_R2025A_v1.tif');
  await expect(raster.locator('#population-link')).toContainText('females under 1, 100 m');
  await expect(raster.locator('#population-link')).toContainText('10.5258/SOTON/WP00841');
  // ALL AGES OF ONE SEX, at 100 m only: offered there, and moved to an age group at 1 km.
  await raster.locator('#population-age').selectOption('all');
  await raster.locator('#population-year').selectOption('2025');
  await expect(raster.locator('#population-download')).toHaveAttribute('href',G+'100m/constrained/bwa_T_F_2025_CN_100m_R2025A_v1.tif');
  await raster.locator('#population-resolution').selectOption('1km');
  await expect(raster.locator('#population-age option[value="all"]')).toHaveCount(0);
  await raster.locator('#population-year').selectOption('2025');
  await expect(raster.locator('#population-download')).toHaveAttribute('href',G+'1km_ua/constrained/bwa_f_00_2025_CN_1km_R2025A_UA_v1.tif');
  await expect(raster.locator('#population-link')).toContainText('10.5258/SOTON/WP00842');
  expect(errors).toEqual([]);
});
