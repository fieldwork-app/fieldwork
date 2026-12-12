// The audit queue may shrink and never grow, and a widget leaves it only by being audited.
//
// A queue of things to look at is the easiest kind of ledger to let rot: entries get added, none
// get removed, and the count stops meaning anything. The ceiling makes the direction visible, and
// requiring `auditedIn` to name a document that actually mentions the node type stops a widget
// being marked audited by assertion.
//
// A RETIRED WIDGET IS NOT WAITING FOR AN AUDIT (the audit of audits, 2026-12-11): five of seven pending entries had been
// retired, some for a month, and the check passed them because it asked only that a widget be registered. Its
// retirement is the audit result; the entry moves to `audited`, naming the document that records it.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));

export function auditQueueProblems(queue,registry,classification,
  {exists=path=>existsSync(join(root,path)),read=path=>readFileSync(join(root,path),'utf8')}={}){
  const known=new Set(registry.widgets.map(w=>w.nodeType));
  const retired=new Set((classification.widgets??[]).filter(w=>w.retired).map(w=>w.nodeType));
  const problems=[];
  if(queue.pending.length>queue.pendingCeiling)
    problems.push(`${queue.pending.length} widgets are pending against a ceiling of ${queue.pendingCeiling}. The ceiling may be lowered, never raised: audit one, or say why the ceiling moves.`);
  const seen=new Set();
  for(const entry of [...queue.pending,...queue.audited]){
    if(seen.has(entry.nodeType))problems.push(`${entry.nodeType} appears twice in the queue.`);
    seen.add(entry.nodeType);
    if(!known.has(entry.nodeType))problems.push(`${entry.nodeType} is queued but is not a registered widget.`);
  }
  for(const entry of queue.pending){
    if(!entry.why?.trim())problems.push(`${entry.nodeType}: queued with no reason. An entry nobody can act on is not a finding.`);
    if(retired.has(entry.nodeType))problems.push(`${entry.nodeType} is retired (widgets/classification.json), so it is not waiting `
      +'for an audit: move it to audited, naming the document that records its retirement.');
  }
  for(const entry of queue.audited){
    if(!entry.auditedIn||!exists(entry.auditedIn)){
      problems.push(`${entry.nodeType}: claims it was audited in "${entry.auditedIn}", which does not exist.`);continue;
    }
    if(!read(entry.auditedIn).includes(entry.nodeType))
      problems.push(`${entry.nodeType}: ${entry.auditedIn} does not mention it, so the audit it claims cannot be read.`);
    if(!entry.verdict?.trim())problems.push(`${entry.nodeType}: audited with no verdict recorded.`);
  }
  return problems;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const json=path=>JSON.parse(readFileSync(join(root,path),'utf8'));
  const queue=json('widgets/audit-queue.json');
  const problems=auditQueueProblems(queue,json('widgets/registry.json'),json('widgets/classification.json'));
  console.log(`Widget audit queue: ${queue.pending.length} pending (ceiling ${queue.pendingCeiling}), ${queue.audited.length} audited.`);
  if(queue.pending.length)console.log('  pending: '+queue.pending.map(e=>e.nodeType).join(', '));
  if(problems.length){console.error('');for(const p of problems)console.error('  • '+p);process.exit(1);}
}
