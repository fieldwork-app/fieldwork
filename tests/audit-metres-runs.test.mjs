/** THE METRE-CONVERSION AUDIT RUNS (earth-9, docs/audits/earth-measure-standards.md). It imported the retired
 *  build/old-naledi.js and stopped with ERR_MODULE_NOT_FOUND from 2026-11-11 until 2026-12-11; nothing ran it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('earth-9: npm run audit:metres runs, and measures Point grid\'s spacing where the retired samples were',()=>{
  const out=JSON.parse(execFileSync(process.execPath,['scripts/audit-metre-conversions.mjs','--json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
  const text=JSON.stringify(out);
  assert.match(text,/point_grid/);
  assert.doesNotMatch(text,/old-naledi/);
});
