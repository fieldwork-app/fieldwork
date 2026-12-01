// DECLARED AND NEVER SAID, held to ceilings that can only fall (the ontology audit of 2026-11-29, its first proposal).
//
// A declared term reads as something Fieldwork says. On 2026-11-29, 168 of the 1,014 declared fw: terms were said by no
// code, and 88 were referenced by nothing at all, not even another statement. This counts four things:
//   unsaid       declared, not retired, and named by no code (src/, scripts/, the N3 rules, the pinned rulesets)
//   orphaned     unsaid, and referenced by no other statement, shape or example
//   implemented  marked "implemented" and named by no code
//   proposed     marked "proposed" and named by code
// Each is a ceiling in ontology/usage-ceilings.json. A count above its ceiling fails; a count below it is reported, and
// --write lowers the ceiling to it. A term is "named by code" when code writes it as fw:Name, urn:fieldwork:Name or the
// name in quotes: a receipt that builds a name at run time (fw:${...}) is not seen, which the audit spot-checked and found
// not to hide these.
//
// node scripts/validate-ontology-usage.mjs [--write] [--list]
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Parser} from 'n3';

const root=fileURLToPath(new URL('../',import.meta.url));
const FW='urn:fieldwork:',RDF='http://www.w3.org/1999/02/22-rdf-syntax-ns#type',OWL='http://www.w3.org/2002/07/owl#';
const STATUS=FW+'implementationStatus';
const KINDS=new Set([OWL+'Class',OWL+'ObjectProperty',OWL+'DatatypeProperty',OWL+'AnnotationProperty']);
const LEDGER='ontology/usage-ceilings.json';
const files=dir=>readdirSync(join(root,dir),{withFileTypes:true}).flatMap(d=>d.isDirectory()?files(join(dir,d.name)):[join(dir,d.name)]);

const ontologyFiles=files('ontology').filter(f=>/\.(ttl)$/.test(f)&&!f.includes('country-names'));
const declared=new Map(),referenced=new Map();
for(const file of ontologyFiles){
  let quads;try{quads=new Parser().parse(readFileSync(join(root,file),'utf8'));}catch{continue;}
  for(const q of quads){
    const s=q.subject.value,p=q.predicate.value,o=q.object.value;
    if(p===RDF&&KINDS.has(o)&&s.startsWith(FW)&&!s.slice(FW.length).includes(':'))declared.set(s,declared.get(s)??{file,status:undefined});
    if(p===STATUS&&s.startsWith(FW))(declared.get(s)??declared.set(s,{file,status:undefined}).get(s)).status=o;
    // A reference is the term as a predicate or an object, or as the subject of a statement in another file.
    for(const t of [p,o])if(t.startsWith(FW)&&t!==s)referenced.set(t,(referenced.get(t)??0)+1);
  }
}
const code=[...files('src').filter(f=>/\.(ts|tsx)$/.test(f)),...files('scripts').filter(f=>/\.mjs$/.test(f)&&!f.endsWith('validate-ontology-usage.mjs')),
  ...files('ontology/rules').filter(f=>f.endsWith('.n3'))].map(f=>readFileSync(join(root,f),'utf8')).join('\n');
// THE PINNED RULESETS, which Apply ruleset runs: read for fw: names only, since in JSON every string is quoted and the
// 7-1-7 ruleset's "Detection" is a column label, not the class.
const rulesets=files('rulesets').filter(f=>/\/\d[^/]*\.json$/.test(f)).map(f=>readFileSync(join(root,f),'utf8')).join('\n');
// SAID AS A TERM: fw:Name, urn:fieldwork:Name, or the name quoted ('Name', "Name", `Name`), as the audit counted. A bare
// word would count "Port" and "Detection" in any sentence.
const words=new Set([...code.matchAll(/(?:fw:|urn:fieldwork:)([A-Za-z_][A-Za-z0-9_]*)|['"`]([A-Za-z_][A-Za-z0-9_]*)['"`]/g)].map(m=>m[1]??m[2]));
for(const [,name] of rulesets.matchAll(/(?:fw:|urn:fieldwork:)([A-Za-z_][A-Za-z0-9_]*)/g))words.add(name);
// PORT TYPES ARE SAID BY A BUILT NAME: evidence.ts's portTypeTerm writes each member of the PortType union in upper camel
// case with Port appended (satellite-files is fw:SatelliteFilesPort), so the union is read and the same name built here.
const union=readFileSync(join(root,'src/types.ts'),'utf8').match(/export type PortType\s*=([^;]+);/)?.[1]??'';
for(const [,portType] of union.matchAll(/'([^']+)'/g))words.add(portType.split('-').map(p=>p[0].toUpperCase()+p.slice(1)).join('')+'Port');
const said=term=>words.has(term.slice(FW.length));

const live=[...declared].filter(([,d])=>d.status!=='retired');
const lists={
  unsaid:live.filter(([t])=>!said(t)).map(([t])=>t),
  orphaned:live.filter(([t])=>!said(t)&&!referenced.get(t)).map(([t])=>t),
  implemented:live.filter(([t,d])=>d.status==='implemented'&&!said(t)).map(([t])=>t),
  proposed:live.filter(([t,d])=>d.status==='proposed'&&said(t)).map(([t])=>t),
};
const counts=Object.fromEntries(Object.entries(lists).map(([k,v])=>[k,v.length]));
const ledger=existsSync(join(root,LEDGER))?JSON.parse(readFileSync(join(root,LEDGER),'utf8')):{ceilings:{}};
const over=Object.keys(counts).filter(k=>ledger.ceilings[k]!==undefined&&counts[k]>ledger.ceilings[k]);
const under=Object.keys(counts).filter(k=>ledger.ceilings[k]!==undefined&&counts[k]<ledger.ceilings[k]);
console.log(`Ontology usage: ${declared.size} fw: terms declared, ${live.length} not retired; `
  +Object.entries(counts).map(([k,v])=>`${k} ${v}${ledger.ceilings[k]!==undefined?` (ceiling ${ledger.ceilings[k]})`:''}`).join(', ')+'.');
if(process.argv.includes('--list'))for(const [k,v] of Object.entries(lists))console.log(`\n${k}:\n  `+v.map(t=>t.slice(FW.length)).sort().join(', '));
if(process.argv.includes('--write')){
  writeFileSync(join(root,LEDGER),JSON.stringify({schema:'fieldwork/ontology-usage/1',
    note:'Ceilings that can only fall: terms declared and said by no code, referenced by nothing, marked implemented and said by no code, marked proposed and said by code. scripts/validate-ontology-usage.mjs; the ontology audit of 2026-11-29.',
    measuredAt:new Date().toISOString().slice(0,10),ceilings:counts},null,1)+'\n');
  console.log(`Wrote ${LEDGER}.`);
}else{
  for(const k of under)console.log(`${k} fell to ${counts[k]} from ${ledger.ceilings[k]}: lower its ceiling with --write.`);
  if(over.length){for(const k of over)console.log(`${k} rose to ${counts[k]}, above its ceiling ${ledger.ceilings[k]}: `
    +'a term declared and not said, or a status that is not true. Say it in code, give it its status, or retire it.');process.exit(1);}
}
