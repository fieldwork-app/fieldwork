/** Genomic Epidemiology Phase B — Spike 3: Apply ruleset extensions (`containsToken`, `countTokens`, `addPoints`)
 *  tested end-to-end on Spike 1 -> Spike 2 -> Apply ruleset -> SQLite `As SQL` over all 277 Steegen isolates. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {performance} from 'node:perf_hooks';
import {parseFasta} from '../build/sequence-set.js';
import {HXB2_POL_GENES, callMutationsOnSet, mutationCallsTable} from '../build/pairwise-align-and-call.js';
import {authoredSubjects} from '../build/authored-application.js';
import {evaluateAuthored} from '../build/rule-evaluation.js';
import {applyRulesetSql, sqlRowsOf} from '../build/sql-equivalent.js';

const require = createRequire(import.meta.url);
const SQL = await require('sql.js')();

// THE SEQUENCES THESE TESTS READ are committed fixtures, with their accessions, licences and digests in
// tests/fixtures/steegen-2016-hiv-pol/provenance.json. They were read by absolute path from one author's own
// machine until 2026-12-16, which passed there and failed with ENOENT on every other machine, CI's nightly
// verify included; a test reads what the repository carries.
const HXB2_PATH = new URL('./fixtures/steegen-2016-hiv-pol/hxb2-K03455.1.fasta', import.meta.url);
const STEEGEN_FASTA = new URL('./fixtures/steegen-2016-hiv-pol/steegen-2016-277-pol.fasta', import.meta.url);
const STEEGEN_CSV = new URL('./fixtures/steegen-2016-hiv-pol/steegen-2016-277-isolates.csv', import.meta.url);

const WHO_PI = 'L23I, L24I, D30N, V32I, M46I, M46L, I47V, I47A, G48V, G48M, I50V, I50L, F53L, F53Y, I54V, I54L, I54M, I54A, I54T, I54S, G73S, G73T, G73C, G73A, L76V, V82A, V82T, V82F, V82S, V82C, V82M, V82L, N83D, I84V, I84A, I84C, I85V, N88D, N88S, L90M';
const WHO_NRTI = 'M41L, K65R, D67N, D67G, D67E, T69D, T69ins, K70R, K70E, L74V, L74I, V75M, V75T, V75A, V75S, F77L, Y115F, F116Y, Q151M, M184V, M184I, L210W, T215Y, T215F, T215I, T215S, T215C, T215D, T215V, T215E, K219Q, K219E, K219N, K219R';
const WHO_NNRTI = 'L100I, K101E, K101P, K103N, K103S, V106M, V106A, V179F, Y181C, Y181I, Y181V, Y188L, Y188H, Y188C, G190A, G190S, G190E, P225H, M230L';

function runSqlite(table, tableName, sql) {
  const file = sqlRowsOf(table);
  const db = new SQL.Database();
  const cols = file.columns.map(c => `"${c.replace(/"/g, '""')}" ${file.numbers.includes(c) ? 'REAL' : 'TEXT'}`).join(', ');
  db.run(`CREATE TABLE "${tableName}" (${cols});`);
  const placeholders = file.columns.map(() => '?').join(', ');
  const stmt = db.prepare(`INSERT INTO "${tableName}" VALUES (${placeholders})`);
  for (const row of file.rows) {
    stmt.run(file.columns.map(c => row[c] ?? ''));
  }
  stmt.free();
  const res = db.exec(sql);
  db.close();
  assert.equal(res.length, 1, 'expected one result set');
  const {columns, values} = res[0];
  return values.map(v => Object.fromEntries(columns.map((c, i) => [c, v[i]])));
}

function parseCsvSimple(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  return lines.slice(1).map(line => {
    const out = {};
    let i = 0, col = 0;
    while (col < headers.length) {
      if (line[i] === '"') {
        const end = line.indexOf('"', i + 1);
        out[headers[col++]] = line.slice(i + 1, end);
        i = end + 2;
      } else {
        const next = line.indexOf(',', i);
        if (next === -1) { out[headers[col++]] = line.slice(i); break; }
        out[headers[col++]] = line.slice(i, next);
        i = next + 1;
      }
    }
    return out;
  });
}

test('containsToken prevents substring collisions (M41L vs M141L) and matches SQLite As SQL', () => {
  const table = {
    kind: 'data-table',
    keys: ['sample_id', 'rt_mutations'],
    valueField: 'coverage',
    primaryKey: ['sample_id'],
    rows: [
      {key: {sample_id: 'S1', rt_mutations: 'M41L M184V'}, value: 100},
      {key: {sample_id: 'S2', rt_mutations: 'M141L M184V'}, value: 100},
      {key: {sample_id: 'S3', rt_mutations: 'K103N,M41L;Y181C'}, value: 100},
      {key: {sample_id: 'S4', rt_mutations: 'None'}, value: 100},
    ],
    rowCount: 4,
    missingValueCount: 0,
  };
  const fields = [{attribute: 'rt_mutations', predicate: 'fwa:rtMut', kind: 'term'}];
  const rules = [
    {any: [{all: [{field: 'fwa:rtMut', comparator: 'containsToken', value: 'M41L'}]}],
      then: [{predicate: 'fwa:hasM41L', value: 'fwa:Yes'}]},
  ];
  const otherwise = [{predicate: 'fwa:hasM41L', value: 'fwa:No'}];

  const evalRes = evaluateAuthored(authoredSubjects(table), fields, rules, {}, undefined, otherwise);
  assert.deepEqual(evalRes.records.map(r => r.values.hasM41L), ['Yes', 'No', 'Yes', 'No']);

  const shown = applyRulesetSql({fields, rules, otherwise}, {}, table, 'Calls');
  assert.ok(shown.sql, shown.notShown);
  const sqlRows = runSqlite(table, 'Calls', shown.sql);
  assert.deepEqual(sqlRows.map(r => r.hasM41L), ['Yes', 'No', 'Yes', 'No']);
});

test('WHO 2009 SDRM ruleset over Spike 2 mutationCallsTable matches all 277 Steegen isolates and SQLite As SQL', () => {
  const hxb2 = parseFasta(fs.readFileSync(HXB2_PATH, 'utf8')).sequences[0].sequence;
  const polSet = parseFasta(fs.readFileSync(STEEGEN_FASTA, 'utf8'));
  const calls = callMutationsOnSet(polSet, {accession: 'K03455.1', name: 'HXB2', sequence: hxb2, genes: [...HXB2_POL_GENES]});
  const table = mutationCallsTable(calls, ['PR', 'RT']);
  const expected = parseCsvSimple(fs.readFileSync(STEEGEN_CSV, 'utf8'));

  const fields = [
    {attribute: 'pr_mutations', predicate: 'fwa:prMut', kind: 'term'},
    {attribute: 'rt_mutations', predicate: 'fwa:rtMut', kind: 'term'},
  ];
  const rules = [
    {any: [{all: [{field: 'fwa:rtMut', comparator: 'containsToken', value: WHO_NNRTI}]}],
      then: [{predicate: 'fwa:nnrti_sdrm', value: 'fwa:Yes'}]},
    {any: [{all: [{field: 'fwa:rtMut', comparator: 'containsToken', value: WHO_NRTI}]}],
      then: [{predicate: 'fwa:nrti_sdrm', value: 'fwa:Yes'}]},
    {any: [{all: [{field: 'fwa:prMut', comparator: 'containsToken', value: WHO_PI}]}],
      then: [{predicate: 'fwa:pi_sdrm', value: 'fwa:Yes'}]},
    {any: [{all: []}], then: [
      {predicate: 'fwa:nnrti_count', countTokens: {field: 'fwa:rtMut', tokens: WHO_NNRTI}},
      {predicate: 'fwa:nrti_count', countTokens: {field: 'fwa:rtMut', tokens: WHO_NRTI}},
      {predicate: 'fwa:pi_count', countTokens: {field: 'fwa:prMut', tokens: WHO_PI}},
    ]},
    {any: [
      {all: [{field: 'fwa:nnrti_sdrm', comparator: 'equals', value: 'fwa:Yes'}]},
      {all: [{field: 'fwa:nrti_sdrm', comparator: 'equals', value: 'fwa:Yes'}]},
      {all: [{field: 'fwa:pi_sdrm', comparator: 'equals', value: 'fwa:Yes'}]},
    ], then: [{predicate: 'fwa:any_sdrm', value: 'fwa:Yes'}]},
  ];
  const otherwise = [
    {predicate: 'fwa:nnrti_sdrm', value: 'fwa:No'},
    {predicate: 'fwa:nrti_sdrm', value: 'fwa:No'},
    {predicate: 'fwa:pi_sdrm', value: 'fwa:No'},
    {predicate: 'fwa:any_sdrm', value: 'fwa:No'},
  ];

  const t0 = performance.now();
  const evalRes = evaluateAuthored(authoredSubjects(table), fields, rules, {}, undefined, otherwise);
  const evalMs = performance.now() - t0;

  assert.equal(evalRes.records.length, 277);
  const byAcc = new Map(table.rows.map((r, i) => [r.key.sequence_id, evalRes.records[i].values]));
  for (const row of expected) {
    const got = byAcc.get(row.accession);
    assert.equal(got.any_sdrm, row.any_sdrm, `${row.accession} any_sdrm`);
    assert.equal(got.nnrti_count, Number(row.nnrti_count), `${row.accession} nnrti_count`);
    assert.equal(got.nrti_count, Number(row.nrti_count), `${row.accession} nrti_count`);
    assert.equal(got.pi_count, Number(row.pi_count), `${row.accession} pi_count`);
  }

  // Verify 100% SQLite As SQL parity across all 277 rows and all 7 concluded columns!
  const shown = applyRulesetSql({fields, rules, otherwise}, {}, table, 'Mutations');
  assert.ok(shown.sql, shown.notShown);
  const sqlRows = runSqlite(table, 'Mutations', shown.sql);
  assert.equal(sqlRows.length, 277);
  for (let i = 0; i < 277; i++) {
    const ev = evalRes.records[i].values;
    const sq = sqlRows[i];
    for (const col of ['nnrti_sdrm', 'nrti_sdrm', 'pi_sdrm', 'nnrti_count', 'nrti_count', 'pi_count', 'any_sdrm']) {
      assert.equal(sq[col], ev[col], `row ${i} (${table.rows[i].key.sequence_id}) col ${col}`);
    }
  }
  console.log(`[SPIKE-3 BENCH] WHO 2009 SDRM ruleset on 277 isolates: eval=${evalMs.toFixed(1)} ms | 277/277 match Table 2 | 277/277 match SQLite As SQL`);
});

test('Stanford HIVdb-style additive scoring (addPoints + combination rules + susceptibility tiers) matches SQLite As SQL', () => {
  const hxb2 = parseFasta(fs.readFileSync(HXB2_PATH, 'utf8')).sequences[0].sequence;
  const polSet = parseFasta(fs.readFileSync(STEEGEN_FASTA, 'utf8'));
  const calls = callMutationsOnSet(polSet, {accession: 'K03455.1', name: 'HXB2', sequence: hxb2, genes: [...HXB2_POL_GENES]});
  const table = mutationCallsTable(calls, ['PR', 'RT']);

  const fields = [{attribute: 'rt_mutations', predicate: 'fwa:rtMut', kind: 'term'}];
  // Illustrative Stanford HIVdb v9-style additive penalties for EFV & TDF (single mutations + combination rules + tiers)
  const rules = [
    // EFV single-mutation penalties
    ...[
      ['K103N', 60], ['V106M', 60], ['Y188L', 60], ['G190S', 60],
      ['G190A', 45], ['L100I', 45], ['M230L', 45],
      ['K101E', 30], ['Y181C', 30], ['P225H', 30],
    ].map(([m, pts]) => ({
      any: [{all: [{field: 'fwa:rtMut', comparator: 'containsToken', value: m}]}],
      then: [{predicate: 'fwa:efv_score', addPoints: pts}],
    })),
    // Combination bonus: K103N + P225H adds +15 to EFV
    {any: [{all: [
      {field: 'fwa:rtMut', comparator: 'containsToken', value: 'K103N'},
      {field: 'fwa:rtMut', comparator: 'containsToken', value: 'P225H'},
    ]}], then: [{predicate: 'fwa:efv_score', addPoints: 15}]},
    // TDF single mutations + M184V hypersusceptibility interaction (-15 when K65R + M184V)
    ...[
      ['K65R', 60], ['M41L', 5], ['D67N', 5], ['L210W', 5], ['T215Y', 10], ['Q151M', 15], ['Y115F', 15],
    ].map(([m, pts]) => ({
      any: [{all: [{field: 'fwa:rtMut', comparator: 'containsToken', value: m}]}],
      then: [{predicate: 'fwa:tdf_score', addPoints: pts}],
    })),
    {any: [{all: [
      {field: 'fwa:rtMut', comparator: 'containsToken', value: 'K65R'},
      {field: 'fwa:rtMut', comparator: 'containsToken', value: 'M184V'},
    ]}], then: [{predicate: 'fwa:tdf_score', addPoints: -15}]},
    // Downstream susceptibility tiers read the finalized additive score columns
    {any: [{all: [{field: 'fwa:efv_score', comparator: 'notLessThan', value: 60}]}],
      then: [{predicate: 'fwa:efv_level', value: 'fwa:High_level'}]},
    {any: [{all: [{field: 'fwa:efv_score', comparator: 'notLessThan', value: 30}, {field: 'fwa:efv_score', comparator: 'lessThan', value: 60}]}],
      then: [{predicate: 'fwa:efv_level', value: 'fwa:Intermediate'}]},
    {any: [{all: [{field: 'fwa:efv_score', comparator: 'notLessThan', value: 15}, {field: 'fwa:efv_score', comparator: 'lessThan', value: 30}]}],
      then: [{predicate: 'fwa:efv_level', value: 'fwa:Low_level'}]},
    {any: [{all: [{field: 'fwa:efv_score', comparator: 'lessThan', value: 15}]}],
      then: [{predicate: 'fwa:efv_level', value: 'fwa:Susceptible'}]},
  ];

  const t0 = performance.now();
  const evalRes = evaluateAuthored(authoredSubjects(table), fields, rules);
  const evalMs = performance.now() - t0;

  const byAcc = new Map(table.rows.map((r, i) => [r.key.sequence_id, evalRes.records[i].values]));
  // KT893009.1: K103N(60) + V106M(60) + Y181C(30) = 150 -> High level; K65R(60) + D67N(5) = 65 TDF
  assert.equal(byAcc.get('KT893009.1').efv_score, 150);
  assert.equal(byAcc.get('KT893009.1').efv_level, 'High level');
  assert.equal(byAcc.get('KT893009.1').tdf_score, 65);
  // KT893191.1: K103N(60) + P225H(30) + combo(15) = 105 -> High level
  assert.equal(byAcc.get('KT893191.1').efv_score, 105);
  // KT893126.1: K65R(60) + M184V combo(-15) = 45 TDF; K101E(30) + Y181C(30) + G190A(45) = 105 EFV
  assert.equal(byAcc.get('KT893126.1').tdf_score, 45);
  assert.equal(byAcc.get('KT893126.1').efv_score, 105);
  // KT893190.1: Y181C(30) -> Intermediate
  assert.equal(byAcc.get('KT893190.1').efv_score, 30);
  assert.equal(byAcc.get('KT893190.1').efv_level, 'Intermediate');
  // KT892975.1: susceptible -> 0
  assert.equal(byAcc.get('KT892975.1').efv_score, 0);
  assert.equal(byAcc.get('KT892975.1').efv_level, 'Susceptible');

  // Verify 100% SQLite As SQL parity across all 277 rows!
  const shown = applyRulesetSql({fields, rules}, {}, table, 'Mutations');
  assert.ok(shown.sql, shown.notShown);
  const sqlRows = runSqlite(table, 'Mutations', shown.sql);
  assert.equal(sqlRows.length, 277);
  for (let i = 0; i < 277; i++) {
    const ev = evalRes.records[i].values;
    const sq = sqlRows[i];
    for (const col of ['efv_score', 'tdf_score', 'efv_level']) {
      assert.equal(sq[col], ev[col], `row ${i} (${table.rows[i].key.sequence_id}) col ${col}`);
    }
  }
  const highEfv = evalRes.records.filter(r => r.values.efv_level === 'High level').length;
  const intEfv = evalRes.records.filter(r => r.values.efv_level === 'Intermediate').length;
  console.log(`[SPIKE-3 BENCH] HIVdb-style additive scoring on 277 isolates: eval=${evalMs.toFixed(1)} ms | EFV High=${highEfv}, Intermediate=${intEfv} | 277/277 match SQLite As SQL`);
});
