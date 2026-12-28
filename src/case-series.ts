import type {DataTable} from './data-table.js';
import {clearOf} from './downstream-names.js';
import type {PointCollection,WorkflowNode} from './types.js';
import type {ChartSummary,Receipt} from './results.js';
import {completenessSentence} from './reporting-completeness.js';

/** Cases by period: the time axis, built on the input the application already has.
 *
 *  A series states what it is a series of. The kind of date is required, because a curve by date of
 *  death is not a curve by date of onset and the two must never be read as interchangeable; the
 *  weight is declared, because a row may stand for several people, as the John Snow file's 250 rows
 *  carry 489 deaths. See docs/experiments/61-input-dimensions.md. */
export const DATE_KINDS=['onset','report','death','specimen-collection','other'] as const;
export type DateKind=typeof DATE_KINDS[number];
/** `week` begins on a Monday (ISO 8601). `week-sunday` begins on a Sunday: the epidemiological week of Brazil's
 *  notification system and of the United States, as Brazil's `data_iniSE` records it (experiment 187).
 *  `week-saturday` begins on a Saturday and ends on a Friday, as DHIS2's WeeklySaturday period type does (fepi-1, 0.237). */
/** `weekday` is the day of the week, Monday to Sunday as ISO 8601 numbers them (the practitioner, 2026-11-12, asking
 *  whether Hagelloch's onsets fall on some days more than others): a cycle, not a time axis, so all seven are kept. */
/** `month-of-year` likewise: January to December, all twelve kept, for a season across years of data (the practitioner,
 *  2026-11-12: "Maybe we should also add month of the year"). */
/** `quarter`: three months, named by the year's quarter (the practitioner, 2026-12-16, reading a narrative that spoke
 *  of quarters against an axis that showed none). A time axis like `month`, not a cycle: 2014-Q4 and 2015-Q4 are apart. */
/** `days`: periods of several days, how many stated (the practitioner, 2026-12-15: "can we add a 3-day Epi curve?"), the
 *  first beginning on the earliest dated record, so no period is cut short at the start of the outbreak. */
export const PERIODS=['hour','day','days','week','week-sunday','week-saturday','month','quarter','weekday','month-of-year'] as const;
export type Period=typeof PERIODS[number];
/** Each period in words, for the axis, the caption and the method. */
export const PERIOD_WORDS:Record<Period,string>={hour:'hour',day:'day',days:'period of several days',week:'week','week-sunday':'week starting Sunday','week-saturday':'week starting Saturday',month:'month',quarter:'quarter',weekday:'day of the week','month-of-year':'month of the year'};
export const WEEKDAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'] as const;
export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'] as const;
/** The cycles: a period that repeats, counted by its place in the cycle and not along time. */
const CYCLES:Partial<Record<Period,readonly string[]>>={weekday:WEEKDAYS,'month-of-year':MONTHS};
/** A FOLDED CYCLE IS NOT A REPORTING AXIS (Gemini's review of PR #64, 2026-12-18): "Sunday" and "December" are
 *  buckets every week and every year falls into, so the last of them is not the latest period and cannot be still
 *  being reported. S4's answer is about a chronological series and is not asked of these. */
export const isCyclicPeriod=(period:Period):boolean=>!!CYCLES[period];
/** How many days a period of several days holds, where none is stated: three, the curve the practitioner asked for. */
export const SEVERAL_DAYS=3;
/** THE LONGEST SERIES A TAB HOLDS, measured 2026-12-27 in Chromium (scripts/probes/case-series-pushed.browser.mjs): by the
 *  hour, 150,000 periods ran in 5.2 s and drew in 18 s with 1.1 GB of heap; 200,000 crashed the tab once, 450,000 left the
 *  page unanswering after the run, and a century by the hour (876,577) hung and failed at the browser's longest string.
 *  Before, 5,000 periods, chosen, which refused 14 years by the day and one year by the hour. */
export const MAX_SERIES_PERIODS=150_000;
const tooLong=(from:string,to:string,word:string)=>`${from} to ${to} is more than ${MAX_SERIES_PERIODS.toLocaleString('en')} ${word}s, `
  +'the most a browser tab was measured to hold and draw. Check the earliest and latest dates: one may be mistyped. Or choose a longer period.';
/** A series' period in words, its days counted: "3-day period", "week", "day of the week". */
export const periodWord=(p:{period:Period;days?:number|null}):string=>p.period==='days'?`${p.days??SEVERAL_DAYS}-day period`:PERIOD_WORDS[p.period];
/** How many days, as stated: a whole number of at least one, or the step says so. */
export function daysOf(days:unknown):number{
  if(days===undefined||days===null||days==='')return SEVERAL_DAYS;
  const n=typeof days==='number'?days:Number(days);
  if(!Number.isInteger(n)||n<1)throw new Error(`State how many days each period holds as a whole number of days, 1 or more, not "${String(days)}".`);
  return n;
}

export interface SeriesBin {key:string; label:string; count:number;
  /** The value of the column the series is split by, where it is (experiment 210): one bin per period and value. */ group?:string}
export interface CaseSeries {
  kind:'case-series'; bins:SeriesBin[]; total:number; period:Period; dateKind:DateKind;
  /** With `days`: how many days each period holds. */ days?:number;
  /** From a table whose rows are cases, each named once (2026-11-15): the column, and how many rows were read. */
  caseId?:string; rowsRead?:number;
  /** SPLIT BY A COLUMN (experiment 210): its name and its values, in order; each bin then carries its group. */
  splitBy?:string; groups?:string[];
  dateField:string; weightField:string|null; datedRecords:number; undatedRecords:number;
  undated:{id:string; name:string; value:string}[]; firstPeriod:string|null; lastPeriod:string|null;
  /** The unit of each count, where the table read declares one: Brazil's "notified cases/week". */
  unit?:string;
  /** WHAT EACH RECORD COUNTED IS, where it is said (0.231 item 7): emergency visits are counted as visits, not cases. */
  record?:{one:string;many:string};
  /** A SPAN (2026-12-08): the column each record ends at, so it counts in every period from its date's to its end's,
   *  and the date a blank end runs to. A count of who was in post in a period, never of who began in it. */
  endField?:string; openUntil?:string;
  /** WHETHER THE LATEST PERIOD IS COMPLETE, as the study design declares it (S4; 0.234 item 4). Set by the run from
   *  `latestPeriodDeclaredFor`, absent where nothing was declared. Only `'incomplete'` marks a bin: `'complete'` and
   *  `'not-stated'` are answers about the series, not about any one bar. */
  latestPeriod?:'complete'|'incomplete'|'not-stated';
  /** THE UNITS THAT REPORTED IN EACH PERIOD (fepi-4, 0.236), where a reporting-unit column is named: each period's units
   *  with a record in it, in period order, and how many records named none. Chronological periods only. */
  reporting?:{unitField:string;periods:{key:string;label:string;units:string[]}[];unitlessRecords:number};
  /** Each period's completeness against the expected units, set by the run (`reporting-completeness.ts`). */
  completeness?:import('./reporting-completeness.js').ReportingCompleteness;
}
export type SeriesTable=DataTable&{series:CaseSeries};

const ISO=/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2})?)?$/;
const pad=(n:number)=>String(n).padStart(2,'0');

/** ISO 8601 only. A widget that guessed between day-first and month-first ordering would be wrong
 *  silently for a third of the year, so an unrecognised value is reported as undated, never parsed. */
function parseDate(value:unknown):{year:number;month:number;day:number;hour?:number}|null{
  const text=typeof value==='string'?value.trim():typeof value==='number'?String(value):'';
  const match=ISO.exec(text);
  if(!match)return null;
  const [year,month,day]=[Number(match[1]),Number(match[2]),Number(match[3])];
  const date=new Date(Date.UTC(year,month-1,day));
  if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return null;
  // A TIME OF DAY, where the date carries one (2026-11-15): read for the hour, never invented for a date without one.
  if(match[4]!==undefined){const hour=Number(match[4]),minute=Number(match[5]);if(hour>23||minute>59)return null;return {year,month,day,hour};}
  return {year,month,day};
}
const utc=(d:{year:number;month:number;day:number})=>Date.UTC(d.year,d.month-1,d.day);

/** Where periods of several days begin and how long they are. */
interface DaysFrom {from:number; days:number}
export function periodKey(parts:{year:number;month:number;day:number;hour?:number},period:Period,several?:DaysFrom):string{
  if(period==='days'){const {from,days}=several!,step=days*86_400_000;
    return new Date(from+Math.floor((utc(parts)-from)/step)*step).toISOString().slice(0,10);}
  if(period==='hour')return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour!)}`;
  if(period==='month')return `${parts.year}-${pad(parts.month)}`;
  // A QUARTER keyed as the narrative writes it: 2014-Q1 for January to March. One character per field, so the key's
  // order is time's order.
  if(period==='quarter')return `${parts.year}-Q${Math.floor((parts.month-1)/3)+1}`;
  if(period==='day')return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
  // 1 for Monday to 7 for Sunday, so the key's order is the week's.
  if(period==='weekday')return String((new Date(utc(parts)).getUTCDay()+6)%7+1);
  if(period==='month-of-year')return String(parts.month);
  // A week keyed by its first day, so order is the key's order: the Monday before (ISO 8601), the Sunday before, or the
  // Saturday before.
  const date=new Date(utc(parts));
  date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+7-WEEK_START[period as WeekPeriod])%7);
  return date.toISOString().slice(0,10);
}
type WeekPeriod='week'|'week-sunday'|'week-saturday';
const isWeek=(period:Period):period is WeekPeriod=>period==='week'||period==='week-sunday'||period==='week-saturday';
/** Each week's first day, as Date.getUTCDay counts them: Sunday 0. */
const WEEK_START:Record<WeekPeriod,number>={week:1,'week-sunday':0,'week-saturday':6};
/** DHIS2'S PERIOD ID FOR A WEEK (fepi-1, 0.237): 2024W12, 2024SunW12, 2024SatW12. Week 1 of a year is the first week
 *  holding four or more of that year's days, so a week belongs to the year of its fourth day and is numbered from
 *  there. DHIS2 applies the one rule to all three (WeeklyAbstractPeriodType, WeekFields.of(firstDay, 4)); it is ISO
 *  8601's for Monday weeks and the MMWR's for Sunday weeks. */
const WEEK_ID:Record<WeekPeriod,string>={week:'W','week-sunday':'SunW','week-saturday':'SatW'};
export function weekId(key:string,period:WeekPeriod):string{
  const fourth=new Date(key+'T00:00:00Z');fourth.setUTCDate(fourth.getUTCDate()+3);
  const year=fourth.getUTCFullYear(),dayOfYear=(fourth.getTime()-Date.UTC(year,0,1))/86_400_000;
  return `${year}${WEEK_ID[period]}${Math.floor(dayOfYear/7)+1}`;
}
const nextKey=(key:string,period:Period,days=1):string=>{
  if(period==='hour'){const date=new Date(key+':00:00Z');date.setUTCHours(date.getUTCHours()+1);return date.toISOString().slice(0,13);}
  if(period==='month'){const [y,m]=key.split('-').map(Number);return m===12?`${y+1}-01`:`${y}-${pad(m+1)}`;}
  if(period==='quarter'){const y=Number(key.slice(0,4)),q=Number(key.slice(6));return q===4?`${y+1}-Q1`:`${y}-Q${q+1}`;}
  const date=new Date(key+'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()+(period==='day'?1:period==='days'?days:7));
  return date.toISOString().slice(0,10);
};
const label=(key:string,period:Period,days=1)=>period==='hour'?`${key.slice(0,10)} ${key.slice(11)}:00`
  :period==='days'?`${days} day${days===1?'':'s'} beginning ${key}`
  :isWeek(period)?`Week beginning ${key}`
  :CYCLES[period]?CYCLES[period]![Number(key)-1]!:key;

export interface SeriesOptions {dateField:string; dateKind:DateKind; period:Period; /** With `days`: how many. */ days?:number|null; weightField?:string|null; splitBy?:string|null;
  /** A span's end column, and the date a blank end runs to (2026-12-08). */ endField?:string|null; openUntil?:string|null;
  /** The column naming each record's reporting unit, such as its facility (fepi-4). */ unitField?:string|null}

/** The same series from a keyed table, because a time series often arrives without geometry: Snow's
 *  daily table of attacks and deaths has dates and no places, while his map has places and no dates.
 *  Neither can be turned into the other, which is why both paths exist. */
/** `rowAsCase`: each row is one case, counted, its value not read (a line list as a table: MERS's cases, whose value
 *  column is age, 2026-11-15). Otherwise each row is as many cases as its value. `splitBy`: a key column, as for points. */
export function caseSeriesFromTable(table:DataTable,options:Omit<SeriesOptions,'weightField'>&{rowAsCase?:boolean;
  /** With `rowAsCase`: the column naming each case, so a case in several rows (one per recorded source) counts once. */
  caseId?:string|null}):CaseSeries{
  const {dateField,dateKind,period}=options,splitBy=options.splitBy?.trim()||null,endField=options.endField?.trim()||null;
  if(endField&&!table?.keys?.includes(endField))
    throw new Error(`The table has no key column "${endField}" for where each record ends. Its key columns are: ${table?.keys?.join(', ')}.`);
  if(table?.kind!=='data-table')throw new Error(options.rowAsCase?'Connect a table of cases, one row each.':'Connect a table of counts by date.');
  if(!table.keys.includes(dateField))
    throw new Error(`The table has no key column "${dateField}". Its key columns are: ${table.keys.join(', ')}.`);
  if(splitBy&&!table.keys.includes(splitBy))
    throw new Error(`The table has no key column "${splitBy}" to split by. Its key columns are: ${table.keys.join(', ')}.`);
  const unitField=options.unitField?.trim()||null;
  if(unitField&&!table.keys.includes(unitField))
    throw new Error(`The table has no key column "${unitField}" naming the reporting unit. Its key columns are: ${table.keys.join(', ')}.`);
  const caseId=options.rowAsCase?options.caseId?.trim()||null:null;
  if(caseId&&!table.keys.includes(caseId))
    throw new Error(`The table has no key column "${caseId}" naming the cases. Its key columns are: ${table.keys.join(', ')}.`);
  // ONE CASE, ONCE: its rows must agree on its date and on what it is split by, or the step says which case disagrees.
  const seen=new Map<string,DataTable['rows'][number]>();
  const rows=caseId?table.rows.filter(row=>{
    const id=String(row.key[caseId]??'').trim();if(!id)return true;
    const held=seen.get(id);
    if(!held){seen.set(id,row);return false;}
    for(const column of [dateField,...(splitBy?[splitBy]:[])])
      if(String(held.key[column]??'')!==String(row.key[column]??''))
        throw new Error(`The case "${id}" is in two rows with different ${column}: ${held.key[column]||'empty'} and ${row.key[column]||'empty'}. A case is counted once, at one date.`);
    return false;
  }).concat([]):table.rows;
  const counted=caseId?[...seen.values(),...rows]:rows;
  const features=counted.map((row,index)=>({type:'Feature' as const,id:`row-${index+1}`,
    properties:{name:endField?String(row.key[caseId??table.keys.find(k=>k!==dateField&&k!==endField)??dateField]??`Row ${index+1}`):`Row ${index+1}`,
      [dateField]:row.key[dateField],...(endField?{[endField]:row.key[endField]??''}:{}),...(splitBy?{[splitBy]:row.key[splitBy]??''}:{}),
      ...(unitField?{[unitField]:row.key[unitField]??''}:{}),
      ...(options.rowAsCase?{}:{[table.valueField]:row.value===null?'':row.value})} as Record<string,unknown>,geometry:null}));
  const series=caseSeries({type:'FeatureCollection',features} as unknown as PointCollection,
    {dateField,dateKind,period,days:options.days,weightField:options.rowAsCase?null:table.valueField,splitBy,endField,openUntil:options.openUntil??null,unitField});
  // THE COUNTS KEEP THEIR UNIT: each row's value is summed as it is, so the table's unit is the series'. Rows counted as
  // cases are cases.
  const named=caseId?{...series,caseId,rowsRead:table.rows.length}:series;
  return !options.rowAsCase&&table.unit?.trim()?{...named,unit:table.unit.trim()}:named;
}

export function caseSeries(points:PointCollection,options:SeriesOptions):CaseSeries{
  const {dateField,dateKind,period}=options,weightField=options.weightField?.trim()||null;
  if(!dateField?.trim())throw new Error('Name the attribute holding the event date. This widget reads no date it was not told about.');
  if(!DATE_KINDS.includes(dateKind))throw new Error(`State which kind of date this is: ${DATE_KINDS.join(', ')}. A curve by date of death is not a curve by date of onset.`);
  if(!PERIODS.includes(period))throw new Error(`Choose a period: ${PERIODS.map(x=>PERIOD_WORDS[x]).join(', ')}.`);
  if(!points?.features?.length)throw new Error('Cases by period needs at least one record.');
  // PERIODS OF SEVERAL DAYS BEGIN ON THE EARLIEST DATED RECORD, so the first is never cut short.
  const days=period==='days'?daysOf(options.days):undefined;
  let several:DaysFrom|undefined;
  if(days!==undefined){
    // A loop, not Math.min(...): a spread of a long line list overflows the stack.
    let first=Infinity;
    for(const f of points.features){const d=parseDate((f.properties as Record<string,unknown>)[dateField]);if(d&&utc(d)<first)first=utc(d);}
    several={from:Number.isFinite(first)?first:0,days};
  }
  const many=days!==undefined?{days}:{};

  const counts=new Map<string,number>(),undated:CaseSeries['undated']=[];
  // A SPAN COUNTS IN EVERY PERIOD IT OVERLAPS (2026-12-08): from its date's period to its end's. A blank end runs to the
  // date stated, and with none the step stops and names the records: an open end is not guessed.
  const endField=options.endField?.trim()||null,openText=options.openUntil?.trim()||'';
  const openUntil=endField&&openText?parseDate(openText):null;
  if(endField){
    if(CYCLES[period])throw new Error(`A span is counted over periods in order: choose ${PERIODS.filter(p=>!CYCLES[p]).map(p=>PERIOD_WORDS[p]).join(', ')}, not ${PERIOD_WORDS[period]}.`);
    if(openText&&!openUntil)throw new Error(`"${openText}" is not a date written year-month-day: state the date a blank ${endField} runs to as 2026-03-27.`);
    // BY THE HOUR, A BLANK END NEEDS A TIME (Gemini's review of PR #38, 2026-12-08): a date alone sent every open record
    // to the undated, as a date with no time is by the hour, without a word.
    if(period==='hour'&&openUntil&&openUntil.hour===undefined)
      throw new Error(`By the hour, state the time a blank ${endField} runs to as well, such as ${openText}T17:00.`);
    const open=points.features.filter(f=>{const p=f.properties as Record<string,unknown>;return parseDate(p[dateField])&&!String(p[endField]??'').trim();});
    if(open.length&&!openUntil)throw new Error(`${open.length} ${open.length===1?'row has':'rows have'} no ${endField}: `
      +`${open.slice(0,5).map(f=>String((f.properties as Record<string,unknown>).name??f.id)).join(', ')}${open.length>5?', …':''}. `
      +`State the date a blank ${endField} runs to, such as the day the list was made.`);
  }
  // SPLIT BY A COLUMN (experiment 210): each period counted for each of its values, blank its own value, as a case
  // without a class is still a case.
  const splitBy=options.splitBy?.trim()||null,byGroup=new Map<string,Map<string,number>>();
  // WHICH UNITS REPORTED IN EACH PERIOD (fepi-4): a record counts as its unit's report in every period it is counted in,
  // a count of 0 included, since a 0 is a report. Not for a cycle, where every week falls into the same Sunday.
  const unitField=options.unitField?.trim()||null,unitsIn=unitField&&!CYCLES[period]?new Map<string,Set<string>>():null;
  let unitless=0;
  let total=0,datedRecords=0;
  for(const feature of points.features){
    const properties=feature.properties as Record<string,unknown>;
    const parsed=parseDate(properties[dateField]);
    // BY THE HOUR, a date with no time is not put at midnight: it is listed with the undated, its value as written.
    const parts=period==='hour'&&parsed&&parsed.hour===undefined?null:parsed;
    if(!parts){
      undated.push({id:String(feature.id),name:String(properties.name??feature.id),
        value:properties[dateField]===undefined?'(attribute absent)':String(properties[dateField]??'')});
      continue;
    }
    let weight=1;
    if(weightField){
      const raw=properties[weightField];
      // A BLANK WEIGHT IS NOT ZERO (the table stress tests, 2026-11-22): Number('') is 0, and a row with no count made its
      // period's total 0 rather than unknown.
      if(raw===null||raw===undefined||String(raw).trim()===''){
        const blank=points.features.filter(f=>{const r=(f.properties as Record<string,unknown>)[weightField];return r===null||r===undefined||String(r).trim()==='';}).length;
        throw new Error(`Record ${feature.id} has no case weight in "${weightField}"${blank>1?`, and ${blank-1} other record${blank===2?' has':'s have'} none either`:''}. `
          +'A weight is not guessed, and a blank is not zero: fill it in, or select the rows that have one.');}
      weight=typeof raw==='number'?raw:Number(String(raw).trim());
      if(!Number.isFinite(weight)||weight<0)
        throw new Error(`Record ${feature.id} has a case weight of "${String(raw)}" in "${weightField}". A weight must be a number of at least zero; it is not guessed.`);
    }
    const key=periodKey(parts,period,several);
    const unit=unitsIn?String(properties[unitField!]??'').trim():'';
    let last=key;
    if(endField){
      const written=String(properties[endField]??'').trim(),end=written?parseDate(written):openUntil;
      const endParts=period==='hour'&&end&&end.hour===undefined?null:end;
      if(!endParts){undated.push({id:String(feature.id),name:String(properties.name??feature.id),value:`${endField}: ${written}`});continue;}
      if(utc(endParts)+(endParts.hour??0)*3_600_000<utc(parts)+(parts.hour??0)*3_600_000)
        throw new Error(`${String(properties.name??feature.id)}: ${endField} ${written||openText} is before ${dateField} ${String(properties[dateField])}. A span ends after it begins.`);
      last=periodKey(endParts,period,several);
    }
    const group=splitBy?String(properties[splitBy]??'').trim():'',held=splitBy?byGroup.get(group)??new Map<string,number>():null;
    // One period for a date; every period from the date's to the end's, up to the measured limit, stopped at its own record
    // before a century is walked (Gemini's review of PR #38, 2026-12-08). The span is stated in the Methods line.
    let walked=0;
    for(let at=key;;at=nextKey(at,period,days)){
      if(++walked>MAX_SERIES_PERIODS)throw new Error(`${String(properties.name??feature.id)}: ${dateField} `
        +tooLong(String(properties[dateField]),`${endField} ${String(properties[endField!]??'').trim()||openText}`,periodWord({period,days})));
      counts.set(at,(counts.get(at)??0)+weight);
      if(held)held.set(at,(held.get(at)??0)+weight);
      if(unitsIn&&unit){const here=unitsIn.get(at)??new Set<string>();here.add(unit);unitsIn.set(at,here);}
      if(at>=last)break;
    }
    if(held)byGroup.set(group,held);
    // Counted only where the record was: an undated one is in no period and no unit's report.
    if(unitsIn&&!unit)unitless++;
    total+=weight;datedRecords++;
  }
  const keys=[...counts.keys()].sort();
  const bins:SeriesBin[]=[];
  // EVERY PLACE IN THE CYCLE, in its order: a day or a month with no case is a finding, as an empty period is.
  const cycle=CYCLES[period];
  if(cycle){
    for(const [i,name] of cycle.entries())bins.push({key:String(i+1),label:name,count:counts.get(String(i+1))??0});
    return {kind:'case-series',...splitBins(bins,splitBy,byGroup),total,period,dateKind,dateField,weightField,
      datedRecords,undatedRecords:undated.length,undated:undated.slice(0,50),firstPeriod:bins[0]!.key,lastPeriod:bins.at(-1)!.key,...spanOf(endField,openText)};
  }
  // Zero-count periods are retained: a gap in a curve is a fact about the outbreak, and omitting
  // empty periods would compress the time axis and misstate the shape.
  for(let key=keys[0];key!==undefined&&key<=keys[keys.length-1];key=nextKey(key,period,days)){
    bins.push({key,label:label(key,period,days),count:counts.get(key)??0});
    if(bins.length>MAX_SERIES_PERIODS)throw new Error(`This date range, ${tooLong(keys[0]!,keys[keys.length-1]!,periodWord({period,days}))}`);
  }
  return {kind:'case-series',...splitBins(bins,splitBy,byGroup),total,period,...many,dateKind,dateField,weightField,
    datedRecords,undatedRecords:undated.length,undated:undated.slice(0,50),
    firstPeriod:keys[0]??null,lastPeriod:keys[keys.length-1]??null,...spanOf(endField,openText),
    ...(unitsIn?{reporting:{unitField:unitField!,unitlessRecords:unitless,
      periods:bins.map(b=>({key:b.key,label:b.label,units:[...(unitsIn.get(b.key)??[])].sort((a,b)=>a.localeCompare(b))}))}}:{})};
}
const spanOf=(endField:string|null,openUntil:string)=>endField?{endField,...(openUntil?{openUntil}:{})}:{};
/** What a span count says it is: each record in every period from its date to its end. */
const spanWords=(series:CaseSeries)=>series.endField?`each record counted in every ${periodWord(series)} from ${series.dateField} to ${series.endField}`
  +(series.openUntil?`, a blank ${series.endField} running to ${series.openUntil}`:''):'';
/** Every period for every group, zeros kept; groups in their own order, numbers as numbers, blank last. */
function splitBins(bins:SeriesBin[],splitBy:string|null,byGroup:Map<string,Map<string,number>>):{bins:SeriesBin[];splitBy?:string;groups?:string[]}{
  if(!splitBy)return {bins};
  const groups=[...byGroup.keys()].sort((a,b)=>a===''?1:b===''?-1:Number.isFinite(Number(a))&&Number.isFinite(Number(b))?Number(a)-Number(b):a.localeCompare(b));
  return {splitBy,groups,bins:groups.flatMap(group=>bins.map(bin=>({...bin,group,count:byGroup.get(group)!.get(bin.key)??0})))};
}

/** WHAT THE LATEST PERIOD HOLDS, ACROSS EVERY GROUP, and whether the series fell into it (Gemini's review of PR #64,
 *  2026-12-18). Two things were read off `bins.at(-1)` and both were wrong for a split series:
 *
 *    * `splitBins` lays the bins out group by group, each group holding every period, blank group last -- so the last
 *      bin is the LAST GROUP's count in the last period, frequently 0, and that number was written into Methods as the
 *      series' count so far.
 *    * the limitation asserted "the fall at the end of this series is reporting delay" however the numbers moved, so a
 *      surging outbreak whose latest period was already its highest was told its rise was delay.
 *
 *  Undefined where there is no last period to read, which is how the caller knows to say nothing. */
export function latestPeriodReading(series:CaseSeries):{label:string;count:number;fell:boolean}|undefined{
  const total=(key:string|null|undefined):{label:string;count:number}|undefined=>{
    if(key===null||key===undefined)return undefined;
    const inPeriod=series.bins.filter(b=>b.key===key);
    return inPeriod.length?{label:inPeriod[0]!.label,count:inPeriod.reduce((sum,b)=>sum+b.count,0)}:undefined;};
  const last=total(series.lastPeriod);
  if(!last)return undefined;
  const keys=[...new Set(series.bins.map(b=>b.key))];
  const before=total(keys[keys.indexOf(series.lastPeriod!)-1]);
  return {...last,fell:!!before&&last.count<before.count};
}

/** The key column a case-series table carries. Named so an Inspector can offer it without a run. */
export const SERIES_TABLE_KEYS=['period'] as const;
/** The key columns for a period: a series by week also carries each week's number, as DHIS2 names it (fepi-1). */
export const seriesTableKeys=(period:Period):string[]=>[...SERIES_TABLE_KEYS,...(isWeek(period)?['week']:[])];

export function seriesTable(series:CaseSeries):SeriesTable&{sentence?:string}{
  // KEPT CLEAR OF THE KEYS (PR #59's review, 2026-12-15): records said to be "periods" are not counted under the period's own name.
  const keys=seriesTableKeys(series.period),period=series.period;
  const counted=clearOf(series.record?.many??'cases',[...keys,series.splitBy]);
  return {kind:'data-table',keys:[...keys,...(series.splitBy?[series.splitBy]:[])],valueField:counted,
    rows:series.bins.map(bin=>({key:{period:bin.key,...(isWeek(period)?{week:weekId(bin.key,period)}:{}),
      ...(series.splitBy?{[series.splitBy]:bin.group??''}:{})},value:bin.count})),
    rowCount:series.bins.length,missingValueCount:0,...(series.unit?{unit:series.unit}:{}),counts:[counted],series,
    // COMPLETENESS BESIDE THE COUNTS (fepi-4): the result screen shows a table's sentence beside it.
    ...(series.completeness?{sentence:completenessSentence(series.completeness,periodWord(series))}:{})};
}

/** The chart a Chart output renders: ordered period bins, which is what an epidemic curve is. */
export function seriesChart(series:CaseSeries):ChartSummary{
  const kinds:Record<DateKind,string>={onset:'date of onset',report:'date of report',death:'date of death',
    'specimen-collection':'date of specimen collection',other:'a date of unstated kind'};
  const records=series.datedRecords+series.undatedRecords;
  // THE LAST BAR IS MARKED WHERE THE DECLARATION SAYS IT IS NOT FINISHED (S4; 0.234 item 4). Marked by PERIOD and not
  // by position in the array, so that a split series marks the final period in every panel rather than only the last
  // panel's -- reporting delay is a property of the date, and it does not pick one group to be late.
  // NOT A FOLDED CYCLE (Gemini's review of PR #64): `at(-1)` is Sunday or December there, a bucket and not a latest
  // period. `.key` is right for a split series, where every group carries the same period keys.
  const latest=series.latestPeriod==='incomplete'&&!isCyclicPeriod(series.period)?series.bins.at(-1)?.key:undefined;
  const mark=<T extends {key:string}>(bin:T):T=>latest!==undefined&&bin.key===latest?{...bin,incomplete:true}:bin;
  return {field:'period',total:series.total,
    // A SPLIT SERIES IS PANELS OF ONE CHART, one per value, which Chart draws as panels or, asked, stacked.
    bins:series.splitBy?series.bins.map(({group,...bin})=>mark({...bin,panel:group??''})):series.bins.map(mark),
    ...(series.splitBy?{panels:series.groups??[],temporal:series.period==='day',groupedBy:series.splitBy}:{}),
    ...(series.weightField?{records}:{}),
    ...(series.unit?{unit:series.unit}:{}),
    // WHAT IS COUNTED, NAMED (0.231 item 7): "Visits", where the records are said to be visits.
    ...(series.record?{valueTitle:series.record.many.charAt(0).toUpperCase()+series.record.many.slice(1)}:{}),
    // The axis says WHICH date, not merely that there are dates. "Date of onset, by day" rather
    // than "Category", and the declared kind travels with it so a chart cannot quietly relabel
    // the series it was built from.
    // A DATE OF UNSTATED KIND IS NAMED BY ITS COLUMN (2026-12-08): "Start, by month", not "Date of unstated kind".
    categoryTitle:`${series.dateKind==='other'?series.dateField:kinds[series.dateKind].replace(/^a? ?date/,'Date')}, by ${periodWord(series)}`,
    caption:series.endField?`Records in each ${periodWord(series)} from ${series.dateField} to ${series.endField}`
      +(series.openUntil?`, a blank ${series.endField} running to ${series.openUntil}`:'')
      +(series.undatedRecords?` · ${series.undatedRecords} record(s) without a usable date are excluded and listed`:''):`Cases by ${periodWord(series)} of ${kinds[series.dateKind]}`+(series.weightField?`, weighted by ${series.weightField}`:'')
      +(series.undatedRecords?` · ${series.undatedRecords} record(s) without a usable date are excluded and listed`:'')
      // THE PERIODS BELOW THE TARGET, ON THE CURVE (fepi-4): a short bar there may be units not reporting.
      +(()=>{const low=series.completeness?.periods.filter(p=>p.belowTarget)??[];
        return low.length?` · reporting below ${series.completeness!.target}% in ${low.length} ${low.length===1?periodWord(series):'periods'}: `
          +low.slice(0,4).map(p=>`${p.label} ${Math.round(p.completeness!)}%`).join(', ')+(low.length>4?', …':''):'';})()};
}

export function seriesReceipt(node:{id:string},series:CaseSeries,runId:string,source:string):Receipt{
  const base=`urn:fieldwork:run:${runId}:`,entity=`<${base}output:${node.id}>`,activity=`<${base}output:${node.id}:activity>`;
  const quote=(value:string)=>JSON.stringify(value);
  let facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n'
    +`${activity} a fw:CaseSeriesComputation, prov:Activity; prov:used <${base}output:${source}>; `
    +`fw:eventDateField ${quote(series.dateField)}; fw:eventDateKind ${quote(series.dateKind)}; fw:seriesPeriod ${quote(series.period)}`
    +(series.days!==undefined?`; fw:seriesPeriodDays "${series.days}"^^xsd:integer`:'')
    +(series.weightField?`; fw:caseWeightField ${quote(series.weightField)}`:'')
    +(series.splitBy?`; fw:seriesSplitBy ${quote(series.splitBy)}`:'')
    +(series.endField?`; fw:spanEndField ${quote(series.endField)}`+(series.openUntil?`; fw:spanOpenUntil ${quote(series.openUntil)}`:''):'')
    +(series.completeness?`; fw:reportingUnitField ${quote(series.completeness.unitField)}; fw:expectedUnitsFrom ${quote(series.completeness.expectedFrom)}; `
      +`fw:completenessTarget "${series.completeness.target}"^^xsd:decimal; fw:expectedUnitCount "${series.completeness.expectedUnits}"^^xsd:integer`
      +(series.completeness.registerColumn?`; fw:registerColumn ${quote(series.completeness.registerColumn)}`:''):'')+'.\n'
    +`${entity} a fw:CaseSeries, prov:Entity; prov:wasGeneratedBy ${activity}; fw:eventDateKind ${quote(series.dateKind)}; `
    +`fw:seriesPeriod ${quote(series.period)}; fw:seriesTotal "${series.total}"^^xsd:decimal; `
    +`fw:datedRecordCount "${series.datedRecords}"^^xsd:integer; fw:undatedRecordCount "${series.undatedRecords}"^^xsd:integer.\n`;
  for(const [index,bin] of series.bins.entries())
    facts+=`${entity} fw:seriesBin <${base}output:${node.id}:period:${index}>.\n<${base}output:${node.id}:period:${index}> a fw:SeriesBin; fw:periodKey ${quote(bin.key)}; fw:caseCount "${bin.count}"^^xsd:decimal`
      +(bin.group!==undefined?`; fw:seriesGroup ${quote(bin.group)}`:'')+'.\n';
  // ONE COMPLETENESS PER PERIOD, not per bin: a split series repeats each period for every group.
  for(const [index,p] of (series.completeness?.periods??[]).entries())
    facts+=`${entity} fw:periodCompleteness <${base}output:${node.id}:completeness:${index}>.\n<${base}output:${node.id}:completeness:${index}> a fw:PeriodCompleteness; `
      +`fw:periodKey ${quote(p.key)}; fw:reportedUnitCount "${p.reported}"^^xsd:integer; fw:expectedUnitCount "${p.expected}"^^xsd:integer`
      +(p.completeness===null?'':`; fw:completenessPercent "${p.completeness}"^^xsd:decimal; fw:belowCompletenessTarget ${p.belowTarget}`)
      +(p.silent.length?`; fw:silentUnits ${quote(p.silent.join(', '))}`:'')+'.\n';
  // THE SPAN, SAID (2026-12-27; the practitioner: "State the span, flag nothing"): a series is counted however long, so
  // the Methods line states its first and last periods and how many, where a date typed a century early reads at once.
  const periods=new Set(series.bins.map(b=>b.key)).size,word=periodWord(series);
  const spanned=CYCLES[series.period]||!series.bins.length?''
    :`, ${series.bins[0]!.label} to ${series.bins.at(-1)!.label}, ${periods.toLocaleString('en')} ${word}${periods===1?'':'s'}`;
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:series.endField?`Records per ${periodWord(series)}: ${spanWords(series)}${spanned}`
      +(series.undatedRecords?`: ${series.undatedRecords} of ${series.datedRecords+series.undatedRecords} without a usable date`:'')
      :`Cases per ${periodWord(series)} by ${series.dateKind} date${series.weightField?`, weighted by ${series.weightField}`:series.caseId?`, each ${series.caseId} once (${series.rowsRead} rows read)`:', one case per record'}${series.splitBy?`, for each value of ${series.splitBy} (${(series.groups??[]).map(g=>g||'blank').join(', ')})`:''}${spanned}. Zero-count periods are retained; records without an ISO 8601 date are excluded and counted, never redistributed`
      // HOW MANY, AND WHAT THEY HELD (the table stress tests, 2026-11-22): "excluded and counted" gave no count.
      +(series.undatedRecords?`: ${series.undatedRecords} of ${series.datedRecords+series.undatedRecords} here, such as ${[...new Set(series.undated.map(u=>u.value))].slice(0,3).map(v=>`“${v||'empty'}”`).join(', ')}`:'')};
}

export function validateCaseSeriesNode(node:WorkflowNode):void{
  if(node.type!=='case_series')return;
  const p=node.params;
  // An empty date field is not refused on save: a node added from the library starts empty, and refusing it meant
  // Cases by period could not be added (2026-11-06). The run refuses it.
  if(!DATE_KINDS.includes(p.dateKind))throw new Error('State which kind of date Cases by period uses.');
  if(!PERIODS.includes(p.period))throw new Error('Choose hour, day, several days, week, week starting Sunday, month, quarter, day of the week or month of the year for Cases by period.');
  if(p.period==='days')daysOf(p.days);
}
