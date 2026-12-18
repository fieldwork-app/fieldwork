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
  const w=b.workflows.find(x=>(x.document.workflow??x.document).name===QUESTION).document;const flow=w.workflow??w;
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
    await page.locator('[data-publication-open="story-map"]').click();
    await expect(page.locator('#publication-view [data-publication-kind]')).toHaveValue('story-map');
    await expect(page.locator('#publication-view .catchment-leaflet')).toBeVisible();
  };
  await openStory();
  const view=page.locator('#publication-view'),sections=view.locator('.story-section:not(.story-explore-stop)');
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
  // PAUSED, AND PLAYED ON (WCAG 2.2.2; the practitioner, 2026-12-11): the moving icon holds where it is while paused, and
  // the leg plays to its end once played on. The button is reached by keyboard and says which it does.
  const pause=view.locator('[data-story-pause]');
  await expect(pause).toHaveText('Pause the journey');
  await expect(pause).toHaveAttribute('aria-pressed','false');
  // PAUSED FIRST, so a one-second leg cannot finish before the click lands (PR #42's review: a race).
  await pause.click();
  await sections.nth(1).focus();
  const moving=host.locator('.story-icon');
  await expect(moving).toHaveCount(1,{timeout:10000});
  await expect(pause).toHaveAttribute('aria-pressed','true');
  await expect(pause).toHaveText('Play the journey');
  const held=await moving.getAttribute('data-at');
  await page.waitForTimeout(1500);
  expect(await moving.getAttribute('data-at'),'the icon holds where it is').toBe(held);
  await expect(moving).not.toHaveAttribute('data-story-done','true');
  await pause.press('Enter');
  await expect(pause).toHaveAttribute('aria-pressed','false');
  await expect(host).toHaveAttribute('data-story-played','c1-road',{timeout:20000});
  expect(near(await moving.getAttribute('data-at'),endOf('c1-1'))).toBe(true);

  // READ AT 16 PX OR MORE, every colour of the narrative at WCAG AA against what it sits on.
  const styles=await view.locator('.story-narrative').evaluate(root=>[...root.querySelectorAll('h1,h2,p,.story-text *')].filter(e=>e.textContent.trim())
    .map(e=>{const s=getComputedStyle(e);let bg='rgba(0, 0, 0, 0)',at=e;
      while(at&&/rgba\(0, 0, 0, 0\)|transparent/.test(bg)){bg=getComputedStyle(at).backgroundColor;at=at.parentElement;}
      return {text:e.textContent.slice(0,30),size:parseFloat(s.fontSize),colour:s.color,bg};}));
  for(const s of styles){
    expect(s.size,`${s.text}: 16 px or more`).toBeGreaterThanOrEqual(16);
    expect(contrast(s.colour,s.bg),`${s.text}: AA`).toBeGreaterThanOrEqual(4.5);}

  // ITS PARTS (experiment 253): a project's own story map offers each to write; Explore draws every leg at once.
  for(const part of ['introduction','conclusion','about','credits'])
    await expect(view.locator(`[data-story-part="${part}"] [data-pub-write]`)).toHaveCount(1);
  await expect(view.locator('.story-section .story-chapter').first()).toHaveText('Chapter 1 of 7');
  await view.locator('[data-story-part="introduction"] [data-pub-write]').click();
  await view.locator('#pub-text').fill('Ituri and western Uganda, May 2026.');
  await view.locator('[data-pub-save]').click();
  await expect(view.locator('[data-story-part="introduction"] .story-text')).toHaveText('Ituri and western Uganda, May 2026.');
  await view.locator('[data-story-part="explore"]').focus();
  await expect(host).toHaveAttribute('data-story-played','explore',{timeout:10000});
  await expect(host.locator('.story-icon[data-story-done="true"]')).toHaveCount(5);

  // SAVED AS STORYMAPJS AND TIMELINEJS: what each cannot hold is said before the file is saved.
  await view.locator('[data-story-save="storymapjs"]').click();
  const lost=page.locator('dialog.story-save-dialog [data-story-lost] li');
  await expect(lost.filter({hasText:/layers/})).toHaveCount(1);
  await expect(lost.filter({hasText:/straight line/})).toHaveCount(1);
  const download=page.waitForEvent('download');
  await page.locator('dialog.story-save-dialog [data-story-save-file]').click();
  const file=await download;
  expect(file.suggestedFilename()).toMatch(/-storymapjs\.json$/);
  const saved=JSON.parse(readFileSync(await file.path(),'utf8'));
  expect(saved.storymap.slides[0].type).toBe('overview');
  expect(saved.storymap.slides.filter(s=>s.fieldwork?.part==='chapter')).toHaveLength(7);
  await view.locator('[data-story-save="timelinejs"]').click();
  await expect(page.locator('dialog.story-save-dialog [data-story-lost] li').filter({hasText:/no date/})).toHaveCount(1);
  await page.locator('dialog.story-save-dialog [data-story-save-cancel]').click();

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

  // MARKED IN A STEP'S CHAPTER DIALOG: the table of each journey becomes a section, its story note written there.
  // The panel says what the story takes and the chapters are written in Story chapters… (inspector-13, 0.234 item 5).
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="journeyTable"]').click();
  await expect(page.locator('#inspector-content [data-story-taken]'))
    .toHaveText('The story map does not take this step as a chapter.');
  await page.locator('#inspector-content #story-chapters').click();
  const chapters=page.locator('#story-chapter-dialog');
  const take=chapters.locator('[data-story-take]');
  await expect(take).not.toBeChecked();
  await take.check();
  await expect(chapters.locator('[data-story-mark] legend')).toHaveText(/new chapter/i);
  await chapters.locator('[data-story-note]').fill('Each journey added up, leg by leg.');
  await chapters.locator('[data-story-note]').blur();
  // NOTHING IS KEPT UNTIL APPLY: the canvas carries no mark while the dialog is open.
  await expect(page.locator('.react-flow__node[data-id="journeyTable"] [data-story-mark]')).toHaveCount(0);
  await chapters.locator('#config-apply').click();
  await expect(page.locator('.react-flow__node[data-id="journeyTable"] [data-story-mark]')).toBeVisible();
  await expect(page.locator('#inspector-content [data-story-taken]')).toHaveText(/chapter 8 of 8/);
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
  await page.locator('#inspector-content #story-chapters').click();
  // THE NOTE IS STILL THERE WHEN THE DIALOG IS OPENED AGAIN, and a redraw does not wipe it (Gemini's review of PR #64,
  // blocker 1, 2026-12-18). The draft keys its notes by the mark's id and the markup read them by the mark's *note* id,
  // a different UUID, so every chapter carrying a story note opened with an empty box. A redraw -- any title, date or
  // leg change -- rendered it empty again, and a practitioner who touched that empty box and applied had the authored
  // note deleted outright (`notes.splice(at, 1)`). The dialog filled and applied in one go, which is why the test above
  // passed over it.
  const again=page.locator('#story-chapter-dialog');
  await expect(again.locator('[data-story-note]')).toHaveValue('Each journey added up, leg by leg.');
  // A REDRAW, through the one path that triggers it: `set` redraws, `note` does not.
  await again.locator('[data-story-title]').fill('Each journey, added up');
  await again.locator('[data-story-title]').blur();
  await expect(again.locator('[data-story-note]')).toHaveValue('Each journey added up, leg by leg.');
  await again.locator('#config-apply').click();
  await openStory();
  await expect(sections.last().locator('.story-text')).toHaveText('Each journey added up, leg by leg.');
  await view.locator('[data-publication-back]').click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="journeyTable"]').click();
  await page.locator('#inspector-content #story-chapters').click();
  await page.locator('#story-chapter-dialog [data-story-take]').uncheck();
  await page.locator('#story-chapter-dialog #config-apply').click();

  // THE LEGS BY NAME IN A CHAPTER'S DIALOG, and the journey in the Map's Configure… (experiment 253).
  await page.locator('.react-flow__node[data-id="road1"]').click();
  await page.locator('#inspector-content #story-chapters').click();
  await expect(page.locator('#story-chapter-dialog .story-legs label').first()).not.toHaveText(/^\s*c1-1\s*$/);
  await expect(page.locator('#story-chapter-dialog .story-legs label').first()).toContainText('(c1-1)');
  await page.locator('#story-chapter-dialog #config-cancel').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#map-config');
  await expect(dialog.locator('#story-order')).toHaveValue('point_pair');
  await expect(dialog.locator('#story-mode')).toHaveValue('point_leg');
  expect(await dialog.locator('#story-order option').allTextContents()).toEqual(expect.arrayContaining(['point_pair','point_by','point_leg']));
  await expect(dialog.locator('[data-story-icon-for]')).toHaveCount(5);
  const rows=dialog.locator('[data-story-legs] tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(rows.first().locator('td').first()).toHaveText('c1-1');
  // A LEG REVERSED plays from its other end: the icon ends where the leg began.
  await dialog.locator('[data-story-reverse="c1-1"]').check();
  await dialog.locator('#config-apply').click();
  await openStory();
  await view.locator('[data-story-section="c1-road"]').focus();
  await expect(host).toHaveAttribute('data-story-played','c1-road',{timeout:20000});
  const back=host.locator('.story-icon[data-story-done="true"]');
  expect(near(await back.getAttribute('data-at'),endOf('c1-1')),'a reversed leg does not end at its pin').toBe(false);
  await view.locator('[data-publication-back]').click();

  // NOTES BY CHAPTER, NOT BY IMRaD, where the story map is the only target.
  await expect(page.locator('#notes-view [data-story-chapter]')).toHaveCount(7);
  await expect(page.locator('#notes-view [data-section="Introduction"] h3')).toHaveCount(0);
  await page.locator('#notes-view [data-story-others] [data-add-note]').click();
  await expect(page.locator('#note-dialog')).toBeVisible();
  await expect(page.locator('#note-dialog select#note-section')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await openStory();
  await expect(sections).toHaveCount(7);
  expect(errors).toEqual([]);
});
