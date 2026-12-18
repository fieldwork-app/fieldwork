import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {seedWorkflow} from './seed-workflow.mjs';

/** THE SAME PATTERN AS RELATE'S, ON THE OTHER STEPS THAT SHOWED A QUERY (the practitioner, 2026-12-17, having seen
 *  Relate's: *"Let's follow the pattern"*).
 *
 *  Select rows by value, Total within groups and Append rows each printed their As SQL in the Inspector rail. Each now
 *  shows it in an As SQL tab of its own Configure dialog, built from the DRAFT -- so a clause changes as a setting is
 *  ticked, before anything is applied -- with a **Run it** that runs it here, on the step's own tables, and compares
 *  what comes back with the table the step itself made.
 *
 *  What each case asserts: the tab is there, the Inspector points at it and prints no query of its own, the query is
 *  this step's with these settings, and Run it reports the same table. `the-shown-query-runs-in-the-dialog.*` covers
 *  Relate and the comparison itself. */
test.use({serviceWorkers:'block'});

const rows=[
  {key:{id:'1',district:'Alpha',region:'North'},value:4},
  {key:{id:'2',district:'Beta',region:'South'},value:2},
  {key:{id:'3',district:'Gamma',region:'North'},value:1},
  {key:{id:'4',district:'Delta',region:'South'},value:5},
];
const data={kind:'data-table',keys:['id','district','region'],valueField:'cases',rows,rowCount:rows.length,missingValueCount:0};
const second={...data,rows:[{key:{id:'5',district:'Epsilon',region:'East'},value:7}],rowCount:1};
const workflow={schema:'fieldwork/workflow/1',name:'As SQL',exampleId:'blank',nodes:[
  {id:'t',type:'table_input',x:40,y:40,params:{label:'Visits in this workflow',keys:data.keys,valueField:'cases',data}},
  {id:'u',type:'table_input',x:40,y:260,params:{label:'Cases, week 2',keys:second.keys,valueField:'cases',data:second}},
  {id:'s',type:'select_rows',x:340,y:40,params:{label:'Keep the north',keyColumn:'',values:[]}},
  {id:'g',type:'group_table',x:340,y:160,params:{label:'Total by region',by:[]}},
  {id:'a',type:'append_rows',x:340,y:300,params:{label:'Both weeks'}}],
  edges:[{id:'e1',from:'t',to:'s',port:'records'},{id:'e2',from:'t',to:'g',port:'records'},
    {id:'e3',from:'t',to:'a',port:'records'},{id:'e4',from:'u',to:'a',port:'records_2'}]};

const open=async(page,id)=>{
  await seedWorkflow(page,workflow);
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  // THE INSPECTOR POINTS AT THE TAB AND PRINTS NO QUERY ITSELF: one home, or the two copies drift apart.
  const section=page.locator('[data-standard-section="as-sql"], .inspector').last();
  await expect(section).toContainText('As SQL');
  await expect(page.locator('.inspector pre.sql-equivalent')).toHaveCount(0);
  await page.locator('#configure-step').click();
};

const runIt=async(page,dialog)=>{
  await dialog.locator('[data-config-tab="sql"]').click();
  const query=dialog.locator('pre.sql-equivalent');
  await expect(query).toBeVisible();
  return query;
};

test('Select rows by value: the query is the draft’s, and Run it makes the same table',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  await open(page,'s');
  const dialog=page.locator('#select-config');
  // BEFORE A COLUMN IS CHOSEN there is a tab and no Run it: a query that selects nothing is not a query to run.
  await dialog.locator('[data-config-tab="sql"]').click();
  await expect(dialog.locator('#sql-run')).toHaveCount(0);
  await dialog.locator('[data-config-tab="settings"]').click();
  await dialog.locator('#select-key').selectOption('region');
  await dialog.locator('[data-select-value="North"]').check();
  const query=await runIt(page,dialog);
  await expect(query).toContainText('FROM "Visits in this workflow"');
  await expect(query).toContainText('"region" IN (\'North\')');
  // COLOURED BY WHAT EACH PIECE IS (the practitioner: "Can we colorize the SQL statement?").
  // SELECT OPENS A CLAUSE, and since 2026-12-17 those are their own kind, so this also holds that the two are told
  // apart: the first clause word is SELECT and the first of the quieter reserved words is not.
  await expect(query.locator('.sql-clause').first()).toHaveText('SELECT');
  await expect(query.locator('.sql-name').first()).toContainText('"');
  await expect(query.locator('.sql-string').first()).toHaveText("'North'");
  // AND THE TWO ARE DIFFERENT COLOURS ON SCREEN, not just different classes. The practitioner asked for this after
  // reading the first coloured query: "one color only for SQL key words. What if we colorize SELECT, FROM, WHERE,
  // GROUP BY, etc. differently?" -- so the check is the painted colour, which a stylesheet typo would fail.
  const inked=await query.evaluate(pre=>{
    const of=sel=>{const el=pre.querySelector(sel);return el?getComputedStyle(el).color:null;};
    const weight=sel=>{const el=pre.querySelector(sel);return el?getComputedStyle(el).fontWeight:null;};
    return {clause:of('.sql-clause'),keyword:of('.sql-keyword'),name:of('.sql-name'),
      clauseWeight:weight('.sql-clause'),keywordWeight:weight('.sql-keyword')};
  });
  expect(inked.clause).toBeTruthy();
  expect(inked.keyword).toBeTruthy();
  expect(inked.clause).not.toBe(inked.keyword);
  expect(inked.clause).not.toBe(inked.name);
  // Colour is never the only cue: a clause word is heavier than a word inside one.
  expect(Number(inked.clauseWeight)).toBeGreaterThan(Number(inked.keywordWeight));
  await dialog.locator('#sql-run').click();
  const said=dialog.locator('#sql-run-result');
  await expect(said).toContainText('The same table',{timeout:60_000});
  await expect(said).toContainText('2 rows');
  await expect(said).toHaveClass(/is-same/);
  // A QUERY SHOWN WITH A RUN IT DOES NOT CLAIM NOTHING RUNS IT. It said so while it lived in the Inspector, where
  // nothing did; under a button that runs it, the sentence was a contradiction.
  await expect(dialog.locator('[data-config-tab-panel="sql"], .config-tab-panel').last()).not.toContainText('Nothing runs it');
  // A TICK CHANGES THE CLAUSE, with nothing applied: the whole reason it is built from the draft.
  await dialog.locator('[data-config-tab="settings"]').click();
  await dialog.locator('#select-mode').selectOption('leave-out');
  await dialog.locator('[data-config-tab="sql"]').click();
  await expect(dialog.locator('pre.sql-equivalent')).toContainText('NOT IN');
  expect(errors).toEqual([]);
});

test('Total within groups: GROUP BY follows the columns ticked, and Run it makes the same table',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  await open(page,'g');
  const dialog=page.locator('#group-config');
  await dialog.locator('[data-group-by="region"]').check();
  const query=await runIt(page,dialog);
  await expect(query).toContainText('GROUP BY "region"');
  await expect(query).toContainText('SUM(');
  await dialog.locator('#sql-run').click();
  await expect(dialog.locator('#sql-run-result')).toContainText('The same table',{timeout:60_000});
  await expect(dialog.locator('#sql-run-result')).toContainText('2 rows');
  // THE AGGREGATE IS A CHOICE, and the query says which was made: one setting, one clause.
  await dialog.locator('[data-config-tab="settings"]').click();
  await dialog.locator('#group-aggregate').selectOption('count');
  await dialog.locator('[data-config-tab="sql"]').click();
  await expect(dialog.locator('pre.sql-equivalent')).toContainText('COUNT(');
  expect(errors).toEqual([]);
});

test('Append rows: the UNION ALL is shown whole, and Run it makes the same stacked table',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  await open(page,'a');
  const dialog=page.locator('#append-config');
  const query=await runIt(page,dialog);
  await expect(query).toContainText('UNION ALL');
  await expect(query).toContainText('FROM "Visits in this workflow"');
  await expect(query).toContainText('FROM "Cases, week 2"');
  await dialog.locator('#sql-run').click();
  const said=dialog.locator('#sql-run-result');
  await expect(said).toContainText('The same table',{timeout:60_000});
  await expect(said).toContainText('5 rows');
  // NAMING THE SOURCE OF EACH ROW ADDS A COLUMN TO EVERY SELECT, which is the clearest thing in this query to watch
  // change, so it is the one the test changes.
  await dialog.locator('[data-config-tab="settings"]').click();
  await dialog.locator('#append-name-source').check();
  await dialog.locator('[data-config-tab="sql"]').click();
  await expect(dialog.locator('pre.sql-equivalent')).toContainText('AS "source"');
  expect(errors).toEqual([]);
});

/** SHOW ME HOW IT WORKS CARRIES THE SAME QUERY, with the clause doing each step marked (experiment 223's player, and
 *  the practitioner's *"how that query actually 'transforms' a table is enlightening"*). On the made-up example, never
 *  the person's data -- which is asserted, since a walkthrough naming their table would be the serious failure. */
test('each walkthrough shows the same step as SQL, and marks the clause doing it',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  for(const [id,dialog,button,clause] of [
    ['s','#select-config','#select-show-me','WHERE'],
    ['g','#group-config','#group-show-me','GROUP BY'],
    ['a','#append-config','#append-show-me','UNION ALL']]){
    await open(page,id);
    if(id==='s'){await page.locator('#select-key').selectOption('region');await page.locator('[data-select-value="North"]').check();}
    if(id==='g')await page.locator(dialog).locator('[data-group-by="region"]').check();
    await page.locator(dialog).locator(button).click();
    const walk=page.locator('#table-walkthrough');
    await expect(walk).toBeVisible();
    await expect(walk.locator('.walk-sql figcaption')).toHaveText('The same step, as SQL');
    const query=walk.locator('.walk-sql pre');
    await expect(query).toContainText(clause);
    // THE MADE-UP EXAMPLE'S OWN TABLES, not the ones wired to this step.
    // (The made-up example's own first table is called "Cases by district", which is why the step here is not.)
    await expect(query).not.toContainText('Visits in this workflow');
    // THE CLAUSE IS MARKED BY A BAR AND A WORD, not by colour alone.
    await expect(walk.locator('.walk-sql-line.is-now').first()).toContainText('This step:');
    // AND THE NOTE SAYS HOW THE QUERY DIFFERS FROM THE WALK: one statement, not a row at a time.
    await expect(walk.locator('.walk-sql .muted')).toContainText('query');
    await walk.locator('[data-walk-close]').click();
  }
  expect(errors).toEqual([]);
});
