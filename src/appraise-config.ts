/** APPRAISE WORKS: the dialog where a person reads and decides (experiment 232), full screen, loaded when Configure… is
 *  first pressed. Left, the works, by where they stand; right, the one chosen: what its sources said of it, its DOI to
 *  open, its abstract where one was kept, and a decision at each stage with the criteria it meets or fails. A decision is
 *  kept with the open identity's name and the time; a changed one is added after the earlier, which stays. */
import type {WorkflowNode} from './types.js';
import {openConfigDialog} from './config-dialog.js';
import {CLASS_DEFAULT_MODE,CRITERIA,CRITERION_NAMES,STAGE_NAMES,classesInForce,classify,decide,inForce,readClasses,keepMark,noteInForce,noteOnMark,prismaCounts,standing,worksOf,type Appraisal,type Criterion,type Stage,type Standing} from './appraise-works.js';
import {fetchFullText,findQuote,licenceName,quoteSelector,type FullText} from './full-text.js';
import {readJatsText} from './full-text-jats.js';
import {literatureTable} from './literature-search.js';
import type {AppraiseKit} from './appraise-ui.js';

type Params=WorkflowNode<'appraise_works'>['params'];
const PAGE=50;
/** What a decided work's tag says, and its tone. A work not screened has none. */
const STANDING_TAGS:Partial<Record<Standing,{text:string;tone:'included'|'excluded'|'aside'}>>={
  'awaiting full text':{text:'Included on title and abstract',tone:'included'},
  'included':{text:'Included',tone:'included'},
  'excluded at title and abstract':{text:'Excluded at title and abstract',tone:'excluded'},
  'excluded at full text':{text:'Excluded at full text',tone:'excluded'},
  'not retrieved':{text:'Not retrieved',tone:'aside'},
};
const FILTERS:(Standing|'all')[]=['all','not screened','awaiting full text','not retrieved','included','excluded at title and abstract','excluded at full text'];

export function openAppraiseConfig(kit:AppraiseKit,nodeId:string){
  const workflow=kit.workflow(),esc=kit.esc,node=workflow.nodes.find(x=>x.id===nodeId);
  if(node?.type!=='appraise_works')return;
  // THE WORKS: the last run's, or, with no run, the connected search's own (the practitioner, 2026-12-02: a workflow ending
  // at this step displays nothing, so it could not run, and the dialog asked for a run that could not be made). The run
  // reads the same kept search, so the two are one table.
  const upstream=workflow.nodes.find(x=>x.id===workflow.edges.find(e=>e.to===nodeId&&e.port==='works')?.from);
  const table=kit.tableOn(nodeId,'works')??(upstream?.type==='find_literature_for_terms'&&upstream.params.search?.items?.length
    ?literatureTable(upstream,'configure',upstream.id).value:null);
  const whole:Map<string,import('./literature-search.js').Work>=table?worksOf(table):new Map();
  const rows=table?.rows??[];
  // THE DECISIONS ARE KEPT AS THEY ARE MADE, outside the draft (the practitioner, 2026-12-04: "Appraise works decision -
  // saved as an exception to usual Apply step. Apply here merely sets the current state of the warehouse"). The draft
  // holds what Apply sets; closing without it discards nothing that was decided.
  const draft={label:node.params.label,...(node.params.includedOnly?{includedOnly:true}:{}),
    ...(node.params.classMode?{classMode:node.params.classMode}:{})} as Params;
  // THE CLASSES (2026-12-04): the class table on the classes input, read as the file spells it.
  const classTable=kit.tableOn(nodeId,'classes'),{classes:known,flags:classFlags}=readClasses(classTable);
  let log=node.params.appraisal,keptAny=false;
  const keepNow=(next:Appraisal)=>{
    kit.change(w=>{const p=(w.nodes.find(x=>x.id===nodeId) as WorkflowNode<'appraise_works'>).params;
      if(p.applied===undefined)p.applied=p.appraisal?.decisions.length??0;
      if(p.classificationsApplied===undefined)p.classificationsApplied=p.appraisal?.classifications?.length??0;
      p.appraisal=next;});
    const now=(kit.workflow().nodes.find(x=>x.id===nodeId) as WorkflowNode<'appraise_works'>|undefined)?.params.appraisal;
    // An edit made during a run is not made: said, so a decision is never taken as kept when it was not.
    if(JSON.stringify(now)!==JSON.stringify(next))throw new Error('The workflow is running, so this was not kept. Make it again when the run is done.');
    log=next;keptAny=true;};
  let chosen=rows[0]?String(rows[0].key.work??''):'',filter:Standing|'all'='all',typed='',shown=PAGE,refused='';
  const picks:Record<Stage,{reasons:Set<Criterion>;words:string}>={'title-abstract':{reasons:new Set(),words:''},'full-text':{reasons:new Set(),words:''}};
  let classPick=new Set<string>();
  const text=(v:unknown)=>v===undefined||v===null?'':String(v);
  // THE REASONS OF THE DECISION IN FORCE, ticked (the practitioner, 2026-12-04: "after I click on Include based on Genre,
  // the checkbox for Genre becomes unchecked"). Read from it when a work is chosen and after each decision, so what is
  // ticked is what was decided; cleared, it read as though the reason had not been kept.
  const fill=(d:Params)=>{for(const stage of ['title-abstract','full-text'] as Stage[]){
    const now=inForce(log?.decisions??[],chosen,stage);
    picks[stage]={reasons:new Set(now?.reasons??[]),words:now?.words??''};}
    classPick=new Set(classesInForce(log?.classifications,chosen)?.classes??[]);};
  fill(draft);
  // THE FULL TEXT, READ ON ASKING (experiment 240): held for this dialog only; nothing of it is kept but the passages kept.
  const articles=new Map<string,FullText|'reading'>();
  let selected:{section:number;paragraph:number;start:number;end:number}|null=null,noteDrafts=new Map<string,string>(),listening:AbortController|null=null;

  const listed=(d:Params)=>{const decisions=log?.decisions??[],needle=typed.trim().toLowerCase();
    return rows.filter(r=>{const k=text(r.key.work);
      return (filter==='all'||standing(decisions,k)===filter)&&(!needle||text(r.key.title).toLowerCase().includes(needle)||k.toLowerCase().includes(needle));});};

  const stageBox=(d:Params,work:string,stage:Stage,who:boolean)=>{
    const decisions=log?.decisions??[],now=inForce(decisions,work,stage),history=decisions.filter(x=>x.work===work&&x.stage===stage);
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

  /** ONE CLASS A WORK, as a list to choose from (the practitioner, 2026-12-05: "make it a drop down if single choice
   *  classification ... and checkbox if multi-class"): the chosen class's description under it, not every class's. */
  const classList=(off:string)=>{
    const chosen=known.find(k=>classPick.has(k.id));
    return `<div class="field"><label class="field-label" for="appraise-class-list">Class</label>`
      +`<select id="appraise-class-list" data-class-list${off}><option value=""${chosen?'':' selected'}>Choose a class</option>`
      +known.map(k=>`<option value="${esc(k.id)}"${chosen===k?' selected':''}>${esc(k.name)}</option>`).join('')+'</select>'
      +(chosen?.description?`<p class="muted" data-class-description>${esc(chosen.description)}</p>`:'')+'</div>';
  };
  /** A WORK'S CLASSES: one or several from the class table, each with its description; kept with who and when. */
  const classBox=(d:Params,work:string,who:boolean)=>{
    if(!classTable)return '';
    const single=(d.classMode??CLASS_DEFAULT_MODE)==='single',now=classesInForce(log?.classifications,work);
    const history=(log?.classifications??[]).filter(c=>c.work===work),off=who?'':' disabled';
    const named=(ids:string[])=>ids.length?ids.map(id=>known.find(k=>k.id===id)?.name??id).join('; '):'no class';
    return `<fieldset class="appraise-stage" data-appraise-classes><legend>Classes</legend>`
      +`<p data-appraise-classes-in-force>${now?`<strong>${esc(named(now.classes))}</strong>, by ${esc(now.by.name)}, ${esc(now.at.slice(0,16).replace('T',' '))} UTC`:'Not classified.'}</p>`
      +(known.length?(single?classList(off):`<div class="appraise-criteria" role="group" aria-label="Classes">`
        +known.map(k=>`<label><input type="checkbox" name="appraise-class" data-class="${esc(k.id)}"${classPick.has(k.id)?' checked':''}${off}> `
          +`${esc(k.name)}${k.description?` <span class="muted">${esc(k.description)}</span>`:''}</label>`).join('')+'</div>')
        +`<div class="inspector-actions"><button class="button" data-keep-classes${off}>Keep the classes</button></div>`
        :'<p>The class table gives no class.</p>')
      +(history.length>1?'<ol class="appraise-history">'+history.map(h=>`<li>${esc(named(h.classes))}, by ${esc(h.by.name)}, `
        +`${esc(h.at.slice(0,16).replace('T',' '))} UTC${h===now?' (in force)':''}</li>`).join('')+'</ol>':'')
      +'</fieldset>';
  };

  const workPane=(d:Params,who:boolean)=>{
    const row=rows.find(r=>text(r.key.work)===chosen);
    if(!row)return '<p class="description">Choose a work on the left.</p>';
    const w=whole.get(chosen),doi=text(row.key.doi);
    const authors=w?.authorships?.length?`${w.authorships.slice(0,3).map(a=>a.name).join(', ')}${w.authorships.length>3?`, and ${w.authorships.length-3} more`:''}`:text(row.key.authors);
    return `<h4>${text(row.key.title)?esc(text(row.key.title)):'<em>No title given by the source</em>'}</h4>`
      +`<p class="muted">${esc(authors)}</p>`
      +`<p>${esc([text(row.key.journal)||text(row.key.venue),text(row.key.issn)?`ISSN ${text(row.key.issn)}`:'',text(row.key.year)].filter(Boolean).join(' · '))}</p>`
      +(doi?`<p><a href="https://doi.org/${encodeURI(doi)}" target="_blank" rel="noopener noreferrer" data-appraise-doi>Open https://doi.org/${esc(doi)}</a>`
        +` <span class="muted">to read it and find whether its full text can be reached.</span></p>`:'<p class="muted">No DOI: find it by its title.</p>')
      +`<p class="muted">Open access: ${esc(text(row.key.open_access)||'not stated')}${text(row.key.open_access_detail)?` (${esc(text(row.key.open_access_detail))})`:''}.</p>`
      +(w?.abstract?`<h5>Abstract, as the source sent it</h5><p class="appraise-abstract" data-appraise-abstract>${esc(w.abstract)}</p>`
        :'<p class="muted" data-appraise-abstract>No abstract was kept from the search: read it at the DOI.</p>')
      +stageBox(d,chosen,'title-abstract',who)+stageBox(d,chosen,'full-text',who)+classBox(d,chosen,who)
      // BELOW THE DECISIONS (the trial of 2026-12-02): above them, eighteen sections pushed the decisions out of sight.
      +fullTextBox(d,w,doi,who);
  };

  /** The paragraph's words with the passages kept from it marked. */
  const marked=(para:string,kept:{id:string;at:number;length:number}[])=>{
    let out='',from=0;
    for(const k of kept.filter(k=>k.at>=0).sort((a,b)=>a.at-b.at)){if(k.at<from)continue;
      out+=esc(para.slice(from,k.at))+`<mark data-kept="${esc(k.id)}">${esc(para.slice(k.at,k.at+k.length))}</mark>`;from=k.at+k.length;}
    return out+esc(para.slice(from));
  };
  const fullTextBox=(d:Params,w:import('./literature-search.js').Work|undefined,doi:string,who:boolean)=>{
    const state=articles.get(chosen),pmcid=w?.ids?.pmcid,marks=(log?.marks??[]).filter(m=>m.work===chosen);
    let body='';
    if(!state)body=pmcid||doi?`<p><button class="button" data-appraise-read>Read the full text from Europe PMC</button></p>`
        +'<p class="muted">For open-access articles Europe PMC holds. Nothing of the text is kept but the passages you keep.</p>'
      :'<p class="muted">No DOI or PubMed Central identifier to ask Europe PMC by.</p>';
    else if(state==='reading')body='<p role="status" data-appraise-reading>Reading the full text from Europe PMC…</p>';
    else if(state.status!=='read')body=`<p class="${state.status==='unavailable'?'standard-result standard-result-warning':'muted'}" data-appraise-full-text-said role="status">${esc(state.said)}</p>`
      +(state.status==='unavailable'?'<p><button class="button" data-appraise-read>Try again</button></p>':'');
    else{
      const a=state.article;
      body=`<p class="muted" data-appraise-licence>${esc(a.pmcid)} · ${esc(licenceName(a.licence,a.licenceUrl))}</p>`
        +(licenceName(a.licence,a.licenceUrl)!==a.licence?`<details class="muted"><summary>The licence as the article states it</summary><p>${esc(a.licence)}</p></details>`:'')
        +(who?`<p class="appraise-keep-bar"><button class="button" data-appraise-keep disabled>Keep as a quote</button> `
          +'<span class="muted">Select words in one paragraph, then keep them.</span></p>'
          :'<p class="muted">Open your identity to keep a passage: it is kept with the name of who marked it.</p>')
        +a.sections.map((sec,i)=>`<details class="appraise-section"${i<2?' open':''}><summary>${esc(sec.title)}</summary>`
          +sec.paragraphs.map((para,j)=>`<p data-full-text-section="${i}" data-full-text-paragraph="${j}">`
            +marked(para,marks.filter(m=>m.section===sec.title).map(m=>({id:m.id,at:findQuote(para,m.selector),length:m.selector.exact.length})))+'</p>').join('')
          // A TABLE'S CELLS AS ROWS (0.217), its first row its head; a figure's image is not fetched.
          +(sec.rows?.length?`<div class="appraise-full-text-table"><table data-full-text-table="${i}">`
            +sec.rows.map((row,r)=>'<tr>'+row.map(c=>r===0?`<th>${esc(c)}</th>`:`<td>${esc(c)}</td>`).join('')+'</tr>').join('')+'</table></div>':'')
          +(sec.kind==='figure'?`<p class="muted" data-full-text-figure>The figure itself is on <a href="https://europepmc.org/article/PMC/${encodeURIComponent(a.pmcid)}" target="_blank" rel="noopener">the article’s page at Europe PMC</a>.</p>`:'')
          +'</details>').join('');
    }
    const found=(m:typeof marks[number])=>state&&state!=='reading'&&state.status==='read'
      ?state.article.sections.some(sec=>sec.title===m.section&&sec.paragraphs.some(p=>findQuote(p,m.selector)>=0)):null;
    const kept=marks.length?'<h5>Passages kept from this work</h5>'+marks.map(m=>{const note=noteInForce(log,m.id),f=found(m);
      return `<figure class="appraise-kept" data-mark="${esc(m.id)}"><blockquote>“${esc(m.selector.exact)}”</blockquote>`
        +`<figcaption class="muted">${esc(m.section)} · kept by ${esc(m.by.name)}, ${esc(m.at.slice(0,16).replace('T',' '))} UTC · ${esc(licenceName(m.licence))}`
          +(f===null?'':f?' · found again in this copy':' · <strong>not found in this copy of the text</strong>')+'</figcaption>'
        +`<label class="field-label" for="mark-note-${esc(m.id)}">Your note from this: a précis, a paraphrase or a comment, in your words</label>`
        +`<textarea id="mark-note-${esc(m.id)}" data-mark-note="${esc(m.id)}"${who?'':' disabled'}>${esc(noteDrafts.get(m.id)??note?.words??'')}</textarea>`
        +(note?`<p class="muted">Last kept by ${esc(note.by.name)}, ${esc(note.at.slice(0,16).replace('T',' '))} UTC.</p>`:'')
        +`<p><button class="button" data-keep-mark-note="${esc(m.id)}"${who?'':' disabled'}>Keep the note</button></p></figure>`;}).join(''):'';
    return `<section class="appraise-full-text" data-appraise-full-text><h5>Full text</h5>${body}${kept}</section>`;
  };

  openConfigDialog<Params>({
    id:'appraise-config',widget:'Appraise works',step:node.params.label||kit.title('appraise_works'),fullScreen:true,draft,
    sections:d=>{
      if(!table||!table.keys.includes('work'))return {settings:`<div class="config-message config-message-warning" role="alert" data-appraise-nothing><p>`
        +(upstream?.type==='find_literature_for_terms'
          ?'Nothing to appraise yet: search for the works first. Open <strong>Find literature for each term</strong>, press Configure…, and Search.'
          :upstream?'Run the workflow once, so this step can read the works it is given.'
          :'Connect <strong>Find literature for each term</strong> to this step, and search for the works first.')+'</p></div>'};
      const who=kit.identity(),decisions=log?.decisions??[];
      const c=prismaCounts(decisions,rows.map(r=>text(r.key.work)));
      const list=listed(d);
      const settings=(who?`<p class="standard-sentence">Deciding as <strong>${esc(who.name)}</strong>. Each decision is kept as you make it, with your name and the time; <strong>Apply</strong> gives the decisions made so far to the steps after this one.</p>`
          :'<p class="standard-sentence" data-appraise-identity><strong>Open your identity first:</strong> a decision is a person’s, and is kept with their name. '
            +'<button class="button" id="appraise-open-identity">Open identity</button></p>')
        +`<p class="standard-sentence" data-appraise-counts>${c.works.toLocaleString('en')} works: ${c.screened.toLocaleString('en')} screened, `
          +`${c.excludedTitleAbstract.toLocaleString('en')} excluded on title and abstract, ${c.assessedFullText.toLocaleString('en')} read in full, `
          +`${c.excludedFullText.toLocaleString('en')} excluded there, ${c.included.toLocaleString('en')} included; ${c.notScreened.toLocaleString('en')} not yet screened.</p>`
        +`<label class="checkbox-row"><input type="checkbox" id="appraise-included-only"${d.includedOnly?' checked':''}> Give the included works only</label>`
        +(classTable?`<fieldset class="field"><legend class="field-label">Each work is given</legend>`
          +([['multiple','Any number of classes'],['single','One class']] as const).map(([v,said])=>`<label class="radio-row"><input type="radio" name="appraise-class-mode" value="${v}"`
            +`${(d.classMode??CLASS_DEFAULT_MODE)===v?' checked':''}> ${said}</label>`).join('')+'</fieldset>'
          +(classFlags.length?`<div class="config-message config-message-warning" role="alert" data-appraise-class-flags>${classFlags.map(f=>`<p>${esc(f)}</p>`).join('')}</div>`:''):'')
        +(refused?`<div class="config-message config-message-warning" role="alert"><p>${esc(refused)}</p></div>`:'')
        +'<div class="field-row">'
        +`<div class="field"><label class="field-label" for="appraise-filter">Show</label><select id="appraise-filter">`
          +FILTERS.map(f=>`<option value="${f}"${f===filter?' selected':''}>${f==='all'?'every work':esc(f)}</option>`).join('')+'</select></div>'
        +`<div class="field"><label class="field-label" for="appraise-find">Find by title or DOI</label><input id="appraise-find" value="${esc(typed)}"></div></div>`
        +'<div class="appraise">'
        +`<div class="appraise-list" role="list" aria-label="Works">`+list.slice(0,shown).map(r=>{const k=text(r.key.work);
            const now=standing(decisions,k),tag=STANDING_TAGS[now];
            return `<button role="listitem" data-appraise-work="${esc(k)}" aria-current="${k===chosen}">${text(r.key.title)?esc(text(r.key.title)):`<em>No title given</em> · ${esc(k)}`}`
              +`<div class="muted">${esc([text(r.key.year),text(r.key.journal)||text(r.key.venue),tag?'':now].filter(Boolean).join(' · '))}</div>`
              // A TAG ONCE DECIDED (the practitioner, 2026-12-04: "Once Exclude or Include is clicked the article row on the
              // left panel list of articles should have a tag"). Marked and worded, never by colour alone.
              +(tag?`<span class="tag appraise-tag appraise-tag-${tag.tone}" data-appraise-tag="${esc(now)}"><span aria-hidden="true">${tag.tone==='excluded'?'\u2715':tag.tone==='included'?'\u2713':'\u2013'} </span>${esc(tag.text)}</span>`:'')
              +`</button>`;}).join('')
          +(list.length>shown?`<button id="appraise-more">Show ${Math.min(PAGE,list.length-shown)} more of ${(list.length-shown).toLocaleString('en')}</button>`:'')
          +(list.length?'':'<p class="description" style="padding:10px">No work here.</p>')+'</div>'
        +`<div class="appraise-work" data-appraise-chosen="${esc(chosen)}">${workPane(d,!!who)}</div></div>`;
      return {settings};
    },
    wire:(root,d,redraw)=>{
      // READING AND MARKING (experiment 240). The selection is followed while the dialog is open, so pressing Keep as a
      // quote, which can clear a selection in some browsers, keeps what was selected before.
      listening?.abort();listening=new AbortController();
      const keep=root.querySelector<HTMLButtonElement>('[data-appraise-keep]');
      document.addEventListener('selectionchange',()=>{
        const sel=document.getSelection(),range=sel&&sel.rangeCount?sel.getRangeAt(0):null;
        const paraOf=(n:Node|null)=>(n instanceof Element?n:n?.parentElement)?.closest<HTMLElement>('[data-full-text-paragraph]')??null;
        const p=range&&!range.collapsed?paraOf(range.startContainer):null;
        if(!p||!root.contains(p)||paraOf(range!.endContainer)!==p){if(range&&!range.collapsed&&root.contains(range.commonAncestorContainer))selected=null;if(keep)keep.disabled=!selected;return;}
        const before=document.createRange();before.selectNodeContents(p);before.setEnd(range!.startContainer,range!.startOffset);
        const raw=range!.toString(),lead=raw.length-raw.trimStart().length,start=before.toString().length+lead,words=raw.trim();
        selected=words?{section:Number(p.dataset.fullTextSection),paragraph:Number(p.dataset.fullTextParagraph),start,end:start+words.length}:null;
        if(keep)keep.disabled=!selected;
      },{signal:listening.signal});
      if(keep)keep.disabled=!selected;
      root.querySelectorAll<HTMLButtonElement>('[data-appraise-read]').forEach(b=>b.addEventListener('click',()=>{
        const work=chosen,w=whole.get(work),row=rows.find(r=>text(r.key.work)===work),doi=text(row?.key.doi);
        articles.set(work,'reading');redraw();
        fetchFullText({...(w?.ids?.pmcid?{pmcid:w.ids.pmcid}:{}),...(doi?{doi}:{})},readJatsText)
          .catch(e=>({status:'unavailable' as const,said:`The full text could not be read: ${e instanceof Error?e.message:String(e)}`}))
          .then(r=>{articles.set(work,r);if(root.isConnected)redraw();});
      }));
      keep?.addEventListener('click',()=>{
        const state=articles.get(chosen);
        if(!selected||!state||state==='reading'||state.status!=='read')return;
        const sec=state.article.sections[selected.section]!,para=sec.paragraphs[selected.paragraph]!;
        try{keepNow(keepMark(log,{work:chosen,pmcid:state.article.pmcid,section:sec.title,
          selector:quoteSelector(para,selected.start,selected.end),licence:state.article.licence,read:kit.now().toISOString()},kit.identity(),kit.now().toISOString()));refused='';}
        catch(e){refused=e instanceof Error?e.message:String(e);}
        selected=null;document.getSelection()?.removeAllRanges();redraw();
      });
      root.querySelectorAll<HTMLTextAreaElement>('[data-mark-note]').forEach(t=>t.addEventListener('input',()=>noteDrafts.set(t.dataset.markNote!,t.value)));
      root.querySelectorAll<HTMLButtonElement>('[data-keep-mark-note]').forEach(b=>b.addEventListener('click',()=>{
        const id=b.dataset.keepMarkNote!;
        try{keepNow(noteOnMark(log,id,noteDrafts.get(id)??root.querySelector<HTMLTextAreaElement>(`[data-mark-note="${id}"]`)?.value??'',kit.identity(),kit.now().toISOString()));
          noteDrafts.delete(id);refused='';}
        catch(e){refused=e instanceof Error?e.message:String(e);}
        redraw();}));
      root.querySelector('#appraise-open-identity')?.addEventListener('click',()=>kit.openIdentity(redraw));
      root.querySelector<HTMLInputElement>('#appraise-included-only')?.addEventListener('change',e=>{
        if((e.target as HTMLInputElement).checked)d.includedOnly=true;else delete d.includedOnly;redraw();});
      root.querySelector<HTMLSelectElement>('#appraise-filter')?.addEventListener('change',e=>{filter=(e.target as HTMLSelectElement).value as Standing|'all';shown=PAGE;redraw();});
      root.querySelector<HTMLInputElement>('#appraise-find')?.addEventListener('change',e=>{typed=(e.target as HTMLInputElement).value;shown=PAGE;redraw();});
      root.querySelectorAll<HTMLInputElement>('input[name="appraise-class-mode"]').forEach(i=>i.addEventListener('change',()=>{
        d.classMode=i.value as Params['classMode'];if(d.classMode==='single'&&classPick.size>1)classPick=new Set();redraw();}));
      root.querySelectorAll<HTMLInputElement>('input[data-class]').forEach(i=>i.addEventListener('change',()=>{
        const id=i.dataset.class!;if(i.checked)classPick.add(id);else classPick.delete(id);}));
      root.querySelector<HTMLSelectElement>('[data-class-list]')?.addEventListener('change',e=>{
        const id=(e.target as HTMLSelectElement).value;classPick=new Set(id?[id]:[]);redraw();});
      root.querySelector('[data-keep-classes]')?.addEventListener('click',()=>{
        try{keepNow(classify(log,{work:chosen,classes:[...classPick]},kit.identity(),kit.now().toISOString(),
          {mode:d.classMode??CLASS_DEFAULT_MODE,known}));refused='';fill(d);}
        catch(e){refused=e instanceof Error?e.message:String(e);}
        redraw();});
      root.querySelector('#appraise-more')?.addEventListener('click',()=>{shown+=PAGE;redraw();});
      root.querySelectorAll<HTMLButtonElement>('[data-appraise-work]').forEach(b=>b.addEventListener('click',()=>{
        chosen=b.dataset.appraiseWork??'';refused='';selected=null;fill(d);redraw();}));
      root.querySelectorAll<HTMLInputElement>('input[data-criterion]').forEach(i=>i.addEventListener('change',()=>{
        const set=picks[i.dataset.stage as Stage].reasons,c=i.dataset.criterion as Criterion;if(i.checked)set.add(c);else set.delete(c);}));
      root.querySelectorAll<HTMLTextAreaElement>('textarea[data-stage]').forEach(t=>t.addEventListener('input',()=>{picks[t.dataset.stage as Stage].words=t.value;}));
      root.querySelectorAll<HTMLButtonElement>('[data-decide]').forEach(b=>b.addEventListener('click',()=>{
        const stage=b.dataset.stage as Stage,pick=picks[stage];
        try{keepNow(decide(log,{work:chosen,stage,decision:b.dataset.decide as 'include'|'exclude'|'not-retrieved',reasons:[...pick.reasons],words:pick.words},
          kit.identity(),kit.now().toISOString()));refused='';fill(d);}
        catch(e){refused=e instanceof Error?e.message:String(e);}
        redraw();}));
    },
    // APPLY GIVES THE DECISIONS KEPT SO FAR to the steps after, with which works they are given.
    apply:d=>{listening?.abort();
      kit.change(w=>{
        const params=(w.nodes.find(x=>x.id===nodeId) as WorkflowNode<'appraise_works'>).params;
        if(d.includedOnly)params.includedOnly=true;else delete params.includedOnly;
        if(d.classMode)params.classMode=d.classMode;else delete params.classMode;
        delete params.applied;delete params.classificationsApplied;
      });
      if(keptAny)kit.remindBackup();},
    onClose:()=>{listening?.abort();if(keptAny)kit.remindBackup();},
  },esc);
}
