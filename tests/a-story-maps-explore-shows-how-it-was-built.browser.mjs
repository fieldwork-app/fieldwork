import {test,expect} from './fixtures.mjs';
import {existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** EXPLORE SHOWS HOW IT WAS BUILT (the practitioner, 2026-12-12: the story map's Explore to show *"the under the hood
 *  process for creating the routes ... how we assembled the workflow, like a build play back"*). On the DRC example's
 *  story map imported as a project of one's own: a note added to Explore, moved and taken out; the workflow chosen; and
 *  Play back opening that workflow with its build playback. Explore held one fixed sentence before. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2026-drc-street-networks/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2026-drc-street-networks is not checked out beside this repository.';
const QUESTION='How far did the two people who started Uganda’s outbreak travel to reach care in Kampala, leg by leg?';

test('Explore holds notes, and plays back how a workflow was built',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(300000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles(BUNDLE.pathname);
  await expect(page.locator('.toast').last()).toContainText(/imported with \d+ workflows/,{timeout:60000});
  await page.evaluate(()=>{const all=JSON.parse(localStorage.getItem('fieldwork-projects-v1'));const p=all.find(x=>x.story);
    p.notes.push({kind:'authored',id:'explore-a',section:'Methods',text:'First, a study area.'},
      {kind:'authored',id:'explore-b',section:'Methods',text:'Then the roads, read from a map.'});
    localStorage.setItem('fieldwork-projects-v1',JSON.stringify(all));});
  const view=page.locator('#publication-view'),explore=view.locator('[data-story-part="explore"]');
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();
  await expect(explore).toBeVisible({timeout:30000});
  // A chapter's own note is not offered; the two new ones are.
  const offered=await explore.locator('[data-story-explore-add] option').evaluateAll(o=>o.map(x=>x.value).filter(Boolean));
  expect(offered).toEqual(expect.arrayContaining(['explore-a','explore-b']));
  expect(offered).not.toContain('story-c1-road');
  await explore.locator('[data-story-explore-add]').selectOption('explore-a');
  await explore.locator('[data-story-explore-add]').selectOption('explore-b');
  await expect(explore.locator('[data-story-explore-note]')).toHaveText([/First, a study area/,/Then the roads/]);
  await explore.locator('[data-story-explore-note="explore-b"] [data-story-explore-move="-1"]').click();
  await expect(explore.locator('[data-story-explore-note]')).toHaveText([/Then the roads/,/First, a study area/]);
  await explore.locator('[data-story-explore-note="explore-a"] [data-story-explore-remove]').click();
  await expect(explore.locator('[data-story-explore-note]')).toHaveCount(1);
  // THE WORKFLOW ITS PLAYBACK OPENS, and the playback itself.
  const key=await explore.locator('[data-story-explore-workflow] option',{hasText:QUESTION}).getAttribute('value');
  await explore.locator('[data-story-explore-workflow]').selectOption(key);
  const play=explore.locator('[data-story-play]');
  await expect(play).toContainText(`Play back how “${QUESTION}” was built`);
  await play.click();
  await expect(view).toBeHidden();
  await expect(page.locator('#playback-bar')).toBeVisible({timeout:30000});
  await expect(page.locator('#workflow-select')).toHaveValue(key);
  await expect(page.locator('#playback-step')).toContainText('Step 0');
  expect(errors).toEqual([]);
});
