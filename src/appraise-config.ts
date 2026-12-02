/** APPRAISE WORKS: the dialog where a person reads and decides (experiment 232), full screen, loaded when Configure… is
 *  first pressed. Left, the works, by where they stand; right, the one chosen: what its sources said of it, its DOI to
 *  open, its abstract where one was kept, and a decision at each stage with the criteria it meets or fails. A decision is
 *  kept with the open identity's name and the time; a changed one is added after the earlier, which stays. */
import type {WorkflowNode} from './types.js';
import {openConfigDialog} from './config-dialog.js';
import {CRITERIA,CRITERION_NAMES,STAGE_NAMES,decide,inForce,prismaCounts,standing,worksOf,type Criterion,type Stage,type Standing} from './appraise-works.js';
import type {AppraiseKit} from './appraise-ui.js';

type Params=WorkflowNode<'appraise_works'>['params'];
const PAGE=50;
const FILTERS:(Standing|'all')[]=['all','not screened','awaiting full text','not retrieved','included','excluded at title and abstract','excluded at full text'];

export function openAppraiseConfig(kit:AppraiseKit,nodeId:string){
  const workflow=kit.workflow(),esc=kit.esc,node=workflow.nodes.find(x=>x.id===nodeId);
  if(node?.type!=='appraise_works')return;
  const table=kit.tableOn(nodeId,'works');
  const whole:Map<string,import('./literature-search.js').Work>=table?worksOf(table):new Map();
  const rows=table?.rows??[];
  const draft=structuredClone(node.params) as Params;
  let chosen=rows[0]?String(rows[0].key.work??''):'',filter:Standing|'all'='all',typed='',shown=PAGE,refused='';
  const picks:Record<Stage,{reasons:Set<Criterion>;words:string}>={'title-abstract':{reasons:new Set(),words:''},'full-text':{reasons:new Set(),words:''}};
  const text=(v:unknown)=>v===undefined||v===null?'':String(v);

  const listed=(d:Params)=>{const decisions=d.appraisal?.decisions??[],needle=typed.trim().toLowerCase();
    return rows.filter(r=>{const k=text(r.key.work);
      return (filter==='all'||standing(decisions,k)===filter)&&(!needle||text(r.key.title).toLowerCase().includes(needle)||k.toLowerCase().includes(needle));});};

  const stageBox=(d:Params,work:string,stage:Stage,who:boolean)=>{
    const decisions=d.appraisal?.decisions??[],now=inForce(decisions,work,stage),history=decisions.filter(x=>x.work===work&&x.stage===stage);
    const open=stage==='title-abstract'||inForce(decisions,work,'title-abstract')?.decision==='include';
    const pick=picks[stage],off=!open||!who?' disabled':'';
    return `<fieldset class="appraise-stage" data-appraise-stage="${stage}"${open?'':' aria-disabled="true"'}><legend>${STAGE_NAMES[stage]}</legend>`
      +`<p data-appraise-in-force>${now?`<strong>${now.decision==='include'?'Included':now.decision==='not-retrieved'?'Not retrieved':'Excluded'}</strong> by ${esc(now.by.name)}, ${esc(now.at.slice(0,16).replace('T',' '))} UTC`
        +(now.reasons.length||now.words?`: ${esc([...now.reasons.map(r=>CRITERION_NAMES[r]??r),...(now.words?[now.words]:[])].join('; '))}`:'')
        :open?'Not decided.':'Read in full only once it is included on its title and abstract.'}</p>`
      +(open?`<div class="appraise-criteria" role="group" aria-label="Criteria, ${STAGE_NAMES[stage]}">`
        +CRITERIA.map(([c,name])=>`<label><input type="checkbox" data-criterion="${c}" data-stage="${stage}"${pick.reasons.has(c)?' checked':''}${off}> ${esc(name)}</label>`).join('')+'</div>'
        +`<label class="field-label" for="appraise-words-${stage}">In your own words</label>`
        +`<textarea id="appraise-words-${stage}" data-stage="${stage}"${off}>${esc(pick.words)}</textarea>`
        +'<div class="inspector-actions">'
        +`<button class="button" data-decide="include" data-stage="${stage}"${off}>Include</button>`
        +`<button class="button" data-decide="exclude" data-stage="${stage}"${off}>Exclude</button>`
        // NOT RETRIEVED, at full text only: sought and not had, counted apart as PRISMA 2020 counts it, never as excluded.
        +(stage==='full-text'?`<button class="button" data-decide="not-retrieved" data-stage="${stage}"${off}>Not retrieved</button>`:'')+'</div>':'')
      +(history.length>1?'<ol class="appraise-history">'+history.map(h=>`<li>${h.decision==='include'?'Included':h.decision==='not-retrieved'?'Not retrieved':'Excluded'} by ${esc(h.by.name)}, `
        +`${esc(h.at.slice(0,16).replace('T',' '))} UTC${h===now?' (in force)':''}</li>`).join('')+'</ol>':'')
      +'</fieldset>';
  };

  const workPane=(d:Params,who:boolean)=>{
    const row=rows.find(r=>text(r.key.work)===chosen);
    if(!row)return '<p class="description">Choose a work on the left.</p>';
    const w=whole.get(chosen),doi=text(row.key.doi);
    const authors=w?.authorships?.length?`${w.authorships.slice(0,3).map(a=>a.name).join(', ')}${w.authorships.length>3?`, and ${w.authorships.length-3} more`:''}`:text(row.key.authors);
    return `<h4>${esc(text(row.key.title))}</h4>`
      +`<p class="muted">${esc(authors)}</p>`
      +`<p>${esc([text(row.key.journal)||text(row.key.venue),text(row.key.issn)?`ISSN ${text(row.key.issn)}`:'',text(row.key.year)].filter(Boolean).join(' · '))}</p>`
      +(doi?`<p><a href="https://doi.org/${encodeURI(doi)}" target="_blank" rel="noopener noreferrer" data-appraise-doi>Open https://doi.org/${esc(doi)}</a>`
        +` <span class="muted">to read it and find whether its full text can be reached.</span></p>`:'<p class="muted">No DOI: find it by its title.</p>')
      +`<p class="muted">Open access: ${esc(text(row.key.open_access)||'not stated')}${text(row.key.open_access_detail)?` (${esc(text(row.key.open_access_detail))})`:''}.</p>`
      +(w?.abstract?`<h5>Abstract, as the source sent it</h5><p class="appraise-abstract" data-appraise-abstract>${esc(w.abstract)}</p>`
        :'<p class="muted" data-appraise-abstract>No abstract was kept from the search: read it at the DOI.</p>')
      +stageBox(d,chosen,'title-abstract',who)+stageBox(d,chosen,'full-text',who);
  };

  openConfigDialog<Params>({
    id:'appraise-config',widget:'Appraise works',step:node.params.label||kit.title('appraise_works'),fullScreen:true,draft,
    sections:d=>{
      if(!table||!table.keys.includes('work'))return {message:{tone:'warning' as const,
        text:'Connect a table of works, as Find literature for each term gives, and run the workflow once, so this step can read them.'},settings:''};
      const who=kit.identity(),decisions=d.appraisal?.decisions??[];
      const c=prismaCounts(decisions,rows.map(r=>text(r.key.work)));
      const list=listed(d);
      const settings=(who?`<p class="standard-sentence">Deciding as <strong>${esc(who.name)}</strong>. Each decision is kept with your name and the time.</p>`
          :'<p class="standard-sentence" data-appraise-identity><strong>Open your identity first:</strong> a decision is a person’s, and is kept with their name. '
            +'<button class="button" id="appraise-open-identity">Open identity</button></p>')
        +`<p class="standard-sentence" data-appraise-counts>${c.works.toLocaleString('en')} works: ${c.screened.toLocaleString('en')} screened, `
          +`${c.excludedTitleAbstract.toLocaleString('en')} excluded on title and abstract, ${c.assessedFullText.toLocaleString('en')} read in full, `
          +`${c.excludedFullText.toLocaleString('en')} excluded there, ${c.included.toLocaleString('en')} included; ${c.notScreened.toLocaleString('en')} not yet screened.</p>`
        +`<label class="checkbox-row"><input type="checkbox" id="appraise-included-only"${d.includedOnly?' checked':''}> Give the included works only</label>`
        +(refused?`<div class="config-message config-message-warning" role="alert"><p>${esc(refused)}</p></div>`:'')
        +'<div class="field-row">'
        +`<div class="field"><label class="field-label" for="appraise-filter">Show</label><select id="appraise-filter">`
          +FILTERS.map(f=>`<option value="${f}"${f===filter?' selected':''}>${f==='all'?'every work':esc(f)}</option>`).join('')+'</select></div>'
        +`<div class="field"><label class="field-label" for="appraise-find">Find by title or DOI</label><input id="appraise-find" value="${esc(typed)}"></div></div>`
        +'<div class="appraise">'
        +`<div class="appraise-list" role="list" aria-label="Works">`+list.slice(0,shown).map(r=>{const k=text(r.key.work);
            return `<button role="listitem" data-appraise-work="${esc(k)}" aria-current="${k===chosen}">${esc(text(r.key.title))}`
              +`<div class="muted">${esc([text(r.key.year),text(r.key.journal)||text(r.key.venue),standing(decisions,k)].filter(Boolean).join(' · '))}</div></button>`;}).join('')
          +(list.length>shown?`<button id="appraise-more">Show ${Math.min(PAGE,list.length-shown)} more of ${(list.length-shown).toLocaleString('en')}</button>`:'')
          +(list.length?'':'<p class="description" style="padding:10px">No work here.</p>')+'</div>'
        +`<div class="appraise-work" data-appraise-chosen="${esc(chosen)}">${workPane(d,!!who)}</div></div>`;
      return {settings};
    },
    wire:(root,d,redraw)=>{
      root.querySelector('#appraise-open-identity')?.addEventListener('click',()=>kit.openIdentity(redraw));
      root.querySelector<HTMLInputElement>('#appraise-included-only')?.addEventListener('change',e=>{
        if((e.target as HTMLInputElement).checked)d.includedOnly=true;else delete d.includedOnly;redraw();});
      root.querySelector<HTMLSelectElement>('#appraise-filter')?.addEventListener('change',e=>{filter=(e.target as HTMLSelectElement).value as Standing|'all';shown=PAGE;redraw();});
      root.querySelector<HTMLInputElement>('#appraise-find')?.addEventListener('change',e=>{typed=(e.target as HTMLInputElement).value;shown=PAGE;redraw();});
      root.querySelector('#appraise-more')?.addEventListener('click',()=>{shown+=PAGE;redraw();});
      root.querySelectorAll<HTMLButtonElement>('[data-appraise-work]').forEach(b=>b.addEventListener('click',()=>{
        chosen=b.dataset.appraiseWork??'';refused='';for(const p of Object.values(picks)){p.reasons.clear();p.words='';}redraw();}));
      root.querySelectorAll<HTMLInputElement>('input[data-criterion]').forEach(i=>i.addEventListener('change',()=>{
        const set=picks[i.dataset.stage as Stage].reasons,c=i.dataset.criterion as Criterion;if(i.checked)set.add(c);else set.delete(c);}));
      root.querySelectorAll<HTMLTextAreaElement>('textarea[data-stage]').forEach(t=>t.addEventListener('input',()=>{picks[t.dataset.stage as Stage].words=t.value;}));
      root.querySelectorAll<HTMLButtonElement>('[data-decide]').forEach(b=>b.addEventListener('click',()=>{
        const stage=b.dataset.stage as Stage,pick=picks[stage];
        try{d.appraisal=decide(d.appraisal,{work:chosen,stage,decision:b.dataset.decide as 'include'|'exclude'|'not-retrieved',reasons:[...pick.reasons],words:pick.words},
          kit.identity(),kit.now().toISOString());refused='';pick.reasons.clear();pick.words='';}
        catch(e){refused=e instanceof Error?e.message:String(e);}
        redraw();}));
    },
    apply:d=>kit.change(w=>{
      const params=(w.nodes.find(x=>x.id===nodeId) as WorkflowNode<'appraise_works'>).params;
      if(d.includedOnly)params.includedOnly=true;else delete params.includedOnly;
      if(d.appraisal)params.appraisal=d.appraisal;
    }),
  },esc);
}
