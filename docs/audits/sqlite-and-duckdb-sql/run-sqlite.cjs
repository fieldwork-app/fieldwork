// Runs each probe in a fresh sql.js database (the SQLite Fieldwork ships).
// Usage, from the repository root: node docs/audits/sqlite-and-duckdb-sql/run-sqlite.cjs <probes.json>
const path = require('path');
const probes = require(path.resolve(process.argv[2]));
require('sql.js')().then((S) => {
  const out = [];
  for (const [name, q] of probes) {
    const db = new S.Database();
    db.exec(probes[0][1]);
    try {
      const r = db.exec(q);
      out.push({ name, ok: true, result: r.map((x) => ({ columns: x.columns, values: x.values })) });
    } catch (e) {
      out.push({ name, ok: false, error: String(e.message) });
    }
    db.close();
  }
  console.log(JSON.stringify(out, null, 1));
});
