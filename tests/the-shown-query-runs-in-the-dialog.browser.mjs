import {test,expect} from './fixtures.mjs';
import {seedWorkflow} from './seed-workflow.mjs';
import {readFileSync} from 'node:fs';

/** AS SQL IS A TAB OF THE CONFIGURE DIALOG, AND RUN IT RUNS IT THERE.
 *
 *  The practitioner, 2026-12-17: *"I think the AS SQL should be in Configure dialog, as a tab"*; then, of running it,
 *  *"But Open in Query Tables in another widget, that might be disruptive. I am thinking more in the same configure
 *  dialog but a tab"*; and of the point of the whole surface, *"when users see how a table is queried in SQL and how
 *  that query actually 'transforms' a table is enlightening [...] maximize its value for learning, and validation."*
 *
 *  Driven on Hagelloch's own 188 cases, the step they were looking at: a self-join, the same table on both of Relate's
 *  ports. `tests/the-shown-query-runs-in-the-dialog.test.mjs` covers the comparison itself.
 *
 *  What is asserted here: that the tab exists and is reached by keyboard, that the settings are still there behind it,
 *  that Run it executes on the step's own tables and reports the same table, and -- the thing that matters most -- that
 *  nothing was added to the workflow by running it. */
test.use({serviceWorkers:'block'});
const data=JSON.parse(readFileSync(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));

const configured=async page=>{
  await seedWorkflow(page,{nodes:[
    {id:'cases',type:'point_input',x:20,y:60,params:{label:'188 measles cases, one per child',data}},
    {id:'relate',type:'relate_table',x:380,y:60,params:{label:'Each case’s infector',on:'',bring:''}}],
    edges:[{id:'e1',from:'cases',to:'relate',port:'records'},{id:'e2',from:'cases',to:'relate',port:'related'}]});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).not.toContainText('Running',{timeout:60_000});
  await page.locator('.react-flow__node[data-id="relate"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#relate-on').selectOption('infector');
  await page.locator('#relate-right-on').selectOption('case_ID');
  await page.locator('#relate-bring').selectOption('date_of_prodrome');
  await page.locator('#relate-bring-as').fill('infector_prodrome');
  await page.locator('#relate-bring-as').press('Tab');
  await page.locator('[name="relate-decision"][value="keep"]').check();
  await page.locator('#relate-join-label').fill('no infector recorded');
  await page.locator('#relate-join-label').press('Tab');
};

test('As SQL is a tab, and the query it shows is this join’s own',async({page})=>{
  test.setTimeout(180_000);
  await configured(page);
  const tab=page.locator('[data-config-tab="sql"]');
  await expect(tab).toHaveText('As SQL');
  // THE SETTINGS ARE THE FIRST TAB and are what the dialog opens on.
  await expect(page.locator('[data-config-tab="settings"]')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#relate-on')).toBeVisible();
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected','true');
  const query=page.locator('pre.sql-equivalent');
  await expect(query).toBeVisible();
  // A SELF-JOIN: the one table on both sides, named twice, one hop.
  await expect(query).toContainText('FROM "188 measles cases, one per child"');
  await expect(query).toContainText('LOWER(TRIM("infector"))');
  // THE DECISION IS IN THE QUERY: keeping the unmatched rows is what makes the join outer.
  await expect(query).toContainText('LEFT JOIN');
  // WHETHER THE ROW MATCHED decides the label, not whether the brought cell is empty (Gemini's review of PR #64,
  // 2026-12-18): a child whose infector IS recorded but has no prodrome date keeps an empty cell, as the step does.
  await expect(query).toContainText('CASE WHEN second."key_1" IS NULL THEN \'no infector recorded\' ELSE second."infector_prodrome" END');
  // ARROW KEYS MOVE BETWEEN TABS, so the tablist works without a mouse.
  await tab.press('ArrowLeft');
  await expect(page.locator('[data-config-tab="settings"]')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#relate-on')).toBeVisible();
});

test('Run it runs the query here, says it made the same table, and adds nothing to the workflow',async({page})=>{
  test.setTimeout(180_000);
  await configured(page);
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.length);
  await page.locator('[data-config-tab="sql"]').click();
  await page.locator('#sql-run').click();
  const said=page.locator('#sql-run-result');
  await expect(said).toContainText('The same table',{timeout:60_000});
  await expect(said).toContainText('188 rows and 15 columns');
  await expect(said).toContainText('sql.js');
  // AGREEING IS NOT BEING RIGHT, and the words say so rather than leaving a reader to assume it.
  await expect(said).toContainText('does not establish that either is right');
  await expect(said).toHaveClass(/is-same/);
  // NOTHING WAS ADDED. The whole reason this runs in the dialog rather than through a step of its own.
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.length)).toBe(before);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes
    .some(n=>n.type==='query_tables'))).toBe(false);
});

test('Show me how it works shows the same step as SQL, and marks the line doing each step',async({page})=>{
  test.setTimeout(180_000);
  await configured(page);
  await page.locator('#relate-show-me').click();
  const walk=page.locator('#table-walkthrough');
  await expect(walk).toBeVisible();
  await expect(walk.locator('.walk-sql figcaption')).toHaveText('The same step, as SQL');
  // A QUERY EXISTS ONLY WHERE A TABLE DOES. The made-up example has one district listed twice on purpose, so under
  // the dialog's own default -- stop, and say which key -- the step refuses and there is no query to show. The note
  // says that in the step's own words rather than leaving an empty box, which is itself the lesson.
  await expect(walk.locator('.walk-sql .muted')).toContainText('No query');
  // AND NO BOX AT ALL (2026-12-18). This asserted an EMPTY `<pre>`, which is the empty box the line above says the
  // note exists instead of: a black rectangle under the note, reading as a query that failed to load. Gemini's review
  // of 0.234 named it; the markup now draws the note and nothing else.
  await expect(walk.locator('.walk-sql pre')).toHaveCount(0);
  await walk.locator('[data-walk-close]').click();

  // CHOOSE TO KEEP ONE ROW PER MATCH AND THE STEP MAKES A TABLE, so the query appears -- rewritten from the settings,
  // not fetched. This is the thing the practitioner asked for: change a decision, watch the clause change.
  await page.locator('#relate-several').selectOption('each');
  await page.locator('#relate-show-me').click();
  const query=walk.locator('.walk-sql pre');
  // THE MADE-UP EXAMPLE'S OWN QUERY, not the person's data: the walkthrough's two tables, named.
  await expect(query).toContainText('Cases by district');
  await expect(query).toContainText('Water supply by district');
  await expect(query).not.toContainText('188 measles cases');
  // THE FIRST STEP SAYS HOW THE KEYS ARE COMPARED, and the line that folds them is the one marked.
  const now=walk.locator('.walk-sql-line.is-now');
  await expect(now.first()).toContainText('key_1');
  const first=(await now.allTextContents()).join('\n');
  // STEPPING MOVES THE MARK: a different clause lights as a different row is worked on.
  await walk.locator('[data-walk-step]').click();
  await expect.poll(async()=>(await walk.locator('.walk-sql-line.is-now').allTextContents()).join('\n')).not.toBe(first);
  // AND IT IS NOT TOLD BY COLOUR ALONE.
  await expect(walk.locator('.walk-sql-line.is-now').first()).toContainText('This step:');
  await walk.locator('[data-walk-close]').click();
});

/** TWO STEPS OF ONE NAME ARE NOT ONE TABLE (Gemini's review of PR #64, 2026-12-18). The self-join above is one step on
 *  both of Relate's ports, which IS one table. Two different steps that happen to carry the same label are two, and
 *  SQLite cannot be given two tables of one name -- so **Run it** is held back and the tab says which to rename,
 *  rather than offering a button that can only be refused. The dialog folded them together by label, ran the first
 *  table against itself for both sides, and reported that as agreeing with the step. */
test('two different steps carrying one label hold Run it back, and the tab says to rename one',async({page})=>{
  test.setTimeout(180_000);
  const half=n=>({...data,features:data.features.slice(0,n)});
  await seedWorkflow(page,{nodes:[
    // Both labelled the same, which nothing stops a practitioner from doing, and holding different rows.
    {id:'a',type:'point_input',x:20,y:20,params:{label:'Measles cases',data:half(60)}},
    {id:'b',type:'point_input',x:20,y:260,params:{label:'Measles cases',data:half(30)}},
    {id:'relate',type:'relate_table',x:380,y:140,params:{label:'Each case’s infector',on:'',bring:''}}],
    edges:[{id:'e1',from:'a',to:'relate',port:'records'},{id:'e2',from:'b',to:'relate',port:'related'}]});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).not.toContainText('Running',{timeout:60_000});
  await page.locator('.react-flow__node[data-id="relate"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#relate-on').selectOption('infector');
  await page.locator('#relate-right-on').selectOption('case_ID');
  await page.locator('#relate-bring').selectOption('date_of_prodrome');
  await page.locator('#relate-bring-as').fill('infector_prodrome');
  await page.locator('#relate-bring-as').press('Tab');
  await page.locator('[name="relate-decision"][value="keep"]').check();
  await page.locator('#relate-join-label').fill('no infector recorded');
  await page.locator('#relate-join-label').press('Tab');
  await page.locator('[data-config-tab="sql"]').click();
  // The query is still shown -- reading it is the point of the tab -- and it names both tables.
  await expect(page.locator('pre.sql-equivalent')).toBeVisible();
  await expect(page.locator('#sql-run')).toHaveCount(0);
  await expect(page.locator('[data-config-tab="sql"]').locator('xpath=ancestor::dialog'))
    .toContainText('Run it needs each table named once');
});
