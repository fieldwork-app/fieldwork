/** EVERY ROW A MARK: four forms of Chart that draw a table's rows themselves rather than one bar per category (the
 *  practitioner, 2026-12-01, of 8,188 rows of ground temperature, 92 municipalities by 45 periods by two satellites:
 *  *"Let's see what interactive charts show the range of hot grounds for all municipalities. Perhaps a scatter plot?"*,
 *  then, of four drawn from those rows, *"For charts let's try 1-4. All interactive."*). Experiment 235.
 *
 *  - **dots**: every value through time, a dot per row on a date axis, coloured by a column of at most six values;
 *  - **strip**: each subject's range, one row per subject and a tick per value, ordered by the subject's median;
 *  - **heatmap**: subject by period, a cell per row shaded by its value, one value of a third column at a time;
 *  - **xy**: two numbers against each other, either a number column across, or two values of one column paired on
 *    the rows that agree on every other column named.
 *
 *  Nothing is summed. A row with no value is not drawn, and is counted in the caption; in the heat map its cell is
 *  blank. The one computation is the strip's order, each subject's median, and the caption says so. A subject can be
 *  picked out in every form, from a list or by clicking a mark. */
import type {DataTable} from './data-table.js';
import type {ChartSummary} from './results.js';
import type {WorkflowNode} from './types.js';
import {filledParams,figureWords} from './figure-words.js';
import {FIGURE_PALETTE,FIGURE_ROLE,FIGURE_TYPE,FIGURE_GRID,TUFTE_AXIS,ORDERED_PALETTE} from './presentation.js';

type ChartParams=WorkflowNode<'chart_output'>['params'];
export type PointForm='dots'|'strip'|'heatmap'|'xy';
export const SHADE_RAMPS={ordered:'Yellow, green, blue (ColorBrewer, the default)',viridis:'Viridis',magma:'Magma',plasma:'Plasma',
  cividis:'Cividis',yelloworangered:'Yellow, orange, red (ColorBrewer)'} as const;
export type ShadeRamp=keyof typeof SHADE_RAMPS;
export const POINT_FORMS:readonly PointForm[]=['dots','strip','heatmap','xy'];
export const isPointForm=(figure:unknown):figure is PointForm=>POINT_FORMS.includes(figure as PointForm);

/** WHAT EACH FORM READS, all columns of the table by name. */
export interface PointSettings {
  /** dots and heatmap: the column along the bottom (a date column for dots). */
  along?:string;
  /** strip and heatmap: the column whose values are the rows. */
  rows?:string;
  /** dots, strip and xy: a column of at most six values, one colour each. */
  colourBy?:string;
  /** dots and xy: a column of numbers shading each mark on the ordered ramp, as Rio's scatter is shaded by cases per
   *  100,000 (the practitioner, 2026-12-01). Not with `colourBy`: a mark has one colour. */
  shadeBy?:string;
  /** The ramp a number is shaded on: the project's ordered ramp (ColorBrewer YlGnBu, the default), or one a reader may
   *  know from matplotlib (viridis, magma, plasma, cividis), or ColorBrewer's yellow-orange-red for heat. Every one runs
   *  light to dark, and is read by colour-blind readers (the practitioner, 2026-12-01: "we should be able to change the
   *  hue of the points like in Python seaborn or matplotlib"). Used by Shade by and by the heat map. */
  ramp?:ShadeRamp;
  /** A dark edge round each mark, as matplotlib's edgecolor: on by default where marks are shaded, since every ramp's
   *  light end fades into a white ground (the same day: "or be able to give it a dark border"). */
  outline?:boolean;
  /** Every form: the column a reader picks a subject out by. */
  pickBy?:string;
  /** heatmap: a column shown one value at a time, chosen on the chart. */
  oneAtATime?:string;
  /** xy: a number column across, the value up. */
  x?:string;
  /** xy: or two values of this column, `pairX` across and `pairY` up, paired on the rows that agree on `matchOn`. */
  pairBy?:string; pairX?:string; pairY?:string; matchOn?:string[];
}

/** One drawn mark. `x` is a date or a category (dots, heatmap) or a number (xy); `y` the value. */
export interface PointRow {x:string|number; y:number|null; g?:string; p?:string; r?:string; o?:string; n?:number|null}
export interface PointChart {form:PointForm; rows:PointRow[]; xTitle:string; yTitle:string; unit?:string;
  colours?:string[]; picks?:string[]; pickTitle?:string; order?:string[]; rowsTitle?:string; only?:{title:string;values:string[]};
  colourTitle?:string; temporal?:boolean; diagonal?:boolean; absent:number;
  /** The column shading the marks, and how many marks have no number in it (drawn grey). */
  shadeTitle?:string; unshaded?:number; ramp?:ShadeRamp; outline?:boolean}

/** The table's own limit, as panels have it (experiment 175). */
export const POINT_LIMIT=250_000;
const DATE=/^\d{4}-\d{2}-\d{2}$/;
const valuesOf=(table:Pick<DataTable,'rows'>,column:string)=>table.rows.map(r=>(r.key[column]??'').trim()).filter(v=>v!=='');
const distinct=(table:Pick<DataTable,'rows'>,column:string)=>[...new Set(valuesOf(table,column))];
const isDate=(table:Pick<DataTable,'rows'>,c:string)=>{const v=valuesOf(table,c);return v.length>0&&v.every(x=>DATE.test(x));};
const isNumber=(table:Pick<DataTable,'rows'>,c:string)=>{const v=valuesOf(table,c);return v.length>0&&v.every(x=>Number.isFinite(Number(x)));};
const median=(values:number[])=>{const s=[...values].sort((a,b)=>a-b),n=s.length;return n%2?s[(n-1)/2]!:(s[n/2-1]!+s[n/2]!)/2;};

/** WHICH COLUMNS SUIT EACH ROLE, read from the values, so Configure… can offer them and a proposal can say why. */
export function pointColumns(table:Pick<DataTable,'keys'|'rows'>){
  const dates=table.keys.filter(c=>isDate(table,c));
  // A COLOUR, or a choice of one at a time, is a kind (a satellite, a layer): never a date or a number, however few.
  const few=table.keys.filter(c=>{const n=distinct(table,c).length;return n>=2&&n<=FIGURE_PALETTE.length&&!isDate(table,c)&&!isNumber(table,c);});
  // A SUBJECT is named again and again: fewer values than rows, more than a colour can carry, not a date or a number.
  const subjects=table.keys.filter(c=>{const n=distinct(table,c).length;
    return n>FIGURE_PALETTE.length&&n<table.rows.length&&!isDate(table,c)&&!isNumber(table,c);});
  // A MEASUREMENT, not a band: decimals, or more than twenty values. Hagelloch's single years of age, 0 to 11, are the
  // pyramid's bands, and a count by band is bars.
  const numbers=table.keys.filter(c=>{if(isDate(table,c)||!isNumber(table,c))return false;const v=distinct(table,c);
    return v.length>20||v.some(x=>!Number.isInteger(Number(x)));});
  return {dates,few,subjects,numbers};
}

/** A column of exactly two values that the table is keyed by: its two values can be paired row by row. */
const pairable=(table:Pick<DataTable,'keys'|'rows'|'primaryKey'>,subject?:string)=>
  (table.primaryKey??[]).find(c=>c!==subject&&distinct(table,c).length===2);

/** WHAT A FORM NEEDS, given its settings: the settings filled from the table where one column fits a role and none
 *  is named, so Configure… opens with them chosen and the practitioner sees which. */
export function suggestedSettings(table:Pick<DataTable,'keys'|'rows'|'primaryKey'>,form:PointForm):PointSettings{
  const {dates,few,subjects,numbers}=pointColumns(table);
  const subject=subjects[0],date=dates[0],colour=few[0];
  if(form==='dots')return {...(date?{along:date}:{}),...(colour?{colourBy:colour}:{}),...(subject?{pickBy:subject}:{})};
  if(form==='strip')return {...(subject?{rows:subject,pickBy:subject}:{}),...(colour?{colourBy:colour}:{})};
  if(form==='heatmap')return {...(subject?{rows:subject,pickBy:subject}:{}),...(date?{along:date}:{}),...(colour?{oneAtATime:colour}:{})};
  // TWO VALUES OF A COLUMN THE ROWS ARE KEYED BY are two measurements of one thing (Terra and Aqua over a municipality in
  // a period), so they are paired before a number column is offered; a column like `cells` is a count beside the value.
  const pair=pairable(table,subject),[a,b]=pair?distinct(table,pair):[];
  if(!pair&&numbers[0])return {x:numbers[0],...(subject?{pickBy:subject}:{}),...(colour?{colourBy:colour}:{})};
  const match=(table.primaryKey??table.keys).filter(c=>c!==pair);
  return pair&&a&&b?{pairBy:pair,pairX:a,pairY:b,matchOn:match,...(subject?{pickBy:subject}:{})}:{};
}

const need=(table:DataTable,name:string|undefined,role:string):string=>{
  if(!name?.trim())throw new Error(`Name the column ${role} in Configure….`);
  if(!table.keys.includes(name))throw new Error(`This table has no "${name}" column. Its columns are ${table.keys.join(', ')}.`);
  return name;
};
const colourCheck=(table:DataTable,column:string|undefined)=>{
  if(!column)return undefined;
  const values=distinct(table,column);
  if(values.length>FIGURE_PALETTE.length)throw new Error(`${column} has ${values.length} values, more than the ${FIGURE_PALETTE.length} colours `
    +'that can be told apart. Colour by a column with fewer, or pick a subject out instead.');
  return values;
};

/** THE CHART A FORM DRAWS FROM WHAT ARRIVED, for the run and Configure…'s preview alike: the rows as marks, and the
 *  caption of any chart made upstream kept after the form's own, since a Rate's says which groups it could not report
 *  (Copilot's review of PR #15: the preview drew the form and the run drew the upstream bars). */
export function formChart(arrived:DataTable&{chart?:ChartSummary},form:PointForm,s:PointSettings={}):ChartSummary{
  const drawn=pointChart(arrived,form,s);
  return arrived.chart?{...drawn,caption:`${drawn.caption} · ${arrived.chart.caption}`}:drawn;
}

/** A COLUMN OF NUMBERS TO SHADE BY: each row's number, or null where its cell is empty or not a number. */
const shadeCheck=(table:DataTable,s:PointSettings):((row:DataTable['rows'][number])=>{n?:number|null})=>{
  if(!s.shadeBy)return ()=>({});
  if(s.colourBy)throw new Error('Colour by a column, or shade by a number, not both: a mark has one colour.');
  const c=need(table,s.shadeBy,'of numbers to shade by');
  if(!valuesOf(table,c).some(v=>Number.isFinite(Number(v))))throw new Error(`${c} holds no numbers, so it cannot shade the marks.`);
  return row=>{const v=(row.key[c]??'').trim(),n=v===''?NaN:Number(v);return {n:Number.isFinite(n)?n:null};};
};
const shaded=(s:PointSettings,rows:readonly PointRow[])=>s.shadeBy?{shadeTitle:s.shadeBy,unshaded:rows.filter(r=>r.n===null).length}:{};

/** THE ROWS AS MARKS, for one form. */
export function pointChart(table:DataTable,form:PointForm,s:PointSettings={}):ChartSummary{
  if(table.kind!=='data-table')throw new Error('A chart of a table needs a table.');
  if(!table.rows.length)throw new Error('This table holds no rows, so there is nothing to chart.');
  if(table.rows.length>POINT_LIMIT)throw new Error(`These forms draw at most ${POINT_LIMIT.toLocaleString('en')} points, and this `
    +`table has ${table.rows.length.toLocaleString('en')}. Select rows first.`);
  const value=table.valueField??'value',unit=table.unit,yTitle=`${value}${unit?`, ${unit}`:''}`;
  // A BLANK VALUE IS NAMED "<column> blank", as a blank panel is (chart-vega.ts), so a row of it is drawn with a name and
  // can be picked out (Sierra Leone's measles by district and month, 2026-12-06: the cases with no district had none).
  const named=(column:string,row:DataTable['rows'][number])=>(row.key[column]??'').trim()||`${column} blank`;
  const hasBlank=(column:string)=>table.rows.some(row=>!(row.key[column]??'').trim());
  const pickBy=s.pickBy&&table.keys.includes(s.pickBy)?s.pickBy:undefined;
  const picks=pickBy?[...distinct(table,pickBy).sort((a,b)=>a.localeCompare(b)),...(hasBlank(pickBy)?[`${pickBy} blank`]:[])]:undefined;
  const pick=(row:DataTable['rows'][number])=>pickBy?{p:named(pickBy,row)}:{};
  let points:PointChart;
  if(form==='dots'){
    const along=need(table,s.along,'along the bottom');
    if(!isDate(table,along))throw new Error(`${along} is not a column of dates (year-month-day), so it cannot be a time axis.`);
    const colours=colourCheck(table,s.colourBy),shade=shadeCheck(table,s);
    const rows=table.rows.map(row=>({x:row.key[along]??'',y:row.value,...(s.colourBy?{g:row.key[s.colourBy]??''}:{}),...shade(row),...pick(row)}));
    points={form,rows,xTitle:along,yTitle,...(unit?{unit}:{}),temporal:true,...(colours?{colours,colourTitle:s.colourBy}:{}),...shaded(s,rows),absent:rows.filter(r=>r.y===null).length};
  }else if(form==='strip'||form==='heatmap'){
    const by=need(table,s.rows,'whose values are the rows');
    const along=form==='heatmap'?need(table,s.along,'along the bottom'):undefined;
    const colours=form==='strip'?colourCheck(table,s.colourBy):undefined;
    const only=form==='heatmap'&&s.oneAtATime&&table.keys.includes(s.oneAtATime)&&s.oneAtATime!==by&&s.oneAtATime!==along?s.oneAtATime:undefined;
    // EACH ROW'S MEDIAN decides its place, highest first: the one computation these forms make, and said.
    const held=new Map<string,number[]>();
    for(const row of table.rows)if(row.value!==null)(held.get(named(by,row))??held.set(named(by,row),[]).get(named(by,row))!).push(row.value);
    const order=[...distinct(table,by),...(hasBlank(by)?[`${by} blank`]:[])].sort((a,b)=>(held.has(b)?median(held.get(b)!):-Infinity)-(held.has(a)?median(held.get(a)!):-Infinity)||a.localeCompare(b));
    if(along){
      const seen=new Set<string>();
      // KEYED AS DRAWN (review of PR #24): "" and "   " are one row, "<column> blank", and were two keys here.
      for(const row of table.rows){const k=[named(by,row),row.key[along],only?row.key[only]:''].join('\u0000');
        if(seen.has(k))throw new Error(`Two rows share ${by} "${named(by,row)}" and ${along} "${row.key[along]}"${only?` and ${only} "${row.key[only]}"`:''}. `
          +`A heat map has one cell for each${only?`, one ${only} at a time`:''}: select rows first, or show ${only?'another column':'a column'} one value at a time.`);
        seen.add(k);}
    }
    const rows=table.rows.map(row=>({x:along?row.key[along]??'':'',y:row.value,r:named(by,row),...(colours?{g:row.key[s.colourBy!]??''}:{}),
      ...(only?{o:row.key[only]??''}:{}),...pick(row)}));
    points={form,rows,xTitle:along??yTitle,yTitle,...(unit?{unit}:{}),order,rowsTitle:by,temporal:!!along&&isDate(table,along),
      ...(colours?{colours,colourTitle:s.colourBy}:{}),...(only?{only:{title:only,values:distinct(table,only)}}:{}),absent:rows.filter(r=>r.y===null).length};
  }else{
    const colours=colourCheck(table,s.colourBy);
    if(s.pairBy){
      const by=need(table,s.pairBy,'whose two values are paired');
      const [a,b]=[s.pairX,s.pairY];
      if(!a||!b||a===b)throw new Error(`Choose two different values of ${by}: one across, one up.`);
      const match=(s.matchOn?.length?s.matchOn:(table.primaryKey??table.keys)).filter(c=>c!==by&&table.keys.includes(c));
      if(!match.length)throw new Error(`Name the columns the ${a} and ${b} rows are paired on.`);
      const key=(row:DataTable['rows'][number])=>match.map(c=>row.key[c]??'').join('\u0000');
      const across=new Map<string,DataTable['rows'][number]>(),up=new Map<string,DataTable['rows'][number]>();
      for(const row of table.rows){const side=row.key[by]===a?across:row.key[by]===b?up:null;if(!side)continue;
        if(side.has(key(row)))throw new Error(`Two ${row.key[by]} rows agree on ${match.join(', ')}, so they cannot be paired one to one. Pair on more columns.`);
        side.set(key(row),row);}
      const rows:PointRow[]=[];let unpaired=0;const shadePair=shadeCheck(table,s);
      for(const [k,row] of across){const other=up.get(k);if(!other){unpaired++;continue;}
        rows.push({x:row.value??NaN,y:other.value,...(s.colourBy?{g:row.key[s.colourBy]??''}:{}),...shadePair(row),...pick(row)});}
      unpaired+=[...up.keys()].filter(k=>!across.has(k)).length;
      const kept=rows.filter(r=>Number.isFinite(r.x as number)&&r.y!==null);
      points={form,rows:kept,xTitle:`${a}${unit?`, ${unit}`:''}`,yTitle:`${b}${unit?`, ${unit}`:''}`,...(unit?{unit}:{}),diagonal:true,
        ...(colours?{colours,colourTitle:s.colourBy}:{}),...shaded(s,kept),absent:0};
      const gaps=rows.length-kept.length;
      return summary(table,points,picks,pickBy,`${value}: ${a} across, ${b} up, ${kept.length.toLocaleString('en')} pairs that agree on ${match.join(', ')}`
        +(gaps?` · ${gaps.toLocaleString('en')} pair${gaps===1?'':'s'} with a value missing, not drawn`:'')
        +(unpaired?` · ${unpaired.toLocaleString('en')} row${unpaired===1?'':'s'} with no pair, not drawn`:''),s);
    }
    const x=need(table,s.x,'of numbers across');
    if(!isNumber(table,x))throw new Error(`${x} holds values that are not numbers, so it cannot be an axis of numbers.`);
    const shade=shadeCheck(table,s);
    const rows=table.rows.map(row=>({x:(row.key[x]??'').trim()===''?NaN:Number(row.key[x]),y:row.value,...(s.colourBy?{g:row.key[s.colourBy]??''}:{}),...shade(row),...pick(row)}));
    const kept=rows.filter(r=>Number.isFinite(r.x)&&r.y!==null);
    points={form,rows:kept,xTitle:x,yTitle,...(unit?{unit}:{}),...(colours?{colours,colourTitle:s.colourBy}:{}),...shaded(s,kept),absent:rows.length-kept.length};
  }
  const p=points;
  const what=p.form==='dots'?`${value} by ${p.xTitle}, every row a dot${p.colourTitle?`, one colour for each ${p.colourTitle}`:''}`
    :p.form==='strip'?`${value} for each ${p.rowsTitle}, every row a mark, ordered by each ${p.rowsTitle}'s median, highest first${p.colourTitle?`, one colour for each ${p.colourTitle}`:''}`
    :p.form==='heatmap'?`${value} by ${p.rowsTitle} and ${p.xTitle}, a cell for each row, ordered by each ${p.rowsTitle}'s median, highest first${p.only?`, one ${p.only.title} at a time`:''}`
    :`${value} against ${p.xTitle}`;
  return summary(table,p,picks,pickBy,what,s);
}

function summary(table:DataTable,points:PointChart,picks:string[]|undefined,pickBy:string|undefined,what:string,settings:PointSettings={}):ChartSummary{
  const absent=points.absent;
  const caption=what+(points.shadeTitle?`, shaded by ${points.shadeTitle}`:'')
    +(absent?` · ${absent.toLocaleString('en')} row${absent===1?'':'s'} with no value, ${points.form==='heatmap'?'left blank':'not drawn'}`:'')
    +(points.unshaded?` · ${points.unshaded.toLocaleString('en')} with no ${points.shadeTitle}, drawn grey`:'');
  return {field:'value',measure:'value',...(table.unit?{unit:table.unit}:{}),caption,total:table.rows.length,bins:[],
    points:{...points,...(picks?{picks,pickTitle:pickBy}:{}),...(settings.ramp&&settings.ramp in SHADE_RAMPS?{ramp:settings.ramp}:{}),
      ...(settings.outline!==undefined?{outline:settings.outline}:{})}};
}

const wrap=(value:string,width:number)=>{const max=Math.max(24,Math.floor(width/7.3)),lines:string[]=[];let line='';
  for(const word of value.split(/\s+/)){if(!line)line=word;else if((line+' '+word).length<=max)line+=' '+word;else{lines.push(line);line=word;}}
  if(line)lines.push(line);return lines;};

/** THE FIGURE, interactive: a subject picked from the list under the chart, or by clicking a mark, is drawn in full and
 *  the rest fade; double-click lets it go. The heat map's one-at-a-time column is a choice beside it. */
export function pointVegaSpec(chart:ChartSummary,given:ChartParams,context:{sourceNote:string}){
  const p=chart.points!,params=filledParams(given,figureWords());
  const width=640,caption=chart.caption;
  const xTitle=params.xAxisTitle?.trim()||p.xTitle,yTitle=params.yAxisTitle?.trim()||p.yTitle;
  const values=p.rows.map(r=>({...r,x:p.temporal&&typeof r.x==='string'?`${r.x}T00:00:00Z`:r.x}));
  const picked=p.picks?.length?[{name:'pick',select:{type:'point' as const,fields:['p'],on:'click',clear:'dblclick'},
    bind:{input:'select' as const,options:[null,...p.picks],labels:['All, none picked out',...p.picks],name:`${p.pickTitle} `}}]:[];
  const faded=(on:number,off:number)=>p.picks?.length?{opacity:{condition:{param:'pick',empty:true,value:on},value:off}}:{opacity:{value:on}};
  // SHADED BY A NUMBER on the ordered ramp, light to dark; a mark with no number grey, and said in the caption.
  const rampScale=!p.ramp||p.ramp==='ordered'?{range:[...ORDERED_PALETTE]}:{scheme:p.ramp};
  // AN EDGE ROUND EACH MARK where asked, and by default where the marks are shaded; shaded marks drawn nearly opaque.
  const edged=(p.outline??!!p.shadeTitle)?{stroke:FIGURE_ROLE.ink,strokeWidth:0.8}:{};
  const on=(base:number)=>p.shadeTitle?0.9:base;
  const colour=p.shadeTitle?{color:{field:'n',type:'quantitative' as const,title:p.shadeTitle,scale:rampScale,
    legend:{orient:'top' as const,gradientLength:260},condition:{test:'!isValid(datum.n)',value:'#B8B8B8'}}}
    :p.colours?{color:{field:'g',type:'nominal' as const,title:p.colourTitle,scale:{domain:p.colours,range:FIGURE_PALETTE.slice(0,p.colours.length)},
    legend:{orient:'top' as const,symbolType:'square',symbolSize:150,symbolOpacity:1}}}:{color:{value:FIGURE_PALETTE[0]}};
  const time=(field:string)=>({field,type:'temporal' as const,timeUnit:'utcyearmonthdate' as const});
  const tip=[...(p.picks?.length?[{field:'p',type:'nominal' as const,title:p.pickTitle}]:[]),
    ...(p.form==='strip'||p.form==='heatmap'?p.rowsTitle!==p.pickTitle?[{field:'r',type:'nominal' as const,title:p.rowsTitle}]:[]:[]),
    ...(p.form==='xy'?[{field:'x',type:'quantitative' as const,title:xTitle,format:',.2f'}]
      :p.form==='strip'?[]:p.temporal?[{...time('x'),title:xTitle,format:'%-d %b %Y'}]:[{field:'x',type:'nominal' as const,title:xTitle}]),
    ...(p.colours?[{field:'g',type:'nominal' as const,title:p.colourTitle}]:[]),...(p.only?[{field:'o',type:'nominal' as const,title:p.only.title}]:[]),
    ...(p.shadeTitle?[{field:'n',type:'quantitative' as const,title:p.shadeTitle,format:',.2f'}]:[]),
    {field:'y',type:'quantitative' as const,title:yTitle,format:',.2f'}];
  const valid={filter:'isValid(datum.y)'};
  let body:object;
  if(p.form==='dots'){
    body={height:360,layer:[
      {transform:[valid],params:picked,mark:{type:'point' as const,filled:true,size:28,...edged},
        encoding:{x:{...time('x'),title:xTitle,axis:{format:'%b %Y',labelOverlap:true}},y:{field:'y',type:'quantitative' as const,title:yTitle,scale:{zero:false}},
          ...colour,...faded(on(0.45),0.06),tooltip:tip}},
      ...(p.picks?.length?[{transform:[{filter:{param:'pick',empty:false}}],mark:{type:'line' as const,strokeWidth:2.5,invalid:'break-paths-filter-domains',point:{filled:true,size:60}},
        encoding:{x:time('x'),y:{field:'y',type:'quantitative' as const},detail:{field:'g'},...colour,tooltip:tip}}]:[])]};
  }else if(p.form==='strip'){
    body={height:{step:18},transform:[valid],params:picked,mark:{type:'tick' as const,thickness:2,size:12},
      encoding:{y:{field:'r',type:'nominal' as const,title:null,sort:p.order,axis:{labelLimit:240}},
        x:{field:'y',type:'quantitative' as const,title:yTitle,scale:{zero:false},axis:{orient:'top' as const}},...colour,...faded(0.6,0.08),tooltip:tip}};
  }else if(p.form==='heatmap'){
    const only=p.only?[{name:'only',value:p.only.values[0],bind:{input:'radio' as const,options:p.only.values,name:`${p.only.title} `}}]:[];
    body={height:{step:18},transform:[valid,...(p.only?[{filter:'datum.o===only'}]:[])],params:[...only,...picked],mark:{type:'rect' as const},
      encoding:{y:{field:'r',type:'nominal' as const,title:null,sort:p.order,axis:{labelLimit:240}},
        x:p.temporal?{...time('x'),type:'ordinal' as const,title:null,axis:{format:'%-d %b',labelAngle:-60,labelOverlap:true,orient:'top' as const}}
          :{field:'x',type:'ordinal' as const,title:null,axis:{labelAngle:-60,labelOverlap:true,orient:'top' as const}},
        color:{field:'y',type:'quantitative' as const,title:yTitle,scale:rampScale,legend:{orient:'top' as const,gradientLength:260}},
        ...faded(1,0.2),tooltip:tip}};
  }else{
    // THE AXIS ENDS FOUND ROW BY ROW: spread into Math.min, 250,000 values passed JavaScript's argument limit and stopped
    // the run (Copilot's second review of PR #15).
    let lo=Infinity,hi=-Infinity;
    for(const r of p.rows){const x=r.x as number;if(x<lo)lo=x;if(x>hi)hi=x;
      if(p.diagonal&&r.y!==null){if(r.y<lo)lo=r.y;if(r.y>hi)hi=r.y;}}
    const scale=p.diagonal?{scale:{domain:[lo,hi],nice:false,zero:false}}:{scale:{zero:false}};
    body={height:p.diagonal?width*0.75:360,layer:[
      ...(p.diagonal?[{data:{values:[{x:lo,y:lo},{x:hi,y:hi}]},mark:{type:'line' as const,strokeDash:[6,4],color:FIGURE_ROLE.quietInk},
        encoding:{x:{field:'x',type:'quantitative' as const,...scale},y:{field:'y',type:'quantitative' as const,...scale}}}]:[]),
      {params:picked,mark:{type:'point' as const,filled:true,size:p.shadeTitle?44:30,...edged},
        encoding:{x:{field:'x',type:'quantitative' as const,title:xTitle,...scale},y:{field:'y',type:'quantitative' as const,title:yTitle,...(p.diagonal?scale:{scale:{zero:false}})},
          ...colour,...faded(on(0.5),0.06),tooltip:tip}}]};
  }
  return {$schema:'https://vega.github.io/schema/vega-lite/v6.json',background:FIGURE_ROLE.background,description:caption,
    data:{values},
    // WRAPPED TO THE FIGURE'S WIDTH: a caption naming its columns and its gaps ran past the chart as one line.
    title:{text:wrap(params.chartTitle?.trim()||caption,width),subtitle:[params.subtitle?.trim(),context.sourceNote].filter((s):s is string=>!!s).flatMap(s=>wrap(s,width)),anchor:'start' as const},
    width,...body,
    config:{view:{stroke:null},font:FIGURE_TYPE.family,
      axis:{...TUFTE_AXIS,labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.quietInk,titleColor:FIGURE_ROLE.ink},
      axisQuantitative:{grid:true,gridColor:FIGURE_GRID,gridWidth:1},
      legend:{labelFontSize:FIGURE_TYPE.tick,titleFontSize:FIGURE_TYPE.axisTitle,labelColor:FIGURE_ROLE.ink,titleColor:FIGURE_ROLE.ink},
      title:{fontSize:FIGURE_TYPE.title,subtitleFontSize:FIGURE_TYPE.subtitle,color:FIGURE_ROLE.ink,subtitleColor:FIGURE_ROLE.quietInk,subtitlePadding:8,offset:12}}} as unknown as import('vega-lite').TopLevelSpec;
}

/** WHICH OF THE FOUR SUIT A TABLE, question first, as Chart's other proposals (experiment 210). */
export function pointProposals(table:Pick<DataTable,'keys'|'rows'|'primaryKey'>){
  const {dates,few,subjects,numbers}=pointColumns(table);
  const date=dates[0],subject=subjects[0],pair=pairable(table,subject);
  return [
    {form:'dots' as const,question:'How spread out are the values at each date?',name:'Every value through time',
      because:date&&table.rows.length>distinct(table,date).length?`${date} along the bottom, every row a dot`:'needs a date column with several rows on each date',
      fits:!!date&&table.rows.length>distinct(table,date).length},
    {form:'strip' as const,question:'How far does each one range?',name:'Range of each',
      because:subject?`one row for each ${subject}, a mark for each of its values`:'needs a column naming subjects, each on several rows',fits:!!subject},
    {form:'heatmap' as const,question:'When, and which ones?',name:'Heat map',
      because:subject&&date?`a cell for each ${subject} and ${date}, shaded by its value`:'needs a column naming subjects and a column of dates',fits:!!(subject&&date)},
    {form:'xy' as const,question:'Do two numbers go together?',name:'Two numbers against each other',
      because:pair?`the two values of ${pair}, one across and one up, paired row by row`:numbers[0]?`${numbers[0]} across, the value up`
        :'needs a column of numbers, or a column with two values to pair',fits:!!(numbers[0]||pair)}];
}
