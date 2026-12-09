import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {performManual} from './manual-runner.mjs';

/** OZONE AND DEATHS IN LONDON, 2002-2006, FROM AN EMPTY CANVAS, by performing the example's own manual (the 0.222
 *  regression work). Three models of the same daily table, each checked against Bhaskaran and others 2013: crude, then
 *  adjusted for season and trend, then for temperature too.
 *
 *  The Stata file is the example repository's own, at the commit the manual names; it is answered from the checkout
 *  beside this one, byte for byte the file that commit holds. LONDON_EXPORT saves the project for the repository. */
test.use({serviceWorkers:'block'});

const REPO=new URL('../../example-2002-london-ozone/',import.meta.url);
const MANUAL=new URL('manual.json',REPO);
const skip=existsSync(MANUAL)?false:'example-2002-london-ozone is not checked out beside this repository.';

test('ozone and deaths in London, built by following the manual',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(600_000);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2002-london-ozone\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*','content-type':'application/octet-stream'}});
  });
  const manual=JSON.parse(readFileSync(MANUAL,'utf8'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  for(const [index,workflow] of manual.workflows.entries()){
    await performManual(page,workflow,{repo:REPO});
    await page.screenshot({path:`test-results/london-${index+1}.png`});
  }
  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'Ozone and deaths in London'}).first();
  await expect(block).toContainText(`${manual.workflows.length} workflows`);
  if(process.env.LONDON_EXPORT){
    const download=page.waitForEvent('download');
    await block.locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.LONDON_EXPORT);
  }
});
