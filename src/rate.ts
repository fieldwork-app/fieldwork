import type {PointCollection,Scalar,WorkflowNode} from './types.js';
import {wideRecords,type DataTable} from './data-table.js';
import type {ChartSummary,Receipt} from './results.js';
import {sameYear,yearGap} from './reference-period.js';
import {kernel} from './kernel.js';
import {xsdDecimal} from './xsd-decimal.js';
import {type ReferenceStratum,type StandardizeOptions,type StandardizedFigure,type StratumCounts,readReference,standardizedFacts,standardizedFigure,standardizedSentence,standardizedUnit,validateStandardizeOptions} from './rate-standardize.js';
export {readReference};
import {normalQuantile} from './sample-size.js';
import {designDeclared,surveyRates,type RateDesign,type SurveyRate,type SurveyRates} from './rate-survey.js';
export {designColumns,type RateDesign} from './rate-survey.js';

/** Rates with a declared denominator: the person axis.
 *
 *  The knowledge is in the declarations. A rate is uninterpretable unless you know what its
 *  denominator counts — people, houses, households, person-time — and a proportion is a different
 *  quantity from a ratio: the share of houses with a death cannot exceed one, while deaths per house
 *  can. Both appear in John Snow's data and conflating them is easy.
 *  See docs/experiments/51-dataset-profiles.md for the denominator class and the vintage triple.
 *  The sentence that stood here until 2026-10-30 -- *"no example uses it today, so the units and
 *  the vintage refusals are untested against data"* -- was written before 127 landed and outlived
 *  it: South London instantiates this widget in THREE workflows, per sub-district, per house and
 *  under the choropleth. What is still true is narrower and is the part worth keeping: every one
 *  of those declares `people` or `houses`, so the other three units and the vintage refusals are
 *  exercised by unit tests and by no worked example. */
/** KM², FOR A COUNT PER AREA (TODO item 42; the practitioner, 2026-12-26: land area per unit, then Rate): a unit's land_km2
 *  from the boundaries list, divided into its cases. Only ever a ratio: an area holds no events as a part of itself. */
export const DENOMINATOR_UNITS=['people','houses','households','person-time','km²','other'] as const;
export const PER_AREA_IS_A_RATIO='A count per km² is a ratio, not a proportion: the cases are not part of the area. Choose ratio as the kind.';
export type DenominatorUnit=typeof DENOMINATOR_UNITS[number];
/** PER 1 PERSON, NOT "PER 1 PEOPLE" (the practitioner, 2026-12-08): one of a unit is said in the singular. */
const ONE:Partial<Record<DenominatorUnit,string>>={people:'person',houses:'house',households:'household'};
export const unitSaid=(multiplier:number,unit:DenominatorUnit)=>multiplier===1?ONE[unit]??unit:unit;
export const perUnit=(multiplier:number,unit:DenominatorUnit)=>`per ${multiplier.toLocaleString()} ${unitSaid(multiplier,unit)}`;
export const RATE_KINDS=['proportion','ratio'] as const;
export type RateKind=typeof RATE_KINDS[number];

export interface RateOptions extends StandardizeOptions {
  numeratorField:string; denominatorField:string; groupBy?:string; bandWidth?:number;
  denominatorUnit:DenominatorUnit; rateKind:RateKind; multiplier:number;
  minimumDenominator:number; numeratorPeriod:string; denominatorVintage:string;
  /** A 95% INTERVAL FOR EACH PROPORTION (0.220; experiment 245). Off unless asked: with it the table becomes one row per
   *  group and statistic, which a step reading one rate per group would not expect. */
  interval?:boolean;
  /** THE CASES WHOSE OUTCOME IS NOT YET KNOWN (fepi-3, 0.236): a count per record, for a proportion only. Mid-outbreak,
   *  deaths over every notified case counts the still-ill as survivors, so a case fatality ratio falls while a wave
   *  grows (Ghani et al. 2005). With it, each group also gets its proportion among the cases whose outcome is known, and
   *  the unresolved count is said beside both. The rate itself is unchanged: neither figure is withheld. */
  unresolvedField?:string;
}
/** A GROUP'S PROPORTION AMONG THE OUTCOMES KNOWN, beside its rate over every case. */
export interface ResolvedFigure {
  unresolved:number|null; known:number|null; rate:number|null; reason?:string;
  lower?:number; upper?:number; intervalMethod?:string;
}
export interface RateRow {
  group:string; label:string; numerator:number; denominator:number;
  rate:number|null; reason?:string;
  /** The interval's limits on the rate's own scale (per its multiplier), where one was asked and can be computed. */
  lower?:number; upper?:number; intervalMethod?:string;
  /** Wilson's interval at the exact quantile, beside the kernel's at z = 1.96, on the rate's own scale. */
  exactQuantile?:ExactQuantileInterval;
  /** Why a reported rate has no interval. */
  intervalReason?:string;
  /** Where an unresolved count was named: the proportion among the outcomes known. */
  resolved?:ResolvedFigure;
  /** Where standardization was asked (fepi-3): the group's standardized figure, or why there is none. */
  standardized?:StandardizedFigure;
  /** Where the table declares a survey's design (data-2): the group's rate under it, or why there is none. */
  survey?:SurveyRate;
}
/** THE KERNEL'S INTERVAL FOR A FREQUENCY, at 95%: exact (Clopper-Pearson) for a denominator below 300 and the Wilson score
 *  from 300, the rule of the program its tables are checked against. Reused rather than written again for Rate. */
export const RATE_INTERVAL_LEVEL=95,RATE_EXACT_BELOW=300;
/** WHICH RULE THE INTERVAL FOLLOWED. Below 300 observations it is exact (Clopper-Pearson); from 300 it is Wilson's
 *  score -- except where the category holds every observation, where the kernel keeps the reference program's
 *  convention and reports 100% to 100%. Wilson's own lower bound at 300 of 300 is 0.987357, so calling that interval
 *  "Wilson score" put two rules under one name and made a 1.26-point difference read as rounding (PR #60 review,
 *  2026-12-16). The numerator is given so the convention can be named where it was used. */
export const proportionIntervalMethod=(denominator:number,numerator?:number)=>
  denominator<RATE_EXACT_BELOW?'exact (Clopper-Pearson)'
  :numerator!==undefined&&numerator===denominator?'all observations (100% by convention)':'Wilson score';
const intervalMethodFor=proportionIntervalMethod;
/** WILSON'S SCORE AT TWO QUANTILES (the practitioner, 2026-12-15: "For interval can't both be shown with provenance?").
 *  The kernel computes Wilson's interval at z = 1.96; the exact quantile, qnorm(0.975), is 1.959963984540054. Both are
 *  shown, each named: the kernel's is the interval, and the other says what the exact quantile gives. The bounds differ
 *  by under 1e-6 (lab check 70). */
export const KERNEL_WILSON_Z=1.96,EXACT_WILSON_Z=normalQuantile(0.975);
export interface ExactQuantileInterval {z:number; lower:number; upper:number}
export function wilsonInterval(k:number,n:number,z:number):{lower:number;upper:number}{
  const p=k/n,z2=z*z,denominator=1+z2/n,centre=(p+z2/(2*n))/denominator;
  const half=z*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/denominator;
  return {lower:Math.max(0,centre-half),upper:Math.min(1,centre+half)};
}
/** Where the kernel's interval is Wilson's, the same at the exact quantile, on a scale; else undefined. */
export function exactQuantileOf(k:number,n:number,scale=1):ExactQuantileInterval|undefined{
  if(n<RATE_EXACT_BELOW)return undefined;
  const {lower,upper}=wilsonInterval(k,n,EXACT_WILSON_Z);
  return {z:EXACT_WILSON_Z,lower:lower*scale,upper:upper*scale};
}
/** The two quantiles in words, for a method cell or a sentence. */
export const exactQuantileWords=(e:ExactQuantileInterval,shown:(v:number)=>string):string=>
  `z = ${KERNEL_WILSON_Z}; at the exact quantile, z = ${e.z.toFixed(6)}: ${shown(e.lower)} to ${shown(e.upper)}`;
export interface RateResult {
  kind:'rate'; rows:RateRow[]; options:RateOptions; totalNumerator:number; totalDenominator:number;
  overall:number|null; suppressed:number; vintagesAgree:boolean;
  /** WHY THERE IS NO OVERALL, where a group counts events against no population: its events would enter the total and
   *  its zero nothing, so the overall would describe a population it does not have (an outside review, 2026-12-03: 8 of
   *  10 and 5 of 0 made "130 per 100"). Names the groups. */
  overallWithheld?:string;
  /** HOW MANY YEARS APART the two periods are, where both read as years (experiment 230): 0 where they are of the
   *  same year, and null where either was written as something no year can be read from. Said in the sentence, so a
   *  reader learns the size of the difference and not only that there is one. */
  vintageGap:number|null;
  /** Where an unresolved count was named: the unresolved over every group, and the proportion among the outcomes known
   *  over every group, or why there is none. */
  resolvedOverall?:ResolvedFigure;
  /** Where standardization was asked: over every group, and the reference's strata. */
  standardizedOverall?:StandardizedFigure; referenceStrata?:number;
  /** Where the table declares a survey's design and nothing standardized: the design, the figure over every record, and
   *  what was left out or centred. */
  survey?:SurveyRates;
  /** Why a declared design gave no survey figures. */
  surveyNotEstimated?:string;
}

const text=(value:unknown)=>typeof value==='string'?value.trim():'';
const number=(value:unknown):number|null=>{
  if(typeof value==='number')return Number.isFinite(value)?value:null;
  const parsed=Number(String(value??'').trim());
  return String(value??'').trim()===''||!Number.isFinite(parsed)?null:parsed;
};

export function validateRateOptions(options:RateOptions):void{
  if(!text(options.numeratorField))throw new Error('Name the attribute holding the numerator: what is being counted.');
  if(!text(options.denominatorField))throw new Error('Name the attribute holding the denominator: the population at risk.');
  if(!DENOMINATOR_UNITS.includes(options.denominatorUnit))
    throw new Error(`State what the denominator counts: ${DENOMINATOR_UNITS.join(', ')}. A rate whose denominator is unstated is not interpretable, and deaths per house is not a mortality rate.`);
  if(!RATE_KINDS.includes(options.rateKind))
    throw new Error('State whether this is a proportion, where the numerator is part of the denominator, or a ratio of events per unit.');
  if(options.denominatorUnit==='km²'&&options.rateKind==='proportion')throw new Error(PER_AREA_IS_A_RATIO);
  if(!(options.multiplier>0))throw new Error('Choose a multiplier, such as per 100 or per 1,000.');
  if(!(options.minimumDenominator>=0))throw new Error('Set the smallest denominator for which a rate will be reported.');
  // A STANDARDIZED FIGURE HAS ITS OWN INTERVAL (fepi-3), Fay and Feuer's or the exact Poisson, for a ratio as well.
  if(options.interval&&options.rateKind!=='proportion'&&!options.standardize)throw new Error(INTERVAL_FOR_PROPORTION);
  if(text(options.unresolvedField)&&options.rateKind!=='proportion')throw new Error(UNRESOLVED_FOR_PROPORTION);
  validateStandardizeOptions(options);
  if(!text(options.numeratorPeriod))throw new Error('State the period the numerator covers; a rate joins two things measured at different times unless you say what they are.');
  if(!text(options.denominatorVintage))throw new Error('State the vintage of the denominator.');
}

const UNRESOLVED_FOR_PROPORTION='Cases whose outcome is not yet known are counted for a proportion only: they are part of the denominator and not yet of the numerator, which a ratio of events per unit has no place for.';
/** THE PROPORTION AMONG THE OUTCOMES KNOWN, or why there is none: never a refusal, since the rate over every case stands
 *  without it. A blank count is unknown, not zero. */
function resolvedFigure(numerator:number,denominator:number,unresolved:number|null,o:RateOptions):ResolvedFigure{
  const field=o.unresolvedField!;
  if(unresolved===null)return {unresolved:null,known:null,rate:null,reason:`No "${field}" count, so no proportion among the outcomes known: a blank is not read as zero.`};
  if(unresolved<0)return {unresolved,known:null,rate:null,reason:`"${field}" is negative, which is not a number of cases.`};
  const known=denominator-unresolved;
  if(numerator>known)return {unresolved,known:null,rate:null,
    reason:`${numerator} in the numerator and ${unresolved} unresolved come to more than the ${denominator} in the denominator: a case still unresolved cannot also be counted in the numerator.`};
  if(known===0)return {unresolved,known,rate:null,reason:'No case has a known outcome yet, so there is no proportion among them.'};
  const figure:ResolvedFigure={unresolved,known,rate:numerator/known*o.multiplier};
  if(!o.interval)return figure;
  const lower=kernel.frequency_ci_lower(numerator,known),upper=kernel.frequency_ci_upper(numerator,known);
  if(!Number.isFinite(lower)||!Number.isFinite(upper))return figure;
  return {...figure,lower:lower*o.multiplier,upper:upper*o.multiplier,intervalMethod:intervalMethodFor(known,numerator)};
}
const INTERVAL_FOR_PROPORTION='An interval is given for a proportion only: a ratio of events per unit is not a share of the units, and this interval assumes one.';
const bandLabel=(lower:number,width:number)=>`${lower}–${lower+width}`;

export function computeRate(records:{id:string;properties:Record<string,Scalar>}[],options:RateOptions,reference?:ReferenceStratum[],design?:RateDesign):RateResult{
  validateRateOptions(options);
  const {numeratorField,denominatorField,groupBy,bandWidth,minimumDenominator,multiplier,rateKind}=options;
  const unresolvedField=text(options.unresolvedField);
  const stratumField=options.standardize?text(options.stratumField):'';
  if(stratumField&&!reference)throw new Error('Connect a reference table, one row per stratum, to standardize against.');
  const standardizedOf=(strata:StratumCounts,unstratified:number):StandardizedFigure=>unstratified
    ?{value:null,reason:`${unstratified} record${unstratified===1?' has':'s have'} no ${stratumField}, so ${unstratified===1?'it has':'they have'} no stratum to be weighted in.`}
    :standardizedFigure(strata,reference!,options,options.interval?RATE_INTERVAL_LEVEL:undefined);
  const groups=new Map<string,{label:string;numerator:number;denominator:number;sort:number;unresolved:number|null;strata:StratumCounts;unstratified:number}>();
  // EACH RECORD'S GROUP AND COUNTS, for the survey figures.
  const keyOf:string[]=[],numerators:number[]=[],denominators:number[]=[];
  for(const record of records){
    const numerator=number(record.properties[numeratorField]);
    const denominator=number(record.properties[denominatorField]);
    if(numerator===null||denominator===null)
      throw new Error(`Record ${record.id} has no numeric "${numerator===null?numeratorField:denominatorField}". A rate is not computed from a value that was guessed.`);
    if(numerator<0||denominator<0)throw new Error(`Record ${record.id} has a negative count, which is not a number of events or of units at risk.`);
    let key='all',labelText='All records',sort=0;
    if(groupBy){
      const raw=record.properties[groupBy];
      if(bandWidth){
        const value=number(raw);
        if(value===null)throw new Error(`Record ${record.id} has no numeric "${groupBy}" to band.`);
        const lower=Math.floor(value/bandWidth)*bandWidth;
        key=String(lower);labelText=bandLabel(lower,bandWidth);sort=lower;
      }else{
        key=String(raw??'');labelText=key||'(blank)';sort=0;
      }
    }
    keyOf.push(key);numerators.push(numerator);denominators.push(denominator);
    const bucket=groups.get(key)??{label:labelText,numerator:0,denominator:0,sort,unresolved:0,strata:new Map(),unstratified:0};
    bucket.numerator+=numerator;bucket.denominator+=denominator;
    // EACH RECORD IN ITS STRATUM (fepi-3); one with none is counted, and its group gets no standardized figure.
    if(stratumField){const stratum=String(record.properties[stratumField]??'').trim();
      if(!stratum)bucket.unstratified++;
      else{const c=bucket.strata.get(stratum)??{events:0,people:0};c.events+=numerator;c.people+=denominator;bucket.strata.set(stratum,c);}}
    // ONE BLANK MAKES THE GROUP'S COUNT UNKNOWN: a sum over the records that have one would be a number nobody measured.
    if(unresolvedField){const u=number(record.properties[unresolvedField]);bucket.unresolved=u===null||bucket.unresolved===null?null:bucket.unresolved+u;}
    groups.set(key,bucket);
  }
  const rows:RateRow[]=[...groups.entries()]
    .sort((a,b)=>bandWidth?a[1].sort-b[1].sort:a[0].localeCompare(b[0]))
    .map(([group,bucket])=>{
      const {numerator,denominator}=bucket;
      // A DENOMINATOR OF ZERO FIRST (the table stress tests, 2026-11-22): checked after the proportion, it was refused as
      // a proportion above one, which is not what is wrong with it.
      if(denominator===0)return {group,label:bucket.label,numerator,denominator,rate:null,
        reason:numerator?`No denominator, so no rate: ${numerator} counted against a population of 0, and a count without a population at risk is not a rate. Check that the two columns describe the same place and time.`
          :'No denominator, so no rate. A count without a population at risk is not a rate.'};
      if(rateKind==='proportion'&&numerator>denominator)
        throw new Error(`Group ${bucket.label} has ${numerator} in the numerator and ${denominator} in the denominator. A proportion cannot exceed one: either this is a ratio of events per unit, or the two columns do not describe the same thing.`);
      if(denominator<minimumDenominator)return {group,label:bucket.label,numerator,denominator,rate:null,
        reason:`Denominator ${denominator} is below the stated minimum of ${minimumDenominator}; a rate from so few units would be unstable, so none is reported.`};
      const row:RateRow={group,label:bucket.label,numerator,denominator,rate:numerator/denominator*multiplier,
        ...(unresolvedField?{resolved:resolvedFigure(numerator,denominator,bucket.unresolved,options)}:{}),
        ...(stratumField?{standardized:standardizedOf(bucket.strata,bucket.unstratified)}:{})};
      if(!options.interval||rateKind!=='proportion')return row;
      const lower=kernel.frequency_ci_lower(numerator,denominator),upper=kernel.frequency_ci_upper(numerator,denominator);
      if(!Number.isFinite(lower)||!Number.isFinite(upper))return {...row,
        intervalReason:'No interval: it counts whole events among whole units, and these counts are not whole numbers.'};
      const exact=exactQuantileOf(numerator,denominator,multiplier);
      return {...row,lower:lower*multiplier,upper:upper*multiplier,intervalMethod:intervalMethodFor(denominator,numerator),...(exact?{exactQuantile:exact}:{})};
    });
  if(stratumField)for(const row of rows)if(row.rate===null)row.standardized={value:null,reason:row.reason??'No rate, so nothing to standardize.'};
  // UNDER THE SURVEY'S DESIGN (data-2): each group, and every record together. A group with no plain rate has none here
  // either, for the same reason. Standardized figures are not estimated under a design.
  let survey:SurveyRates|undefined,surveyNotEstimated:string|undefined;
  if(designDeclared(design)){
    if(options.standardize)surveyNotEstimated='The table declares a survey’s design, and the standardized figures are not estimated under it: they weigh each record as 1.';
    else{
      const made=surveyRates(records,keyOf,numerators,denominators,rows.map(r=>r.group),options,design);
      for(const row of rows)row.survey=row.rate===null?{rate:null,reason:row.reason??'No rate.'}:made.byGroup.get(row.group)!;
      survey=made.survey;
    }
  }
  const totalNumerator=rows.reduce((sum,row)=>sum+row.numerator,0);
  const totalDenominator=rows.reduce((sum,row)=>sum+row.denominator,0);
  const unpopulated=rows.filter(row=>row.denominator===0&&row.numerator>0).map(row=>row.label);
  const overallWithheld=unpopulated.length
    ?`No overall ${rateKind}: ${unpopulated.join(', ')} ${unpopulated.length===1?'has':'have'} events and no population, so the total would count events against a population that does not include them.`
    :undefined;
  // OVER EVERY GROUP, where every group has a count: a group without one would leave its cases among the known.
  const resolvedOverall=!unresolvedField?undefined:overallWithheld?{unresolved:null,known:null,rate:null,reason:overallWithheld}
    :(()=>{const counts=[...groups.values()].map(g=>g.unresolved);
      if(counts.some(u=>u===null))return {unresolved:null,known:null,rate:null,reason:`Some groups have no "${unresolvedField}" count, so there is no proportion among the outcomes known over every group.`};
      return resolvedFigure(totalNumerator,totalDenominator,counts.reduce<number>((a,u)=>a+(u??0),0),options);})();
  // OVER EVERY GROUP, the strata summed across them.
  const standardizedOverall=!stratumField?undefined:overallWithheld?{value:null,reason:overallWithheld}:(()=>{
    const all:StratumCounts=new Map();let unstratified=0;
    for(const g of groups.values()){unstratified+=g.unstratified;
      for(const [k,c] of g.strata){const t=all.get(k)??{events:0,people:0};t.events+=c.events;t.people+=c.people;all.set(k,t);}}
    return standardizedOf(all,unstratified);})();
  return {kind:'rate',rows,options,totalNumerator,totalDenominator,
    ...(survey?{survey}:{}),...(surveyNotEstimated?{surveyNotEstimated}:{}),
    ...(resolvedOverall?{resolvedOverall}:{}),
    ...(standardizedOverall?{standardizedOverall,referenceStrata:reference!.length}:{}),
    overall:totalDenominator&&!overallWithheld?totalNumerator/totalDenominator*multiplier:null,
    ...(overallWithheld?{overallWithheld}:{}),
    suppressed:rows.filter(row=>row.rate===null).length,
    // COMPARED ON THE YEAR, NOT AS TEXT (experiment 230; the practitioner, 2026-11-24: "Carry what's stated,
    // compare on the year"). This was a string comparison, so Rwanda's census of "2022-08" against cases of "2022"
    // was reported as two vintages for one year -- a difference the reader then had to dismiss. Census tables holds
    // four precisions, and `boundary-source.ts` records geoBoundaries returning "2010.0" for one level, so a year
    // reaching a comparison in a form other than four bare digits is the ordinary case rather than the odd one.
    //
    // THE TEXT COMPARISON SURVIVES AS THE FALLBACK, for the periods no year can be read from. A practitioner who
    // typed "the 2022 census" in both fields meant them to agree, and they did agree before this change; reading no
    // year out of either is not a reason to start contradicting them.
    vintagesAgree:sameYear(options.numeratorPeriod,options.denominatorVintage)
      ||(yearGap(options.numeratorPeriod,options.denominatorVintage)===null
        &&text(options.numeratorPeriod)===text(options.denominatorVintage)),
    vintageGap:yearGap(options.numeratorPeriod,options.denominatorVintage)};
}

export const fromPoints=(points:PointCollection)=>points.features.map(feature=>
  ({id:String(feature.id),properties:feature.properties as Record<string,Scalar>}));

/** A DENOMINATOR DOES NOT USUALLY ARRIVE AS POINTS.
 *
 *  This widget required `records:points` from the day it was built, and the three datasets it was
 *  built for are all tables. Snow's South London figures are three rows about water companies with
 *  no geometry at all; the Soho house file is deliberately tabular, because its coordinates are
 *  OSGB 1936 and are not to be reprojected; and a population denominator per health zone arrives
 *  from WorldPop or a ministry keyed by zone name. The widget built to divide counts by a
 *  population at risk could not read any of them.
 *
 *  `case_series` had already solved this one line away in `core.ts`: a `source` parameter choosing
 *  between a table and a point layer, with a port contract for each. This follows it rather than
 *  inventing a second shape.
 *
 *  THE PIVOT, AND WHY IT IS NEEDED. A `DataTable` here is long: every row carries one value, under
 *  key columns. A rate needs two numbers for the same subject -- 1,263 deaths among 40,046 houses
 *  -- so one key column holds the MEASURE name and the rest identify the subject. Snow's table in
 *  this form is supplier + measure -> value, and `numeratorField` and `denominatorField` then name
 *  measures rather than columns, which is what they already mean for points. */
export function fromTable(table:DataTable,measureKey:string):{id:string;properties:Record<string,Scalar>}[]{
  if(table?.kind!=='data-table')
    throw new Error('Connect a table of counts: this Rate is set to read one.');
  if(!table.keys.includes(measureKey))
    throw new Error(`The table has no key column "${measureKey}" to take measure names from. `
      +`Its key columns are: ${table.keys.join(', ')}.`);
  const subjectKeys=table.keys.filter(key=>key!==measureKey);
  if(!subjectKeys.length)
    throw new Error(`"${measureKey}" is the table's only key column, so every row describes the `
      +'same subject and there is nothing to compute a rate for. A rate needs a subject -- a '
      +'supplier, a district, a health zone -- and a measure.');
  // EVERY RECORD, NOT EVERY SUBJECT (PR #14's Copilot review): two records of Alpha, cases 10 and 20 on a population of
  // 100 each, were one subject, the second overwriting the first: 20 of 100 where the file holds 30 of 200. A record
  // repeating its keys is numbered in its id, so each stays its own.
  const whole=wideRecords({keys:table.keys,wide:{measureKey},rows:table.rows})!;
  const seen=new Map<string,number>();
  return whole.records.map(record=>{
    const base=subjectKeys.map(key=>String(record.key[key]??'')).join(' \u00b7 '),n=(seen.get(base)??0)+1;seen.set(base,n);
    // A missing value is left absent rather than written as zero: `computeRate` refuses a
    // denominator it cannot read, and a zero would be a number nobody measured.
    return {id:n>1?`${base} #${n}`:base,properties:{...Object.fromEntries(subjectKeys.map(key=>[key,record.key[key] as Scalar])),
      ...Object.fromEntries(Object.entries(record.values).filter(([,v])=>v!==null))}};
  });
}

/** A WIDE TABLE, ONE ROW PER SUBJECT (2026-11-09): the numerator and the denominator are columns of the same row, a
 *  count as the table's value and a population brought beside it by Relate. Sierra Leone's cases by district and the
 *  2021 census by district were two tables; stacking them would put cases and people in one column, which Append
 *  rows refuses. Each row is a record whose properties are its key columns and its value under the value column's
 *  name, so `numeratorField` and `denominatorField` name columns, as they do for points. */
export function fromWideTable(table:DataTable,fields:readonly string[]):{id:string;properties:Record<string,Scalar>}[]{
  if(table?.kind!=='data-table')
    throw new Error('Connect a table of counts: this Rate is set to read one.');
  const columns=[...table.keys,table.valueField];
  for(const field of fields)if(field&&!columns.includes(field))
    throw new Error(`The table has no "${field}" column. Its columns are: ${columns.join(', ')}.`);
  return table.rows.map((row,i)=>({id:`row ${i+1}`,properties:{...row.key,[table.valueField]:row.value}}));
}

/** THE KEY COLUMN A RATE TABLE CARRIES, named by what it was grouped by (the practitioner, 2026-12-08): grouped by month,
 *  `month`; banded by age, `age band`, since the values are bands, not ages; not grouped, `all`. It was `group` whatever
 *  the grouping, so a table by month showed `group` where the data says `month`. From the settings alone, so an
 *  Inspector can offer it without a run. Beside an interval's `statistic`, a column of that name is `statistic group`. */
export function rateKeyName(o:{groupBy?:string;bandWidth?:number;interval?:boolean}):string{
  const by=o.groupBy?.trim();
  const name=by?(o.bandWidth?`${by} band`:by):'all';
  return o.interval&&name==='statistic'?'statistic group':name;
}
/** The key columns a rate table carries, from its settings. */
export const rateTableKeys=(o:{groupBy?:string;bandWidth?:number;interval?:boolean}):string[]=>
  [rateKeyName(o),...(o.interval?['statistic']:[])];
/** THE NAME A RATE TABLE'S KEY COLUMN HAD BEFORE 2026-12-08, which a saved workflow's next step may still read. */
export const OLD_RATE_KEY='group';

const shown=(v:number)=>v.toLocaleString('en-US',{maximumFractionDigits:2});
/** WHAT THE UNRESOLVED DO TO THE FIGURE, in one sentence beside the table (fepi-3): the unresolved count, the rate over
 *  every case, and the proportion among the outcomes known, each said, over every group. Neither figure is the final one
 *  while outcomes are pending; the sentence names both and prefers neither. Undefined where no count was named. */
export function resolvedSentence(result:RateResult):string|undefined{
  const o=result.options,r=result.resolvedOverall;
  if(!o.unresolvedField||!r)return undefined;
  const per=perUnit(o.multiplier,o.denominatorUnit);
  if(r.rate===null||r.unresolved===null||r.known===null)return `${r.reason??'No proportion among the outcomes known.'}`
    +(result.overall===null?'':` Over every case, ${shown(result.overall)} ${per}.`);
  const interval=(f:{lower?:number;upper?:number})=>f.lower!==undefined&&f.upper!==undefined?` (95% interval ${shown(f.lower)} to ${shown(f.upper)})`:'';
  const overallInterval=result.rows.length===1?interval(result.rows[0]!):'';
  return `${shown(r.unresolved)} of ${shown(result.totalDenominator)} ${o.denominatorField} have no outcome yet (${o.unresolvedField}). `
    +`Counted as though none of them will be in ${o.numeratorField}, ${shown(result.overall??0)} ${per}${overallInterval}; `
    +`among the ${shown(r.known)} whose outcome is known, ${shown(r.rate)} ${per}${interval(r)}. `
    +'While outcomes are pending, neither is the final figure.';
}

/** WHAT THE SURVEY'S DESIGN GAVE (data-2): the design and the method, the figure over every record, and why a declared
 *  design gave none; undefined where none is declared. */
export function rateSurveySentence(result:RateResult):string|undefined{
  if(result.surveyNotEstimated)return result.surveyNotEstimated;
  const s=result.survey;if(!s)return undefined;
  const per=perUnit(result.options.multiplier,result.options.denominatorUnit),o=s.overall;
  const interval=result.options.interval&&o.lower!==undefined&&o.upper!==undefined?` (${s.level}% interval ${shown(o.lower)} to ${shown(o.upper)})`:'';
  return s.sentence+(o.rate===null?'':` Over every record, ${shown(o.rate)} ${per} under the design${interval}`
    +(result.overall===null?'.':`, against ${shown(result.overall)} unweighted.`));
}

/** WHAT STANDARDIZATION GAVE, in one sentence (fepi-3); undefined where none was asked. */
export function rateStandardizedSentence(result:RateResult):string|undefined{
  const o=result.options;
  if(!o.standardize||!result.standardizedOverall)return undefined;
  return standardizedSentence(o,result.standardizedOverall,result.overall,perUnit(o.multiplier,o.denominatorUnit),
    result.rows.flatMap(r=>r.standardized?.value===null?[{label:r.label,reason:r.standardized.reason??''}]:[]),o.interval?RATE_INTERVAL_LEVEL:undefined);
}

export function rateTable(result:RateResult):DataTable&{rate:RateResult;sentence?:string}{
  const {multiplier,denominatorUnit}=result.options,key=rateKeyName(result.options);
  const sentence=[resolvedSentence(result),rateStandardizedSentence(result),rateSurveySentence(result)].filter(Boolean).join(' '),said=sentence?{sentence}:{};
  // STANDARDIZED, THE TABLE CARRIES THE STANDARDIZED FIGURE (fepi-3), named as such, so a map or chart after it shows what
  // was asked for; the crude rate stays in the result, the sentence and the receipt.
  if(result.options.standardize){
    const o=result.options,unit=standardizedUnit(o,perUnit(multiplier,denominatorUnit)),f=(row:RateRow)=>row.standardized??{value:null};
    if(o.interval){
      const lower=`lower ${RATE_INTERVAL_LEVEL}%`,upper=`upper ${RATE_INTERVAL_LEVEL}%`;
      const rows=result.rows.flatMap(row=>[[unit,f(row).value],[lower,f(row).lower??null],[upper,f(row).upper??null]]
        .map(([statistic,value])=>({key:{[key]:row.label,statistic:statistic as string},value:value as number|null})));
      return {kind:'data-table',keys:rateTableKeys(o),valueField:'value',unit,rows,rowCount:rows.length,
        missingValueCount:rows.filter(r=>r.value===null).length,
        interval:{column:'statistic',estimate:unit,lower,upper,level:RATE_INTERVAL_LEVEL,ratio:o.standardize==='indirect'},rate:result,...said};
    }
    const rows=result.rows.map(row=>({key:{[key]:row.label},value:f(row).value}));
    return {kind:'data-table',keys:[key],valueField:unit,unit,rows,rowCount:rows.length,
      missingValueCount:rows.filter(r=>r.value===null).length,rate:result,...said};
  }
  // UNDER A SURVEY'S DESIGN, THE TABLE CARRIES THE SURVEY FIGURES (data-2), named as such, as it carries standardized
  // ones; the unweighted rate stays in the result, the sentence and the receipt.
  if(result.survey){
    const estimate=`survey ${perUnit(multiplier,denominatorUnit)}`,s=(row:RateRow)=>row.survey??{rate:null};
    if(result.options.interval){
      const lower=`survey lower ${RATE_INTERVAL_LEVEL}%`,upper=`survey upper ${RATE_INTERVAL_LEVEL}%`;
      const rows=result.rows.flatMap(row=>[[estimate,s(row).rate],[lower,s(row).lower??null],[upper,s(row).upper??null]]
        .map(([statistic,value])=>({key:{[key]:row.label,statistic:statistic as string},value:value as number|null})));
      return {kind:'data-table',keys:rateTableKeys(result.options),valueField:'value',unit:perUnit(multiplier,denominatorUnit),rows,rowCount:rows.length,
        missingValueCount:rows.filter(r=>r.value===null).length,
        interval:{column:'statistic',estimate,lower,upper,level:RATE_INTERVAL_LEVEL,ratio:false},rate:result,...said};
    }
    const rows=result.rows.map(row=>({key:{[key]:row.label},value:s(row).rate}));
    return {kind:'data-table',keys:[key],valueField:estimate,unit:perUnit(multiplier,denominatorUnit),rows,rowCount:rows.length,
      missingValueCount:rows.filter(r=>r.value===null).length,rate:result,...said};
  }
  if(result.options.interval){
    // ONE ROW PER GROUP AND STATISTIC, THE INTERVAL DECLARED, as Regression's table is (experiment 181): Chart draws the
    // estimate with its limits from the declaration, and Table output shows the three beside each group.
    const estimate=perUnit(multiplier,denominatorUnit),lower=`lower ${RATE_INTERVAL_LEVEL}%`,upper=`upper ${RATE_INTERVAL_LEVEL}%`;
    const rows=result.rows.flatMap(row=>[[estimate,row.rate],[lower,row.lower??null],[upper,row.upper??null]]
      .map(([statistic,value])=>({key:{[key]:row.label,statistic:statistic as string},value:value as number|null})));
    return {kind:'data-table',keys:rateTableKeys(result.options),valueField:'value',unit:estimate,rows,rowCount:rows.length,
      missingValueCount:rows.filter(r=>r.value===null).length,
      interval:{column:'statistic',estimate,lower,upper,level:RATE_INTERVAL_LEVEL,ratio:false},rate:result,...said};
  }
  return {kind:'data-table',keys:[key],valueField:perUnit(multiplier,denominatorUnit),
    // THE UNIT TRAVELS WITH THE NUMBER. It was set on `valueField` and nowhere else, so the table
    // showed a column headed "per 1,000 people" above the line "value in an unstated unit", and a
    // chart of it had nothing to title an axis with.
    unit:perUnit(multiplier,denominatorUnit),
    rows:result.rows.map(row=>({key:{[key]:row.label},value:row.rate})),
    rowCount:result.rows.length,missingValueCount:result.suppressed,rate:result,...said};
}

export function rateChart(result:RateResult):ChartSummary{
  const {multiplier,denominatorUnit,rateKind,numeratorField}=result.options;
  // NOT ROUNDED, and not a count. `Math.round(row.rate)` stood here until 2026-10-28: on South
  // London's 32 sub-districts it turned 16 distinct rates into 6 distinct bars -- Battersea 5.11,
  // Leather Market 5.30 and Camberwell 5.41 became one identical bar, while Clapham 1.47 and
  // Christchurch 1.56, nine hundredths apart, landed on different ones. The variation between
  // sub-districts is what the chart is for, and rounding is what removed it.
  const o=result.options;
  if(o.standardize){
    const unit=standardizedUnit(o,perUnit(multiplier,denominatorUnit)),without=result.rows.filter(r=>r.standardized?.value==null).length;
    return {field:'value' as const,measure:'value' as const,unit,categoryTitle:rateKeyName(o),total:Math.round(result.totalNumerator),
      caption:`${numeratorField} ${unit} (${o.standardize}, against the reference's ${result.referenceStrata} strata)`
        +(without?` · ${without} group(s) without a standardized figure`:''),
      bins:result.rows.filter(row=>row.standardized?.value!=null).map(row=>({key:row.group,label:row.label,count:row.standardized!.value!,
        ...(row.standardized!.lower!==undefined&&row.standardized!.upper!==undefined?{lower:row.standardized!.lower,upper:row.standardized!.upper}:{})})),
      ...(o.interval?{interval:{estimate:unit,level:RATE_INTERVAL_LEVEL,ratio:o.standardize==='indirect'}}:{})};
  }
  if(result.survey){
    const unit=`survey ${perUnit(multiplier,denominatorUnit)}`,without=result.rows.filter(r=>r.survey?.rate==null).length;
    return {field:'value' as const,measure:'value' as const,unit,categoryTitle:rateKeyName(o),total:Math.round(result.totalNumerator),
      caption:`${numeratorField} ${unit} (${rateKind}, under the declared design)`+(without?` · ${without} group(s) without a survey figure`:''),
      bins:result.rows.filter(row=>row.survey?.rate!=null).map(row=>({key:row.group,label:row.label,count:row.survey!.rate!,
        ...(o.interval&&row.survey!.lower!==undefined&&row.survey!.upper!==undefined?{lower:row.survey!.lower,upper:row.survey!.upper}:{})})),
      ...(o.interval?{interval:{estimate:unit,level:RATE_INTERVAL_LEVEL,ratio:false}}:{})};
  }
  return {field:'value' as const,measure:'value' as const,
    unit:perUnit(multiplier,denominatorUnit),
    // The column the bars are labelled by, so the receipt's `fw:groupingField` names a column of
    // the table rather than the word "value".
    categoryTitle:rateKeyName(result.options),
    total:Math.round(result.totalNumerator),
    caption:`${numeratorField} ${perUnit(multiplier,denominatorUnit)} (${rateKind})`
      // THE SIZE OF THE DIFFERENCE, where it can be read: "different vintages" alone left a reader to work out
      // whether that meant one year or forty-one. DR Congo's census is of 1984.
      +(result.vintagesAgree?''
        :result.vintageGap===null?' · numerator and denominator come from different vintages'
        :` · numerator and denominator come from vintages ${result.vintageGap} year${result.vintageGap===1?'':'s'} apart`)
      +(result.suppressed?` · ${result.suppressed} group(s) without a reportable rate`:'')
      // THE UNRESOLVED ON THE CHART TOO (fepi-3): the bars are over every case, so the caption says how many of those
      // have no outcome yet and what the share is among the rest.
      +(result.resolvedOverall?.unresolved!=null&&result.resolvedOverall.rate!==null
        ?` · ${shown(result.resolvedOverall.unresolved)} of ${shown(result.totalDenominator)} unresolved; among outcomes known, ${shown(result.resolvedOverall.rate)} ${perUnit(multiplier,denominatorUnit)}`:''),
    // NO ESTIMATE, NO POINT on an interval chart (review of 0.220): drawn at zero it read as 0% and pulled the mean and the
    // median down. The caption counts the groups left out, as the interval table's chart does.
    bins:result.rows.filter(row=>!result.options.interval||row.rate!==null).map(row=>({key:row.group,label:row.label,count:row.rate??0,
      ...(row.lower!==undefined&&row.upper!==undefined?{lower:row.lower,upper:row.upper}:{})})),
    ...(result.options.interval?{interval:{estimate:perUnit(multiplier,denominatorUnit),level:RATE_INTERVAL_LEVEL,ratio:false}}:{})};
}

/** THE DESIGN, on the activity: its columns, the variance method and what was left out or centred. */
function surveyDesignFacts(s:SurveyRates):string{
  const q=JSON.stringify;
  return (s.design.weight?`; fw:surveyWeightField ${q(s.design.weight)}`:'')+(s.design.stratum?`; fw:surveyStratumField ${q(s.design.stratum)}`:'')
    +(s.design.cluster?`; fw:surveyClusterField ${q(s.design.cluster)}`:'')
    +`; fw:surveyVarianceMethod ${q('Taylor linearization, clusters with replacement, no finite population correction')}`
    +`; fw:surveyRecordsLeftOut "${s.leftOut}"^^xsd:integer; fw:surveyLonelyStratumCount "${s.lonely.length}"^^xsd:integer`;
}
/** A GROUP'S FIGURE UNDER THE DESIGN, or why it has none. */
function surveyFacts(s:SurveyRate):string{
  if(s.rate===null)return `; fw:surveyRateUnavailable ${JSON.stringify(s.reason??'')}`;
  const d=(name:string,v:number|undefined)=>v===undefined?'':`; fw:${name} "${xsdDecimal(v)}"^^xsd:decimal`;
  return d('surveyRateValue',s.rate)+d('surveyStandardError',s.se)+d('surveyIntervalLower',s.lower)+d('surveyIntervalUpper',s.upper)
    +d('surveyDegreesOfFreedom',s.degreesOfFreedom)+d('surveyDesignEffect',s.designEffect)
    +(s.intervalMethod?`; fw:surveyIntervalMethod ${JSON.stringify(s.intervalMethod)}`:'');
}

/** The unresolved count and the proportion among the outcomes known, as facts on a group or on the result. */
function resolvedFacts(f:ResolvedFigure):string{
  return (f.unresolved===null?'':`; fw:unresolvedCount "${xsdDecimal(f.unresolved)}"^^xsd:decimal`)
    +(f.known===null?'':`; fw:outcomeKnownCount "${xsdDecimal(f.known)}"^^xsd:decimal`)
    +(f.rate===null?`; fw:resolvedRateUnavailable ${JSON.stringify(f.reason??'')}`:`; fw:resolvedRateValue "${xsdDecimal(f.rate)}"^^xsd:decimal`)
    +(f.lower===undefined||f.upper===undefined?'':`; fw:resolvedIntervalLower "${xsdDecimal(f.lower)}"^^xsd:decimal; fw:resolvedIntervalUpper "${xsdDecimal(f.upper)}"^^xsd:decimal`);
}
export function rateReceipt(node:{id:string},result:RateResult,runId:string,source:string):Receipt{
  const base=`urn:fieldwork:run:${runId}:`,entity=`<${base}output:${node.id}>`,activity=`<${base}output:${node.id}:activity>`;
  const quote=(value:string)=>JSON.stringify(value);
  const o=result.options;
  let facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n'
    +`${activity} a fw:RateComputation, prov:Activity; prov:used <${base}output:${source}>; `
    +`fw:numeratorField ${quote(o.numeratorField)}; fw:denominatorField ${quote(o.denominatorField)}; `
    +`fw:denominatorUnit ${quote(o.denominatorUnit)}; fw:rateKind ${quote(o.rateKind)}; `
    +`fw:rateMultiplier "${xsdDecimal(o.multiplier)}"^^xsd:decimal; fw:minimumDenominator "${xsdDecimal(o.minimumDenominator)}"^^xsd:decimal; `
    +`fw:numeratorPeriod ${quote(o.numeratorPeriod)}; fw:denominatorVintage ${quote(o.denominatorVintage)}`
    // WHERE THE INTERVAL CHANGES METHOD, as the method sentence says it (0.229).
    +(o.interval?`; fw:exactIntervalBelow "${xsdDecimal(RATE_EXACT_BELOW)}"^^xsd:decimal`:'')
    +(o.unresolvedField?`; fw:unresolvedField ${quote(o.unresolvedField)}`:'')
    +(o.standardize?`; fw:standardizationMethod ${quote(o.standardize)}; fw:stratumField ${quote(o.stratumField??'')}; fw:referenceStratumCount "${result.referenceStrata??0}"^^xsd:integer`:'')
    +(result.survey?surveyDesignFacts(result.survey):'')+'.\n'
    +`${entity} a fw:RateResult, prov:Entity; prov:wasGeneratedBy ${activity}; `
    +`fw:denominatorUnit ${quote(o.denominatorUnit)}; fw:rateKind ${quote(o.rateKind)}; `
    +`fw:suppressedGroupCount "${result.suppressed}"^^xsd:integer; fw:vintagesAgree ${result.vintagesAgree}`
    +(result.vintageGap===null?'':`; fw:vintageGapYears "${result.vintageGap}"^^xsd:integer`)
    +(result.resolvedOverall?resolvedFacts(result.resolvedOverall):'')
    +(result.standardizedOverall?standardizedFacts(result.standardizedOverall):'')+'.\n';
  for(const [index,row] of result.rows.entries())
    facts+=`${entity} fw:rateGroup <${base}output:${node.id}:group:${index}>.\n<${base}output:${node.id}:group:${index}> a fw:RateGroup; `
      +`fw:groupLabel ${quote(row.label)}; fw:numeratorCount "${xsdDecimal(row.numerator)}"^^xsd:decimal; `
      +`fw:denominatorCount "${xsdDecimal(row.denominator)}"^^xsd:decimal`
      +(row.rate===null?'':`; fw:rateValue "${xsdDecimal(row.rate)}"^^xsd:decimal`)
      +(row.lower===undefined||row.upper===undefined?'':`; fw:intervalLower "${xsdDecimal(row.lower)}"^^xsd:decimal; fw:intervalUpper "${xsdDecimal(row.upper)}"^^xsd:decimal; `
        +`fw:intervalLevel "${xsdDecimal(RATE_INTERVAL_LEVEL)}"^^xsd:decimal; fw:intervalMethod ${quote(row.intervalMethod??'')}`
        +(row.exactQuantile?`; fw:intervalZ "${xsdDecimal(KERNEL_WILSON_Z)}"^^xsd:decimal; fw:exactQuantileZ "${xsdDecimal(row.exactQuantile.z)}"^^xsd:decimal; `
          +`fw:exactQuantileLower "${xsdDecimal(row.exactQuantile.lower)}"^^xsd:decimal; fw:exactQuantileUpper "${xsdDecimal(row.exactQuantile.upper)}"^^xsd:decimal`:''))
      +(row.resolved?resolvedFacts(row.resolved):'')
      +(row.standardized?standardizedFacts(row.standardized):'')
      +(row.survey?surveyFacts(row.survey):'')+'.\n';
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`${o.rateKind==='proportion'?'Proportion':'Ratio'} of ${o.numeratorField} to ${o.denominatorField}, ${perUnit(o.multiplier,o.denominatorUnit)}. Numerator covers ${o.numeratorPeriod}; denominator vintage ${o.denominatorVintage}. Groups with a denominator below ${o.minimumDenominator} report no rate.`
      +(o.interval?` Each proportion has a ${RATE_INTERVAL_LEVEL}% interval: exact (Clopper-Pearson) where its denominator is below ${RATE_EXACT_BELOW}, the Wilson score from ${RATE_EXACT_BELOW}.`:'')
      +(o.unresolvedField?` ${o.unresolvedField} counts the ${o.denominatorField} whose outcome is not yet known; each group also has its proportion among the rest, ${o.numeratorField} divided by ${o.denominatorField} less ${o.unresolvedField}${o.interval?', with its interval by the same rule':''}.`:'')
      +(o.standardize==='direct'?` Standardized directly by ${o.stratumField}: each stratum's rate weighted by the reference's people in it${o.interval?`, with Fay and Feuer's ${RATE_INTERVAL_LEVEL}% gamma interval`:''}.`
        :o.standardize==='indirect'?` Standardized indirectly by ${o.stratumField}: the events observed over those the reference's stratum rates expect among these ${o.denominatorField}${o.interval?`, with the exact Poisson ${RATE_INTERVAL_LEVEL}% interval on the events observed`:''}.`:'')
      +(result.survey?` ${result.survey.sentence}`:result.surveyNotEstimated?` ${result.surveyNotEstimated}`:'')};
}

/** WHAT A SAVED RATE MAY NOT HOLD: a kind, unit or number that is wrong. Not a field left empty: a node added from the
 *  library starts empty, and refusing that on save meant Rate could not be added at all (found 2026-11-06, building
 *  the Brazil dengue example). The run still refuses an empty field, with the same words, through
 *  `validateRateOptions`. */
export function validateRateNode(node:WorkflowNode):void{
  if(node.type!=='rate')return;
  const o=node.params as unknown as RateOptions;
  if(o.denominatorUnit!==undefined&&!DENOMINATOR_UNITS.includes(o.denominatorUnit))
    throw new Error(`State what the denominator counts: ${DENOMINATOR_UNITS.join(', ')}.`);
  if(o.rateKind!==undefined&&!RATE_KINDS.includes(o.rateKind))
    throw new Error('State whether this is a proportion, where the numerator is part of the denominator, or a ratio of events per unit.');
  if(o.multiplier!==undefined&&!(o.multiplier>0))throw new Error('Choose a multiplier, such as per 100 or per 1,000.');
  if(o.minimumDenominator!==undefined&&!(o.minimumDenominator>=0))throw new Error('Set the smallest denominator for which a rate will be reported.');
  if(o.interval!==undefined&&typeof o.interval!=='boolean')throw new Error('An interval is asked for or not.');
  if(o.interval&&o.rateKind!=='proportion'&&!o.standardize)throw new Error(INTERVAL_FOR_PROPORTION);
  if(o.unresolvedField!==undefined&&typeof o.unresolvedField!=='string')throw new Error('Name the column counting the cases whose outcome is not yet known, or none.');
  if(text(o.unresolvedField)&&o.rateKind!=='proportion')throw new Error(UNRESOLVED_FOR_PROPORTION);
  if(o.standardize!==undefined&&o.standardize!=='direct'&&o.standardize!=='indirect')throw new Error('Standardize directly or indirectly, or not at all.');
}

/** A SAVED WORKFLOW READS RATE'S NEW COLUMN NAME (2026-12-08). A step after a Rate that read its key column as `group`
 *  reads it by the name Rate now gives it, `month` or `age band`, when the workflow is opened. Relate reads it on the side
 *  Rate feeds, Join a table to the study area in its key; any other step whose other inputs are only a design or a study
 *  area, on any setting, nested or not, that named `group` exactly. A column the step's other input calls `group` is
 *  left as it is. */
const COLUMNLESS_PORTS=new Set(['design','area']);
/** Settings that hold words or values, never a column's name. */
const NOT_A_COLUMN=new Set(['label','title','caption','note','notes','description','text','meaning','mustNotBeReadAs','unit','unitLabel','value','values']);
export function migrateRateKeyName(workflow:{nodes:{id:string;type:string;params:unknown}[];edges:{from:string;to:string;port:string}[]}):void{
  for(const rate of workflow.nodes){
    if(!rate||rate.type!=='rate'||!rate.params)continue;
    const name=rateKeyName(rate.params as {groupBy?:string;bandWidth?:number;interval?:boolean});
    if(name===OLD_RATE_KEY)continue;
    for(const edge of workflow.edges){
      if(!edge||edge.from!==rate.id)continue;
      const next=workflow.nodes.find(n=>n&&n.id===edge.to);
      const params=next?.params as Record<string,unknown>|undefined;
      if(!next||!params)continue;
      if(next.type==='relate_table'){const side=edge.port==='related'?'rightOn':'leftOn';if(params[side]===OLD_RATE_KEY)params[side]=name;continue;}
      // Join a table to the study area reads the table's column in keyField; its other inputs are places.
      if(next.type==='join_table_to_area'){if(edge.port==='records'&&params.keyField===OLD_RATE_KEY)params.keyField=name;continue;}
      // Only where no other input carries columns: a second table, points or polygons may call a column `group`. A design
      // or a study area beside the Rate does not.
      if(workflow.edges.some(e=>e&&e.to===next.id&&e!==edge&&!COLUMNLESS_PORTS.has(e.port)))continue;
      // Nested too: Chart keeps its columns in `points:{rows,pickBy}`, Apply ruleset in `authored.fields[].attribute`.
      // Words a person wrote and values a column holds are not column names, so they are left (Gemini's review of PR
      // #38, 2026-12-08: a label or a value reading `group` would have been renamed, and objects in a list were not).
      const renamed=(o:Record<string,unknown>)=>{for(const [k,v] of Object.entries(o)){
        if(NOT_A_COLUMN.has(k))continue;
        if(v===OLD_RATE_KEY)o[k]=name;
        else if(Array.isArray(v))o[k]=v.map(x=>x===OLD_RATE_KEY?name:x&&typeof x==='object'?(renamed(x as Record<string,unknown>),x):x);
        else if(v&&typeof v==='object')renamed(v as Record<string,unknown>);}};
      renamed(params);
    }
  }
}
