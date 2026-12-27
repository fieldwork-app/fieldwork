/** NUMBERS THAT REFUSE, WRITTEN WHERE THEY ARE USED (0.237 item 34).
 *
 *  `scripts/validate-caps.mjs` reads `export const NAME = number;` lines in its watched files, so a refusal written as a
 *  bare number at its point of use escaped the ledger by construction: Point grid's 10,000 cells and Voronoi's 50 km
 *  were found that way on 2026-12-18, and the sweep of 2026-12-27 found 155 such lines in 56 files
 *  (docs/audits/limits-outside-the-ledger.md). The practitioner decided the rule on 2026-12-27 (*"For 1, as you
 *  recommend"*): a number that refuses must be an exported constant, declared in widgets/caps.json.
 *
 *  This is the reading that holds the rule. Every comparison with a bare number of 2 or more, where a throw, an `Err(`
 *  or a `panic!` follows within three lines, in every file under `src/` and `kernel/src/`, must be listed in
 *  widgets/caps-in-place.json with its class: `setting` (an upper bound on a number typed), `length` (text or a list),
 *  `not-a-limit` (validity, a format, a minimum, a display cut) or `owed` (data refused by its size, and every limit the
 *  kernel names `MAX_*`). Owed entries are limits that should be declared and are not yet; their total is held to
 *  `owedCeiling`, which is lowered as each is declared, measured or removed, and never raised. A refusing number the
 *  list does not hold is a problem: write it as an exported constant and declare it.
 *
 *  The reading undercounts, and says so: a number held in a local variable, or given as a default argument, is not
 *  seen. It is enforceable where reading every number for intent would be a guess. */
import {readFileSync,readdirSync} from 'node:fs';

const COMPARISON=/(?<![=!<>])(>=?|<=?)\s*(\d[\d_]*(?:\.\d+)?(?:e\d+)?)(?![\w.])/g;
const REFUSAL=/\bthrow\b|Err\(|panic!|bail!/;
const LEFT=/[\w$.\[\]')]+$/;
const KERNEL_LIMIT=/^\s*(?:pub(?:\(crate\))?\s+)?const (MAX_[A-Z0-9_]+)\s*:/;

/** Each refusing number in one file's text: its line, and its expression with spaces taken out, which is what the list
 *  names it by, so a line moving or a line's other text changing does not unlist it. */
export function refusingNumbers(text,file){
  const lines=String(text).split('\n'),found=[];
  lines.forEach((line,i)=>{
    const code=line.trim();
    if(code.startsWith('//')||code.startsWith('*')||code.startsWith('/*'))return;
    if(file.endsWith('.rs')){const m=code.match(KERNEL_LIMIT);if(m)found.push({file,line:i+1,expression:`const ${m[1]}`});}
    if(!REFUSAL.test(lines.slice(i,i+3).join(' ')))return;
    for(const m of line.matchAll(COMPARISON)){
      if(Number(m[2].replace(/_/g,''))<2)continue;
      const left=line.slice(0,m.index).replace(/\s+$/,'').match(LEFT)?.[0]??'';
      found.push({file,line:i+1,expression:`${left}${m[1]}${m[2]}`});
    }
  });
  return found;
}

/** What is wrong between the files and the list: a refusing number the list does not hold, and a listed one that is no
 *  longer there. `declared` holds the constants widgets/caps.json declares, which need no listing. */
export function inPlaceProblems(files,list,declared=new Set()){
  const key=e=>`${e.file}|${e.expression}`,seen=new Map(),where=new Map(),problems=[];
  for(const [file,text] of Object.entries(files))for(const f of refusingNumbers(text,file)){
    if(f.expression.startsWith('const ')&&declared.has(f.expression.slice(6)))continue;
    seen.set(key(f),(seen.get(key(f))??0)+1);if(!where.has(key(f)))where.set(key(f),f.line);}
  const listed=new Map(list.entries.map(e=>[key(e),e]));
  for(const [k,n] of seen){const e=listed.get(k),[file,expression]=k.split('|');
    if(!e||n>e.count)problems.push(`${file}:${where.get(k)} refuses with \`${expression}\`, a number written in place that `
      +`widgets/caps-in-place.json does not hold${e?` ${n} times (it lists ${e.count})`:''}. Write it as an exported constant `
      +`and declare it in widgets/caps.json; if it is not a limit, list it with its class.`);}
  for(const [k,e] of listed){const n=seen.get(k)??0;
    if(n<e.count)problems.push(`widgets/caps-in-place.json lists \`${e.expression}\` in ${e.file} ${e.count} times, and it is `
      +`there ${n} times: it is no longer written in place there. Take it off the list${e.class==='owed'?', and lower owedCeiling':''}.`);}
  return problems;
}

const ROOT=new URL('..',import.meta.url).pathname;
/** Every file the rule reads, from the tree. */
export function treeFiles(){
  const out={};
  for(const [dir,ext] of [['src','.ts'],['kernel/src','.rs']])
    for(const f of readdirSync(ROOT+dir,{recursive:true}))if(String(f).endsWith(ext))out[`${dir}/${f}`]=readFileSync(`${ROOT}${dir}/${f}`,'utf8');
  return out;
}
export function treeProblems(){
  const list=JSON.parse(readFileSync(ROOT+'widgets/caps-in-place.json','utf8'));
  const declared=new Set(JSON.parse(readFileSync(ROOT+'widgets/caps.json','utf8')).caps.map(c=>c.constant));
  const problems=inPlaceProblems(treeFiles(),list,declared);
  const owed=list.entries.filter(e=>e.class==='owed').reduce((n,e)=>n+e.count,0);
  if(owed>list.owedCeiling)problems.push(`${owed} owed limits against an owedCeiling of ${list.owedCeiling}: an owed limit `
    +'is declared, measured or removed, never added.');
  if(owed<list.owedCeiling)problems.push(`${owed} owed limits and the owedCeiling is ${list.owedCeiling}. Lower it.`);
  return problems;
}
