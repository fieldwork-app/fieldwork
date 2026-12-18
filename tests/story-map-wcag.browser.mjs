import {test,expect} from './fixtures.mjs';
import {existsSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {collectPageErrors} from './page-errors.mjs';

/** THE STORY MAP AGAINST WCAG (docs/audits/story-map-wcag-audit.md, 2026-12-11): the automated floor and the checks a
 *  browser can make, on the DRC street-networks example's story map, imported as a project of one's own so its parts can
 *  be written. Pass or fail per check, as the Trusted Tester method records them. VoiceOver is not here: it needs a
 *  person listening. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2026-drc-street-networks/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2026-drc-street-networks is not checked out beside this repository.';
const QUESTION='How far did the two people who started Uganda’s outbreak travel to reach care in Kampala, leg by leg?';

test('the story map: axe-core finds nothing at WCAG 2.0 and 2.1 A and AA; keyboard, focus, the dialog, zoom and reflow',async({page})=>{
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
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();
  const view=page.locator('#publication-view');
  await expect(view.locator('.catchment-leaflet')).toBeVisible();

  // 1. THE AUTOMATED FLOOR (1.1.1, 1.3.1, 1.4.3, 2.4.x, 4.1.2 and the rest axe-core reads), WCAG 2.0 and 2.1 A and AA.
  const scan=await new AxeBuilder({page}).include('#publication-view').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(scan.violations.map(v=>`${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);

  // 2. HEADINGS (1.3.1): one h1, the cover; every part and chapter an h2 under it.
  expect(await view.locator('.story-narrative h1').count()).toBe(1);
  expect(await view.locator('.story-narrative h3, .story-narrative h4').count()).toBe(0);

  // 3. KEYBOARD (2.1.1) AND FOCUS VISIBLE (2.4.7): by Tab alone, every part, chapter and control in the narrative is
  // reached in reading order, each with a visible outline, and the Pause control after them.
  await view.locator('[data-publication-back]').focus();
  const reached=[];
  for(let i=0;i<120;i++){
    await page.keyboard.press('Tab');
    const at=await page.evaluate(()=>{const e=document.activeElement;if(!e)return null;const s=getComputedStyle(e);
      return {stop:e.getAttribute('data-story-stop'),pause:e.hasAttribute('data-story-pause'),map:e.classList.contains('leaflet-container'),
        outline:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0||s.boxShadow!=='none',text:(e.textContent||'').trim().slice(0,30)};});
    if(!at)break;reached.push(at);
    if(at.map)break;
  }
  const stops=reached.filter(r=>r.stop).map(r=>r.stop);
  expect(stops.slice(0,1)).toEqual(['introduction']);
  // WORKS CITED A STOP OF ITS OWN since the example's works are cited on its notes (0.229).
  expect(stops).toEqual(expect.arrayContaining(['conclusion','explore','about','credits','references']));
  expect(stops.filter(s=>!['introduction','conclusion','explore','about','credits','references'].includes(s)&&!s.startsWith('explore:'))).toHaveLength(7);
  // EACH EXPLORE NOTE A STOP, reached by Tab after Explore's heading.
  expect(stops.filter(s=>s.startsWith('explore:'))).toHaveLength(5);
  for(const r of reached)expect(r.outline,`focus visible on ${r.stop??r.text}`).toBe(true);
  expect(reached.some(r=>r.pause),'Pause is reached by Tab').toBe(true);
  expect(reached.some(r=>r.map),'the map is reached by Tab').toBe(true);

  // 4. THE MAP BY KEYBOARD (2.1.1): arrow keys move it, + zooms it, as Explore asks the reader to.
  const map=view.locator('.catchment-leaflet');
  await map.focus();
  const before=await map.getAttribute('data-view-lng');
  await page.keyboard.press('ArrowRight');
  await expect.poll(()=>map.getAttribute('data-view-lng')).not.toBe(before);
  const zoom=Number(await map.getAttribute('data-view-zoom'));
  await page.keyboard.press('+');
  await expect.poll(async()=>Number(await map.getAttribute('data-view-zoom'))).toBeGreaterThan(zoom);

  // 5. THE SAVE DIALOG (2.4.3, 2.1.2): focus moves into it, Escape closes it, and focus returns to the button.
  const save=view.locator('[data-story-save="timelinejs"]');
  await save.focus();await page.keyboard.press('Enter');
  await expect(page.locator('dialog.story-save-dialog')).toBeVisible();
  expect(await page.evaluate(()=>!!document.activeElement?.closest('dialog.story-save-dialog'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog.story-save-dialog')).toHaveCount(0);
  expect(await page.evaluate(()=>document.activeElement?.getAttribute('data-story-save'))).toBe('timelinejs');

  // 6. A STATUS MESSAGE (4.1.3): the status line names the chapter reached, without moving focus.
  const status=view.locator('[data-story-status]');
  await expect(status).toHaveAttribute('role','status');
  await view.locator('.story-section').nth(1).focus();
  await expect(status).toContainText('Case one: by road, Nebbi to Arua');

  // 7. 200% ZOOM (1.4.4) AND REFLOW AT 320 PX (1.4.10): the narrative never scrolls sideways, and every heading is
  // whole within the window.
  for(const [width,height] of [[700,450],[320,640]]){
    await page.setViewportSize({width,height});
    const wide=await view.locator('.story-narrative').evaluate(n=>n.scrollWidth-n.clientWidth);
    expect(wide,`no sideways scroll at ${width} px`).toBeLessThanOrEqual(1);
    const cut=await view.locator('.story-narrative h1, .story-narrative h2').evaluateAll((hs,w)=>hs.filter(h=>h.getBoundingClientRect().right>w+1).length,width);
    // AND NOTHING ELSE IN THE VIEW WIDER THAN THE WINDOW, the map's tiles and panes aside, which are drawn past its edge.
    const over=await page.evaluate(w=>[...document.querySelectorAll('#publication-view *')].filter(e=>!e.closest('.leaflet-map-pane')
      &&e.getBoundingClientRect().width>w+1).map(e=>`${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),width);
    expect(over,`nothing wider than ${width} px`).toEqual([]);
    expect(cut,`no heading cut off at ${width} px`).toBe(0);
    // AND NOTHING OVER THE NARRATIVE (PR #42's review, missed by this audit at first): the map within its own row.
    const [shown,narrative]=await Promise.all([view.locator('.story-stage .catchment-leaflet').boundingBox(),view.locator('.story-narrative').boundingBox()]);
    expect(shown.y+shown.height,`the map above the narrative at ${width} px`).toBeLessThanOrEqual(narrative.y+1);
  }

  // 7b. CONTRAST IN THE DARK THEME (1.4.3; PR #42's review, missed by this audit at first): the story map is white paper
  // in every theme. Measured, not left to axe-core, which passed the dark theme while its buttons were 1.07:1.
  await page.setViewportSize({width:1400,height:900});
  await page.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));
  const lum=c=>{const [r,g,b]=c.match(/\d+(\.\d+)?/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});
    return .2126*r+.7152*g+.0722*b;};
  const ratio=(fg,bg)=>{const [a,b]=[lum(fg),lum(bg)].sort((p,q)=>q-p);return (a+.05)/(b+.05);};
  const inks=await view.locator('[data-story-map]').evaluate(root=>[...root.querySelectorAll('button,p,h1,h2,td,th,li')]
    .filter(e=>e.textContent.trim()&&e.getClientRects().length&&!e.closest('.leaflet-container,.story-status')).map(e=>{let bg='rgba(0, 0, 0, 0)',at=e;
      while(at&&/rgba\(0, 0, 0, 0\)|transparent/.test(bg)){bg=getComputedStyle(at).backgroundColor;at=at.parentElement;}
      return {text:e.textContent.trim().slice(0,30),colour:getComputedStyle(e).color,bg};}));
  for(const s of inks)expect.soft(ratio(s.colour,s.bg),`${s.text}, dark theme: AA`).toBeGreaterThanOrEqual(4.5);
  await page.evaluate(()=>document.documentElement.removeAttribute('data-theme'));

  // 8. WHERE A STORY MAP IS SET UP: the panel's sentence, the chapter dialog and the Map's Configure…, by the same
  // automated floor (the chapter form moved into Story chapters… with inspector-13, 0.234 item 5).
  await page.setViewportSize({width:1400,height:900});
  await view.locator('[data-publication-back]').click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="road1"]').click();
  await expect(page.locator('#inspector-content [data-story-taken]')).toBeVisible();
  const inspector=await new AxeBuilder({page}).include('#inspector-content [data-story-inspector]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(inspector.violations.map(v=>`${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await page.locator('#inspector-content #story-chapters').click();
  await expect(page.locator('#story-chapter-dialog [data-story-mark]').first()).toBeVisible();
  const chapters=await new AxeBuilder({page}).include('#story-chapter-dialog').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(chapters.violations.map(v=>`${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await page.locator('#story-chapter-dialog #config-cancel').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#inspector-content #configure-step').click();
  await expect(page.locator('#map-config [data-story-legs]')).toBeVisible();
  const configure=await new AxeBuilder({page}).include('#map-config').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(configure.violations.map(v=>`${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  expect(errors).toEqual([]);
});
