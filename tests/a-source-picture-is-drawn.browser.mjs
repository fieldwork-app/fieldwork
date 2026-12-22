import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** A SOURCE'S PICTURE IS DRAWN WHERE ITS RESULTS ARE READ (the practitioner, 2026-12-22: "The phylogeny tree is still not
 *  drawn in the West Africa Ebola worked example 2014-2015", then "Yes correct all"). Its workflow 6 drew the 1,610-genome
 *  tree only in the Inspector's column: Results lists outputs and the tree step is a source, and the notes and a draft
 *  showed a source's picture only in a gallery. The tree is now a Results tab of its own, and its note's figure in the
 *  Notes tab and a publication draft, each as its summary with the whole tree a press away. On the example, checked out
 *  beside this repository, which records the tree's source on its step (37397e7, the commit the catalogue pins). */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-2014-west-africa-ebola-genomics/',import.meta.url);
const skip=existsSync(REPO)?false:'example-2014-west-africa-ebola-genomics is not checked out beside this repository.';

test('the Ebola example\u2019s tree is drawn in Results, the notes and a draft',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(300000);
  const errors=collectPageErrors(page);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2014-west-africa-ebola-genomics\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="project"]').click();
  const id='urn:fieldwork:example:west-africa-ebola-genomics-2014';
  await page.locator(`[data-open-example="${id}"]`).click();
  await expect(page.locator('#workflow-select option').filter({hasText:'phylogeny unfold'})).toHaveCount(1,{timeout:120000});
  const value=await page.locator('#workflow-select option').filter({hasText:'phylogeny unfold'}).getAttribute('value');
  await page.locator('#workflow-select').selectOption(value);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:120000});

  // RESULTS: a tab of its own, after the outputs, the summary drawn with its button.
  await page.locator('[data-view="results"]').click();
  const tab=page.locator('[data-output="tree_makona-picture"]');
  await expect(tab).toContainText('West Africa Ebola Makona phylogeny');
  await tab.click();
  await expect(page.locator('#bars-panel .phylo-wedge').first()).toBeVisible();
  await expect(page.locator('#bars-panel').getByRole('button',{name:'Open the whole tree'})).toBeVisible();

  // ITS SOURCE, as the example records it on the tree step (37397e7): the Inspector says where it came from, and the
  // Describe source dialog opens on it.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="tree_makona"]').click();
  await expect(page.locator('[data-tree-source]')).toContainText('Makona_1610_cds_ig.MCC.tree, doi:10.1038/nature22040');
  await page.locator('#describe-source').click();
  await expect(page.locator('#source-what')).toHaveValue(/^The maximum clade credibility tree of 1,610/);
  await page.keyboard.press('Escape');

  // THE NOTES TAB: the tree step's note carries the tree, not its 1,610-row tip table, and cites Dudas et al.
  await page.locator('[data-view="notes"]').click();
  const tree=page.locator('#notes-view [data-figure="tree"]');
  await expect(tree).toHaveCount(1,{timeout:30000});
  await expect(tree.locator('.phylo-wedge').first()).toBeVisible();
  await expect(page.locator('#notes-view')).toContainText('doi:10.1038/nature22040');

  // A PUBLICATION DRAFT: the same figure, its button kept on the page and not printed.
  await page.locator('#notes-view [data-publication]').first().click();
  // The example keeps its draft as a story map; a publication is asked for.
  await page.locator('#publication-view [data-publication-kind]').selectOption('publication');
  const drafted=page.locator('#publication-view [data-figure="tree"]');
  await expect(drafted).toHaveCount(1,{timeout:30000});
  await drafted.getByRole('button',{name:'Open the whole tree'}).click();
  await expect(page.locator('#whole-tree-dialog svg circle:not([r="5"])')).toHaveCount(1610);
  await page.keyboard.press('Escape');
  await expect(page.locator('#whole-tree-dialog')).toBeHidden();
  expect(errors).toEqual([]);
});
