/** FIND LITERATURE FOR EACH TERM: its Inspector and the dialog where a person searches (experiments 186, 232).
 *
 *  The dialog is where the search happens, because a search is a person's act: their identity must be open, each
 *  source's query is shown verbatim before anything is sent, and what came back is kept with who and when. The run
 *  only reads what was kept. Google Scholar and Global Index Medicus are links: Fieldwork does not fetch them. */
import type {WorkflowNode} from './types.js';
import type {DataTable} from './data-table.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {openConfigDialog} from './config-dialog.js';
import {checkQuery,translate,toGoogleScholar,toGlobalIndexMedicus,type LiteratureQuery,type LiteratureSource} from './literature-query.js';
import {searchLiterature,termsQuery,SEARCHED_SOURCES,SOURCE_NAMES,type Answer,type LiteratureSearchRun} from './literature-search.js';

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
type Params=WorkflowNode<'find_literature_for_terms'>['params'];

export function literatureQueryOf(p:Params,table:DataTable|undefined):LiteratureQuery|undefined{
  if(!table||!p.conceptColumn||!p.termColumn)return undefined;
  let blocks;try{blocks=termsQuery(table,p.conceptColumn,p.termColumn);}catch{return undefined;}
  return {blocks,...(p.exclude?.length?{exclude:p.exclude}:{}),...(p.years?{years:p.years}:{}),
    ...(p.openAccessOnly?{openAccessOnly:true}:{}),...(p.language?{language:p.language}:{}),...(p.scope?{scope:p.scope}:{})};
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

const tableFor=(kit:LiteratureKit,nodeId:string):DataTable|undefined=>kit.tableOn(nodeId,'terms');

function runSummary(run:LiteratureSearchRun,esc:(v:string)=>string):string{
  return `<p class="standard-sentence">Searched by ${esc(run.by.name)}, ${esc(run.startedAt.slice(0,19).replace('T',' '))} UTC: `
    +`${run.works.length.toLocaleString('en')} works kept.</p><ul class="record-list">`
    +run.sources.map(s=>`<li><span>${esc(SOURCE_NAMES[s.source])}</span><span>`
      +(s.outcome==='answered'?`${s.received.toLocaleString('en')} received of ${s.reported===undefined?'an unstated number':s.reported.toLocaleString('en')}`
        :`<strong>${esc(s.message??s.outcome)}</strong>`)+'</span></li>').join('')+'</ul>';
}

/** THE WORKS THE LAST SEARCH KEPT, to read before applying (2026-11-29: "there is no way to review the retrieved search
 *  results"). One row each: the title, linked to its DOI where it has one, the year, where it appeared, which sources
 *  found it and whether it is open. Matched words, not evidence: the heading says so. */
function worksFound(run:LiteratureSearchRun,esc:(v:string)=>string):string{
  if(!run.works.length)return '<p class="description">No works came back.</p>';
  const doi=(d:string)=>`https://doi.org/${encodeURI(d)}`;
  return `<h4 class="lit-works-heading">The ${run.works.length.toLocaleString('en')} works found</h4>`
    +'<p class="description">Each matched the words searched for. Read one before relying on it.</p>'
    +'<div class="table-scroll lit-works"><table><thead><tr><th scope="col">Title</th><th scope="col">Year</th>'
    +'<th scope="col">Where</th><th scope="col">Found by</th><th scope="col">Open</th></tr></thead><tbody>'
    +run.works.map(w=>'<tr data-lit-work>'
      +`<td>${w.doi?`<a href="${esc(doi(w.doi))}" target="_blank" rel="noopener noreferrer">${esc(w.title)}</a>`:esc(w.title)}`
      +(w.authors?`<div class="muted">${esc(w.authors)}</div>`:'')+'</td>'
      +`<td>${w.year??''}</td><td>${esc(w.venue??'')}</td>`
      +`<td>${esc(w.foundIn.map(s=>SOURCE_NAMES[s]).join(', '))}</td>`
      +`<td>${w.openAccess===undefined?'':w.openAccess?'yes':'no'}</td></tr>`).join('')
    +'</tbody></table></div>';
}

function openLiteratureConfig(kit:LiteratureKit,nodeId:string){
  const workflow=kit.workflow(),esc=kit.esc,node=workflow.nodes.find(x=>x.id===nodeId);
  if(node?.type!=='find_literature_for_terms')return;
  const table=tableFor(kit,nodeId);
  const draft=structuredClone(node.params) as Params;
  const columns=table?[...table.keys,table.valueField].filter(Boolean):[];
  if(!draft.conceptColumn&&columns.length)draft.conceptColumn=columns.find(c=>/concept|topic|block/i.test(c))??columns[0]!;
  if(!draft.termColumn&&columns.length)draft.termColumn=columns.find(c=>/term|keyword|word/i.test(c))??columns[Math.min(1,columns.length-1)]!;
  if(!draft.sources?.length)draft.sources=[...SEARCHED_SOURCES];
  let searching=false,failed='';
  // THE YEARS AS TYPED (PR #12 review, 2026-11-29): "20" was dropped and the search went out with one bound, nothing
  // said. What was typed stays in the box; empty means no bound; anything else blocks Search and Apply until corrected.
  const typed={from:draft.years?.from!==undefined?String(draft.years.from):'',to:draft.years?.to!==undefined?String(draft.years.to):''};
  const badYear=()=>(['from','to'] as const).find(k=>typed[k].trim()&&!/^\d{4}$/.test(typed[k].trim()));

  const select=(id:string,value:string)=>`<select id="${id}">${columns.map(c=>`<option value="${esc(c)}"${c===value?' selected':''}>${esc(c)}</option>`).join('')}</select>`;
  const translations=(q:LiteratureQuery)=>[...draft.sources.map(s=>translate(q,s)),toGoogleScholar(q),toGlobalIndexMedicus(q)];

  openConfigDialog<Params>({
    id:'literature-config',widget:'Find literature for each term',step:node.params.label||kit.title('find_literature_for_terms'),wide:true,draft,
    sections:d=>{
      if(!table)return {message:{tone:'warning' as const,
        text:'Connect the table of search terms and run the workflow once, so this step can read its concepts and terms.'},settings:''};
      const q=literatureQueryOf(d,table);
      const bad=badYear();
      const why=bad?`${bad==='from'?'From':'To'} year "${typed[bad].trim()}" is not a year. Write four digits, or leave it empty for no bound.`
        :q?checkQuery(q):'Choose the concept and term columns.';
      const who=kit.identity(),keys=kit.keys();
      const settings=`<div class="field"><label class="field-label" for="lit-concept">Column naming the concept</label>${select('lit-concept',d.conceptColumn)}</div>`
        +`<div class="field"><label class="field-label" for="lit-term">Column holding the term</label>${select('lit-term',d.termColumn)}`
        +'<p class="description">A work must match every concept, and any one of its terms.</p></div>'
        +`<div class="field"><label class="field-label" for="lit-exclude">Leave out works with these words</label>`
        +`<input id="lit-exclude" value="${esc((d.exclude??[]).join(', '))}" placeholder="separated by commas"></div>`
        +'<div class="field-row">'
        +`<div class="field"><label class="field-label" for="lit-from">From year</label><input id="lit-from" inputmode="numeric" maxlength="4" value="${esc(typed.from)}"${badYear()==='from'?' aria-invalid="true"':''}></div>`
        +`<div class="field"><label class="field-label" for="lit-to">To year</label><input id="lit-to" inputmode="numeric" maxlength="4" value="${esc(typed.to)}"${badYear()==='to'?' aria-invalid="true"':''}></div>`
        +`<div class="field"><label class="field-label" for="lit-language">Language code</label><input id="lit-language" maxlength="3" value="${esc(d.language??'')}" placeholder="en, fr, pt…"></div>`
        +'</div>'
        +`<div class="field"><label class="check"><input type="checkbox" id="lit-open"${d.openAccessOnly?' checked':''}> Open access only</label></div>`
        +`<fieldset class="field"><legend class="field-label">What is searched</legend>`
        +`<label class="check"><input type="radio" name="lit-scope" value="everything"${d.scope!=='title-abstract'?' checked':''}> Full text, where a source holds it</label>`
        +`<label class="check"><input type="radio" name="lit-scope" value="title-abstract"${d.scope==='title-abstract'?' checked':''}> Titles and abstracts only</label></fieldset>`
        +`<fieldset class="field"><legend class="field-label">Searched by Fieldwork</legend>`
        +SEARCHED_SOURCES.map(s=>`<label class="check"><input type="checkbox" data-lit-source="${s}"${d.sources.includes(s)?' checked':''}> ${esc(SOURCE_NAMES[s])}`
          +(s==='europe-pmc'?' <span class="muted">(no key needed)</span>':keys[s]?' <span class="muted">(your key)</span>':' <span class="muted">(no key: a smaller allowance)</span>')+'</label>').join('')
        +'</fieldset>';
      const preview=!q||why?`<p class="notice">${esc(why??'')}</p>`
        :'<p class="description">Each source is sent exactly this. A filter a source lacks is said to apply to the others only.</p>'
          +translations(q).map(t=>{const name=t.source==='google-scholar'?'Google Scholar':t.source==='global-index-medicus'?'Global Index Medicus':SOURCE_NAMES[t.source as LiteratureSource];
            const hand=t.source==='google-scholar'||t.source==='global-index-medicus';
            return `<div class="lit-translation" data-lit-translation="${esc(t.source)}"><h4>${esc(name)}${hand?' (you search it)':''}</h4>`
              +`<pre class="lit-query">${esc(t.query)}</pre>`
              +(hand?`<p><a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Open this search in ${esc(name)}</a></p>`:'')
              +(t.notes.length?`<ul class="lit-notes">${t.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:'')+'</div>';}).join('');
      const runs=d.search?.items??[];
      const act=`<div class="lit-search" data-lit-search>`
        +(who?`<p>Searching as <strong>${esc(who.name)}</strong>. The search is recorded as yours, with the time.</p>`
          :'<p class="notice">Open your identity first: a search is recorded as yours, and is refused without one. '
            +'<button type="button" class="button small" id="lit-open-identity">Open identity</button></p>')
        +`<button type="button" class="button primary" id="lit-search"${!who||!q||why||searching||!d.sources.length?' disabled':''}>`
        +(searching?'Searching…':runs.length?'Search again':'Search')+'</button>'
        +(failed?`<p class="notice" role="alert">${esc(failed)}</p>`:'')
        +(runs.length?runSummary(runs.at(-1)!,esc)+worksFound(runs.at(-1)!,esc)
          +(runs.length>1?`<p class="description">${runs.length-1} earlier search${runs.length===2?' is':'es are'} kept too; a run reads the last.</p>`:'')
          +(runs.at(-1)!.id&&!node.params.search?.items?.some(r=>r.id===runs.at(-1)!.id)?'<p class="notice">Apply keeps this search on the step.</p>':'')
          :'<p class="description">Nothing searched yet. A run reads what a search kept, and never searches itself.</p>')
        +'</div>';
      return {settings,preview,act:{heading:'Search',body:act},...(bad?{message:{tone:'refusal' as const,text:why!},blocked:true}:{})};
    },
    wire:(root,d,redraw)=>{
      const input=(id:string)=>root.querySelector<HTMLInputElement>(`#${id}`);
      root.querySelector<HTMLSelectElement>('#lit-concept')?.addEventListener('change',e=>{d.conceptColumn=(e.target as HTMLSelectElement).value;redraw();});
      root.querySelector<HTMLSelectElement>('#lit-term')?.addEventListener('change',e=>{d.termColumn=(e.target as HTMLSelectElement).value;redraw();});
      input('lit-exclude')?.addEventListener('change',e=>{const words=(e.target as HTMLInputElement).value.split(',').map(w=>w.trim()).filter(Boolean);
        if(words.length)d.exclude=words;else delete d.exclude;redraw();});
      const year=(v:string)=>/^\d{4}$/.test(v.trim())?Number(v.trim()):undefined;
      const setYears=()=>{typed.from=input('lit-from')?.value??'';typed.to=input('lit-to')?.value??'';
        if(badYear()){redraw();return;}
        const from=year(typed.from),to=year(typed.to);
        if(from===undefined&&to===undefined)delete d.years;else d.years={...(from!==undefined?{from}:{}),...(to!==undefined?{to}:{})};redraw();};
      input('lit-from')?.addEventListener('change',setYears);input('lit-to')?.addEventListener('change',setYears);
      input('lit-language')?.addEventListener('change',e=>{const v=(e.target as HTMLInputElement).value.trim().toLowerCase();if(v)d.language=v;else delete d.language;redraw();});
      input('lit-open')?.addEventListener('change',e=>{if((e.target as HTMLInputElement).checked)d.openAccessOnly=true;else delete d.openAccessOnly;redraw();});
      root.querySelectorAll<HTMLInputElement>('input[name="lit-scope"]').forEach(r=>r.addEventListener('change',()=>{
        if(r.value==='title-abstract')d.scope='title-abstract';else delete d.scope;redraw();}));
      root.querySelectorAll<HTMLInputElement>('[data-lit-source]').forEach(c=>c.addEventListener('change',()=>{
        const s=c.dataset.litSource as LiteratureSource;
        d.sources=c.checked?SEARCHED_SOURCES.filter(x=>x===s||d.sources.includes(x)):d.sources.filter(x=>x!==s);redraw();}));
      // DRAWN AGAIN WHEN THE IDENTITY DIALOG CLOSES (PR #12 review), so Search is ready without touching a setting.
      root.querySelector<HTMLButtonElement>('#lit-open-identity')?.addEventListener('click',()=>kit.openIdentity(redraw));
      root.querySelector<HTMLButtonElement>('#lit-search')?.addEventListener('click',async()=>{
        const q=literatureQueryOf(d,table);if(!q)return;
        searching=true;failed='';redraw();
        try{
          const run=await searchLiterature({query:q,sources:d.sources,by:kit.identity(),fetchJson:kit.fetchJson,keys:kit.keys(),now:kit.now});
          d.search={items:[...(d.search?.items??[]),run]};
        }catch(e){failed=e instanceof Error?e.message:String(e);}
        searching=false;redraw();
      });
    },
    apply:d=>kit.change(w=>{
      const params=(w.nodes.find(x=>x.id===nodeId) as WorkflowNode<'find_literature_for_terms'>).params;
      params.conceptColumn=d.conceptColumn;params.termColumn=d.termColumn;params.sources=d.sources;
      for(const key of ['exclude','years','openAccessOnly','language','scope'] as const){
        if(d[key]===undefined)delete params[key];else (params as Record<string,unknown>)[key]=d[key];}
      if(d.search)params.search=d.search;
    }),
  },esc);
}

export const literatureInspector:OwnInspector<'find_literature_for_terms'>={
  markup:(n,kit)=>{
    const k=kit as LiteratureKit,esc=kit.esc,why=k.unfinished(n.id),method=k.method(n.id);
    return kit.section('Name',kit.name('lit-label',n.params.label||k.title('find_literature_for_terms')))
      +kit.section('Inputs',kit.inputs(n,{terms:'Table of search terms'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(literatureSentence(n))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why
        ?`The last run could not compute this step: ${why}`
        :method??'Search in Configure…, then run the workflow. A run reads what the search kept and never searches itself.')}</p>`);
  },
  wire:(n,kit,root)=>{
    root.querySelector<HTMLButtonElement>('#configure-step')?.addEventListener('click',()=>openLiteratureConfig(kit as LiteratureKit,n.id));
  },
};
