import {test,expect} from './fixtures.mjs';
import {keepColumns,columnsOffered} from './keep-columns.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** MERS-CoV, SOUTH KOREA, 2015: WERE SOME HOSPITALS DEADLIER, ONCE AGE IS ALLOWED FOR? (fepi-3, 0.236). Added to the
 *  pinned project through the interface: the line list, a rule giving each case `died` (1 or 0) and `cases` (1), the
 *  deaths and cases by age class over every hospital as the reference, and Rate standardizing each hospital's case
 *  fatality indirectly by age class. Observed and expected are computed here from the file; the exact Poisson bounds are
 *  scipy 1.18.1's (stats.chi2.ppf), computed apart. MERS_EXPORT saves the project for the example repository. */
test.use({serviceWorkers:'block'});

const BUNDLE=fileURLToPath(new URL('../../example-2015-mers-korea/fieldwork-project.json.gz',import.meta.url));
const LIST=fileURLToPath(new URL('../../example-2015-mers-korea/data/mers_korea_2015_linelist.csv',import.meta.url));
const skip=existsSync(BUNDLE)&&existsSync(LIST)?false:'example-2015-mers-korea is not checked out beside this repository.';
const ID='urn:fieldwork:example:mers-korea-2015';
const PINNED=JSON.parse(readFileSync(fileURLToPath(new URL('../widgets/examples.json',import.meta.url)),'utf8')).examples.find(e=>e.id===ID).workflowCount;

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

/** THE FILE'S OWN FIGURES: each hospital's deaths observed, and those the case fatality of every case, age class by age
 *  class, expects among its cases. */
function expected(){
  const [head,...lines]=readFileSync(LIST,'utf8').trim().split(/\r?\n/);
  const cols=head.split(',').map(c=>c.replace(/"/g,''));
  const rows=lines.map(line=>Object.fromEntries(line.match(/("([^"]*)"|[^,]*)(,|$)/g).slice(0,cols.length).map((v,i)=>[cols[i],v.replace(/,$/,'').replace(/^"|"$/g,'')])));
  const byAge={};for(const r of rows){const a=byAge[r.age_class]??={d:0,n:0};a.n++;if(r.outcome==='Dead')a.d++;}
  const hospitals={};for(const r of rows){const h=hospitals[r.loc_hosp]??={observed:0,cases:0,expected:0};
    h.cases++;if(r.outcome==='Dead')h.observed++;h.expected+=byAge[r.age_class].d/byAge[r.age_class].n;}
  return {rows,byAge,hospitals};
}
// scipy 1.18.1: chi2.ppf(0.025, 2*O)/2/E and chi2.ppf(0.975, 2*O+2)/2/E.
const BOUNDS={'Samsung Medical Center, Seoul':[0.34283442692979793,1.7569125062786335],
  'Pyeongtaek St. Mary, Hospital, Pyeongtaek, Gyeonggi':[0.4481106160239874,3.220663571843274],
  'Konyang University Hospital, Daejeon':[0.4755671367639552,4.468958387098756],
  'Dae Cheong Hospital, Daejeon':[0.11166395909403247,3.330744524097383]};

test('MERS: each hospital\'s case fatality standardized indirectly by age class, added to the pinned project',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(300_000);
  const want=expected();
  expect(want.rows.length).toBe(162);
  const bundle=readFileSync(BUNDLE);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2015-mers-korea\/[^/]+\/fieldwork-project\.json\.gz/,r=>r.fulfill({status:200,body:bundle}));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:60000});
  // ONCE PINNED, THE PROJECT ALREADY HAS IT: deleted first, as a person rebuilding it would, so the test builds it again.
  const NAME='Were some hospitals deadlier, once age is allowed for?';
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
  await page.locator('#workflow-name-edit').fill('Were some hospitals deadlier, once age is allowed for?');
  await page.locator('#workflow-name-edit').press('Enter');

  // 1. THE LINE LIST: hospital, age class and outcome, one row per case.
  await add(page,'table_input');const list=(await saved(page)).nodes.filter(n=>n.type==='table_input').at(-1).id;
  await page.locator('#configure-step').click();await page.locator('#table-file').setInputFiles(LIST);await columnsOffered(page);
  await page.locator('#table-shape').selectOption('wide');
  await keepColumns(page,'table-keys',['id','loc_hosp','age_class','outcome']);
  await expect(page.locator('#table-status')).toContainText('162 rows × 1 value column');await page.locator('#table-dialog #config-apply').click();
  await label(page,list,'The line list: hospital, age class and outcome');

  // 2. EACH CASE COUNTED, AND COUNTED AS A DEATH OR NOT: cases is 1 for every case; died adds 1 where outcome is Dead.
  await add(page,'apply_ruleset');const rules=await idOf(page,'apply_ruleset');
  await page.locator(`.react-flow__node[data-id="${rules}"]`).click();await page.locator('#configure-step').click();
  await page.locator('#ruleset-config #ruleset-choice').selectOption('authored');
  await page.locator('#ruleset-config #config-apply').click();
  await page.locator('#rule-editor #config-apply').click();await expect(page.locator('#rule-editor')).toBeHidden();
  await tidy(page);await wire(page,list,rules,'subjects');
  await page.locator(`.react-flow__node[data-id="${rules}"]`).click();await page.locator('#configure-step').click();
  const editor=page.locator('#rule-editor');await expect(editor).toBeVisible();
  await editor.locator('[aria-label="Unit for age"]').fill('years');await editor.locator('[aria-label="Unit for age"]').press('Tab');
  await editor.locator('#rule-editor-add-every').click();
  const every=editor.locator('.rule-card').last();
  await every.locator('[data-part="column"]').fill('cases');await every.locator('[data-part="column"]').press('Tab');
  await every.getByLabel('First value',{exact:true}).selectOption('');
  await every.getByLabel('First number',{exact:true}).fill('1');await every.getByLabel('First number',{exact:true}).press('Tab');
  await every.getByLabel('Operation',{exact:true}).selectOption('plus');
  await every.getByLabel('Second value',{exact:true}).selectOption('');
  await every.getByLabel('Second number',{exact:true}).fill('0');await every.getByLabel('Second number',{exact:true}).press('Tab');
  await every.getByLabel('Unit of the new column',{exact:true}).fill('cases');await every.getByLabel('Unit of the new column',{exact:true}).press('Tab');
  await every.getByLabel('What the new column measures',{exact:true}).fill('one for each case');await every.getByLabel('What the new column measures',{exact:true}).press('Tab');
  await editor.locator('#rule-editor-add').click();
  const dead=editor.locator('.rule-card').last();
  await dead.locator('[data-part="field"]').selectOption('fwa:outcome');
  await dead.locator('[data-part="value"]').fill('Dead');await dead.locator('[data-part="value"]').press('Tab');
  await dead.locator('[data-part="then-kind"]').selectOption('add-points');
  await dead.locator('[data-part="column"]').fill('died');await dead.locator('[data-part="column"]').press('Tab');
  await dead.locator('[data-part="ap-points"]').fill('1');await dead.locator('[data-part="ap-points"]').press('Tab');
  await editor.locator('#config-apply').click();await expect(editor).toBeHidden();
  await label(page,rules,'Each case counted, and counted as a death or not');

  // 3. THE REFERENCE: deaths and cases by age class over every hospital.
  await add(page,'group_table');const reference=await idOf(page,'group_table');
  await tidy(page);await wire(page,rules,reference,'records');
  await page.locator(`.react-flow__node[data-id="${reference}"]`).click();await page.locator('#configure-step').click();
  const g=page.locator('#group-config');
  await g.locator('[data-group-by="age_class"]').check();
  await g.locator('#group-aggregate').selectOption('sum');
  await g.locator('#config-apply').click();
  await label(page,reference,'Deaths and cases by age class, every hospital');
  await add(page,'table_output');const refShown=(await saved(page)).nodes.filter(n=>n.type==='table_output').at(-1).id;
  await tidy(page);await wire(page,reference,refShown,'table');await label(page,refShown,'Deaths and cases by age class, every hospital');
  await run(page);
  await page.locator(`.react-flow__node[data-id="${reference}"]`).click();await page.locator('#configure-step').click();
  // READ WIDE, the ruleset's two columns are columns of numbers, and every one is totalled apart.
  await expect(g.locator('#group-total option').first()).toHaveText('Every column of numbers, each apart: age, cases, died');
  await g.locator('#config-apply').click();

  // 4. RATE, STANDARDIZED INDIRECTLY: each hospital's deaths over those its cases' age classes expect.
  await add(page,'rate');const rate=await idOf(page,'rate');
  await page.locator(`.react-flow__node[data-id="${rate}"]`).click();await page.locator('#configure-step').click();
  await page.locator('#rate-config #rate-source').selectOption('table');
  await page.locator('#rate-config #config-apply').click();
  await tidy(page);await wire(page,rules,rate,'records');
  await tidy(page);await wire(page,reference,rate,'reference');
  await page.locator(`.react-flow__node[data-id="${rate}"]`).click();await page.locator('#configure-step').click();
  const d=page.locator('#rate-config');
  if(await d.locator('#rate-form').count())await d.locator('#rate-form').selectOption('wide');
  await d.locator('#rate-numerator').selectOption('died');
  await d.locator('#rate-denominator').selectOption('cases');
  await d.locator('#rate-unit').selectOption('people');
  await d.locator('#rate-kind').selectOption('proportion');
  await d.locator('#rate-multiplier').selectOption('100');
  await d.locator('#rate-group').selectOption('loc_hosp');
  // EVERY HOSPITAL GETS ITS FIGURE: a hospital of few cases is shown with the width of its interval, not held back.
  await d.locator('#rate-minimum').fill('0');await d.locator('#rate-minimum').press('Tab');
  await d.locator('#rate-standardize').selectOption('indirect');
  await d.locator('#rate-stratum').selectOption('age_class');
  // THE REFERENCE IS A STEP'S OUTPUT, read once it has run: before, its columns are typed, as the dialog offers.
  const choose=async(id,value)=>{const el=d.locator(id);
    if(await el.evaluate(e=>e.tagName)==='SELECT')await el.selectOption(value);else{await el.fill(value);await el.press('Tab');}};
  await choose('#rate-reference-stratum','age_class');
  await choose('#rate-reference-people','cases');
  await choose('#rate-reference-events','died');
  await d.locator('#rate-interval').check();
  await d.locator('#rate-period').fill('20 May to 2 July 2015');await d.locator('#rate-period').press('Tab');
  await d.locator('#rate-vintage').fill('20 May to 2 July 2015');await d.locator('#rate-vintage').press('Tab');
  await d.locator('#config-apply').click();
  await label(page,rate,'Deaths observed over expected, by hospital, for age class');
  await add(page,'table_output');const shown=(await saved(page)).nodes.filter(n=>n.type==='table_output').at(-1).id;
  await tidy(page);await wire(page,rate,shown,'table');await label(page,shown,'Deaths observed over expected, by hospital');
  await run(page);
  // ONCE RUN, the dialog reads the reference and previews each hospital's figure.
  await page.locator(`.react-flow__node[data-id="${rate}"]`).click();await page.locator('#configure-step').click();
  await expect(d.locator('#rate-reference-events')).toHaveValue('died');
  await expect(d.locator('[data-rate-resolved]')).toContainText('Standardized indirectly by age_class');
  await d.locator('#config-cancel').click();

  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:/Deaths observed over expected, by hospital$/}).click();
  const statement=page.locator('#result-statement');
  await expect(statement).toContainText('Over every group, 19 observed and 19 expected: 1 (95% interval 0.602 to 1.562).');
  // THE TWO HOSPITALS WHOSE CASES WERE ALL AGED 30 TO 39, where no case died: nothing is expected, so nothing compares.
  await expect(statement).toContainText('2 groups have no standardized figure. Gangdong Kyuang Hee University Hospital and '
    +'Pyeongtaek fraternity hospital: The reference\u2019s rates expect no events here');
  const shownAs=v=>String(Number(v.toPrecision(4)));
  const table=page.locator('table').filter({hasText:'observed over expected, by age_class'}).first();
  for(const [hospital,[lower,upper]] of Object.entries(BOUNDS)){
    const h=want.hospitals[hospital];
    const row=table.locator('tr').filter({hasText:hospital});
    await expect(row,hospital).toContainText(shownAs(h.observed/h.expected));
    await expect(row,hospital).toContainText(shownAs(lower));await expect(row,hospital).toContainText(shownAs(upper));
  }
  await page.screenshot({path:'test-results/mers-age-standardized.png',fullPage:true});
  await page.locator('[data-view="project"]').click();
  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'MERS-CoV, South Korea, 2015'}).first();
  await expect(block).toContainText(`${PINNED} workflows`);
  if(process.env.MERS_EXPORT){
    const download=page.waitForEvent('download');
    await block.locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.MERS_EXPORT);
  }
});
