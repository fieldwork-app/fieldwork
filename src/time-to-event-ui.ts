/** TIME TO EVENT'S STANDARD INSPECTOR AND DIALOG (experiment 265): the label, the input, one sentence, Configure… and
 *  what the last run said; in the dialog, the start, the end, the event and its values, the date follow-up ends, the
 *  groups and the days to read the risk at, with the curve's words and table previewed beside them on the table the
 *  last run handed the step. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector} from './inspector-kit.js';
import type {TableStepKit} from './table-steps-ui.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup,wireTablePages} from './data-table-ui.js';
import type {DataTable} from './data-table.js';
import {PREVIEW_ROWS} from './long-tables.js';

type Params=WorkflowNode<'time_to_event'>['params'];

/** What the step will do, in one sentence. */
export function timeToEventSentence(p:Params):string{
  if(!p.startField||!p.eventField||!p.eventValues?.length||(!p.endField&&!p.followUpEnds))
    return 'Not set up yet: choose when time starts, when it ends and what the event is, in Configure\u2026';
  return `Time from ${p.startField} to ${p.eventValues.join(' or ')} in ${p.eventField}`
    +(p.endField?`, ending at ${p.endField}`:'')
    +(p.followUpEnds?`, those without the event${p.endField?' or an end':''} followed to ${p.followUpEnds}`:'')
    +(p.groupBy?`, one curve per ${p.groupBy} and the log-rank test between them`:'')
    +(p.riskAtDays?.length?`, the risk by day ${p.riskAtDays.join(', ')}`:'')+'.';
}
/** The days typed, as numbers: "14, 28" is [14, 28]; a word that is not a number is kept as NaN, so the preview says so. */
export const parseDays=(typed:string):number[]=>typed.split(/[,;\s]+/).map(t=>t.trim()).filter(Boolean).map(Number);

function openTimeToEventConfig(kit:TableStepKit,node:WorkflowNode<'time_to_event'>){
  const esc=kit.esc,table=kit.tableOn(node.id,'records');
  type Draft={startField:string;endField:string;eventField:string;eventValues:string[];followUpEnds:string;groupBy:string;days:string};
  let shown:DataTable|undefined,mod:typeof import('./time-to-event.js')|undefined;
  const p=node.params;
  openConfigDialog<Draft>({id:'time-to-event-dialog',fullScreen:true,previewBeside:true,widget:kit.title('time_to_event'),step:p.label||kit.title('time_to_event'),
    draft:{startField:p.startField??'',endField:p.endField??'',eventField:p.eventField??'',eventValues:[...(p.eventValues??[])],
      followUpEnds:p.followUpEnds??'',groupBy:p.groupBy??'',days:(p.riskAtDays??[]).join(', ')},
    sections:draft=>{
      const subjects=table&&mod?mod.subjectsOf(table):undefined;
      const columns=subjects?[...new Set(subjects.flatMap(s=>Object.keys(s)))]:Object.keys(kit.shape(node.id));
      const choose=(id:string,label:string,value:string,hint:string,optional=false)=>`<div class="field"><label class="field-label" for="${id}">${label}</label>`
        +`<select id="${id}"><option value="">${optional?'None':'Choose…'}</option>`+columns.map(c=>`<option value="${esc(c)}" ${c===value?'selected':''}>${esc(c)}</option>`).join('')
        +`</select><small>${hint}</small></div>`;
      const values=draft.eventField&&subjects?[...new Set(subjects.map(s=>(s[draft.eventField]??'').trim()).filter(Boolean))].sort():[];
      const settings=choose('tte-start','Time starts at',draft.startField,'A date column, such as the date of onset or of enrolment.')
        +choose('tte-end','Time ends at',draft.endField,'A date column: when the event happened or follow-up stopped. None where every subject without the event is followed to the date below.',true)
        +choose('tte-event','The event is recorded in',draft.eventField,'A column saying whether the event happened, such as the outcome.')
        +(draft.eventField?`<fieldset class="field"><legend class="field-label">Values meaning the event happened</legend>`
          +(values.length?values.map(v=>`<label class="check-row"><input type="checkbox" data-tte-event-value="${esc(v)}" ${draft.eventValues.includes(v)?'checked':''}> ${esc(v)}</label>`).join('')
            :`<input id="tte-event-values" value="${esc(draft.eventValues.join(', '))}" placeholder="Dead"><small>Separated by commas, as the file writes them. Listed here once the workflow has run.</small>`)
          +'</fieldset>':'')
        +`<div class="field"><label class="field-label" for="tte-follow-up">Follow-up ends on (optional)</label>`
        +`<input id="tte-follow-up" type="date" value="${esc(draft.followUpEnds)}"><small>A subject without the event and with no end date is followed to here, then censored: the day the data were cut.</small></div>`
        +choose('tte-group','One curve per value of',draft.groupBy,'Compared by the log-rank test.',true)
        +`<div class="field"><label class="field-label" for="tte-days">The risk by these days (optional)</label>`
        +`<input id="tte-days" value="${esc(draft.days)}" placeholder="14, 28" inputmode="decimal"><small>Days from the start, separated by commas.</small></div>`;
      shown=undefined;
      if(!table)return {settings,preview:'<p>Run the workflow once to see the curve this makes.</p>'};
      if(!mod)return {settings,preview:'<p>Reading the table…</p>'};
      try{
        const result=mod.timeToEvent(table,{startField:draft.startField,...(draft.endField?{endField:draft.endField}:{}),eventField:draft.eventField,
          eventValues:draft.eventValues,...(draft.followUpEnds?{followUpEnds:draft.followUpEnds}:{}),...(draft.groupBy?{groupBy:draft.groupBy}:{}),
          ...(parseDays(draft.days).length?{riskAtDays:parseDays(draft.days)}:{})});
        shown=mod.timeToEventTable(result);
        return {settings,preview:mod.timeToEventWords(result).map(l=>`<p class="select-preview-count">${esc(l)}</p>`).join('')
          +'<div class="tte-preview">'+dataTableMarkup(shown,esc,{pageSize:PREVIEW_ROWS})+'</div>'};
      }catch(error){return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};}
    },
    wire:(root,draft,redraw)=>{
      if(!mod&&table)void import('./time-to-event.js').then(m=>{mod=m;redraw();});
      if(shown)wireTablePages(root.querySelector<HTMLElement>('.tte-preview'),shown,esc,{pageSize:PREVIEW_ROWS});
      const pick=(id:string,key:'startField'|'endField'|'eventField'|'groupBy')=>root.querySelector<HTMLSelectElement>(id)?.addEventListener('change',e=>{
        draft[key]=(e.target as HTMLSelectElement).value;if(key==='eventField')draft.eventValues=[];redraw();});
      pick('#tte-start','startField');pick('#tte-end','endField');pick('#tte-event','eventField');pick('#tte-group','groupBy');
      root.querySelectorAll<HTMLInputElement>('[data-tte-event-value]').forEach(b=>b.addEventListener('change',()=>{
        draft.eventValues=[...root.querySelectorAll<HTMLInputElement>('[data-tte-event-value]')].filter(x=>x.checked).map(x=>x.dataset.tteEventValue!);redraw();}));
      root.querySelector<HTMLInputElement>('#tte-event-values')?.addEventListener('change',e=>{
        draft.eventValues=(e.target as HTMLInputElement).value.split(',').map(v=>v.trim()).filter(Boolean);redraw();});
      root.querySelector<HTMLInputElement>('#tte-follow-up')?.addEventListener('change',e=>{draft.followUpEnds=(e.target as HTMLInputElement).value;redraw();});
      root.querySelector<HTMLInputElement>('#tte-days')?.addEventListener('change',e=>{draft.days=(e.target as HTMLInputElement).value;redraw();});
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='time_to_event')return;
      t.params.startField=draft.startField;t.params.eventField=draft.eventField;t.params.eventValues=draft.eventValues;
      if(draft.endField)t.params.endField=draft.endField;else delete t.params.endField;
      if(draft.followUpEnds)t.params.followUpEnds=draft.followUpEnds;else delete t.params.followUpEnds;
      if(draft.groupBy)t.params.groupBy=draft.groupBy;else delete t.params.groupBy;
      const days=parseDays(draft.days);if(days.length)t.params.riskAtDays=days;else delete t.params.riskAtDays;});},
  },esc);
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
export const timeToEventInspector:OwnInspector<'time_to_event'>={
  markup:(n,kit)=>{const k=kit as TableStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('tte-label',p.label||'Time to event'))
      +kit.section('Inputs',kit.inputs(n,{records:'Table of subjects, one row each'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(timeToEventSentence(p))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);},
  wire:(n,kit,root)=>{root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=kit.workflow().nodes.find(x=>x.id===n.id);
    if(node?.type==='time_to_event')openTimeToEventConfig(kit as TableStepKit,node as WorkflowNode<'time_to_event'>);});},
};
