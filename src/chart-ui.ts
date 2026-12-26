/** CHART, ON THE STANDARD (experiment 186), out of app.ts (2026-11-21: touched for the series drawn together, so moved, as
 *  every widget touched is): its sentence, its Inspector, and Configure… with what is drawn and every setting, with the
 *  ids the panels held. What it reads of the application comes through ChartKit. */
import type {WorkflowNode} from './types.js';
import {escapeHtml as esc} from './html-escape.js';
import type {StepKit,OwnInspector} from './inspector-kit.js';
import type {WorkflowRun} from './results.js';
import type {BarOrder} from './results.js';
import {openConfigDialog} from './config-dialog.js';
import {DEFAULT_FIGURE_SECTIONS,type FigureSection} from './notes.js';
import {errorMessage} from './guards.js';
import {wordsHint} from './figure-words.js';
import {chartRenderer,chartOrientation,chartVegaSpec} from './chart-vega.js';
import {tableChart,chartMarkup,orderableBins} from './chart-output.js';
import {proposeChartForms,proposalOrder,chartFormOf,type ChartForm,type ChartProposal} from './chart-proposals.js';
import {scalesOf,declaredUpstream} from './column-metadata.js';
import {TYPES} from './core.js';
import {isPointForm,pointProposals,formChart,suggestedSettings,SHADE_RAMPS,type PointForm,type PointSettings,type ShadeRamp,bandValuesOf} from './chart-points.js';
/** THE MELT'S KEY, WHERE THE TABLE CAME FROM A WIDE FILE (2026-11-30, the pickers' group B): the step that read the file
 *  states it, or the last run's table carries it. Undefined for a table read long. */
function meltKeyOf(kit:{result:()=>unknown},up:WorkflowNode|undefined):string|undefined{
  if(!up)return undefined;
  if(up.type==='table_input')return (up.params as {wide?:{measureKey?:string;valueFields?:string[]}}).wide?.valueFields?.length
    ?(up.params as {wide:{measureKey:string}}).wide.measureKey:undefined;
  return ((kit.result() as {tables?:Record<string,{wide?:{measureKey:string}}>}|undefined)?.tables?.[up.id])?.wide?.measureKey;
}
/** Its values said as the file's columns. */
const asColumns=(values:string[])=>`each of its columns${values.length?`: ${values.join(', ')}`:''}`;




export interface ChartKit extends StepKit {
  /** The last run, to read. */ result:()=>WorkflowRun|undefined;
  /** The key columns a step's table carries, read without a run. */ tableKeyColumns:(node:WorkflowNode|undefined)=>string[];
  /** Each key column's values on a step's input, from its source or the last run. */
  upstreamKeyValues:(node:WorkflowNode,seen?:Set<string>,port?:string)=>Record<string,string[]>|undefined;
  /** Where the figure goes in the write-up, and the Name field, as the application draws them for every output. */
  writeUpSelect:(n:WorkflowNode)=>string; labelForm:(id:string,label:string,value:string)=>string;
  standardInputs:(n:WorkflowNode,labels?:Record<string,string>)=>string;
}

function chartControls(kit:ChartKit,n:WorkflowNode<'chart_output'>,options:{omitOrientation?:boolean}={}){
  const p=n.params;
  // AN ESTIMATE WITH ITS INTERVAL is a point and a whisker: no mark or orientation to choose (experiment 181).
  const interval=!!kit.result()?.outputs.find(o=>o.nodeId===n.id)?.chart?.interval;
  return `<div class="field"><label class="field-label" for="chart-renderer">Chart enhancement</label><select id="chart-renderer"><option value="html" ${chartRenderer(p)!=='vega-lite'?'selected':''}>Classic bars</option><option value="vega-lite" ${chartRenderer(p)==='vega-lite'?'selected':''}>Vega-Lite (experimental)</option></select></div>`+
    (chartRenderer(p)==='vega-lite'?`${interval?'':`<label class="field-label" for="chart-mark">Mark</label><select id="chart-mark"><option value="bar" ${!p.mark||p.mark==='bar'?'selected':''}>Bars</option><option value="point" ${p.mark==='point'?'selected':''}>Dots</option><option value="line" ${p.mark==='line'?'selected':''}>Line</option></select>`}
    ${options.omitOrientation||p.panelsBy||interval||p.mark==='line'?'':`<label class="field-label" for="chart-orientation">Orientation</label><select id="chart-orientation"><option value="horizontal" ${p.orientation!=='vertical'?'selected':''}>Horizontal</option><option value="vertical" ${p.orientation==='vertical'?'selected':''}>Vertical</option></select>`}
    ${(()=>{
      // AN ESTIMATE WITH ITS INTERVAL (experiment 181): for a ratio, the log scale and the line at 1 are on unless
      // turned off here. Read off the last run, as the bar order is, since the table's shape arrives with it.
      const drawn=kit.result()?.outputs.find(o=>o.nodeId===n.id)?.chart;
      if(!drawn?.interval)return '';
      return drawn.interval.ratio
        ?`<label class="check"><input type="checkbox" id="chart-log-scale" ${p.ratioScale!=='linear'?'checked':''}> Log scale for the ${esc(drawn.interval.estimate)}</label>`
          +`<label class="check"><input type="checkbox" id="chart-reference-line" ${p.referenceLine!==false?'checked':''}> A dashed line at 1, no association</label>`
          +''
        :'';
    })()}
    ${p.panelsBy||interval?'':(()=>{
      // BAR ORDER, and the control is offered only where it could act. Not with panels (experiment 174): they run
      // along time, which is the order they mean. A chart whose bins carry
      // an `order` is a SEQUENCE -- an epidemic curve's days, a band's thresholds -- and sorting
      // it by size destroys the one thing the figure is for. The last run says which this is,
      // so the control appears when the chart can be re-ordered and says why when it cannot:
      // "a control that cannot act must not look like one".
      const drawn=kit.result()?.outputs.find(o=>o.nodeId===n.id)?.chart;
      const sequence=drawn&&!orderableBins(drawn.bins);
      const option=(value:string,label:string)=>
        `<option value="${esc(value)}" ${(p.barOrder||'category')===value?'selected':''}>${esc(label)}</option>`;
      return `<label class="field-label" for="chart-bar-order">Bar order</label>`
        +`<select id="chart-bar-order"${sequence?' disabled':''}>`
        +option('category','In the table\u2019s order, numbers rising')
        +option('largest','Largest first')
        +option('smallest','Smallest first')
        +`</select>`
        +(sequence
          ?`<p class="description">These categories are a sequence, so they stay in it. Sorting an
             epidemic curve by size would lose the one thing it shows.</p>`
          :'');
    })()}
    <label class="field-label" for="chart-title">Chart title</label><input id="chart-title" maxlength="120" value="${esc(p.chartTitle||'')}" placeholder="Default: result caption">
    <label class="field-label" for="chart-subtitle">Subtitle / context</label><input id="chart-subtitle" maxlength="280" value="${esc(p.subtitle||'')}" placeholder="What this figure shows, in your words">
    ${wordsHint(esc)}
    <label class="field-label" for="chart-x-axis">Horizontal axis label</label><input id="chart-x-axis" maxlength="80" value="${esc(p.xAxisTitle||'')}" placeholder="Default from data">
    ${p.panelsBy?'':`<label class="field-label" for="chart-y-axis">Vertical axis label</label><input id="chart-y-axis" maxlength="80" value="${esc(p.yAxisTitle||'')}" placeholder="Default from data">`}
    <label><input id="chart-legend" type="checkbox" ${p.colorByCategory?'checked':''}> Color categories and show legend</label>
    <label class="field-label" for="chart-source-note">Source / method note</label><textarea spellcheck="true" id="chart-source-note" maxlength="500" rows="2" placeholder="Default: No source.">${esc(p.sourceNote||'')}</textarea>
    `:'');
}

/** CHART'S TABLE CONTROLS: which key column the bars run along, and panels with their marks and a shaded period
 *  (experiment 174). Moved into Configure… on 2026-11-09 with the same ids. */
/** THE DATES A CHART'S AXIS RUNS OVER (experiment 210), from its last run's bins where it has run, else whether it will be
 *  dated at all: a case series by day, week or month is; by day of the week or month of the year it is a cycle, not dates. */
function datedRange(kit:ChartKit,nodeId:string):{first:string;last:string}|null|'later'{
  const bins=(kit.result()?.outputs.find(o=>o.nodeId===nodeId) as {chart?:{bins:{key:string}[]}}|undefined)?.chart?.bins;
  if(bins?.length){const keys=bins.map(b=>b.key);if(!keys.every(k=>/^\d{4}-\d{2}(-\d{2})?$/.test(k)))return null;
    const pad=(k:string)=>k.length===7?`${k}-01`:k;return {first:pad(keys[0]!),last:pad(keys.at(-1)!)};}
  const up=kit.workflow().nodes.find(m=>m.id===kit.workflow().edges.find(e=>e.to===nodeId)?.from);
  // A quarter's key is 2014-Q1, not a date, so a marked date cannot be placed on it either (2026-12-16).
  if(up?.type==='case_series')return ['weekday','month-of-year','quarter'].includes(up.params.period)?null:'later';
  return null;
}
function markedDatesControls(kit:ChartKit,nodeId:string,draft:WorkflowNode<'chart_output'>['params']):string{
  const range=datedRange(kit,nodeId);
  if(!range)return '';
  const bounds=range==='later'?'':` min="${esc(range.first)}" max="${esc(range.last)}"`;
  const marks=draft.markedDates??[];
  return `<div class="config-group"><span class="inspector-section">Marked dates</span>`
    +marks.map((m,i)=>`<div class="field"><label class="field-label" for="chart-mark-date-${i}">Date</label>`
      +`<input id="chart-mark-date-${i}" type="date" data-mark-date="${i}" value="${esc(m.date)}"${bounds}>`
      +`<label class="field-label" for="chart-mark-label-${i}">Label, in your words</label>`
      +`<input id="chart-mark-label-${i}" data-mark-label="${i}" maxlength="80" value="${esc(m.label)}" placeholder="for example Pump handle removed">`
      +`<button type="button" class="button small danger" data-mark-remove="${i}">Remove</button></div>`).join('')
    +`<button type="button" class="button small" id="chart-mark-add">+ Add a date</button>`
    +`<small>A line at each date, with its label, over the chart and in its figure, as the enhanced renderer draws it; the classic bars do not.${range==='later'?' The dates the chart covers are known after a run.':''}</small></div>`;
}
/** The line across the chart, said in the step's summary. */
const levelSaid=(p:WorkflowNode<'chart_output'>['params'],interval=false):string=>{const l=p.level;if(!l)return '';
  const where=l.at==='value'?(l.value!==undefined&&Number.isFinite(l.value)?`at ${l.value}`:''):`at the ${l.at}`;
  if(!where)return '';
  return `, a dashed line ${where}${l.label?` labelled \u201c${l.label}\u201d`:''}${l.markPast&&!interval?', the bars above it coloured':''}`;};
const trendSaid=(p:WorkflowNode<'chart_output'>['params']):string=>{const t=p.trend;if(!t)return '';
  return t.kind==='moving'?`, a ${t.periods}-bar ${t.centred?'centred ':''}moving average`:`, the mean of each ${t.unit}`;};
/** A LINE ACROSS THE BARS (experiment 244, 2026-12-07): at a value the practitioner states, such as an alert threshold, or
 *  at the mean or median of the bars; labelled, and the bars above it coloured where asked. One chart only: panels carry
 *  their own lines, and series together draw a threshold that changes by period as a dashed series. */
export const levelApplies=(p:WorkflowNode<'chart_output'>['params'],interval:boolean):boolean=>
  (interval||(!p.figure||p.figure==='bars'))&&!p.panelsBy&&!p.panelColumns?.length&&chartRenderer(p)==='vega-lite';
/** ON AN ESTIMATE WITH ITS INTERVAL TOO (0.220; experiment 245): there the mean and median are of the estimates, and
 *  there are no bars to colour. */
function levelControls(draft:WorkflowNode<'chart_output'>['params'],interval=false):string{
  const l=draft.level,at=l?.at??'',of=interval?'estimates':'bars';
  const colourNote=draft.colorByCategory?' Not while each bar has its own colour.':draft.mark==='line'?' Not on a line.':'';
  return `<div class="config-group"><span class="inspector-section">A line across the chart</span>`
    +`<div class="field"><label class="field-label" for="chart-level-at">Line</label><select id="chart-level-at">`
    +([['','None'],['value','At a value I give'],['mean',`At the mean of the ${of}`],['median',`At the median of the ${of}`]] as const)
      .map(([v,t])=>`<option value="${v}" ${at===v?'selected':''}>${t}</option>`).join('')+`</select></div>`
    +(at==='value'?`<div class="field"><label class="field-label" for="chart-level-value">Value</label>`
      +`<input id="chart-level-value" type="number" step="any" value="${l?.value!==undefined&&Number.isFinite(l.value)?esc(String(l.value)):''}" placeholder="for example 8"></div>`:'')
    +(at?`<div class="field"><label class="field-label" for="chart-level-label">Label, in your words</label>`
      +`<input id="chart-level-label" maxlength="80" value="${esc(l?.label??'')}" placeholder="${at==='value'?'for example Alert threshold':'Left empty, it names the '+at+' and its value'}"></div>`
      +(interval?'':`<label class="check"><input type="checkbox" id="chart-level-past" ${l?.markPast?'checked':''} ${colourNote?'disabled':''}> Colour the bars above the line</label>`)
      +`<small>A dashed line with its label.${interval?'':` Coloured bars are also named in a legend.${colourNote}`}</small>`:'')
    +`</div>`;
}
/** THE DATES A CHART'S BARS OR PANELS RUN OVER, for its periods: a bin dated by its key or, failing that, its label (a
 *  panel's key is not a date, its label is). Else as for marked dates. */
function periodsRange(kit:ChartKit,nodeId:string):{first:string;last:string}|null|'later'{
  const bins=(kit.result()?.outputs.find(o=>o.nodeId===nodeId) as {chart?:{bins:{key:string;label:string}[]}}|undefined)?.chart?.bins;
  if(bins?.length){const at=(t:string)=>/\d{4}-\d{2}(-\d{2})?/.exec(t)?.[0];
    const dates=bins.map(b=>at(b.key)??at(b.label));if(dates.some(d=>!d))return null;
    const pad=(k:string)=>k.length===7?`${k}-01`:k;const sorted=dates.map(d=>pad(d!)).sort();return {first:sorted[0]!,last:sorted.at(-1)!};}
  return datedRange(kit,nodeId);
}
/** SHADED PERIODS (experiment 244, 2026-12-07): each a first and last day and the practitioner's own label, behind bars, a
 *  curve, series, stacked bars or panels whose axis is dates. */
function periodsControls(kit:ChartKit,nodeId:string,draft:WorkflowNode<'chart_output'>['params']):string{
  const range=periodsRange(kit,nodeId);
  if(!range)return '';
  const bounds=range==='later'?'':` min="${esc(range.first)}" max="${esc(range.last)}"`;
  const periods=draft.periods??[];
  return `<div class="config-group"><span class="inspector-section">Shaded periods</span>`
    +periods.map((p,i)=>`<div class="field"><label class="field-label" for="chart-period-from-${i}">From</label>`
      +`<input id="chart-period-from-${i}" type="date" data-period-from="${i}" value="${esc(p.from)}"${bounds}>`
      +`<label class="field-label" for="chart-period-to-${i}">To</label>`
      +`<input id="chart-period-to-${i}" type="date" data-period-to="${i}" value="${esc(p.to)}"${bounds}>`
      +`<label class="field-label" for="chart-period-label-${i}">Label, in your words</label>`
      +`<input id="chart-period-label-${i}" data-period-label="${i}" maxlength="80" value="${esc(p.label)}" placeholder="for example School holiday">`
      +`<button type="button" class="button small danger" data-period-remove="${i}">Remove</button></div>`).join('')
    +`<button type="button" class="button small" id="chart-period-add">+ Add a period</button>`
    +`<small>Shaded behind the chart, both days included, with its label. An empty From or To runs to the chart's edge.${range==='later'?' The dates the chart covers are known after a run.':''}</small></div>`;
}
/** A LINE THROUGH THE VALUES (experiment 244, 2026-12-07): a moving average, or the mean of each week, month or year, over a
 *  chart whose bars are dates. */
function trendControls(draft:WorkflowNode<'chart_output'>['params']):string{
  const t=draft.trend,chosen=!t?'':t.kind==='moving'?'moving':`mean-by-${t.unit}`;
  return `<div class="config-group"><span class="inspector-section">A line through the values</span>`
    +`<div class="field"><label class="field-label" for="chart-trend">Line</label><select id="chart-trend">`
    +([['','None'],['moving','A moving average'],['mean-by-week','The mean of each week'],['mean-by-month','The mean of each month'],['mean-by-year','The mean of each year']] as const)
      .map(([v,txt])=>`<option value="${v}" ${chosen===v?'selected':''}>${txt}</option>`).join('')+`</select></div>`
    +(t?.kind==='moving'?`<div class="field"><label class="field-label" for="chart-trend-periods">Over how many bars</label>`
      +`<input id="chart-trend-periods" type="number" min="2" step="1" value="${esc(String(t.periods))}"></div>`
      +`<label class="check"><input type="checkbox" id="chart-trend-centred" ${t.centred?'checked':''}> Centred on each bar, not over the bars before it</label>`:'')
    +(t?`<small>A dark line over the chart, named at its end.${t.kind==='moving'?' Not drawn where its bars run off the chart.':''}</small>`:'')
    +`</div>`;
}
function chartTableControls(kit:ChartKit,n:WorkflowNode<'chart_output'>):string{
  let out='';
      // WHICH COLUMN, only where there is a choice to make. A rate keys on `group` alone, so
      // asking would be asking a question with one answer.
      const table=kit.workflow().edges.find(e=>e.to===n.id&&e.port==='records');
      const upNode=table?kit.workflow().nodes.find(x=>x.id===table.from):undefined;
      // A WIDE FILE'S COLUMNS ARE NOT A CATEGORY (2026-11-30): the melt's key is offered once, below, in the file's terms.
      const melt=meltKeyOf(kit,upNode);
      const columns=table?kit.tableKeyColumns(upNode).filter(c=>c!==melt):[];
      if(columns.length>1)
        out+=`<div class="field"><label class="field-label" for="chart-key-column">Category column</label>`
          +`<select id="chart-key-column"><option value="">First column \u00b7 ${esc(columns[0])}</option>`
          +columns.map(name=>`<option value="${esc(name)}" ${n.params.keyColumn===name?'selected':''}>${esc(name)}</option>`).join('')
          +`</select><small>This table keys on ${esc(columns.join(', '))}. One bar per row either way; the column chosen is the one the bars are labelled by.</small></div>`;
      // PANELS, for variables moving together through time (experiment 174): one per value of another key column,
      // stacked on the shared axis, each on its own scale. A mark per panel, and a period shaded across them all.
      if(columns.length>1||(melt&&columns.length)){
        const p=n.params,held=kit.upstreamKeyValues(n)??{};
        const axis=p.keyColumn||columns[0]!;
        const panels=p.panelsBy?held[p.panelsBy]??[]:[];
        const pyramid=p.figure==='pyramid';
        out+=`<div class="field"><label class="field-label" for="chart-panels-by">${pyramid?'Back to back, the two groups of':'One panel per'}</label>`
          +`<select id="chart-panels-by"><option value="">${pyramid?'Choose a column with two values\u2026':'No panels \u00b7 one chart'}</option>`
          +columns.filter(name=>name!==axis).map(name=>`<option value="${esc(name)}" ${p.panelsBy===name?'selected':''}>${esc(name)}</option>`).join('')
          +(melt?`<option value="${esc(melt)}" ${p.panelsBy===melt?'selected':''}>${esc(asColumns(held[melt]??[]))}</option>`:'')
          +`</select><small>${pyramid?`Its two values sit left and right of the ${esc(axis)} bands; rows where it is blank are counted and said, not drawn.`
            :`Each value of the column gets its own panel and scale, on one shared ${esc(axis)} axis, so a count and a concentration are never drawn on one scale.`}</small></div>`
          // ONE PYRAMID PER VALUE OF A FURTHER COLUMN, AND ITS SCALE (0.223): censuses side by side, on counts or percents.
          +(pyramid?`<div class="field"><label class="field-label" for="chart-pyramids-by">One pyramid per</label>`
            +`<select id="chart-pyramids-by"><option value="">One pyramid</option>`
            +columns.filter(name=>name!==axis&&name!==p.panelsBy).map(name=>`<option value="${esc(name)}" ${p.pyramidsBy===name?'selected':''}>${esc(name)}</option>`).join('')
            +`</select><small>Each value of the column its own pyramid, side by side on the same ${esc(axis)} bands and the same scale.</small></div>`
            +`<div class="field"><label class="field-label" for="chart-pyramid-scale">Scale</label>`
            +`<select id="chart-pyramid-scale"><option value="">Count</option>`
            +`<option value="percent" ${p.pyramidScale==='percent'?'selected':''}>Percent of each pyramid's people</option></select>`
            +`<small>Percent makes pyramids of different sizes comparable: each bar is a share of its own pyramid, both sides together.</small></div>`:'')
          +(panels.length&&!pyramid
            ?panels.map(panel=>`<div class="field"><label class="field-label" for="chart-panel-mark-${esc(panel)}">Mark for ${esc(panel)}</label>`
              +`<select id="chart-panel-mark-${esc(panel)}" data-panel-mark="${esc(panel)}"><option value="">Automatic</option>`
              +`<option value="bar" ${p.panelMarks?.[panel]==='bar'?'selected':''}>Bars</option>`
              +`<option value="line" ${p.panelMarks?.[panel]==='line'?'selected':''}>Line</option></select></div>`).join('')
            :'')
          // OR ONE PANEL PER COLUMN (2026-11-15): several number columns of the table, each on its own scale along the
          // same axis, and a dashed line at a stated value in any of them (p = 0.05 on a p-value).
          // NOT OFFERED ON A WIDE FILE: its columns are panels above, and these are read from keys it does not have.
          +(!p.panelsBy&&!pyramid&&!melt?(()=>{
            const numeric=columns.filter(name=>name!==axis&&(held[name]??[]).length>0&&(held[name]??[]).every(v=>v.trim()!==''&&Number.isFinite(Number(v))));
            const chosen=p.panelColumns??[];
            if(!numeric.length&&!chosen.length)return '';
            return `<fieldset class="field"><legend class="field-label">Or one panel per column</legend>`
              +[...new Set([...chosen,...numeric])].map(name=>{const on=chosen.includes(name),line=p.panelLines?.[name];
                return `<label class="check"><input type="checkbox" data-panel-column="${esc(name)}" ${on?'checked':''}> ${esc(name)}</label>`
                  +(on?`<div class="panel-column-settings"><label class="field-label" for="chart-panel-mark-${esc(name)}">Mark for ${esc(name)}</label>`
                    +`<select id="chart-panel-mark-${esc(name)}" data-panel-mark="${esc(name)}"><option value="">Automatic</option>`
                    +`<option value="bar" ${p.panelMarks?.[name]==='bar'?'selected':''}>Bars</option>`
                    +`<option value="line" ${p.panelMarks?.[name]==='line'?'selected':''}>Line</option></select>`
                    +`<label class="field-label" for="chart-panel-line-${esc(name)}">A dashed line at</label>`
                    +`<input id="chart-panel-line-${esc(name)}" type="number" step="any" data-panel-line-value="${esc(name)}" value="${line?esc(String(line.value)):''}" placeholder="None">`
                    +`<label class="field-label" for="chart-panel-line-label-${esc(name)}">Its label</label>`
                    +`<input id="chart-panel-line-label-${esc(name)}" maxlength="60" data-panel-line-label="${esc(name)}" value="${esc(line?.label??'')}" placeholder="The value"></div>`:'');}).join('')
              +`<small>Each column its own panel and scale, on one shared ${esc(axis)} axis. A column with a blank or a word in it is not offered.</small></fieldset>`;
          })():'');
      }
  return out;
}

/** WHAT THIS CHART DRAWS, in one sentence (experiment 186). */
export function chartSentence(kit:ChartKit,n:WorkflowNode<'chart_output'>):string{
  const p=n.params,from=(port:string)=>{const e=kit.workflow().edges.find(x=>x.to===n.id&&x.port===port);const up=e&&kit.workflow().nodes.find(m=>m.id===e.from);
    return up?(up.params.label||TYPES[up.type].title):'';};
  const source=from('records')||from('series')||from('polygons');
  if(!source)return 'Nothing is connected yet, so this chart has nothing to draw.';
  if(p.figure==='flow')return `Draws ${source} as a PRISMA 2020 flow diagram: one box for each row, in its stage${p.chartTitle?`, titled \u201c${p.chartTitle}\u201d`:''}.`;
  if(p.figure==='tree')return p.tree?.id&&p.tree.parent&&p.tree.date
    ?`Draws who infected whom in ${source} as chains over time: each case at its ${p.tree.date}, joined to the case named in ${p.tree.parent}.`
    :`Draws who infected whom in ${source} as chains over time. Name the case, infector and date columns in Configure\u2026`;
  const marked=(p.markedDates?.length?`, marking ${p.markedDates.map(m=>`${m.label||m.date} on ${m.date}`).join('; ')}`:'')
    +(p.periods?.length?`, shading ${p.periods.map(x=>`${x.label||'a period'} from ${x.from||'the start'} to ${x.to||'the end'}`).join('; ')}`:'');
  if(p.figure==='series'){const drawn=Object.entries(p.seriesMarks??{}).filter(([,m])=>m).map(([v,m])=>`${v} as ${m==='bar'?'bars':m==='dashed'?'a dashed line':'a line'}`);
    return `Draws ${source} as series together on one scale${p.panelsBy?`, one per ${p.panelsBy}`:''}${drawn.length?`: ${drawn.join(', ')}`:''}`
      +`${p.signals?.from&&p.signals.on?`, a triangle on ${p.signals.on} where ${p.signals.from} is 1`:''}${marked}${p.chartTitle?`, titled \u201c${p.chartTitle}\u201d`:''}.`;}
  if(isPointForm(p.figure)){const s=p.points??{},picked=s.pickBy?`; a ${s.pickBy} can be picked out`:'';
    return (p.figure==='dots'?`Draws every row of ${source} as a dot${s.along?` along ${s.along}`:''}${s.colourBy?`, one colour for each ${s.colourBy}`:''}`
      :p.figure==='strip'?`Draws the range of each ${s.rows??'row'} in ${source}, a mark for each value, ordered by its median`
      :p.figure==='heatmap'?`Draws ${source} as a heat map${s.rows&&s.along?` of ${s.rows} by ${s.along}`:''}${s.oneAtATime?`, one ${s.oneAtATime} at a time`:''}`
      :p.figure==='band'?`Draws ${source} as a middle line and its range${s.along?` along ${s.along}`:''}${s.bandBy&&s.bandMid?`: ${s.bandBy===meltKeyOf(kit,kit.workflow().nodes.find(x=>x.id===kit.workflow().edges.find(e=>e.to===n.id&&e.port==='records')?.from))?'':`${s.bandBy} `}${s.bandMid} as the line, shaded from ${s.bandLow??'?'} to ${s.bandHigh??'?'}`:''}${s.colourBy?`, one colour for each ${s.colourBy}`:''}${s.steps?', as steps':''}`
      :`Draws ${source} as two numbers against each other${s.pairBy?`: ${s.pairX} across, ${s.pairY} up`:s.x?`: ${s.x} across, the value up`:''}`)
      +(s.shadeBy?`, shaded by ${s.shadeBy}`:'')
      +picked+(p.chartTitle?`, titled \u201c${p.chartTitle}\u201d`:'')+'.';}
  if(p.figure==='stacked')return `Draws ${source} as stacked bars, one per period, divided by the values the series is split by${marked}${p.chartTitle?`, titled \u201c${p.chartTitle}\u201d`:''}.`;
  if(p.figure==='pyramid')return p.panelsBy
    ?`Draws ${source} as a population pyramid${p.pyramidsBy?`, one per ${p.pyramidsBy}`:''}: ${p.keyColumn||'each band'} up the middle, the two groups of ${p.panelsBy} back to back${p.pyramidScale==='percent'?`, each bar a percent of its pyramid's people`:''}.`
    :`Draws ${source} as a population pyramid. Name the column whose two groups sit back to back in Configure\u2026`;
  return `Draws ${source} as ${chartRenderer(p)==='vega-lite'&&p.mark==='point'?'dots':chartRenderer(p)==='vega-lite'&&p.mark==='line'?'a line':'bars'}${p.panelsBy?`, one panel per ${p.panelsBy}`:p.panelColumns?.length?`, one panel each for ${p.panelColumns.join(' and ')}`:''}${Object.entries(p.panelLines??{}).map(([c,l])=>`, a dashed line at ${l.value} on ${c}`).join('')}${levelSaid(p,!!(kit.result()?.outputs.find(o=>o.nodeId===n.id) as {chart?:{interval?:unknown}}|undefined)?.chart?.interval)}${trendSaid(p)}${marked}${p.chartTitle?`, titled \u201c${p.chartTitle}\u201d`:''}.`;
}


/** CHART'S CONFIGURATION DIALOG (experiment 186, 2026-11-09): what is drawn (bars, or a transmission tree), and every
 *  setting the old panels held, with their ids, on a draft written by Apply. */

export function openChartConfig(kit:ChartKit,nodeId:string){
  const node=(kit.workflow().nodes.find(x=>x.id===nodeId) as WorkflowNode<'chart_output'>);
  type Draft=WorkflowNode<'chart_output'>['params']&{view?:'map'|'table'|'bars'};
  const records=kit.workflow().edges.find(e=>e.to===nodeId&&e.port==='records');
  // A CASE SERIES ON TABLE is drawn as a curve by its periods; the bars, pyramid and tree are for other tables.
  const curve=kit.workflow().nodes.find(x=>x.id===records?.from)?.type==='case_series';
  // DRAW, QUESTION FIRST (experiment 210's proposer, 2026-11-13): the forms that suit what arrived at the last run come
  // first, each named by the question it answers, and the reason for the one chosen is said beneath.
  const upstream=kit.workflow().nodes.find(x=>x.id===records?.from);
  const arrivedTable=records?kit.result()?.tables?.[records.from] as import('./data-table.js').DataTable|undefined:undefined;
  // What the sources declared about these columns, followed here by name (experiment 211).
  const declaredScales=scalesOf(declaredUpstream(kit.workflow().nodes,kit.workflow().edges,nodeId));
  const proposals=curve?proposeChartForms({kind:'series',splitBy:(upstream as WorkflowNode<'case_series'>).params.splitBy})
    :arrivedTable?proposeChartForms({kind:'table',table:arrivedTable,scales:declaredScales}):null;
  const formValue=(f:ChartForm)=>curve?(f==='stacked'||f==='series'||isPointForm(f)?f:''):f;
  const drawField=(draft:WorkflowNode<'chart_output'>['params'])=>{
    const chosen:ChartForm=chartFormOf(draft,curve);
    // A SERIES DRAWN AS A POINT FORM (0.219): the charts example's Lasagna Plot is a heat map of a series. The list for a
    // series offered only the curves, so none was selected and Draw showed "Epidemic curve" over a heat map.
    const pointChosen=curve&&isPointForm(chosen)?pointProposals(arrivedTable??{keys:[],rows:[]}).filter(p=>p.form===chosen):[];
    const listed=[...(proposals??proposeChartForms(curve?{kind:'series'}:{kind:'table',table:{keys:[],rows:[]}})),...pointChosen];
    const option=(p:ChartProposal)=>`<option value="${formValue(p.form)}" ${p.form===chosen?'selected':''}>${esc(p.question)} ${esc(p.name)}</option>`;
    const ordered=proposalOrder(listed),fit=ordered.filter(p=>p.fits),rest=ordered.filter(p=>!p.fits);
    const said=listed.find(p=>p.form===chosen);
    return `<div class="field"><label class="field-label" for="${curve?'chart-series-figure':'chart-figure'}">Draw</label>`
      +`<select id="${curve?'chart-series-figure':'chart-figure'}">`
      +(proposals?`<optgroup label="Suits these data">${fit.map(option).join('')}</optgroup>`
        +(rest.length?`<optgroup label="Needs other data">${rest.map(option).join('')}</optgroup>`:'')
        :listed.map(option).join(''))
      +`</select><small data-draw-because>${proposals&&said?esc(said.fits?`Suits these data: ${said.because}.`:`This ${said.because}.`)
        :'Run the workflow once to see which of these suit the data.'}</small></div>`;
  };
  // ONE PREVIEW AT A TIME: each redraw finalizes the last, which would otherwise keep its listeners.
  let previewView:{finalize:()=>void}|undefined;
  const drawChartPreview=async(host:HTMLElement,draft:WorkflowNode<'chart_output'>['params'])=>{
    previewView?.finalize();previewView=undefined;
    const drawn=kit.result()?.outputs.find(o=>o.nodeId===nodeId) as {chart?:import('./results.js').ChartSummary;tree?:import('./transmission-tree.js').TransmissionTree}|undefined;
    const sourceId=kit.workflow().edges.find(e=>e.to===nodeId)?.from;
    const context={sourceId,runId:kit.result()?.runId,sourceLabel:kit.workflow().nodes.find(n=>n.id===sourceId)?.params.label};
    let spec:object;
    // THE FLOW DIAGRAM, drawn as the run draws it, from the table that arrived.
    if(draft.figure==='flow'){
      if(!arrivedTable){host.innerHTML='<p class="muted">Run the workflow once to see the flow.</p>';return;}
      const {flowOf,flowSvg}=await import('./prisma-flow.js');
      try{host.innerHTML=flowSvg(flowOf(arrivedTable),esc,draft.chartTitle||'',draft.sourceNote||'');}
      catch(e){host.innerHTML=`<p class="notice">${esc(errorMessage(e))}</p>`;}
      return;
    }
    if(draft.figure==='tree'){
      const t=draft.tree;
      if(!t?.id||!t.parent||!t.date||!arrivedTable){host.innerHTML='<p class="muted">Choose the case id, infected-by and date columns to see the tree.</p>';return;}
      const {transmissionTree}=await import('./transmission-tree.js');
      const {treeVegaSpec}=await import('./chart-vega.js');
      spec=treeVegaSpec(transmissionTree(arrivedTable,t),draft,context);
    }else{
      // What a setting changes in the counting itself, the key column or the panels, is recounted from the last run's
      // table; everything else is drawn from the chart the run made.
      let chart=drawn?.chart;
      const recount=!curve&&arrivedTable&&!(arrivedTable as {chart?:unknown}).chart
        &&(draft.keyColumn!==node.params.keyColumn||draft.panelsBy!==node.params.panelsBy||draft.pyramidsBy!==node.params.pyramidsBy
          ||(draft.panelColumns??[]).join('\u0000')!==(node.params.panelColumns??[]).join('\u0000')||!chart);
      if(isPointForm(draft.figure)&&arrivedTable)chart=formChart(arrivedTable,draft.figure,draft.points);
      // LEAVING A ROW FORM: the run's chart is that form's, so the preview is rebuilt from what arrived, a chart made upstream
      // first, as the run will (Copilot's second review of PR #15: Bars previewed the last row form).
      else if(chart?.points&&arrivedTable){const up=arrivedTable as import('./data-table.js').DataTable&{chart?:import('./results.js').ChartSummary;series?:unknown};
        chart=up.series?(await import('./case-series.js')).seriesChart(up.series as Parameters<typeof import('./case-series.js').seriesChart>[0])
          :up.chart??tableChart(arrivedTable,draft.keyColumn,draft.panelsBy,declaredScales,draft.panelColumns,draft.figure==='pyramid'?draft.pyramidsBy:undefined);}
      else if(recount)chart=tableChart(arrivedTable!,draft.keyColumn,draft.panelsBy,declaredScales,draft.panelColumns,draft.figure==='pyramid'?draft.pyramidsBy:undefined);
      if(!chart){host.innerHTML='<p class="muted">Run the workflow to preview this chart here.</p>';return;}
      if(draft.barOrder&&draft.barOrder!=='category')chart={...chart,barOrder:draft.barOrder};
      if(chartRenderer(draft)==='html'){host.innerHTML=chartMarkup(chart,esc,chartOrientation(draft));return;}
      spec=chartVegaSpec(chart,draft,context);
    }
    const {default:embed}=await import('vega-embed');
    if(!host.isConnected)return;
    const view=await embed(host,spec as never,{mode:'vega-lite',renderer:'svg',actions:false,tooltip:true});
    if(!host.isConnected){view.finalize();return;}
    previewView=view;
  };
  // A CASE, ITS SOURCE AND ITS DATE ARE COLUMNS OF THE FILE (2026-11-30): never the melt's measure key.
  const ran=records?kit.result()?.tables?.[records.from] as import('./data-table.js').DataTable|undefined:undefined;
  const made=ran?.wide?.measureKey;
  const columns=records?[...new Set([...kit.tableKeyColumns(kit.workflow().nodes.find(x=>x.id===records.from)),
    ...(ran?.keys??[]),
    ...Object.keys(kit.upstreamKeyValues(node,new Set(),'records')??{})])].filter(c=>c!==made):[];
  openConfigDialog<Draft>({
    // AN OLD SHADE OPENS AS ONE PERIOD WITH NO LABEL (2026-12-07), and is written back as a period.
    id:'chart-config',widget:'Chart',step:node.params.label||TYPES.chart_output.title,draft:(()=>{const d=structuredClone(node.params);
      if(d.shade){if(!d.periods&&(d.shade.from||d.shade.to))d.periods=[{from:d.shade.from,to:d.shade.to,label:''}];delete d.shade;}return d;})(),
    sections:draft=>{
      const shown={...node,params:draft} as WorkflowNode<'chart_output'>;
      const tree=draft.figure==='tree';
      const pick=(id:string,key:'id'|'parent'|'date',label:string,hint:string)=>
        `<div class="field"><label class="field-label" for="${id}">${label}</label><select id="${id}" data-tree="${key}">`
        +`<option value="">Choose a column\u2026</option>`
        +columns.map(c=>`<option value="${esc(c)}" ${draft.tree?.[key]===c?'selected':''}>${esc(c)}</option>`).join('')
        +`</select><small>${hint}</small></div>`;
      const settings=(records?drawField(draft):'')
        +(draft.figure==='flow'
          // THE FLOW TAKES ITS BOXES FROM THE TABLE: only its title and note are set here.
          ?`<div class="field"><label class="field-label" for="chart-title">Chart title</label><input id="chart-title" maxlength="120" value="${esc(draft.chartTitle||'')}"></div>`+wordsHint(esc)
            +`<div class="field"><label class="field-label" for="chart-source-note">Source / method note</label><input id="chart-source-note" maxlength="300" value="${esc(draft.sourceNote||'')}"></div>`
          :tree
          ?(columns.length?'':'<p class="notice">Run the workflow once to list the table\u2019s columns.</p>')
            +pick('chart-tree-id','id','Case id','One row per case.')
            +pick('chart-tree-parent','parent','Infected by','The case id of the infector; empty where none is recorded.')
            +pick('chart-tree-date','date','Date','Year-month-day, such as the date of onset.')
            +`<div class="field"><label class="field-label" for="chart-tree-none">Written where no source is recorded (optional)</label>`
            +`<input id="chart-tree-none" data-tree="none" value="${esc(draft.tree?.none??'')}" placeholder="for example none recorded">`
            +`<small>An empty cell always means none.</small></div>`
            // THE TREE'S TITLE AND SOURCE NOTE, as any chart's (2026-11-12: the tree offered neither, and drew its default).
            +`<div class="field"><label class="field-label" for="chart-title">Chart title</label><input id="chart-title" maxlength="120" value="${esc(draft.chartTitle||'')}" placeholder="Who infected whom"></div>`+wordsHint(esc)
            +`<div class="field"><label class="field-label" for="chart-source-note">Source / method note</label><input id="chart-source-note" maxlength="300" value="${esc(draft.sourceNote||'')}"></div>`
          :isPointForm(draft.figure)?pointControls(draft.figure,draft.points??{},columns,arrivedTable,made)+pointTitles(draft)
          :(draft.figure==='series'?seriesControls(kit,shown,curve):chartTableControls(kit,shown))+chartControls(kit,shown,{omitOrientation:curve||draft.figure==='series'})
            +(curve?`<div class="field"><label class="field-label" for="series-orientation">Bars</label>`
              +`<select id="series-orientation"><option value="vertical" ${chartOrientation(draft)==='vertical'?'selected':''}>Vertical \u00b7 periods along the bottom</option>`
              +`<option value="horizontal" ${chartOrientation(draft)==='horizontal'?'selected':''}>Horizontal \u00b7 periods down the side</option></select></div>`:'')
            +markedDatesControls(kit,nodeId,draft)
            +periodsControls(kit,nodeId,draft)
            +((interval=>levelApplies(draft,interval)?levelControls(draft,interval)+(!interval&&periodsRange(kit,nodeId)?trendControls(draft):''):'')(
              !!(kit.result()?.outputs.find(o=>o.nodeId===nodeId) as {chart?:{interval?:unknown}}|undefined)?.chart?.interval)))
        // WHERE ITS FIGURE GOES IN THE WRITE-UP, set here as Map sets it (the Inspector audit, 2026-12-04, inspector-7).
        +kit.writeUpSelect(shown);
      // THE CHART ITSELF, AS IT WILL LOOK (the practitioner, 2026-11-13: "The ability to preview the Chart would be extremely
      // useful"). The last run, drawn with the settings being edited, as Map's preview is; nothing is run again.
      const preview=kit.result()?.outputs.some(o=>o.nodeId===nodeId)||arrivedTable
        ?'<div id="chart-config-preview" class="chart-config-preview"></div><p class="muted">The last run, drawn with the settings above. Apply keeps them; nothing is run again.</p>'
        :'<p class="muted">Run the workflow to preview this chart here. It is drawn in Results when the workflow runs.</p>';
      return {settings,preview};
    },
    wire:(root,draft,redraw)=>{
      root.querySelector<HTMLSelectElement>('#output-section')?.addEventListener('change',e=>{const chosen=(e.target as HTMLSelectElement).value as FigureSection|'none';
        if(chosen===DEFAULT_FIGURE_SECTIONS.chart_output)delete draft.section;else draft.section=chosen;});
      const on=(selector:string,fn:(el:HTMLInputElement&HTMLSelectElement&HTMLTextAreaElement)=>void)=>
        root.querySelectorAll<HTMLInputElement&HTMLSelectElement&HTMLTextAreaElement>(selector).forEach(el=>el.addEventListener('change',()=>{fn(el);redraw();}));
      on('#chart-series-figure',el=>{if(el.value==='stacked'||el.value==='series'||isPointForm(el.value)){draft.figure=el.value;draft.renderer='vega-lite';}else delete draft.figure;});
      on('#chart-figure',el=>{if(el.value==='tree'||el.value==='flow'||el.value==='pyramid'||el.value==='series'){draft.figure=el.value;if(el.value!=='tree'&&el.value!=='flow')draft.renderer='vega-lite';}
        // EVERY ROW A MARK (experiment 235): chosen with the columns that suit each role filled in, to change here.
        // Each form's own columns: switching from one to another fills the new one's afresh, since a range needs its rows
        // and a heat map its column along the top, which the dots never set (found by tests/chart-points.browser.mjs).
        else if(isPointForm(el.value)){const was=draft.figure;draft.figure=el.value;draft.renderer='vega-lite';
          if(arrivedTable&&(!draft.points||was!==el.value))draft.points=suggestedSettings(arrivedTable,el.value);
          // A TABLE READ WIDE has its low, middle and high as three of its columns: the values of its measure key, which is
          // never offered as a column of its own (2026-11-30), so it is chosen here (data-1, 2026-12-26).
          if(el.value==='band'&&made){const kept={...draft.points};if(kept.bandBy!==made){delete kept.bandLow;delete kept.bandMid;delete kept.bandHigh;}
            draft.points={...kept,bandBy:made};}}
        else delete draft.figure;});
      on('[data-points-check]',el=>{const key=el.dataset.pointsCheck as 'outline'|'listed'|'steps';draft.points={...draft.points,[key]:(el as HTMLElement as HTMLInputElement).checked};});
      on('[data-points]',el=>{const key=el.dataset.points as keyof PointSettings,points:PointSettings={...draft.points};
        if(key==='matchOn'){const held=new Set(points.matchOn??[]);if((el as HTMLElement as HTMLInputElement).checked)held.add(el.value);else held.delete(el.value);points.matchOn=[...held];}
        else if(el.value)(points as Record<string,string>)[key]=el.value;else delete points[key];
        if(key==='pairBy'){delete points.pairX;delete points.pairY;}
        // A COLUMN OF THREE VALUES FILLS THE THREE: a projection's quantiles are its low, middle and high in their order.
        if(key==='bandBy'){delete points.bandLow;delete points.bandMid;delete points.bandHigh;
          const b=arrivedTable&&el.value?bandValuesOf(arrivedTable,el.value):undefined;
          if(b){points.bandLow=b.low;points.bandMid=b.mid;points.bandHigh=b.high;}}
        draft.points=points;});
      // SERIES TOGETHER: the column the series come from, a mark for each, and the periods to mark.
      on('#chart-series-by',el=>{if(el.value)draft.panelsBy=el.value;else delete draft.panelsBy;delete draft.seriesMarks;delete draft.signals;});
      on('[data-series-mark]',el=>{const marks={...(draft.seriesMarks??{})},name=el.dataset.seriesMark!;
        if(el.value)marks[name]=el.value as 'bar'|'line'|'dashed';else delete marks[name];
        if(Object.keys(marks).length)draft.seriesMarks=marks;else delete draft.seriesMarks;});
      on('[data-series-signal]',el=>{const signals={from:'',on:'',...draft.signals,[el.dataset.seriesSignal!]:el.value.trim()};
        if(signals.from||signals.on)draft.signals=signals;else delete draft.signals;});
      on('[data-tree]',el=>{draft.tree={id:'',parent:'',date:'',...draft.tree,[el.dataset.tree!]:el.value};});
      on('#chart-renderer',el=>{draft.renderer=el.value as 'html'|'vega-lite';if(draft.renderer==='html')draft.mark='bar';});
      on('#chart-mark',el=>{draft.mark=el.value as 'bar'|'point'|'line';});
      on('#chart-orientation',el=>{draft.orientation=el.value as 'horizontal'|'vertical';});
      on('#series-orientation',el=>{draft.orientation=el.value as 'horizontal'|'vertical';});
      on('#chart-key-column',el=>{if(el.value)draft.keyColumn=el.value;else delete draft.keyColumn;});
      on('#chart-panels-by',el=>{if(el.value)draft.panelsBy=el.value;else{delete draft.panelsBy;delete draft.panelMarks;}
        if(draft.pyramidsBy===draft.panelsBy)delete draft.pyramidsBy;});
      on('#chart-pyramids-by',el=>{if(el.value)draft.pyramidsBy=el.value;else delete draft.pyramidsBy;});
      on('#chart-pyramid-scale',el=>{if(el.value==='percent')draft.pyramidScale='percent';else delete draft.pyramidScale;});
      on('[data-panel-mark]',el=>{const marks={...(draft.panelMarks||{})};if(el.value)marks[el.dataset.panelMark!]=el.value as 'bar'|'line';else delete marks[el.dataset.panelMark!];
        if(Object.keys(marks).length)draft.panelMarks=marks;else delete draft.panelMarks;});
      on('[data-panel-column]',el=>{const name=el.dataset.panelColumn!,held=new Set(draft.panelColumns??[]);
        if((el as HTMLElement as HTMLInputElement).checked)held.add(name);else{held.delete(name);
          if(draft.panelLines){const {[name]:_,...rest}=draft.panelLines;if(Object.keys(rest).length)draft.panelLines=rest;else delete draft.panelLines;}}
        if(held.size)draft.panelColumns=[...held];else delete draft.panelColumns;});
      on('[data-panel-line-value]',el=>{const name=el.dataset.panelLineValue!,raw=el.value.trim(),lines={...(draft.panelLines||{})};
        if(raw===''||!Number.isFinite(Number(raw)))delete lines[name];else lines[name]={value:Number(raw),label:lines[name]?.label??''};
        if(Object.keys(lines).length)draft.panelLines=lines;else delete draft.panelLines;});
      on('[data-panel-line-label]',el=>{const name=el.dataset.panelLineLabel!,at=draft.panelLines?.[name];
        if(at)draft.panelLines={...draft.panelLines,[name]:{...at,label:el.value.trim()}};});
      // SHADED PERIODS: each a first and last day and a label; added and removed here, kept on Apply.
      on('[data-period-from]',el=>{const at=Number(el.dataset.periodFrom),list=[...(draft.periods??[])];list[at]={...list[at]!,from:el.value};draft.periods=list;});
      on('[data-period-to]',el=>{const at=Number(el.dataset.periodTo),list=[...(draft.periods??[])];list[at]={...list[at]!,to:el.value};draft.periods=list;});
      on('[data-period-label]',el=>{const at=Number(el.dataset.periodLabel),list=[...(draft.periods??[])];list[at]={...list[at]!,label:el.value.trim()};draft.periods=list;});
      root.querySelectorAll<HTMLButtonElement>('[data-period-remove]').forEach(b=>b.addEventListener('click',()=>{
        const list=(draft.periods??[]).filter((_p,i)=>i!==Number(b.dataset.periodRemove));
        if(list.length)draft.periods=list;else delete draft.periods;redraw();}));
      root.querySelector<HTMLButtonElement>('#chart-period-add')?.addEventListener('click',()=>{
        draft.periods=[...(draft.periods??[]),{from:'',to:'',label:''}];redraw();});
      on('#chart-log-scale',el=>{if(el.checked)delete draft.ratioScale;else draft.ratioScale='linear';});
      on('#chart-reference-line',el=>{if(el.checked)delete draft.referenceLine;else draft.referenceLine=false;});
      on('#chart-bar-order',el=>{draft.barOrder=el.value as BarOrder;});
      // THE LINE ACROSS THE CHART: where it sits, its value, its label, and whether the bars above it are coloured.
      on('#chart-level-at',el=>{if(!el.value){delete draft.level;return;}
        draft.level={label:'',...draft.level,at:el.value as 'value'|'mean'|'median'};if(el.value!=='value')delete draft.level.value;});
      on('#chart-level-value',el=>{if(!draft.level)return;const raw=el.value.trim();
        if(raw===''||!Number.isFinite(Number(raw)))delete draft.level.value;else draft.level.value=Number(raw);});
      on('#chart-level-label',el=>{if(draft.level)draft.level.label=el.value.trim();});
      on('#chart-trend',el=>{const v=el.value;if(!v){delete draft.trend;return;}
        draft.trend=v==='moving'?{kind:'moving',periods:draft.trend?.kind==='moving'?draft.trend.periods:7}:{kind:'mean-by',unit:v.replace('mean-by-','') as 'week'|'month'|'year'};});
      on('#chart-trend-periods',el=>{const n=Math.floor(Number(el.value));if(draft.trend?.kind==='moving'&&n>=2)draft.trend={...draft.trend,periods:n};});
      on('#chart-trend-centred',el=>{if(draft.trend?.kind==='moving'){const {centred:_,...rest}=draft.trend;draft.trend=el.checked?{...rest,centred:true}:rest;}});
      on('#chart-level-past',el=>{if(draft.level){if(el.checked)draft.level.markPast=true;else delete draft.level.markPast;}});
      for(const [selector,key] of [['#chart-title','chartTitle'],['#chart-subtitle','subtitle'],['#chart-x-axis','xAxisTitle'],['#chart-y-axis','yAxisTitle'],['#chart-source-note','sourceNote']] as const)
        on(selector,el=>{draft[key]=el.value.trim();});
      on('#chart-legend',el=>{draft.colorByCategory=el.checked;});
      on('#output-view',el=>{draft.view=el.value as Draft['view'];});
      // MARKED DATES (experiment 210): each a day and the practitioner's own label; added and removed here, kept on Apply.
      on('[data-mark-date]',el=>{const at=Number(el.dataset.markDate),list=[...(draft.markedDates??[])];list[at]={...list[at]!,date:el.value};draft.markedDates=list;});
      on('[data-mark-label]',el=>{const at=Number(el.dataset.markLabel),list=[...(draft.markedDates??[])];list[at]={...list[at]!,label:el.value.trim()};draft.markedDates=list;});
      root.querySelectorAll<HTMLButtonElement>('[data-mark-remove]').forEach(b=>b.addEventListener('click',()=>{
        const list=(draft.markedDates??[]).filter((_m,i)=>i!==Number(b.dataset.markRemove));
        if(list.length)draft.markedDates=list;else delete draft.markedDates;redraw();}));
      const previewHost=root.querySelector<HTMLElement>('#chart-config-preview');
      if(previewHost)void drawChartPreview(previewHost,draft).catch(e=>{if(previewHost.isConnected)previewHost.textContent=`The preview could not be drawn: ${errorMessage(e)}`;});
      root.querySelector<HTMLButtonElement>('#chart-mark-add')?.addEventListener('click',()=>{
        const range=datedRange(kit,nodeId);draft.markedDates=[...(draft.markedDates??[]),{date:range&&range!=='later'?range.first:'',label:''}];redraw();});
    },
    apply:draft=>{
      const {view,...params}=draft;
      if(view&&view!=='bars'){kit.change(w=>{const index=w.nodes.findIndex(x=>x.id===nodeId);
        w.nodes[index]={...w.nodes[index]!,type:'output',params:{label:params.label,view}} as never;});return;}
      // A date added and left empty is not kept: a marked date is a day.
      if(params.markedDates){params.markedDates=params.markedDates.filter(m=>/^\d{4}-\d{2}-\d{2}$/.test(m.date));if(!params.markedDates.length)delete params.markedDates;}
      // A period added and left with neither day is not kept.
      if(params.periods){params.periods=params.periods.filter(p=>p.from||p.to);if(!params.periods.length)delete params.periods;}
      kit.change(w=>{(w.nodes.find(x=>x.id===nodeId) as WorkflowNode<'chart_output'>).params=params;});
    },
  },esc);
}


/** SERIES TOGETHER'S SETTINGS (2026-11-21): the column whose values are the series (a split case series has its own), a
 *  mark for each, bars, a line or a dashed line, or not drawn, and the periods to mark where one series is 1. */
function seriesControls(kit:ChartKit,n:WorkflowNode<'chart_output'>,curve:boolean):string{
  const p=n.params;
  const records=kit.workflow().edges.find(e=>e.to===n.id&&e.port==='records');
  const up=kit.workflow().nodes.find(x=>x.id===records?.from);
  const melt=meltKeyOf(kit,up);
  const columns=up?kit.tableKeyColumns(up).filter(c=>c!==melt):[];
  const drawn=(kit.result()?.outputs.find(o=>o.nodeId===n.id) as {chart?:{panels?:string[]}}|undefined)?.chart?.panels;
  const by=curve?(up?.type==='case_series'?up.params.splitBy:undefined):p.panelsBy;
  const values=by?[...new Set([...(drawn??[]),...((kit.upstreamKeyValues(n)??{})[by]??[])])]:[];
  const option=(value:string,label:string,current:string|undefined)=>`<option value="${esc(value)}"${(current??'')===value?' selected':''}>${esc(label)}</option>`;
  let out=curve?(by?`<p class="description">One series for each value of ${esc(by)}, as Cases by period splits it.</p>`
      :'<p class="notice">Split the series by a column in Cases by period to draw several together.</p>')
    :`<div class="field"><label class="field-label" for="chart-series-by">One series per</label><select id="chart-series-by">`
      +option('','Choose a column…',p.panelsBy)+columns.map(c=>option(c,c,p.panelsBy)).join('')
      +(melt?option(melt,asColumns((kit.upstreamKeyValues(n)??{})[melt]??[]),p.panelsBy):'')+'</select>'
      +'<small>Each value of the column a series, on one scale: draw together only what is measured in the same unit.</small></div>';
  if(!values.length)return out+(by?'<p class="muted">Run the workflow once to list the series.</p>':'');
  out+='<fieldset class="field"><legend class="field-label">How each series is drawn</legend>'
    +values.map(v=>`<label class="field-label" for="chart-series-mark-${esc(v)}">${esc(v)}</label>`
      +`<select id="chart-series-mark-${esc(v)}" data-series-mark="${esc(v)}">`
      +option('',Object.keys(p.seriesMarks??{}).length?'Not drawn':'A line (every series, until one is chosen)',p.seriesMarks?.[v])
      +option('bar','Bars',p.seriesMarks?.[v])+option('line','A line',p.seriesMarks?.[v])+option('dashed','A dashed line',p.seriesMarks?.[v])+'</select>').join('')
    +'</fieldset>'
    +'<fieldset class="field"><legend class="field-label">Mark the periods where a series is 1 (optional)</legend>'
    +'<label class="field-label" for="chart-signal-from">Where this series is 1</label><select id="chart-signal-from" data-series-signal="from">'
    +option('','No marks',p.signals?.from)+values.map(v=>option(v,v,p.signals?.from)).join('')+'</select>'
    +'<label class="field-label" for="chart-signal-on">A triangle on</label><select id="chart-signal-on" data-series-signal="on">'
    +option('','Choose a series…',p.signals?.on)+values.map(v=>option(v,v,p.signals?.on)).join('')+'</select>'
    +`<label class="field-label" for="chart-signal-label">Its label, in your words</label><input id="chart-signal-label" data-series-signal="label" maxlength="40" value="${esc(p.signals?.label??'')}" placeholder="signal">`
    +'<small>A signal from Detect unusual counts is 1 on the days it signals.</small></fieldset>';
  return out;
}

/** CHART'S INSPECTOR, out of app.ts (2026-11-26): the name, which is the Results tab's, and its place in the write-up;
 *  its inputs; one sentence and Configure…, which holds every setting; and what the last run drew. */
export const chartInspector:OwnInspector<'chart_output'>={
  markup:(n,kitIn)=>{
    const kit=kitIn as ChartKit,label=n.params.label||'Chart';
    const drawn=kit.result()?.outputs.find(o=>o.nodeId===n.id),why=kit.unfinished(n.id);
    return kit.section('Label',kit.labelForm('chart-label','Label',label))
      +kit.section('Inputs',kit.standardInputs(n,{decisions:'Reasoning result'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(chartSentence(kit,n))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure\u2026</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why?`The last run could not compute this step: ${why}`
        :drawn?`Shown in Results, under "${label}".`:'Not run yet.')}</p>`);
  },
  wire:(n,kitIn,root)=>{
    root.querySelector('#configure-step')?.addEventListener('click',()=>openChartConfig(kitIn as ChartKit,n.id));
  },
};


/** EVERY ROW A MARK'S SETTINGS (experiment 235): the columns each form reads, as selects of the table's columns. */
function pointControls(form:PointForm,s:PointSettings,columns:readonly string[],table?:import('./data-table.js').DataTable,wideKey?:string):string{
  const select=(key:keyof PointSettings,label:string,hint:string,optional=true)=>
    `<div class="field"><label class="field-label" for="chart-points-${key}">${label}</label><select id="chart-points-${key}" data-points="${key}">`
    +`<option value="">${optional?'None':'Choose a column\u2026'}</option>`
    +columns.map(c=>`<option value="${esc(c)}" ${s[key]===c?'selected':''}>${esc(c)}</option>`).join('')+`</select><small>${hint}</small></div>`;
  const values=(column?:string)=>column&&table?[...new Set(table.rows.map(r=>r.key[column]??'').filter(v=>v!==''))]:[];
  const value=(key:'pairX'|'pairY'|'bandLow'|'bandMid'|'bandHigh',label:string,of=s.pairBy)=>`<div class="field"><label class="field-label" for="chart-points-${key}">${label}</label>`
    +`<select id="chart-points-${key}" data-points="${key}"><option value="">Choose a value\u2026</option>`
    +values(of).map(v=>`<option value="${esc(v)}" ${s[key]===v?'selected':''}>${esc(v)}</option>`).join('')+'</select></div>';
  const pick=select('pickBy','Pick out','A value of this column can be picked from a list under the chart, or by clicking a mark.');
  const notice=columns.length?'':'<p class="notice">Run the workflow once to list the table\u2019s columns.</p>';
  // THE RAMP AND THE EDGE (the practitioner, 2026-12-01: "change the hue of the points like in Python seaborn or
  // matplotlib to make the points more visible or be able to give it a dark border").
  const ramp=`<div class="field"><label class="field-label" for="chart-points-ramp">Colour ramp</label><select id="chart-points-ramp" data-points="ramp">`
    +(Object.entries(SHADE_RAMPS) as [ShadeRamp,string][]).map(([k,label])=>`<option value="${k==='ordered'?'':k}" ${(s.ramp??'ordered')===k?'selected':''}>${esc(label)}</option>`).join('')
    +'</select><small>Every one runs light to dark and is read by colour-blind readers.</small></div>';
  const edge=`<label class="check"><input type="checkbox" id="chart-points-outline" data-points-check="outline" ${(s.outline??!!s.shadeBy)?'checked':''}> A dark edge round each mark</label>`;
  const shade=select('shadeBy','Shade by a number','A column of numbers, light to dark, such as cases per 100,000. Not with Colour by.')
    +(s.shadeBy?ramp:'')+edge;
  if(form==='dots')return notice+select('along','Along the bottom','A column of dates.',false)
    +select('colourBy','Colour by','At most six values, one colour each.')+shade+pick;
  if(form==='strip')return notice+select('rows','One row for each','Rows are ordered by each one\u2019s median, highest first.',false)
    +select('colourBy','Colour by','At most six values, one colour each.')+pick;
  if(form==='band')return notice+select('along','Along the bottom','A column of numbers, such as years, or of dates.',false)
    +(wideKey?value('bandLow','The low, a column',wideKey)+value('bandMid','The middle, a column, drawn as the line',wideKey)+value('bandHigh','The high, a column',wideKey)
      :select('bandBy','Low, middle and high from','The column whose values say which row is the low, the middle and the high of each point.',false)
      +(s.bandBy?value('bandLow','The low',s.bandBy)+value('bandMid','The middle, drawn as the line',s.bandBy)+value('bandHigh','The high',s.bandBy):''))
    +select('colourBy','Colour by','At most six values, a line and a range each.')
    +`<label class="check"><input type="checkbox" id="chart-points-steps" data-points-check="steps" ${s.steps?'checked':''}> As steps, each value held until the next, as a survival curve</label>`+pick;
  if(form==='heatmap')return notice+select('rows','One row for each',s.listed?'Rows are in the table\u2019s order.':'Rows are ordered by each one\u2019s median, highest first.',false)
    +select('along','Along the top','A column of dates, or of categories.',false)
    +select('oneAtATime','One at a time','Its values are a choice under the chart; one cell each per row and column.')
    +`<label class="check"><input type="checkbox" id="chart-points-listed" data-points-check="listed" ${s.listed?'checked':''}> Rows and columns in the table\u2019s order</label>`+ramp+pick;
  return notice+select('x','Numbers across','A column of numbers, the value up. Or pair two values of a column, below.')
    +select('pairBy','Or pair two values of','One value across, the other up, row by row.')
    +(s.pairBy?value('pairX','Across')+value('pairY','Up')
      +`<fieldset class="field"><legend class="field-label">Paired on the rows that agree on</legend>`
      +columns.filter(c=>c!==s.pairBy).map(c=>`<label class="check"><input type="checkbox" data-points="matchOn" value="${esc(c)}" ${s.matchOn?.includes(c)?'checked':''}> ${esc(c)}</label>`).join('')
      +'</fieldset>':'')
    +select('colourBy','Colour by','At most six values, one colour each.')+shade+pick;
}
const pointTitles=(p:WorkflowNode<'chart_output'>['params'])=>
  `<div class="field"><label class="field-label" for="chart-title">Chart title</label><input id="chart-title" maxlength="120" value="${esc(p.chartTitle||'')}" placeholder="Default: result caption"></div>`
  +`<div class="field"><label class="field-label" for="chart-subtitle">Subtitle / context</label><input id="chart-subtitle" maxlength="280" value="${esc(p.subtitle||'')}" placeholder="What this figure shows, in your words"></div>`
  +wordsHint(esc)
  +`<div class="field"><label class="field-label" for="chart-x-axis">Horizontal axis label</label><input id="chart-x-axis" maxlength="80" value="${esc(p.xAxisTitle||'')}" placeholder="Default from data"></div>`
  +`<div class="field"><label class="field-label" for="chart-y-axis">Vertical axis label</label><input id="chart-y-axis" maxlength="80" value="${esc(p.yAxisTitle||'')}" placeholder="Default from data"></div>`
  +`<div class="field"><label class="field-label" for="chart-source-note">Source / method note</label><textarea spellcheck="true" id="chart-source-note" maxlength="500" rows="2" placeholder="Default: No source.">${esc(p.sourceNote||'')}</textarea></div>`;
