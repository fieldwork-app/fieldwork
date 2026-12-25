import {test,expect} from './fixtures.mjs';
import {keepColumns,columnsOffered} from './keep-columns.mjs';
import {inChartSettings} from './map-settings.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** SYNDROMIC SURVEILLANCE, 2026: DID EVERY FACILITY REPORT EVERY WEEK? (fepi-4, 0.236). Added to the pinned project
 *  through the interface: the visits, one row per visit; the register of the three facilities expected to report; and
 *  Cases by period counting the visits by week with each week's reporting completeness by facility against the register.
 *  East Urgent Care sent nothing from 9 to 15 March 2026 (the example's scripts/silence.py), so that week is at two of
 *  three. The weeks and their facilities are counted here from the file. SYNDROMIC_COMPLETENESS_EXPORT saves the project
 *  for the example repository. */
test.use({serviceWorkers:'block'});

const ROOT='../../example-2026-syndromic-surveillance/';
const path=name=>fileURLToPath(new URL(ROOT+name,import.meta.url));
const BUNDLE=path('fieldwork-project.json.gz'),VISITS=path('data/visits.csv'),REGISTER=path('data/facilities.csv');
const skip=[BUNDLE,VISITS,REGISTER].every(existsSync)?false:'example-2026-syndromic-surveillance is not checked out beside this repository.';
const ID='urn:fieldwork:example:syndromic-surveillance-2026';
const NAME='Did every facility report every week?';
const TITLE='Emergency department visits by week, January to June 2026';
const SOURCE='Made-up emergency department visits, example-2026-syndromic-surveillance (scripts/make_visits.py)';

const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
const idOf=async(page,type)=>(await saved(page)).nodes.filter(n=>n.type===type).at(-1).id;
const add=async(page,type)=>{await page.locator('[data-view="workflow"]').click();await page.locator(`#node-library [data-add="${type}"]`).click();};
const tidy=async page=>{await page.locator('#tidy-button').click();await page.waitForTimeout(250);};
const open=async(page,id)=>{await page.locator('[data-view="workflow"]').click();await page.locator(`.react-flow__node[data-id="${id}"]`).click();};
const wire=async(page,from,to,port)=>{
  await expect(page.locator(`.react-flow__node[data-id="${to}"] [data-handleid]`).first()).toBeAttached();
  const source=page.locator(`.react-flow__node[data-id="${from}"] [data-handleid="out"]`);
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
  await open(page,id);
  const box=page.locator('[data-standard-section="label"] input').first();
  await box.fill(text);await box.press('Enter');
};
const run=async page=>{
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:180_000});
};

/** THE FILE'S OWN WEEKS: Monday to Sunday from 5 January, and the facilities with a visit in each. */
function weeks(){
  const [head,...lines]=readFileSync(VISITS,'utf8').trim().split(/\r?\n/);
  const at=Object.fromEntries(head.split(',').map((c,i)=>[c,i]));
  const start=Date.UTC(2026,0,5),seen=new Map();
  for(const line of lines){const c=line.split(','),date=c[at.date],facility=c[at.facility];
    const monday=new Date(start+Math.floor((Date.parse(date)-start)/(7*86400000))*7*86400000).toISOString().slice(0,10);
    if(!seen.has(monday))seen.set(monday,new Set());seen.get(monday).add(facility);}
  const register=readFileSync(REGISTER,'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',')[0]);
  return {count:lines.length,register,weeks:[...seen].sort(([a],[b])=>a.localeCompare(b))
    .map(([monday,here])=>({monday,silent:register.filter(f=>!here.has(f))}))};
}

test('Syndromic surveillance: each week\'s reporting completeness by facility against the register, added to the pinned project',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(420_000);
  const want=weeks();
  expect(want.register).toEqual(['North General','Riverside Community','East Urgent Care']);
  expect(want.weeks).toHaveLength(25);
  const low=want.weeks.filter(w=>w.silent.length);
  expect(low).toEqual([{monday:'2026-03-09',silent:['East Urgent Care']}]);
  const bundle=readFileSync(BUNDLE);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-syndromic-surveillance\/[^/]+\/fieldwork-project\.json\.gz/,r=>r.fulfill({status:200,body:bundle}));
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

  // 1. THE VISITS, one row per visit: its id, date and facility.
  await add(page,'table_input');const visits=await idOf(page,'table_input');
  await page.locator('#configure-step').click();await page.locator('#table-file').setInputFiles(VISITS);await columnsOffered(page);
  await page.locator('#table-shape').selectOption('long');
  await page.locator('#table-value').selectOption('age_years');
  await keepColumns(page,'table-keys',['visit_id','date','facility']);
  await page.locator('#table-dialog #config-apply').click();await expect(page.locator('#table-dialog')).toBeHidden();
  await label(page,visits,'Emergency department visits, January to June 2026');

  // 2. THE REGISTER: the facilities expected to report, whether or not they did.
  await add(page,'table_input');const register=await idOf(page,'table_input');
  await page.locator('#configure-step').click();await page.locator('#table-file').setInputFiles(REGISTER);await columnsOffered(page);
  await page.locator('#table-shape').selectOption('long');
  await page.locator('#table-value').selectOption('kind');
  await keepColumns(page,'table-keys',['facility']);
  await page.locator('#table-dialog #config-apply').click();await expect(page.locator('#table-dialog')).toBeHidden();
  await label(page,register,'The register: facilities expected to report');

  // 3. VISITS BY WEEK, with each week's completeness by facility against the register.
  await add(page,'case_series');const series=await idOf(page,'case_series');
  await open(page,series);await page.locator('#configure-step').click();
  await page.locator('#series-config #series-input').selectOption('table-case');
  await page.locator('#series-config #config-apply').click();
  await tidy(page);await wire(page,visits,series,'cases');
  await tidy(page);await wire(page,register,series,'register');
  await open(page,series);await page.locator('#configure-step').click();
  const d=page.locator('#series-config');
  await d.locator('#series-date').selectOption('date');
  await d.locator('#series-kind').selectOption('other');
  await d.locator('#series-period').selectOption('week');
  await d.locator('#series-case').selectOption('visit_id');
  await d.locator('#series-unit').selectOption('facility');
  await d.locator('#series-register').selectOption('facility');
  const said=d.locator('[data-series-completeness]');
  await expect(said).toContainText('from 66.7% to 100% of 3 units the register lists in facility');
  await expect(said).toContainText('Below the 80% target in 1 of 25: Week beginning 2026-03-09 66.7% (silent: East Urgent Care)');
  await d.locator('#config-apply').click();
  await label(page,series,'Visits by week, and the facilities that reported');

  // 4. THE TABLE AND THE CURVE.
  await add(page,'table_output');const shown=await idOf(page,'table_output');
  await tidy(page);await wire(page,series,shown,'table');await label(page,shown,'Visits by week, and each week\'s completeness');
  await add(page,'chart_output');const chart=await idOf(page,'chart_output');
  await tidy(page);await wire(page,series,chart,'records');await label(page,chart,'Visits by week');
  // ITS OWN TITLE, AND THE SOURCE WRITTEN, so the figure says what it shows and where its numbers came from.
  await open(page,chart);
  await inChartSettings(page,async c=>{
    await c.locator('#chart-title').fill(TITLE);await c.locator('#chart-title').press('Tab');
    await c.locator('#chart-source-note').fill(SOURCE);await c.locator('#chart-source-note').press('Tab');});
  await run(page);

  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:/Visits by week, and each week.s completeness$/}).click();
  const statement=page.locator('#result-statement');
  await expect(statement).toContainText('Below the 80% target in 1 of 25: Week beginning 2026-03-09 66.7% (silent: East Urgent Care)');
  await expect(statement).toContainText('A count in such a period may be low because units did not report.');
  await page.getByRole('tab',{name:/ Visits by week$/}).click();
  await expect(page.getByRole('figure',{name:/reporting below 80% in 1 week: Week beginning 2026-03-09 67%/})).toBeVisible();
  await expect(page.locator('#vega-chart svg.marks')).toContainText('Made-up emergency department visits, example-2026-syndromic-surveillance');
  await expect(page.locator('#vega-chart svg.marks')).toContainText(TITLE);
  await page.screenshot({path:'test-results/syndromic-completeness.png',fullPage:true});
  await page.locator('[data-view="project"]').click();
  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'Syndromic surveillance, 2026'}).first();
  await expect(block).toContainText('6 workflows');
  if(process.env.SYNDROMIC_COMPLETENESS_EXPORT){
    const download=page.waitForEvent('download');
    await block.locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.SYNDROMIC_COMPLETENESS_EXPORT);
  }
});
