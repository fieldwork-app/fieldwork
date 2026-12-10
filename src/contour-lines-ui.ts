/** CONTOUR LINES' STANDARD INSPECTOR AND DIALOG (experiment 250): the label, the raster connected, one sentence,
 *  Configure… and what the last run said; in the dialog, the interval and where it starts, or levels typed one by one,
 *  which lines are major, and how each line is drawn. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {openConfigDialog} from './config-dialog.js';
import type {ContourShape} from './contour-lines.js';
import {levelColumnFor,levelColumnsOf} from './contour-levels.js';

type Params=WorkflowNode<'contour_lines'>['params'];

export const SHAPE_WORDS:Record<ContourShape,string>={
  traced:'As traced, every crossing kept',
  simplified:'Simplified: positions closer to the line than the tolerance left out (Douglas-Peucker)',
  smoothed:'Smoothed, then simplified: corners cut once (Chaikin), then positions left out as above',
};

/** Levels typed as "100, 250, 500": numbers only, in order, each once. */
export function parseLevels(text:string):number[]|null{
  const parts=text.split(/[,;\s]+/).filter(Boolean);
  if(!parts.length)return [];
  const values=parts.map(Number);
  if(values.some(v=>!Number.isFinite(v)))return null;
  return [...new Set(values)].sort((a,b)=>a-b);
}

/** What the step will do, in one sentence. */
export function contourSettingsSentence(p:Params,table?:string,column?:string):string{
  // THE COLUMN THE RUN WILL READ (PR #41's review): the one chosen, or the one `levelColumnFor` finds, passed as `column`;
  // "the value column" was said of a wide table, whose value field is no column of it.
  const reads=p.levelColumn?.trim()||column?.trim();
  const levels=table&&!reads?`At each level in a column of ${table}, to be chosen in Configure…`:table?`At each level in "${reads}" of ${table}`:p.levels?.length?`At the levels ${p.levels.join(', ')}`:`Every ${p.interval} from ${p.base}`;
  const major=!table&&!p.levels?.length&&p.majorEvery>0?`, every ${p.majorEvery}${p.majorEvery===2?'nd':p.majorEvery===3?'rd':'th'} a major line labelled with its height`:'';
  const shape=p.shape==='traced'?'drawn as traced':p.shape==='simplified'?`simplified to within ${p.toleranceM} m`:`smoothed, then simplified to within ${p.toleranceM} m`;
  return `${levels}, in the raster's own unit${major}; lines ${shape}.`;
}

type Draft={interval:string;base:string;levels:string;majorEvery:number;shape:ContourShape;toleranceM:string;levelColumn:string};

/** The step feeding the levels port, by name, where one is connected. */
function levelTableName(kit:StepKit,nodeId:string):string|undefined{
  const w=kit.workflow(),e=w.edges.find(x=>x.to===nodeId&&x.port==='levels'),from=e&&w.nodes.find(x=>x.id===e.from);
  return from?`“${from.params.label||kit.title(from.type)}”`:undefined;
}

function openContourConfig(kit:StepKit,node:WorkflowNode<'contour_lines'>){
  const esc=kit.esc,p=node.params,table=levelTableName(kit,node.id),held=kit.tableOn(node.id,'levels');
  const columns=held?levelColumnsOf(held):[];
  openConfigDialog<Draft>({id:'contour-dialog',widget:kit.title('contour_lines'),step:p.label||kit.title('contour_lines'),
    draft:{interval:String(p.interval),base:String(p.base),levels:(p.levels??[]).join(', '),majorEvery:p.majorEvery,shape:p.shape,toleranceM:String(p.toleranceM),levelColumn:p.levelColumn??''},
    sections:draft=>{
      const typed=parseLevels(draft.levels);
      // A TABLE ON LEVELS gives them: its column is chosen here, and the interval and typed levels are not used.
      const fromTable=table?`<div class="field"><label class="field-label" for="contour-level-column">Levels from ${esc(table)}: its column</label>`
        +(columns.length?`<select id="contour-level-column"><option value="">Choose a column</option>`
          +columns.map(c=>`<option value="${esc(c)}" ${c===draft.levelColumn?'selected':''}>${esc(c)}</option>`).join('')+'</select>'
          :`<input id="contour-level-column" value="${esc(draft.levelColumn)}" placeholder="The column's name, as the table spells it">`
            +`<small>Run the workflow to choose from the table's columns of numbers.</small>`)+'</div>':'';
      if(table){
        const settings=fromTable+shapeFields(esc,draft),column=held?levelColumnFor(held,draft.levelColumn):draft.levelColumn.trim()||undefined;
        // THE TOLERANCE CHECKED HERE TOO (PR #41's review): this branch returned before it, so a negative one was applied.
        if(draft.shape!=='traced'&&!(Number(draft.toleranceM)>=0))return {settings,message:{tone:'warning',text:'The tolerance must be 0 or more metres.'},blocked:true};
        return {settings,preview:`<p>${esc(contourSettingsSentence(applied(p,draft),table,column))}</p>`};
      }
      const settings=`<div class="field"><label class="field-label" for="contour-interval">Interval, in the raster's unit</label>`
        +`<input id="contour-interval" type="number" min="0" step="any" value="${esc(draft.interval)}"></div>`
        +`<div class="field"><label class="field-label" for="contour-base">Starting from</label>`
        +`<input id="contour-base" type="number" step="any" value="${esc(draft.base)}"></div>`
        +`<div class="field"><label class="field-label" for="contour-levels">Or these levels only, separated by commas</label>`
        +`<input id="contour-levels" value="${esc(draft.levels)}" placeholder="For example 100, 250, 500"></div>`
        +`<div class="field"><label class="field-label" for="contour-major">Major lines, thicker and labelled</label><select id="contour-major">`
        +[0,2,4,5,10].map(k=>`<option value="${k}" ${k===draft.majorEvery?'selected':''}>${k?`Every ${k}${k===2?'nd':'th'} level`:'None: every line labelled'}</option>`).join('')+'</select></div>'
        +shapeFields(esc,draft);
      if(typed===null)return {settings,message:{tone:'warning',text:'The levels must be numbers, separated by commas.'},blocked:true};
      if(!typed.length&&!(Number(draft.interval)>0))return {settings,message:{tone:'warning',text:'Choose an interval greater than 0, or type the levels.'},blocked:true};
      if(!Number.isFinite(Number(draft.base)))return {settings,message:{tone:'warning',text:'Starting from must be a number.'},blocked:true};
      if(draft.shape!=='traced'&&!(Number(draft.toleranceM)>=0))return {settings,message:{tone:'warning',text:'The tolerance must be 0 or more metres.'},blocked:true};
      const ran=kit.method(node.id);
      return {settings,preview:`<p>${esc(contourSettingsSentence(applied(p,draft)))}</p>${ran?`<p>The last run: ${esc(ran)}</p>`:'<p>Run the workflow to count the lines.</p>'}`};
    },
    wire:(root,draft,redraw)=>{
      const text=(id:string,key:'interval'|'base'|'levels'|'toleranceM')=>root.querySelector<HTMLInputElement>(`#${id}`)
        ?.addEventListener('change',e=>{draft[key]=(e.target as HTMLInputElement).value;redraw();});
      text('contour-interval','interval');text('contour-base','base');text('contour-levels','levels');text('contour-tolerance','toleranceM');
      root.querySelector<HTMLSelectElement>('#contour-major')?.addEventListener('change',e=>{draft.majorEvery=Number((e.target as HTMLSelectElement).value);redraw();});
      root.querySelector<HTMLSelectElement>('#contour-shape')?.addEventListener('change',e=>{draft.shape=(e.target as HTMLSelectElement).value as ContourShape;redraw();});
      root.querySelector<HTMLInputElement|HTMLSelectElement>('#contour-level-column')?.addEventListener('change',e=>{draft.levelColumn=(e.target as HTMLInputElement).value;redraw();});
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='contour_lines')return;Object.assign(t.params,applied(t.params as Params,draft));
      if(!(t.params as Params).levels?.length)delete (t.params as Params).levels;
      if(!(t.params as Params).levelColumn)delete (t.params as Params).levelColumn;});},
  },esc);
}

function applied(p:Params,d:Draft):Params{
  const levels=parseLevels(d.levels)??[];
  return {...p,interval:Number(d.interval)||p.interval,base:Number(d.base)||0,...(levels.length?{levels}:{levels:[]}),majorEvery:d.majorEvery,
    shape:d.shape,toleranceM:Number(d.toleranceM)||0,...(d.levelColumn.trim()?{levelColumn:d.levelColumn.trim()}:{levelColumn:''})};
}

/** How each line is drawn, and its tolerance: the same whether the levels are set here or come from a table. */
function shapeFields(esc:(s:string)=>string,draft:Draft):string{
  return `<div class="field"><label class="field-label" for="contour-shape">How each line is drawn</label><select id="contour-shape">`
    +(Object.keys(SHAPE_WORDS) as ContourShape[]).map(s=>`<option value="${s}" ${s===draft.shape?'selected':''}>${esc(SHAPE_WORDS[s])}</option>`).join('')+'</select></div>'
    +(draft.shape==='traced'?'':`<div class="field"><label class="field-label" for="contour-tolerance">Tolerance, in metres</label>`
      +`<input id="contour-tolerance" type="number" min="0" step="any" value="${esc(draft.toleranceM)}"></div>`);
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
export const contourInspector:OwnInspector<'contour_lines'>={
  markup:(n,kit)=>{const k=kit as StepKit,p=n.params,why=k.unfinished(n.id),ran=k.method(n.id);
    return kit.section('Label',kit.name('contour-label',p.label||'Contour lines'))
      +kit.section('Inputs',kit.inputs(n,{raster:'A raster, such as an elevation model',levels:'A table whose column gives the levels (optional)'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(contourSettingsSentence(p,levelTableName(k,n.id),((t)=>t?levelColumnFor(t,p.levelColumn):undefined)(k.tableOn(n.id,'levels'))))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p>`);},
  wire:(n,kit,root)=>{root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=kit.workflow().nodes.find(x=>x.id===n.id);
    if(node?.type==='contour_lines')openContourConfig(kit as StepKit,node as WorkflowNode<'contour_lines'>);});},
};
