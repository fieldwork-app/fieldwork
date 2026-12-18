// WHAT A READER ACTUALLY MEETS IN A PRODUCT'S METHODS SECTION, printed from the worked examples rather than read out
// of the source (the notes audience audit, docs/audits/notes-audience-2026-12-17.md, "Next pass" item 1; the
// practitioner, 2026-12-17: "So do we need an audit of the notes both machines and authored? Because I suspect that
// the notes are also unreadable by target audience").
//
// The first pass of that audit was a STATIC READ of `src/`: the path by which a step's receipt `method` becomes a
// Methods note (`src/core.ts:1996`), the 67 of 80 step types that can reach it, and every `method:` string literal.
// A string literal is not what a reader meets. The literals carry `${}` holes that the run fills with column names,
// counts, units and thresholds, and a sentence that reads as a fragment in the source can read as a sentence once
// filled -- or far worse, because what the hole admits was never written to be read in prose. This prints the
// filled strings.
//
// For each worked example, in each of its workflows: open it, press Run as a practitioner does (nothing runs on
// open, by the practitioner's decision of 2026-12-03), then read every note card the Notes view draws -- its part of
// the write-up, its kind, its `fn`, which step produced it, and its text. The Notes view is read rather than the
// publication because it names each note's kind and function, which is what the audit has to judge, and because an
// example with no publication laid out still has notes.
//
// NOTHING IS SCORED HERE AND NOTHING IS GATED. It prints, and writes its JSON where it is asked to. The judging is a
// human read of what it prints, per `agents-draft-notes-humans-review`, and the four questions the audit asks are in
// the audit, not in this file.
//
// A FAILURE IS A RESULT, KEPT AS ONE. An example that will not open, a workflow that will not run, a run that ends in
// a step's failure: each is recorded against that workflow and the probe moves to the next. A probe that stops on the
// first refusal reports nothing about the twenty examples after it.
//
//   node scripts/print-example-notes.mjs [--base http://127.0.0.1:4198] [--only mers-korea-2015,oswego-1940]
//        [--section Methods] [--out notes.json] [--all-workflows] [--timeout 180000]
//
//     --base            a server already serving this build. Start one with `node server.mjs 4198`.
//     --only            a comma-separated list of example slugs; every example by default.
//     --section         print only the notes in this part of the write-up; every part by default.
//     --all-workflows   run every workflow of each example, not only the one it opens on. Slow -- MERS alone is
//                       eight workflows -- and the only way to see every note an example's product would carry.
//     --out             write the whole record as JSON. Nothing else is written.
import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';

// THE SAME CONTEXT THE BROWSER TESTS GET, for the two reasons that cost this probe two runs before it read anything.
// The opening dialog is shown once per version and intercepts every click underneath it, so the Run button resolved,
// was visible and enabled, and could not be clicked -- Playwright reported "waiting for element to be visible, enabled
// and stable" for two minutes. `tests/fixtures.mjs` seeds the seen version for the same reason. And the gate's viewport
// is 1600 by 1100: at a default 1280 by 720 the panels a note is read from are laid out differently.
const APP_VERSION=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
const VIEWPORT={width:1600,height:1100};

const arg=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>0?process.argv[i+1]:fallback;};
const has=name=>process.argv.includes(`--${name}`);
const base=arg('base','http://127.0.0.1:4198');
const only=arg('only','')?.split(',').filter(Boolean);
const section=arg('section',null);
const out=arg('out',null);
const allWorkflows=has('all-workflows');
const TIMEOUT=Number(arg('timeout','180000'));

const examples=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
  .map(e=>({slug:e.id.slice(e.id.lastIndexOf(':')+1),title:e.title}))
  .filter(e=>!only?.length||only.includes(e.slug));
if(!examples.length){console.error(`No example matched --only ${arg('only','')}.`);process.exit(2);}

/** Every note card the Notes view draws, as a reader of that part meets it. Read from the DOM and not from the
 *  application's state: a note the view does not draw is not a note anybody reads. */
const readNotes=page=>page.evaluate(()=>[...document.querySelectorAll('#notes-view article.notes-note')].map(card=>{
  const pick=selector=>card.querySelector(selector)?.textContent?.trim()||null;
  // The labels row names the kind, the function and the step; the text is everything under it. Taking the card's
  // whole text would prepend "3. machined method Total within groups" to every sentence judged.
  const labels=card.querySelector('.notes-labels');
  // The card's own word and character count (`p.len`, notes-ui.ts:385) is the view's furniture, not the note. Left in,
  // it appended "37 words · 235 chars" to every sentence judged -- and would have been counted as part of the prose.
  const furniture=new Set([labels,...card.querySelectorAll(':scope > .len')]);
  const body=[...card.children].filter(child=>!furniture.has(child)).map(child=>child.textContent?.trim()||'').join('\n').trim();
  return {section:card.dataset.section??null,kind:pick('.notes-kind'),fn:pick('.notes-fn'),
    from:pick('.flowlink'),source:pick('.notes-source'),
    words:Number(pick('.len')?.match(/^(\d+) words/)?.[1]??0)||null,text:body};
}));

async function workflowKeys(page){
  return page.evaluate(()=>[...(document.querySelector('#workflow-select')?.options??[])]
    .map(o=>({value:o.value,label:o.textContent?.trim()||o.value})).filter(o=>o.value));
}

/** `html[data-ready]` IS NOT THE EXAMPLE BEING OPEN. Every example in widgets/examples.json is a repository example,
 *  fetched and checked against its pinned digests by `openCuratedExample`, which `?example=` starts with
 *  `setTimeout(…,0)` and nothing awaits (src/app.ts). So at `data-ready` the workspace bar still shows whatever was
 *  open before -- on a fresh profile the built-in Hagelloch project -- and `--all-workflows` read ITS five workflows
 *  and then timed out on each, because `selectOption` was given a key that had left the select by the time it ran:
 *  "2 · Hagelloch: who infected whom — not read: page.selectOption: Timeout 60000ms exceeded", four times, under
 *  MERS's heading, 2026-12-18.
 *
 *  The example is open when the workspace bar says so: `openCuratedExample` makes a project for it and selects it. So
 *  the condition is that a project is selected which was NOT in the list before the example opened -- the ids present
 *  at `data-ready` are the ones the application ships, and a fresh browser context has no others.
 *
 *  NOT BY THE TITLE, which was the first attempt and was wrong. A project is named by the example repository's own
 *  project document, not by the catalogue entry: `brazil-dengue-rj-2024` is titled "Dengue in Rio de Janeiro state,
 *  Brazil, 2024" in widgets/examples.json and opens a project called "Dengue in Rio de Janeiro state, 2024". Matching
 *  the text reported that example as "not opened" after a four-minute wait. Comparing the ids needs neither name. */
async function projectIds(page){
  return page.evaluate(()=>[...(document.querySelector('#project-select')?.options??[])].map(o=>o.value));
}
async function exampleIsOpen(page,shipped){
  await page.waitForFunction(before=>{
    const select=document.querySelector('#project-select');
    const id=select?.value;
    return !!id&&!before.includes(id);
  },shipped,{timeout:TIMEOUT});
}

/** Open the Notes view, run what has not run, and read. The run is pressed from the canvas, as the Run button is not
 *  in the Notes view; a workflow whose last run is already shown is not run again. */
async function runAndRead(page){
  const state=page.locator('#workflow-state');
  if(!/Run complete/.test(await state.textContent()??'')){
    // RUN IS ON THE WORKFLOW VIEW AND IS DISABLED WHILE THE EXAMPLE OPENS. The first attempt at this probe clicked it
    // as soon as the page was ready and timed out at three minutes on Oswego: an example of a few steps had not
    // finished opening, and a disabled button is never clickable. Waiting for it to be enabled is what the browser
    // tests do (`tests/hagelloch-cluster-example.browser.mjs`).
    await page.locator('[data-view="workflow"]').click({timeout:TIMEOUT}).catch(()=>{});
    await page.locator('#run-button').waitFor({state:'visible',timeout:TIMEOUT});
    await page.waitForFunction(()=>!document.querySelector('#run-button')?.disabled,null,{timeout:TIMEOUT});
    await page.locator('#run-button').click({timeout:TIMEOUT});
    await page.waitForFunction(()=>/Run complete|could not|failed|refused/i
      .test(document.querySelector('#workflow-state')?.textContent??''),null,{timeout:TIMEOUT});
  }
  const ended=(await state.textContent()??'').trim();
  await page.locator('[data-view="notes"]').click({timeout:TIMEOUT});
  await page.waitForSelector('#notes-view',{timeout:TIMEOUT});
  // A write-up assembled from several workflows offers to run the ones that have not; pressing it is what a
  // practitioner laying out a product does.
  const pending=page.locator('[data-run-pending]');
  if(await pending.count()){
    await pending.click();
    await page.waitForFunction(()=>/ran|could not|failed/i.test([...document.querySelectorAll('.toast')]
      .map(t=>t.textContent??'').join(' ')),null,{timeout:TIMEOUT}).catch(()=>{});
  }
  return {ended,notes:await readNotes(page)};
}

/** PRINTED AS EACH WORKFLOW FINISHES, not as each example does. The first long run printed nothing for fifteen
 *  minutes: with --all-workflows an example of eight workflows says nothing until all eight have run, so a probe that
 *  is working and a probe that is wedged look exactly alike. */
let said=null;
function say(row,w){
  if(said!==row.example){console.log(`\n=== ${row.example} — ${row.title}`);said=row.example;}
  const shown=w.notes.filter(n=>!section||n.section===section);
  console.log(`  — ${w.workflow} · ${w.ended} · ${w.notes.length} notes, ${shown.length} shown`);
  for(const n of shown)
    console.log(`    [${n.section}] ${n.kind}${n.fn?`/${n.fn}`:''}${n.from?` · ${n.from}`:''}\n      ${n.text.replace(/\n+/g,' ⏎ ')}`);
}

const record={base,readAt:new Date().toISOString(),allWorkflows,examples:[]};
const browser=await chromium.launch();
for(const example of examples){
  const context=await browser.newContext({viewport:VIEWPORT});
  await context.addInitScript(version=>{
    try{if(!localStorage.getItem('fieldwork-seen-version-v1'))localStorage.setItem('fieldwork-seen-version-v1',version);}
    catch{/* unavailable */}
  },APP_VERSION);
  const page=await context.newPage();
  const row={example:example.slug,title:example.title,workflows:[],outcome:'read'};
  try{
    await page.goto(new URL(`?example=${example.slug}`,base).href,{waitUntil:'commit',timeout:TIMEOUT});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout:TIMEOUT});
    await exampleIsOpen(page,await projectIds(page));
    // The example opens its own workflow; the select says what else it holds.
    const keys=allWorkflows?await workflowKeys(page):[null];
    for(const key of keys){
      let label=key?.label??'the workflow it opens on';
      try{
        if(key){
          await page.locator('[data-view="workflow"]').click({timeout:TIMEOUT}).catch(()=>{});
          // READ AGAIN RATHER THAN TRUSTED: a key read before the first run is a key the select
          // held then, and a run that imports or republishes can change the list under it. A key
          // that has gone is a result, not a two-minute wait for an option that will never appear.
          const present=(await workflowKeys(page)).some(o=>o.value===key.value);
          if(!present)throw new Error(`the workspace bar no longer lists ${key.value}`);
          await page.selectOption('#workflow-select',key.value,{timeout:TIMEOUT});
          await page.waitForTimeout(500);
        }
        const {ended,notes}=await runAndRead(page);
        row.workflows.push({workflow:label,ended,notes});
        say(row,{workflow:label,ended,notes});
      }catch(error){
        const failed={workflow:label,ended:`not read: ${String(error.message).split('\n')[0].slice(0,160)}`,notes:[]};
        row.workflows.push(failed);
        say(row,failed);
      }
    }
  }catch(error){
    row.outcome=`not opened: ${String(error.message).split('\n')[0].slice(0,160)}`;
  }
  record.examples.push(row);
  await context.close();
  if(row.outcome!=='read')console.log(`\n=== ${row.example} — ${row.title} — ${row.outcome}`);
}
await browser.close();

const all=record.examples.flatMap(e=>e.workflows.flatMap(w=>w.notes));
const counts={};
for(const n of all){const k=`${n.section}/${n.kind}${n.fn?`:${n.fn}`:''}`;counts[k]=(counts[k]??0)+1;}
console.log('\n=== What was read');
console.log(`${record.examples.length} examples, ${record.examples.reduce((n,e)=>n+e.workflows.length,0)} workflows, ${all.length} notes.`);
for(const [k,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1]))console.log(`  ${String(n).padStart(4)}  ${k}`);
const failed=record.examples.filter(e=>e.outcome!=='read'||e.workflows.some(w=>/^not read|could not|failed|refused/i.test(w.ended)));
if(failed.length){console.log('\n=== Not read, kept as results');
  for(const e of failed)console.log(`  ${e.example}: ${e.outcome==='read'?e.workflows.filter(w=>/^not read|could not|failed|refused/i.test(w.ended)).map(w=>`${w.workflow} — ${w.ended}`).join('; '):e.outcome}`);}
if(out){writeFileSync(out,JSON.stringify(record,null,1));console.log(`\nWritten to ${out}.`);}
