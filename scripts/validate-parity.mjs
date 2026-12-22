// Verifies recorded parity evidence against the Validation Lab's own result files.
//
// The registry says a widget was independently recomputed; this checks that the Lab agrees it
// was, by digesting the result file the claim names and reading what it actually reports. The
// claim and the evidence are maintained in different repositories, so one of them will drift.
//
// IN THE GATE FROM 2026-11-26 (the lab audit, docs/audits/validation-lab-audit.md). It needs a Validation Lab
// checkout, which is why it was left out, and in that time nothing ran it. verify.yml checks the lab out at the
// commit this file pins, as validate:lab-notebooks needs, so CI verifies the evidence the ledger claims. With no checkout
// it fails, as validate:lab-notebooks does, unless FIELDWORK_LAB_OPTIONAL=1.
//
// IT ALSO SAYS HOW OLD EACH CHECK IS: an entry whose release is behind the widget's current one is listed, by how
// many releases. Reported, never failed: a release that changed nothing a check exercises leaves the check as true as
// it was, and only rerunning it says otherwise. That is the lab's job, and this list is what tells it where to look.
// Usage: node scripts/validate-parity.mjs [--lab ../validation-lab]
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {parityCurrency} from './computation-digest.mjs';
import {labReader,labHasCommit} from './lab-source.mjs';

const args=process.argv.slice(2);
const lab=resolve(args.includes('--lab')?args[args.indexOf('--lab')+1]:'../validation-lab');
const sha256=text=>createHash('sha256').update(text).digest('hex');
const local=path=>new URL('../'+path,import.meta.url);
const registry=JSON.parse(await readFile(local('widgets/registry.json'),'utf8'));
const parity=JSON.parse(await readFile(local('widgets/parity.json'),'utf8'));

if(!existsSync(lab)){
  console.log(`Parity: ${parity.entries.length} entries, NONE verified -- validation-lab is not checked out at ${lab}.`);
  process.exit(process.env.FIELDWORK_LAB_OPTIONAL==='1'?0:1);
}
// THE EVIDENCE IS READ OUT OF THE PINNED COMMIT (0.234 item 6, 2026-12-17). This used to read the sibling working
// copy, so a local pass meant "the clone agrees" and a CI pass meant "the pin agrees". They mean the same thing now.
// See scripts/lab-source.mjs for the case a digest cannot catch.
const useWorkingCopy=args.includes('--working-copy');
if(!useWorkingCopy&&!await labHasCommit(lab,parity.lab.commit)){
  console.log(`Parity: ${parity.entries.length} entries, NONE verified -- ${lab} does not hold the pinned commit `
    +`${parity.lab.commit.slice(0,12)}. Fetch it there, or pass --working-copy to read the clone instead, which is `
    +`not a result about the pin.`);
  process.exit(process.env.FIELDWORK_LAB_OPTIONAL==='1'?0:1);
}
const source=labReader({lab,commit:parity.lab.commit,workingCopy:useWorkingCopy});
const key=v=>v.split('.').map(Number);
const later=(a,b)=>{const x=key(a),y=key(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false;};
const currentOf=new Map(registry.widgets.map(w=>[w.id,w]));
const retiredNow=id=>{const w=currentOf.get(id);if(!w)return true;
  return JSON.parse(readFileSync(new URL(`../widgets/releases/${w.nodeType}/${w.currentVersion}.json`,import.meta.url),'utf8')).implementationStatus==='retired';};
const behind=[],standing=[];

let failed=false;
const quiet=process.argv.includes('--quiet');
for(const entry of parity.entries){
  const label=`${entry.widget.replace('urn:fieldwork:widget:','')} ${entry.coversRelease} / ${entry.check}`;
  const problems=[];
  let result;
  try{
    const text=await source.read(entry.result);
    if(sha256(text)!==entry.sha256)problems.push(`result digest ${sha256(text).slice(0,12)} does not match the recorded ${entry.sha256.slice(0,12)}`);
    result=JSON.parse(text);
  }catch(error){problems.push(`result file unreadable: ${error.message}`);}
  if(result){
    if(result.check!==entry.check)problems.push(`the Lab calls this check ${result.check}`);
    // ONE FIXTURE OR SEVERAL: a check over two examples records a list (33). The operation that names this widget is
    // the one that must say which release was checked.
    const fixtures=result.fixture?[result.fixture]:result.fixtures??[];
    const through=entry.checkedThrough??entry.widget;
    if(entry.checks==='rulesets'){
      // A CHECK OF RULESETS (23), not of one widget's release: its fixtures name the rulesets each widget ran. Held to
      // naming at least one, which is what it can say.
      if(!fixtures.some(f=>f.ruleset))problems.push('the Lab result names no ruleset');
    }else{
      const operation=fixtures.map(f=>f.operation).find(o=>o?.widget===through)??fixtures[0]?.operation;
      // A widget checked through the step that holds its output (the hull, through the extent rule, 25) says so.
      if(operation?.widget!==through)problems.push(`the Lab checked ${operation?.widget}`);
      if(operation?.release!==(entry.checkedThrough?operation?.release:entry.coversRelease))
        problems.push(`the Lab checked release ${operation?.release}, not ${entry.coversRelease}`);
      // THE CODE MEASURED (0.227, item 1): an entry that records what it computed must record what the lab was handed.
      if(entry.computation&&operation?.computation?.sha256!==entry.computation.sha256)
        problems.push(`the Lab's fixture records computation ${String(operation?.computation?.sha256).slice(0,12)}, not ${entry.computation.sha256.slice(0,12)}`);
    }
    // The one substantive cross-check: a recorded "agrees" must not sit on a failing result.
    if(result.agrees===true&&entry.outcome!=='agrees')problems.push(`the Lab reports agreement; the registry records "${entry.outcome}"`);
    if(result.agrees===false&&entry.outcome==='agrees')problems.push('the registry records agreement; the Lab does not');
  }
  const widget=currentOf.get(entry.widget);
  // BEHIND BY WHAT IT COMPUTES WHERE THAT IS RECORDED, BY VERSION WHERE IT IS NOT (0.227, item 1).
  const currency=parityCurrency(entry);
  if(widget&&!retiredNow(entry.widget)&&!entry.checkedThrough&&entry.checks!=='rulesets'
    &&(currency==='computation-changed'||(currency==='not-recorded'&&later(widget.currentVersion,entry.coversRelease))))
    behind.push({label,current:widget.currentVersion,currency,releases:widget.releases.filter(r=>later(r.version,entry.coversRelease)).length});
  if(currency==='current'&&widget&&later(widget.currentVersion,entry.coversRelease))standing.push(label);
  if(!quiet||problems.length)console.log(`${label} — ${entry.outcome}`);
  if(!problems.length&&!quiet)console.log(`  verified against ${entry.result} at ${entry.ranAt}`);
  for(const problem of problems)console.log(`  PROBLEM: ${problem}`);
  failed||=problems.length>0;
}

// How old the evidence is, for the lab to act on. Never a failure: see the head of this file.
if(standing.length)console.log(`\nChecked at an older release whose computing files are unchanged, so the evidence stands: ${standing.length} entries.`);
if(behind.length){
  const changed=behind.filter(b=>b.currency==='computation-changed'),unrecorded=behind.filter(b=>b.currency==='not-recorded');
  if(changed.length)console.log(`\nComputing files changed since the lab ran the check: ${changed.length} entries.`);
  for(const b of changed)console.log(`  ${b.label}: now ${b.current}`);
  if(unrecorded.length)console.log(`\nChecked at an older release, with no record of what it computed, so read by version: ${unrecorded.length} entries.`);
  for(const b of unrecorded)console.log(`  ${b.label}: now ${b.current}, ${b.releases} release${b.releases===1?'':'s'} since`);
}else console.log('\nEvery live widget\'s parity entry covers its current release.');
// THE TWO DRIFTS ARE TWO, AND EACH HAS ITS OWN COUNT (`lab-4`, Fieldwork's biostatistics audit of 2026-12-17, whose
// first draft merged them into one figure). They are different conditions:
//   - behind the current release: the lab checked an older version of the widget. It grows with every release, so it
//     is not a backlog that gets worked off -- a widget released today joins it until the lab runs again.
//   - no `computation` digest: the entry does not record WHICH FILES the lab compared against, so there is nothing to
//     ask whether the code has changed since. Those entries are read by version alone, which is the weaker reading
//     this digest was added to replace, and the count only falls as fixtures are refreshed.
// An entry can be in both, in one, or in neither, and reporting one number for the pair says nothing about either.
const noDigest=parity.entries.filter(e=>!e.computation?.sha256);
const total=parity.entries.length;
console.log(`\nThe two drifts, counted apart:`);
console.log(`  ${behind.length} of ${total} entries sit behind the widget's current release.`);
console.log(`  ${noDigest.length} of ${total} entries record no computation digest, so they are read by version alone`
  +`${noDigest.length?` (${[...new Set(noDigest.map(e=>e.widget.split(':').pop()))].length} widgets)`:''}.`);
console.log(`Verified ${parity.entries.length} entries against the lab${failed?', WITH PROBLEMS above':''}.`);
const covered=new Set(parity.entries.map(e=>e.widget));
const uncovered=registry.widgets.filter(w=>!covered.has(w.id));
console.log(`\nParity recorded for ${covered.size} of ${registry.widgets.length} widgets. Without parity:`);
console.log('  '+uncovered.map(w=>w.nodeType).join(', '));
console.log(`Lab pinned at ${parity.lab.commit.slice(0,12)}; this run read ${source.describe()}.`);
process.exitCode=failed?1:0;
