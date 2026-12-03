/** A JATS ARTICLE READ INTO SECTIONS (experiment 240), in the page, by its DOM parser. Kept apart from full-text.ts, whose
 *  types the appraisal carries and a worker's type check therefore reads. */
import {plain,type Article,type Section} from './full-text.js';

const kids=(el:Element,name:string)=>[...el.children].filter(c=>c.localName===name);
/** A JATS article read into sections of plain paragraphs: the abstract first, then the body's sections, a nested section
 *  under its own title prefixed by its parent's. Tables and figures are left out of this first reading; their captions,
 *  being paragraphs inside them, are left out too. */
export function readJats(doc:Document,pmcid:string):Article{
  const root=doc.documentElement;
  if(!root||root.localName!=='article')throw new Error('Europe PMC sent something that is not an article.');
  const title=plain(root.querySelector('article-meta title-group article-title')?.textContent??'');
  const licence=root.querySelector('permissions license');
  const href=licence?.getAttribute('xlink:href')??licence?.querySelector('ali\\:license_ref, license_ref')?.textContent??undefined;
  const sections:Section[]=[];
  const abstract=root.querySelector('article-meta abstract');
  if(abstract){const ps=[...abstract.querySelectorAll('p')].map(p=>plain(p.textContent??'')).filter(Boolean);if(ps.length)sections.push({title:'Abstract',paragraphs:ps});}
  const walk=(sec:Element,parent:string)=>{
    const head=plain(kids(sec,'title')[0]?.textContent??''),name=parent&&head?`${parent}: ${head}`:head||parent||'Section';
    const ps=kids(sec,'p').map(p=>plain(p.textContent??'')).filter(Boolean);
    if(ps.length)sections.push({title:name,paragraphs:ps});
    for(const s of kids(sec,'sec'))walk(s,name);
  };
  const body=root.querySelector('body');
  if(body){const loose=kids(body,'p').map(p=>plain(p.textContent??'')).filter(Boolean);if(loose.length)sections.push({title:'Text',paragraphs:loose});
    for(const s of kids(body,'sec'))walk(s,'');}
  return {pmcid,title,licence:plain(licence?.textContent??'')||'No licence stated in the text Europe PMC sent.',...(href?{licenceUrl:plain(href)}:{}),sections};
}


/** The text Europe PMC sent, parsed and read. */
export const readJatsText=(xml:string,pmcid:string):Article=>readJats(new DOMParser().parseFromString(xml,'application/xml'),pmcid);
