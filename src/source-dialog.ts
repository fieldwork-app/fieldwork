/** DESCRIBE SOURCE: WHERE A TABLE CAME FROM, AND UNDER WHAT LICENCE, SAID BY THE PRACTITIONER (2026-12-13).
 *
 *  Experiment 115's P2: *"The user must know where the data came from and can note that down in an Inspector field."*
 *  Every reader of a step's provenance -- a map's credits, a write-up's references, the study design checklist, and a
 *  ruleset's check of what the table's source must say -- read `params.provenance`, and a table read from a file had no
 *  way to be given one: Tabular data told the practitioner to say it in Describe columns, which has no such field. This
 *  is that field. What a service already said of the table is shown first, and kept where it is not changed here. */
import {openConfigDialog} from './config-dialog.js';
import {KNOWN_OBLIGATIONS,NONE_APPLIES,UNSTATED,normaliseDoi,type InputProvenance} from './input-provenance.js';
import type {Escape} from './types.js';

export interface SourceDraft {what:string; source:string; address:string; licence:string; licenceSource:string; retrieved:string; note:string}

export const sourceDraft=(p:InputProvenance|undefined):SourceDraft=>({what:p?.what??'',source:p?.source??'',
  // A DOI held in another form (doi:…, an address) is shown once as its address (review of PR #50).
  address:p?.citation?.doi?`https://doi.org/${normaliseDoi(p.citation.doi)??p.citation.doi}`:p?.url??'',
  licence:p?.licence&&p.licence!==UNSTATED?p.licence:'',licenceSource:p?.licenceSource??'',retrieved:p?.retrieved??'',note:p?.note??''});

/** The draft as provenance. A DOI typed in any of the forms a reader copies is kept as its doi.org address, and on the
 *  citation where there is one; an empty licence is `unstated`, never a licence to redistribute. */
export function provenanceFromDraft(d:SourceDraft,held:InputProvenance|undefined):InputProvenance{
  const t=(v:string)=>v.trim(),doi=normaliseDoi(t(d.address));
  const out:InputProvenance={...(held??{}),licence:t(d.licence)||UNSTATED};
  const set=<K extends 'what'|'source'|'url'|'licenceSource'|'retrieved'|'note'>(key:K,value:string)=>{
    if(value)out[key]=value;else delete out[key];};
  set('what',t(d.what));set('source',t(d.source));set('url',doi?`https://doi.org/${doi}`:t(d.address));
  set('licenceSource',t(d.licenceSource));set('retrieved',t(d.retrieved));set('note',t(d.note));
  if(out.citation){out.citation={...out.citation};if(doi)out.citation.doi=doi;else delete out.citation.doi;}
  return out;
}

/** One line for the Inspector: what the source is, and its licence. */
export function sourceSaid(p:InputProvenance|undefined):string{
  const doi=normaliseDoi(p?.citation?.doi)??normaliseDoi(p?.url);
  const named=[p?.source||p?.citation?.title||p?.what,doi?`doi:${doi}`:p?.url].filter(Boolean).join(', ');
  const licence=!p||p.licence===UNSTATED?'licence not stated':p.licence===NONE_APPLIES?'no licence applies':`licence ${p.licence}`;
  return named?`${named}; ${licence}.`:p&&p.licence!==UNSTATED?`not stated; ${licence}.`:'not stated.';
}

export function openSourceDialog(step:string,held:InputProvenance|undefined,apply:(p:InputProvenance)=>void,esc:Escape):void{
  const field=(key:keyof SourceDraft,label:string,value:string,hint='',list='')=>
    `<label class="field-label" for="source-${key}">${label}</label>`
    +`<input id="source-${key}" data-source-field="${key}" value="${esc(value)}"${hint?` placeholder="${esc(hint)}"`:''}${list?` list="${list}"`:''}>`;
  openConfigDialog<SourceDraft>({id:'source-dialog',widget:'Describe source',step,draft:sourceDraft(held),
    sections:d=>({settings:
      field('what','What it is',d.what,'Cases by district and week, 2024')
      +field('source','Who published it',d.source,'Ministry of Health, surveillance unit')
      +field('address','DOI or web address',d.address,'10.1234/example or https://…')
      +'<p class="description">A DOI is kept as one, so a reader can resolve it.</p>'
      +field('licence','Licence',d.licence,'CC-BY-4.0','source-licences')
      +`<datalist id="source-licences">${[...new Set([...Object.keys(KNOWN_OBLIGATIONS),NONE_APPLIES])].map(l=>`<option value="${esc(l)}">`).join('')}</datalist>`
      +'<p class="description">Left empty, the licence is not stated. none-applies says that no terms attach.</p>'
      +field('licenceSource','Where the licence is stated',d.licenceSource,'https://…')
      +field('retrieved','Retrieved',d.retrieved,'2026-10-17')
      +field('note','Note',d.note)}),
    wire:(root,d)=>{root.querySelectorAll<HTMLInputElement>('[data-source-field]').forEach(input=>
      input.addEventListener('input',()=>{d[input.dataset.sourceField as keyof SourceDraft]=input.value;}));},
    apply:d=>apply(provenanceFromDraft(d,held))},esc);
}
