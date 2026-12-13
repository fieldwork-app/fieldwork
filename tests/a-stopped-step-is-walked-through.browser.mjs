import {test,expect} from './fixtures.mjs';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';

/** A STEP THE LEARNER MUST COMPLETE IS WALKED THROUGH (the practitioner, 2026-12-12, on the sea-level example's PSMSL
 *  records: *"we should have a walkthrough manual that tells the user how to complete a workflow step with details"*).
 *  The records are fetched from the example's copy; here that copy cannot be reached, as for a learner offline, so Fetch
 *  and run fails at "Annual means". The failure offers the manual's own steps for that step: Configure…, the address,
 *  Fetch, its settings, Apply, then run. The canvas stays live beside it, so the learner does each step as it is read.
 *  Chromium, as the other example tests. */
test.use({serviceWorkers:'block'});

const ID='urn:fieldwork:example:sea-level-rise-philippines';
const example=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id===ID);
const DIR=new URL('../../example-2026-sea-level-rise-philippines/',import.meta.url);
const RECORDS='What does each tide gauge’s record say about the AR6 baseline?';

test('a run stopped at files the learner chooses offers the manual’s steps for that step',async({page,browserName})=>{
  test.skip(browserName==='webkit','the example tests run on Chromium');
  test.skip(!existsSync(new URL('.git',DIR)),'the example is not checked out beside this repository');
  test.setTimeout(300000);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-sea-level-rise-philippines\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    if(path.endsWith('psmsl-annual-philippine-gauges.zip'))return route.abort('internetdisconnected');
    try{route.fulfill({status:200,body:execFileSync('git',['-C',DIR.pathname,'show',`${example.commit}:${decodeURIComponent(path)}`],{maxBuffer:1<<30}),
      headers:{'access-control-allow-origin':'*'}});}
    catch{route.fulfill({status:404,body:''});}
  });
  await page.route(/tile\.openstreetmap\.org|basemaps\.cartocdn|arcgisonline/,route=>route.abort('failed'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:120000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#workflow-select').selectOption({label:RECORDS});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText(/Not ready/i,{timeout:120000});
  await page.locator('#toast').getByRole('button',{name:'Fetch and run'}).click();
  await expect(page.locator('#toast')).toContainText('“Annual means” could not be fetched',{timeout:60000});

  await page.locator('#toast').getByRole('button',{name:'Walk me through it'}).click();
  const panel=page.locator('#step-walkthrough');
  await expect(panel).toBeVisible();
  await expect(panel.locator('h2')).toContainText('Annual means');
  await expect(panel,'the next step’s note is not this step’s').not.toContainText('The four years');
  await expect(page.locator('#toast'),'the message gives way to the walkthrough').not.toHaveClass(/visible/);
  await expect(panel,'the address to fetch from is given, to copy').toContainText('psmsl-annual-philippine-gauges.zip');
  await expect(panel.getByRole('button',{name:'Copy URL of a CSV, Stata file or zip'})).toHaveCount(1);
  // AND HOW TO GET THE FILES YOURSELF, from where they are published (2026-12-12).
  await expect(panel).toContainText('Get it yourself');
  await expect(panel.locator('a[href="https://psmsl.org/data/obtaining/rlr.annual.data/145.rlrdata"]')).toHaveCount(1);
  const said=await panel.locator('ol > li').allTextContents();
  expect(said[0],'the first thing to do is open the step').toContain('Configure…');
  expect(said.some(s=>/Value column/.test(s)),'its settings are named').toBe(true);
  expect(said.at(-1),'it ends by running the workflow again').toContain('Run workflow');
  // THE STEP IS SELECTED and the canvas stays live: Configure… opens the step's dialog with the walkthrough open.
  await expect(page.locator('#inspector')).toContainText('Annual means');
  await page.locator('#configure-step').click();
  await expect(page.getByRole('dialog',{name:/Tabular data/})).toBeVisible();
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await panel.getByRole('button',{name:'Close'}).click();
  await expect(panel).toHaveCount(0);
});
