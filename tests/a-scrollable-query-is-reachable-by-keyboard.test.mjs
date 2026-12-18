import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sqlSectionBody} from '../build/sql-equivalent.js';

/** A QUERY THAT SCROLLS MUST BE SCROLLABLE WITHOUT A MOUSE. `pre.sql-equivalent` is `overflow-x:auto`, because a query
 *  with quoted column names is wider than any panel; a region that scrolls and cannot be focused is unreachable by
 *  keyboard, which axe reports as `scrollable-region-focusable`, serious.
 *
 *  FOUND BY THE GATE ON 2026-12-17, on Query tables' own Inspector in the sea-level example -- not by this test, which
 *  was written afterwards to fail in its place: the same scan failed once on 2026-12-12 and passed on re-run, so it
 *  was taken for a flake. It is not a flake. It appears when the query is wide enough to scroll, which depends on the
 *  rail's width when the scan runs, and the house pattern for such a region was already in `app.ts`
 *  (`pre.record-json`, `tabindex="0" role="region"`).
 *
 *  The label is what a screen reader announces on reaching it, so each of the three says which query it holds. */
const shown={sql:'SELECT "a" FROM "t"',contractSql:'SELECT 1'};

test('every query a panel or a dialog prints can be reached and scrolled by keyboard',()=>{
  const body=sqlSectionBody(true,()=>shown,s=>s,'the input',false);
  const pres=[...body.matchAll(/<pre class="sql-equivalent"([^>]*)>/g)].map(m=>m[1]);
  assert.equal(pres.length,2,'the query and the contract checks');
  for(const attrs of pres){
    assert.match(attrs,/tabindex="0"/,`a scrollable query must be focusable: ${attrs}`);
    assert.match(attrs,/role="region"/,`and announced as a region: ${attrs}`);
    assert.match(attrs,/aria-label="[^"]+"/,`and say which query it is: ${attrs}`);
  }
});

/** The Inspector of Query tables prints the person's OWN query, which is the one the gate caught. It is built through
 *  the step's kit rather than a pure function, so this reads the source: the attributes are on one line beside the
 *  class, and a future edit that drops them fails here rather than in a browser scan that only fails when the query is
 *  wide enough to scroll. */
test('the query in Query tables’ own panel carries the same attributes',()=>{
  const src=readFileSync(new URL('../src/query-tables-ui.ts',import.meta.url),'utf8');
  const line=src.split('\n').find(l=>l.includes('class="sql-equivalent"'));
  assert.ok(line,'the panel still prints the query');
  assert.match(line,/tabindex="0"/);
  assert.match(line,/role="region"/);
  assert.match(line,/aria-label="[^"]+"/);
});

/** AND THE WALKTHROUGH'S QUERY IS THE THIRD PLACE ONE SCROLLS (found 2026-12-18, in Gemini's review of this batch).
 *
 *  `.walk-sql pre` is `overflow-x:auto; white-space:pre` (styles.css:331), exactly like `pre.sql-equivalent`, and the
 *  pass that fixed the other two did not reach it: "Show me how it works" shows the same query, line by line, and a
 *  wide one could not be scrolled without a mouse. The gate's own scan did not catch this one either, because it
 *  reports a scrollable region only when the query is wide enough to scroll when the scan runs.
 *
 *  The second test here is a different defect in the same markup. A walkthrough whose step REFUSES to make a query --
 *  `relateWalkthrough` returns `lines: []` with a note saying why -- still drew the box, so the note was followed by an
 *  empty black rectangle that looks like a query that failed to load. */
import {walkthroughMarkup} from '../build/table-walkthrough.js';

const walk=(sql)=>({title:'A walk',tables:[],resultColumns:[],
  steps:[{text:'The first step.',sqlLines:[0]}],...(sql?{sql}:{})});

test('the query a walkthrough shows can be scrolled by keyboard too',()=>{
  const html=walkthroughMarkup(walk({lines:['SELECT "a"','FROM "t"']}),0,s=>s);
  const pre=html.match(/<pre([^>]*)>/);
  assert.ok(pre,'the walkthrough still shows its query');
  assert.match(pre[1],/tabindex="0"/,'a scrollable query must be focusable');
  assert.match(pre[1],/role="region"/,'and announced as a region');
  assert.match(pre[1],/aria-label="[^"]+"/,'and say which query it is');
});

test('a walkthrough that makes no query draws no empty box',()=>{
  const html=walkthroughMarkup(walk({lines:[],note:'No query: with these choices the step stops and makes no table.'}),0,s=>s);
  assert.match(html,/No query: with these choices/,'the note saying why is still shown');
  assert.doesNotMatch(html,/<pre/,'and no empty query box under it');
});
