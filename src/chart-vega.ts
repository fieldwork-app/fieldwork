import {orderOf} from './select-rows.js';
import {filledParams,figureWords} from './figure-words.js';
import type {ChartSummary} from './results.js';
import {generationColours} from './presentation.js';
import type {WorkflowNode} from './types.js';
import appPackage from '../package.json';
import {orderBins} from './chart-output.js';
import {FIGURE_PALETTE,FIGURE_ROLE,FIGURE_TYPE,FIGURE_GRID,TUFTE_AXIS} from './presentation.js';
import {pointVegaSpec} from './chart-points.js';
import {lowest,highest} from './extremes.js';

type ChartParams=WorkflowNode<'chart_output'>['params'];
type VegaChart={finalize:()=>void};
let current:VegaChart|null=null;
let generation=0;
/** The shared figure palette, so a chart and the map beside it agree. It was a Tableau-flavoured
 *  eight of its own until 2026-10-13, which meant a map and a chart from the same worked example
 *  could not go on one page. */
const colors=FIGURE_PALETTE;
/** Which way the bars run, and what decides it when nobody has said.
 *
 *  **Vertical, for every kind of bar chart.** Changed on 2026-10-13 on the practitioner's
 *  instruction. The earlier default split: a case series ran vertical, because that is how every
 *  outbreak report draws an epidemic curve, and categorical bars ran horizontal, on the argument
 *  that a long category label has room to be read lying down.
 *
 *  That argument is real but it is not the common case, and it made one widget answer the same
 *  question two ways depending on an input mode a reader cannot see. A bar chart has counts rising
 *  from a baseline; that is what a reader expects to meet, and the long-label case is a reason to
 *  CHANGE the orientation rather than a reason to default to it.
 *
 *  It remains a default and not a rule: the Inspector offers both for either kind, and a long
 *  category label is the case to switch for. */
/** Which renderer draws a chart when nobody has said.
 *
 *  **Vega-Lite, from 2026-10-13**, on the practitioner's instruction. The classic HTML bars remain
 *  and remain selectable; they are no longer what a practitioner meets first.
 *
 *  The reason is not that one is prettier. The HTML bars ignore every presentation field -- no
 *  title, no subtitle, no axis titles, no source note -- and have no figure export, so a chart
 *  drawn on them cannot be handed to anybody or leave the application the way a map can. Defaulting
 *  to them meant the presentation stage was off by default.
 *
 *  It also makes the receipt complete by default: `fw:rendererSpecification` is written only for a
 *  Vega-Lite chart, so before this a default chart's receipt recorded that a chart existed without
 *  recording what it drew. */
export const chartRenderer=(params:{renderer?:'html'|'vega-lite'}):'html'|'vega-lite'=>
  params.renderer??'vega-lite';

export const chartOrientation=(params:{orientation?:'horizontal'|'vertical'}):'horizontal'|'vertical'=>
  params.orientation??'vertical';

/** THE DEFAULT IS WHAT MOST FIGURES PUBLISH WITH, so it has to be publishable.
 *
 *  This read `Source: curve · run 8e86bd09-1d3f-4a2b-8e06-b3beadf90b41` -- a node id and a run
 *  UUID. Both are provenance and neither is a source: a reader meeting the figure cannot tell
 *  what `curve` is, and the run id identifies this execution rather than the data. The
 *  practitioner, 2026-10-25: *"This chart from Hagelloch is not publish friendly"*.
 *
 *  The map's default already did this correctly -- it names the upstream labels and points at the
 *  evidence for method -- so this follows it rather than inventing a second convention. The run
 *  id is not lost: it is in the receipt, which is where a reader checking reproducibility looks
 *  and where a reader of the figure does not. */
export function chartSourceNote(given:ChartParams,_sourceId?:string,_sourceLabel?:string){
  const params=filledParams(given,figureWords());
  if(params.sourceNote?.trim())return params.sourceNote.trim();
  // NO SOURCE WRITTEN, SAID SO (0.231; the practitioner, 2026-12-14: "name source when written, otherwise say \"no
  // source\""). It named the step before it, "Source: Tabular data.": a step's name, not a source. Where the data came
  // from is the receipt's to trace; the figure says only what was written of it.
  return 'No source.';
}

/** STILL BEING REPORTED, SAID ON THE FIGURE (S4; 0.234 item 4). Where the study design declares the latest period
 *  incomplete, `seriesChart` marks that period's bins and this sentence goes under the title, because a figure is
 *  handed on without the run that made it: a fainter bar nobody was told about is a difference, not a finding. The
 *  reasoning stays in the Methods note. Undefined where nothing was declared, so a mark always means something. */
export function stillReportedNote(chart:ChartSummary):string|undefined{
  const bin=chart.bins.find(b=>b.incomplete);
  return bin&&`The last period, ${bin.label}, is still being reported: its count is a count so far and not a total.`;
}

/** A deliberately small, offline Vega-Lite profile over already computed bins.
 *
 *  One exception, added 2026-10-10 as a prototype: `bandMeasure: 'difference'` puts a
 *  **declarative transform** in the spec rather than computing upstream. Nested travel-time
 *  bands give cumulative counts — a location one minute from the pump is inside all four
 *  rings — and the case study's own bar chart shows the difference between neighbouring
 *  bands instead (NB04 cell 19 subtracts `prev_count` as it walks outward).
 *
 *  Computing it upstream would have been the house style. The transform is defensible here
 *  because the whole spec is already recorded in the receipt as `fw:rendererSpecification`,
 *  so a Vega-Lite `window`/`calculate` pair is more inspectable than the same arithmetic
 *  buried in TypeScript: a reader of the provenance sees the subtraction stated. Whether
 *  that trade is right is what the experiment is for
 *  ([87](../docs/experiments/87-declarative-chart-transforms.md)).
 *
 *  It never changes the axis quietly. The measure is renamed, the caption says so, and the
 *  receipt carries a distinct `fw:chartMeasureKind`. */
/** Breaks a line of title text to the width the plot is drawn at.
 *
 *  Vega-Lite leaves a long subtitle to run off the edge, where it is cut rather than wrapped. The
 *  character width is approximate -- 14px Helvetica averages near 7.3px a character -- and erring
 *  short costs a line break, while erring long costs a clipped sentence. */
export function wrapToWidth(value:string,width:number):string[]{
  const max=Math.max(24,Math.floor(width/7.3));
  const lines:string[]=[];let line='';
  for(const word of value.split(/\s+/)){
    if(!line)line=word;
    else if((line+' '+word).length<=max)line+=' '+word;
    else{lines.push(line);line=word;}
  }
  if(line)lines.push(line);
  return lines;
}

/** WEEKS BY THEIR FIRST DAY (2026-12-07): case series names a week "Week beginning 2024-07-01", and under a bar the label
 *  was cut to "Week beginning …", losing the date. The date goes under the bar and "week beginning" into the axis title,
 *  once; the tooltip and the table keep the whole label. A title the practitioner typed is kept as typed. */
const WEEK_PREFIX='Week beginning ';
const weekly=(labels:string[])=>labels.length>0&&labels.every(l=>l.startsWith(WEEK_PREFIX));
const weekTitle=(title:string|null|undefined)=>!title?'Week beginning':/\bweek$/i.test(title)?`${title} beginning`:`${title}, week beginning`;
const weekAxis=(labels:string[],own:string|undefined,fallback:string|null|undefined)=>weekly(labels)
  ?{title:own||weekTitle(fallback),labelExpr:`replace(datum.label,${JSON.stringify(WEEK_PREFIX)},'')`}
  :{title:own||fallback||null};

export function chartVegaSpec(chart:ChartSummary,given:ChartParams,context:{sourceId?:string;runId?:string;sourceLabel?:string;width?:number}={}){
  const params=filledParams(given,figureWords());
  if(chartRenderer(params)!=='vega-lite')throw new Error('Vega-Lite rendering is not selected.');
  if(chart.points)return pointVegaSpec(chart,params,{sourceNote:chartSourceNote(params,context.sourceId,context.sourceLabel)});
  if(chart.panels?.length&&params.figure==='pyramid')return pyramidVegaSpec(chart,params,context);
  if(chart.panels?.length&&params.figure==='stacked')return stackedVegaSpec(chart,params,context);
  if(chart.panels?.length&&params.figure==='series')return seriesVegaSpec(chart,params,context);
  if(chart.panels?.length)return panelVegaSpec(chart,params,context);
  if(chart.interval)return intervalVegaSpec(chart,params,context);
  // A LINE runs along the categories in their order, left to right (the practitioner, 2026-11-12: Chart offered no line).
  const mark=params.mark||'bar',orientation=mark==='line'?'vertical':chartOrientation(params);
  if(!['bar','point','line'].includes(mark)||!['horizontal','vertical'].includes(orientation))throw new Error('Unsupported chart encoding.');
  // A NEGATIVE VALUE IS NOT A MALFORMED ONE. This refused `b.count<0` until 2026-10-31, which
  // made the one quantity a before-and-after produces -- a change -- undrawable: Snow's 1849
  // against 1854 gives Southwark and Vauxhall +197 and Lambeth -125, and the step stopped the
  // whole run rather than the figure. The practitioner: *"There should be a way to present bars
  // with positive and negative values."* What is still refused is what was always wrong: a
  // value that is not finite, a bin with no label, and more bins than a figure can carry.
  // NO CAP ON THE BARS (the practitioner, 2026-12-07): at most 100 until then, so six months of daily counts could not be
  // one chart. Draw times measured in experiment 244; case series makes up to 5,000 periods.
  if(!Array.isArray(chart.bins)||chart.bins.some(b=>!Number.isFinite(b.count)||typeof b.label!=='string'||typeof b.key!=='string'))throw new Error('Chart requires labelled, finite bins.');
  if(new Set(chart.bins.map(b=>b.key)).size!==chart.bins.length)throw new Error('Chart categories require unique stable keys.');
  if(params.colorByCategory&&chart.bins.length>colors.length)throw new Error(`Category legend supports at most ${colors.length} distinct categories, and this chart has ${chart.bins.length}. The palette is six validated hues rather than eight, because the yellow and the black fell outside the usable lightness band; past six the honest move is to group the tail upstream rather than invent a seventh hue. Turn off the legend, or reduce the categories.`);
  const labels=chart.bins.map(b=>b.label),duplicateLabels=new Set(labels).size!==labels.length;
  const difference=params.bandMeasure==='difference';
  const ordered=[...chart.bins].sort((a,b)=>(a.order??0)-(b.order??0));
  if(difference){
    if(!chart.bins.every(b=>Number.isFinite(b.order)))
      throw new Error('A band difference needs every bin to carry a travel time. These bins are not nested bands.');
    if(new Set(chart.bins.map(b=>b.order)).size!==chart.bins.length)
      throw new Error('Two bands share a travel time, so there is no order to take differences along.');
    // Nesting is proved from the counts rather than assumed: an outer band of a nested set
    // cannot hold fewer records than the band inside it, and a difference would go negative.
    for(let i=1;i<ordered.length;i++)
      if(ordered[i].count<ordered[i-1].count)
        throw new Error(`These bands are not nested: ${ordered[i].label} holds fewer records (${ordered[i].count}) than ${ordered[i-1].label} (${ordered[i-1].count}), so differences between them would be negative.`);
  }
  // ORDERED HERE TOO, which it was not. `orderBins` ran in `chartMarkup` and nowhere else, so the
  // figure a reader actually sees -- this renderer draws the Results tab and the exported SVG --
  // kept the bins in arrival order whatever the practitioner chose. Caught on the South London
  // 1849/1854 chart, which asked for `smallest` and drew largest-first. `orderBins` leaves a
  // sequence alone, so the epidemic curve and the travel-time bands are unaffected, and the
  // difference chart keeps its own nesting sort.
  const source=difference?ordered:orderBins(chart.bins,chart.barOrder);
  // THE NUMBER EACH BAR SHOWS: its count, or for a band difference its count less the band inside it.
  const shown=source.map((b,i)=>difference?b.count-(i?source[i-1]!.count:0):b.count);
  const level=levelOf(params.level,shown);
  const pastName=level?`${level.name}`:'';
  const markPast=!!level&&!!params.level?.markPast&&!params.colorByCategory&&mark!=='line';
  const sideOf=(n:number)=>n>level!.value?`Above ${pastName}`:`At or below ${pastName}`;
  const values=source.map((b,i)=>({key:b.key,label:b.label,displayLabel:duplicateLabels?`${b.label} (${b.key})`:b.label,count:b.count,...(b.order===undefined?{}:{order:b.order}),
    ...(b.incomplete?{incomplete:true}:{}),...(markPast?{past:sideOf(shown[i]!)}:{})}));
  // A PERIOD STILL BEING REPORTED IS DRAWN FAINTER (S4; 0.234 item 4), under the sentence `stillReportedNote` puts in
  // the subtitle. Fill opacity rather than a second hue: the bar is the same quantity, not a different category, and
  // the colour channel is already spoken for by `markPast` and by colouring each category.
  const provisional=chart.bins.some(b=>b.incomplete)
    ?{fillOpacity:{condition:{test:'datum.incomplete',value:.5},value:1}}:{};
  // LABELS THAT FIT. Vega-Lite thins overlapping labels by default on quantitative and temporal
  // axes and NOT on nominal ones, so a date axis modelled as categories -- which an epidemic
  // curve is -- draws every label and they collide. 87 daily bins across the plot width rendered
  // as a solid band of overlapping text, reported 2026-10-25 on the Hagelloch measles curve.
  //
  // `parity` drops every other label and repeats until they fit, so the ones that remain are
  // evenly spaced and the axis stays readable at any bin count. No data is hidden: the bars are
  // all drawn and the tooltip names each one.
  // AND EACH NAME WHOLE (the label review, 2026-12-14): Vega-Lite cuts a label at 180 pixels by default, so Snow's
  // water companies read "Lambeth Company and S…", a limit nobody chose. 0 is no limit.
  const categoryAxis={labelOverlap:'parity' as const,labelSeparation:2,labelLimit:0};
  // IN ORDER BY THE SCALE'S DOMAIN, not a sort list (2026-12-07): Vega-Lite turns a sort list into one expression as long
  // as the list, and past about 1,000 bars that expression overflowed the stack and nothing was drawn.
  const weeks=weekly(values.map(b=>b.displayLabel)),weekLabels=weeks?{labelExpr:`replace(datum.label,${JSON.stringify(WEEK_PREFIX)},'')`}:{};
  const category={field:'displayLabel',type:'nominal' as const,sort:null,scale:{domain:values.map(b=>b.displayLabel)},
    axis:{...categoryAxis,...weekLabels,...(weeks?{}:levelCategoryLabels(values.map(v=>v.displayLabel),orientation,context.width))}};
  const categoryName=weeks?weekTitle(chart.categoryTitle):chart.categoryTitle||'Category';
  // FROM ZERO, AND BELOW IT WHERE A VALUE IS (the chart gallery audit, 2026-12-06): held at zero, a negative bar was drawn
  // outside the plot, below it or over the labels. Vega's scale includes zero by default, so it is only not held there.
  const quantity={field:difference?'bandCount':'count',type:'quantitative' as const,
    scale:values.some(v=>v.count<0)||(level!==undefined&&level.value<0)?{zero:true}:{domainMin:0}};
  // THE AXIS SAYS WHAT THE NUMBER IS. "Recorded count" over deaths per 1,000 people is a wrong
  // label on a right figure, and the unit was available the whole time.
  const quantityTitle=difference
    ?(chart.field==='total'?'Numeric total in this band alone':'Records in this band alone')
    :chart.measure==='value'?(chart.unit?.trim()||chart.valueTitle?.trim()||'Value')
    :(chart.field==='total'?'Recorded numeric total':chart.valueTitle?.trim()||'Recorded count');
  // lag over the bands innermost-first, then subtract. The first band has no inner
  // neighbour, so its difference is its own count.
  const transform=difference?{transform:[
    {window:[{op:'lag' as const,field:'count',as:'innerCount'}],sort:[{field:'order',order:'ascending' as const}]},
    {calculate:'datum.count - (datum.innerCount == null ? 0 : datum.innerCount)',as:'bandCount'},
  ]}:{};
  const pastTooltip=markPast?[{field:'past',type:'nominal' as const,title:level!.name}]:[];
  const color=markPast?{color:{field:'past',type:'nominal' as const,scale:{domain:[`At or below ${pastName}`,`Above ${pastName}`],range:[FIGURE_ROLE.primary,FIGURE_ROLE.attention]},legend:{title:null,orient:'top' as const,labelLimit:400,...(orientation==='horizontal'?{offset:28}:{})}}}
    :params.colorByCategory?{color:{field:'displayLabel',type:'nominal' as const,scale:{domain:values.map(v=>v.displayLabel),range:colors.slice(0,values.length)},legend:{title:'Category'}}}:{};
  const sourceNote=chartSourceNote(params,context.sourceId,context.sourceLabel);
  const chartWidth=Math.min(560,Math.max(300,chart.bins.length*72));
  const chartHeight=orientation==='horizontal'?Math.max(140,chart.bins.length*38):280;
  const spec={
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',
    // Stated so an exported figure carries its own surface. Without it the SVG is transparent
    // and takes the colour of whatever it is dropped onto, which for a figure meant to be
    // handed to somebody is a defect rather than a convenience.
    background:FIGURE_ROLE.background,
    description:difference?`${chart.caption} Shown as the difference between neighbouring bands, computed in the specification.`:chart.caption,
    data:{values},
    ...transform,
    // Vega-Lite does not wrap title text: a subtitle longer than the plot runs off the right edge
    // and is simply cut. Found by exporting the Snow curve and looking at it -- "the pump handle was
    // removed on 8 Septem". `subtitle` takes an array of lines, so the wrapping is done here, at the
    // width the chart is actually drawn.
    title:{text:params.chartTitle?.trim()||chart.caption,
      subtitle:[params.subtitle?.trim(),stillReportedNote(chart),sourceNote].filter((part):part is string=>!!part)
        .flatMap(part=>wrapToWidth(part,chartWidth)),
      anchor:'start' as const},
    mark:mark==='line'?{type:'line' as const,point:{filled:true,size:50,...(params.colorByCategory?{}:{color:FIGURE_ROLE.primary})},strokeWidth:2,
        ...(params.colorByCategory?{}:{color:FIGURE_ROLE.primary})}
      :{type:mark,filled:true,...(params.colorByCategory?{}:{color:FIGURE_ROLE.primary}),...(mark==='point'?{size:110}:{})},
    encoding:orientation==='horizontal'
      ?{x:{...quantity,title:params.xAxisTitle?.trim()||quantityTitle},y:{...category,title:params.yAxisTitle?.trim()||categoryName},...color,...provisional,tooltip:[{field:'displayLabel',type:'nominal' as const,title:'Category'},{field:difference?'bandCount':'count',type:'quantitative' as const,title:quantityTitle},...(difference?[{field:'count',type:'quantitative' as const,title:'Cumulative to this band'}]:[]),...pastTooltip]}
      :{x:{...category,title:params.xAxisTitle?.trim()||categoryName},y:{...quantity,title:params.yAxisTitle?.trim()||quantityTitle},...color,...provisional,tooltip:[{field:'displayLabel',type:'nominal' as const,title:'Category'},{field:difference?'bandCount':'count',type:'quantitative' as const,title:quantityTitle},...(difference?[{field:'count',type:'quantitative' as const,title:'Cumulative to this band'}]:[]),...pastTooltip]},
    ...(()=>{
      // A MARKED DATE IS A LAYER OVER THE CHART (experiment 210): its rule at the bin it falls in, and its label.
      const along=orientation==='horizontal'?'y':'x',labels=values.map(v=>v.displayLabel);
      const behind=periodLayers(periodSpans(periodsOf(params),source,labels),labels,along,along==='x'?chartWidth:chartHeight);
      const marked=[...trendLayers(params.trend,source,shown,labels,along),...markedLayers(params,labels,source,along),
        ...(level?levelLayers(level,orientation==='horizontal'?'x':'y'):[])];
      return {...(behind.length?{behind}:{}),...(marked.length?{marked}:{})};
    })(),
    width:chartWidth,
    height:chartHeight,
    // One type scale with the map, including the family: a chart that inherits the page font and a
    // map that names Arial are two figures, not a pair.
    // After Tufte and Cairo: the frame, the domain lines and the ticks carry no data and go; the
    // gridline survives only on the MEASURED axis, because that is the one a reader reads a value
    // off. The categorical axis keeps nothing -- a label under a bar needs no line pointing at it.
    config:{view:{stroke:null},font:FIGURE_TYPE.family,
      axis:{...TUFTE_AXIS,labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,
        labelColor:FIGURE_ROLE.quietInk,titleColor:FIGURE_ROLE.ink},
      axisQuantitative:{grid:true,gridColor:FIGURE_GRID,gridWidth:1},
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:FIGURE_TYPE.subtitle,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,
        subtitlePadding:8,offset:12},
      legend:{labelFontSize:FIGURE_TYPE.legend,titleFontSize:FIGURE_TYPE.legend,labelColor:FIGURE_ROLE.quietInk,
        symbolStrokeWidth:0,offset:12},
      bar:{binSpacing:2}},
  };
  // Drawn as layers when there is more than the bars: periods behind them, then the bars, then each date's rule and label
  // and the line across, over them.
  if(!('marked' in spec)&&!('behind' in spec))return spec;
  const {mark:drawnMark,encoding:drawnEncoding,marked,behind,...rest}=spec as typeof spec&{marked?:unknown[];behind?:unknown[]};
  return {...rest,layer:[...(behind??[]),{mark:drawnMark,encoding:drawnEncoding},...(marked??[])]};
}

/** The mark a panel is drawn with: the practitioner's, or bars up to 60 points and a line beyond, because 3,653 daily
 *  bars are a solid block. Experiment 174. */
/** For a ratio: a log scale and a line at 1, unless the practitioner turned them off (experiment 181). */
export const ratioScale=(chart:ChartSummary,params:ChartParams):{log:boolean;line:boolean}=>
  ({log:!!chart.interval?.ratio&&params.ratioScale!=='linear',line:!!chart.interval?.ratio&&params.referenceLine!==false});

/** WHY THE AXIS IS AS IT IS, said on the figure. The practitioner chose it on by default so a trainee meets the
 *  convention with its reason, not as an unexplained axis (experiment 181). */

/** THE BIN A MARKED DATE FALLS IN (experiment 210): bins keyed by a day (YYYY-MM-DD), a week's first day or a month
 *  (YYYY-MM); the last whose key is not after the date. Undefined for a cycle (days of the week) or a date outside them. */
export function markedBin(bins:readonly {key:string}[],date:string):number|undefined{
  const dated=bins.map((b,i)=>({i,key:b.key})).filter(b=>/^\d{4}-\d{2}(-\d{2})?$/.test(b.key));
  if(!dated.length||dated.length!==bins.length)return undefined;
  // THE LATEST BAR ON OR BEFORE THE DAY, in whatever order the bars are drawn (the review of 0.219: bars ordered by size
  // put the line at the last bar in drawing order whose date was before it).
  let found:{i:number;key:string}|undefined;
  for(const b of dated)if(b.key<=date&&(!found||b.key>found.key))found=b;
  return found?.i;
}
/** WHERE THE LINE IS, AND WHAT IT IS CALLED (experiment 244, 2026-12-07): a stated value, or the mean or median of the
 *  values drawn. A stated value that is not a number draws no line, never a line at 0. */
export function levelOf(given:ChartParams['level'],drawn:readonly number[]):{value:number;name:string;text:string}|undefined{
  if(!given)return undefined;
  const finite=drawn.filter(Number.isFinite);
  let value:number;
  if(given.at==='value'){if(typeof given.value!=='number'||!Number.isFinite(given.value))return undefined;value=given.value;}
  else{
    if(!finite.length)return undefined;
    const sorted=[...finite].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
    value=given.at==='mean'?finite.reduce((a,b)=>a+b,0)/finite.length
      :sorted.length%2?sorted[mid]!:(sorted[mid-1]!+sorted[mid]!)/2;
  }
  // A stated value as given; a worked-out one to three significant figures, or to a whole number from 1,000 up.
  const shown=given.at==='value'?value.toLocaleString('en',{maximumFractionDigits:20})
    :Math.abs(value)>=1000?Math.round(value).toLocaleString('en'):value.toLocaleString('en',{maximumSignificantDigits:3});
  const own=given.label.trim();
  const name=own||(given.at==='mean'?'the mean':given.at==='median'?'the median':shown);
  const text=own||(given.at==='mean'?`Mean, ${shown}`:given.at==='median'?`Median, ${shown}`:shown);
  return {value,name,text};
}
/** The line and its label, dashed, across the measured axis, its label at the far end. */
function levelLayers(level:{value:number;text:string},axis:'x'|'y',scale?:object){
  const values=[{level:level.value,text:level.text}];
  // ON THE CHART'S OWN SCALE where it has one set, a log scale and its domain on an interval chart.
  const at={[axis]:{field:'level',type:'quantitative' as const,...(scale?{scale}:{})}};
  return [
    {data:{values},mark:{type:'rule' as const,color:FIGURE_ROLE.ink,strokeWidth:1.5,strokeDash:[6,3]},encoding:{...at,
      tooltip:[{field:'text',type:'nominal' as const,title:'Line'},{field:'level',type:'quantitative' as const,title:'At',format:',.4~r'}]}},
    {data:{values},mark:{type:'text' as const,fontSize:FIGURE_TYPE.tick,color:FIGURE_ROLE.ink,
      // PAST THE LINE'S END, clear of the bars: over them, a mean's label sat on the bars it is the mean of (the charts
      // example's weekly visits, 2026-12-07).
      ...(axis==='y'?{align:'left' as const,baseline:'middle' as const,dx:6,x:'width' as const}:{align:'center' as const,baseline:'bottom' as const,dy:-4,y:0})},
      encoding:{...at,text:{field:'text',type:'nominal' as const}}},
  ];
}
/** THE PERIODS A CHART SHADES (experiment 244, 2026-12-07): `periods`, or an old `shade` read as one with no label. */
export const periodsOf=(p:ChartParams):{from:string;to:string;label:string}[]=>
  (p.periods??(p.shade&&(p.shade.from||p.shade.to)?[{from:p.shade.from,to:p.shade.to,label:''}]:[]))
    .filter(q=>[q.from,q.to].every(d=>!d||isDay(d)));
/** A day as a period holds it, YYYY-MM-DD, and one the calendar has. */
export const isDay=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(`${d}T00:00:00Z`));
const dateIn=(text:string)=>/\d{4}-\d{2}(-\d{2})?/.exec(text)?.[0];
const dayOf=(date:string)=>date.length===7?`${date}-01`:date;
/** THE BARS EACH PERIOD COVERS, first to last, on a category axis whose bins are dated (by key, or else by label). A period
 *  is drawn from the bar its start falls in to the bar its end falls in. One wholly before or after the bars, or ending
 *  before it starts, is not drawn. Bins not all dated: none. */
export function periodSpans(periods:readonly {from:string;to:string;label:string}[],bins:readonly {key:string;label:string}[],labels:readonly string[])
  :{displayLabel:string;end:string;text:string}[]{
  if(!periods.length)return [];
  const dates=bins.map(b=>dateIn(b.key)??dateIn(b.label));
  if(!dates.length||dates.some(d=>!d||!Number.isFinite(Date.parse(dayOf(d)))))return [];
  const days=dates.map(d=>dayOf(d!));
  // Where the last bar ends: a bar's width is the step between the first two.
  const step=days.length>1?Math.max(86_400_000,Date.parse(days[1]!)-Date.parse(days[0]!)):86_400_000;
  const after=new Date(Date.parse(days.at(-1)!)+step).toISOString().slice(0,10);
  const at=(date:string)=>{let found:number|undefined;days.forEach((d,i)=>{if(d<=date)found=i;});return found;};
  return periods.flatMap(p=>{
    const from=p.from||days[0]!,to=p.to||days.at(-1)!;
    if(to<from||from>=after)return [];
    const last=at(to);if(last===undefined)return [];
    const first=at(from)??0;
    return [{displayLabel:labels[first]!,end:labels[last]!,text:p.label.trim()}];
  });
}
/** The periods as rectangles behind the chart, whole bars, each label at its start. LABELS THAT WOULD MEET are set a
 *  row lower (the charts example, 2026-12-07: a ten-day outbreak's label ran into the measles cluster's), placed by the
 *  approximate width of their text along a plot `width` pixels long. Down a horizontal chart a label takes one line of
 *  that length, not its width (the review of 0.219: measured by width on 280 px, labels far apart were set a row lower). */
function periodLayers(spans:readonly {displayLabel:string;end:string;text:string}[],labels:readonly string[],axis:'x'|'y',width=560){
  if(!spans.length)return [];
  // The bars' own spacing kept: a rectangle on the axis would otherwise set the gap between bars to none.
  const along={field:'displayLabel',type:'nominal' as const,scale:{domain:[...labels],paddingInner:0.1},bandPosition:0};
  const rowEnds:number[]=[];
  const rows=new Map<number,{displayLabel:string;text:string}[]>();
  for(const s of spans.filter(s=>s.text)){
    const start=labels.indexOf(s.displayLabel)/Math.max(1,labels.length)*width,end=start+(axis==='x'?s.text.length*6.6+8:16);
    let row=rowEnds.findIndex(e=>e<=start);if(row<0){row=rowEnds.length;rowEnds.push(0);}
    rowEnds[row]=end;rows.set(row,[...(rows.get(row)??[]),{displayLabel:s.displayLabel,text:s.text}]);
  }
  return [
    {data:{values:spans},mark:{type:'rect' as const,color:FIGURE_ROLE.quietInk,opacity:.12},
      encoding:{[axis]:along,[`${axis}2`]:{field:'end',bandPosition:1},tooltip:[{field:'text',type:'nominal' as const,title:'Period'}]}},
    ...[...rows].map(([row,values])=>({data:{values},mark:{type:'text' as const,fontSize:FIGURE_TYPE.tick,color:FIGURE_ROLE.quietInk,
      ...(axis==='x'?{align:'left' as const,baseline:'top' as const,dx:3,dy:2+row*15,y:0}:{align:'right' as const,baseline:'top' as const,dx:-3,dy:2+row*15,x:'width' as const})},
      encoding:{[axis]:along,text:{field:'text',type:'nominal' as const}}})),
  ];
}
/** THE LINE THROUGH THE VALUES, one number or none for each bar, in their order (experiment 244, 2026-12-07). A moving
 *  average is drawn only where its window is full: over the bars before (trailing) or centred on the bar. The mean of
 *  each week (from Monday), month or year is the same for every bar in it. Dates are the bins' keys. */
export function trendValues(trend:NonNullable<ChartParams['trend']>,values:readonly number[],dates:readonly string[]):(number|null)[]{
  if(trend.kind==='moving'){
    const n=Math.floor(trend.periods);if(!(n>=1))return values.map(()=>null);
    const before=trend.centred?Math.floor((n-1)/2):n-1,after=n-1-before;
    return values.map((_v,i)=>{if(i-before<0||i+after>=values.length)return null;
      let sum=0;for(let j=i-before;j<=i+after;j++)sum+=values[j]!;return sum/n;});
  }
  const groupOf=(date:string)=>{const d=dayOf(date);
    if(trend.unit==='year')return d.slice(0,4);
    if(trend.unit==='month')return d.slice(0,7);
    const t=new Date(`${d}T00:00:00Z`),back=(t.getUTCDay()+6)%7;return new Date(t.getTime()-back*86_400_000).toISOString().slice(0,10);};
  const groups=dates.map(groupOf),sums=new Map<string,{sum:number;n:number}>();
  groups.forEach((g,i)=>{const at=sums.get(g)??{sum:0,n:0};at.sum+=values[i]!;at.n++;sums.set(g,at);});
  return groups.map(g=>{const at=sums.get(g)!;return at.sum/at.n;});
}
/** What the line is called: "7-day moving average", "Mean of each month". The bar's length is read from its dates. */
function trendName(trend:NonNullable<ChartParams['trend']>,dates:readonly string[]):string{
  if(trend.kind==='mean-by')return `Mean of each ${trend.unit}`;
  const step=dates.length>1?Math.round((Date.parse(dayOf(dates[1]!))-Date.parse(dayOf(dates[0]!)))/86_400_000):NaN;
  const unit=step===1?'day':step===7?'week':step>=28&&step<=31?'month':step>=365&&step<=366?'year':'period';
  return `${Math.floor(trend.periods)}-${unit} ${trend.centred?'centred ':''}moving average`;
}
/** The line over the chart, dark, named at its last value. Only on bars whose every bin is a date. */
function trendLayers(trend:ChartParams['trend'],bins:readonly {key:string;label:string}[],values:readonly number[],labels:readonly string[],along:'x'|'y'){
  if(!trend)return [];
  const dates=bins.map(b=>dateIn(b.key)??dateIn(b.label));
  if(!dates.length||dates.some(d=>!d))return [];
  const line=trendValues(trend,values,dates as string[]);
  if(line.every(v=>v===null))return [];
  const name=trendName(trend,dates as string[]);
  const data=labels.map((l,i)=>({displayLabel:l,trend:line[i]??null,name}));
  const measured=along==='x'?'y':'x';
  const position={[along]:{field:'displayLabel',type:'nominal' as const,scale:{domain:[...labels]}},[measured]:{field:'trend',type:'quantitative' as const}};
  const last=[...data].reverse().find(d=>d.trend!==null)!;
  return [
    {data:{values:data},mark:{type:'line' as const,color:FIGURE_ROLE.ink,strokeWidth:2,interpolate:trend.kind==='mean-by'?'step' as const:'linear' as const},
      encoding:{...position,tooltip:[{field:'displayLabel',type:'nominal' as const,title:'Period'},{field:'name',type:'nominal' as const,title:'Line'},{field:'trend',type:'quantitative' as const,title:'Value',format:',.4~r'}]}},
    {data:{values:[{displayLabel:last.displayLabel,trend:last.trend,text:name}]},mark:{type:'text' as const,fontSize:FIGURE_TYPE.tick,color:FIGURE_ROLE.ink,
      ...(along==='x'?{align:'left' as const,baseline:'middle' as const,dx:8}:{align:'center' as const,baseline:'top' as const,dy:8})},
      encoding:{...position,text:{field:'text',type:'nominal' as const}}},
  ];
}
/** The rule and its label, as layers over a chart whose category axis lists the bins. */
function markedLayers(params:ChartParams,labels:readonly string[],bins:readonly {key:string}[],axis:'x'|'y'){
  const marks=(params.markedDates??[]).map(m=>({...m,at:markedBin(bins,m.date)})).filter(m=>m.at!==undefined)
    .map(m=>({displayLabel:labels[m.at!]!,text:m.label.trim()||m.date,date:m.date}));
  if(!marks.length)return [];
  // THE AXIS ORDER PINNED (2026-12-07): a layer whose labels are a subset made Vega re-sort the axis alphabetically, so
  // "Week of 8 Jul" fell after "Week of 29 Jul".
  const position={[axis]:{field:'displayLabel',type:'nominal' as const,scale:{domain:[...labels]}}};
  return [
    {data:{values:marks},mark:{type:'rule' as const,color:FIGURE_ROLE.ink,strokeWidth:1.5,strokeDash:[5,3]},encoding:{...position,
      tooltip:[{field:'date',type:'nominal' as const,title:'Date'},{field:'text',type:'nominal' as const,title:'Marked'}]}},
    {data:{values:marks},mark:{type:'text' as const,align:'left' as const,baseline:'top' as const,dx:4,dy:2,fontSize:FIGURE_TYPE.tick,color:FIGURE_ROLE.ink,
      ...(axis==='x'?{y:0}:{x:0})},encoding:{...position,text:{field:'text',type:'nominal' as const}}},
  ];
}

export function ratioScaleNote(chart:ChartSummary,params:ChartParams):string|undefined{
  const {log,line}=ratioScale(chart,params);
  if(!log&&!line)return undefined;
  return [log?'Log scale, so a ratio and its inverse sit equally far from 1':'',
    line?`the dashed line at 1 marks no association`:''].filter(Boolean).join('; ')
    +`. Whiskers are ${chart.interval!.level}% intervals.`;
}

/** AN ESTIMATE AND ITS INTERVAL AT EACH CATEGORY: a point, a whisker, and for a ratio a log scale and a dashed line
 *  at 1 (experiment 181). A category declared numeric is placed as a number, so lags of 0, 1, 2, 4 and 8 weeks sit
 *  at their distances; otherwise categories are evenly spaced in the table's order. */
function intervalVegaSpec(chart:ChartSummary,params:ChartParams,context:{sourceId?:string;runId?:string;sourceLabel?:string}){
  if(!Array.isArray(chart.bins)||chart.bins.some(b=>!Number.isFinite(b.count)))
    throw new Error('Chart requires each estimate to be a finite number.');
  const {log,line}=ratioScale(chart,params),interval=chart.interval!;
  const numeric=!!chart.numericCategory&&chart.bins.every(b=>Number.isFinite(b.order));
  const values=chart.bins.map(b=>({key:b.key,label:b.label,at:numeric?b.order:b.label,estimate:b.count,
    lower:b.lower??null,upper:b.upper??null}));
  const width=Math.min(560,Math.max(320,chart.bins.length*72)),height=300;
  const x=numeric
    ?{field:'at',type:'quantitative' as const,title:params.xAxisTitle?.trim()||chart.categoryTitle||'Category',
      scale:{zero:false,nice:false,padding:24},axis:{values:values.map(v=>v.at as number),grid:false}}
    :{field:'at',type:'nominal' as const,sort:values.map(v=>v.label),title:params.xAxisTitle?.trim()||chart.categoryTitle||'Category',
      axis:{labelOverlap:'parity' as const,labelSeparation:2,labelLimit:0}};
  // A LINE AT A VALUE, OR AT THE MEAN OR MEDIAN OF THE ESTIMATES (0.220; experiment 245): a threshold across estimates
  // drawn with their intervals. Not on a log scale at or below zero, where no such value has a place.
  const given=levelOf(params.level,values.map(v=>v.estimate));
  const level=given&&(!log||given.value>0)?given:undefined;
  // THE DOMAIN HOLDS EVERY LIMIT, THE LINE AND, FOR A RATIO, 1, so no line is ever off the plot.
  const all=[...values.flatMap(v=>[v.estimate,v.lower,v.upper]),...(level?[level.value]:[])].filter((v):v is number=>typeof v==='number'&&Number.isFinite(v));
  const lowestValue=lowest([...all,...(line?[1]:[])]),highestValue=highest([...all,...(line?[1]:[])]);
  const pad=log?Math.pow(highestValue/lowestValue,0.06):(highestValue-lowestValue)*0.06||Math.abs(highestValue)*0.06||1;
  const domain=log?[lowestValue/pad,highestValue*pad]:[lowestValue-pad,highestValue+pad];
  const yTitle=params.yAxisTitle?.trim()||[interval.estimate,chart.unit?.trim()].filter(Boolean).join(', ');
  const y={type:'quantitative' as const,title:yTitle,
    scale:{type:log?'log' as const:'linear' as const,domain,zero:false,nice:false},axis:{format:'~r',tickCount:6}};
  const sourceNote=chartSourceNote(params,context.sourceId,context.sourceLabel);
  const note=ratioScaleNote(chart,params);
  const tooltip=[{field:'label',type:'nominal' as const,title:chart.categoryTitle||'Category'},
    {field:'estimate',type:'quantitative' as const,title:interval.estimate,format:'.4~r'},
    {field:'lower',type:'quantitative' as const,title:`lower ${interval.level}%`,format:'.4~r'},
    {field:'upper',type:'quantitative' as const,title:`upper ${interval.level}%`,format:'.4~r'}];
  return {
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',
    background:FIGURE_ROLE.background,
    description:`${chart.caption}${note?` ${note}`:''}`,
    title:{text:params.chartTitle?.trim()||chart.caption,
      subtitle:[params.subtitle?.trim(),note,sourceNote].filter((part):part is string=>!!part).flatMap(part=>wrapToWidth(part,width)),
      anchor:'start' as const},
    width,height,
    layer:[
      ...(line?[{data:{values:[{one:1}]},mark:{type:'rule' as const,color:FIGURE_ROLE.quietInk,strokeDash:[5,4],strokeWidth:1.2},
        encoding:{y:{...y,field:'one'}}}]:[]),
      {data:{values},transform:[{filter:'isValid(datum.lower) && isValid(datum.upper)'}],
        mark:{type:'rule' as const,color:FIGURE_ROLE.primary,strokeWidth:1.6},
        encoding:{x,y:{...y,field:'lower'},y2:{field:'upper'},tooltip}},
      {data:{values},mark:{type:'point' as const,filled:true,size:90,color:FIGURE_ROLE.primary,opacity:1},
        encoding:{x,y:{...y,field:'estimate'},tooltip}},
      ...(level?levelLayers(level,'y',y.scale):[]),
    ],
    config:{view:{stroke:null},font:FIGURE_TYPE.family,
      axis:{...TUFTE_AXIS,labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,
        labelColor:FIGURE_ROLE.quietInk,titleColor:FIGURE_ROLE.ink},
      axisQuantitative:{grid:true,gridColor:FIGURE_GRID,gridWidth:1},
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:FIGURE_TYPE.subtitle,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,
        subtitlePadding:8,offset:12}},
  };
}

export const PANEL_BAR_LIMIT=60;
export const panelMark=(chart:ChartSummary,params:ChartParams,panel:string):'bar'|'line'=>
  params.panelMarks?.[panel]??(chart.bins.filter(b=>b.panel===panel).length<=PANEL_BAR_LIMIT?'bar':'line');

/** WHAT EACH SERIES OR PANEL IS DRAWN WITH, so the note the run writes counts lines as lines (experiment 244,
 *  2026-12-06: every series-together chart in the syndromic surveillance example said "1,050 bars"). The same choice
 *  `seriesVegaSpec` and `panelVegaSpec` make. Null where the chart is drawn neither way. */
export function drawnSeries(chart:ChartSummary,params:ChartParams):{by:string;marks:('bar'|'line')[]}|null{
  if(chartRenderer(params)!=='vega-lite'||!chart.panels?.length||chart.points||chart.interval)return null;
  if(params.figure==='pyramid'||params.figure==='stacked')return null;
  if(params.figure==='series'){
    const by=params.panelsBy?.trim()||chart.groupedBy||'series',marks=params.seriesMarks??{};
    const listed=Object.keys(marks).filter(k=>marks[k]);
    const shown=(listed.length?listed:chart.panels).filter(g=>chart.panels!.includes(g));
    return {by,marks:shown.map(g=>marks[g]==='bar'?'bar':'line')};
  }
  return {by:params.panelsBy?.trim()||chart.groupedBy||'panel',marks:chart.panels.map(panel=>panelMark(chart,params,panel))};
}

/** ALIGNED PANELS ON ONE SHARED X AXIS, each with its own y scale (experiment 174). Concatenated rather than faceted,
 *  because a facet draws every panel with one mark and the practitioner chooses a mark per panel. Only the bottom panel
 *  carries the x axis, so the panels read as one figure. A shaded period is a rectangle behind every panel; it needs a
 *  time axis, since a range of categories has no width to shade. */
/** STACKED BARS (experiment 210, 2026-11-12): one bar per period, its height the total, divided by the values of the column
 *  the panels would be drawn by, one Okabe-Ito colour each, the first at the bottom. More values than the palette has hues
 *  is refused, naming how many: colours repeated would group values nobody grouped. A marked date is drawn over it. */
export function stackedVegaSpec(chart:ChartSummary,given:ChartParams,context:{sourceId?:string;runId?:string;sourceLabel?:string}){
  const params=filledParams(given,figureWords());
  const by=params.panelsBy?.trim()||chart.groupedBy||'group',groups=chart.panels!;
  if(groups.length>FIGURE_PALETTE.length)throw new Error(`Stacked bars give each value of ${by} its own colour, and ${by} has ${groups.length} values, more than the ${FIGURE_PALETTE.length} colours that can be told apart. Draw panels instead.`);
  const name=(g:string)=>g===''?`${by} blank`:g;
  const labels=[...new Set(chart.bins.map(b=>b.label))];
  const periodBins=labels.map(label=>chart.bins.find(b=>b.label===label)!);
  // A PERIOD STILL BEING REPORTED IS DRAWN FAINTER HERE TOO (Gemini's review of PR #64, 2026-12-18). Both this spec
  // and the series spec printed `stillReportedNote` under the title while drawing every bar at full strength, and
  // `seriesChart` routes a stratified epidemic curve to one of them -- so the sentence said the last period was still
  // filling and the figure did not show it.
  const values=chart.bins.map(b=>({displayLabel:b.label,group:name(b.panel??''),order:groups.indexOf(b.panel??''),count:b.missing?0:b.count,
    ...(b.incomplete?{incomplete:true}:{})}));
  const provisional=chart.bins.some(b=>b.incomplete)
    ?{fillOpacity:{condition:{test:'datum.incomplete',value:.5},value:1}}:{};
  const width=Math.min(640,Math.max(300,labels.length*14)),sourceNote=chartSourceNote(params,context.sourceId,context.sourceLabel);
  const marked=markedLayers(params,labels,periodBins,'x');
  const behind=periodLayers(periodSpans(periodsOf(params),periodBins,labels),labels,'x',width);
  const drawn={mark:{type:'bar' as const},encoding:{...provisional,
    x:{field:'displayLabel',type:'nominal' as const,sort:null,scale:{domain:labels},...(({title,labelExpr})=>({title,axis:{labelOverlap:'parity' as const,labelSeparation:2,...(labelExpr?{labelExpr}:{})}}))(weekAxis(labels,params.xAxisTitle?.trim(),chart.categoryTitle))},
    y:{field:'count',type:'quantitative' as const,stack:'zero' as const,title:params.yAxisTitle?.trim()||chart.valueTitle?.trim()||'Cases'},
    color:{field:'group',type:'nominal' as const,scale:{domain:groups.map(name),range:FIGURE_PALETTE.slice(0,groups.length)},legend:{title:by,orient:'top' as const,labelLimit:400}},
    order:{field:'order',type:'quantitative' as const},
    tooltip:[{field:'displayLabel',type:'nominal' as const,title:chart.categoryTitle??'period'},{field:'group',type:'nominal' as const,title:by},{field:'count',type:'quantitative' as const,title:params.yAxisTitle?.trim()||chart.valueTitle?.trim()||'Cases'}]}};
  return {
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',
    background:FIGURE_ROLE.background,
    description:chart.caption,
    data:{values},
    title:{text:params.chartTitle?.trim()||chart.caption,
      subtitle:[params.subtitle?.trim(),stillReportedNote(chart),sourceNote].filter((part):part is string=>!!part).flatMap(part=>wrapToWidth(part,width)),anchor:'start' as const},
    width,height:280,
    ...(marked.length||behind.length?{layer:[...behind,drawn,...marked]}:drawn),
    config:{view:{stroke:null},font:FIGURE_TYPE.family,
      axis:{...TUFTE_AXIS,labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.quietInk,titleColor:FIGURE_ROLE.ink},
      axisQuantitative:{grid:true,gridColor:FIGURE_GRID,gridWidth:1},
      legend:{labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.ink,titleColor:FIGURE_ROLE.ink},
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:FIGURE_TYPE.subtitle,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,subtitlePadding:8,offset:12},
      bar:{binSpacing:1}},
  };
}

/** SERIES TOGETHER (2026-11-21, syndromic surveillance: "add those charts and update the Chart widget"): the values of one
 *  column as series in ONE panel, on one scale, each its own mark: bars, a line or a dashed line (a threshold over the
 *  counts; one line per syndrome). Only the series given a mark are drawn, where any is. Where `signals` names a series of
 *  0 and 1, each period it is 1 is marked by a triangle on the series named, and said in the legend; never by colour alone.
 *  One scale is a claim that the series measure the same thing: a count and a standardized statistic are not drawn so. */
export function seriesVegaSpec(chart:ChartSummary,given:ChartParams,context:{sourceId?:string;runId?:string;sourceLabel?:string}){
  const params=filledParams(given,figureWords());
  const by=params.panelsBy?.trim()||chart.groupedBy||'series',marks=params.seriesMarks??{};
  const listed=Object.keys(marks).filter(k=>marks[k]);
  const shown=(listed.length?listed:chart.panels!).filter(g=>chart.panels!.includes(g));
  if(!shown.length)throw new Error(`None of the series named is a value of ${by}. Its values are ${chart.panels!.join(', ')}.`);
  if(shown.length>FIGURE_PALETTE.length)throw new Error(`Series together give each value of ${by} its own colour, and ${shown.length} are drawn, more than the ${FIGURE_PALETTE.length} colours that can be told apart. Draw panels instead.`);
  const labels=[...new Set(chart.bins.map(b=>b.label))];
  const colour=(g:string)=>FIGURE_PALETTE[shown.indexOf(g)]!;
  // A POINT WITH NO VALUE IS KEPT, with none (the chart gallery audit, 2026-12-06): dropped, a line was joined straight
  // across it while the caption said it was left as a gap. Kept as null, the line breaks there and a bar is not drawn.
  const values=chart.bins.filter(b=>shown.includes(b.panel??'')).map(b=>({displayLabel:b.label,series:b.panel??'',count:b.missing?null:b.count,
    ...(b.incomplete?{incomplete:true}:{})}));
  // ON THE BARS ONLY: a line has no fill to dim, and dimming its stroke would read as a second series.
  const provisional=chart.bins.some(b=>b.incomplete)
    ?{fillOpacity:{condition:{test:'datum.incomplete',value:.5},value:1}}:{};
  const width=Math.min(640,Math.max(300,labels.length*8)),sourceNote=chartSourceNote(params,context.sourceId,context.sourceLabel);
  const {title:xTitle,labelExpr:xLabels}=weekAxis(labels,params.xAxisTitle?.trim(),chart.categoryTitle);
  const x={field:'displayLabel',type:'nominal' as const,sort:null,scale:{domain:labels},title:xTitle,
    axis:{labelOverlap:'parity' as const,labelSeparation:4,...(xLabels?{labelExpr:xLabels}:{})}};
  // THE 0 HELD ABOVE THE CORNER (0.237, WebKit verify run 51503511071): over many periods the first one's label stands
  // upright at the axis's left edge, and a 0 centred on the line where the axes meet reached into it, as four line
  // charts in the Draft gallery did on Safari's engine. Flush, the end labels sit inside their axis's ends.
  const y={field:'count',type:'quantitative' as const,title:params.yAxisTitle?.trim()||chart.caption.split(' by ')[0]||'value',axis:{labelFlush:true}};
  // FILLED SQUARES IN THE LEGEND, each in its series' colour, as the bar charts' (2026-11-22, the practitioner, of six
  // syndromes: "the legend colors would be easier to perceive if they were circles instead of lines", then "Or squares like
  // the GI graph"). A line's swatch was a short stroke.
  // NAMES IN FULL (2026-12-07): the default limit cut "gastrointestinal" to "gastrointesti…".
  const color={field:'series',type:'nominal' as const,scale:{domain:shown,range:shown.map(colour)},legend:{title:by,orient:'top' as const,labelLimit:400,
    symbolType:'square',symbolSize:150,symbolStrokeWidth:0,symbolOpacity:1,
    encode:{symbols:{update:{fill:{scale:'color',field:'value'},stroke:{value:'transparent'}}}}}};
  const tooltip=[{field:'displayLabel',type:'nominal' as const,title:chart.categoryTitle??'period'},{field:'series',type:'nominal' as const,title:by},{field:'count',type:'quantitative' as const,title:'value'}];
  const layer:object[]=shown.map(g=>{const kind=marks[g]??'line';
    return {transform:[{filter:{field:'series',equal:g}}],
      mark:kind==='bar'?{type:'bar' as const,opacity:0.85}:{type:'line' as const,strokeWidth:kind==='dashed'?2:2.5,...(kind==='dashed'?{strokeDash:[6,4]}:{}),interpolate:'linear' as const},
      encoding:{x,y,color,tooltip,...(kind==='bar'?provisional:{})}};});
  // PERIODS BEHIND THE SERIES (experiment 244, 2026-12-07), each bar a period of the axis.
  layer.unshift(...periodLayers(periodSpans(periodsOf(params),labels.map(l=>chart.bins.find(b=>b.label===l)!),labels),labels,'x',width));
  // SIGNALS, as triangles on the series named, at the periods where the signal series is 1.
  const sig=params.signals;
  if(sig?.from&&sig.on){
    const on=new Map(chart.bins.filter(b=>b.panel===sig.on&&!b.missing).map(b=>[b.label,b.count]));
    const points=chart.bins.filter(b=>b.panel===sig.from&&b.count===1&&on.has(b.label)).map(b=>({displayLabel:b.label,count:on.get(b.label)!,mark:sig.label?.trim()||'signal'}));
    if(points.length)layer.push({data:{values:points},mark:{type:'point' as const,shape:'triangle-up',filled:true,size:110,color:FIGURE_ROLE.ink,yOffset:-10},
      encoding:{x,y:{field:'count',type:'quantitative' as const},shape:{field:'mark',type:'nominal' as const,scale:{range:['triangle-up']},legend:{title:null,orient:'top' as const}},
        tooltip:[{field:'displayLabel',type:'nominal' as const,title:chart.categoryTitle??'period'},{field:'mark',type:'nominal' as const,title:'marked'}]}});
  }
  // ITS OWN CAPTION, not the panels': the series drawn, and the gaps in those only.
  const gaps=chart.bins.filter(b=>shown.includes(b.panel??'')&&b.missing).length;
  const caption=`${chart.caption.split(' by ')[0]} by ${chart.categoryTitle??'period'}: ${shown.join(', ')}, one ${by} each`
    +(gaps?` · ${gaps} point${gaps===1?'':'s'} with no value, left as gaps`:'');
  return {
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',background:FIGURE_ROLE.background,description:caption,
    data:{values},
    title:{text:params.chartTitle?.trim()||caption,
      subtitle:[params.subtitle?.trim(),stillReportedNote(chart),sourceNote].filter((part):part is string=>!!part).flatMap(part=>wrapToWidth(part,width)),anchor:'start' as const},
    width,height:280,layer:layer as never[],
    config:{view:{stroke:null},font:FIGURE_TYPE.family,
      axis:{...TUFTE_AXIS,labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.quietInk,titleColor:FIGURE_ROLE.ink},
      axisQuantitative:{grid:true,gridColor:FIGURE_GRID,gridWidth:1},
      legend:{labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.ink,titleColor:FIGURE_ROLE.ink},
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:FIGURE_TYPE.subtitle,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,subtitlePadding:8,offset:12}},
  };
}

/** A POPULATION PYRAMID (experiment 210, 2026-11-12): two groups back to back, one band per row, the youngest at the
 *  bottom, each side counted outward and read as a count on either side. The groups are the two named values of the
 *  column the panels would be drawn by; rows where it is blank are not drawn, and the subtitle says how many. */
export function pyramidVegaSpec(chart:ChartSummary,given:ChartParams,context:{sourceId?:string;runId?:string;sourceLabel?:string}){
  const params=filledParams(given,figureWords());
  const by=params.panelsBy?.trim()||'group';
  const sides=chart.panels!.filter(panel=>panel!=='');
  if(sides.length!==2)throw new Error(`A pyramid sets two groups back to back; ${by} holds ${sides.length}: ${sides.join(', ')||'none'}.`);
  const [left,right]=sides as [string,string];
  const blank=chart.bins.filter(b=>b.panel===''&&!b.missing).reduce((sum,b)=>sum+b.count,0);
  // ONE PYRAMID PER VALUE OF A FURTHER COLUMN, AND A PERCENT SCALE (0.223): each bar a percent of its own pyramid's people
  // drawn, both sides together, so a census of 7 million beside one of 47 million is read by its shape.
  const facets=chart.facets?.length?chart.facets:undefined,percent=params.pyramidScale==='percent';
  const drawn=chart.bins.filter(b=>b.panel===left||b.panel===right);
  const people=new Map<string,number>();
  for(const b of drawn)people.set(b.facet??'',(people.get(b.facet??'')??0)+(b.missing?0:b.count));
  const values=drawn.map(b=>{const count=b.missing?0:b.count,of=people.get(b.facet??'')||0;
    const share=of?count/of*100:0,shown=percent?share:count;
    return {group:b.panel,band:b.label,count,...(percent?{percent:share}:{}),...(facets?{facet:b.facet??''}:{}),signed:shown*(b.panel===left?-1:1)};});
  const labels=[...new Set(chart.bins.map(b=>b.label))].filter(l=>l!=='');
  const lead=(label:string)=>{const m=/^\s*(\d+(?:\.\d+)?)/.exec(label);return m?Number(m[1]):NaN;};
  const ordered=labels.every(l=>Number.isFinite(lead(l)))?[...labels].sort((a,b)=>lead(a)-lead(b)||a.localeCompare(b)):labels;
  // TWO TO A ROW, so four censuses read as a grid: a country per row, its years across (the axes of four in a row ran
  // into each other, 2026-12-09).
  const across=facets?Math.min(facets.length,2):1;
  const width=facets?300:560,height=Math.max(160,Math.min(520,ordered.length*18));
  const sourceNote=chartSourceNote(params,context.sourceId,context.sourceLabel);
  const left_note=blank?`${blank.toLocaleString('en')} with ${by} blank are not drawn.`:'';
  const scaleNote=percent?(facets?`Each bar is a percent of its own pyramid's people, ${left} and ${right} together.`
    :`Each bar is a percent of the people drawn, ${left} and ${right} together.`):'';
  const encoding={
      // Youngest at the bottom: Vega-Lite lists a sorted nominal axis from the top, so the order is reversed.
      y:{field:'band',type:'ordinal' as const,sort:[...ordered].reverse(),title:params.yAxisTitle?.trim()||chart.categoryTitle||null},
      x:{field:'signed',type:'quantitative' as const,title:params.xAxisTitle?.trim()||`${left} \u2190 ${percent?'percent':'count'} \u2192 ${right}`,
        axis:{labelExpr:'abs(datum.value)',format:percent?'.1f':'d'}},
      color:{field:'group',type:'nominal' as const,scale:{domain:[left,right],range:[FIGURE_PALETTE[0],FIGURE_PALETTE[1]]},
        legend:{title:by,orient:'top' as const}},
      tooltip:[...(facets?[{field:'facet',type:'nominal' as const,title:chart.facetedBy??'pyramid'}]:[]),
        {field:'band',type:'ordinal' as const,title:chart.categoryTitle??'band'},{field:'group',type:'nominal' as const,title:by},
        {field:'count',type:'quantitative' as const,title:'count',format:','},
        ...(percent?[{field:'percent',type:'quantitative' as const,title:'percent',format:'.2f'}]:[])]};
  const title={text:params.chartTitle?.trim()||chart.caption+(facets?`, one pyramid per ${chart.facetedBy}`:''),
      subtitle:[params.subtitle?.trim(),scaleNote,left_note,sourceNote].filter((part):part is string=>!!part).flatMap(part=>wrapToWidth(part,width*across)),
      anchor:'start' as const};
  const config={view:{stroke:null},font:FIGURE_TYPE.family,
      axis:{...TUFTE_AXIS,labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,
        labelColor:FIGURE_ROLE.quietInk,titleColor:FIGURE_ROLE.ink},
      axisQuantitative:{grid:true,gridColor:FIGURE_GRID,gridWidth:1},
      legend:{labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.ink,titleColor:FIGURE_ROLE.ink},
      header:{labelFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.ink,title:null},
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:FIGURE_TYPE.subtitle,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,
        subtitlePadding:8,offset:12},
      bar:{binSpacing:1}};
  // Side by side, two to a row, on one shared scale so the pyramids are compared by their bars' lengths.
  if(facets)return {
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',
    background:FIGURE_ROLE.background,
    description:chart.caption,
    data:{values},title,
    facet:{field:'facet',type:'nominal' as const,sort:facets,title:null},columns:across,spacing:{column:40,row:24},
    spec:{width,height,mark:{type:'bar' as const},encoding},
    resolve:{scale:{x:'shared' as const,y:'shared' as const}},
    config,
  };
  return {
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',
    background:FIGURE_ROLE.background,
    description:chart.caption,
    data:{values},title,
    width,height,
    mark:{type:'bar' as const},
    encoding,
    config,
  };
}

function panelVegaSpec(chart:ChartSummary,params:ChartParams,context:{sourceId?:string;runId?:string;sourceLabel?:string}){
  const panels=chart.panels!,temporal=!!chart.temporal;
  const values=chart.bins.map(b=>({panel:b.panel,label:b.label,count:b.missing?null:b.count,...(b.incomplete?{incomplete:true}:{})}));
  const provisional=chart.bins.some(b=>b.incomplete)
    ?{fillOpacity:{condition:{test:'datum.incomplete',value:.5},value:1}}:{};
  const width=640,height=Math.max(90,Math.min(160,Math.round(420/panels.length)));
  // CATEGORIES IN THEIR OWN ORDER (Hagelloch's ages, 2026-11-12, drew 7, 6, 4, 8 … in the order the rows came): numbers
  // as numbers, so 2 comes before 10; anything else in the order the table holds it, as before.
  const labels=[...new Set(chart.bins.map(b=>b.label))];
  // AND BANDS BY WHERE THEY BEGIN (2026-11-12): 0, 1–4, 5–9, 10–14, 15+ by their first number, where every label has one,
  // so an age band reads in age order and not as text ("10–14" before "5–9").
  const lead=(label:string)=>{const m=/^\s*(\d+(?:\.\d+)?)/.exec(label);return m?Number(m[1]):NaN;};
  const banded=labels.filter(l=>l!=='').every(l=>Number.isFinite(lead(l)));
  const order=orderOf(labels)==='number'?[...labels].sort((a,b)=>a===''?1:b===''?-1:Number(a)-Number(b))
    :banded?[...labels].sort((a,b)=>a===''?1:b===''?-1:lead(a)-lead(b)||a.localeCompare(b)):null;
  // A BLANK PANEL IS NAMED AS BLANK, and its rows are drawn: matched by expression, since a filter on an empty string
  // matched nothing and left the panel empty with no name (the 11 Hagelloch children with no gender, 2026-11-12).
  const nameOf=(panel:string)=>panel===''?`${params.panelsBy?.trim()||'value'} blank`:panel;
  // A PANEL NAMED BY A NUMBER SAYS BY WHAT, and THE TITLE TYPED IS ON EVERY PANEL (the label review, 2026-12-14):
  // Salmonella's panels by a 0/1 column read only "0" and "1"; the MERS panels' "Cases infected" was on none.
  const by=params.panelsBy?.trim()||chart.groupedBy,typed=params.yAxisTitle?.trim();
  const headOf=(panel:string)=>by&&/^-?\d+(?:\.\d+)?$/.test(panel)?`${by} ${panel}`:nameOf(panel);
  const titleOf=(panel:string)=>{const lines=[headOf(panel),...(chart.meanings?.[panel]?wrapToWidth(chart.meanings[panel]!,height):[]),...(typed?[typed]:[])];
    return lines.length>1?lines:lines[0]!;};
  // PERIODS BEHIND EVERY PANEL on the shared time axis, each label once, on the first (experiment 244, 2026-12-07).
  const shaded=temporal?(()=>{
    const dates=chart.bins.map(b=>b.label).sort();
    return periodsOf(params).flatMap(p=>{
      const from=p.from||dates[0]!,to=p.to||dates.at(-1)!;
      if(to<from)return [];
      // To the end of the last day, so the last day's bar is inside the shading rather than cut through its middle.
      return [{from,to:new Date(Date.parse(`${to}T00:00:00Z`)+86_400_000).toISOString().slice(0,10),text:p.label.trim()}];
    });
  })():[];
  const shade=shaded.length?{data:{values:shaded},mark:{type:'rect' as const,color:FIGURE_ROLE.quietInk,opacity:.12},
    encoding:{x:{field:'from',type:'temporal' as const},x2:{field:'to'},tooltip:[{field:'text',type:'nominal' as const,title:'Period'}]}}:null;
  // LABELS THAT WOULD MEET SET A ROW LOWER, as periodLayers has set them behind bars since 0.219 (the West Africa
  // Ebola story map, 2026-12-16: three national surges beginning 11 August, 15 September and 22 September 2014 printed
  // "Sierra Leone" and "Guinea" over each other, seven pixels apart on a 99-week axis). Placed by the approximate width
  // of the text along a plot `width` pixels long, as there too.
  const shadeLabels=(()=>{
    const labelled=[...shaded.filter(s=>s.text)].sort((a,b)=>a.from<b.from?-1:a.from>b.from?1:0);
    if(!labelled.length)return [];
    const days=chart.bins.map(b=>b.label).sort();
    const first=Date.parse(`${days[0]!}T00:00:00Z`),span=Math.max(1,Date.parse(`${days.at(-1)!}T00:00:00Z`)-first);
    const rowEnds:number[]=[],rows=new Map<number,typeof labelled>();
    for(const s of labelled){
      const start=(Date.parse(`${s.from}T00:00:00Z`)-first)/span*width,end=start+s.text.length*6.6+8;
      let row=rowEnds.findIndex(e=>e<=start);if(row<0){row=rowEnds.length;rowEnds.push(0);}
      rowEnds[row]=end;rows.set(row,[...(rows.get(row)??[]),s]);
    }
    return [...rows].map(([row,items])=>({data:{values:items},mark:{type:'text' as const,align:'left' as const,
      baseline:'top' as const,dx:3,dy:2+row*(FIGURE_TYPE.tick+2),y:0,fontSize:FIGURE_TYPE.tick,color:FIGURE_ROLE.quietInk},
      encoding:{x:{field:'from',type:'temporal' as const},text:{field:'text',type:'nominal' as const}}}));
  })();
  const sourceNote=chartSourceNote(params,context.sourceId,context.sourceLabel);
  return {
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',
    background:FIGURE_ROLE.background,
    description:chart.caption,
    data:{values},
    title:{text:params.chartTitle?.trim()||chart.caption,
      subtitle:[params.subtitle?.trim(),stillReportedNote(chart),sourceNote].filter((part):part is string=>!!part).flatMap(part=>wrapToWidth(part,width)),
      anchor:'start' as const},
    vconcat:panels.map((panel,index)=>{
      const mark=panelMark(chart,params,panel),last=index===panels.length-1;
      const x=temporal
        ?{field:'label',type:'temporal' as const,title:last?(params.xAxisTitle?.trim()||chart.categoryTitle||null):null,
          axis:last?{labelOverlap:true,format:'%-d %b %Y'}:{labels:false,ticks:false,title:null}}
        :(({title,labelExpr})=>({field:'label',type:'nominal' as const,sort:order,title:last?title:null,
          axis:last?{labelOverlap:'parity' as const,...(labelExpr?{labelExpr}:{})}:{labels:false,ticks:false,title:null}}))(weekAxis(order??[],params.xAxisTitle?.trim(),chart.categoryTitle));
      const drawn={transform:[{filter:`datum.panel === ${JSON.stringify(panel)}`}],
        mark:mark==='bar'
          ?{type:'bar' as const,color:FIGURE_ROLE.primary}
          :{type:'line' as const,color:FIGURE_ROLE.primary,strokeWidth:1.4,invalid:'break-paths-show-path-domains' as const},
        encoding:{x,...(mark==='bar'?provisional:{}),
          // The name as the file spells it, its meaning beside it, over two lines so a long meaning fits the panel.
          y:{field:'count',type:'quantitative' as const,title:titleOf(panel),
            // TRAILING ZEROS DROPPED: a panel whose values are all 0, as WorldPop's and GRID3's differences from the census
            // are, labelled its axis "0.000000" (2026-11-23).
            scale:{zero:mark==='bar'},axis:{format:',~r'}},
          tooltip:[{field:'label',type:temporal?'temporal' as const:'nominal' as const,title:chart.categoryTitle??'',...(temporal?{format:'%-d %b %Y'}:{})},
            {field:'count',type:'quantitative' as const,title:headOf(panel)}]}};
      // MARKED DATES across every panel, on the shared time axis; the label once, on the first (experiment 210).
      const dated=temporal?(params.markedDates??[]).map(m=>({date:m.date,text:m.label.trim()||m.date})):[];
      const rules=dated.length?[{data:{values:dated},mark:{type:'rule' as const,color:FIGURE_ROLE.ink,strokeWidth:1.5,strokeDash:[5,3]},
        encoding:{x:{field:'date',type:'temporal' as const},tooltip:[{field:'date',type:'temporal' as const,title:'Date',format:'%-d %b %Y'},{field:'text',type:'nominal' as const,title:'Marked'}]}},
        ...(index===0?[{data:{values:dated},mark:{type:'text' as const,align:'left' as const,baseline:'top' as const,dx:4,y:0,fontSize:FIGURE_TYPE.tick,color:FIGURE_ROLE.ink},
          encoding:{x:{field:'date',type:'temporal' as const},text:{field:'text',type:'nominal' as const}}}]:[])]:[];
      // A LINE AT A STATED VALUE in this panel, dashed, labelled at its right end: p = 0.05 on a p-value (2026-11-15).
      const at=params.panelLines?.[panel];
      const level=at&&Number.isFinite(at.value)?[{data:{values:[{y:at.value,text:at.label.trim()||String(at.value)}]},
          mark:{type:'rule' as const,color:'#c0392b',strokeWidth:1.5,strokeDash:[6,3]},encoding:{y:{field:'y',type:'quantitative' as const}}},
        {data:{values:[{y:at.value,text:at.label.trim()||String(at.value)}]},
          mark:{type:'text' as const,align:'right' as const,baseline:'bottom' as const,dy:-3,x:'width' as const,fontSize:FIGURE_TYPE.tick,color:'#c0392b'},
          encoding:{y:{field:'y',type:'quantitative' as const},text:{field:'text',type:'nominal' as const}}}]:[];
      return {width,height,layer:[...(shade?[shade]:[]),drawn,...rules,...level,...(index===0?shadeLabels:[])]};
    }),
    resolve:{scale:{x:'shared' as const,y:'independent' as const}},
    spacing:6,
    config:{view:{stroke:null},font:FIGURE_TYPE.family,
      axis:{...TUFTE_AXIS,labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,
        labelColor:FIGURE_ROLE.quietInk,titleColor:FIGURE_ROLE.ink},
      axisQuantitative:{grid:true,gridColor:FIGURE_GRID,gridWidth:1},
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:FIGURE_TYPE.subtitle,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,
        subtitlePadding:8,offset:12},
      bar:{binSpacing:1}},
  };
}

export function chartSpecificationFacts(given:WorkflowNode<'chart_output'>,runId:string,sourceId:string,chart:ChartSummary,measureKind:string):string{
  const node={...given,params:filledParams(given.params,figureWords())};
  const spec=`<urn:fieldwork:run:${runId}:chart-spec:${node.id}>`;
  const activity=node.params.inputMode==='polygons'
    ?`<urn:fieldwork:run:${runId}:output:${node.id}:view>`
    :`<urn:fieldwork:run:${runId}:view:${node.id}>`;
  const banded=node.params.bandMeasure==='difference';
  const unitStatus=banded?'location-memberships-differenced-between-bands'
    :measureKind==='record-count'?'records':measureKind==='location-membership-count'?'location-memberships':'source-unit-not-specified';
  const title=node.params.chartTitle?.trim()||chart.caption;
  const sourceNote=chartSourceNote(node.params,sourceId);
  const rendererSpec=chartRenderer(node.params)==='vega-lite'?JSON.stringify(chartVegaSpec(chart,node.params,{sourceId,runId})):null;
  return `@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix dcterms: <http://purl.org/dc/terms/>.\n`+
    `${spec} a fw:ChartSpecification, prov:Plan; dcterms:title ${JSON.stringify(title)}; fw:chartRenderer ${JSON.stringify(chartRenderer(node.params))}; fw:chartMark ${JSON.stringify(node.params.mark||'bar')}; fw:chartOrientation ${JSON.stringify(chartOrientation(node.params))}; fw:chartField ${JSON.stringify(chart.field)}; fw:chartMeasureKind ${JSON.stringify(banded?`band-difference-of-${measureKind}`:measureKind)}; fw:chartUnitStatus ${JSON.stringify(unitStatus)}; fw:chartLegend ${!!node.params.colorByCategory}; fw:chartSourceNote ${JSON.stringify(sourceNote)}; ${(node.params.markedDates??[]).map(m=>`fw:markedDate [ dcterms:date "${m.date}"^^<http://www.w3.org/2001/XMLSchema#date>; <http://www.w3.org/2000/01/rdf-schema#label> ${JSON.stringify(m.label)} ]; `).join('')}prov:wasDerivedFrom <urn:fieldwork:run:${runId}:output:${sourceId}>.\n`+
    // The version is recorded for EITHER renderer. It used to be written only beside a Vega-Lite
    // specification, so a receipt from the classic bars said which renderer drew the figure without
    // saying which version of it -- and the classic bars are this project's own code, so the answer
    // is the application's version rather than a library's. A receipt that names a renderer and not
    // its version cannot be used to redraw anything.
    `${spec} fw:chartRendererVersion ${JSON.stringify(chartRenderer(node.params)==='vega-lite'
      ?`vega-lite@${appPackage.dependencies['vega-lite']}; vega-embed@${appPackage.dependencies['vega-embed']}`
      :`fieldwork@${appPackage.version} src/chart-output.ts#chartMarkup`)}.\n`+
    (rendererSpec?`${spec} fw:rendererSpecification ${JSON.stringify(rendererSpec)}.\n`:'')+
    (chart.interval?`${spec} fw:chartIntervalLevel ${chart.interval.level}; fw:chartScale ${JSON.stringify(ratioScale(chart,node.params).log?'log':'linear')}; fw:chartReferenceLine ${ratioScale(chart,node.params).line}.\n`:'')+
    (node.params.subtitle?.trim()?`${spec} dcterms:description ${JSON.stringify(node.params.subtitle.trim())}.\n`:'')+
    (node.params.xAxisTitle?.trim()?`${spec} fw:chartXAxisTitle ${JSON.stringify(node.params.xAxisTitle.trim())}.\n`:'')+
    (node.params.yAxisTitle?.trim()?`${spec} fw:chartYAxisTitle ${JSON.stringify(node.params.yAxisTitle.trim())}.\n`:'')+
    `${activity} fw:chartSpecification ${spec}; prov:used ${spec}.\n`+
    (node.references||[]).map(ref=>`${spec} dcterms:references <urn:fieldwork:run:${runId}:reference:${node.id}:${ref.id}>.\n`).join('');
}

export function disposeVegaChart(){generation++;current?.finalize();current=null;}
export async function renderVegaChart(host:HTMLElement,chart:ChartSummary,params:ChartParams,context:{sourceId?:string;runId?:string;sourceLabel?:string}={}):Promise<void>{
  disposeVegaChart();
  const ticket=generation;
  const spec=chartVegaSpec(chart,params,context);
  const {default:embed}=await import('vega-embed');
  if(ticket!==generation||!host.isConnected)return;
  const result=await embed(host,spec,{mode:'vega-lite',renderer:'svg',actions:{export:{svg:true,png:false},source:false,compiled:false,editor:false},tooltip:true});
  if(ticket!==generation||!host.isConnected){result.finalize();return;}
  nameActions(host);
  current=result;
}

/** Vega's actions menu opens from an icon alone; a screen reader is given its name (WCAG 4.1.2). */
const nameActions=(host:HTMLElement)=>host.querySelector('details > summary')?.setAttribute('aria-label','Chart actions');

/** WHO INFECTED WHOM, IN VEGA-LITE (experiment 200, step 5; the practitioner, 2026-11-09: "Vega lite for tree chart").
 *  The same figure the tree module computes, drawn by the renderer every other chart uses, so it exports, carries its
 *  title and source note, and enters the write-up the same way. Each link is two rules: down from the infector at its
 *  date to the case's row, then across to the case's date, so the length across is the serial interval. Text at 14 px. */
export function treeVegaSpec(tree:import('./transmission-tree.js').TransmissionTree,given:ChartParams,
  context:{sourceId?:string;runId?:string;sourceLabel?:string}={}){
  const params=filledParams(given,figureWords());
  const at=new Map(tree.cases.map(c=>[c.id,c]));
  const dayOf=(c:import('./transmission-tree.js').TreeCase):number|null=>c.day??(c.parent&&at.get(c.parent)?dayOf(at.get(c.parent)!):null);
  const iso=(day:number|null)=>day===null?null:new Date(day*86_400_000).toISOString().slice(0,10);
  const cases=tree.cases.map(c=>({id:c.id,row:c.row,date:iso(dayOf(c)),recorded:c.date||'no date',
    generation:c.generation+1,infector:c.generation?c.parent:'',
    kind:c.generation===0?(c.starts==='no infector recorded'?'No infector recorded':c.starts==='in a loop'?'In a loop':'Infector not in the table')
      :c.day===null?'No readable date':'Infected by a listed case'}));
  const links=tree.cases.filter(c=>c.generation>0&&c.parent&&at.has(c.parent)).map(c=>{const p=at.get(c.parent!)!;
    return {from:iso(dayOf(p)),to:iso(dayOf(c)),fromRow:p.row,toRow:c.row,interval:(dayOf(c)??0)-(dayOf(p)??0),generation:c.generation+1};});
  // EVERY OTHER RECORDED SOURCE, dashed (2026-11-12).
  const further=tree.cases.flatMap(c=>(c.alsoFrom??[]).filter(a=>at.has(a)).map(a=>{const p=at.get(a)!;
    return {from:iso(dayOf(p)),to:iso(dayOf(c)),fromRow:p.row,toRow:c.row,interval:(dayOf(c)??0)-(dayOf(p)??0),source:a,case:c.id};}));
  const width=860,height=Math.max(160,tree.cases.length*7);
  const sourceNote=chartSourceNote(params,context.sourceId,context.sourceLabel);
  const x={field:'date',type:'temporal' as const,title:params.xAxisTitle?.trim()||tree.columns.date,
    axis:{format:'%Y-%m-%d',labelFontSize:14,titleFontSize:14,tickCount:6,grid:true,gridColor:FIGURE_GRID}};
  const y={field:'row',type:'quantitative' as const,scale:{reverse:true,domain:[-1,tree.cases.length]},axis:null};
  // Short enough to be read whole: Vega cuts a legend label at 160 px unless told otherwise, and here it is told.
  const kinds=['Infected by a listed case','No infector recorded','Infector not in the table','In a loop','No readable date'];
  // COLOUR IS THE GENERATION (the practitioner, 2026-11-10), from the ramp Map's lines use, so generation 3 is one colour
  // in both. What a case IS -- a link found, no infector recorded, and so on -- moves to the mark's shape.
  const deepest=Math.max(1,...cases.map(c=>c.generation));
  const generations=Array.from({length:deepest},(_,i)=>i+1);
  const generationScale={domain:generations,range:generationColours(deepest)};
  const generationColour={field:'generation',type:'ordinal' as const,scale:generationScale};
  const shapes=['circle','square','diamond','triangle-up','cross'];
  return {
    $schema:'https://vega.github.io/schema/vega-lite/v6.json',
    background:FIGURE_ROLE.background,
    description:`Transmission tree: ${tree.counts.cases} cases in ${tree.counts.chains} chains, ${tree.counts.links} links`
      +(tree.counts.furtherLinks?`, and ${tree.counts.furtherLinks} further recorded links, dashed.`:'.'),
    title:{text:params.chartTitle?.trim()||'Who infected whom',
      subtitle:[params.subtitle?.trim()||`One row per case, chains top to bottom; ${tree.columns.date} left to right. A line's length across is the serial interval.`,sourceNote]
        .filter((part):part is string=>!!part).flatMap(part=>wrapToWidth(part,width)),anchor:'start' as const},
    width,height,
    layer:[
      {data:{values:links},mark:{type:'rule' as const,strokeWidth:1.2},
        encoding:{x:{...x,field:'from'},y:{...y,field:'fromRow'},y2:{field:'toRow'},color:{...generationColour,legend:null}}},
      {data:{values:links},mark:{type:'rule' as const,strokeWidth:1.2},
        encoding:{x:{...x,field:'from'},x2:{field:'to'},y:{...y,field:'toRow'},color:{...generationColour,legend:null},
          tooltip:[{field:'interval',type:'quantitative' as const,title:'serial interval, days'}]}},
      ...(further.length?[
        {data:{values:further},mark:{type:'rule' as const,strokeWidth:1.2,strokeDash:[4,3],color:FIGURE_ROLE.quietInk},
          encoding:{x:{...x,field:'from'},y:{...y,field:'fromRow'},y2:{field:'toRow'}}},
        {data:{values:further},mark:{type:'rule' as const,strokeWidth:1.2,strokeDash:[4,3],color:FIGURE_ROLE.quietInk},
          encoding:{x:{...x,field:'from'},x2:{field:'to'},y:{...y,field:'toRow'},
            tooltip:[{field:'case',type:'nominal' as const,title:'case'},{field:'source',type:'nominal' as const,title:'also recorded as infected by'},
              {field:'interval',type:'quantitative' as const,title:'days between onsets'}]}}]:[]),
      {data:{values:cases},mark:{type:'point' as const,filled:true,size:36,opacity:1},
        encoding:{x,y,
          color:{...generationColour,title:'Generation',
            legend:{orient:'top' as const,direction:'horizontal' as const,labelFontSize:14,titleFontSize:14,symbolSize:80}},
          shape:{field:'kind',type:'nominal' as const,title:null,scale:{domain:kinds,range:shapes},
            legend:{orient:'top' as const,direction:'horizontal' as const,labelFontSize:14,labelLimit:0,symbolSize:80,symbolFillColor:FIGURE_ROLE.ink,values:kinds.filter(k=>cases.some(c=>c.kind===k))}},
          tooltip:[{field:'id',type:'nominal' as const,title:'case'},{field:'recorded',type:'nominal' as const,title:tree.columns.date},
            {field:'infector',type:'nominal' as const,title:'infected by'},{field:'generation',type:'quantitative' as const,title:'generation'}]}},
    ],
    config:{view:{stroke:null},font:FIGURE_TYPE.family,
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:14,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,subtitlePadding:8,offset:12}},
  };
}

export async function renderVegaTree(host:HTMLElement,tree:import('./transmission-tree.js').TransmissionTree,params:ChartParams,
  context:{sourceId?:string;runId?:string;sourceLabel?:string}={}):Promise<void>{
  disposeVegaChart();
  const ticket=generation;
  const spec=treeVegaSpec(tree,params,context);
  const {default:embed}=await import('vega-embed');
  if(ticket!==generation||!host.isConnected)return;
  const result=await embed(host,spec as never,{mode:'vega-lite',renderer:'svg',actions:{export:{svg:true,png:false},source:false,compiled:false,editor:false},tooltip:true});
  if(ticket!==generation||!host.isConnected){result.finalize();return;}
  nameActions(host);
  current=result;
}
/** NAMES UNDER THEIR BARS, LEVEL, ON LINES (TODO item 43; the practitioner, 2026-12-20, of Snow's water companies:
 *  "That lambeth water supply chart has its bar labels too long. Overlaps with axis label."). A name longer than its
 *  bar is wide was turned on end, hard to read, and the axis title was drawn across the longest. Where every word of
 *  every name fits the bar's width, each name is broken onto at most four lines under its bar and read level. The
 *  width is the one the chart is drawn at, less room for the other axis; 7.3 px a character is `wrapToWidth`'s
 *  measure of 14 px text. Otherwise the axis is as it was. */
function levelCategoryLabels(labels:readonly string[],orientation:string,width?:number):{labelExpr?:string;labelAngle?:number}{
  if(orientation!=='vertical'||!labels.length||labels.length>40)return {};
  const drawn=width&&width>0?Math.max(200,width-90):Math.min(560,Math.max(300,labels.length*72));
  const room=drawn/labels.length-10,perLine=Math.floor(room/7.3);
  if(labels.every(l=>l.length*7.3<=room)||perLine<6)return {};
  const broken=labels.map(label=>{const lines:string[]=[];let line='';
    for(const word of label.split(/\s+/)){if(!line)line=word;else if((line+' '+word).length<=perLine)line+=' '+word;else{lines.push(line);line=word;}}
    if(line)lines.push(line);return lines;});
  if(broken.some(lines=>lines.length>4||lines.some(l=>l.length>perLine)))return {};
  return {labelAngle:0,labelExpr:`${JSON.stringify(Object.fromEntries(labels.map((l,i)=>[l,broken[i]])))}[datum.label]||datum.label`};
}
