import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {queryTables} from '../build/query-tables.js';
import {sqlRowsOf} from '../build/sql-equivalent.js';

/** A KEY COLUMN DECLARED TO HOLD NUMBERS IS A NUMBER IN THE QUERY (`sql-1`, PR #63's SQL audit, validated 2026-12-17).
 *
 *  `numericKeys` is where a person said a key column holds numbers, with its unit (experiment 181). `sqlRowsOf` never
 *  read it: `keysOf` put every key through `String(...)` and `numbers` held the value column alone. So a declared
 *  numeric key arrived as TEXT.
 *
 *  THIS IS NOT A PANEL PROBLEM. `queryTables` loads every input through the same function and types each column from
 *  `file.numbers` (`src/query-tables.ts:88`), so the column was CREATE'd as TEXT and the values inserted as strings.
 *  In SQLite a TEXT column compares lexicographically -- '1000' < '9' -- and an empty cell arrives as '' rather than
 *  NULL, so it counts in AVG as zero-ish text instead of being skipped. A practitioner gets a wrong number out of a
 *  run, not a wrong sentence in an Inspector.
 *
 *  MEASURED FIRST, 2026-12-17: no worked example reaches this. `sea-level-rise-philippines` is the only example that
 *  uses `query_tables`, with 16 occurrences and zero `numericKeys` in its bundle. So these shapes come from the
 *  audit's validation rather than from an example, which is what TODO 0.234 item 1 said to do in that case. */

const SQL=await createRequire(import.meta.url)('sql.js')();
/** A table whose KEY column `pop` is declared numeric, as a person declares it in Tabular data. */
const people={kind:'data-table',keys:['district','pop'],valueField:'cases',
  numericKeys:{pop:'people'},
  rows:[{key:{district:'A',pop:'1000'},value:4},{key:{district:'B',pop:'9'},value:7},
    {key:{district:'C',pop:''},value:2}],
  rowCount:3,missingValueCount:0};

test('a declared numeric key is carried as a number, and an empty one as NULL',()=>{
  const file=sqlRowsOf(people);
  assert.ok(file.numbers.includes('pop'),'pop is declared numeric, so it belongs in numbers');
  assert.equal(file.rows[0].pop,1000);
  assert.equal(file.rows[1].pop,9);
  // AN ABSENT NUMBER IS NULL, NOT "". Empty is not zero, and it is not the empty string either.
  assert.equal(file.rows[2].pop,null);
  // The value column keeps the behaviour it already had.
  assert.ok(file.numbers.includes('cases'));
});

test('a run orders a numeric key by size, not by its spelling',()=>{
  const out=queryTables(SQL,[{table:people,name:'people'}],
    {label:'Q',query:'SELECT "district", "pop" FROM "people" WHERE "pop" IS NOT NULL ORDER BY "pop" DESC'});
  const order=out.table.rows.map(r=>r.key.district);
  // Lexicographically '9' sorts above '1000'; as numbers 1000 is the larger.
  assert.deepEqual(order,['A','B']);
});

test('a run averages a numeric key over the rows that have one',()=>{
  const out=queryTables(SQL,[{table:people,name:'people'}],
    {label:'Q',query:'SELECT AVG("pop") AS "mean" FROM "people"'});
  // 1000 and 9 have a number; C has none, and AVG skips a NULL rather than counting it.
  assert.equal(Number(out.table.rows[0].value),504.5);
});

test("a key column nobody declared numeric stays text",()=>{
  const plain={kind:'data-table',keys:['district','code'],valueField:'cases',
    rows:[{key:{district:'A',code:'007'},value:1}],rowCount:1,missingValueCount:0};
  const file=sqlRowsOf(plain);
  // A KEY COLUMN IS TEXT UNLESS SOMEBODY SAID OTHERWISE (experiment 181). '007' must not become 7.
  assert.ok(!file.numbers.includes('code'));
  assert.equal(file.rows[0].code,'007');
});
