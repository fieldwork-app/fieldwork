/** CONTOUR LINES' STANDARD INSPECTOR AND DIALOG (experiment 250): the label, the raster connected, one sentence,
 *  Configure… and what the last run said; in the dialog, the interval and where it starts, or levels typed one by one,
 *  which lines are major, and how each line is drawn. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {openConfigDialog} from './config-dialog.js';
import type {ContourShape} from './contour-lines.js';
import {levelColumnFor,levelColumnsOf} from './contour-levels.js';
import {nodeInputs,outputOf,portAccepts} from './core.js';
import type {Workflow} from './types.js';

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
  // THE AREA BELOW EACH LEVEL (2026-12-10): polygons, drawn as traced.
  if(p.yields==='below')return `The area below each level, as polygons: ${levels.charAt(0).toLowerCase()+levels.slice(1)}, in the raster's own unit; drawn as traced`
    // DEPTH IN BANDS (2026-12-10).
    +(p.bandStep?`, with bands every ${p.bandStep} below each level, shaded by depth.`:'.');
  return `${levels}, in the raster's own unit${major}; lines ${shape}.`;
}

const BAND_WARNING='Bands below each level are a step greater than 0, or empty for one area per level.';
const badBand=(d:Draft)=>d.yields==='below'&&d.bandStep.trim()!==''&&!(Number(d.bandStep)>0&&Number.isFinite(Number(d.bandStep)));
type Draft={interval:string;base:string;levels:string;majorEvery:number;shape:ContourShape;toleranceM:string;levelColumn:string;yields:'lines'|'below';bandStep:string};

/** The step feeding the levels port, by name, where one is connected. */
function levelTableName(kit:StepKit,nodeId:string):string|undefined{
  const w=kit.workflow(),e=w.edges.find(x=>x.to===nodeId&&x.port==='levels'),from=e&&w.nodes.find(x=>x.id===e.from);
  return from?`“${from.params.label||kit.title(from.type)}”`:undefined;
}

/** THE CONNECTIONS ONWARD THAT THE OTHER OUTPUT WOULD NOT FIT (2026-12-10): lines go where lines go, polygons where
 *  polygons go. Said in the dialog, and removed on Apply, as "Incompatible node connection" refused the change. */
function unfitting(w:Workflow,node:WorkflowNode<'contour_lines'>,yields:'lines'|'below'){
  const given=outputOf({...node,params:{...node.params,yields:yields==='below'?'below':undefined}} as WorkflowNode);
  return w.edges.filter(e=>{if(e.from!==node.id)return false;const to=w.nodes.find(x=>x.id===e.to);
    return !to||!portAccepts(nodeInputs(to).find(([port])=>port===e.port)?.[1],given);});
}

function openContourConfig(kit:StepKit,node:WorkflowNode<'contour_lines'>){
  const esc=kit.esc,p=node.params,table=levelTableName(kit,node.id),held=kit.tableOn(node.id,'levels');
  const columns=held?levelColumnsOf(held):[];
  const dropped=(d:Draft)=>{const w=kit.workflow();return unfitting(w,node,d.yields).map(e=>{const to=w.nodes.find(x=>x.id===e.to);
    return `\u201c${to?.params.label||(to?kit.title(to.type):e.to)}\u201d`;});};
  openConfigDialog<Draft>({id:'contour-dialog',widget:kit.title('contour_lines'),step:p.label||kit.title('contour_lines'),
    draft:{interval:String(p.interval),base:String(p.base),levels:(p.levels??[]).join(', '),majorEvery:p.majorEvery,shape:p.shape,toleranceM:String(p.toleranceM),levelColumn:p.levelColumn??'',yields:p.yields==='below'?'below':'lines',bandStep:p.bandStep?String(p.bandStep):''},
    sections:draft=>{
      const typed=parseLevels(draft.levels);
      // A TABLE ON LEVELS gives them: its column is chosen here, and the interval and typed levels are not used.
      const fromTable=table?`<div class="field"><label class="field-label" for="contour-level-column">Levels from ${esc(table)}: its column</label>`
        +(columns.length?`<select id="contour-level-column"><option value="">Choose a column</option>`
          +columns.map(c=>`<option value="${esc(c)}" ${c===draft.levelColumn?'selected':''}>${esc(c)}</option>`).join('')+'</select>'
          :`<input id="contour-level-column" value="${esc(draft.levelColumn)}" placeholder="The column's name, as the table spells it">`
            +`<small>Run the workflow to choose from the table's columns of numbers.</small>`)+'</div>':'';
      if(table){
        const settings=yieldsField(esc,draft,dropped(draft))+fromTable+shapeFields(esc,draft),column=held?levelColumnFor(held,draft.levelColumn):draft.levelColumn.trim()||undefined;
        // THE TOLERANCE CHECKED HERE TOO (PR #41's review): this branch returned before it, so a negative one was applied.
        if(draft.yields!=='below'&&draft.shape!=='traced'&&!(Number(draft.toleranceM)>=0))return {settings,message:{tone:'warning',text:'The tolerance must be 0 or more metres.'},blocked:true};
        if(badBand(draft))return {settings,message:{tone:'warning',text:BAND_WARNING},blocked:true};
        return {settings,preview:`<p>${esc(contourSettingsSentence(applied(p,draft),table,column))}</p>`};
      }
      const settings=yieldsField(esc,draft,dropped(draft))+`<div class="field"><label class="field-label" for="contour-interval">Interval, in the raster's unit</label>`
        +`<input id="contour-interval" type="number" min="0" step="any" value="${esc(draft.interval)}"></div>`
        +`<div class="field"><label class="field-label" for="contour-base">Starting from</label>`
        +`<input id="contour-base" type="number" step="any" value="${esc(draft.base)}"></div>`
        +`<div class="field"><label class="field-label" for="contour-levels">Or these levels only, separated by commas</label>`
        +`<input id="contour-levels" value="${esc(draft.levels)}" placeholder="For example 100, 250, 500"></div>`
        +(draft.yields==='below'?'':`<div class="field"><label class="field-label" for="contour-major">Major lines, thicker and labelled</label><select id="contour-major">`
        +[0,2,4,5,10].map(k=>`<option value="${k}" ${k===draft.majorEvery?'selected':''}>${k?`Every ${k}${k===2?'nd':'th'} level`:'None: every line labelled'}</option>`).join('')+'</select></div>')
        +shapeFields(esc,draft);
      if(typed===null)return {settings,message:{tone:'warning',text:'The levels must be numbers, separated by commas.'},blocked:true};
      if(!typed.length&&!(Number(draft.interval)>0))return {settings,message:{tone:'warning',text:'Choose an interval greater than 0, or type the levels.'},blocked:true};
      if(!Number.isFinite(Number(draft.base)))return {settings,message:{tone:'warning',text:'Starting from must be a number.'},blocked:true};
      if(draft.yields!=='below'&&draft.shape!=='traced'&&!(Number(draft.toleranceM)>=0))return {settings,message:{tone:'warning',text:'The tolerance must be 0 or more metres.'},blocked:true};
      if(badBand(draft))return {settings,message:{tone:'warning',text:BAND_WARNING},blocked:true};
      const ran=kit.method(node.id);
      return {settings,preview:`<p>${esc(contourSettingsSentence(applied(p,draft)))}</p>${ran?`<p>The last run: ${esc(ran)}</p>`:'<p>Run the workflow to count the lines.</p>'}`};
    },
    wire:(root,draft,redraw)=>{
      const text=(id:string,key:'interval'|'base'|'levels'|'toleranceM')=>root.querySelector<HTMLInputElement>(`#${id}`)
        ?.addEventListener('change',e=>{draft[key]=(e.target as HTMLInputElement).value;redraw();});
      root.querySelector<HTMLInputElement>('#contour-band-step')?.addEventListener('change',e=>{draft.bandStep=(e.target as HTMLInputElement).value;redraw();});
      text('contour-interval','interval');text('contour-base','base');text('contour-levels','levels');text('contour-tolerance','toleranceM');
      root.querySelector<HTMLSelectElement>('#contour-major')?.addEventListener('change',e=>{draft.majorEvery=Number((e.target as HTMLSelectElement).value);redraw();});
      root.querySelector<HTMLSelectElement>('#contour-yields')?.addEventListener('change',e=>{draft.yields=(e.target as HTMLSelectElement).value==='below'?'below':'lines';redraw();});
      root.querySelector<HTMLSelectElement>('#contour-shape')?.addEventListener('change',e=>{draft.shape=(e.target as HTMLSelectElement).value as ContourShape;redraw();});
      root.querySelector<HTMLInputElement|HTMLSelectElement>('#contour-level-column')?.addEventListener('change',e=>{draft.levelColumn=(e.target as HTMLInputElement).value;redraw();});
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='contour_lines')return;
      const gone=new Set(unfitting(w,t as WorkflowNode<'contour_lines'>,draft.yields).map(e=>e.id));w.edges=w.edges.filter(e=>!gone.has(e.id));
      Object.assign(t.params,applied(t.params as Params,draft));
      if(!(t.params as Params).levels?.length)delete (t.params as Params).levels;
      if(!(t.params as Params).levelColumn)delete (t.params as Params).levelColumn;
      if((t.params as Params).yields!=='below')delete (t.params as Params).yields;
      if(!(t.params as Params).bandStep)delete (t.params as Params).bandStep;});},
  },esc);
}

function applied(p:Params,d:Draft):Params{
  const levels=parseLevels(d.levels)??[];
  return {...p,interval:Number(d.interval)||p.interval,base:Number(d.base)||0,...(levels.length?{levels}:{levels:[]}),majorEvery:d.majorEvery,
    shape:d.shape,toleranceM:Number(d.toleranceM)||0,...(d.levelColumn.trim()?{levelColumn:d.levelColumn.trim()}:{levelColumn:''}),
    ...(d.yields==='below'?{yields:'below' as const}:{yields:undefined}),
    ...(d.yields==='below'&&Number(d.bandStep)>0?{bandStep:Number(d.bandStep)}:{bandStep:undefined})};
}

/** WHAT IT GIVES (2026-12-10): lines, or the area below each level as polygons. */
function yieldsField(esc:(s:string)=>string,draft:Draft,dropped:string[]=[]):string{
  return `<div class="field"><label class="field-label" for="contour-yields">It gives</label><select id="contour-yields">`
    +`<option value="lines"${draft.yields==='lines'?' selected':''}>${esc('A line at each level')}</option>`
    +`<option value="below"${draft.yields==='below'?' selected':''}>${esc('The area below each level, as polygons')}</option></select>`
    +(draft.yields==='below'?'<small>A cell at the level is not below it. A cell with no value is left out, as a hole.</small>':'')
    +(dropped.length?`<small>${esc(`The connection to ${dropped.join(' and ')} takes ${draft.yields==='below'?'lines':'polygons'}: Apply removes it. Connect the ${draft.yields==='below'?'polygons':'lines'} again there.`)}</small>`:'')+'</div>';
}

/** How each line is drawn, and its tolerance: the same whether the levels are set here or come from a table. Polygons
 *  are drawn as traced, so the fields are not shown for them. */
function shapeFields(esc:(s:string)=>string,draft:Draft):string{
  // DEPTH IN BANDS (2026-12-10, the practitioner: "Depth, in bands"), where it gives the area below.
  if(draft.yields==='below')return `<div class="field"><label class="field-label" for="contour-band-step">Bands below each level, every</label>`
    +`<input id="contour-band-step" type="number" min="0" step="any" value="${esc(draft.bandStep)}" placeholder="Empty: one area per level">`
    +`<small>In the raster's unit, such as 0.5 for every half metre. Each band is the area at least that far below the level, shaded by its depth, in blues unless the Map chooses other colours.</small></div>`;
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
