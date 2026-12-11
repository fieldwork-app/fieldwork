/** THE STEP WORD'S SCANNER reads strings as JavaScript does (Gemini's review of PR #43, 2026-12-11): a backtick inside a
 *  regular expression, a template inside a template, and the page's own hints had each hidden a "node" said for a step. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

const SCRIPT=process.env.STEP_WORD_SCRIPT??new URL('../scripts/validate-step-word.mjs',import.meta.url).pathname;
const scan=files=>{
  const root=mkdtempSync(join(tmpdir(),'step-word-'));mkdirSync(join(root,'src'));
  for(const [name,text] of Object.entries(files))writeFileSync(join(root,name),text);
  const r=spawnSync(process.execPath,[SCRIPT,root],{encoding:'utf8'});
  return r.stdout+r.stderr;
};

test('a backtick in a regular expression does not hide the strings after it', () => {
  // The template that follows closed the one the pattern thought the regular expression opened, and all between was lost.
  const out=scan({'src/a.ts':"const strip=s=>s.replace(/[*_`$]/g,'');\nthrow new Error('Use at most 20 references per node.');\nconst t=`x${strip('y')}`;\n"});
  assert.match(out,/src\/a\.ts:2: Use at most 20 references per node\./);
});

test('a template inside a template is read piece by piece', () => {
  const out=scan({'src/b.ts':"const t=`<b title=\"${esc(`From ${w}. This node gets its own label.`)}\">`;\n"});
  assert.match(out,/This node gets its own label/);
});

test('the page\'s own text and hints are read, and a class list is not', () => {
  const out=scan({'index.html':'<span>Drag nodes to arrange your analysis</span><div class="node-port-row node-add-layer"></div>\n',
    'src/c.tsx':"export const C=()=><div className='node-port-row node-add-layer'/>;\n"});
  assert.match(out,/index\.html:1: Drag nodes to arrange your analysis/);
  assert.doesNotMatch(out,/node-port-row/);
});

test('a network\'s node, named with its network, still passes', () => {
  const out=scan({'src/d.ts':"const s='Each network node is a junction.';\n"});
  assert.match(out,/0 place\(s\)/);
});
