import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';

/** THE PLAIN-LANGUAGE CUE, UNDER THE TEXT FIELD.
 *
 *  The practitioner, 2026-12-17: *"Build it (note metrics) as a subtle cue under text field"*,
 *  which acts on experiment 202's decision of 2026-11-15 that the writing help is *"checks that
 *  flag and never rewrite"*.
 *
 *  What is asserted here is where it sits, that it reports and does not score, and that it cannot
 *  stand between an author and their own words: the note saves with the cue showing, unchanged.
 *  `tests/a-note-is-measured-while-it-is-written.test.mjs` covers what is measured.
 *
 *  Driven on the published bundle, like the rest of the notes tests. */
test.use({serviceWorkers:'block'});

const BUNDLE=new URL('../../example-1855-cholera-south-london/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false
  :'example-1855-cholera-south-london is not checked out beside this repository.';
const bundle=skip?Buffer.alloc(0):readFileSync(BUNDLE);

const southLondon=async page=>{
  await page.route(/raw\.githubusercontent\.com/,route=>route.fulfill({status:200,body:bundle}));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator('[data-open-example="urn:fieldwork:example:south-london-1854"]').click();
  await expect(page.locator('[data-example-status="urn:fieldwork:example:south-london-1854"]')).toContainText('digest matched',{timeout:20000});
  await page.locator('[data-view="notes"]').click();
  await page.locator('.notes-part').first().waitFor();
};
const newNote=async page=>{
  await page.locator('.notes-part[data-section="Discussion"] [data-add-note]').first().click();
  await expect(page.locator('#note-dialog')).toBeVisible();
};

test('the cue sits under the text field, says nothing until there is something to say, and names what it found',
  async({page})=>{test.skip(!!skip,skip);
  await southLondon(page);
  await newNote(page);
  const cue=page.locator('#note-plain');
  const area=page.locator('#note-text');
  // A NEW NOTE OPENS EMPTY, so the cue has nothing to report and is not there at all -- no empty
  // row, no reserved space, nothing to read.
  await expect(cue).toBeHidden();
  // UNDER THE TEXT FIELD, not above it and not in the footer beside the word count.
  const order=await page.evaluate(()=>{
    const dialog=document.querySelector('#note-dialog');
    const text=dialog.querySelector('#note-text'),said=dialog.querySelector('#note-plain');
    return text.compareDocumentPosition(said)&Node.DOCUMENT_POSITION_FOLLOWING?'after':'before';
  });
  expect(order).toBe('after');

  // A FRAGMENT AND A HOUSE TERM, both reported, with the author's own sentence quoted back.
  await area.fill('Recall bias. The cells are a finite reporting envelope.');
  await expect(cue).toBeVisible();
  await expect(cue).toContainText('1 of 2 sentences name no subject');
  await expect(cue).toContainText('“Recall bias.”');
  await expect(cue).toContainText('House shorthand: “finite reporting envelope”');

  // AND NO VERDICT ON THE WORDS. The cue counts and quotes; it does not grade.
  const said=(await cue.textContent())??'';
  for(const word of ['good','poor','better','should','improve','score','too long','too short'])
    expect(said.toLowerCase()).not.toContain(word);

  // WRITTEN PLAINLY, THE CUE GOES AWAY -- and it is not replaced by praise.
  await area.fill('We matched each sub-district to its water supply company by name, and 23 of 32 matched.');
  await expect(cue).toBeHidden();
  await expect(cue).toHaveText('');
});

test('the cue cannot refuse a note, and the words are saved exactly as they were written',
  async({page})=>{test.skip(!!skip,skip);
  await southLondon(page);
  await newNote(page);
  const words='Recall bias. Partial edges.';
  await page.locator('#note-text').fill(words);
  await expect(page.locator('#note-plain')).toBeVisible();
  // SAVE IS NOT BARRED, and the practitioner's own data-quality rule is why: a measure flags, it
  // never refuses.
  await expect(page.locator('#note-save')).toBeEnabled();
  await page.locator('#note-save').click();
  await expect(page.locator('#note-dialog')).toBeHidden();
  const written=page.locator('.notes-part[data-section="Discussion"] .notes-note').filter({hasText:'Recall bias'});
  await expect(written).toHaveCount(1);
  await expect(written).toContainText(words);
  // REOPENED, the same cue is read again from the same words.
  await written.locator('[data-note-open]').first().click();
  await expect(page.locator('#note-plain')).toContainText('sentences name no subject');
});
