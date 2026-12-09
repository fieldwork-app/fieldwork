/** POOL ESTIMATES ACROSS STUDIES' STANDARD INSPECTOR AND DIALOG (experiment 245, 2026-12-08): the label, the input, one
 *  sentence, Configure… and what the last run said; in the dialog, the columns naming each study and holding its events
 *  and total, the column to pool within, the estimator and the interval, and the pool previewed on the table the last
 *  run handed the step. Nothing is guessed from a column's name: each column is chosen. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector} from './inspector-kit.js';
import type {TableStepKit} from './table-steps-ui.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup} from './data-table-ui.js';
import {PREVIEW_ROWS} from './long-tables.js';
import {rowsOf} from './regression.js';
import {poolEstimates,poolSentence,poolTable,POOL_ESTIMATORS,ESTIMATOR_WORDS,POOL_MODELS,MODEL_WORDS,type PoolEstimator,type PoolModel} from './pool-estimates.js';

type Params=WorkflowNode<'pool_estimates'>['params'];

/** What the step will do, in one sentence. */
export function poolSettingsSentence(p:Params):string{
  if(!p.studyField||!p.eventsField||!p.totalField)return 'Not set up yet: choose the study, events and total columns in Configure…';
  const pools=`Pools ${p.eventsField} in ${p.totalField} across each ${p.studyField}${p.groupBy?`, within each ${p.groupBy}`:''}, `;
  if(p.model==='binomial-normal')return pools+`by the binomial-normal model, maximum likelihood, `
    +`${p.hartungKnapp??true?'interval on t with k - 1 degrees of freedom':'normal interval'}.`;
  return pools+`on the logit scale with a random effect: ${ESTIMATOR_WORDS[p.estimator??'paule-mandel']}, `
    +`${p.hartungKnapp??true?'modified Hartung-Knapp':'normal'} interval.`;
}

function openPoolConfig(kit:TableStepKit,node:WorkflowNode<'pool_estimates'>){
  const esc=kit.esc,table=kit.tableOn(node.id,'studies');
  const records=table?rowsOf(table as never) as Record<string,unknown>[]:[];
  const columns=table?[...new Set(records.flatMap(r=>Object.keys(r)))]:Object.keys(kit.shape(node.id));
  type Draft={studyField:string;eventsField:string;totalField:string;groupBy:string;model:PoolModel;estimator:PoolEstimator;hartungKnapp:boolean};
  const p=node.params;
  const pick=(id:string,label:string,value:string,optional=false)=>`<div class="field"><label class="field-label" for="${id}">${label}</label>`
    +`<select id="${id}">${optional?`<option value="" ${value?'':'selected'}>None: pool all studies together</option>`
      :value?'':'<option value="">Choose a column</option>'}`
    +columns.map(c=>`<option value="${esc(c)}" ${c===value?'selected':''}>${esc(c)}</option>`).join('')+'</select></div>';
  openConfigDialog<Draft>({id:'pool-dialog',widget:kit.title('pool_estimates'),step:p.label||kit.title('pool_estimates'),
    draft:{studyField:p.studyField??'',eventsField:p.eventsField??'',totalField:p.totalField??'',groupBy:p.groupBy??'',
      model:p.model??'logit',estimator:p.estimator??'paule-mandel',hartungKnapp:p.hartungKnapp??true},
    sections:draft=>{
      const settings=pick('pool-study','The column naming each study',draft.studyField)
        +pick('pool-events','Events: those with the outcome',draft.eventsField)
        +pick('pool-total','Total: those tested',draft.totalField)
        +pick('pool-group','Pool within each value of',draft.groupBy,true)
        +`<div class="field"><label class="field-label" for="pool-model">Model</label><select id="pool-model">`
        +POOL_MODELS.map(m=>`<option value="${m}" ${m===draft.model?'selected':''}>${MODEL_WORDS[m]}</option>`).join('')+'</select></div>'
        +(draft.model==='binomial-normal'
          ?'<p>Between-study variance: maximum likelihood. No correction at zero.</p>'
            +`<label class="check"><input type="checkbox" id="pool-hk" ${draft.hartungKnapp?'checked':''}> Interval on t, k − 1 degrees of freedom</label>`
          :`<div class="field"><label class="field-label" for="pool-estimator">Between-study variance</label><select id="pool-estimator">`
            +POOL_ESTIMATORS.map(e=>`<option value="${e}" ${e===draft.estimator?'selected':''}>${ESTIMATOR_WORDS[e]}</option>`).join('')+'</select></div>'
            +`<label class="check"><input type="checkbox" id="pool-hk" ${draft.hartungKnapp?'checked':''}> Modified Hartung-Knapp interval</label>`);
      if(!draft.studyField||!draft.eventsField||!draft.totalField)
        return {settings,message:{tone:'warning',text:'Choose the study, events and total columns.'},blocked:true};
      if(!table)return {settings,preview:'<p>Run the workflow once to see the pooled estimate.</p>'};
      try{
        const result=poolEstimates(records,{studyField:draft.studyField,eventsField:draft.eventsField,totalField:draft.totalField,
          ...(draft.groupBy?{groupBy:draft.groupBy}:{}),estimator:draft.estimator,hartungKnapp:draft.hartungKnapp,
          ...(draft.model==='binomial-normal'?{model:draft.model}:{})});
        return {settings,preview:`<p class="select-preview-count">${esc(poolSentence(result))}</p>`
          +dataTableMarkup(poolTable(result),esc,{pageSize:PREVIEW_ROWS})};
      }catch(error){return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};}
    },
    wire:(root,draft,redraw)=>{
      const on=(id:string,key:'studyField'|'eventsField'|'totalField'|'groupBy')=>root.querySelector<HTMLSelectElement>(`#${id}`)
        ?.addEventListener('change',e=>{draft[key]=(e.target as HTMLSelectElement).value;redraw();});
      on('pool-study','studyField');on('pool-events','eventsField');on('pool-total','totalField');on('pool-group','groupBy');
      root.querySelector<HTMLSelectElement>('#pool-model')?.addEventListener('change',e=>{draft.model=(e.target as HTMLSelectElement).value as PoolModel;redraw();});
      root.querySelector<HTMLSelectElement>('#pool-estimator')?.addEventListener('change',e=>{draft.estimator=(e.target as HTMLSelectElement).value as PoolEstimator;redraw();});
      root.querySelector<HTMLInputElement>('#pool-hk')?.addEventListener('change',e=>{draft.hartungKnapp=(e.target as HTMLInputElement).checked;redraw();});
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='pool_estimates')return;
      t.params.studyField=draft.studyField;t.params.eventsField=draft.eventsField;t.params.totalField=draft.totalField;
      if(draft.groupBy)t.params.groupBy=draft.groupBy;else delete t.params.groupBy;
      t.params.estimator=draft.estimator;t.params.hartungKnapp=draft.hartungKnapp;
      if(draft.model==='binomial-normal')t.params.model=draft.model;else delete t.params.model;});},
  },esc);
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
export const poolInspector:OwnInspector<'pool_estimates'>={
  markup:(n,kit)=>{const k=kit as TableStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('pool-label',p.label||'Pool estimates across studies'))
      +kit.section('Inputs',kit.inputs(n,{studies:'Table of studies, one row each'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(poolSettingsSentence(p))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);},
  wire:(n,kit,root)=>{root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=kit.workflow().nodes.find(x=>x.id===n.id);
    if(node?.type==='pool_estimates')openPoolConfig(kit as TableStepKit,node as WorkflowNode<'pool_estimates'>);});},
};
