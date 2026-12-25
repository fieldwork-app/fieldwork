#!/usr/bin/env node
/** THEME TOKENS STAY ONE PER FAMILY, AND COLOURS STAY THEMED (ui-9, 0.237). Two rules, each a finding of the UI/UX
 *  audit (docs/audits/ui_ux_audit.md, ui-9):
 *  1. No numbered colour token (--text-faint-12, --surface-raised-3, ...) in any stylesheet or source file. 217 of them
 *     held the released Light design shade by shade; each family now has one value per theme, and a new shade is a new
 *     named token, stated in every theme, or one of the family's values.
 *  2. In flow.css, study-area.css and src/*.tsx, a colour literal is written only where a custom property is defined
 *     (--edge-stroke:#5b7063), never in a rule's value, so a theme can restate it. styles.css holds the theme blocks
 *     and is held to rule 1 only: its remaining literals are its own to sort, and are counted in the report. */
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

const root=new URL('..',import.meta.url).pathname;
const FAMILIES=['text','text-faint','text-muted','accent','accent-muted','accent-soft','danger','danger-wash','info','info-wash',
  'line','line-soft','line-strong','semantic','semantic-wash','shadow','surface','surface-raised','surface-tint','veil','warning','warning-wash'];
const numbered=new RegExp(`--(?:${FAMILIES.join('|')})-\\d+\\b`,'g');
const hex=/#[0-9a-fA-F]{3,8}\b/g;
const src=readdirSync(join(root,'src')).filter(f=>/\.(ts|tsx|css)$/.test(f)).map(f=>`src/${f}`);
const all=['styles.css','flow.css','study-area.css','index.html',...src];
const themed=['flow.css','study-area.css',...src.filter(f=>f.endsWith('.tsx'))];
const problems=[];
const lineOf=(text,index)=>text.slice(0,index).split('\n').length;
for(const file of all){
  const text=readFileSync(join(root,file),'utf8');
  for(const m of text.matchAll(numbered))problems.push(`${file}:${lineOf(text,m.index)}: numbered colour token ${m[0]}`);
}
for(const file of themed){
  const text=readFileSync(join(root,file),'utf8').replace(/\/\*[\s\S]*?\*\//g,c=>c.replace(/[^\n]/g,' '));
  for(const m of text.matchAll(hex)){
    // The declaration the literal sits in: from the last ; { or } before it.
    const start=Math.max(text.lastIndexOf(';',m.index),text.lastIndexOf('{',m.index),text.lastIndexOf('}',m.index))+1;
    const declaration=text.slice(start,m.index).trim();
    if(/^--[\w-]+\s*:/.test(declaration))continue;
    problems.push(`${file}:${lineOf(text,m.index)}: ${m[0]} in "${declaration.slice(-40)}", not in a custom property`);
  }
}
const left=(readFileSync(join(root,'styles.css'),'utf8').match(hex)??[]).length;
if(problems.length){console.error(`Theme tokens: ${problems.length} problem(s).\n${problems.join('\n')}`);process.exit(1);}
console.log(`Theme tokens: no numbered colour token in ${all.length} files; every colour in ${themed.length} files is a custom property. styles.css holds ${left} colour literals.`);
