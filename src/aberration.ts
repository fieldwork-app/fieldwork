/** UNUSUAL COUNTS, DETECTED (the practitioner, 2026-11-21: "let's do CUSUM, EWMA and syndromic surveillance"). Each method
 *  sets a threshold from a baseline of the series' own past and says, period by period, whether the count passed it.
 *  Written from the published definitions:
 *
 *  - EARS C1, C2 and C3: Hutwagner L, Thompson W, Seeman GM, Treadwell T. The bioterrorism preparedness and response Early
 *    Aberration Reporting System (EARS). J Urban Health 2003;80(2 Suppl 1):i89–96 (open: PMC3456557). C1's baseline is
 *    the 7 periods before; C2's the 7 ending 3 periods before (a guard of 2); C3 adds, over the period and the 2 before,
 *    how far each C2 statistic exceeds 1.
 *  - CUSUM: Page ES. Continuous inspection schemes. Biometrika 1954;41:100–115. Counts standardized as (x − m)/√m, m the
 *    baseline mean, as the R package surveillance does (`algo.cusum`, trans = "standard").
 *  - EWMA: Roberts SW. Control chart tests based on geometric moving averages. Technometrics 1959;1:239–250; the limits as
 *    in Montgomery's Introduction to Statistical Quality Control, with the factor that widens them from the start.
 *
 *  - Farrington flexible, with its defaults or Noufaily's settings, and the CDC's historical limits: the same season in
 *    earlier years (0.212 item 4; ported from R's surveillance and checked against it number for number).
 *
 *  Every method is computed by the Rust kernel, kernel/src/surveillance.rs, since 2026-12-02.
 *
 *  A threshold is a decision about false alarms, stated (α, h, L); nothing here says a signal is an outbreak. */
import {kernel} from './kernel.js';

export type DetectMethod='ears-c1'|'ears-c2'|'ears-c3'|'cusum'|'ewma'|'farrington'|'farrington-noufaily'|'historical-limits';
export const DETECT_METHODS:DetectMethod[]=['ears-c1','ears-c2','ears-c3','cusum','ewma','farrington','farrington-noufaily','historical-limits'];
/** The methods that compare a period with the same season in earlier years. */
export const SEASONAL_METHODS:readonly DetectMethod[]=['farrington','farrington-noufaily','historical-limits'];
export interface DetectSettings {
  method:DetectMethod;
  /** EARS: periods in the baseline (7). */ baseline?:number;
  /** EARS: the false-alarm rate a threshold is set for (C1, C2 0.001; C3 0.025). */ alpha?:number;
  /** EARS: the least standard deviation a baseline is taken to have, so a flat baseline does not alarm on any rise (0). */ minSigma?:number;
  /** CUSUM, EWMA: the first periods, whose mean (and, for EWMA, standard deviation) is the expected level. */ baselinePeriods?:number;
  /** CUSUM: the slack subtracted each period (1.04) and the decision interval (2.26), R's defaults. */ k?:number; h?:number;
  /** CUSUM: start again from zero after a signal. */ reset?:boolean;
  /** EWMA: the weight on the newest period (0.3) and the width of the limit in standard deviations (3). */ lambda?:number; L?:number;
  /** Farrington, historical limits: periods in a year (52), years of the past read (5), and, for Farrington, the periods
   *  either side of the same week (3). Historical limits are defined for weeks only. */ periodsPerYear?:number; years?:number; window?:number;
}
export interface DetectRow {
  /** Position in the series. */ index:number; observed:number;
  /** What the baseline expects; null before there is a baseline. */ expected:number|null;
  /** The count, or for EWMA the smoothed level, above which a period signals. */ threshold:number|null;
  /** C1 or C2's standardized count, C3's sum, CUSUM's sum, EWMA's smoothed level. */ statistic:number|null;
  /** THE DECISION LIMIT ON THE STATISTIC'S OWN SCALE (2026-11-21): z(1−α) for EARS, h for CUSUM, the widening limit for
   *  EWMA. A period signals where the statistic passes it; the chart of a method's computation draws the two. */
  limit:number|null;
  signal:boolean|null;
  /** Farrington: the model's dispersion φ, and whether it kept a time trend. */
  phi?:number; trend?:boolean;
}

export const DETECT_DEFAULTS={baseline:7,alphaC12:0.001,alphaC3:0.025,minSigma:0,baselinePeriods:7,k:1.04,h:2.26,lambda:0.3,L:3,
  alphaFarrington:0.05,alphaHistorical:0.025,periodsPerYear:52,years:5,window:3} as const;
/** The α a method uses where none is given. */
export const defaultAlpha=(m:DetectMethod)=>m==='ears-c3'?DETECT_DEFAULTS.alphaC3:m==='farrington'||m==='farrington-noufaily'?DETECT_DEFAULTS.alphaFarrington
  :m==='historical-limits'?DETECT_DEFAULTS.alphaHistorical:DETECT_DEFAULTS.alphaC12;

const empty=(index:number,observed:number):DetectRow=>({index,observed,expected:null,threshold:null,statistic:null,limit:null,signal:null});
const ROW=7;
/** Validates the settings and says what is wrong in words; returns them with the defaults filled. */
export function detectSettings(s:DetectSettings):Required<Omit<DetectSettings,'reset'>>&{reset:boolean}{
  const v={method:s.method,baseline:s.baseline??DETECT_DEFAULTS.baseline,
    alpha:s.alpha??defaultAlpha(s.method),minSigma:s.minSigma??DETECT_DEFAULTS.minSigma,
    baselinePeriods:s.baselinePeriods??DETECT_DEFAULTS.baselinePeriods,k:s.k??DETECT_DEFAULTS.k,h:s.h??DETECT_DEFAULTS.h,reset:!!s.reset,
    lambda:s.lambda??DETECT_DEFAULTS.lambda,L:s.L??DETECT_DEFAULTS.L,
    periodsPerYear:s.periodsPerYear??DETECT_DEFAULTS.periodsPerYear,years:s.years??DETECT_DEFAULTS.years,window:s.window??DETECT_DEFAULTS.window};
  if(!DETECT_METHODS.includes(v.method))throw new Error('Choose a method: EARS C1, C2 or C3, CUSUM, EWMA, Farrington flexible or historical limits.');
  if(!Number.isInteger(v.periodsPerYear)||v.periodsPerYear<2)throw new Error('Periods in a year is a whole number, 2 or more: 52 for weeks, 12 for months.');
  if(!Number.isInteger(v.years)||v.years<1)throw new Error('Years of the past is a whole number, 1 or more.');
  if(!Number.isInteger(v.window)||v.window<0||2*v.window+1>=v.periodsPerYear)throw new Error('The window either side is a whole number, 0 or more, and less than half a year.');
  if(v.method==='historical-limits'&&v.periodsPerYear!==52)throw new Error('Historical limits are defined for weekly counts: 52 periods a year.');
  if(!Number.isInteger(v.baseline)||v.baseline<3)throw new Error('An EARS baseline is 3 periods or more.');
  if(!(v.alpha>0&&v.alpha<0.5))throw new Error('The false-alarm rate α is between 0 and 0.5.');
  if(!(v.minSigma>=0))throw new Error('The least standard deviation is 0 or more.');
  if(!Number.isInteger(v.baselinePeriods)||v.baselinePeriods<2)throw new Error('A baseline is 2 periods or more.');
  if(!(v.k>=0)||!(v.h>0))throw new Error('CUSUM\'s k is 0 or more and its h more than 0.');
  if(!(v.lambda>0&&v.lambda<=1)||!(v.L>0))throw new Error('EWMA\'s λ is above 0 and at most 1, and its L more than 0.');
  return v;
}

/** One series, in order, period by period. The kernel computes (kernel/src/surveillance.rs, moved there 2026-12-02);
 *  this checks the settings, says what is refused in words, and reads its rows back. */
export function detect(series:readonly number[],settings:DetectSettings):DetectRow[]{
  const s=detectSettings(settings),n=series.length;
  if(series.some(x=>!Number.isFinite(x)||x<0))throw new Error('A count is a number, 0 or more, in every period.');
  const short=()=>new Error(`The series has ${n} periods; a baseline of ${s.baselinePeriods} leaves none to watch.`);
  if(!n){if(s.method==='cusum'||s.method==='ewma')throw short();return [];}
  if(!kernel.detect_prepare(n))throw new Error('There is not enough memory for this series.');
  new Float64Array(kernel.memory.buffer,kernel.detect_ptr(0),n).set(series);
  const noufaily=s.method==='farrington-noufaily';
  const code=s.method==='ears-c1'||s.method==='ears-c2'||s.method==='ears-c3'
    ?kernel.detect_ears(Number(s.method.slice(-1)),s.baseline,s.alpha,s.minSigma)
    :s.method==='cusum'?kernel.detect_cusum(s.baselinePeriods,s.k,s.h,s.reset?1:0)
    :s.method==='ewma'?kernel.detect_ewma(s.baselinePeriods,s.lambda,s.L)
    :s.method==='historical-limits'?kernel.detect_historical(s.periodsPerYear,s.years,1,s.alpha)
    // Farrington's defaults, or Noufaily's settings: 10 seasonal blocks, the last 26 periods left out, a negative binomial limit.
    :kernel.detect_farrington(s.periodsPerYear,s.years,s.window,s.alpha,noufaily?10:1,noufaily?26:s.window,noufaily?1:0,5,4,2.58,0.05);
  if(code<0)throw code===-3?short()
    :code===-4?new Error('The baseline\'s mean is 0, so a count cannot be standardized by it: choose a baseline with cases in it.')
    :code===-5?new Error('The baseline does not vary, so EWMA has no spread to set its limit by: choose a longer baseline.')
    :code===-7?new Error('Too many seasonal blocks for this window: choose a smaller window.')
    :new Error(`The kernel refused these settings (${code}).`);
  const out=new Float64Array(kernel.memory.buffer,kernel.detect_ptr(1),n*ROW).slice();
  const at=(t:number,j:number)=>{const v=out[t*ROW+j]!;return Number.isNaN(v)?null:v;};
  const farrington=s.method==='farrington'||noufaily;
  return series.map((x,t)=>{
    const signal=at(t,4),expected=at(t,0);
    if(signal===null)return {...empty(t,x),expected};
    return {index:t,observed:x,expected,threshold:at(t,1),statistic:at(t,2),limit:at(t,3),signal:signal===1,
      ...(farrington?{phi:at(t,5)!,trend:at(t,6)===1}:{})};
  });
}

/** THE NAMES THE PRACTITIONER READS, in the dialog, the table and the receipt. */
export const METHOD_NAMES:Record<DetectMethod,string>={'ears-c1':'EARS C1','ears-c2':'EARS C2','ears-c3':'EARS C3',cusum:'CUSUM',ewma:'EWMA',
  farrington:'Farrington flexible','farrington-noufaily':'Farrington flexible, Noufaily’s settings','historical-limits':'Historical limits (CDC)'};
export const MEASURES=['observed','expected','threshold','statistic','limit','signal'] as const;
/** EACH METHOD'S OWN NAME FOR ITS STATISTIC AND LIMIT (0.231 item 8; decided 2026-12-14, "wide, named by method"): a
 *  column "statistic" said nothing of whose. Farrington's two settings share one statistic. */
export const METHOD_SHORT:Record<DetectMethod,string>={'ears-c1':'C1','ears-c2':'C2','ears-c3':'C3',cusum:'CUSUM',ewma:'EWMA',
  farrington:'Farrington','farrington-noufaily':'Farrington','historical-limits':'Historical limits'};
/** The column each measure is handed on as: observed, expected and threshold as they are, the statistic and limit by
 *  the method's name, and whether the period signals. */
export function measureColumn(measure:typeof MEASURES[number],method:DetectMethod):string{
  return measure==='statistic'||measure==='limit'?`${METHOD_SHORT[method]} ${measure}`:measure==='signal'?'signals':measure;
}

export interface DetectTableSettings extends DetectSettings {timeField:string;groupField?:string}
/** THE OUTPUT'S MEASURE COLUMN, `measure` unless the table's own period or grouping column has that name (an outside
 *  review, 2026-12-03: written over, the table's North and South came out under one key). A taken name gets `_2`, as a
 *  wide read names its own columns (`wideNamesOf`). */
export const detectMeasureColumn=(s:{timeField:string;groupField?:string})=>{
  const taken=[s.timeField,s.groupField];let name='measure',i=2;while(taken.includes(name))name=`measure_${i++}`;return name;};
export interface DetectTableResult {
  table:import('./data-table.js').DataTable;
  /** Per series: its name ('' with none), the periods watched and those that signal. */
  series:{name:string;watched:number;signals:string[];filled:number}[];
  periods:string[];
}

/** A TABLE OF COUNTS, DETECTED: one series per value of `groupField` (one series with none), its periods in order. A
 *  period a series has no row for counts as 0, and is said; a period a series has two rows for is refused, since a
 *  count per period is what each method reads. Out: one row per period, series and measure. */
export function detectTable(table:import('./data-table.js').DataTable,s:DetectTableSettings):DetectTableResult{
  if(!table.keys.includes(s.timeField))throw new Error(`The table has no column "${s.timeField}". It is keyed by ${table.keys.join(', ')}.`);
  if(s.groupField&&!table.keys.includes(s.groupField))throw new Error(`The table has no column "${s.groupField}". It is keyed by ${table.keys.join(', ')}.`);
  if(s.groupField===s.timeField)throw new Error('The column splitting the series cannot also be the periods.');
  const at=(r:{key:Record<string,unknown>},k:string)=>String(r.key[k]??'').trim();
  const periods=[...new Set(table.rows.map(r=>at(r,s.timeField)).filter(Boolean))];
  const numeric=periods.every(p=>p!==''&&Number.isFinite(Number(p)));
  periods.sort((a,b)=>numeric?Number(a)-Number(b):a<b?-1:a>b?1:0);
  const names=s.groupField?[...new Set(table.rows.map(r=>at(r,s.groupField!)))].sort():[''];
  const column=detectMeasureColumn(s);
  const rows:import('./data-table.js').DataTable['rows']=[],series:DetectTableResult['series']=[];
  for(const name of names){
    const counts=new Map<string,number>();
    for(const r of table.rows){
      if(s.groupField&&at(r,s.groupField)!==name)continue;
      const p=at(r,s.timeField);if(!p)continue;
      if(counts.has(p))throw new Error(`${name?`"${name}" has`:'The table has'} two rows for ${p}. Each method reads one count per period: `
        +'choose the column that splits the series, or select the rows of one measure first.');
      if(r.value===null||r.value===undefined)throw new Error(`${p}${name?` for "${name}"`:''} has no count.`);
      counts.set(p,r.value);
    }
    const filled=periods.filter(p=>!counts.has(p)).length;
    const result=detect(periods.map(p=>counts.get(p)??0),s);
    result.forEach((d,i)=>{const p=periods[i]!;
      for(const m of MEASURES){const v=m==='signal'?(d.signal===null?null:d.signal?1:0):d[m];
        rows.push({key:{[s.timeField]:p,...(s.groupField?{[s.groupField]:name}:{}),[column]:measureColumn(m,s.method)},value:v===null?null:Number(v)});}});
    series.push({name,watched:result.filter(d=>d.signal!==null).length,signals:result.filter(d=>d.signal).map(d=>periods[d.index]!),filled});
  }
  const keys=[s.timeField,...(s.groupField?[s.groupField]:[]),column];
  // ONE ROW PER PERIOD (0.231 item 8): shown wide, each measure its own column, as a line list reads. Shown, not declared
  // `wide`: declared, Chart read it as a file of columns and titled the figure "date, one panel for each of its columns".
  const subjectKeys=[s.timeField,...(s.groupField?[s.groupField]:[])];
  const short=METHOD_SHORT[s.method];
  return {periods,series,table:{kind:'data-table',keys,valueField:'value',rows,rowCount:rows.length,
    missingValueCount:rows.filter(r=>r.value===null).length,primaryKey:keys,shownWide:{measureKey:column,subjectKeys},
    columns:{[column]:{label:'Measure',description:`observed, expected, threshold (a count), ${short} statistic and ${short} limit (the method's own scale), and signals (1 where the period signals) by ${METHOD_NAMES[s.method]}`,origin:'file',confirmed:true}}} as import('./data-table.js').DataTable};
}

/** One sentence of what a detection found, for the Inspector, the receipt and Notes. */
export function detectSentence(r:DetectTableResult,s:DetectTableSettings):string{
  const n=(x:number)=>x.toLocaleString('en');
  const said=r.series.map(x=>`${x.name?`${x.name}: `:''}${x.signals.length?`${n(x.signals.length)} of ${n(x.watched)} periods signal (${x.signals.slice(0,6).join(', ')}${x.signals.length>6?' …':''})`:`none of ${n(x.watched)} periods signals`}`);
  const filled=r.series.reduce((t,x)=>t+x.filled,0);
  return `${METHOD_NAMES[s.method]} over ${n(r.periods.length)} periods${r.series.length>1?` in ${r.series.length} series`:''}: ${said.join('; ')}.`
    +(filled?` ${n(filled)} period${filled===1?'':'s'} with no row counted as 0.`:'');
}

/** WORKFLOWS SAVED BEFORE DETECTION'S COLUMNS WERE NAMED (0.231 item 8): a chart, or a selection of rows, reading the
 *  measures as "statistic", "limit" and "signal" reads them by their names now, so it draws what it drew. Only the steps
 *  a Detection feeds, and only the names it gave. */
export function migrateDetectionMeasures(workflow:{nodes:{id:string;type:string;params:unknown}[];edges:{from:string;to:string}[]}):void{
  for(const detection of workflow.nodes){
    if(detection.type!=='detect_unusual_counts')continue;
    const method=(detection.params as {method?:DetectMethod}).method;
    if(!method||!(method in METHOD_SHORT))continue;
    const renamed=(name:unknown)=>name==='statistic'||name==='limit'||name==='signal'?measureColumn(name,method):name;
    for(const edge of workflow.edges.filter(e=>e.from===detection.id)){
      const step=workflow.nodes.find(n=>n.id===edge.to);
      const p=step?.params as Record<string,unknown>|undefined;if(!p)continue;
      if(step!.type==='chart_output'){
        const marks=p.seriesMarks as Record<string,unknown>|undefined;
        if(marks)p.seriesMarks=Object.fromEntries(Object.entries(marks).map(([k,v])=>[renamed(k) as string,v]));
        const signals=p.signals as {from?:unknown;on?:unknown}|undefined;
        if(signals){signals.from=renamed(signals.from);signals.on=renamed(signals.on);}
      }
      if(step!.type==='select_rows'&&Array.isArray(p.values))p.values=p.values.map(renamed);
    }
  }
}
