/** THE LIVE CHECK READS ITS EXAMPLES FROM THE CATALOGUE (the audit of audits, 2026-12-11). It named six, London at a
 *  commit written into the workflow after the catalogue had moved on, so twelve examples went unchecked against the
 *  live services. Verify reads them all from widgets/examples.json; so does this. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function catalogueProblems(workflow){
  const problems=[];
  if(!/jq -r '\.examples\[\] \| "\\\(\.repository\) \\\(\.commit\)"' widgets\/examples\.json/.test(workflow))
    problems.push('the examples are not read from widgets/examples.json');
  const named=[...workflow.matchAll(/digital-twin-ph\/(example-[\w-]+)/g)].map(m=>m[1]);
  if(named.length)problems.push(`examples named in the workflow: ${[...new Set(named)].join(', ')}`);
  return problems;
}

test('audit-of-audits: the live check places every catalogue example at its pin, naming none itself',()=>{
  const file=process.env.LIVE_CHECK_FILE??new URL('../.github/workflows/live-check.yml',import.meta.url);
  assert.deepEqual(catalogueProblems(readFileSync(file,'utf8')),[]);
});
