// THE MECHANICAL READINGS OF THE METHODS CORPUS (the notes audience audit, notes-11 and notes-12,
// docs/audits/notes-audience-2026-12-17.md). Reads what scripts/print-example-notes.mjs wrote with --out, keeps the
// `Methods / machined / method` notes (the string src/core.ts republishes into a product's Methods), and counts the
// distinct texts against five readings, the detector being the application's own (build/note-plain-language.js).
//
// Reconstructed 2026-12-27 from the readings' definitions in the audit: the 2026-12-18 counter was not kept. The sixth
// reading of notes-11, back-reference words, is left out: on 2026-12-27 its 28 hits were all false ("looks the same",
// "the same one the map uses"), and a phrase match cannot tell a back-reference from a comparison.
//
// NOTHING IS SCORED AS GOOD. A string clean on these readings has not been read; the read is the practitioner's
// (agents-draft-notes-humans-review).
//
//   node scripts/count-methods-readings.mjs <notes.json> [--markdown <corpus.md>]
import {readFileSync,writeFileSync} from 'node:fs';
const {readPlainLanguage}=await import(new URL('../build/note-plain-language.js',import.meta.url).href);
const [input,...rest]=process.argv.slice(2);
const markdown=rest[rest.indexOf('--markdown')+1];
if(!input){console.error('Give the JSON print-example-notes.mjs wrote with --out.');process.exit(2);}
const d=JSON.parse(readFileSync(input,'utf8'));
const notes=[];let examplesRead=0,workflowsRead=0,all=0;
for(const e of d.examples){let read=false;
  for(const w of e.workflows??[]){if(!(w.notes??[]).length)continue;read=true;workflowsRead++;all+=w.notes.length;
    for(const n of w.notes)if(n.section==='Methods'&&n.kind==='machined'&&n.fn==='method')notes.push({...n,example:e.example});}
  if(read)examplesRead++;}
const distinct=new Map();
for(const n of notes){const k=n.text.trim();const v=distinct.get(k)??{text:k,steps:new Set(),examples:new Set(),times:0};
  v.steps.add(n.from??n.source??'(no step named)');v.examples.add(n.example);v.times++;distinct.set(k,v);}
const READINGS={lower:'Opens lower case',noStop:'No full stop at the end',subjectless:'A sentence in which no subject was found',
  shorthand:'House shorthand',imperative:'Opens with an imperative to the author'};
const IMPERATIVE=/^(state|say|describe|report|check|name|give|add|write|list|explain|note|choose|use|read)\b/i;
const rows=[...distinct.values()].map(v=>{const r=readPlainLanguage(v.text);
  const flags={lower:/^[a-z]/.test(v.text),noStop:!/[.!?)"”]$/.test(v.text),subjectless:r.subjectless.length>0,
    shorthand:r.shorthand.length>0,imperative:IMPERATIVE.test(v.text)};
  return {...v,steps:[...v.steps],examples:[...v.examples],flags,subjectless:r.subjectless,
    widgets:[...new Set([...v.steps].map(s=>s.split(' · ')[0]))],clean:!Object.values(flags).some(Boolean)};});
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};
const unread=d.examples.filter(e=>!(e.workflows??[]).some(w=>(w.notes??[]).length)).map(e=>e.example);
console.log(`${examplesRead} examples read, ${workflowsRead} workflows, ${all} notes; ${notes.length} Methods / machined / method, `
  +`${rows.length} distinct from ${new Set(notes.map(n=>n.example)).size} examples, median ${median(rows.map(r=>r.text.split(/\s+/).length))} words`);
for(const [k,label] of Object.entries(READINGS))console.log(`  ${label}: ${rows.filter(r=>r.flags[k]).length}`);
const toRead=rows.filter(r=>!r.clean);
console.log(`  Clean on all five: ${rows.length-toRead.length}; to read: ${toRead.length}`);
const byWidget=new Map();for(const r of toRead)for(const w of r.widgets)(byWidget.get(w)??byWidget.set(w,[]).get(w)).push(r);
const order=[...byWidget].sort((a,b)=>b[1].length-a[1].length);
console.log('  To read, by widget: '+order.map(([w,v])=>`${w} ${v.length}`).join('; '));
if(unread.length)console.log(`  Not read: ${unread.join(', ')}`);
if(markdown){
  const esc=s=>s.replace(/\|/g,'\\|').replace(/\n/g,' ');
  const out=[`# The Methods strings to read, ${d.readAt?new Date(d.readAt).toLocaleDateString('en-CA'):''}`,'',
    `Printed by \`scripts/print-example-notes.mjs\` from ${d.base}, counted by \`scripts/count-methods-readings.mjs\`. `
    +`For the practitioner's read against the audit's four questions (\`docs/audits/notes-audience-2026-12-17.md\`, notes-12). `
    +`The marks are mechanical: a mark says where to look, not that the string is wrong, and an unmarked string has not been read.`,'',
    `${rows.length} distinct strings, ${toRead.length} marked. Not read: ${unread.join(', ')||'none'}.`,''];
  for(const [w,v] of order){out.push(`## ${w} (${v.length})`,'','| Marks | Examples | Text |','| --- | --- | --- |');
    for(const r of v)out.push(`| ${Object.entries(r.flags).filter(([,b])=>b).map(([k])=>READINGS[k]+(k==='subjectless'?`: *${esc(r.subjectless.join(' / '))}*`:'')).join('; ')} | ${r.examples.join(', ')} | ${esc(r.text)} |`);
    out.push('');}
  writeFileSync(markdown,out.join('\n'));console.log(`Written to ${markdown}.`);
}
