import {test,expect} from './fixtures.mjs';
import {existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** EXPLORE'S NOTES ARE STOPS OF THE STORY (the practitioner, 2026-12-12: *"The Explore part became a build playback when
 *  it was not supposed to be ... it should be done within story map as part of the flow of the story map, not outside of
 *  it"*). On the DRC example's story map imported as a project of one's own: two notes added to Explore, each a stop of its
 *  own reached as a chapter is; moved; one given the map's view, kept in the story; and nothing that leaves the story
 *  map. Until then Explore listed its notes under one stop and offered a playback that closed the story map. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2026-drc-street-networks/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2026-drc-street-networks is not checked out beside this repository.';
const QUESTION='How far did the two people who started Uganda’s outbreak travel to reach care in Kampala, leg by leg?';

test('each Explore note is a stop of the story, with a view of its own',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(300000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles(BUNDLE.pathname);
  await expect(page.locator('.toast').last()).toContainText(/imported with \d+ workflows/,{timeout:60000});
  await page.evaluate(()=>{const all=JSON.parse(localStorage.getItem('fieldwork-projects-v1'));const p=all.find(x=>x.story);
    // THE EXAMPLE'S OWN FIVE STOPS taken out, so the two notes below are Explore's only ones.
    delete p.story.explore;
    p.notes.push({kind:'authored',id:'explore-a',section:'Methods',text:'First, a study area.'},
      {kind:'authored',id:'explore-b',section:'Methods',text:'Then the roads, read from a map.'});
    localStorage.setItem('fieldwork-projects-v1',JSON.stringify(all));});
  // THE ROUTES RUN, so the chapters have their map and a note can take its view.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#workflow-select').selectOption(await page.locator('#workflow-select option',{hasText:QUESTION}).getAttribute('value'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:300000});
  const view=page.locator('#publication-view'),explore=view.locator('[data-story-part="explore"]');
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();
  await expect(explore).toBeVisible({timeout:30000});
  await explore.locator('[data-story-explore-add]').selectOption('explore-a');
  await explore.locator('[data-story-explore-add]').selectOption('explore-b');
  // EACH A STOP, after Explore's heading, in the narrative's own order of stops.
  const stops=await view.locator('[data-story-stop]').evaluateAll(s=>s.map(x=>x.dataset.storyStop));
  expect(stops.slice(stops.indexOf('explore'),stops.indexOf('explore')+3)).toEqual(['explore','explore:explore-a','explore:explore-b']);
  const b=view.locator('[data-story-explore-note="explore-b"]');
  await expect(b).toContainText('Explore · 2 of 2');
  await b.locator('[data-story-explore-move="-1"]').click();
  await expect(view.locator('[data-story-explore-note]')).toHaveText([/Then the roads/,/First, a study area/]);
  // REACHED AS A CHAPTER IS: the map shows it, and says so.
  await view.locator('[data-story-explore-note="explore-b"]').focus();
  await expect(view.locator('[data-story-map]')).toHaveAttribute('data-story-active','explore:explore-b');
  await expect(view.locator('[data-story-status]')).toHaveText('Explore, 1 of 2.');
  // ITS VIEW KEPT IN THE STORY, and the button says so.
  await view.locator('[data-story-explore-note="explore-b"] [data-story-view]').click();
  await expect(view.locator('[data-story-explore-note="explore-b"] [data-story-view]')).toHaveAttribute('aria-pressed','true');
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-projects-v1')).find(x=>x.story).story.explore);
  expect(kept.notes).toEqual(['explore-b','explore-a']);
  expect(Object.keys(kept.views)).toEqual(['explore-b']);
  // NOTHING LEADS OUT OF THE STORY.
  await expect(view.locator('[data-story-play], [data-story-explore-workflow]')).toHaveCount(0);
  await expect(view).toBeVisible();
  expect(errors).toEqual([]);
});
