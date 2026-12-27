import {test,expect} from './fixtures.mjs';
import {keepColumns,columnsOffered} from './keep-columns.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** MERS-CoV, SOUTH KOREA, 2015: HOW SOON AFTER ONSET DID CASES DIE, AND DID IT DIFFER BY SEX? (data-1, experiment 265,
 *  2026-12-26). From an empty canvas: the line list, Time to event from dt_onset to dt_death, Dead in outcome, those
 *  alive followed to 16 June 2015, the day of the file's last diagnosis (this test's choice of cut, not the source's),
 *  one curve per sex; then Chart's middle line and its range as steps. The counts asserted are the file's own,
 *  computed here: 27 cases have no onset, and 9 of the 19 who died have no date of death, so both are left out. */
test.use({serviceWorkers:'block'});

const LIST=fileURLToPath(new URL('../../example-2015-mers-korea/data/mers_korea_2015_linelist.csv',import.meta.url));
const skip=existsSync(LIST)?false:'example-2015-mers-korea is not checked out beside this repository.';
const BUNDLE=fileURLToPath(new URL('../../example-2015-mers-korea/fieldwork-project.json.gz',import.meta.url));
const ID='urn:fieldwork:example:mers-korea-2015';
const PINNED=JSON.parse(readFileSync(fileURLToPath(new URL('../widgets/examples.json',import.meta.url)),'utf8')).examples.find(e=>e.id===ID).workflowCount;
const NAME='How soon after onset did cases die, and did it differ by sex?';
const CUT='2015-06-16';

const add=async(page,type)=>{await page.locator('[data-view="workflow"]').click();await page.locator(`#node-library [data-add="${type}"]`).click();};
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
const idOf=async(page,type)=>(await saved(page)).nodes.find(n=>n.type===type).id;
const tidy=async page=>{await page.locator('#tidy-button').click();await page.waitForTimeout(250);};
const wire=async(page,from,to,port)=>{
  const source=page.locator(`.react-flow__node[data-id="${from}"] [data-handleid="out"]`);
  // A step takes what is dropped on its one blank port, `layer`, bound by what arrives.
  const declared=await page.locator(`.react-flow__node[data-id="${to}"] [data-handleid="${port}"]`).count();
  const target=page.locator(`.react-flow__node[data-id="${to}"] [data-handleid="${declared?port:'layer'}"]`);
  await expect(source).toBeVisible();await expect(target).toBeVisible();
  const a=await source.boundingBox(),b=await target.boundingBox();
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:20});await page.mouse.up();
  if(await page.locator('dialog.choose-input').waitFor({timeout:600}).then(()=>true,()=>false))
    await page.locator(`dialog.choose-input button[data-port="${port}"]`).click();
  await expect.poll(async()=>(await saved(page)).edges.some(e=>e.from===from&&e.to===to),{message:`${from} -> ${to}`}).toBe(true);
};
const run=async(page,done=/Run complete/)=>{
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText(done,{timeout:120_000});
};

/** THE FILE'S OWN COUNTS: who is left out and why, and each sex's subjects and deaths. */
function expected(){
  const [head,...lines]=readFileSync(LIST,'utf8').trim().split(/\r?\n/);
  const cols=head.split(',').map(c=>c.replace(/"/g,''));
  const split=line=>line.match(/("([^"]*)"|[^,]*)(,|$)/g).slice(0,cols.length).map(v=>v.replace(/,$/,'').replace(/^"|"$/g,''));
  const rows=lines.map(l=>Object.fromEntries(split(l).map((v,i)=>[cols[i],v])));
  const noStart=rows.filter(r=>!r.dt_onset).length;
  const noDate=rows.filter(r=>r.dt_onset&&r.outcome==='Dead'&&!r.dt_death).length;
  const timed=rows.filter(r=>r.dt_onset&&!(r.outcome==='Dead'&&!r.dt_death));
  const by=sex=>({subjects:timed.filter(r=>r.sex===sex).length,events:timed.filter(r=>r.sex===sex&&r.outcome==='Dead').length});
  return {total:rows.length,noStart,noDate,F:by('F'),M:by('M')};
}

const label=async(page,id,text)=>{
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  const box=page.locator('[data-standard-section="label"] input').first();
  await box.fill(text);await box.press('Enter');
};

/** THE WORKFLOW, built on whatever canvas is open: the line list, Time to event, and Chart. `named` labels each step for
 *  its role, as the example carries it. */
async function build(page,want,named=false){
  await add(page,'table_input');
  const list=(await saved(page)).nodes.filter(n=>n.type==='table_input').at(-1).id;
  if(named)await label(page,list,'The line list: sex, onset, outcome and date of death');
  await page.locator(`.react-flow__node[data-id="${list}"]`).click();
  await page.locator('#configure-step').click();
  await page.locator('#table-file').setInputFiles(LIST);
  await columnsOffered(page);
  await page.locator('#table-shape').selectOption('long');
  await page.locator('#table-value').selectOption('age');
  await keepColumns(page,'table-keys',['id','sex','dt_onset','outcome','dt_death']);
  await page.locator('#table-dialog #config-apply').click();

  await add(page,'time_to_event');
  const tte=await idOf(page,'time_to_event');
  if(named)await label(page,tte,'Days from onset to death, one curve per sex');
  await tidy(page);await wire(page,list,tte,'records');
  await run(page,/Run complete|Not ready|failed/);
  await page.locator(`.react-flow__node[data-id="${tte}"]`).click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#time-to-event-dialog');
  await dialog.locator('#tte-start').selectOption('dt_onset');
  await dialog.locator('#tte-end').selectOption('dt_death');
  await dialog.locator('#tte-event').selectOption('outcome');
  await dialog.locator('[data-tte-event-value="Dead"]').check();
  await dialog.locator('#tte-follow-up').fill(CUT);await dialog.locator('#tte-follow-up').dispatchEvent('change');
  await dialog.locator('#tte-group').selectOption('sex');
  await dialog.locator('#tte-days').fill('14');await dialog.locator('#tte-days').dispatchEvent('change');
  // THE PREVIEW BESIDE THE SETTINGS says each sex's subjects and deaths, the test, and who was left out.
  const left=want.noStart+want.noDate;
  await expect(dialog.getByText(`F: ${want.F.subjects} subjects, ${want.F.events} events`)).toBeVisible({timeout:20000});
  await expect(dialog.getByText(`M: ${want.M.subjects} subjects, ${want.M.events} events`)).toBeVisible();
  await expect(dialog.getByText(/^Log-rank test between the 2 curves/)).toBeVisible();
  await expect(dialog.getByText(`${left} of ${want.total} left out: ${want.noStart} no start, ${want.noDate} event without an end date.`)).toBeVisible();
  await dialog.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toHaveText(
    `Time from dt_onset to Dead in outcome, ending at dt_death, those without the event or an end followed to ${CUT}, one curve per sex and the log-rank test between them, the risk by day 14.`);

  await add(page,'chart_output');
  const chart=await idOf(page,'chart_output');
  if(named)await label(page,chart,'Kaplan–Meier curves as steps, with their 95% range');
  await tidy(page);await wire(page,tte,chart,'records');
  await run(page);
  await page.locator(`.react-flow__node[data-id="${chart}"]`).click();
  await page.locator('#configure-step').click();
  const c=page.locator('#chart-config');
  await c.locator('#chart-figure').selectOption('band');
  await c.locator('#chart-points-along').selectOption('day');
  // THE TABLE ARRIVES WIDE, so its low, middle and high are three of its columns, and no column names them.
  await expect(c.locator('#chart-points-bandBy')).toHaveCount(0);
  await c.locator('#chart-points-bandLow').selectOption('lower 95%');
  await c.locator('#chart-points-bandMid').selectOption('survival');
  await c.locator('#chart-points-bandHigh').selectOption('upper 95%');
  await c.locator('#chart-points-colourBy').selectOption('sex');
  await c.locator('#chart-points-steps').check();
  await expect(c.locator('#chart-config-preview path[aria-roledescription="line mark"]')).toHaveCount(2,{timeout:20000});
  if(named){await c.locator('#chart-title').fill('Survival from onset to death by sex, MERS-CoV, South Korea, 2015');
    await c.locator('#chart-title').press('Tab');}
  await c.getByRole('button',{name:'Apply'}).click();
  await run(page);
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#vega-chart svg').first()).toContainText(named?'Survival from onset to death by sex, MERS-CoV, South Korea, 2015'
    :'by day: survival as steps, shaded from lower 95% to upper 95%',{timeout:20000});
  await expect(page.locator('#vega-chart path[aria-roledescription="line mark"]')).toHaveCount(2);
}

test('MERS Korea: days from onset to death by sex, a Kaplan–Meier curve per sex drawn as steps',async({page})=>{
  test.skip(!!skip,skip||'');
  test.setTimeout(300_000);
  const want=expected();
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await build(page,want);
});

/** THE SAME WORKFLOW ADDED TO THE PINNED PROJECT as its twelfth. MERS_EXPORT saves the project for the example
 *  repository. */
test('MERS Korea: the time-to-event workflow added to the pinned project',async({page})=>{
  test.skip(!!skip||!existsSync(BUNDLE),skip||'The example has no fieldwork-project.json.gz.');
  test.setTimeout(360_000);
  const want=expected();
  const bundle=readFileSync(BUNDLE);
  await page.route(/raw\.githubusercontent\.com\/[^/]+\/example-2015-mers-korea\/[^/]+\/fieldwork-project\.json\.gz/,r=>r.fulfill({status:200,body:bundle}));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:60000});
  // ONCE PINNED, THE PROJECT ALREADY HAS IT: deleted first, as a person rebuilding it would, so the test builds it again.
  const built=page.locator('#workflow-select option').filter({hasText:NAME});
  if(await built.count()){
    await page.locator('#workflow-select').selectOption(await built.getAttribute('value'));
    page.once('dialog',d=>d.accept());
    await page.locator('#delete-workflow').click();
    await expect(built).toHaveCount(0);
  }
  await page.locator('[data-view="project"]').click();
  await page.locator('#add-workflow').click();
  await page.locator('[data-view="project"]').click();
  await page.locator('#workflow-name-edit').fill(NAME);
  await page.locator('#workflow-name-edit').press('Enter');
  await build(page,want,true);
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
