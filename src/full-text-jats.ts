/** A JATS ARTICLE READ INTO SECTIONS (experiment 240), in the page, by its DOM parser. Kept apart from full-text.ts, whose
 *  types the appraisal carries and a worker's type check therefore reads. */
import {plain,type Article,type Section} from './full-text.js';

const kids=(el:Element,name:string)=>[...el.children].filter(c=>c.localName===name);
/** A paragraph's own words: a table or figure inside it is a part of its own, not words of the paragraph. */
const FLOATS='table-wrap, fig';
const own=(p:Element)=>{if(!p.querySelector(FLOATS))return plain(p.textContent??'');
  const copy=p.cloneNode(true) as Element;copy.querySelectorAll(FLOATS).forEach(f=>f.remove());return plain(copy.textContent??'');};
/** A TABLE OR FIGURE AS A PART OF ITS OWN (experiment 240, 0.217): its label and caption title its title, its caption's
 *  paragraphs and a table's notes its paragraphs, a table's cells its rows. */
function float(el:Element):Section{
  const label=plain(kids(el,'label')[0]?.textContent??''),caption=kids(el,'caption')[0];
  const head=plain(caption?(kids(caption,'title')[0]?.textContent??''):'');
  const kind=el.localName==='fig'?'figure' as const:'table' as const;
  const title=[label,head].filter(Boolean).join('. ')||(kind==='figure'?'Figure':'Table');
  const paragraphs=[...(caption?kids(caption,'p'):[]),...kids(el,'table-wrap-foot').flatMap(f=>[...f.querySelectorAll('p')])]
    .map(p=>plain(p.textContent??'')).filter(Boolean);
  const rows=kind==='table'?[...el.querySelectorAll('table tr')].map(tr=>[...tr.children].filter(c=>c.localName==='th'||c.localName==='td')
    .map(c=>plain(c.textContent??''))):[];
  return {title,kind,paragraphs,...(rows.length?{rows}:{})};
}
/** A JATS article read into sections of plain paragraphs: the abstract first, then the body's sections, a nested section
 *  under its own title prefixed by its parent's. A table or figure follows the section that holds it, directly or in one
 *  of its paragraphs; one in the floats group at the end comes last. */
export function readJats(doc:Document,pmcid:string):Article{
  const root=doc.documentElement;
  if(!root||root.localName!=='article')throw new Error('Europe PMC sent something that is not an article.');
  const title=plain(root.querySelector('article-meta title-group article-title')?.textContent??'');
  const licence=root.querySelector('permissions license');
  const href=licence?.getAttribute('xlink:href')??licence?.querySelector('ali\\:license_ref, license_ref')?.textContent??undefined;
  const sections:Section[]=[];
  const abstract=root.querySelector('article-meta abstract');
  if(abstract){const ps=[...abstract.querySelectorAll('p')].map(p=>plain(p.textContent??'')).filter(Boolean);if(ps.length)sections.push({title:'Abstract',paragraphs:ps});}
  const floatsOf=(el:Element)=>[...el.children].flatMap(c=>c.localName==='fig'||c.localName==='table-wrap'?[c]
    :c.localName==='p'?[...c.querySelectorAll(FLOATS)]:c.localName==='fig-group'||c.localName==='table-wrap-group'?[...c.querySelectorAll(FLOATS)]:[]);
  const walk=(sec:Element,parent:string)=>{
    const head=plain(kids(sec,'title')[0]?.textContent??''),name=parent&&head?`${parent}: ${head}`:head||parent||'Section';
    const ps=kids(sec,'p').map(own).filter(Boolean);
    if(ps.length)sections.push({title:name,paragraphs:ps});
    sections.push(...floatsOf(sec).map(float));
    for(const s of kids(sec,'sec'))walk(s,name);
  };
  const body=root.querySelector('body');
  if(body){const loose=kids(body,'p').map(own).filter(Boolean);if(loose.length)sections.push({title:'Text',paragraphs:loose});
    sections.push(...floatsOf(body).map(float));
    for(const s of kids(body,'sec'))walk(s,'');}
  const floats=root.querySelector('floats-group');
  if(floats)sections.push(...[...floats.querySelectorAll(FLOATS)].map(float));
  return {pmcid,title,licence:plain(licence?.textContent??'')||'No licence stated in the text Europe PMC sent.',...(href?{licenceUrl:plain(href)}:{}),sections};
}


/** The text Europe PMC sent, parsed and read. */
export const readJatsText=(xml:string,pmcid:string):Article=>readJats(new DOMParser().parseFromString(xml,'application/xml'),pmcid);
