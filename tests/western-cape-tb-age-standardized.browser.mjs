import {test,expect} from './fixtures.mjs';
import {keepColumns,columnsOffered} from './keep-columns.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** WESTERN CAPE DR-TB, 2008-2013: DOES RIFAMPICIN RESISTANCE DIFFER BY SEX ONCE AGE IS ALLOWED FOR? (fepi-3, 0.236).
 *  Added to the pinned project through the interface: the records tested by age group and sex, everyone tested by age
 *  group as the reference, and Rate standardizing each sex's rifampicin resistance directly by age group. The
 *  standardized figures and Fay and Feuer's gamma bounds are scipy 1.18.1's (stats.gamma.ppf), computed apart from
 *  Fieldwork. TB_EXPORT saves the project for the example repository. */
test.use({serviceWorkers:'block'});

const REPO='../../example-2018-western-cape-dr-tb/';
const BUNDLE=fileURLToPath(new URL(REPO+'fieldwork-project.json.gz',import.meta.url));
const FILE=fileURLToPath(new URL(REPO+'data/western-cape-demographics.csv',import.meta.url));
const skip=existsSync(BUNDLE)&&existsSync(FILE)?false:'example-2018-western-cape-dr-tb is not checked out beside this repository.';
const ID='urn:fieldwork:example:western-cape-dr-tb-2018';
const NAME='Does rifampicin resistance differ by sex, once age is allowed for?';

const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
const idOf=async(page,type,nth=0)=>(await saved(page)).nodes.filter(n=>n.type===type)[nth].id;
const add=async(page,type)=>{await page.locator('[data-view="workflow"]').click();await page.locator(`#node-library [data-add="${type}"]`).click();};
const tidy=async page=>{await page.locator('#tidy-button').click();await page.waitForTimeout(250);};
const wire=async(page,from,to,port)=>{
  const source=page.locator(`.react-flow__node[data-id="${from}"] [data-handleid="out"]`);
  await expect(page.locator(`.react-flow__node[data-id="${to}"] [data-handleid]`).first()).toBeAttached();
  const declared=await page.locator(`.react-flow__node[data-id="${to}"] [data-handleid="${port}"]`).count();
  const target=page.locator(`.react-flow__node[data-id="${to}"] [data-handleid="${declared?port:'layer'}"]`);
  await expect(source).toBeVisible();await expect(target).toBeVisible();
  const a=await source.boundingBox(),b=await target.boundingBox();
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:20});await page.mouse.up();
  if(await page.locator('dialog.choose-input').waitFor({timeout:600}).then(()=>true,()=>false))
    await page.locator(`dialog.choose-input button[data-port="${port}"]`).click();
  await expect.poll(async()=>(await saved(page)).edges.some(e=>e.from===from&&e.to===to&&e.port===port),{message:`${from} -> ${to} on ${port}`}).toBe(true);
};
const label=async(page,id,text)=>{
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  const box=page.locator('[data-standard-section="label"] input').first();
  await box.fill(text);await box.press('Enter');
};
const run=async page=>{
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:120_000});
};

// scipy 1.18.1: the direct rate, and stats.gamma.ppf at 0.025 and 0.975 by Fay and Feuer (1997), per 100 tested.
const FIGURES={Female:[4.665399613768917,4.524333356017361,4.810027952340256],
  Male:[4.635300795887969,4.513629095196666,4.7596468124130435],
  'Not recorded':[3.774604009809778,3.3703702535020814,4.216169550549764]};

test('Western Cape: rifampicin resistance by sex standardized directly by age group, added to the pinned project',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(300_000);
  const bundle=readFileSync(BUNDLE);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2018-western-cape-dr-tb\/[^/]+\/fieldwork-project\.json\.gz/,r=>r.fulfill({status:200,body:bundle}));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:60000});
  // ONCE PINNED, THE PROJECT ALREADY HAS IT: deleted first, as a person rebuilding it would, so the test builds it again.
  const built=page.locator('#workflow-select option').filter({hasText:NAME});
  if(await built.count()){
    await page.locator('#workflow-select').selectOption(await built.getAttribute('value'));
    page.once('dialog',dialog=>dialog.accept());
    await page.locator('#delete-workflow').click();
    await expect(built).toHaveCount(0);
  }
  await page.locator('[data-view="project"]').click();
  await page.locator('#add-workflow').click();
  await page.locator('[data-view="project"]').click();
  await page.locator('#workflow-name-edit').fill(NAME);
  await page.locator('#workflow-name-edit').press('Enter');

  // 1. THE RECORDS TESTED, by age group and sex: one row each, its counts beside it.
  await add(page,'table_input');const tested=(await saved(page)).nodes.filter(n=>n.type==='table_input').at(-1).id;
  await page.locator('#configure-step').click();await page.locator('#table-file').setInputFiles(FILE);await columnsOffered(page);
  await page.locator('#table-shape').selectOption('wide');
  await keepColumns(page,'table-keys',['age_group','sex']);
  await keepColumns(page,'table-values',['total_tested','rif_resistant']);
  await page.locator('#table-unit').fill('people');
  await expect(page.locator('#table-status')).toContainText('29 rows');
  await page.locator('#table-dialog #config-apply').click();
  await label(page,tested,'Records tested and rifampicin resistant, by age group and sex');

  // 2. THE REFERENCE: everyone tested, by age group, whatever their sex.
  await add(page,'group_table');const reference=await idOf(page,'group_table');
  await tidy(page);await wire(page,tested,reference,'records');
  await page.locator(`.react-flow__node[data-id="${reference}"]`).click();await page.locator('#configure-step').click();
  const g=page.locator('#group-config');
  await g.locator('[data-group-by="age_group"]').check();
  await g.locator('#group-aggregate').selectOption('sum');
  await g.locator('#config-apply').click();
  await label(page,reference,'Everyone tested, by age group');
  await add(page,'table_output');const refShown=(await saved(page)).nodes.filter(n=>n.type==='table_output').at(-1).id;
  await tidy(page);await wire(page,reference,refShown,'table');await label(page,refShown,'Everyone tested, by age group');

  // 3. RATE, STANDARDIZED DIRECTLY: each sex's age-group rates weighted by everyone tested in each age group.
  await add(page,'rate');const rate=await idOf(page,'rate');
  await page.locator(`.react-flow__node[data-id="${rate}"]`).click();await page.locator('#configure-step').click();
  await page.locator('#rate-config #rate-source').selectOption('table');
  await page.locator('#rate-config #config-apply').click();
  await tidy(page);await wire(page,tested,rate,'records');
  await tidy(page);await wire(page,reference,rate,'reference');
  await page.locator(`.react-flow__node[data-id="${rate}"]`).click();await page.locator('#configure-step').click();
  const d=page.locator('#rate-config');
  if(await d.locator('#rate-form').count())await d.locator('#rate-form').selectOption('wide');
  await d.locator('#rate-numerator').selectOption('rif_resistant');
  await d.locator('#rate-denominator').selectOption('total_tested');
  await d.locator('#rate-unit').selectOption('people');
  await d.locator('#rate-kind').selectOption('proportion');
  await d.locator('#rate-multiplier').selectOption('100');
  await d.locator('#rate-group').selectOption('sex');
  // As workflow 3's rates by sex: every group shown, the 13 records of intersex people among them.
  await d.locator('#rate-minimum').fill('1');await d.locator('#rate-minimum').press('Tab');
  await d.locator('#rate-standardize').selectOption('direct');
  await d.locator('#rate-stratum').selectOption('age_group');
  // THE REFERENCE IS A STEP'S OUTPUT, read once it has run: before, its columns are typed, as the dialog offers.
  const choose=async(id,value)=>{const el=d.locator(id);
    if(await el.evaluate(e=>e.tagName)==='SELECT')await el.selectOption(value);else{await el.fill(value);await el.press('Tab');}};
  await choose('#rate-reference-stratum','age_group');
  await choose('#rate-reference-people','total_tested');
  await d.locator('#rate-interval').check();
  await d.locator('#rate-period').fill('2008 to 2013');await d.locator('#rate-period').press('Tab');
  await d.locator('#rate-vintage').fill('2008 to 2013');await d.locator('#rate-vintage').press('Tab');
  await d.locator('#config-apply').click();
  await label(page,rate,'Rifampicin resistance by sex, standardized by age group');
  await add(page,'table_output');const shown=(await saved(page)).nodes.filter(n=>n.type==='table_output').at(-1).id;
  await tidy(page);await wire(page,rate,shown,'table');await label(page,shown,'Rifampicin resistance (%) by sex, standardized by age group');
  await run(page);
  await page.locator(`.react-flow__node[data-id="${rate}"]`).click();await page.locator('#configure-step').click();
  await expect(d.locator('[data-rate-resolved]')).toContainText('Standardized directly by age_group');
  await d.locator('#config-cancel').click();

  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:/Rifampicin resistance \(%\) by sex, standardized by age group$/}).click();
  const statement=page.locator('#result-statement');
  await expect(statement).toContainText('Standardized directly by age_group');
  // INTERSEX PEOPLE WERE TESTED IN FIVE OF THE EIGHT AGE GROUPS: no rate in the other three, and none is guessed.
  await expect(statement).toContainText('1 group has no standardized figure. Intersex / indeterminate (I): No age_group');
  const shownAs=v=>String(Number(v.toPrecision(4)));
  const table=page.locator('table').filter({hasText:'standardized by age_group'}).first();
  for(const [sex,figures] of Object.entries(FIGURES)){
    const row=table.locator('tr').filter({has:page.locator('th, td').first().getByText(sex,{exact:true})});
    for(const v of figures)await expect(row,sex).toContainText(shownAs(v));
  }
  await page.locator('[data-view="project"]').click();
  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'Drug-resistant tuberculosis in the Western Cape'}).first();
  await expect(block).toContainText('6 workflows');
  if(process.env.TB_EXPORT){
    const download=page.waitForEvent('download');
    await block.locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.TB_EXPORT);
  }
});
