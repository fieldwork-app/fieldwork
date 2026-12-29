/** DESCRIPTIVE STATISTICS' STANDARD INSPECTOR AND DIALOG (experiment 257, 2026-12-14): the label, the input, one
 *  sentence, Configure… and what the last run said; in the dialog, the columns to describe, by, within and what a
 *  percent is of, with the table it makes previewed beside them on the table the last run handed the step. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector} from './inspector-kit.js';
import type {TableStepKit} from './table-steps-ui.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup,wireTablePages} from './data-table-ui.js';
import type {DataTable} from './data-table.js';
import {PREVIEW_ROWS} from './long-tables.js';
import {declaredUpstream,scalesOf,designOf,DESIGN_ROLE_WORDS} from './column-metadata.js';
import {describeTable,recordsOf} from './descriptive-statistics.js';

type Params=WorkflowNode<'descriptive_statistics'>['params'];

/** What the step will do, in one sentence; with the survey's design where its sources declare one. */
export function describeSentence(p:Params,design:{weight?:string;stratum?:string;cluster?:string}={}):string{
  const designed=!!(design.weight||design.stratum||design.cluster);
  const what=!p.columns?(designed?'every column but the design’s':'every column'):p.columns.length?p.columns.join(', '):'no column';
  const parts=[design.weight&&`weight ${design.weight}`,design.stratum&&`stratum ${design.stratum}`,design.cluster&&`cluster ${design.cluster}`].filter(Boolean);
  return `Describes ${what}`+(p.by?`, by ${p.by}`:'')+(p.within?`, within ${p.within}`:'')
    +(p.by&&p.percentOf==='value'?', each value’s percent across the groups':'')
    +(p.percentiles?.length?`, with the ${p.percentiles.join(', ')} percentiles`:'')
    +(designed?`, and estimates each under the survey’s design (${parts.join(', ')})`:'')+'.';
}

/** The percentiles typed, as numbers: "90, 95" is [90, 95]. A word that is not a number is kept as NaN, so the preview
 *  says what is wrong with it rather than dropping it. */
export const parsePercentiles=(typed:string):number[]=>typed.split(/[,;\s]+/).map(t=>t.trim()).filter(Boolean).map(Number);

function openDescribeConfig(kit:TableStepKit,node:WorkflowNode<'descriptive_statistics'>){
  const esc=kit.esc,table=kit.tableOn(node.id,'records');
  const columns=table?recordsOf(table).columns:Object.keys(kit.shape(node.id));
  const w=kit.workflow(),declared=declaredUpstream(w.nodes,w.edges,node.id),scales=scalesOf(declared);
  const design=designOf(declared),designColumns=new Set([design.weight,design.stratum,design.cluster].filter(Boolean) as string[]);
  // UNSET, EVERY COLUMN BUT THE DESIGN'S: the same default describeTable takes.
  const byDefault=(c:string,d:{by:string;within:string})=>c!==d.by&&c!==d.within&&!designColumns.has(c);
  // COLUMNS UNSET IS EVERY COLUMN; AN EMPTY LIST IS NONE TICKED, and blocks Apply (PR #59's review, 2026-12-15).
  type Draft={columns?:string[];by:string;within:string;percentOf:'group'|'value';percentiles:string};
  // THE TABLE PREVIEWED, so its page buttons turn its pages (PR #59's re-review, 2026-12-15: they did nothing).
  let shown:DataTable|undefined;
  const choose=(id:string,label:string,value:string,hint:string)=>`<div class="field"><label class="field-label" for="${id}">${label}</label>`
    +`<select id="${id}"><option value="">None</option>`+columns.map(c=>`<option value="${esc(c)}" ${c===value?'selected':''}>${esc(c)}</option>`).join('')
    +`</select><small>${hint}</small></div>`;
  openConfigDialog<Draft>({id:'describe-dialog',fullScreen:true,previewBeside:true,widget:kit.title('descriptive_statistics'),step:node.params.label||kit.title('descriptive_statistics'),
    draft:{...(node.params.columns?{columns:[...node.params.columns]}:{}),by:node.params.by??'',within:node.params.within??'',percentOf:node.params.percentOf??'group',
      percentiles:(node.params.percentiles??[]).join(', ')},
    sections:draft=>{
      const ticked=(c:string)=>draft.columns?draft.columns.includes(c):byDefault(c,draft);
      const settings=`<fieldset class="field"><legend class="field-label">The columns to describe</legend>`
        +columns.filter(c=>c!==draft.by&&c!==draft.within).map(c=>`<label class="check-row"><input type="checkbox" data-describe-column="${esc(c)}" ${ticked(c)?'checked':''}> ${esc(c)}`
          +(scales[c]?.role?` <small>${esc(DESIGN_ROLE_WORDS[scales[c]!.role!].toLowerCase())}</small>`
            :scales[c]?.scale?` <small>${esc(scales[c]!.scale!)}</small>`:' <small>no scale declared</small>')+'</label>').join('')
        +'<small>A column with no declared scale is read from its values. Say its scale in Describe columns… to be sure.</small></fieldset>'
        +(designColumns.size?`<p class="field">Each column is also estimated under the survey’s design, as Describe columns… declares it: `
          +esc([design.weight&&`${design.weight} the sampling weight`,design.stratum&&`${design.stratum} the stratum`,design.cluster&&`${design.cluster} the cluster`].filter(Boolean).join(', '))+'.</p>':'')
        +choose('describe-by','By: describe within each group of',draft.by,'Two columns compared: each described for each value of this one.')
        +choose('describe-within','Within: and within each stratum of',draft.within,'Three columns: the comparison repeated for each value of this one.')
        +(draft.by?`<fieldset class="field"><legend class="field-label">A category’s percent is of</legend>`
          +`<label class="check-row"><input type="radio" name="describe-percent" value="group" ${draft.percentOf==='group'?'checked':''}> Each group’s recorded values</label>`
          +`<label class="check-row"><input type="radio" name="describe-percent" value="value" ${draft.percentOf==='value'?'checked':''}> Each value’s recorded values across the groups</label></fieldset>`:'')
        // PERCENTILES BEYOND THE QUARTILES (fepi-4): such as 90, 95 for how long until most reports of a lag are in.
        +`<div class="field"><label class="field-label" for="describe-percentiles">Percentiles too, for numbers (optional)</label>`
        +`<input id="describe-percentiles" value="${esc(draft.percentiles)}" placeholder="90, 95" inputmode="decimal">`
        +'<small>Beyond the median and quartiles, separated by commas.</small></div>';
      shown=undefined;
      if(!table)return {settings,preview:'<p>Run the workflow once to see the table this makes.</p>'};
      try{
        const made=describeTable(table,{...(draft.columns?{columns:draft.columns}:{}),...(draft.by?{by:draft.by}:{}),
          ...(draft.within?{within:draft.within}:{}),percentOf:draft.percentOf,percentiles:parsePercentiles(draft.percentiles)},scales);
        shown=made.table;
        return {settings,preview:`<p class="select-preview-count">${esc(made.sentence)}</p><div class="describe-preview">`+dataTableMarkup(made.table,esc,{pageSize:PREVIEW_ROWS})+'</div>'};
      }catch(error){return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};}
    },
    wire:(root,draft,redraw)=>{
      if(shown)wireTablePages(root.querySelector<HTMLElement>('.describe-preview'),shown,esc,{pageSize:PREVIEW_ROWS});
      root.querySelectorAll<HTMLInputElement>('[data-describe-column]').forEach(box=>box.addEventListener('change',()=>{
        const all=[...root.querySelectorAll<HTMLInputElement>('[data-describe-column]')];
        // THE DEFAULT TICKED IS KEPT AS NONE NAMED, so a column the table gains later is described too.
        if(all.every(b=>b.checked===byDefault(b.dataset.describeColumn!,draft)))delete draft.columns;
        else draft.columns=all.filter(b=>b.checked).map(b=>b.dataset.describeColumn!);redraw();}));
      root.querySelector<HTMLSelectElement>('#describe-by')?.addEventListener('change',e=>{draft.by=(e.target as HTMLSelectElement).value;
        if(draft.columns)draft.columns=draft.columns.filter(c=>c!==draft.by);redraw();});
      root.querySelector<HTMLSelectElement>('#describe-within')?.addEventListener('change',e=>{draft.within=(e.target as HTMLSelectElement).value;
        if(draft.columns)draft.columns=draft.columns.filter(c=>c!==draft.within);redraw();});
      root.querySelector<HTMLInputElement>('#describe-percentiles')?.addEventListener('change',e=>{draft.percentiles=(e.target as HTMLInputElement).value;redraw();});
      root.querySelectorAll<HTMLInputElement>('input[name="describe-percent"]').forEach(r=>r.addEventListener('change',()=>{
        draft.percentOf=r.value==='value'?'value':'group';redraw();}));
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='descriptive_statistics')return;
      if(draft.columns)t.params.columns=draft.columns;else delete t.params.columns;
      if(draft.by)t.params.by=draft.by;else delete t.params.by;
      if(draft.within)t.params.within=draft.within;else delete t.params.within;
      if(draft.by&&draft.percentOf==='value')t.params.percentOf='value';else delete t.params.percentOf;
      const percentiles=parsePercentiles(draft.percentiles);if(percentiles.length)t.params.percentiles=percentiles;else delete t.params.percentiles;});},
  },esc);
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
export const describeInspector:OwnInspector<'descriptive_statistics'>={
  markup:(n,kit)=>{const k=kit as TableStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('describe-label',p.label||'Descriptive statistics'))
      +kit.section('Inputs',kit.inputs(n,{records:'Table whose columns to describe'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(describeSentence(p,designOf(declaredUpstream(kit.workflow().nodes,kit.workflow().edges,n.id))))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);},
  wire:(n,kit,root)=>{root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=kit.workflow().nodes.find(x=>x.id===n.id);
    if(node?.type==='descriptive_statistics')openDescribeConfig(kit as TableStepKit,node as WorkflowNode<'descriptive_statistics'>);});},
};
