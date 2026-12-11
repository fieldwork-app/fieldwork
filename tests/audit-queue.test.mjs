/** THE AUDIT QUEUE (scripts/validate-audit-queue.mjs). The audit of audits, 2026-12-11: five of its seven pending
 *  widgets had been retired, and the check, which asked only that a widget be registered, passed them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {auditQueueProblems} from '../scripts/validate-audit-queue.mjs';

const registry={widgets:[{nodeType:'kept'},{nodeType:'gone'}]};
const classification={widgets:[{nodeType:'kept',classification:'standard'},{nodeType:'gone',classification:'standard',retired:true}]};
const queue=pending=>({pendingCeiling:7,audited:[],pending});

test('audit-of-audits: a retired widget cannot wait in the queue for an audit',()=>{
  const problems=auditQueueProblems(queue([{nodeType:'gone',why:'a reason'}]),registry,classification);
  assert.ok(problems.some(p=>/gone.*retired/.test(p)),problems.join('\n'));
  assert.deepEqual(auditQueueProblems(queue([{nodeType:'kept',why:'a reason'}]),registry,classification),[]);
});

test('the queue as it stands passes its check',()=>{
  execFileSync(process.execPath,['scripts/validate-audit-queue.mjs'],{stdio:'pipe'});
});
