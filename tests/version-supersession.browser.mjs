import {test,expect} from './fixtures.mjs';
import {readFileSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

// The practitioner's instruction, 2026-10-14: "We should not offer up old widget versions in the
// palette, only updated versions. When new versions appear, and a workflow is run that requires
// an old version, we have to alert the user that there is a newer version. The widget manual
// should explain what was changed in the current version, and to warn of deprecated or
// incompatible functionality."
//
// The palette half shipped that day. These are the other two halves, and they were both
// available in the data already: widget releases have carried `changes` since the registry
// existed and rulesets since 2026-10-12, and nothing read either one.

test('a step pinned to a superseded ruleset says so, and says what moving costs',async({page})=>{
  test.skip(true,'No shipped ruleset has a superseded version since 2026-11-11: extent-review, whose 1.0.0 these tests pinned, retired with outreach-criteria, nb06-evidence and access-review (docs/audits/old-naledi-audit.md). The notice is still in src/app.ts; it needs a ruleset published at two versions to be exercised.');
  const errors=collectPageErrors(page);
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-extent');
  // A worked example auto-runs on load and saves when the run finishes, so an edit written
  // before that lands is overwritten by the in-memory workflow.
  await expect(page.locator('body')).toContainText('Complete in',{timeout:30000});

  // No shipped example pins a stale version, which is the point of the palette change -- so a
  // stale pin has to be made. extent-review 1.0.0 is a real published version and the only
  // difference from 1.1.0 is the output port, which is why it is the interesting case.
  await page.evaluate(()=>{
    // Both keys: the single workspace the app boots from and the per-example map a reload with
    // ?example= reads. Writing only the first is silently discarded on reload.
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));
    const host=w.nodes.find(n=>n.type==='apply_ruleset');
    host.params.ruleset.version='1.0.0';
    // 1.0.0 returns decisions where 1.1.0 returns polygons, so what this step feeds is dropped --
    // which is exactly the incompatibility the notice is there to state.
    w.edges=w.edges.filter(e=>e.from!==host.id);
    // The project manifest records an inventory of what the workflow contains, and a saved
    // workflow whose manifest disagrees is refused on open -- which silently reset this edit to
    // the published template. Dropped so the app re-derives it, which is what it does for a
    // workflow that has none.
    delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const workspaces=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');
    workspaces['snow-extent']=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(workspaces));
  });
  await page.reload();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="review"]').click();

  // Named as not a drop-in, because the ports moved: that decides whether the practitioner is
  // looking at a convenience or at a rewiring job.
  const alert=page.locator('#inspector-content .inspector-alert');
  await expect(alert).toContainText('Pinned to 1.0.0');
  await expect(alert).toContainText('1.1.0 is available and is not a drop-in');
  await expect(alert).toContainText('Incompatible:');
  await expect(alert).toContainText('re-wired to accept polygons');
  // The pin keeps running, and the panel says why rather than nagging.
  await expect(alert).toContainText('which is what reproduces the results it was built on');
  expect(errors).toEqual([]);
});

test('the run names every superseded pin it just used',async({page})=>{
  test.skip(true,'No shipped ruleset has a superseded version since 2026-11-11: extent-review, whose 1.0.0 these tests pinned, retired with outreach-criteria, nb06-evidence and access-review (docs/audits/old-naledi-audit.md). The notice is still in src/app.ts; it needs a ruleset published at two versions to be exercised.');
  const errors=collectPageErrors(page);
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-extent');
  await expect(page.locator('body')).toContainText('Complete in',{timeout:30000});
  await page.evaluate(()=>{
    // Both keys: the single workspace the app boots from and the per-example map a reload with
    // ?example= reads. Writing only the first is silently discarded on reload.
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));
    const host=w.nodes.find(n=>n.type==='apply_ruleset');
    host.params.ruleset.version='1.0.0';
    // The wiring is left alone here: with the step's output disconnected the run refuses on the
    // unconnected table instead of completing, and a run that does not complete has no notice
    // to carry.
    // The project manifest records an inventory of what the workflow contains, and a saved
    // workflow whose manifest disagrees is refused on open -- which silently reset this edit to
    // the published template. Dropped so the app re-derives it.
    delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const workspaces=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');
    workspaces['snow-extent']=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(workspaces));
  });
  // The reload re-runs the example, and that run is the one the notice is about.
  await page.reload();
  // Said at the run, because that is the moment a result is produced by rules the practitioner
  // may not know are superseded.
  await expect(page.locator('body')).toContainText('1.1.0 is available and is not a drop-in',{timeout:30000});
  await expect(page.locator('body')).toContainText('The run used the pinned version');
  expect(errors).toEqual([]);
});

test('the Inspector says what the offered version of a widget changed',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-extent');
  // Wait for the example to settle before selecting. Clicking a node while the workspace is
  // still restoring leaves the Inspector on its empty state -- "Choose a node to inspect its
  // settings" -- and the assertion below then reads that instead of the node. WebKit is slow
  // enough to lose this and every Chromium run won it, which is the signature of a test racing
  // the application. Found 2026-10-17 by running the suite as the gate configures it.
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector).not.toContainText('Choose a node to inspect');
  // The version is READ from the registry, not typed here. It said 0.10.0 until map_output cut
  // 0.11.0 and 0.12.0 on consecutive days, and a test that names a version fails on the release
  // after the one it was written for -- which says nothing about the feature under test.
  const registry=JSON.parse(readFileSync(new URL('../widgets/registry.json',import.meta.url),'utf8'))
    .widgets.find(w=>w.nodeType==='map_output');
  const current=registry.currentVersion;
  // WHAT A PERSON SEES (docs/audits/test-reliance-audit.md, 2026-11-30): this read the whole Inspector and passed on two closed folds.
  await inspector.locator('details.standard-version > summary').click();
  await expect(inspector.locator('.widget-identity summary',{hasText:`What changed in ${current}`})).toBeVisible();
  // Folded by default for an ordinary release; the text is there once opened.
  await inspector.locator('.widget-identity details > summary',{hasText:`What changed in ${current}`}).click();
  // READ from the release too, for the same reason the version is. This asserted the word
  // "coverage" -- a word out of 0.12.0's note -- so cutting 0.13.0 failed a test about whether
  // the note is SHOWN, which says nothing about the feature under test. Words rather than a
  // phrase, so punctuation and escaping in a future note cannot break it either.
  const release=JSON.parse(readFileSync(
    new URL('../'+registry.releases.find(r=>r.version===current).path,import.meta.url),'utf8'));
  const words=[...new Set((release.changes[0].description.match(/[A-Za-z]{6,}/g)||[]))].slice(0,3);
  expect(words.length).toBeGreaterThan(0);
  for(const word of words)await expect(inspector).toContainText(word);
  await expect(inspector).toContainText('Earlier releases stay in the registry');
  expect(errors).toEqual([]);
});
