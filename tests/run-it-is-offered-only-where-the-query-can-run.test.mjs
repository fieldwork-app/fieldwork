import test from 'node:test';
import assert from 'node:assert/strict';
import {sqlConfigTab} from '../build/sql-run-tab.js';
import {sameNames} from '../build/query-tables.js';

/** RUN IT MUST NOT BE OFFERED WHERE THE QUERY WOULD BE REFUSED (Gemini's review of PR #64, 2026-12-18).
 *
 *  `sqlConfigTab` holds the button back when two of the steps feeding one step carry the same name, because SQLite
 *  would then be given two tables of one name. It compared the names as written; `queryTables` compares them
 *  lowercased. "Cases" and "cases" therefore passed this guard and were refused by the query -- a button offered that
 *  could only fail, which is worse on this tab than no button at all, since the tab is where a practitioner is sent to
 *  learn what the step does.
 *
 *  These are the two sides of that: the guard agrees with `sameNames`, and a genuine self-join -- one table under one
 *  name, on both sides of the join -- still runs. */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const table=rows=>({kind:'data-table',keys:['who'],valueField:'n',
  rows:rows.map(([k,v])=>({key:{who:k},value:v})),rowCount:rows.length,missingValueCount:0});
const left=table([['a',1],['b',2]]),right=table([['a',3]]);
const tab=tables=>sqlConfigTab(esc,{ready:true,made:left,inputs:'the inputs',
  make:()=>({sql:'SELECT 1'}),tables});

test('two feeding steps whose names differ only in case hold Run it back, in the words of the guard',()=>{
  const {tab:shown,run}=tab([{name:'Cases',table:left},{name:'cases',table:right}]);
  // The query itself refuses them, so this is the state the button would have led into.
  assert.ok(sameNames(['Cases','cases']),'the query reads the two names as one table');
  assert.equal(run,undefined,'no Run it is wired');
  assert.match(shown.body,/needs each table named once/,'and the tab says why rather than the button vanishing');
});

test('one table under one name on both sides of a join still runs: that is what a self-join is',()=>{
  const {tab:shown,run}=tab([{name:'Cases',table:left}]);
  assert.ok(run,'Run it is wired');
  assert.doesNotMatch(shown.body,/named once/,'and nothing is said about a clash there is not');
});

test('two feeding steps of plainly different names run, as they always have',()=>{
  assert.ok(tab([{name:'Cases',table:left},{name:'Zones',table:right}]).run);
});
