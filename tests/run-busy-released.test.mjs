import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** A RUN THAT CANNOT START LETS GO OF THE PAGE (PR #42's review, 2026-12-11): once Run sets `busy`, the workflow
 *  validated again after its placed images are filled was checked outside any try, so a throw there left Run, edits,
 *  undo and switching workflows locked until a reload. Read from the source, because no workflow is known that makes
 *  that second check throw: this checks where the check stands, not that a throw is met. */
test('after busy is set, the second validation of a run is inside the try that releases busy', () => {
  const src=readFileSync(new URL('../src/app.ts',import.meta.url),'utf8');
  const from=src.indexOf('busy=true;runStartedAt=performance.now()');
  assert.ok(from>0,'the start of a run is found');
  const to=src.indexOf('const started=performance.now()',from);
  const between=src.slice(from,to);
  const at=between.indexOf('validateWorkflow(');
  assert.ok(at>0,'the run validates the filled workflow');
  const tryAt=between.lastIndexOf('try{',at),closed=between.lastIndexOf('}catch',at);
  assert.ok(tryAt>=0&&closed<tryAt,'validateWorkflow is called inside an open try');
  assert.match(between.slice(between.indexOf('}catch',at)),/^\}catch\(e\)\{busy=false;/,'and that try releases busy');
});
