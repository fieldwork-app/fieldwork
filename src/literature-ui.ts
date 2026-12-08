/** FIND LITERATURE FOR EACH TERM: its Inspector (experiments 186, 232). The dialog where a person searches is
 *  `literature-config.ts`, loaded when Configure… is first pressed.
 *
 *  The dialog is where the search happens, because a search is a person's act: their identity must be open, each
 *  source's query is shown verbatim before anything is sent, and what came back is kept with who and when. The run
 *  only reads what was kept. Google Scholar and Global Index Medicus are links: Fieldwork does not fetch them. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import type {LiteratureSource} from './literature-query.js';
import type {Answer} from './literature-search.js';
import {SOURCE_NAMES} from './literature-sources.js';

export interface LiteratureKit extends StepKit {
  now:()=>Date;
  /** One request, with the headers given. The dialog is the one caller; a run never reaches a network. */
  fetchJson:(url:string,headers:Record<string,string>)=>Promise<Answer>;
  /** The person searching, from their open identity; undefined when none is open. */
  identity:()=>{name:string;id?:string}|undefined;
  /** The keys the unlocked credentials hold, by source. Empty when they are locked. */
  keys:()=>Partial<Record<LiteratureSource,string>>;
  /** Opens the identity dialog, so a person told to open one can. */
  openIdentity:(then?:()=>void)=>void;
}
export function literatureSentence(n:WorkflowNode<'find_literature_for_terms'>):string{
  const p=n.params,last=p.search?.items?.at(-1);
  const sources=(p.sources??[]).map(s=>SOURCE_NAMES[s]).join(', ')||'no source chosen';
  if(!p.conceptColumn||!p.termColumn)return 'Searches published literature for a table of terms. Choose its concept and term columns in Configure…';
  return `Searches ${sources} for the terms in ${p.termColumn}, grouped by ${p.conceptColumn}. `
    +(last?`Last searched ${last.startedAt.slice(0,16).replace('T',' ')} UTC by ${last.by.name}: ${last.works.length.toLocaleString('en')} works kept`
      +(p.search!.items.length>1?`, ${p.search!.items.length} searches in all.`:'.')
      :'Nothing searched yet.');
}

export const literatureInspector:OwnInspector<'find_literature_for_terms'>={
  markup:(n,kit)=>{
    const k=kit as LiteratureKit,esc=kit.esc,why=k.unfinished(n.id),method=k.method(n.id);
    return kit.section('Label',kit.name('lit-label',n.params.label||k.title('find_literature_for_terms')))
      +kit.section('Inputs',kit.inputs(n,{terms:'Table of search terms'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(literatureSentence(n))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why
        ?`The last run could not compute this step: ${why}`
        :method??'Search in Configure…, then run the workflow. A run reads what the search kept and never searches itself.')}</p>`);
  },
  wire:(n,kit,root)=>{
    // LOADED ON FIRST USE, AND SAID WHEN IT CANNOT BE (PR #13 review): an older tab whose stored files no longer match, or
    // no connection on a first use, leaves the import refused; the Inspector says so rather than nothing happening.
    const button=root.querySelector<HTMLButtonElement>('#configure-step');
    button?.addEventListener('click',()=>{root.querySelector('[data-lit-load-error]')?.remove();
      import('./literature-config.js').then(m=>m.openLiteratureConfig(kit as LiteratureKit,n.id)).catch(()=>{
        const said=document.createElement('p');said.className='standard-result standard-result-warning';said.setAttribute('role','alert');
        said.dataset.litLoadError='';
        said.textContent='Configure… could not be loaded: this tab may be older than the files Fieldwork now has, or the '
          +'connection dropped. Reload the page, then press Configure… again.';
        button.closest('.inspector-actions')?.after(said);});});
  },
};
