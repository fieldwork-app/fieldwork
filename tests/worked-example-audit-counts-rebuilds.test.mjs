/** R5 OF THE WORKED-EXAMPLE AUDIT COUNTS THE REBUILDS THERE ARE (0.230 item 4, from the audit of audits). Until
 *  2026-12-14 it said one from-scratch test and no example rebuilt, written as prose, while twelve pinned examples had a
 *  rebuild. It is now read from tests/; this holds it to the files. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const at=path=>new URL(`../${path}`,import.meta.url);
test('R5 names as many from-scratch rebuilds as tests/ holds, and each pinned example without one',()=>{
  const audit=readFileSync(at('docs/audits/worked-example-audit.md'),'utf8');
  const r5=audit.split('\n').find(l=>l.startsWith('**R5.'));
  assert.ok(r5,'R5 is in the audit');
  const files=readdirSync(at('tests')).filter(f=>f.endsWith('-from-scratch.browser.mjs'));
  assert.match(r5,new RegExp(`(?<!\\d)${files.length} tests rebuild`));
  const repos=JSON.parse(readFileSync(at('widgets/examples.json'),'utf8')).examples.map(e=>e.repository.split('/').pop());
  const rebuilt=new Set(repos.filter(r=>files.some(f=>readFileSync(at(`tests/${f}`),'utf8').includes(r))));
  for(const r of repos.filter(r=>!rebuilt.has(r)))assert.ok(r5.includes(`\`${r}\``),`R5 names ${r} as not rebuilt`);
  assert.match(r5,new RegExp(`(?<!\\d)${rebuilt.size} of the ${repos.length} pinned examples`));
});
