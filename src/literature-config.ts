/** FIND LITERATURE FOR EACH TERM: the dialog where a person searches (experiments 186, 232).
 *
 *  LOADED ON FIRST USE (2026-11-29): the query translators, the search and this dialog are a chunk of their own, imported
 *  when Configure… is first pressed, so a project that never searches does not hold them. The build stores every chunk
 *  for offline use, so this loads without a connection too (experiment 215, "loaded when used" is about memory). */
import type {WorkflowNode} from './types.js';
import type {DataTable} from './data-table.js';
import {openConfigDialog} from './config-dialog.js';
import {checkQuery,translate,toGoogleScholar,toGlobalIndexMedicus,toHandSearch,COCHRANE,type LiteratureQuery,type LiteratureSource} from './literature-query.js';
/** The searches a person runs, by name. */
const HAND_NAMES={'google-scholar':'Google Scholar','global-index-medicus':'Global Index Medicus',scielo:'SciELO',lilacs:'LILACS','cochrane-library':'Cochrane Library'} as const;
import {searchLiterature,worksJsonl,termsQuery,readCrossref,normalDoi,SEARCHED_SOURCES,SOURCE_NAMES,HAND_SOURCES,CROSSREF_WORKS,type LiteratureSearchRun,type Work} from './literature-search.js';
import type {LiteratureKit} from './literature-ui.js';

type Params=WorkflowNode<'find_literature_for_terms'>['params'];

export function literatureQueryOf(p:Params,table:DataTable|undefined):LiteratureQuery|undefined{
  if(!table||!p.conceptColumn||!p.termColumn)return undefined;
  let blocks;try{blocks=termsQuery(table,p.conceptColumn,p.termColumn,p.meshColumn||undefined);}catch{return undefined;}
  return {blocks,...(p.exclude?.length?{exclude:p.exclude}:{}),...(p.years?{years:p.years}:{}),
    ...(p.openAccessOnly?{openAccessOnly:true}:{}),...(p.language?{language:p.language}:{}),...(p.scope?{scope:p.scope}:{}),
    ...(p.cochraneOnly?{journal:{...COCHRANE}}:{}),...(p.preprints==='exclude'?{preprints:'exclude' as const}:{})};
}

const tableFor=(kit:LiteratureKit,nodeId:string):DataTable|undefined=>kit.tableOn(nodeId,'terms');

function runSummary(run:LiteratureSearchRun,esc:(v:string)=>string):string{
  return `<p class="standard-sentence">Searched by ${esc(run.by.name)}, ${esc(run.startedAt.slice(0,19).replace('T',' '))} UTC: `
    +`${run.works.length.toLocaleString('en')} works kept.</p><ul class="record-list">`
    +run.sources.map(s=>`<li><span>${esc(SOURCE_NAMES[s.source])}</span><span>`
      +(s.outcome==='answered'?`${Number(s.received).toLocaleString('en')} received of ${s.reported===undefined?'an unstated number':Number(s.reported).toLocaleString('en')}`
        +(s.stopped?`. <strong>${esc(s.stopped)}</strong>`:'')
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
      +`<td>${(t=>w.doi?`<a href="${esc(doi(w.doi))}" target="_blank" rel="noopener noreferrer">${t}</a>`:t)(w.title?esc(w.title):'<em>No title given</em>')}`
      +(w.authors?`<div class="muted">${esc(w.authors)}</div>`:'')+'</td>'
      // A SAVED SEARCH COMES BACK FROM A WORKFLOW ANYONE MAY SHARE (PR #13 review): a year is drawn only when it is one.
      +`<td>${typeof w.year==='number'&&Number.isFinite(w.year)?String(w.year):''}</td><td>${esc(w.venue??'')}</td>`
      +`<td>${esc((Array.isArray(w.foundIn)?w.foundIn:[]).map(s=>SOURCE_NAMES[s]??String(s)).join(', '))}</td>`
      +`<td>${w.openAccess===undefined?'':w.openAccess?'yes':'no'}</td></tr>`).join('')
    +'</tbody></table></div>';
}

export function openLiteratureConfig(kit:LiteratureKit,nodeId:string){
  const workflow=kit.workflow(),esc=kit.esc,node=workflow.nodes.find(x=>x.id===nodeId);
  if(node?.type!=='find_literature_for_terms')return;
  const table=tableFor(kit,nodeId);
  const draft=structuredClone(node.params) as Params;
  const columns=table?[...table.keys,table.valueField].filter(Boolean):[];
  if(!draft.conceptColumn&&columns.length)draft.conceptColumn=columns.find(c=>/concept|topic|block/i.test(c))??columns[0]!;
  if(!draft.termColumn&&columns.length)draft.termColumn=columns.find(c=>/term|keyword|word/i.test(c))??columns[Math.min(1,columns.length-1)]!;
  if(!draft.sources?.length)draft.sources=[...SEARCHED_SOURCES];
  let searching=false,failed='';
  // EVERY PAGE, SAID AS IT COMES (2026-11-30): how many works each source has given, and a Stop that keeps them.
  let stopper:AbortController|undefined;const heard=new Map<string,{received:number;reported?:number}>();
  const heardText=()=>[...heard].map(([source,p])=>`${SOURCE_NAMES[source as keyof typeof SOURCE_NAMES]}: ${Number(p.received).toLocaleString('en')}`
    +` of ${p.reported===undefined?'an unstated number':Number(p.reported).toLocaleString('en')} works`).join(' · ')||'Asking…';
  // A WORK FOUND BY HAND, BY ITS DOI (2026-11-30): typed, looked up in Crossref, shown, then added by the person.
  let doiTyped='',doiVia:string=HAND_SOURCES[0],looked:Work|undefined,lookFailed='',looking=false;
  // THE YEARS AS TYPED (PR #12 review, 2026-11-29): "20" was dropped and the search went out with one bound, nothing
  // said. What was typed stays in the box; empty means no bound; anything else blocks Search and Apply until corrected.
  const typed={from:draft.years?.from!==undefined?String(draft.years.from):'',to:draft.years?.to!==undefined?String(draft.years.to):''};
  const badYear=()=>(['from','to'] as const).find(k=>typed[k].trim()&&!/^\d{4}$/.test(typed[k].trim()));

  const select=(id:string,value:string)=>`<select id="${id}">${columns.map(c=>`<option value="${esc(c)}"${c===value?' selected':''}>${esc(c)}</option>`).join('')}</select>`;
  const translations=(q:LiteratureQuery)=>[...draft.sources.map(s=>translate(q,s)),toGoogleScholar(q),toGlobalIndexMedicus(q),
    toHandSearch(q,'scielo'),toHandSearch(q,'lilacs'),toHandSearch(q,'cochrane-library')];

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
        +`<div class="field"><label class="field-label" for="lit-mesh">Column holding the MeSH heading</label>`
        +`<select id="lit-mesh"><option value=""${!d.meshColumn?' selected':''}>None: free text only</option>${columns.map(c=>`<option value="${esc(c)}"${c===d.meshColumn?' selected':''}>${esc(c)}</option>`).join('')}</select>`
        +'<p class="description">Searched beside the free text in PubMed, PubMed Central and Europe PMC. Map terms to vocabulary can add it.</p></div>'
        +`<div class="field"><label class="field-label" for="lit-exclude">Leave out works with these words</label>`
        +`<input id="lit-exclude" value="${esc((d.exclude??[]).join(', '))}" placeholder="separated by commas"></div>`
        +'<div class="field-row">'
        +`<div class="field"><label class="field-label" for="lit-from">From year</label><input id="lit-from" inputmode="numeric" maxlength="4" value="${esc(typed.from)}"${badYear()==='from'?' aria-invalid="true"':''}></div>`
        +`<div class="field"><label class="field-label" for="lit-to">To year</label><input id="lit-to" inputmode="numeric" maxlength="4" value="${esc(typed.to)}"${badYear()==='to'?' aria-invalid="true"':''}></div>`
        +`<div class="field"><label class="field-label" for="lit-language">Language code</label><input id="lit-language" maxlength="3" value="${esc(d.language??'')}" placeholder="en, fr, pt…"></div>`
        +'</div>'
        +`<div class="field"><label class="check"><input type="checkbox" id="lit-open"${d.openAccessOnly?' checked':''}> Open access only</label>`
        +`<label class="check"><input type="checkbox" id="lit-cochrane"${d.cochraneOnly?' checked':''}> Cochrane systematic reviews only</label>`
        +`<label class="check"><input type="checkbox" id="lit-preprints"${d.preprints==='exclude'?' checked':''}> Leave out preprints (medRxiv, bioRxiv and others)</label></div>`
        +`<fieldset class="field"><legend class="field-label">What is searched</legend>`
        +`<label class="check"><input type="radio" name="lit-scope" value="everything"${d.scope!=='title-abstract'?' checked':''}> Full text, where a source holds it</label>`
        +`<label class="check"><input type="radio" name="lit-scope" value="title-abstract"${d.scope==='title-abstract'?' checked':''}> Titles and abstracts only</label></fieldset>`
        +`<fieldset class="field"><legend class="field-label">Searched by Fieldwork</legend>`
        +SEARCHED_SOURCES.map(s=>`<label class="check"><input type="checkbox" data-lit-source="${s}"${d.sources.includes(s)?' checked':''}> ${esc(SOURCE_NAMES[s])}`
          +(s==='europe-pmc'?' <span class="muted">(no key needed)</span>':keys[s]?` <span class="muted">(your ${s==='openalex'?'OpenAlex':'NCBI'} key)</span>`
            :s==='openalex'?' <span class="muted">(no key: a smaller allowance)</span>':' <span class="muted">(no key: slower)</span>')+'</label>').join('')
        +'</fieldset>';
      const preview=!q||why?`<p class="notice">${esc(why??'')}</p>`
        :'<p class="description">Each source is sent exactly this. A filter a source lacks is said to apply to the others only.</p>'
          +translations(q).map(t=>{const name=HAND_NAMES[t.source as keyof typeof HAND_NAMES]??SOURCE_NAMES[t.source as LiteratureSource];
            const hand=t.source in HAND_NAMES;
            return `<div class="lit-translation" data-lit-translation="${esc(t.source)}"><h4>${esc(name)}${hand?' (you search it)':''}</h4>`
              +`<pre class="lit-query">${esc(t.query)}</pre>`
              +(hand?`<p><a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Open this search in ${esc(name)}</a></p>`:'')
              +(t.notes.length?`<ul class="lit-notes">${t.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:'')+'</div>';}).join('');
      const runs=d.search?.items??[];
      const handAdd=(run:LiteratureSearchRun)=>{const added=d.search?.added??[];
        return '<div class="lit-hand" data-lit-hand><h4>Add a work you found by hand</h4>'
          +'<p class="description">From SciELO, LILACS, the Cochrane Library or anywhere else: its DOI, looked up in Crossref '
          +'and shown before it is added. It is recorded as yours, with the time and where you found it.</p>'
          +'<div class="field-row">'
          +`<div class="field"><label class="field-label" for="lit-doi">DOI</label><input id="lit-doi" value="${esc(doiTyped)}" placeholder="10.1590/…"></div>`
          +`<div class="field"><label class="field-label" for="lit-doi-via">Found in</label><select id="lit-doi-via">`
          +HAND_SOURCES.map(v=>`<option value="${esc(v)}"${v===doiVia?' selected':''}>${esc(v)}</option>`).join('')+'</select></div></div>'
          +`<button type="button" class="button" id="lit-doi-look"${looking?' disabled':''}>${looking?'Looking up…':'Look up'}</button>`
          +(lookFailed?`<p class="notice notice-warning" role="alert">${esc(lookFailed)}</p>`:'')
          +(looked?`<p data-lit-looked>Crossref says: <strong>${esc(looked.title)}</strong>${looked.authors?`, ${esc(looked.authors)}`:''}`
            +`${looked.year?`, ${looked.year}`:''}${looked.venue?`, ${esc(looked.venue)}`:''}.</p>`
            +`<button type="button" class="button primary" id="lit-doi-add"${kit.identity()?'':' disabled'}>Add this work</button>`:'')
          +(added.length?'<ul class="lit-added">'+added.map(a=>`<li data-lit-added><a href="https://doi.org/${esc(encodeURI(a.work.doi??''))}" target="_blank" rel="noopener noreferrer">${esc(a.work.title)}</a> · `
            +`${esc(a.via)}, added by ${esc(a.by.name)}${run.works.some(w=>w.key===a.work.key)?' (the search found it too)':''}</li>`).join('')+'</ul>':'')
          +'</div>';};
      const act=`<div class="lit-search" data-lit-search>`
        +(who?`<p>Searching as <strong>${esc(who.name)}</strong>. The search is recorded as yours, with the time.</p>`
          :'<p class="notice">Open your identity first: a search is recorded as yours, and is refused without one. '
            +'<button type="button" class="button small" id="lit-open-identity">Open identity</button></p>')
        +`<button type="button" class="button primary" id="lit-search"${!who||!q||why||searching||!d.sources.length?' disabled':''}>`
        +(searching?'Searching…':runs.length?'Search again':'Search')+'</button>'
        +(searching?` <button type="button" class="button" id="lit-stop">Stop</button><p class="description" id="lit-progress" role="status">${esc(heardText())}</p>`:'')
        +(failed?`<p class="notice" role="alert">${esc(failed)}</p>`:'')
        +(runs.length?runSummary(runs.at(-1)!,esc)
          +(runs.at(-1)!.works.length?'<p><button type="button" class="button small" id="lit-jsonl">Save the works as JSON lines</button> '
            +'Every work, one a line, with its authors, their ORCID iDs, institutions and countries, as each source gave them.</p>':'')
          +worksFound(runs.at(-1)!,esc)+handAdd(runs.at(-1)!)
          +(runs.length>1?`<p class="description">${runs.length-1} earlier search${runs.length===2?' is':'es are'} kept too; a run reads the last.</p>`:'')
          +(runs.at(-1)!.id&&!node.params.search?.items?.some(r=>r.id===runs.at(-1)!.id)?'<p class="notice">Apply keeps this search on the step.</p>':'')
          :'<p class="description">Nothing searched yet. A run reads what a search kept, and never searches itself.</p>')
        +'</div>';
      return {settings,preview,act:{heading:'Search',body:act},...(bad?{message:{tone:'refusal' as const,text:why!},blocked:true}:{})};
    },
    wire:(root,d,redraw)=>{
      const input=(id:string)=>root.querySelector<HTMLInputElement>(`#${id}`);
      root.querySelector<HTMLSelectElement>('#lit-concept')?.addEventListener('change',e=>{d.conceptColumn=(e.target as HTMLSelectElement).value;redraw();});
      root.querySelector<HTMLSelectElement>('#lit-mesh')?.addEventListener('change',e=>{const v=(e.target as HTMLSelectElement).value;if(v)d.meshColumn=v;else delete d.meshColumn;redraw();});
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
      input('lit-cochrane')?.addEventListener('change',e=>{if((e.target as HTMLInputElement).checked)d.cochraneOnly=true;else delete d.cochraneOnly;redraw();});
      input('lit-preprints')?.addEventListener('change',e=>{if((e.target as HTMLInputElement).checked)d.preprints='exclude';else delete d.preprints;redraw();});
      root.querySelectorAll<HTMLInputElement>('input[name="lit-scope"]').forEach(r=>r.addEventListener('change',()=>{
        if(r.value==='title-abstract')d.scope='title-abstract';else delete d.scope;redraw();}));
      root.querySelectorAll<HTMLInputElement>('[data-lit-source]').forEach(c=>c.addEventListener('change',()=>{
        const s=c.dataset.litSource as LiteratureSource;
        d.sources=c.checked?SEARCHED_SOURCES.filter(x=>x===s||d.sources.includes(x)):d.sources.filter(x=>x!==s);redraw();}));
      // DRAWN AGAIN WHEN THE IDENTITY DIALOG CLOSES (PR #12 review), so Search is ready without touching a setting.
      root.querySelector<HTMLButtonElement>('#lit-open-identity')?.addEventListener('click',()=>kit.openIdentity(redraw));
      input('lit-doi')?.addEventListener('input',e=>{doiTyped=(e.target as HTMLInputElement).value;});
      root.querySelector<HTMLSelectElement>('#lit-doi-via')?.addEventListener('change',e=>{doiVia=(e.target as HTMLSelectElement).value;});
      root.querySelector<HTMLButtonElement>('#lit-doi-look')?.addEventListener('click',async()=>{
        const doi=normalDoi(doiTyped);looked=undefined;
        if(!doi){lookFailed=`"${doiTyped.trim()}" is not a DOI: it starts 10. and has a slash, such as 10.1590/0074-02760150048.`;redraw();return;}
        const known=[...(d.search?.items.at(-1)?.works??[]),...(d.search?.added??[]).map(a=>a.work)].find(w=>w.key===doi);
        if(known){lookFailed=`${doi} is already among the works: ${known.title}.`;redraw();return;}
        looking=true;lookFailed='';redraw();
        try{const answer=await kit.fetchJson(CROSSREF_WORKS+encodeURIComponent(doi),{});
          if(answer.status===404)lookFailed=`Crossref does not know ${doi}. Check it against the work's own page.`;
          else if(answer.status<200||answer.status>=300)lookFailed=`Crossref answered ${answer.status}; try again in a moment.`;
          else{looked=readCrossref(answer.body);if(!looked)lookFailed='Crossref answered, but not with a work.';}
        }catch(e){lookFailed=`Crossref could not be reached: ${e instanceof Error?e.message:String(e)}`;}
        looking=false;redraw();
      });
      root.querySelector<HTMLButtonElement>('#lit-jsonl')?.addEventListener('click',()=>{
        const run=d.search?.items?.at(-1);if(!run)return;
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([worksJsonl(run,d.search?.added??[])],{type:'application/jsonl'}));
        a.download=`${(node.params.label||'literature').replace(/[^\w.-]+/g,'-')}-works-${run.startedAt.slice(0,10)}.jsonl`;
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10_000);
      });
      root.querySelector<HTMLButtonElement>('#lit-doi-add')?.addEventListener('click',()=>{
        const who=kit.identity();if(!looked||!who||!d.search)return;
        d.search={...d.search,added:[...(d.search.added??[]),{work:looked,by:{name:who.name,...(who.id?{id:who.id}:{})},at:kit.now().toISOString(),via:doiVia}]};
        looked=undefined;doiTyped='';redraw();
      });
      root.querySelector<HTMLButtonElement>('#lit-search')?.addEventListener('click',async()=>{
        const q=literatureQueryOf(d,table);if(!q)return;
        searching=true;failed='';heard.clear();stopper=new AbortController();redraw();
        try{
          const run=await searchLiterature({query:q,sources:d.sources,by:kit.identity(),fetchJson:kit.fetchJson,keys:kit.keys(),now:kit.now,
            signal:stopper.signal,onProgress:p=>{heard.set(p.source,p);const el=root.querySelector('#lit-progress');if(el)el.textContent=heardText();}});
          d.search={...d.search,items:[...(d.search?.items??[]),run]};
        }catch(e){failed=e instanceof Error?e.message:String(e);}
        searching=false;stopper=undefined;redraw();
      });
      root.querySelector<HTMLButtonElement>('#lit-stop')?.addEventListener('click',e=>{stopper?.abort();
        (e.currentTarget as HTMLButtonElement).disabled=true;(e.currentTarget as HTMLButtonElement).textContent='Stopping after this page…';});
    },
    apply:d=>kit.change(w=>{
      const params=(w.nodes.find(x=>x.id===nodeId) as WorkflowNode<'find_literature_for_terms'>).params;
      params.conceptColumn=d.conceptColumn;params.termColumn=d.termColumn;if(d.meshColumn)params.meshColumn=d.meshColumn;else delete params.meshColumn;params.sources=d.sources;
      for(const key of ['exclude','years','openAccessOnly','language','scope','cochraneOnly','preprints'] as const){
        if(d[key]===undefined)delete params[key];else (params as Record<string,unknown>)[key]=d[key];}
      if(d.search)params.search=d.search;
    }),
  },esc);
}
