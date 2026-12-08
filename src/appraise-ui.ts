/** APPRAISE WORKS and TABLE OF APPRAISED WORKS: their Inspectors (experiments 186, 232). Appraise works' reading dialog,
 *  full screen, is `appraise-config.ts`, loaded when Configure… is first pressed. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {openConfigDialog} from './config-dialog.js';
import {MART_NAMES,type Mart} from './appraise-marts.js';
import {notYetApplied} from './appraise-works.js';

export interface AppraiseKit extends StepKit {
  now:()=>Date;
  /** The person deciding, from their open identity; undefined when none is open. */
  identity:()=>{name:string;id?:string}|undefined;
  /** Opens the identity dialog, so a person told to open one can. */
  openIdentity:(then?:()=>void)=>void;
  /** After decisions are kept: where the project has no copy outside this browser, says so, with the way to make one. */
  remindBackup:()=>void;
}

export function appraiseSentence(n:WorkflowNode<'appraise_works'>):string{
  const decisions=n.params.appraisal?.decisions??[];
  const works=new Set(decisions.map(d=>d.work)).size;
  return (decisions.length?`${decisions.length.toLocaleString('en')} decisions on ${works.toLocaleString('en')} works, the last by `
    +`${decisions.at(-1)!.by.name}, ${decisions.at(-1)!.at.slice(0,10)}.`:'No work decided yet. Read and decide in Configure….')
    +(n.params.includedOnly?' Gives the included works only.':' Gives every work, with where it stands.')
    +(n.params.appraisal?.classifications?.length?` ${new Set(n.params.appraisal.classifications.map(c=>c.work)).size.toLocaleString('en')} works classified, `
      +`${(n.params.classMode??'multiple')==='single'?'one class a work':'any number of classes a work'}.`:'')
    +(notYetApplied(n.params)?` ${notYetApplied(n.params).toLocaleString('en')} decision${notYetApplied(n.params)===1?'':'s'} not yet applied: the steps after have the decisions made before them. Apply in Configure… gives them.`:'');
}

const loadFailed=(button:HTMLButtonElement)=>()=>{
  const said=document.createElement('p');said.className='standard-result standard-result-warning';said.setAttribute('role','alert');
  said.textContent='Configure… could not be loaded: this tab may be older than the files Fieldwork now has, or the '
    +'connection dropped. Reload the page, then press Configure… again.';
  button.closest('.inspector-actions')?.after(said);};

export const appraiseInspector:OwnInspector<'appraise_works'>={
  markup:(n,kit)=>{
    const k=kit as AppraiseKit,esc=kit.esc,why=k.unfinished(n.id),method=k.method(n.id);
    return kit.section('Label',kit.name('appraise-label',n.params.label||k.title('appraise_works')))
      +kit.section('Inputs',kit.inputs(n,{works:'Table of works',classes:'A table of classes: class_id, class_name, class_description (optional)'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(appraiseSentence(n))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why
        ?`The last run could not compute this step: ${why}`
        :method??'Connect a table of works and run the workflow, then read and decide in Configure….')}</p>`);
  },
  wire:(n,kit,root)=>{
    const button=root.querySelector<HTMLButtonElement>('#configure-step');
    button?.addEventListener('click',()=>{
      import('./appraise-config.js').then(m=>m.openAppraiseConfig(kit as AppraiseKit,n.id)).catch(loadFailed(button));});
  },
};

export const martInspector:OwnInspector<'appraised_works_table'>={
  markup:(n,kit)=>{
    const k=kit as StepKit,esc=kit.esc,why=k.unfinished(n.id),method=k.method(n.id);
    return kit.section('Label',kit.name('mart-label',n.params.label||k.title('appraised_works_table')))
      +kit.section('Inputs',kit.inputs(n,{works:'Appraise works'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(MART_NAMES[n.params.mart]??'No table chosen.')}.</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why
        ?`The last run could not compute this step: ${why}`:method??'Connect Appraise works and run the workflow.')}</p>`);
  },
  wire:(n,kit,root)=>{
    const k=kit as StepKit;
    root.querySelector<HTMLButtonElement>('#configure-step')?.addEventListener('click',()=>{
      const node=k.workflow().nodes.find(x=>x.id===n.id) as WorkflowNode<'appraised_works_table'>|undefined;if(!node)return;
      openConfigDialog<{mart:Mart}>({id:'mart-config',widget:k.title('appraised_works_table'),step:node.params.label,draft:{mart:node.params.mart},
        sections:d=>({settings:'<fieldset class="field"><legend class="field-label">Which table</legend>'
          +(Object.entries(MART_NAMES) as [Mart,string][]).map(([m,name])=>`<label class="radio-row"><input type="radio" name="mart" value="${m}"`
            +`${d.mart===m?' checked':''}> ${k.esc(name)}</label>`).join('')+'</fieldset>'}),
        wire:(r,d,redraw)=>r.querySelectorAll<HTMLInputElement>('input[name="mart"]').forEach(i=>i.addEventListener('change',()=>{d.mart=i.value as Mart;redraw();})),
        apply:d=>k.change(w=>{(w.nodes.find(x=>x.id===n.id) as WorkflowNode<'appraised_works_table'>).params.mart=d.mart;}),
      },k.esc);
    });
  },
};
