import test from 'node:test';
import assert from 'node:assert/strict';
import {selectWalkthrough,groupWalkthrough,appendWalkthrough} from '../build/table-walkthroughs.js';

/** SELECT ROWS, TOTAL WITHIN GROUPS AND APPEND ROWS SHOW THE SAME STEP AS SQL (the practitioner, 2026-12-17, of
 *  Relate's: *"Let's follow the pattern"*; and of the point of it, *"when users see how a table is queried in SQL and
 *  how that query actually 'transforms' a table is enlightening"*).
 *
 *  `tests/the-walkthrough-shows-the-query.test.mjs` does this for Relate. What has to hold, and is what breaks first:
 *  every setting gives a query, every step marks at least one line that EXISTS, and the lines a step marks are the
 *  clause its sentence names. The lookups in `table-walkthroughs.ts` find lines by what they say, so a clause moving is
 *  caught here rather than silently marking the wrong line. */
const SELECT_MODES=['values','leave-out','range','first'];
const AGGREGATES=['sum','minimum','maximum','count','mean','median'];
const walks=[
  ...SELECT_MODES.map(mode=>({what:`Select rows, ${mode}`,walk:selectWalkthrough(mode)})),
  ...AGGREGATES.flatMap(aggregate=>[true,false].map(excludeMissing=>
    ({what:`Total within groups, ${aggregate}${excludeMissing?', empty cells out':''}`,
      walk:groupWalkthrough({aggregate,excludeMissing})}))),
  ...[true,false].map(nameSource=>({what:`Append rows${nameSource?', source named':''}`,
    walk:appendWalkthrough({nameSource,sourceColumn:'week',labels:['Week 1','Week 2']})})),
];

test('every setting of the three walkthroughs carries a query, and every step marks a line of it',()=>{
  assert.equal(walks.length,4+12+2);
  for(const {what,walk} of walks){
    assert.ok(walk.sql,`${what}: a query`);
    assert.ok(walk.sql.lines.length>2,`${what}: more than two lines`);
    assert.ok(walk.sql.note,`${what}: a note saying how the query differs from the walk`);
    for(const [at,step] of walk.steps.entries()){
      assert.ok(step.sqlLines?.length,`${what}: step ${at} marks a line`);
      for(const line of step.sqlLines)
        assert.ok(line>=0&&line<walk.sql.lines.length,`${what}: step ${at} marks line ${line}, of ${walk.sql.lines.length}`);
    }
  }
});

/** THE MARKED LINES ARE THE CLAUSES THE SENTENCES NAME. Asserted by what the line says, exactly as the walkthrough
 *  finds it, because a step marking a real line that is the wrong clause is the failure a line count would not catch. */
test('Select rows marks the condition while the rows are checked, and the result at the end',()=>{
  const walk=selectWalkthrough('values');
  const said=step=>step.sqlLines.map(at=>walk.sql.lines[at]).join('\n');
  // THE CONDITION, for the intro and every row: the step checks one row, the query states the condition once.
  for(const step of walk.steps.slice(0,6))assert.match(said(step),/WHERE "region" IN \('North', 'East'\)/);
  assert.match(walk.sql.note,/one condition that decides every row at once/);
  // THE ORDER THE VALUES WERE NAMED, which is a clause of its own.
  assert.match(said(walk.steps.at(-2)),/ORDER BY CASE "region"/);
  // THE RESULT: the columns taken and the table they come from.
  assert.match(said(walk.steps.at(-1)),/SELECT \*/);
  assert.match(said(walk.steps.at(-1)),/FROM "Cases by district"/);
  // THE FIRST n IS RANKED, and the ranking is what puts the kept rows largest first.
  const first=selectWalkthrough('first');
  const firstSaid=step=>step.sqlLines.map(at=>first.sql.lines[at]).join('\n');
  assert.match(firstSaid(first.steps[1]),/RANK\(\) OVER \(ORDER BY "cases" DESC\)/);
  assert.match(firstSaid(first.steps[1]),/WHERE "rank" <= 2/);
  assert.match(firstSaid(first.steps.at(-2)),/RANK\(\) OVER/);
});

test('Total within groups marks the grouping, then the aggregate written once for every group',()=>{
  for(const aggregate of AGGREGATES){
    const walk=groupWalkthrough({aggregate,excludeMissing:false});
    const said=step=>step.sqlLines.map(at=>walk.sql.lines[at]).join('\n');
    assert.match(said(walk.steps[0]),/GROUP BY "region"/,`${aggregate}: the grouping`);
    // ONE AGGREGATE FOR EVERY GROUP: each region's step marks the line that makes its row.
    const word={sum:'SUM',minimum:'MIN',maximum:'MAX',count:'COUNT',mean:'AVG',median:'MEDIAN'}[aggregate];
    for(const step of walk.steps.slice(1,-1))
      assert.match(said(step),new RegExp(`${word}\\(`),`${aggregate}: the aggregate`);
    assert.match(said(walk.steps.at(-1)),/SELECT "region"/,`${aggregate}: the result`);
  }
});

test('Append rows marks the UNION ALL, then each table’s own SELECT in turn',()=>{
  const walk=appendWalkthrough({nameSource:true,sourceColumn:'week',labels:['Week 1','Week 2']});
  const said=step=>step.sqlLines.map(at=>walk.sql.lines[at]).join('\n');
  assert.equal(said(walk.steps[0]).trim(),'UNION ALL');
  // EACH TABLE'S OWN SELECT, and only its own: week 1's step must not mark week 2's lines.
  assert.match(said(walk.steps[1]),/FROM "Cases, week 1"/);
  assert.doesNotMatch(said(walk.steps[1]),/FROM "Cases, week 2"/);
  assert.match(said(walk.steps[2]),/FROM "Cases, week 2"/);
  assert.doesNotMatch(said(walk.steps[2]),/FROM "Cases, week 1"/);
  // THE LABEL THE ROWS ARE GIVEN is in the SELECT of the table it labels.
  assert.match(said(walk.steps[1]),/'Week 1' AS "week"/);
  assert.match(said(walk.steps[2]),/'Week 2' AS "week"/);
  // THE RESULT: the stacked columns and the order the rows come back in.
  assert.match(said(walk.steps.at(-1)),/ORDER BY "part", "row_at", "col_at"/);
  // WITHOUT THE SOURCE NAMED there is no label column, and nothing else changes.
  const plain=appendWalkthrough({nameSource:false,sourceColumn:'',labels:[]});
  assert.doesNotMatch(plain.sql.lines.join('\n'),/AS "week"/);
  assert.match(plain.sql.lines.join('\n'),/UNION ALL/);
});
