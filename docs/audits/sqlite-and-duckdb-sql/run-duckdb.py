# Runs each probe in a fresh in-memory DuckDB (Python package, 2.0.1 when measured).
# Usage: python -I run-duckdb.py <probes.json>   (run from an empty directory: ATTACH writes x.db there)
import json, sys, duckdb
probes = json.load(open(sys.argv[1]))
out = []
for name, q in probes:
    con = duckdb.connect()
    con.execute(probes[0][1])
    try:
        r = con.execute(q)
        rows = r.fetchall() if r.description else []
        out.append({'name': name, 'ok': True, 'result': [{'values': [
            [v if isinstance(v, (int, float, str, type(None), bool)) else str(v) for v in x] for x in rows]}]})
    except Exception as e:
        out.append({'name': name, 'ok': False, 'error': str(e).splitlines()[0]})
    con.close()
print(json.dumps(out, indent=1, default=str))
