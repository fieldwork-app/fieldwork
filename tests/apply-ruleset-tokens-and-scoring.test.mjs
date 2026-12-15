/** Apply ruleset: whole-token matching (`containsToken`, `notContainsToken`), distinct token counting (`countTokens`),
 *  and additive scoring (`addPoints`), tested through JSON validation, readable prose, direct evaluation, and SQLite As SQL. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {checkRulesetJson} from '../build/ruleset-json.js';
import {rulesList} from '../build/ruleset-ui.js';
import {authoredSubjects} from '../build/authored-application.js';
import {evaluateAuthored} from '../build/rule-evaluation.js';
import {applyRulesetSql, sqlRowsOf} from '../build/sql-equivalent.js';

const require = createRequire(import.meta.url);
const SQL = await require('sql.js')();

function runSqlite(table, name, sql) {
  const file = sqlRowsOf(table);
  const db = new SQL.Database();
  const cols = file.columns.map(c => `"${c.replace(/"/g, '""')}" ${file.numbers.includes(c) ? 'REAL' : 'TEXT'}`).join(', ');
  db.run(`CREATE TABLE "${name}" (${cols});`);
  const stmt = db.prepare(`INSERT INTO "${name}" VALUES (${file.columns.map(() => '?').join(', ')})`);
  for (const row of file.rows) stmt.run(file.columns.map(c => row[c] ?? ''));
  stmt.free();
  const res = db.exec(sql);
  db.close();
  assert.equal(res.length, 1);
  return res[0].values.map(v => Object.fromEntries(res[0].columns.map((c, i) => [c, v[i]])));
}

test('checkRulesetJson accepts containsToken, countTokens, and addPoints, and refuses malformed forms', () => {
  const valid = JSON.stringify({
    title: 'qSOFA & resistance test',
    mustNotBeReadAs: 'Not a clinical diagnosis.',
    fields: [{attribute: 'codes', predicate: 'fwa:codes', kind: 'term'}],
    rules: [
      {any: [{all: [{field: 'fwa:codes', comparator: 'containsToken', value: 'M41L, K103N'}]}],
        then: [{predicate: 'fwa:score', addPoints: 60}]},
      {any: [{all: []}],
        then: [{predicate: 'fwa:hits', countTokens: {field: 'fwa:codes', tokens: 'M41L, K103N'}}]},
    ],
  });
  const ok = checkRulesetJson(valid);
  assert.deepEqual(ok.problems, []);

  const badPts = JSON.stringify({
    title: 'Bad points',
    mustNotBeReadAs: 'Test.',
    fields: [{attribute: 'codes', predicate: 'fwa:codes', kind: 'term'}],
    rules: [{any: [{all: []}], then: [{predicate: 'fwa:score', addPoints: 'high'}]}],
  });
  assert.ok(checkRulesetJson(badPts).problems.some(p => p.path.endsWith('addPoints')));

  const badCt = JSON.stringify({
    title: 'Bad countTokens',
    mustNotBeReadAs: 'Test.',
    fields: [{attribute: 'codes', predicate: 'fwa:codes', kind: 'term'}],
    rules: [{any: [{all: []}], then: [{predicate: 'fwa:hits', countTokens: {field: 'fwa:codes', tokens: '   '}}]}],
  });
  assert.ok(checkRulesetJson(badCt).problems.some(p => p.path.endsWith('tokens')));
});

test('notContainsToken, countTokens, setting-bound addPoints, and rulesList rendering agree with SQLite', () => {
  const table = {
    kind: 'data-table',
    keys: ['id', 'findings'],
    valueField: 'age',
    primaryKey: ['id'],
    rows: [
      {key: {id: 'P1', findings: 'RR22 SBP100'}, value: 55},
      {key: {id: 'P2', findings: 'RR220 AMS'}, value: 62},
      {key: {id: 'P3', findings: 'RR22;SBP100/AMS'}, value: 71},
      {key: {id: 'P4', findings: 'Normal'}, value: 30},
    ],
    rowCount: 4,
    missingValueCount: 0,
  };
  const fields = [{attribute: 'findings', predicate: 'fwa:findings', kind: 'term'}];
  const rules = [
    {any: [{all: [{field: 'fwa:findings', comparator: 'containsToken', value: 'RR22'}]}],
      then: [{predicate: 'fwa:qsofa', addPoints: {setting: 'pts'}}]},
    {any: [{all: [{field: 'fwa:findings', comparator: 'containsToken', value: 'SBP100'}]}],
      then: [{predicate: 'fwa:qsofa', addPoints: 1}]},
    {any: [{all: [{field: 'fwa:findings', comparator: 'containsToken', value: 'AMS'}]}],
      then: [{predicate: 'fwa:qsofa', addPoints: 1}]},
    {any: [{all: [{field: 'fwa:findings', comparator: 'notContainsToken', value: 'RR22, SBP100, AMS'}]}],
      then: [{predicate: 'fwa:clean', value: 'fwa:Yes'}]},
    {any: [{all: []}],
      then: [{predicate: 'fwa:criteria_count', countTokens: {field: 'fwa:findings', tokens: 'RR22, SBP100, AMS'}}]},
    {any: [{all: [{field: 'fwa:qsofa', comparator: 'notLessThan', value: 2}]}],
      then: [{predicate: 'fwa:risk', value: 'fwa:High'}]},
    {any: [{all: [{field: 'fwa:qsofa', comparator: 'lessThan', value: 2}]}],
      then: [{predicate: 'fwa:risk', value: 'fwa:Low'}]},
  ];
  const otherwise = [{predicate: 'fwa:clean', value: 'fwa:No'}];
  const settings = {pts: 1};

  const ev = evaluateAuthored(authoredSubjects(table), fields, rules, settings, undefined, otherwise);
  // P1: RR22+SBP100 = 2 (High); P2: RR220 != RR22, only AMS = 1 (Low); P3: all 3 = 3 (High); P4: 0 (Low, clean=Yes)
  assert.deepEqual(ev.records.map(r => r.values.qsofa), [2, 1, 3, 0]);
  assert.deepEqual(ev.records.map(r => r.values.criteria_count), [2, 1, 3, 0]);
  assert.deepEqual(ev.records.map(r => r.values.risk), ['High', 'Low', 'High', 'Low']);
  assert.deepEqual(ev.records.map(r => r.values.clean), ['No', 'No', 'No', 'Yes']);

  const html = rulesList(rules, fields, v => typeof v === 'object' && 'setting' in v ? v.setting : String(v), s => s, otherwise);
  assert.match(html, /has exact item/);
  assert.match(html, /has none of exact items/);
  assert.match(html, /counts/);
  assert.match(html, /adds/);

  const shown = applyRulesetSql({fields, rules, otherwise}, settings, table, 'Patients');
  assert.ok(shown.sql, shown.notShown);
  const sq = runSqlite(table, 'Patients', shown.sql);
  assert.deepEqual(sq.map(r => r.qsofa), [2, 1, 3, 0]);
  assert.deepEqual(sq.map(r => r.criteria_count), [2, 1, 3, 0]);
  assert.deepEqual(sq.map(r => r.risk), ['High', 'Low', 'High', 'Low']);
  assert.deepEqual(sq.map(r => r.clean), ['No', 'No', 'No', 'Yes']);
});

test('mixing addPoints with a fixed conclusion on the same column is refused', () => {
  const table = {kind: 'data-table', keys: ['id'], valueField: 'v', rows: [{key: {id: '1'}, value: 1}], rowCount: 1, missingValueCount: 0};
  const fields = [{attribute: 'id', predicate: 'fwa:id', kind: 'term'}];
  const rules = [
    {any: [{all: [{field: 'fwa:id', comparator: 'equals', value: 'fwa:1'}]}], then: [{predicate: 'fwa:s', addPoints: 10}]},
    {any: [{all: [{field: 'fwa:id', comparator: 'equals', value: 'fwa:1'}]}], then: [{predicate: 'fwa:s', value: 'fwa:High'}]},
  ];
  assert.throws(() => evaluateAuthored(authoredSubjects(table), fields, rules), /mixes additive points/);
  const shown = applyRulesetSql({fields, rules}, {}, table, 'T');
  assert.match(shown.notShown ?? '', /mixes additive points/);
});
