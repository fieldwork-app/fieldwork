import test from 'node:test';
import assert from 'node:assert/strict';
import {relateWalkthrough} from '../build/relate-walkthrough.js';

/** THE WALKTHROUGH SHOWS THE SAME STEP AS SQL, AND MARKS THE LINE DOING THE WORK.
 *
 *  The practitioner, 2026-12-17: *"when users see how a table is queried in SQL and how that query actually
 *  'transforms' a table is enlightening"*, and *"maximize its value for learning"*.
 *
 *  The lines are found by what they say, not by counting, so this file's job is to fail when a lookup finds nothing.
 *  Every combination of the four settings is walked: a clause that moves in `sql-equivalent.ts` and takes its lookup
 *  with it shows up here as a step with no line marked, rather than as a silently blank bar in the dialog. */
const SETTINGS=[];
for(const normalisation of ['exact','fuzzy'])
  for(const spelling of [false,true])
    for(const several of [false,true])
      for(const decision of ['','drop','keep','empty'])
        SETTINGS.push({normalisation,spelling,several,decision,label:'Not known'});

const name=s=>`${s.normalisation}${s.spelling?' · spelling':''}${s.several?' · each':''} · ${s.decision||'undecided'}`;

test('every combination of the settings gives a walkthrough, and a query wherever a table is made',()=>{
  for(const settings of SETTINGS){
    const walk=relateWalkthrough(settings);
    assert.ok(walk.steps.length>1,name(settings));
    assert.ok(walk.sql,`${name(settings)} has a sql pane`);
    const stops=walk.steps.some(s=>s.stopped);
    if(stops){
      // A QUERY EXISTS ONLY WHERE A TABLE DOES. Where the step refuses there is no query, and the note says so
      // rather than leaving an empty box.
      assert.equal(walk.sql.lines.length,0,`${name(settings)} stops, so shows no query`);
      assert.match(walk.sql.note,/No query|not shown/i,name(settings));
    }else{
      assert.ok(walk.sql.lines.length>5,`${name(settings)} shows a query`);
      assert.equal(walk.sql.note,undefined,`${name(settings)} needs no note`);
    }
  }
});

test('wherever there is a query, every step that does work marks a line of it',()=>{
  for(const settings of SETTINGS){
    const walk=relateWalkthrough(settings);
    if(!walk.sql?.lines.length)continue;
    const last=walk.steps.length-1;
    for(const [at,step] of walk.steps.entries()){
      // The right-only step and the final step both point at lines; only a step with nothing to point at may be bare.
      assert.ok(step.sqlLines?.length,`${name(settings)}: step ${at+1} of ${last+1} marks no line — "${step.text.slice(0,60)}"`);
      for(const line of step.sqlLines)
        assert.ok(line>=0&&line<walk.sql.lines.length,`${name(settings)}: step ${at+1} points past the query`);
    }
  }
});

test('the marked lines are the clauses the sentences name',()=>{
  const walk=relateWalkthrough({normalisation:'fuzzy',spelling:false,several:true,decision:'keep',label:'Not known'});
  const at=step=>step.sqlLines.map(i=>walk.sql.lines[i]).join('\n');
  // The first step says how the keys are compared; the query folds them.
  assert.match(at(walk.steps[0]),/AS "key_1"/);
  // Keeping the unmatched rows is a CASE on whether the row matched, and an outer join; both are marked on that step.
  // It was a COALESCE until 0.234, which could not tell a row that found nothing from a matched row whose brought
  // number was empty (Gemini's review of PR #64).
  const kept=walk.steps.find(s=>s.text.includes('keep unmatched rows under a name'));
  assert.match(at(kept),/CASE WHEN .* IS NULL THEN /);
  assert.match(at(kept),/LEFT JOIN/);
  // The last step is the table itself: the projection and the order it comes out in.
  assert.match(at(walk.steps.at(-1)),/SELECT first\./);
  assert.match(at(walk.steps.at(-1)),/ORDER BY/);
});

test('dropping the unmatched rows marks an inner join, and nothing about keeping them',()=>{
  const walk=relateWalkthrough({normalisation:'fuzzy',spelling:false,several:true,decision:'drop',label:''});
  const dropped=walk.steps.find(s=>s.text.includes('drop unmatched rows'));
  const text=dropped.sqlLines.map(i=>walk.sql.lines[i]).join('\n');
  assert.match(text,/JOIN/);
  assert.doesNotMatch(text,/LEFT JOIN/);
  assert.ok(!walk.sql.lines.some(l=>l.includes(' IS NULL THEN ')),'nothing is kept, so no row is asked whether it matched');
});
