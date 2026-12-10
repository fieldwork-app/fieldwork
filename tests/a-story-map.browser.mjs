import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {collectPageErrors} from './page-errors.mjs';

/** A STORY MAP (experiment 251; the practitioner, 2026-12-10): the two journeys that carried Ebola into Uganda, told as
 *  the narrative on the left and a map on the right that moves to each section and plays its legs. Imported from the
 *  example's repository as a project of one's own, so its sections can be marked, written and moved. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2026-drc-street-networks/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2026-drc-street-networks is not checked out beside this repository.';
const QUESTION='How far did the two people who started Uganda’s outbreak travel to reach care in Kampala, leg by leg?';

/** Where each leg ends: the pin it is measured to, as the project holds it. */
function endOf(pair){
  if(skip)return null;
  const b=JSON.parse(gunzipSync(readFileSync(BUNDLE)).toString('utf8'));
  const w=b.workflows.find(x=>/\/w7$/.test(x.key)).document;const flow=w.workflow??w;
  for(const id of ['roadTo1','straightTo1','roadTo2','straightTo2']){
    const n=flow.nodes.find(x=>x.id===id);const data=typeof n.params.data==='string'?JSON.parse(n.params.data):n.params.data??b.payloads[n.params.dataRef];
    const f=data.features.find(x=>x.properties.pair===pair);if(f)return f.geometry.coordinates;}
  return null;
}
const near=(said,[x,y])=>{const [a,b]=said.split(',').map(Number);return Math.abs(a-x)<1e-5&&Math.abs(b-y)<1e-5;};
/** WCAG's contrast ratio between two CSS colours. */
const contrast=(fg,bg)=>{const lum=c=>{const [r,g,b]=c.match(/\d+(\.\d+)?/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});
  return .2126*r+.7152*g+.0722*b;};const [a,b]=[lum(fg),lum(bg)].sort((p,q)=>q-p);return (a+.05)/(b+.05);};

test('the two journeys as a story map: seven sections, each leg played to its end, and marked, written and moved here',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(600000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles(BUNDLE.pathname);
  await expect(page.locator('.toast').last()).toContainText(/imported with \d+ workflows/,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  const legs=page.locator('#workflow-select option',{hasText:QUESTION});
  await page.locator('#workflow-select').selectOption(await legs.getAttribute('value'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:300000});

  const openStory=async()=>{
    await page.locator('[data-view="notes"]').click();
    await page.locator('[data-publication]').first().click();
    await expect(page.locator('#publication-view [data-publication-kind]')).toHaveValue('story-map');
    await expect(page.locator('#publication-view .catchment-leaflet')).toBeVisible();
  };
  await openStory();
  const view=page.locator('#publication-view'),sections=view.locator('.story-section');
  await expect(sections).toHaveCount(7);
  await expect(sections.locator('h2')).toHaveText(['Two journeys into Uganda','Case one: by road, Nebbi to Arua',
    'Case one: chartered flight, Arua to Entebbe','Case one: by road, Entebbe to Kibuli Hospital',
    'Case two: by boat across Lake Albert to Ntoroko','Case two: by bus, Ntoroko to Nakasero Hospital','Both journeys']);
  // THE DATE STRIP: the two dated sections, in date order.
  await expect(view.locator('[data-story-go]')).toHaveText([/15–16 May 2026/,/17–18 May 2026/]);

  // EACH LEG PLAYED TO ITS END: the icon at the pin the leg is measured to, the one the leg's value chose.
  const host=view.locator('[data-story-map-host]');
  const played=async(index,id,pair,icon)=>{
    await sections.nth(index).focus();
    await expect(host).toHaveAttribute('data-story-played',id,{timeout:20000});
    const done=host.locator('.story-icon[data-story-done="true"]');
    await expect(done).toHaveCount(1);
    await expect(done).toHaveAttribute('data-story-icon',icon);
    await expect(done).toHaveAttribute('data-story-leg',pair);
    expect(near(await done.getAttribute('data-at'),endOf(pair)),`${pair} ends at its pin`).toBe(true);
  };
  await played(1,'c1-road','c1-1','car');
  await played(2,'c1-flight','c1-2','plane');
  await played(3,'c1-kampala','c1-3','car');
  // UNDER REDUCED MOTION the same end, reached at once.
  await page.emulateMedia({reducedMotion:'reduce'});
  await sections.nth(4).focus();
  await expect(host).toHaveAttribute('data-story-played','c2-boat',{timeout:3000});
  const boat=host.locator('.story-icon[data-story-done="true"]');
  await expect(boat).toHaveAttribute('data-story-icon','boat');
  expect(near(await boat.getAttribute('data-at'),endOf('c2-1'))).toBe(true);
  await played(5,'c2-bus','c2-2','bus');
  // BOTH JOURNEYS: every leg, in the order column's order.
  await sections.nth(6).focus();
  await expect(host).toHaveAttribute('data-story-played','both',{timeout:5000});
  await expect(host.locator('.story-icon[data-story-done="true"]')).toHaveCount(5);
  await page.emulateMedia({reducedMotion:'no-preference'});

  // READ AT 16 PX OR MORE, every colour of the narrative at WCAG AA against what it sits on.
  const styles=await view.locator('.story-narrative').evaluate(root=>[...root.querySelectorAll('h1,h2,p,.story-text *')].filter(e=>e.textContent.trim())
    .map(e=>{const s=getComputedStyle(e);let bg='rgba(0, 0, 0, 0)',at=e;
      while(at&&/rgba\(0, 0, 0, 0\)|transparent/.test(bg)){bg=getComputedStyle(at).backgroundColor;at=at.parentElement;}
      return {text:e.textContent.slice(0,30),size:parseFloat(s.fontSize),colour:s.color,bg};}));
  for(const s of styles){
    expect(s.size,`${s.text}: 16 px or more`).toBeGreaterThanOrEqual(16);
    expect(contrast(s.colour,s.bg),`${s.text}: AA`).toBeGreaterThanOrEqual(4.5);}

  // CONFIGURE… lists the lines' columns, the order and how each was travelled chosen.
  await view.locator('[data-story-configure]').click();
  const dialog=page.locator('dialog.story-configure');
  await expect(dialog.locator('[data-story-order]')).toHaveValue('point_pair');
  await expect(dialog.locator('[data-story-mode]')).toHaveValue('point_leg');
  expect(await dialog.locator('[data-story-order] option').allTextContents()).toEqual(expect.arrayContaining(['point_pair','point_by','point_leg']));
  await expect(dialog.locator('[data-story-icon-for]')).toHaveCount(5);
  await dialog.locator('[data-story-cancel]').click();

  // MOVED, AND KEPT: case one's flight before its first road leg, across a reload.
  await sections.nth(1).locator('[data-story-move="1"]').click();
  await expect(view.locator('.story-section h2').nth(1)).toHaveText('Case one: chartered flight, Arua to Entebbe');
  await page.reload();
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#workflow-select').selectOption(await legs.getAttribute('value'));
  // UP TO 60 S FOR THE CLICK (2026-12-10). Under a full gate it took more than the default 15 s twice, the button already
  // "Running…". The page's part was three copies of a 119 MB workflow before the run's first step, now one
  // (docs/audits/efficiency-and-effectiveness-gains.md); the rest is Playwright's own trace, which copies the page
  // before each action: with it off the click took 4.2 s; with it on, 6.8 s, measured before the kept-run change.
  await page.locator('#run-button').click({timeout:60000});
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:300000});
  await openStory();
  await expect(view.locator('.story-section h2').nth(1)).toHaveText('Case one: chartered flight, Arua to Entebbe');
  await view.locator('[data-publication-back]').click();

  // MARKED IN A STEP'S INSPECTOR: the table of each journey becomes a section, its story note written there.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="journeyTable"]').click();
  const take=page.locator('#inspector-content [data-story-take]');
  await expect(take).not.toBeChecked();
  await take.check();
  await expect(page.locator('.react-flow__node[data-id="journeyTable"] [data-story-mark]')).toBeVisible();
  await expect(page.locator('#inspector-content [data-story-mark] legend')).toHaveText('Section 8 of 8');
  await page.locator('#inspector-content [data-story-note]').fill('Each journey added up, leg by leg.');
  await page.locator('#inspector-content [data-story-note]').blur();
  await openStory();
  await expect(sections).toHaveCount(8);
  await expect(sections.last().locator('h2')).toHaveText('Each journey');
  await expect(sections.last().locator('.story-text')).toHaveText('Each journey added up, leg by leg.');
  await expect(sections.last().locator('.story-figure table')).toBeVisible();
  // AND THE NOTE IS THE PROJECT'S, about the step, as any authored note is.
  const note=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-projects-v1')).find(p=>p.story)
    .notes.find(n=>n.text==='Each journey added up, leg by leg.'));
  expect(note).toMatchObject({kind:'authored',about:'journeyTable',section:'Results'});
  await view.locator('[data-publication-back]').click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="journeyTable"]').click();
  await page.locator('#inspector-content [data-story-take]').uncheck();
  await openStory();
  await expect(sections).toHaveCount(7);
  expect(errors).toEqual([]);
});
