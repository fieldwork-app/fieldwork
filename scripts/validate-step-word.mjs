// "Step" in the interface and the manual; "node" only where a network's nodes are meant.
//
// The practitioner, 2026-12-11: "I think we are introducing a potential drift in our fieldwork
// language, step, vs widget vs node. We have to disambiguate." Settled that day (docs/glossary.md,
// "The first seven"): a widget is what the palette shows; a step is one widget placed in a
// workflow; a node is the same thing named as a point in the workflow's graph, used where the
// graph itself is the subject -- connections, provenance, the code. The interface and the manual
// are not the code, so a placed widget is a step there. Measured that day: 23 interface strings
// and 9 manual lines said "node" for a placed widget, and were reworded.
//
// What may still say "node" there is a network's node -- a junction of streets, a member of a
// co-authorship network, a grid's node -- which is a different word that happens to be spelled
// the same. A string or a line may say "node" when it also names the network it belongs to, or
// when it sits in a file whose subject is a network. Everything else fails.
//
// Not read: comments (they are the code's), and a manual page's History section, which is dated
// record and may not be reworded.
//
// Usage: node scripts/validate-step-word.mjs [root]
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root=process.argv[2]?process.argv[2].replace(/\/?$/,'/'):fileURLToPath(new URL('../',import.meta.url));
const WORD=/\bnodes?\b/i;
// A network named in the same string or line: what makes "node" a network's node.
const NETWORK=/network|\blinks?\b|\blinked\b|\bedges?\b|junction|degree|OpenStreetMap|\bOSM\b|\bgrid\b|GraphML|\broads?\b|\bstreets?\b|connected group|nodes table/i;
// Files whose subject is a network, where "node" is a network's node throughout.
const NETWORK_FILES=new Set([
  'src/network-figure.ts','src/network-forms.ts','src/network-input-ui.ts','src/network-shape.ts',
  'src/network-snap.ts','src/network-ui.ts','src/network-vega.ts','src/reachable-nodes.ts',
  'src/street-engine.ts','src/street-network.ts','src/extract-parts.ts','src/catchments.ts',
  'src/hagelloch-example.ts','src/john-snow.ts','src/carried.ts',
  'docs/widgets/network_output.md','docs/widgets/shape_table_as_network.md',
]);
// Files whose subject is the workflow's graph itself, where "node" is the graph's word: the
// project repository's own description of its files, where a workflow file is "one workflow graph".
const GRAPH_FILES=new Set(['src/project-repository.ts']);
// Strings that are code, not words: identifiers, selectors, RDF, markup attributes.
const CODE=/fw:|prov:|urn:|=>|\bconst |rdfs:|dcterms:|\bfunction\b|<\$|^\s*#|[{};]\s*$|===|!==|\bnodes?\.\w|\bnodes?\[/;

const found=[];
const literal=/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
for(const name of readdirSync(root+'src').filter(f=>f.endsWith('.ts')).sort()){
  const path=`src/${name}`;
  if(NETWORK_FILES.has(path)||GRAPH_FILES.has(path))continue;
  const source=readFileSync(root+path,'utf8');
  const code=source.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,' '))
    .replace(/(^|[^:'"`\\])\/\/.*$/gm,'$1');
  let m;
  while((m=literal.exec(code))){
    const text=(m[1]??m[2]??m[3])
      .replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g,' ')        // interpolations are code
      .replace(/<[^>]*>|<\w[^>]*$|^[^<]*>/g,' ');         // so is markup, whole or cut by an interpolation
    if(!WORD.test(text)||!/\s/.test(text.trim())||CODE.test(text)||NETWORK.test(text))continue;
    found.push(`${path}:${code.slice(0,m.index).split('\n').length}: ${text.replace(/\s+/g,' ').trim().slice(0,140)}`);
  }
}
const pages=existsSync(root+'docs/widgets')?readdirSync(root+'docs/widgets').filter(f=>f.endsWith('.md')).sort():[];
for(const name of pages){
  const path=`docs/widgets/${name}`;
  if(NETWORK_FILES.has(path))continue;
  let history=false,fenced=false;
  readFileSync(root+path,'utf8').split('\n').forEach((line,i)=>{
    if(/^```/.test(line))fenced=!fenced;
    if(/^## /.test(line))history=/^## History\b/.test(line);
    if(history||fenced||!WORD.test(line)||NETWORK.test(line))return;
    found.push(`${path}:${i+1}: ${line.trim().slice(0,140)}`);
  });
}
console.log(`The step word: ${found.length} place(s) in the interface and the manual say "node" for a placed widget.`);
if(found.length){
  for(const f of found)console.log(`  • ${f}`);
  console.log('\nSay "step" for a widget placed in a workflow (docs/glossary.md, "The first seven"). "Node" is for '
    +"a network's node, named with its network, or for the graph in code and provenance.");
  process.exit(1);
}
