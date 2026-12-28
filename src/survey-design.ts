import {kernel} from './kernel.js';

/** A SURVEY'S DESIGN, as the practitioner declares it in Describe columns (stat-1, 0.237; the practitioner, 2026-12-23:
 *  the design declared as roles, weight, stratum and cluster, and carried with the table). Each is optional: no weight,
 *  every row weighs 1; no stratum, one stratum; no cluster, each row its own. */
export interface SurveyDesign {weight?:string; stratum?:string; cluster?:string}
/** `units`, the row's denominator, where the estimate is a ratio of events to units (Rate); a mean has none. */
export interface SurveyRow {value:number; weight:number; stratum:string; cluster:string; units?:number}

/** What the kernel gives back, in kernel/src/survey.rs's Out order. */
export interface SurveyEstimate {
  mean:number; meanSe:number; meanLower:number; meanUpper:number;
  total:number; totalSe:number; totalLower:number; totalUpper:number;
  degreesOfFreedom:number; strata:number; clusters:number;
  /** Strata of one cluster, each centred on the grand mean: their count, and which they are. */
  lonelyStrata:number; lonely:string[];
  rows:number; weightSum:number; designEffect:number;
  /** Korn and Graubard's interval, where the value is a proportion: its effective size and bounds. */
  effectiveSize:number; proportionLower:number; proportionUpper:number;
  level:number;
}
const FIELDS=['mean','meanSe','meanLower','meanUpper','total','totalSe','totalLower','totalUpper','degreesOfFreedom','strata',
  'clusters','lonelyStrata','rows','weightSum','designEffect','effectiveSize','proportionLower','proportionUpper'] as const;

const SAID:Record<number,string>={
  [-2]:'A row has a value or a weight that is not a number, or a weight below 0.',
  [-3]:'A cluster is in more than one stratum.',
  [-4]:'The weights add up to 0, so there is nothing to estimate.',
  [-6]:'The weighted denominators add up to 0, so there is no ratio to estimate.',
};

/** THE ESTIMATES UNDER THE DESIGN, from the kernel. A cluster is coded within its stratum, so a label used in two strata
 *  is two clusters, as a design's clusters are. Rows are taken as given: a missing value is the caller's to leave out. */
export function surveyEstimate(rows:readonly SurveyRow[],level=95):SurveyEstimate{
  if(!rows.length)throw new Error('There are no rows to estimate from.');
  const strata=new Map<string,number>(),clusters=new Map<string,number>(),stratumOf:string[]=[];
  const codes=rows.map(r=>{
    let h=strata.get(r.stratum);if(h===undefined){h=strata.size;strata.set(r.stratum,h);stratumOf.push(r.stratum);}
    const key=JSON.stringify([r.stratum,r.cluster]);let c=clusters.get(key);if(c===undefined){c=clusters.size;clusters.set(key,c);}
    return [h,c] as const;});
  if(!kernel.survey_prepare(rows.length,strata.size,clusters.size))throw new Error('There is not enough memory for these rows.');
  const input=new Float64Array(kernel.memory.buffer,kernel.survey_ptr(0),rows.length*4);
  rows.forEach((r,i)=>{input[i*4]=r.value;input[i*4+1]=r.weight;input[i*4+2]=codes[i]![0];input[i*4+3]=codes[i]![1];});
  // A RATIO WHERE ANY ROW NAMES ITS UNITS; a row naming none counts 1.
  const ratio=rows.some(r=>r.units!==undefined);
  if(ratio){const units=new Float64Array(kernel.memory.buffer,kernel.survey_ptr(2),rows.length);rows.forEach((r,i)=>{units[i]=r.units??1;});}
  const code=ratio?kernel.survey_run_ratio(level):kernel.survey_run(level);
  if(code<0)throw new Error(SAID[code]??`The design could not be estimated (kernel code ${code}).`);
  const out=new Float64Array(kernel.memory.buffer,kernel.survey_ptr(1),FIELDS.length).slice();
  const result=Object.fromEntries(FIELDS.map((f,i)=>[f,out[i]!])) as Omit<SurveyEstimate,'lonely'|'level'>;
  const perStratum=new Map<string,Set<string>>();
  // WHICH STRATA HAVE ONE CLUSTER, counted as the kernel counts them: every cluster a row names.
  rows.forEach(r=>{const s=perStratum.get(r.stratum)??new Set();s.add(r.cluster);perStratum.set(r.stratum,s);});
  const lonely=[...perStratum].filter(([,c])=>c.size===1).map(([s])=>s);
  return {...result,lonely,level};
}

/** THE CONTRAST OF TWO GROUPS UNDER THE DESIGN (Two-by-two, data-2), from the kernel: each group's risk, and their
 *  difference, ratio and odds ratio with standard errors (the ratios' on the log scale) and intervals at `level`, on the
 *  degrees of freedom of the clusters and strata holding either group. NaN where a figure has no value. */
export interface SurveyContrast {
  riskExposed:number; riskUnexposed:number;
  difference:number; differenceSe:number; differenceLower:number; differenceUpper:number;
  ratio:number; logRatioSe:number; ratioLower:number; ratioUpper:number;
  oddsRatio:number; logOddsSe:number; oddsLower:number; oddsUpper:number;
  degreesOfFreedom:number; level:number;
}
const CONTRAST=['riskExposed','riskUnexposed','difference','differenceSe','differenceLower','differenceUpper','ratio','logRatioSe',
  'ratioLower','ratioUpper','oddsRatio','logOddsSe','oddsLower','oddsUpper','degreesOfFreedom'] as const;
/** `group` is 1 for the exposed, 0 for the unexposed, -1 for a row in neither; `value` the outcome, 0 or 1. */
export function surveyContrast(rows:readonly (SurveyRow&{group:1|0|-1})[],level=95):SurveyContrast{
  if(!rows.length)throw new Error('There are no rows to estimate from.');
  const strata=new Map<string,number>(),clusters=new Map<string,number>();
  const codes=rows.map(r=>{
    let h=strata.get(r.stratum);if(h===undefined){h=strata.size;strata.set(r.stratum,h);}
    const key=JSON.stringify([r.stratum,r.cluster]);let c=clusters.get(key);if(c===undefined){c=clusters.size;clusters.set(key,c);}
    return [h,c] as const;});
  if(!kernel.survey_prepare(rows.length,strata.size,clusters.size))throw new Error('There is not enough memory for these rows.');
  const input=new Float64Array(kernel.memory.buffer,kernel.survey_ptr(0),rows.length*4);
  rows.forEach((r,i)=>{input[i*4]=r.value;input[i*4+1]=r.weight;input[i*4+2]=codes[i]![0];input[i*4+3]=codes[i]![1];});
  const groups=new Float64Array(kernel.memory.buffer,kernel.survey_ptr(2),rows.length);rows.forEach((r,i)=>{groups[i]=r.group;});
  const code=kernel.survey_run_contrast(level);
  if(code<0)throw new Error(code===-4?'One of the two groups has no record with a weight above 0 in the design.'
    :code===-2?'A record of either group has an outcome that is not one of the two values, or a weight below 0.'
    :SAID[code]??`The design could not be estimated (kernel code ${code}).`);
  const out=new Float64Array(kernel.memory.buffer,kernel.survey_ptr(1),CONTRAST.length).slice();
  return {...Object.fromEntries(CONTRAST.map((f,i)=>[f,out[i]!])) as Omit<SurveyContrast,'level'>,level};
}

/** THE STRATA WITH ONE CLUSTER, said (PR #69's review): with no stratum declared the design is one stratum, and it is
 *  said as the design, never as an undefined stratum. */
export function lonelySentence(stratum:string|undefined,lonely:readonly string[],list:(xs:string[])=>string):string{
  if(!lonely.length)return '';
  if(!stratum)return 'The design has one cluster, centred on the overall mean. ';
  return `${list(lonely.map(s=>`${stratum} ${s}`))} ${lonely.length===1?'has':'have'} one cluster, centred on the overall mean. `;
}
