/** THE LINE AFTER A RUN NAMING EVERY STEP WHOSE RECORDS IT COULD NOT READ (moved out of app.ts, 0.229, review of PR
 *  #50, so it is tested without a page). Names the STEPS, because the practitioner's next action is to open one; the
 *  detail lives in the Inspector.
 *
 *  TWO DIFFERENT FINDINGS, counted apart (2026-11-08): a value the column could not be read as, and a cell that is
 *  empty. A finding against a ruleset's contract (experiment 254), or a column the records do not have, is neither:
 *  it is said as what it is, and counted as findings, not records. With only those, the line was ", in a column the
 *  rules read: …". */
import type {DataIssue} from './authored-application.js';

export function dataIssueNotice(found:readonly {dataIssues?:readonly DataIssue[]}[],named:readonly string[]):string{
  const issues=found.flatMap(a=>a.dataIssues??[]);
  if(!issues.length)return '';
  const records=(why:DataIssue['why'])=>issues.filter(i=>i.why===why).reduce((m,i)=>m+i.count,0);
  const unreadable=records('unreadable'),missing=records('missing');
  const findings=issues.filter(i=>i.why==='contract'||i.why==='absent').length;
  const plural=(n:number,one:string,many:string)=>`${n} ${n===1?one:many}`;
  const values=[unreadable?`${plural(unreadable,'record','records')} could not be read as declared`:'',
    missing?`${plural(missing,'record has','records have')} no value`:''].filter(Boolean).join(', and ');
  const said=[values?`${values}, in a column the rules read. The rules treated each as not recorded.`:'',
    findings?`${plural(findings,'finding','findings')} about what the rules read: a column, unit or code they expect is not there.`:'']
    .filter(Boolean).join(' ');
  return `${said.charAt(0).toUpperCase()+said.slice(1)} Steps: ${named.join(', ')}. Open a step to see which column, and how many.`;
}
