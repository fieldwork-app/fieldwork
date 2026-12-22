/** SPATIAL AUTOCORRELATION' STANDARD INSPECTOR AND DIALOG (experiment 247, 2026-12-08): the label, the input, one sentence,
 *  Configure… and what the last run said; in the dialog, a value or a rate, its columns, how an area with no shared
 *  border is read, whether each area's p is adjusted for the number of areas (stat-3), the shuffles and their seed, and
 *  the test previewed on the layer the last run handed the step. Nothing is guessed from a column's name. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector} from './inspector-kit.js';
import type {TableStepKit} from './table-steps-ui.js';
import {openConfigDialog} from './config-dialog.js';
import {SHUFFLES,type IslandRule} from './spatial-autocorrelation.js';
import type {Multiplicity} from './multiplicity.js';

type Params=WorkflowNode<'spatial_autocorrelation'>['params'];

/** What the step will do, in one sentence. */
export function autocorrelationSettingsSentence(p:Params):string{
  const shuffles=p.shuffles??SHUFFLES,alone=(p.islands==='leave-out'?' An area with no shared border is left out.':' An area with no shared border is given its nearest.')
    +(p.multiplicity==='holm'?" Each area's p is adjusted for the number of areas by Holm's method.":p.multiplicity==='fdr'?" Each area's p is adjusted for the number of areas by Benjamini and Hochberg's method.":'');
  if((p.measure??'value')==='rate'){
    if(!p.eventsField||!p.populationField)return 'Not set up yet: choose the events and population columns in Configure…';
    return `Tests ${p.eventsField} per ${p.populationField}, each rate standardised first (Assunção and Reis), for areas more alike `
      +`their neighbours than chance: Moran's I over the layer and local Moran for each area, ${shuffles} shuffles, seed ${p.seed??1}.${alone}`;
  }
  if(!p.valueField)return 'Not set up yet: choose the column to test in Configure…';
  return `Tests ${p.valueField} for areas more alike their neighbours than chance: Moran's I over the layer and local Moran for `
    +`each area, ${shuffles} shuffles, seed ${p.seed??1}.${alone}`;
}

function openAutocorrelationConfig(kit:TableStepKit,node:WorkflowNode<'spatial_autocorrelation'>){
  const esc=kit.esc,table=kit.tableOn(node.id,'polygons');
  const columns=table?[...new Set([...table.keys,...(table.valueField?[table.valueField]:[])])].filter(c=>c!=='name'):[];
  type Draft={measure:'value'|'rate';valueField:string;eventsField:string;populationField:string;islands:IslandRule;multiplicity:Multiplicity;shuffles:number;seed:number};
  const p=node.params;
  const pick=(id:string,label:string,value:string)=>`<div class="field"><label class="field-label" for="${id}">${label}</label>`
    +`<select id="${id}">${value?'':'<option value="">Choose a column</option>'}`
    +columns.map(c=>`<option value="${esc(c)}" ${c===value?'selected':''}>${esc(c)}</option>`).join('')+'</select></div>';
  openConfigDialog<Draft>({id:'autocorrelation-dialog',widget:kit.title('spatial_autocorrelation'),step:p.label||kit.title('spatial_autocorrelation'),
    draft:{measure:p.measure??'value',valueField:p.valueField??'',eventsField:p.eventsField??'',populationField:p.populationField??'',
      islands:p.islands??'nearest',multiplicity:p.multiplicity??'none',shuffles:p.shuffles??SHUFFLES,seed:p.seed??1},
    sections:draft=>{
      const settings=`<fieldset class="field"><legend class="field-label">What to test</legend>`
        +`<label class="check"><input type="radio" name="ac-measure" value="value" ${draft.measure==='value'?'checked':''}> A value in each area</label>`
        +`<label class="check"><input type="radio" name="ac-measure" value="rate" ${draft.measure==='rate'?'checked':''}> A rate: events and a population, standardised first</label></fieldset>`
        +(draft.measure==='rate'?pick('ac-events','Events: the cases in each area',draft.eventsField)+pick('ac-population','Population at risk',draft.populationField)
          :pick('ac-value','The value to test',draft.valueField))
        +`<fieldset class="field"><legend class="field-label">An area that shares no border with another</legend>`
        +`<label class="check"><input type="radio" name="ac-islands" value="nearest" ${draft.islands==='nearest'?'checked':''}> Give it the nearest area as its neighbour</label>`
        +`<label class="check"><input type="radio" name="ac-islands" value="leave-out" ${draft.islands==='leave-out'?'checked':''}> Leave it out of the test</label></fieldset>`
        +`<fieldset class="field"><legend class="field-label">Each area's p-value, with many areas tested at once</legend>`
        +`<label class="check"><input type="radio" name="ac-multiplicity" value="none" ${draft.multiplicity==='none'?'checked':''}> As it is: about one area in twenty labelled by chance</label>`
        +`<label class="check"><input type="radio" name="ac-multiplicity" value="fdr" ${draft.multiplicity==='fdr'?'checked':''}> Adjusted by Benjamini and Hochberg: about one label in twenty by chance</label>`
        +`<label class="check"><input type="radio" name="ac-multiplicity" value="holm" ${draft.multiplicity==='holm'?'checked':''}> Adjusted by Holm: any label by chance at most one time in twenty</label></fieldset>`
        +`<div class="field"><label class="field-label" for="ac-shuffles">Shuffles of the values</label><input id="ac-shuffles" type="number" min="0" step="1" value="${draft.shuffles}"></div>`
        +`<div class="field"><label class="field-label" for="ac-seed">Seed</label><input id="ac-seed" type="number" min="0" step="1" value="${draft.seed}"></div>`;
      const missing=draft.measure==='rate'?!draft.eventsField||!draft.populationField:!draft.valueField;
      if(!table&&!columns.length)return {settings,preview:'<p>Run the workflow once to choose from the layer’s columns.</p>',blocked:missing};
      if(missing)return {settings,message:{tone:'warning',text:draft.measure==='rate'?'Choose the events and population columns.':'Choose the column to test.'},blocked:true};
      if(!Number.isInteger(draft.shuffles)||draft.shuffles<0)return {settings,message:{tone:'refusal',text:'The number of shuffles is a whole number, 0 or more.'},blocked:true};
      return {settings,preview:'<p>Apply, then Run, to test the layer: the result says Moran’s I, its p-value, and how many areas were labelled.</p>'};
    },
    wire:(root,draft,redraw)=>{
      root.querySelectorAll<HTMLInputElement>('input[name="ac-measure"]').forEach(r=>r.addEventListener('change',()=>{draft.measure=r.value as Draft['measure'];redraw();}));
      root.querySelectorAll<HTMLInputElement>('input[name="ac-multiplicity"]').forEach(r=>r.addEventListener('change',()=>{draft.multiplicity=r.value as Multiplicity;redraw();}));
      root.querySelectorAll<HTMLInputElement>('input[name="ac-islands"]').forEach(r=>r.addEventListener('change',()=>{draft.islands=r.value as IslandRule;redraw();}));
      const on=(id:string,key:'valueField'|'eventsField'|'populationField')=>root.querySelector<HTMLSelectElement>(`#${id}`)
        ?.addEventListener('change',e=>{draft[key]=(e.target as HTMLSelectElement).value;redraw();});
      on('ac-value','valueField');on('ac-events','eventsField');on('ac-population','populationField');
      root.querySelector<HTMLInputElement>('#ac-shuffles')?.addEventListener('change',e=>{draft.shuffles=Number((e.target as HTMLInputElement).value);redraw();});
      root.querySelector<HTMLInputElement>('#ac-seed')?.addEventListener('change',e=>{draft.seed=Number((e.target as HTMLInputElement).value);redraw();});
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='spatial_autocorrelation')return;
      t.params.measure=draft.measure;
      for(const key of ['valueField','eventsField','populationField'] as const){if(draft[key])t.params[key]=draft[key];else delete t.params[key];}
      if(draft.islands==='leave-out')t.params.islands='leave-out';else delete t.params.islands;
      if(draft.multiplicity!=='none')t.params.multiplicity=draft.multiplicity;else delete t.params.multiplicity;
      t.params.shuffles=draft.shuffles;t.params.seed=draft.seed;});},
  },esc);
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
export const autocorrelationInspector:OwnInspector<'spatial_autocorrelation'>={
  markup:(n,kit)=>{const k=kit as TableStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('autocorrelation-label',p.label||'Spatial autocorrelation'))
      +kit.section('Inputs',kit.inputs(n,{polygons:'Polygon layer, each area with its value'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(autocorrelationSettingsSentence(p))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);},
  wire:(n,kit,root)=>{root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=kit.workflow().nodes.find(x=>x.id===n.id);
    if(node?.type==='spatial_autocorrelation')openAutocorrelationConfig(kit as TableStepKit,node as WorkflowNode<'spatial_autocorrelation'>);});},
};
