/** A WORKED EXAMPLE'S MANUAL: how to build each of its workflows by hand, step by step.
 *
 *  The practitioner, 2026-11-04: *"worked examples should come with a Manual tab that lays out step by step how to
 *  build the workflows by hand. This should complement the Play Back Build for each workflow."* Experiment 173.
 *
 *  The manual is data the example's repository publishes, pinned by digest like the project, and written by whoever
 *  built the example. The same file is what that example's from-scratch browser test performs, step by step, checking
 *  that every label it names is the label on screen. So a manual that stops matching the application fails a test
 *  rather than going quietly wrong. This module reads, checks and words it; it performs nothing.
 *
 *  Steps name nodes by a short handle (`as`) the manual gives them, because a node's id is minted when it is added and
 *  cannot be known when the manual is written. */
export const MANUAL_SCHEMA='fieldwork/worked-example-manual/1';

export type ManualStep=
  | {add:string; as:string}
  /** A node another workflow of this project already holds, added from the library's *From this project* group: the
   *  same data and settings, nothing fetched or set up again. The practitioner, 2026-11-04: *"The duplication is
   *  specific to a widget if that widget gets used again in a different workflow in the same project."* */
  | {reuse:string; from:string; as:string}
  | {select:string}
  | {connect:{from:string; to:string; port:string}}
  | {click:string; label:string; view?:ManualView; dialog?:string; opens?:string}
  | {fill:string; label:string; value:string; in?:string; view?:ManualView; dialog?:string}
  | {choose:string; label:string; value:string; shown?:string; in?:string; view?:ManualView; dialog?:string}
  | {tick:string; label:string; values:string[]; dialog?:string}
  /** A FILE OF THE EXAMPLE'S REPOSITORY, downloaded and chosen where a widget takes a file and not a URL (2026-11-08):
   *  the path is the repository's, at the commit the example is pinned to. */
  | {file:string; label:string; path:string; dialog?:string}
  /** FILES DOWNLOADED FROM THEIR PUBLISHER, where its terms allow no copy in the example's repository (2026-12-10: PSMSL's
   *  tide-gauge records): each name under `from`, downloaded and chosen together. */
  | {file:string; label:string; download:{site:string; from:string; names:string[]}; dialog?:string}
  /** Several options of one list, named as the reader sees them: the boroughs among a level's units. */
  | {pick:string; label:string; values:string[]; dialog?:string}
  | {keyRole:string; value:'primary'|'secondary'|''; shown:string; dialog?:string}
  /** A VALUE EDITED BY HAND in a step's Data quality, under Records (experiment 214): the record as Records names it
   *  (a point's id, or `row N`), the column, and the value to type. */
  | {edit:string; record:string; column:string; value:string}
  /** A RUN; `stops` where it is meant to stop and ask for a decision, with words its notice says (2026-12-10: Relate asks
   *  what to do with rows that have no match only once a run has found them). */
  | {run:true; stops?:string}
  | {see:string; check?:string; appears?:string; timeout?:number}
  | {note:string}
  /** WHERE AN INPUT COMES FROM, AND HOW TO GET IT YOURSELF (the practitioner, 2026-12-12: *"It's worth keeping a copy but
   *  also helping the user download files because that's really the hard work in problem solving in mapping is knowing
   *  how to get your inputs to your workflow."*). The example keeps a copy and fetches it; this says where the original
   *  is published, which files to take and what to do with them. Shown beside the steps, never performed. */
  | {source:{site:string; from:string; names?:string[]; how:string}};

/** The tab a step happens in, when it is not the canvas. Named as the tab reads. */
export type ManualView='project'|'workflow'|'results'|'notes';
const VIEW_NAMES:Record<ManualView,string>={project:'Project',workflow:'Workflow',results:'Results',notes:'Notes'};

export interface ManualWorkflow {name:string; question?:string; steps:ManualStep[]}
export interface WorkedExampleManual {schema:string; example:string; intro?:string; workflows:ManualWorkflow[]}

const KINDS=['add','reuse','select','connect','click','file','fill','choose','tick','pick','keyRole','edit','run','see','note','source'] as const;
/** A step shown, not done: a note, or where an input comes from. */
export const isAside=(step:ManualStep):boolean=>'note' in step||'source' in step;
const kindOf=(step:ManualStep):string=>KINDS.find(kind=>kind in step)??'';

/** Refuses a manual that could not be followed: an unknown step, a node named before it is added, a handle used
 *  twice. A refusal names the workflow and the step number a reader would see. */
export function validateManual(value:unknown):WorkedExampleManual{
  const manual=value as WorkedExampleManual;
  if(manual?.schema!==MANUAL_SCHEMA)throw new Error(`This is not a worked example manual (${MANUAL_SCHEMA}).`);
  if(!Array.isArray(manual.workflows)||!manual.workflows.length)throw new Error('The manual describes no workflow.');
  for(const workflow of manual.workflows){
    const added=new Set<string>();
    workflow.steps.forEach((step,index)=>{
      const where=`"${workflow.name}", step ${index+1}`;
      const kind=kindOf(step);
      if(!kind)throw new Error(`${where} is not a step this manual knows.`);
      const named=(handle:string)=>{if(!added.has(handle))throw new Error(`${where} names "${handle}" before it is added.`);};
      if('add' in step||'reuse' in step){if(added.has(step.as))throw new Error(`${where} adds a second "${step.as}".`);added.add(step.as);}
      if('select' in step)named(step.select);
      if('connect' in step){named(step.connect.from);named(step.connect.to);}
      if(('fill' in step||'choose' in step)&&step.in)named(step.in);
      if('edit' in step)named(step.edit);
      if('file' in step&&'download' in step&&(!/^https:\/\//.test(step.download.from)||!step.download.names.length||step.download.names.some(n=>!/^[\w.-]+$/.test(n))))
        throw new Error(`${where} downloads files: give an https address and the files' names.`);
      if('source' in step&&(!/^https:\/\//.test(step.source.from)||!step.source.how.trim()||step.source.names?.some(n=>!/^[\w.-]+$/.test(n))))
        throw new Error(`${where} says where an input comes from: give an https address and how to get it.`);
    });
  }
  return manual;
}

const bold=(text:string,esc:(s:string)=>string)=>`<strong>${esc(text)}</strong>`;

/** One step, as a sentence a practitioner follows. `title` names a widget as the library does. */
/** SURFACES A MANUAL NAMES AS A DIALOG THAT ARE NOW A TAB. New project moved into the Project view on 2026-11-16; the
 *  manuals in the example repositories keep naming it, and read it as a tab, so none of them had to change. */
export const TAB_SURFACES:ReadonlySet<string>=new Set(['New project']);
const surfaceKind=(surface:string)=>TAB_SURFACES.has(surface)?'tab':'dialog';
export function stepSentence(step:ManualStep,types:Record<string,string>,title:(type:string)=>string,
    esc:(s:string)=>string,{sameDialog=false}:{sameDialog?:boolean}={}):string{
  const node=(handle:string)=>bold(title(types[handle]??handle),esc);
  const where=(handle?:string)=>handle?` in ${node(handle)}`:'';
  // WHERE IT HAPPENS: a dialog when there is one, which is nearer than the tab behind it.
  // Named where it changes, not on every step inside it: ten steps in one dialog say so once.
  const tab=('dialog' in step&&step.dialog)?(sameDialog?'':`${TAB_SURFACES.has(step.dialog)?'On':'In'} the ${bold(step.dialog,esc)} ${surfaceKind(step.dialog)}, `)
    :('view' in step&&step.view)?`In ${bold(VIEW_NAMES[step.view],esc)}, `:'';
  const sentence=(text:string)=>tab?tab+text.charAt(0).toLowerCase()+text.slice(1):text;
  // THE LIBRARY'S SEARCH, named in every add: the practitioner, 2026-11-04, *"so users while building by hand and
  // following the manual can zero in on the right widgets right away."* Named as the box reads.
  if('add' in step)return `Add ${bold(title(step.add),esc)}: type its name in ${bold('Find a widget…',esc)} above the `
    +'library, then click it.';
  if('reuse' in step)return `Under ${bold('From this project',esc)} in the library, add the ${bold(title(step.reuse),esc)} `
    +`of “${esc(step.from)}”. It keeps that workflow's table and settings, so nothing is fetched or set up again.`;
  if('select' in step)return `Select ${node(step.select)} on the canvas.`;
  // A SECOND RASTER (2026-12-10) has no input of its own until it is added, under Add another raster in the Inspector.
  if('connect' in step&&/^raster_\d+$/.test(step.connect.port))return `Select ${node(step.connect.to)}, and under `
    +`${bold('Add another raster',esc)} in the Inspector, choose ${node(step.connect.from)}: it is read beside the raster already held.`;
  if('connect' in step)return `Connect the output of ${node(step.connect.from)} to the <em>${esc(step.connect.port)}</em> `
    +`input of ${node(step.connect.to)}.`;
  if('click' in step)return sentence(`Press ${bold(step.label,esc)}.${step.opens?` The ${esc(step.opens)} ${surfaceKind(step.opens)} opens.`:''}`);
  // A VALUE TO TYPE CAN BE COPIED. The practitioner, 2026-11-04: *"whenever there is an opportunity to copy and paste
  // instead of typing we should offer it for labels, titles, subjects, URLs like the Zenodo one."*
  if('fill' in step)return sentence(`Set ${bold(step.label,esc)}${where(step.in)} to <code>${esc(step.value)}</code>`
    +`<button type="button" class="manual-copy" data-copy="${esc(step.value)}" aria-label="Copy ${esc(step.label)}">Copy</button>.`);
  if('file' in step&&'download' in step){const d=step.download,many=d.names.length>1;
    // EACH FILE LINKED where it is published, where `from` is the folder that holds them: one click a file, not a
    // search through the publisher's list (2026-12-12).
    const named=(n:string)=>d.from.endsWith('/')
      ?`<a href="${esc(d.from+n)}" target="_blank" rel="noopener"><code>${esc(n)}</code></a>`:`<code>${esc(n)}</code>`;
    return sentence(`Download ${d.names.map(named).join(', ')} from <a href="${esc(d.from)}" target="_blank" rel="noopener">${esc(d.site)}</a>, `
      +`then choose ${many?'them together':'it'} under ${bold(step.label,esc)}.`);}
  if('file' in step)return sentence(`Download <code>${esc(step.path)}</code> from this example\u2019s repository, then choose it `
    +`under ${bold(step.label,esc)}.`);
  if('choose' in step)return sentence(`For ${bold(step.label,esc)}${where(step.in)}, choose ${bold(step.shown??step.value,esc)}.`);
  if('tick' in step)return sentence(`Under ${bold(step.label,esc)}, keep only ${step.values.map(v=>`<code>${esc(v)}</code>`).join(', ')}.`);
  if('pick' in step)return sentence(`Under ${bold(step.label,esc)}, choose ${step.values.map(v=>bold(v,esc)).join(', ')}. `
    +'Hold Ctrl, or \u2318 on a Mac, to choose more than one.');
  if('keyRole' in step)return sentence(`Make <code>${esc(step.keyRole)}</code> a ${bold(step.shown,esc)}.`);
  if('edit' in step)return `Open ${bold('Edit records…',esc)} of ${node(step.edit)}, and under ${bold('Records',esc)} set `
    +`<code>${esc(step.column)}</code> of ${bold(step.record,esc)} to <code>${esc(step.value)}</code>. It is kept as an edit on the step, with the value it replaced; the file is not changed.`;
  if('run' in step)return step.stops?`Press ${bold('Run workflow',esc)}. It stops and asks a decision of you: \u201c${esc(step.stops)}\u201d.`
    :`Press ${bold('Run workflow',esc)}.`;
  if('see' in step)return `You should see ${esc(step.see)}.`;
  if('source' in step){const s=step.source;
    const files=s.names?.length?`: ${s.names.map(n=>s.from.endsWith('/')
      ?`<a href="${esc(s.from+n)}" target="_blank" rel="noopener"><code>${esc(n)}</code></a>`:`<code>${esc(n)}</code>`).join(', ')}`:'';
    return `<strong>Get it yourself</strong> from <a href="${esc(s.from)}" target="_blank" rel="noopener">${esc(s.site)}</a>${files}. ${esc(s.how)}`;}
  return esc(step.note);
}

/** The whole manual as HTML, the open workflow's section first and marked. */
/** A step's key in the practitioner's progress: its workflow's and its own position in the file. Positions rather than
 *  text, so rewording a step keeps its tick; a manual that adds or removes steps moves later ticks, which is why the
 *  progress is kept per manual digest and starts over when the manual changes. */
export const stepKey=(workflowIndex:number,stepIndex:number)=>`${workflowIndex}:${stepIndex}`;

/** The first step not yet done, in file order, for resuming where the practitioner left off. */
export function firstUndone(manual:WorkedExampleManual,done:ReadonlySet<string>):string|undefined{
  for(const [w,workflow] of manual.workflows.entries())
    for(const [i,step] of workflow.steps.entries())
      if(!isAside(step)&&!done.has(stepKey(w,i)))return stepKey(w,i);
  return undefined;
}

export function renderManual(manual:WorkedExampleManual,openName:string|undefined,
    title:(type:string)=>string,esc:(s:string)=>string,done:ReadonlySet<string>=new Set()):string{
  const ordered=[...manual.workflows.entries()].sort(([,a],[,b])=>Number(b.name===openName)-Number(a.name===openName));
  return (manual.intro?`<p class="description">${esc(manual.intro)}</p>`:'')
    +ordered.map(([w,workflow])=>{
      const types:Record<string,string>={};
      for(const step of workflow.steps){if('add' in step)types[step.as]=step.add;if('reuse' in step)types[step.as]=step.reuse;}
      // Notes are prose between steps, so they are not numbered: the numbers count what you do.
      let n=0,dialog:string|undefined;
      const items=workflow.steps.map((step,i)=>{
        if(isAside(step))return `<p class="${'source' in step?'manual-note manual-source':'manual-note'}">${stepSentence(step,types,title,esc)}</p>`;
        const here='dialog' in step?step.dialog:undefined,sameDialog=!!here&&here===dialog;dialog=here;
        const key=stepKey(w,i),ticked=done.has(key);
        return `<li value="${++n}" class="manual-step${'see' in step?' manual-see':''}${ticked?' done':''}" data-step="${key}" `
          +`tabindex="0" aria-pressed="${ticked}" title="${ticked?'Done. Click to mark not done.':'Click when done.'}">`
          +`${stepSentence(step,types,title,esc,{sameDialog})}</li>`;
      });
      // A run of numbered steps is one list; a note closes it and the next step opens another, numbered on.
      let html='',open=false;
      for(const item of items){
        const isStep=item.startsWith('<li');
        if(isStep&&!open){html+='<ol class="manual-steps">';open=true;}
        if(!isStep&&open){html+='</ol>';open=false;}
        html+=item;
      }
      if(open)html+='</ol>';
      return `<section class="manual-workflow${workflow.name===openName?' open':''}" data-manual-workflow="${esc(workflow.name)}">`
        +`<h3>${esc(workflow.name)}${workflow.name===openName?' <span class="pill">Open now</span>':''}</h3>`
        +(workflow.question?`<p class="muted">${esc(workflow.question)}</p>`:'')+html+'</section>';
    }).join('');
}

/** PLAYED BACK, ONE STEP AT A TIME (experiment 173's dialog, built 2026-11-13): for each step, the nodes on the canvas once
 *  it is done. A manual names nodes by its own handles; a workflow's nodes have minted ids. Each handle is matched to a node
 *  of its widget type in the order the workflow holds them, the n-th added of a type to the n-th of that type, which is
 *  how a from-scratch build adds them. A handle with no node of its type left is not placed, and says nothing more. */
export function placedByStep(steps:readonly ManualStep[],nodes:readonly {id:string;type:string}[]):string[][]{
  const used=new Map<string,number>(),placed:string[]=[],out:string[][]=[];
  for(const step of steps){
    const type='add' in step?step.add:'reuse' in step?step.reuse:undefined;
    if(type){const k=used.get(type)??0,match=nodes.filter(n=>n.type===type)[k];used.set(type,k+1);if(match)placed.push(match.id);}
    out.push([...placed]);
  }
  return out;
}
/** THE STEPS THAT COMPLETE ONE STEP, for a run that stopped where the learner must do something (the practitioner,
 *  2026-12-12, on the sea-level example's PSMSL records; the request for a walkthrough manual is quoted in TODO's 0.228
 *  item 13). The manual's own steps for that node, from the note before it is added
 *  to the last step that sets it up, without the adding and selecting the opened example has already done. A node the
 *  manual reuses from another workflow is completed as that workflow's manual sets it up. Undefined where the manual
 *  does not place the node. */
export interface StepCompletion {handle:string; workflow:string; steps:ManualStep[]; types:Record<string,string>}
export function stepsCompleting(manual:WorkedExampleManual,workflowName:string,nodes:readonly {id:string;type:string}[],
  nodeId:string):StepCompletion|undefined{
  const flow=manual.workflows.find(w=>w.name===workflowName);if(!flow)return undefined;
  const placed=placedByStep(flow.steps,nodes);
  const at=flow.steps.findIndex((_,i)=>placed[i]!.includes(nodeId)&&!(placed[i-1]??[]).includes(nodeId));
  const placing=flow.steps[at];
  if(!placing||!('add' in placing||'reuse' in placing))return undefined;
  if('reuse' in placing){
    const from=manual.workflows.find(w=>w.name===placing.from);
    const source=from?.steps.find(s=>'add' in s&&s.add===placing.reuse&&s.as===placing.as)
      ??from?.steps.find(s=>'add' in s&&s.add===placing.reuse);
    if(!from||!source||!('add' in source))return undefined;
    return slice(from,from.steps.indexOf(source),source.as);
  }
  return slice(flow,at,placing.as);
}
function slice(flow:ManualWorkflow,at:number,handle:string):StepCompletion{
  // THE NOTES AND SOURCES BEFORE A STEP ARE ITS OWN, as `isAside` reads both (Gemini's review of PR #45, 2026-12-13): a
  // source there was dropped, and only one note was taken.
  let first=at;while(first>0&&isAside(flow.steps[first-1]!))first--;
  const steps:ManualStep[]=flow.steps.slice(first,at);
  const after=flow.steps.slice(at+1);
  for(const [i,step] of after.entries()){
    if('add' in step||'reuse' in step||'connect' in step||'run' in step||'see' in step)break;
    // NOTES AND SOURCES THAT INTRODUCE THE NEXT STEP belong to that step.
    if(isAside(step)){const next=after.slice(i).find(s=>!isAside(s));if(next&&('add' in next||'reuse' in next))break;}
    if('select' in step){if(step.select!==handle)break;continue;}
    // NAMING THE STEP is done: an opened example holds it under its name.
    if(('fill' in step&&/-label$/.test(step.fill))||('click' in step&&step.click.includes('data-label-form')))continue;
    steps.push(step);
  }
  return {handle,workflow:flow.name,steps,types:handleTypes(flow.steps)};
}
/** The widget type each handle names, for wording a step. */
export const handleTypes=(steps:readonly ManualStep[]):Record<string,string>=>
  Object.fromEntries(steps.flatMap(step=>'add' in step?[[step.as,step.add]]:'reuse' in step?[[step.as,step.reuse]]:[]));
