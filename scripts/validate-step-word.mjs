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
const NETWORK=/network|\bedges?\b|junction|degree|OpenStreetMap|\bOSM\b|\bgrid\b|GraphML|\broads?\b|\bstreets?\b|connected group|nodes table/i;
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
// A class list ("node-port-row node-add-layer") is code too: every word in it joined by hyphens.
const CLASSES=/^\s*[a-z0-9]+(?:-[a-z0-9]+)+(?:\s+[a-z0-9]+(?:-[a-z0-9]+)*)*\s*$/;
const CODE=/fw:|prov:|urn:|=>|\bconst |rdfs:|dcterms:|\bfunction\b|<\$|^\s*#|[{};]\s*$|===|!==|\bnodes?\.\w|\bnodes?\[/;

const found=[];
// EACH STRING AS A TOKENIZER READS IT (Gemini's review of PR #43, 2026-12-11): a pattern over the text took a backtick
// inside a regular expression for the start of a template and lost thousands of lines, and read a template with others
// inside it as one. This walks the source once, as JavaScript is read: comments, strings, regular expressions (told
// from division by what comes before them), and templates, each piece between interpolations a string of its own and
// each interpolation read as code, templates inside it included. JSX text in a .tsx file is read between > and <.
const consider=(path,line,raw)=>{
  const text=raw.replace(/<[^>]*>|<\w[^>]*$|^[^<]*>/g,' ');   // markup is code, whole or cut by an interpolation
  if(!WORD.test(text)||!/\s/.test(text.trim())||CODE.test(text)||CLASSES.test(text)||NETWORK.test(text))return;
  found.push(`${path}:${line}: ${text.replace(/\s+/g,' ').trim().slice(0,140)}`);
};
export function strings(src,jsx=false){
  const out=[];let i=0,line=1,prev='';const braces=[];   // braces: for each open {, whether it opened an interpolation
  const regexAfter=/^(?:[(,=:[!&|?{};+\-*%<>~^]|return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await|=>|)$/;
  const take=(start,startLine,text)=>out.push({line:startLine,text});
  const template=()=>{   // at a backtick or a } closing an interpolation; reads to the next ${ or closing backtick
    let text='',startLine=line;
    while(i<src.length){
      const c=src[i];
      if(c==='\\'){text+=src[i+1]==='\n'?'':src[i+1];if(src[i+1]==='\n')line++;i+=2;continue;}
      if(c==='`'){i++;take(0,startLine,text);prev='str';return;}
      if(c==='$'&&src[i+1]==='{'){i+=2;take(0,startLine,text);braces.push(true);prev='{';return;}
      if(c==='\n')line++;
      text+=c;i++;
    }
  };
  while(i<src.length){
    const c=src[i],d=src[i+1];
    if(c==='\n'){line++;i++;continue;}
    if(/\s/.test(c)){i++;continue;}
    if(c==='/'&&d==='/'){while(i<src.length&&src[i]!=='\n')i++;continue;}
    if(c==='/'&&d==='*'){const e=src.indexOf('*/',i+2);const end=e<0?src.length:e+2;line+=src.slice(i,end).split('\n').length-1;i=end;continue;}
    if(c==='\''||c==='"'){
      const startLine=line;let text='';i++;
      while(i<src.length&&src[i]!==c&&src[i]!=='\n'){if(src[i]==='\\'){text+=src[i+1];i+=2;}else text+=src[i++];}
      i++;take(0,startLine,text);prev='str';continue;
    }
    if(c==='`'){i++;template();continue;}
    if(c==='/'&&regexAfter.test(prev)){
      i++;let cls=false;
      while(i<src.length&&src[i]!=='\n'){const r=src[i];if(r==='\\'){i+=2;continue;}if(r==='[')cls=true;else if(r===']')cls=false;else if(r==='/'&&!cls)break;i++;}
      i++;while(/[a-z]/i.test(src[i]??''))i++;prev='re';continue;
    }
    if(c==='{'){braces.push(false);prev='{';i++;continue;}
    if(c==='}'){const interp=braces.pop();i++;if(interp){template();}else prev='}';continue;}
    if(jsx&&c==='>'&&prev!=='='&&prev!=='-'){
      // JSX text runs from a tag's > to the next < or {, and is words only where it holds letters.
      let j=i+1;while(j<src.length&&src[j]!=='<'&&src[j]!=='{'&&src[j]!=='}'&&src[j]!==';'&&src[j]!=='('&&src[j]!==')')j++;
      if((src[j]==='<'||src[j]==='{')&&/[a-z]{2,}\s+[a-z]/i.test(src.slice(i+1,j)))take(0,line,src.slice(i+1,j));
      prev='>';i++;continue;
    }
    const word=/^[A-Za-z_$][\w$]*/.exec(src.slice(i,i+64));
    if(word){prev=word[0];i+=word[0].length;continue;}
    const num=/^\d[\w.]*/.exec(src.slice(i,i+64));
    if(num){prev='num';i+=num[0].length;continue;}
    if(c==='='&&d==='>'){prev='=>';i+=2;continue;}
    prev=c;i++;
  }
  return out;
}
for(const name of readdirSync(root+'src').filter(f=>/\.tsx?$/.test(f)&&!f.endsWith('.d.ts')).sort()){
  const path=`src/${name}`;
  if(NETWORK_FILES.has(path)||GRAPH_FILES.has(path))continue;
  // A module's name in an import or export is code.
  const source=readFileSync(root+path,'utf8').replace(/^(\s*(?:import|export)\b[^'"\n]*from\s*)(['"])[^'"\n]*\2/gm,'$1$2$2');
  for(const {line,text} of strings(source,name.endsWith('.tsx')))consider(path,line,text);
}
// THE PAGE ITSELF: what index.html shows and says to a screen reader, the canvas's hints among it.
if(existsSync(root+'index.html')){
  const html=readFileSync(root+'index.html','utf8').replace(/<!--[\s\S]*?-->/g,m=>m.replace(/[^\n]/g,' '))
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi,m=>m.replace(/[^\n]/g,' '));
  const lineOf=i=>html.slice(0,i).split('\n').length;
  for(const m of html.matchAll(/>([^<]+)</g))consider('index.html',lineOf(m.index),m[1]);
  for(const m of html.matchAll(/\b(?:title|placeholder|aria-label|alt)="([^"]*)"/g))consider('index.html',lineOf(m.index),m[1]);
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
