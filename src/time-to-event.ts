/** TIME TO EVENT (data-1, 0.237; experiment 265; the practitioner, 2026-12-26: *"New Time to event step (Recommended)"*).
 *  One row per subject: a start date, an end date where the event happened or follow-up stopped, and whether the event
 *  happened. Each subject counts for the days between; a subject without the event and without an end date is followed
 *  to the date the practitioner says follow-up ends, then censored. The Kaplan–Meier curve, its interval and the
 *  log-rank test are the kernel's (kernel/src/survival.rs); this module reads the subjects, says what was left out and
 *  why, and writes the table, the receipt and the words.
 *
 *  Nothing is refused for a quality problem (the practitioner, 2026-11-02): a subject that cannot be timed is left out,
 *  counted by reason, and the count said. */
import {kernel} from './kernel.js';
import {wideRecords,type DataTable} from './data-table.js';
import {xsdDecimal} from './xsd-decimal.js';
import type {Receipt} from './results.js';

export interface TimeToEventOptions {
  startField:string;
  /** Where the event happened or follow-up stopped. Optional where `followUpEnds` is set. */
  endField?:string;
  eventField:string;
  /** The values of `eventField` that mean the event happened, as the file writes them. */
  eventValues:string[];
  /** YYYY-MM-DD: a subject without the event and with no end date is followed to here, then censored. */
  followUpEnds?:string;
  groupBy?:string;
  /** Days at which to read the cumulative risk off each curve. */
  riskAtDays?:number[];
}
export const SURVIVAL_LEVEL=95;
const Z=1.959963984540054;
/** ONE HALF, WITHIN ROUNDING (the practitioner, 2026-12-26: "OK yes then to median tolerance"). A survival that is exactly
 *  1/2 can be held as 0.5000000000000001, and the median then moved a whole event day later; lab check 98 found it in
 *  lifelines, and a search found it here. Rounding over thousands of event days stays near 1e-13. */
export const MEDIAN_TOLERANCE=1e-12;

export interface CurveRow {day:number;atRisk:number;events:number;censored:number;survival:number;lower:number|null;upper:number|null}
export interface GroupResult {name:string;subjects:number;events:number;personDays:number;curve:CurveRow[];
  /** The first day survival is 0.5 or below, within MEDIAN_TOLERANCE; null where it never is. */ median:number|null;
  risks:{day:number;risk:number|null;lower:number|null;upper:number|null;reason?:string}[]}
export type LeftOutReason='no start'|'start not a date'|'event without an end date'|'end not a date'|'no end and no follow-up date'|'ends before it starts';
export interface TimeToEventResult {options:TimeToEventOptions;groups:GroupResult[];subjects:number;
  leftOut:Partial<Record<LeftOutReason,number>>;logRank?:{chiSquare:number;degreesOfFreedom:number;p:number}}

const DAY=86_400_000;
/** A date as YYYY-MM-DD, with a time after it or not (a date cell keeps its time of day); undefined otherwise. */
export function dayOf(value:string):number|undefined{
  const m=/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(value.trim());
  if(!m)return undefined;
  const t=Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3]));
  const d=new Date(t);
  return d.getUTCFullYear()===Number(m[1])&&d.getUTCMonth()===Number(m[2])-1&&d.getUTCDate()===Number(m[3])?t/DAY:undefined;
}

/** EACH SUBJECT'S COLUMNS AS TEXT: one record per row, or per subject of a table that arrived wide. */
export function subjectsOf(table:DataTable):Record<string,string>[]{
  const wide=wideRecords(table);
  if(wide)return wide.records.map(r=>({...Object.fromEntries(Object.entries(r.key).map(([k,v])=>[k,String(v??'')])),
    ...Object.fromEntries(Object.entries(r.values).map(([k,v])=>[k,v===null?'':String(v)]))}));
  return table.rows.map(r=>({...Object.fromEntries(Object.entries(r.key).map(([k,v])=>[k,String(v??'')])),
    [table.valueField]:r.value===null||r.value===undefined?'':String(r.value)}));
}

export function validateTimeToEvent(o:TimeToEventOptions,columns?:readonly string[]):void{
  if(!o.startField?.trim())throw new Error('Choose the column with the date each subject\u2019s time starts.');
  if(!o.eventField?.trim())throw new Error('Choose the column saying whether the event happened.');
  if(!o.eventValues?.length)throw new Error(`Choose which values of ${o.eventField} mean the event happened.`);
  if(!o.endField?.trim()&&!o.followUpEnds?.trim())
    throw new Error('Choose the column with the date the event happened or follow-up stopped, or the date follow-up ends, or both.');
  if(o.followUpEnds?.trim()&&dayOf(o.followUpEnds)===undefined)throw new Error(`Follow-up ends must be a date written YYYY-MM-DD, not "${o.followUpEnds}".`);
  for(const d of o.riskAtDays??[])if(!(Number.isFinite(d)&&d>=0))throw new Error(`A day to read the risk at must be 0 or more, not ${d}.`);
  // WHOLE DAYS (PR #69's review): the receipt writes each as xsd:integer, and the curve steps by the day.
  for(const d of o.riskAtDays??[])if(!Number.isInteger(d))throw new Error(`A day to read the risk at is a whole number of days, not ${d}.`);
  if(columns)for(const [what,c] of [['start',o.startField],['end',o.endField],['event',o.eventField],['group',o.groupBy]] as const)
    if(c?.trim()&&!columns.includes(c))throw new Error(`The table has no column "${c}" for the ${what}. Its columns are: ${columns.join(', ')}.`);
}

export function timeToEvent(table:DataTable,o:TimeToEventOptions):TimeToEventResult{
  if(table?.kind!=='data-table')throw new Error('Connect a table, one row per subject.');
  const subjects=subjectsOf(table);
  validateTimeToEvent(o,[...new Set(subjects.flatMap(s=>Object.keys(s)))]);
  const events=new Set(o.eventValues.map(v=>v.trim())),ends=o.followUpEnds?.trim()?dayOf(o.followUpEnds):undefined;
  const leftOut:Partial<Record<LeftOutReason,number>>={},drop=(r:LeftOutReason)=>{leftOut[r]=(leftOut[r]??0)+1;};
  const timed:{group:string;days:number;event:boolean}[]=[];
  for(const s of subjects){
    const startText=(s[o.startField]??'').trim();
    if(!startText){drop('no start');continue;}
    const start=dayOf(startText);if(start===undefined){drop('start not a date');continue;}
    const event=events.has((s[o.eventField]??'').trim());
    const endText=o.endField?(s[o.endField]??'').trim():'';
    let end:number|undefined;
    if(endText){end=dayOf(endText);if(end===undefined){drop('end not a date');continue;}}
    else if(event){drop('event without an end date');continue;}
    else if(ends===undefined){drop('no end and no follow-up date');continue;}
    else end=ends;
    if(end<start){drop('ends before it starts');continue;}
    timed.push({group:o.groupBy?(s[o.groupBy]??'').trim()||`No ${o.groupBy}`:'all',days:end-start,event});
  }
  const names=[...new Set(timed.map(t=>t.group))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  kernel.survival_reset();
  for(const t of timed)if(!kernel.survival_add(names.indexOf(t.group),t.days,t.event?1:0))throw new Error('The kernel could not hold the subjects: memory is short.');
  const groups=names.map((name,g):GroupResult=>{
    const n=kernel.survival_curve(g,Z),curve:CurveRow[]=[];
    for(let i=0;i<n;i++){const c=(j:number)=>kernel.survival_row(i,j),nan=(x:number)=>Number.isNaN(x)?null:x;
      curve.push({day:c(0),atRisk:c(1),events:c(2),censored:c(3),survival:c(4),lower:nan(c(5)),upper:nan(c(6))});}
    const own=timed.filter(t=>t.group===name);
    const last=curve.at(-1)?.day??0;
    return {name,subjects:own.length,events:own.filter(t=>t.event).length,personDays:own.reduce((s,t)=>s+t.days,0),curve,
      median:curve.find(r=>r.survival<=0.5+MEDIAN_TOLERANCE)?.day??null,
      risks:(o.riskAtDays??[]).map(day=>{
        if(day>last)return {day,risk:null,lower:null,upper:null,reason:`no one in ${name} was followed ${day} days`};
        const r=[...curve].reverse().find(x=>x.day<=day);
        return r?{day,risk:1-r.survival,lower:r.upper===null?null:1-r.upper,upper:r.lower===null?null:1-r.lower}:{day,risk:0,lower:null,upper:null};})};
  });
  const result:TimeToEventResult={options:o,groups,subjects:subjects.length,leftOut};
  if(groups.length>1){const chiSquare=kernel.survival_logrank(groups.length);
    if(Number.isFinite(chiSquare))result.logRank={chiSquare,degreesOfFreedom:groups.length-1,p:kernel.chi_square_p_value_df(chiSquare,groups.length-1)};}
  return result;
}

export const TIME_TO_EVENT_MEASURES=['at risk','events','censored','survival',`lower ${SURVIVAL_LEVEL}%`,`upper ${SURVIVAL_LEVEL}%`,'cumulative risk'] as const;
/** THE SURVIVAL TABLE, one row per group and day at which something happened, as such a table is printed: held melted,
 *  and declared wide so it is shown and read one row per day. */
export function timeToEventTable(result:TimeToEventResult):DataTable{
  const groupKey=result.options.groupBy?.trim();
  const keys=[...(groupKey?[groupKey]:[]),'day','measure'];
  // EACH CURVE STARTS AT DAY 0, everyone at risk and survival 1, as a survival table is printed and its curve drawn.
  const rows=result.groups.flatMap(g=>(g.curve[0]?.day===0?g.curve:[{day:0,atRisk:g.subjects,events:0,censored:0,survival:1,lower:null,upper:null},...g.curve]).flatMap(r=>{
    const values:[string,number|null][]=[['at risk',r.atRisk],['events',r.events],['censored',r.censored],['survival',r.survival],
      [`lower ${SURVIVAL_LEVEL}%`,r.lower],[`upper ${SURVIVAL_LEVEL}%`,r.upper],['cumulative risk',1-r.survival]];
    return values.map(([measure,value])=>({key:{...(groupKey?{[groupKey]:g.name}:{}),day:String(r.day),measure},value}));}));
  return {kind:'data-table',keys,valueField:'value',rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length,
    wide:{measureKey:'measure',subjectKeys:keys.filter(k=>k!=='measure')},counts:['at risk','events','censored'],
    record:{one:'day',many:'days'}} as DataTable;
}

const said=(n:number)=>n.toLocaleString('en-US');
const pct=(x:number)=>`${(x*100).toLocaleString('en-US',{maximumFractionDigits:1})}%`;
export const leftOutWords=(r:TimeToEventResult)=>{const parts=Object.entries(r.leftOut).map(([why,n])=>`${said(n!)} ${why}`);
  const total=Object.values(r.leftOut).reduce((s,n)=>s+(n??0),0);
  return parts.length?`${said(total)} of ${said(r.subjects)} left out: ${parts.join(', ')}.`:'';};

/** One sentence per group, then the test: what a reader needs before the curve. */
export function timeToEventWords(r:TimeToEventResult):string[]{
  const lines=r.groups.map(g=>`${r.options.groupBy?`${g.name}: `:''}${said(g.subjects)} subjects, ${said(g.events)} events over ${said(g.personDays)} person-days; `
    +`median ${g.median===null?'not reached':`${said(g.median)} days`}`
    +g.risks.map(k=>k.risk===null?`; at day ${said(k.day)}, ${k.reason}`:`; risk by day ${said(k.day)} ${pct(k.risk)}`
      +(k.lower!==null&&k.upper!==null?` (${SURVIVAL_LEVEL}% ${pct(k.lower)} to ${pct(k.upper)})`:'')).join('')+'.');
  if(r.logRank)lines.push(`Log-rank test between the ${said(r.groups.length)} curves: chi-square ${r.logRank.chiSquare.toFixed(2)} on ${r.logRank.degreesOfFreedom} degree${r.logRank.degreesOfFreedom===1?'':'s'} of freedom, p ${r.logRank.p<0.001?'< 0.001':`= ${r.logRank.p.toFixed(3)}`}.`);
  const out=leftOutWords(r);if(out)lines.push(out);
  return lines;
}

export function timeToEventReceipt(node:{id:string},r:TimeToEventResult,runId:string,source:string):Receipt{
  const base=`urn:fieldwork:run:${runId}:`,activity=`<${base}output:${node.id}:activity>`,entity=`<${base}output:${node.id}>`,q=JSON.stringify,o=r.options;
  let facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n'
    +`${activity} a fw:TimeToEventEstimation, prov:Activity; prov:used <${base}output:${source}>; fw:startField ${q(o.startField)}; `
    +(o.endField?`fw:endField ${q(o.endField)}; `:'')+`fw:eventField ${q(o.eventField)}; `
    +o.eventValues.map(v=>`fw:eventValue ${q(v)}; `).join('')
    +(o.followUpEnds?`fw:followUpEnds "${o.followUpEnds}"^^xsd:date; `:'')+(o.groupBy?`fw:groupingField ${q(o.groupBy)}; `:'')
    +`fw:intervalLevel "${xsdDecimal(SURVIVAL_LEVEL)}"^^xsd:decimal; fw:intervalMethod "exponential Greenwood".\n`
    +`${entity} a fw:TimeToEventResult, prov:Entity; prov:wasGeneratedBy ${activity}; fw:subjectsRead "${r.subjects}"^^xsd:integer`
    +Object.entries(r.leftOut).map(([why,n])=>`; fw:leftOut [ fw:reason ${q(why)}; fw:count "${n}"^^xsd:integer ]`).join('')
    +(r.logRank?`; fw:logRankChiSquare "${xsdDecimal(r.logRank.chiSquare)}"^^xsd:decimal; fw:degreesOfFreedom "${r.logRank.degreesOfFreedom}"^^xsd:integer; fw:logRankP "${xsdDecimal(r.logRank.p)}"^^xsd:decimal`:'')+'.\n';
  r.groups.forEach((g,i)=>{const id=`<${base}output:${node.id}:group:${i}>`;
    facts+=`${entity} fw:survivalGroup ${id}.\n${id} a fw:SurvivalGroup; fw:survivalGroupName ${q(g.name)}; fw:subjectsFollowed "${g.subjects}"^^xsd:integer; `
      +`fw:eventCount "${g.events}"^^xsd:integer; fw:personDays "${g.personDays}"^^xsd:integer`
      +(g.median===null?'; fw:medianReached false':`; fw:medianDays "${g.median}"^^xsd:integer`)
      +g.risks.filter(k=>k.risk!==null).map(k=>`; fw:riskAtDay [ fw:day "${k.day}"^^xsd:integer; fw:risk "${xsdDecimal(k.risk!)}"^^xsd:decimal ]`).join('')+'.\n';});
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`Kaplan–Meier estimate of the time from ${o.startField} to ${o.eventValues.join(' or ')} in ${o.eventField}, in days`
      +(o.endField?`, ending at ${o.endField}`:'')+(o.followUpEnds?`; a subject without the event${o.endField?' and with no end date':''} is censored on ${o.followUpEnds}`:'')
      +`. At a day with both, events are counted before censorings. Each ${SURVIVAL_LEVEL}% interval is the exponential Greenwood interval.`
      +(r.logRank?` The curves are compared by the log-rank test, which says whether they differ, not by how much.`:'')
      +' A censored subject is assumed to have had the same chance of the event as those still followed; the step cannot test that.'
      +(leftOutWords(r)?` ${leftOutWords(r)}`:'')};
}
