import {test,expect} from './fixtures.mjs';
import {existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** THE STORY MAP, FROM PR #42'S REVIEW (2026-12-11): each finding a browser can check, on the DRC street-networks
 *  example's story map imported as a project of one's own. Every check failed before its repair (each is soft, so one
 *  run shows them all). */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2026-drc-street-networks/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2026-drc-street-networks is not checked out beside this repository.';
const QUESTION='How far did the two people who started Uganda’s outbreak travel to reach care in Kampala, leg by leg?';
/** WCAG's contrast ratio between two CSS colours. */
const contrast=(fg,bg)=>{const lum=c=>{const [r,g,b]=c.match(/\d+(\.\d+)?/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});
  return .2126*r+.7152*g+.0722*b;};const [a,b]=[lum(fg),lum(bg)].sort((p,q)=>q-p);return (a+.05)/(b+.05);};

test('the story map after review: dark theme, narrow windows, focus kept, works cited, print, a held leg, notes',async({page})=>{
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
  await page.locator('#run-button').click({timeout:60000});
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:300000});
  // A STEP'S CARD SAYS CHAPTER, the word the story map uses.
  await expect.soft(page.locator('.react-flow__node[data-id="road1"] [data-story-mark]')).toHaveAttribute('aria-label',/In the story map: (one chapter|\d+ chapters)/);

  // A WORK CITED from a chapter's story note, as Cite in the note's dialog keeps it.
  await page.evaluate(()=>{const all=JSON.parse(localStorage.getItem('fieldwork-projects-v1'));const p=all.find(x=>x.story);
    const note=p.notes.find(n=>n.kind==='authored'&&p.story.marks.some(m=>m.note===n.id));
    // THE EXAMPLE'S OWN CONCLUSION taken out, so the publication's, the story's fallback for it, is what is shown.
    delete (p.publication??{})['role:conclusion'];
    note.works=[{citation:{type:'report',authors:[{family:'Writer',given:'Anne'}],title:'Two journeys into Uganda',
      place:'Kampala',publisher:'A ministry'},published:'2026'}];
    localStorage.setItem('fieldwork-projects-v1',JSON.stringify(all));});
  const view=page.locator('#publication-view'),host=view.locator('[data-story-map-host]');
  const openStory=async()=>{
    await page.locator('[data-view="notes"]').click();
    await page.locator('[data-publication-open="story-map"]').click();
    await expect(view.locator('.catchment-leaflet')).toBeVisible();
  };
  await openStory();
  const active=()=>view.locator('[data-story-map]').getAttribute('data-story-active');
  const focused=()=>page.evaluate(()=>{const e=document.activeElement;return e?[e.closest('[data-story-section]')?.getAttribute('data-story-section')??null,
    e.getAttribute('data-story-move')??e.getAttribute('data-pub-write')??(e.hasAttribute('data-story-view')?'view':e.tagName)]:null;});

  // THE MAP IS A REGION, named (4.1.2).
  await expect.soft(view.locator('#story-stage')).toHaveAttribute('role','region');

  // WORKS CITED, as the publication lists them.
  const cited=view.locator('[data-story-part="references"] ol.pub-references li');
  expect.soft(await cited.count(),'works cited are listed').toBeGreaterThan(0);

  // A LEG HELD WHILE PAUSED ASKS FOR NO FRAMES, and plays on to its end.
  await page.emulateMedia({reducedMotion:'no-preference'});
  const pause=view.locator('[data-story-pause]');
  await pause.click();
  await view.locator('[data-story-section="c1-road"]').focus();
  await expect(host.locator('.story-icon')).toHaveCount(1,{timeout:15000});
  await page.waitForTimeout(1500);
  const frames=await page.evaluate(()=>new Promise(resolve=>{let n=0;const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=f=>{n++;return raf.call(window,f);};
    setTimeout(()=>{window.requestAnimationFrame=raf;resolve(n);},1000);}));
  expect.soft(frames,'frames asked for in a second, a leg held').toBeLessThan(10);
  await expect.soft(host.locator('.story-icon')).not.toHaveAttribute('data-story-done','true');
  await pause.click();
  await expect.soft(host).toHaveAttribute('data-story-played','c1-road',{timeout:20000});
  await page.emulateMedia({reducedMotion:'reduce'});

  // MOVED, AND STILL THERE: the chapter moved is the one shown, and its Move down still has focus.
  await view.locator('[data-story-section="c1-road"] [data-story-move="1"]').click();
  await expect(view.locator('.story-section h2').nth(2)).toHaveText('Case one: by road, Nebbi to Arua');
  await expect.poll(active,{timeout:5000}).toBe('c1-road');
  expect.soft(await focused()).toEqual(['c1-road','1']);
  // USE THIS VIEW keeps the chapter shown and the focus on the button.
  await view.locator('[data-story-section="c1-kampala"]').focus();
  await view.locator('[data-story-section="c1-kampala"] [data-story-view]').click();
  await expect(view.locator('[data-story-section="c1-kampala"] [data-story-view]')).toHaveAttribute('aria-pressed','true');
  await expect.poll(active,{timeout:5000}).toBe('c1-kampala');
  expect.soft(await focused()).toEqual(['c1-kampala','view']);
  // CANCEL AND ESCAPE IN A PART'S EDITOR give focus back to its Write.
  const write=view.locator('[data-story-part="introduction"] [data-pub-write]');
  await write.click();await view.locator('[data-pub-cancel]').click();
  expect.soft(await focused()).toEqual([null,'role:storyIntroduction']);
  await write.click();await view.locator('#pub-text').press('Escape');
  await expect(view).toBeVisible();
  expect.soft(await focused()).toEqual([null,'role:storyIntroduction']);

  // A PUBLICATION'S CONCLUSIONS, shown as the story map's, open in its editor.
  await view.locator('[data-publication-kind]').selectOption('publication');
  await view.locator('[data-pub-write="closing"]').click();
  await view.locator('#pub-text').fill('Both travelled far.');
  await view.locator('[data-pub-save]').click();
  await view.locator('[data-publication-kind]').selectOption('story-map');
  await expect(view.locator('[data-story-part="conclusion"] .story-text')).toHaveText('Both travelled far.');
  await view.locator('[data-story-part="conclusion"] [data-pub-write]').click();
  await expect.soft(view.locator('#pub-text')).toHaveValue('Both travelled far.');
  await view.locator('[data-pub-cancel]').click();

  // DARK THEME: every button, link-like button and table cell in the story map at WCAG AA on what it sits on.
  await page.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));
  const inks=await view.locator('[data-story-map]').evaluate(root=>[...root.querySelectorAll('button,.story-figure td,.story-figure th')]
    .filter(e=>e.textContent.trim()&&e.getClientRects().length).map(e=>{let bg='rgba(0, 0, 0, 0)',at=e;
      while(at&&/rgba\(0, 0, 0, 0\)|transparent/.test(bg)){bg=getComputedStyle(at).backgroundColor;at=at.parentElement;}
      return {text:e.textContent.trim().slice(0,30),colour:getComputedStyle(e).color,bg,size:parseFloat(getComputedStyle(e).fontSize)};}));
  expect(inks.length).toBeGreaterThan(5);
  for(const s of inks){expect.soft(contrast(s.colour,s.bg),`${s.text} in dark: AA`).toBeGreaterThanOrEqual(4.5);
    expect.soft(s.size,`${s.text}: 14 px or more`).toBeGreaterThanOrEqual(14);}
  // AND THE PART EDITOR STYLED AS IN A PUBLICATION, its box bordered and its text dark on white.
  await write.click();
  const editor=await view.locator('.pub-editor').evaluate(e=>{const s=getComputedStyle(e),t=getComputedStyle(e.querySelector('textarea'));
    return {border:s.borderTopWidth,colour:t.color,bg:t.backgroundColor};});
  expect.soft(editor.border).toBe('2px');
  expect.soft(contrast(editor.colour,editor.bg)).toBeGreaterThanOrEqual(4.5);
  await view.locator('[data-pub-cancel]').click();
  await page.evaluate(()=>document.documentElement.removeAttribute('data-theme'));

  // 200% ZOOM AND 320 PX: the map's stage ends where the narrative begins, nothing over it.
  for(const [width,height] of [[700,450],[320,640]]){
    await page.setViewportSize({width,height});
    // THE MAP ITSELF, not its row: the row kept its size while the map ran out of it.
    const [stage,narrative]=await Promise.all([view.locator('.story-stage .catchment-leaflet').boundingBox(),view.locator('.story-narrative').boundingBox()]);
    expect.soft(stage.y+stage.height,`the map stays above the narrative at ${width}×${height}`).toBeLessThanOrEqual(narrative.y+1);
  }
  await page.setViewportSize({width:1400,height:900});

  // PRINTED: no Write, no Save, no "Not written yet", and no screen of space after each part.
  await page.emulateMedia({media:'print'});
  const printed=await view.locator('[data-story-map]').evaluate(root=>({
    shown:[...root.querySelectorAll('.story-write,.story-save,.story-unwritten')].filter(e=>getComputedStyle(e).display!=='none').length,
    gap:Math.max(...[...root.querySelectorAll('.story-part')].map(e=>parseFloat(getComputedStyle(e).marginBottom)))}));
  expect.soft(printed.shown,'nothing to write or save is printed').toBe(0);
  expect.soft(printed.gap,'a part is followed by a line, not 40% of a screen').toBeLessThanOrEqual(32);
  await page.emulateMedia({media:'screen'});
  await view.locator('[data-publication-back]').click();

  // A STORY MAP'S NOTE: no IMRaD gloss, and no claim that no target has a place for it.
  await page.locator('#notes-view [data-story-others] [data-add-note]').click();
  await expect(page.locator('#note-dialog')).toBeVisible();
  await expect.soft(page.locator('#note-dialog #note-gloss')).toHaveText('');
  await expect.soft(page.locator('#note-dialog #note-targets')).not.toContainText('No target');
  await page.keyboard.press('Escape');
  // AND WORKS CITED UNDER THE CHAPTERS IN NOTES.
  await expect.soft(page.locator('#notes-view [data-story-references] ol li').first()).toBeVisible();

  // A CHAPTER WITH EVERY LEG UNTICKED PLAYS NONE, and stays so.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="road1"]').click();
  await page.locator('#inspector-content #story-chapters').click();
  const ticked=page.locator('#story-chapter-dialog [data-story-mark="c1-road"] [data-story-leg]:checked');
  // CLICKED, NOT UNCHECKED: the body is drawn again on each change, and uncheck would wait on the box it replaced.
  for(let i=await ticked.count();i>0;i--){await ticked.first().click();await expect(ticked).toHaveCount(i-1);}
  await expect.soft(ticked).toHaveCount(0);
  await page.locator('#story-chapter-dialog #config-apply').click();
  await openStory();
  await view.locator('[data-story-section="c1-road"]').focus();
  await expect.soft(view.locator('[data-story-status]')).toHaveText('Case one: by road, Nebbi to Arua');
  await view.locator('[data-publication-back]').click();

  // THE MAP'S CONFIGURE…: a way of travelling chosen before the order is kept; a new order column lets each chapter play
  // every leg again, since the legs it chose were the old column's.
  await page.locator('[data-view="workflow"]').click();
  // One leg of the two chosen, so a chapter that plays every leg again is told apart.
  await page.locator('.react-flow__node[data-id="road1"]').click();
  await page.locator('#inspector-content #story-chapters').click();
  await page.locator('#story-chapter-dialog [data-story-mark="c1-road"] [data-story-leg]').first().click();
  await expect(page.locator('#story-chapter-dialog [data-story-mark="c1-road"] [data-story-leg]:checked')).toHaveCount(1);
  await page.locator('#story-chapter-dialog #config-apply').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#map-config');
  await dialog.locator('#story-order').selectOption('');
  await dialog.locator('#story-mode').selectOption('point_by');
  await expect.soft(dialog.locator('#story-mode')).toHaveValue('point_by');
  await dialog.locator('#story-order').selectOption('point_leg');
  await expect.soft(dialog.locator('#story-mode')).toHaveValue('point_by');
  await dialog.locator('#config-apply').click();
  await page.locator('.react-flow__node[data-id="road1"]').click();
  await page.locator('#inspector-content #story-chapters').click();
  await expect.soft(page.locator('#story-chapter-dialog [data-story-mark="c1-road"] [data-story-leg]:not(:checked)')).toHaveCount(0);
  await page.locator('#story-chapter-dialog #config-cancel').click();
  expect(errors).toEqual([]);
});
