/** AGE STANDARDIZATION, DIRECT AND INDIRECT (fepi-3, 0.236; the practitioner's decision of 2026-12-22, TODO item 26).
 *
 *  Two areas whose populations differ in age have crude rates that differ for that reason alone. Rate standardizes on a
 *  stratum column of its records (an age band, usually) against a reference the practitioner connects: a table with one
 *  row per stratum, the reference's people and, for the indirect method, its events. Fieldwork supplies no standard
 *  population: the reference is the practitioner's, as the comparison it makes is theirs.
 *
 *  - Direct: each group's stratum rates weighted by the reference's people. Its interval is Fay and Feuer's gamma
 *    interval (Statistics in Medicine, 1997; no open copy is cited).
 *  - Indirect: the reference's stratum rates applied to each group's people give the events expected; the figure is the
 *    events observed over those expected, with the exact Poisson interval on the observed count.
 *
 *  The arithmetic is the kernel's (kernel/src/standardize.rs); this module reads the reference, builds the strata and says
 *  what was done. A figure that cannot be read is never refused: its group gets the reason and keeps its crude rate. */
import {kernel} from './kernel.js';
import {xsdDecimal} from './xsd-decimal.js';
import {type DataTable,wideRecords} from './data-table.js';

export const STANDARDIZE_METHODS=['direct','indirect'] as const;
export type StandardizeMethod=typeof STANDARDIZE_METHODS[number];
export interface StandardizeOptions {
  standardize?:StandardizeMethod; stratumField?:string;
  referenceStratumColumn?:string; referencePopulationColumn?:string; referenceEventsColumn?:string;
}
/** One reference stratum: its people and, where given, its events. Repeated rows of one stratum are summed. */
export interface ReferenceStratum {stratum:string; people:number; events:number|null}
export interface StandardizedFigure {
  /** Direct: the standardized rate, per the multiplier. Indirect: observed over expected, unscaled. */
  value:number|null; lower?:number; upper?:number;
  observed?:number; expected?:number; reason?:string;
  /** Why a standardized figure has no interval where one was asked. */
  intervalReason?:string;
}
/** A group's counts, stratum by stratum. */
export type StratumCounts=Map<string,{events:number;people:number}>;

const text=(v:unknown)=>typeof v==='string'?v.trim():'';
const number=(v:unknown):number|null=>{const s=String(v??'').trim();const n=Number(s);return s===''||!Number.isFinite(n)?null:n;};

export function validateStandardizeOptions(o:StandardizeOptions):void{
  if(o.standardize===undefined)return;
  if(!STANDARDIZE_METHODS.includes(o.standardize))throw new Error('Standardize directly or indirectly, or not at all.');
  if(!text(o.stratumField))throw new Error('Name the column holding each record\u2019s stratum, such as its age band, to standardize on.');
  if(!text(o.referenceStratumColumn))throw new Error('Name the reference table\u2019s column holding the strata.');
  if(!text(o.referencePopulationColumn))throw new Error('Name the reference table\u2019s column holding its people in each stratum.');
  if(o.standardize==='indirect'&&!text(o.referenceEventsColumn))
    throw new Error('Name the reference table\u2019s column holding its events in each stratum: the indirect method applies the reference\u2019s rates.');
}

/** THE REFERENCE'S ROWS AND COLUMNS AS ITS FILE HAS THEM: a file read wide is held one row per measure, so its people and
 *  events are measures, read back onto one row per stratum as Rate's records are. */
export function referenceRows(table:DataTable):{columns:string[];rows:Record<string,unknown>[]}{
  const wide=wideRecords(table);
  if(wide)return {columns:[...wide.subject,...wide.columns],rows:wide.records.map(r=>({...r.key,...r.values}))};
  return {columns:[...table.keys,table.valueField],rows:table.rows.map(r=>({...r.key,[table.valueField]:r.value}))};
}

/** THE REFERENCE, one entry per stratum, from the connected table. A blank or negative count is refused: a weight nobody
 *  measured would standardize to a population that does not exist. */
export function readReference(table:DataTable|undefined,o:StandardizeOptions):ReferenceStratum[]{
  if(table?.kind!=='data-table')throw new Error('Connect a reference table, one row per stratum, to standardize against.');
  const {columns,rows}=referenceRows(table);
  const need=[o.referenceStratumColumn!,o.referencePopulationColumn!,...(o.standardize==='indirect'?[o.referenceEventsColumn!]:[])];
  for(const c of need)if(!columns.includes(c))throw new Error(`The reference table has no "${c}" column. Its columns are: ${columns.join(', ')}.`);
  const read=(row:Record<string,unknown>,c:string)=>row[c];
  const strata=new Map<string,ReferenceStratum>();
  for(const [i,row] of rows.entries()){
    const stratum=String(read(row,o.referenceStratumColumn!)??'').trim();
    if(!stratum)throw new Error(`The reference table's row ${i+1} names no stratum.`);
    const people=number(read(row,o.referencePopulationColumn!));
    if(people===null||people<0)throw new Error(`The reference table's "${o.referencePopulationColumn}" for ${stratum} is not a count of people.`);
    const events=o.standardize==='indirect'?number(read(row,o.referenceEventsColumn!)):null;
    if(o.standardize==='indirect'&&(events===null||events<0))throw new Error(`The reference table's "${o.referenceEventsColumn}" for ${stratum} is not a count of events.`);
    const held=strata.get(stratum);
    strata.set(stratum,held?{stratum,people:held.people+people,events:events===null||held.events===null?null:held.events+events}:{stratum,people,events});
  }
  if(!strata.size)throw new Error('The reference table has no rows.');
  return [...strata.values()];
}

/** THE STANDARDIZED FIGURE FOR ONE GROUP, or why there is none. `level` a percentage, where an interval is asked. */
export function standardizedFigure(counts:StratumCounts,reference:ReferenceStratum[],o:StandardizeOptions&{multiplier:number},level?:number):StandardizedFigure{
  const known=new Set(reference.map(r=>r.stratum));
  const unknown=[...counts.keys()].filter(s=>!known.has(s));
  if(unknown.length)return {value:null,reason:`The reference has no ${unknown.map(s=>`"${s}"`).join(', ')} stratum, so these records have no weight to standardize with.`};
  kernel.standardize_reset();
  let n=0;
  for(const r of reference){
    const c=counts.get(r.stratum)??{events:0,people:0};
    if(!kernel.standardize_set_stratum(n,c.events,c.people,r.events??Number.NaN,r.people))
      return {value:null,reason:`The counts in the ${r.stratum} stratum are not counts.`};
    n++;
  }
  const fraction=level===undefined?undefined:level/100;
  const bounds=(lower:number,upper:number,scale:number)=>Number.isFinite(lower)&&Number.isFinite(upper)?{lower:lower*scale,upper:upper*scale}
    :{intervalReason:o.standardize==='indirect'
      ?'No interval: the exact Poisson interval counts whole events, and these are not whole numbers.'
      :'No interval: the gamma interval could not be computed from these counts.'};
  if(o.standardize==='direct'){
    const value=kernel.standardize_direct_rate(n);
    if(!Number.isFinite(value)){
      const empty=reference.filter(r=>r.people>0&&!((counts.get(r.stratum)?.people??0)>0)).map(r=>r.stratum);
      return {value:null,reason:empty.length
        ?`No ${o.stratumField} ${empty.map(s=>`"${s}"`).join(', ')} here, so that stratum has no rate to weight: a missing stratum is not a rate of zero.`
        :'The reference has no people to weight by.'};
    }
    return {value:value*o.multiplier,...(fraction===undefined?{}:bounds(kernel.standardize_direct_lower(n,fraction),kernel.standardize_direct_upper(n,fraction),o.multiplier))};
  }
  const expected=kernel.standardize_expected(n),value=kernel.standardize_ratio(n);
  const observed=[...counts.values()].reduce((a,c)=>a+c.events,0);
  if(!Number.isFinite(value)){
    const empty=reference.filter(r=>r.people===0&&(counts.get(r.stratum)?.people??0)>0).map(r=>r.stratum);
    return {value:null,observed,reason:empty.length
      ?`The reference has no people in ${empty.map(s=>`"${s}"`).join(', ')}, so it has no rate to apply there.`
      :'The reference\u2019s rates expect no events here, so there is nothing to compare the events observed with.'};
  }
  return {value,observed,expected,...(fraction===undefined?{}:bounds(kernel.standardize_ratio_lower(n,fraction),kernel.standardize_ratio_upper(n,fraction),1))};
}

/** WHAT THE TABLE'S VALUE IS, where standardized: named so a reader cannot take it for the crude rate. */
export function standardizedUnit(o:StandardizeOptions,per:string):string{
  return o.standardize==='direct'?`${per}, standardized by ${o.stratumField}`:`observed over expected, by ${o.stratumField}`;
}

const shown=(v:number,digits=2)=>v.toLocaleString('en-US',{maximumFractionDigits:digits});
/** ONE SENTENCE beside the table: the method, the reference's strata, and the figure over every group beside the crude
 *  one, with the groups that have none counted, each named with its reason. The reason was in the receipt's N3 alone
 *  until 2026-12-22, while the table showed a dash: groups that share a reason are named together. */
export function standardizedSentence(o:StandardizeOptions,overall:StandardizedFigure,crude:number|null,per:string,without:{label:string;reason:string}[],level?:number):string{
  const strata=`by ${o.stratumField}`;
  const interval=(f:StandardizedFigure,digits:number)=>f.lower!==undefined&&f.upper!==undefined?` (${level}% interval ${shown(f.lower,digits)} to ${shown(f.upper,digits)})`:'';
  const head=o.standardize==='direct'
    ?`Standardized directly ${strata}, weighting each stratum's rate by the reference's people.`
    :`Standardized indirectly ${strata}, applying the reference's rate in each stratum to the people here.`;
  const body=overall.value===null?` Over every group, none: ${overall.reason}`
    :o.standardize==='direct'
      ?` Over every group, ${shown(overall.value)} ${per}${interval(overall,2)}, against ${crude===null?'no crude rate':`${shown(crude)} crude`}.`
      :` Over every group, ${shown(overall.observed??0)} observed and ${shown(overall.expected??0)} expected: ${shown(overall.value,3)}${interval(overall,3)}.`;
  const byReason=new Map<string,string[]>();
  for(const w of without)byReason.set(w.reason,[...byReason.get(w.reason)??[],w.label]);
  const and=(names:string[])=>names.length<2?names.join(''):`${names.slice(0,-1).join(', ')} and ${names.at(-1)}`;
  const why=[...byReason].map(([reason,names])=>` ${and(names)}: ${reason}`).join('');
  return head+body+(without.length?` ${without.length} group${without.length===1?' has':'s have'} no standardized figure.${why}`:'');
}

/** The facts a standardized figure adds to a group or to the result. */
export function standardizedFacts(f:StandardizedFigure):string{
  return (f.value===null?`; fw:standardizedUnavailable ${JSON.stringify(f.reason??'')}`:`; fw:standardizedValue "${xsdDecimal(f.value)}"^^xsd:decimal`)
    +(f.lower===undefined||f.upper===undefined?'':`; fw:standardizedLower "${xsdDecimal(f.lower)}"^^xsd:decimal; fw:standardizedUpper "${xsdDecimal(f.upper)}"^^xsd:decimal`)
    +(f.observed===undefined?'':`; fw:observedCount "${xsdDecimal(f.observed)}"^^xsd:decimal`)
    +(f.expected===undefined?'':`; fw:expectedCount "${xsdDecimal(f.expected)}"^^xsd:decimal`)
    +(f.intervalReason===undefined?'':`; fw:standardizedIntervalUnavailable ${JSON.stringify(f.intervalReason)}`);
}
