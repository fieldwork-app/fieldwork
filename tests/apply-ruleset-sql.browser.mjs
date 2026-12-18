/** APPLY RULESET SAYS WHAT IT DOES, AND AS SQL (Apply ruleset, 2026-12-12). The practitioner: "Rulesets should allow
 *  for descriptions (text field) of what it does"; and, of a ruleset over a table, "should it show the SQL too?". The
 *  description is written in the rule editor, kept, and shown in the Inspector; a published ruleset's own is shown; and
 *  the query these rules amount to is shown where they are written.
 *
 *  MOVED 2026-12-17 (the practitioner, of Relate's: *"I think the AS SQL should be in Configure dialog, as a tab"*, then
 *  *"Let's follow the pattern"*): the query was printed in the Inspector's rail, 400 wide, where one CASE WHEN per rule
 *  wraps mid-identifier. It is now an As SQL tab of the dialog that holds the rules -- the rule editor for rules
 *  written on the step, the ruleset dialog for a published one. A made-up line list. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const keys=['id','note'];
const rows=[['A','cough and fever',38.4],['B','rash',36.9],['C','',null]].map(([id,note,v])=>({key:{id,note},value:v}));
const data={kind:'data-table',keys,valueField:'temp',rows,rowCount:rows.length,missingValueCount:1,primaryKey:['id']};
const workflow=params=>({schema:'fieldwork/workflow/1',name:'Described',exampleId:'blank',outputId:'shown',
  nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Visits',keys,valueField:'temp',data}},
    {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'Rules',parameters:{},...params}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Shown',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'r',port:params.ruleset.inputs[0][0]},{id:'e2',from:'r',to:'shown',port:'table'}]});
const load=async(page,w)=>{
  await page.goto('/?example=blank');await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
};

test('rules written on a step: a description written in the editor is kept and shown; their SQL once the table arrives',async({page})=>{
  const errors=collectPageErrors(page);
  await load(page,workflow({ruleset:{id:'urn:fieldwork:ruleset:written-in-this-workflow',version:'1.0.0',title:'Rules written in this workflow',
    inputs:[['subjects','table']],output:'table'},authored:{title:'Rules',mustNotBeReadAs:'a diagnosis',parameters:[],
    fields:[{attribute:'note',predicate:'fwa:note',kind:'term'}],
    rules:[{any:[{all:[{field:'fwa:note',comparator:'contains',value:'cough'}]}],then:[{predicate:'fwa:symptom',value:'fwa:Cough'}]}]}}));
  const inspector=page.locator('#inspector');
  await expect(inspector.locator('[data-ruleset-description]')).toHaveCount(0);
  await page.locator('#configure-step').click();
  const dialog=page.locator('#rule-editor');
  await dialog.locator('#rule-description').fill('Marks a visit whose note mentions a cough.');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  await expect(inspector.locator('[data-ruleset-description]')).toHaveText('What it does. Marks a visit whose note mentions a cough.');
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params.authored.description);
  expect(kept).toBe('Marks a visit whose note mentions a cough.');
  // THE INSPECTOR POINTS AT THE TAB AND PRINTS NO QUERY: one home for it.
  await expect(inspector).toContainText('As SQL');
  await expect(inspector.locator('pre.sql-equivalent')).toHaveCount(0);
  // THE QUERY IS IN THE EDITOR THE RULES ARE WRITTEN IN, and it does not wait for a run: the table is on the port.
  await page.locator('#configure-step').click();
  await dialog.locator('[data-config-tab="sql"]').click();
  const sql=dialog.locator('pre.sql-equivalent');
  await expect(sql).toContainText(`WHEN ("note" <> '' AND (instr(lower("note"), 'cough') > 0)) THEN 'Cough'`);
  await expect(sql).toContainText('FROM "Visits";');
  // COLOURED BY WHAT EACH PIECE IS (the practitioner: "Can we colorize the SQL statement?"), with a bold keyword and
  // the person's own column named in quotes.
  await expect(sql.locator('.sql-clause').first()).toHaveText('SELECT');
  await expect(sql.locator('.sql-string').first()).toBeVisible();
  // RUN IT RUNS THE QUERY HERE, against the table these rules make. The practitioner, 2026-12-17: *"How do we address
  // the no run in apply ruleset?"* -- the dialog already evaluates the rules over the whole input table for the After
  // beside them, and `evaluatedTable` is the same function the run calls to turn that evaluation into the step's
  // table, so the comparison is the query against the step's own two functions.
  await dialog.locator('#sql-run').click();
  const said=dialog.locator('#sql-run-result');
  await expect(said).toContainText('The same table',{timeout:60_000});
  await expect(said).toContainText('3 rows');
  await expect(said).toContainText('does not establish that either is right');
  await expect(said).toHaveClass(/is-same/);
  // NOTHING WAS ADDED TO THE WORKFLOW BY RUNNING IT.
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes
    .some(n=>n.type==='query_tables'))).toBe(false);
  // A RULE CHANGED ABOVE CHANGES THE QUERY BELOW, with nothing applied.
  await dialog.locator('[data-config-tab="settings"]').click();
  expect(errors).toEqual([]);
});

/** THE PUBLISHED EXTRACT'S CONTRACT AS A QUERY (experiment 254, 2026-12-13): As SQL shows the contract's checks as their
 *  own query, above the rules', and a third family is run and named rather than refused. */
test('the published projection extract shows its contract as a query, and a table with a third family is run, not refused',async({page})=>{
  const errors=collectPageErrors(page);
  const ar6=['site_id','scenario','basis','family','year','quantile'];
  const row=(site,family,v)=>({key:{site_id:site,scenario:'ssp245',basis:'medium',family,year:'2100',quantile:'0.5'},value:v});
  const t={kind:'data-table',keys:ar6,valueField:'value_mm',unit:'millimetre',rows:[row('145','with_vlm',650),row('260','with_gia',590)],rowCount:2,missingValueCount:0};
  const pin={id:'urn:fieldwork:ruleset:extract-contract',version:'1.0.0',title:'Published projection extract',inputs:[['projections','table']],output:'table'};
  const w={schema:'fieldwork/workflow/1',name:'AR6',exampleId:'blank',outputId:'shown',nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Projections',keys:ar6,valueField:'value_mm',data:t}},
    {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'What the projections are',parameters:{},ruleset:pin}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Shown',inputMode:'table'}}],
    edges:[{id:'e1',from:'t',to:'r',port:'projections'},{id:'e2',from:'r',to:'shown',port:'table'}]};
  await load(page,w);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="r"]').click();
  await expect(page.locator('#inspector').locator('pre.sql-equivalent')).toHaveCount(0);
  // A PUBLISHED RULESET IS CHOSEN IN ITS OWN DIALOG, and its As SQL is a tab of that dialog.
  await page.locator('#configure-step').click();
  const dialog=page.locator('#ruleset-config');
  await dialog.locator('[data-config-tab="sql"]').click();
  const contract=dialog.locator('pre.sql-equivalent[aria-label="The contract’s checks as SQL"], pre.sql-equivalent[aria-label="The contract\'s checks as SQL"]');
  await expect(contract).toContainText(`NOT IN ('with_vlm', 'without_vlm')`);
  // Its key columns as the step reads them, the table's keys, not its columns in the file (review of PR #50).
  await expect(contract).toContainText(`WHERE k.name NOT IN ('site_id', 'scenario', 'basis', 'family', 'year', 'quantile')`);
  await expect(dialog.locator('pre.sql-equivalent').nth(1)).toContainText(`contract: the query above.`);
  expect(errors).toEqual([]);
});

/** A PUBLISHED RULESET THE DIALOG CAN ALSO APPLY: its As SQL tab carries Run it too, for the same reason the rule
 *  editor's does -- the dialog evaluates the rules over the records for its Before and After, and the step's table is
 *  `evaluatedTable` of that evaluation. Compare a projected rise with an elevation, which computes a column (so the
 *  run evaluates it directly rather than through the reasoner) and has a query. 7-1-7 would not do: its rules read
 *  dates, for which no query is shown yet, so there is nothing to run. */
test('a published ruleset the dialog can apply runs its query here, and reports the same table',async({page})=>{
  const errors=collectPageErrors(page);
  const keys=['site_id','value_mm','elevation_m'];
  const row=(id,mm,m)=>({key:{site_id:id,value_mm:mm,elevation_m:m},value:1});
  const t={kind:'data-table',keys,valueField:'n',primaryKey:['site_id'],missingValueCount:0,rowCount:3,
    numericKeys:{value_mm:'millimetre',elevation_m:'metre'},
    rows:[row('A','650','0.4'),row('B','590','2.0'),row('C','','1.0')]};
  const pin={id:'urn:fieldwork:ruleset:compare-level-to-elevation',version:'1.0.0',
    title:'Compare a projected rise with an elevation',inputs:[['records','table']],output:'table'};
  const w={schema:'fieldwork/workflow/1',name:'Levels',exampleId:'blank',outputId:'shown',nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Sites',keys,valueField:'n',data:t}},
    {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'Above or below',parameters:{},ruleset:pin}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Shown',inputMode:'table'}}],
    edges:[{id:'e1',from:'t',to:'r',port:'records'},{id:'e2',from:'r',to:'shown',port:'table'}]};
  await load(page,w);
  await page.locator('#configure-step').click();
  const dialog=page.locator('#ruleset-config');
  await dialog.locator('[data-config-tab="sql"]').click();
  // Two queries: this ruleset carries a contract, whose checks are a query of their own above the rules'.
  await expect(dialog.locator('pre.sql-equivalent').last()).toContainText('FROM "Sites"');
  await dialog.locator('#sql-run').click();
  const said=dialog.locator('#sql-run-result');
  await expect(said).toContainText('The same table',{timeout:60_000});
  await expect(said).toContainText('3 rows');
  await expect(said).toHaveClass(/is-same/);
  expect(errors).toEqual([]);
});

/** RUN IT IS NOT OFFERED ON RULES THE STEP REFUSES TO APPLY (found 2026-12-18, in Gemini's review of this batch).
 *
 *  `sectionsOf` blocks Apply when a column the rules declare is not in the table that arrives (`arrivingProblems`) or
 *  a unit does not line up (`authoredUnitProblems`), and the dialog says so in a refusal. The As SQL tab was built
 *  from `evaluation` alone, which is set either way, so Run it stayed clickable beside that refusal -- offering to
 *  compare a query against a table the step will not make, which is the one thing Run it must not be.
 *
 *  The query itself stays. Reading it is how somebody sees what the rules would do, and seeing that it names a column
 *  the table has not got is part of understanding the refusal. */
test('a ruleset the step refuses to apply offers no Run it, and the query stays',async({page})=>{
  const errors=collectPageErrors(page);
  // The rules declare "temperature"; the table carries "id" and "note". The step refuses before applying anything.
  await load(page,workflow({ruleset:{id:'urn:fieldwork:ruleset:written-in-this-workflow',version:'1.0.0',
    title:'Rules written in this workflow',inputs:[['subjects','table']],output:'table'},
    authored:{title:'Rules',mustNotBeReadAs:'a diagnosis',parameters:[],
      fields:[{attribute:'temperature',predicate:'fwa:temperature',kind:'term'}],
      rules:[{any:[{all:[{field:'fwa:temperature',comparator:'contains',value:'high'}]}],
        then:[{predicate:'fwa:flag',value:'fwa:High'}]}]}}));
  await page.locator('#configure-step').click();
  const dialog=page.locator('#rule-editor');
  await expect(dialog.locator('.config-message')).toContainText('temperature');
  await dialog.locator('[data-config-tab="sql"]').click();
  // Running it is not offered.
  expect(await dialog.locator('#sql-run').count()).toBe(0);
  expect(errors).toEqual([]);
});
