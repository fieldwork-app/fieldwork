/** ONE ROW PER VALUE'S STANDARD INSPECTOR AND DIALOG (experiment 246, 2026-12-08): the label, the input, one sentence,
 *  Configure… and what the last run said; in the dialog, the column, the separator, and the rows it makes, previewed on
 *  the table the last run handed the step. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector} from './inspector-kit.js';
import type {TableStepKit} from './table-steps-ui.js';
import {fileKeyColumns} from './data-table.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup} from './data-table-ui.js';
import {PREVIEW_ROWS} from './long-tables.js';
import {oneRowPerValue} from './one-row-per-value.js';

type Params=WorkflowNode<'one_row_per_value'>['params'];

/** What the step will do, in one sentence. */
export function oneRowSentence(p:Params):string{
  if(!p.column||!p.separator)return 'Not set up yet: choose the column and its separator in Configure…';
  return `One row for each value of ${p.column}, the values separated by "${p.separator}", each with its share of the row.`;
}

function openOneRowConfig(kit:TableStepKit,node:WorkflowNode<'one_row_per_value'>){
  const esc=kit.esc,table=kit.tableOn(node.id,'records');
  const columns=table?fileKeyColumns(table):Object.keys(kit.shape(node.id));
  type Draft={column:string;separator:string};
  openConfigDialog<Draft>({id:'one-row-dialog',widget:kit.title('one_row_per_value'),step:node.params.label||kit.title('one_row_per_value'),
    draft:{column:node.params.column??'',separator:node.params.separator??''},
    sections:draft=>{
      const settings=`<div class="field"><label class="field-label" for="one-row-column">The column whose cells list several values</label>`
        +`<select id="one-row-column">${draft.column?'':'<option value="">Choose a column</option>'}`
        +columns.map(c=>`<option value="${esc(c)}" ${c===draft.column?'selected':''}>${esc(c)}</option>`).join('')+'</select></div>'
        +`<div class="field"><label class="field-label" for="one-row-separator">What separates the values</label>`
        +`<input id="one-row-separator" value="${esc(draft.separator)}" placeholder="For example , or ;" maxlength="10">`
        +`<small>As the file writes it. A comma inside a name, as in Lee, K, needs another separator.</small></div>`;
      if(!draft.column||!draft.separator)
        return {settings,message:{tone:'warning',text:'Choose the column and type what separates its values.'},blocked:true};
      if(!table)return {settings,preview:'<p>Run the workflow once to see the rows this makes.</p>'};
      try{
        const made=oneRowPerValue(table,draft);
        return {settings,preview:`<p class="select-preview-count">${esc(made.sentence)}</p>`
          +dataTableMarkup(made.table,esc,{pageSize:PREVIEW_ROWS})};
      }catch(error){return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};}
    },
    wire:(root,draft,redraw)=>{
      root.querySelector<HTMLSelectElement>('#one-row-column')?.addEventListener('change',e=>{draft.column=(e.target as HTMLSelectElement).value;redraw();});
      // THE SEPARATOR AS TYPED: a space is a separator too, so nothing is trimmed off it.
      root.querySelector<HTMLInputElement>('#one-row-separator')?.addEventListener('change',e=>{draft.separator=(e.target as HTMLInputElement).value;redraw();});
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='one_row_per_value')return;
      t.params.column=draft.column;t.params.separator=draft.separator;});},
  },esc);
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
export const oneRowInspector:OwnInspector<'one_row_per_value'>={
  markup:(n,kit)=>{const k=kit as TableStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('one-row-label',p.label||'One row per value'))
      +kit.section('Inputs',kit.inputs(n,{records:'Table whose rows to copy'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(oneRowSentence(p))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);},
  wire:(n,kit,root)=>{root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=kit.workflow().nodes.find(x=>x.id===n.id);
    if(node?.type==='one_row_per_value')openOneRowConfig(kit as TableStepKit,node as WorkflowNode<'one_row_per_value'>);});},
};
