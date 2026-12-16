/** HOW MANY TO STUDY, in Study design (the practitioner, 2026-12-15: "Can we also add a sample size calculator perhaps in
 *  study design widget?").
 *
 *  A SAMPLE SIZE IS AN ASSUMPTION, NOT A MEASUREMENT (TODO, recorded before any of this was built): every input is
 *  something somebody chose, so each is carried, as typed, into the receipt and the Methods note beside the number.
 *
 *  Three calculations, offered by the design declared:
 *
 *  - a SURVEY's proportion, for a prevalence to be estimated within a margin (cross-sectional): Kish's
 *    n0 = z^2 p(1-p) / e^2, corrected for a finite population, n = n0 / (1 + n0/N), times the design
 *    effect and shared among the clusters, then rounded up;
 *  - TWO GROUPS COMPARED, a cohort's or a cross-sectional study's exposed and unexposed, by the risk (or prevalence)
 *    among the unexposed and the ratio to detect;
 *  - an UNMATCHED CASE-CONTROL study's cases and controls, by the exposure among controls and the odds ratio to detect.
 *
 *  The two comparisons are one calculation: two proportions, p1 and p0, with r of the second group for each of the
 *  first. Three methods, each reported, as the sources give them:
 *
 *  - Kelsey et al. (1996), Methods in Observational Epidemiology:
 *      n1 = (z_a + z_b)^2 pbar qbar (r+1) / (r (p1-p0)^2), with pbar = (p1 + r p0)/(1+r);
 *  - Fleiss (1981), Statistical Methods for Rates and Proportions:
 *      n1 = [z_a sqrt((r+1) pbar qbar) + z_b sqrt(r p1 q1 + p0 q0)]^2 / (r (p1-p0)^2);
 *  - Fleiss with continuity correction: n1' = n1/4 (1 + sqrt(1 + 2(r+1)/(n1 r |p1-p0|)))^2.
 *
 *  Each group is the next whole number: n1, rounded up, and r n1, rounded up. z_a is two-sided at the confidence
 *  level and z_b one-sided at the power, both from the normal quantile below, Wichura's AS 241, the one R's qnorm uses.
 *
 *  Checked against the worked cases of the program these formulas were taken from (tests/sample-size.test.mjs); not yet
 *  against R. Until the lab's check is merged, nothing here is said to agree with R. */

/** The standard normal's quantile: Wichura (1988), Algorithm AS 241, PPND16, accurate to about 1e-16. */
export function normalQuantile(p:number):number{
  if(!(p>0&&p<1))return p===0?-Infinity:p===1?Infinity:Number.NaN;
  const q=p-0.5;
  if(Math.abs(q)<=0.425){
    const r=0.180625-q*q;
    return q*(((((((2509.0809287301226727*r+33430.575583588128105)*r+67265.770927008700853)*r+45921.953931549871457)*r
      +13731.693765509461125)*r+1971.5909503065514427)*r+133.14166789178437745)*r+3.387132872796366608)
      /(((((((5226.495278852545925*r+28729.085735721942674)*r+39307.89580009271061)*r+21213.794301586595867)*r
      +5394.1960214247511077)*r+687.1870074920579083)*r+42.313330701600911252)*r+1);
  }
  let r=q<0?p:1-p;
  r=Math.sqrt(-Math.log(r));
  let value:number;
  if(r<=5){
    r-=1.6;
    value=(((((((7.7454501427834140764e-4*r+0.0227238449892691845833)*r+0.24178072517745061177)*r+1.27045825245236838258)*r
      +3.64784832476320460504)*r+5.7694972214606914055)*r+4.6303378461565452959)*r+1.42343711074968357734)
      /(((((((1.05075007164441684324e-9*r+5.475938084995344946e-4)*r+0.0151986665636164571966)*r+0.14810397642748007459)*r
      +0.68976733498510000455)*r+1.6763848301838038494)*r+2.05319162663775882187)*r+1);
  }else{
    r-=5;
    value=(((((((2.01033439929228813265e-7*r+2.71155556874348757815e-5)*r+0.0012426609473880784386)*r+0.026532189526576123093)*r
      +0.29656057182850489123)*r+1.7848265399172913358)*r+5.4637849111641143699)*r+6.6579046435011037772)
      /(((((((2.04426310338993978564e-15*r+1.4215117583164458887e-7)*r+1.8463183175100546818e-5)*r+7.868691311456132591e-4)*r
      +0.0148753612908506148525)*r+0.13692988092273580531)*r+0.59983220655588793769)*r+1);
  }
  return q<0?-value:value;
}

export type SampleSizeKind='survey'|'two-groups'|'case-control';
export const SAMPLE_SIZE_WORDS:Record<SampleSizeKind,string>={
  'survey':'A survey’s proportion','two-groups':'Two groups compared','case-control':'Cases and controls'};

/** What is typed, in the units it is typed in: percentages as percentages. */
export interface SurveyInputs {population:number; expectedPercent:number; marginPercent:number; designEffect:number; clusters:number; confidencePercent:number}
export interface TwoGroupInputs {confidencePercent:number; powerPercent:number;
  /** Of the second group for each of the first: unexposed per exposed, or controls per case. */ ratio:number;
  /** The outcome among the unexposed, or the exposure among controls. */ baselinePercent:number;
  /** The effect to detect, as the practitioner states it. */ effect:{kind:'odds ratio'|'risk ratio'|'percent';value:number}}
export type SampleSizeParams={kind:'survey';inputs:SurveyInputs}|{kind:'two-groups'|'case-control';inputs:TwoGroupInputs};

export interface SurveyResult {kind:'survey'; perCluster:number; total:number; uncorrected:number; z:number;
  /** The design effect asked for more people than the population holds. */
  beyondPopulation?:true}
export interface MethodRow {method:'Kelsey'|'Fleiss'|'Fleiss with continuity correction'; first:number; second:number; total:number}
export interface TwoGroupResult {kind:'two-groups'|'case-control'; p1:number; p0:number; oddsRatio:number; riskRatio:number; methods:MethodRow[]}
export type SampleSizeResult=SurveyResult|TwoGroupResult;

const within=(v:number,lo:number,hi:number)=>Number.isFinite(v)&&v>lo&&v<hi;

/** A survey's sample, or why there is none. */
export function surveySampleSize(i:SurveyInputs):SurveyResult{
  if(!(Number.isInteger(i.population)&&i.population>0))throw new Error('State the population as a whole number above 0.');
  if(!within(i.expectedPercent,0,100))throw new Error('State the expected frequency as a percentage above 0 and below 100.');
  if(!(Number.isFinite(i.marginPercent)&&i.marginPercent>0))throw new Error('State the margin of error as a percentage above 0.');
  if(!(Number.isFinite(i.designEffect)&&i.designEffect>0))throw new Error('State the design effect as a number above 0: 1 for a simple random sample.');
  if(!(Number.isInteger(i.clusters)&&i.clusters>=1))throw new Error('State the number of clusters as a whole number, 1 or more.');
  if(!within(i.confidencePercent,0,100))throw new Error('State the confidence level as a percentage above 0 and below 100.');
  const z=normalQuantile(1-(1-i.confidencePercent/100)/2);
  const uncorrected=z*z*i.expectedPercent*(100-i.expectedPercent)/(i.marginPercent*i.marginPercent);
  const corrected=uncorrected/(1+uncorrected/i.population);
  // ROUNDED UP ONCE, AT THE END: rounding the corrected size to the nearest first, as the program these formulas came
  // from does, can give one fewer than the margin needs (164.21 at 80% became 164).
  const perCluster=Math.ceil(i.designEffect*corrected/i.clusters);
  const total=perCluster*i.clusters;
  // MORE THAN THE POPULATION HOLDS IS A FINDING, NOT A SAMPLE (PR #60 review, 2026-12-16): the finite population
  // correction is applied before the design effect multiplies, so 300 people can be asked for 337. Said, not capped:
  // what to do about it -- a census, fewer clusters, a wider margin -- is the practitioner's to decide.
  return {kind:'survey',perCluster,total,uncorrected,z,...(total>i.population?{beyondPopulation:true as const}:{})};
}

/** Two proportions, compared, by the three methods. */
export function twoGroupSampleSize(kind:'two-groups'|'case-control',i:TwoGroupInputs):TwoGroupResult{
  if(!within(i.confidencePercent,0,100))throw new Error('State the confidence level as a percentage above 0 and below 100.');
  if(!within(i.powerPercent,0,100))throw new Error('State the power as a percentage above 0 and below 100.');
  if(!(Number.isFinite(i.ratio)&&i.ratio>0))throw new Error(kind==='case-control'?'State how many controls for each case, a number above 0.':'State how many unexposed for each exposed, a number above 0.');
  if(!within(i.baselinePercent,0,100))throw new Error(kind==='case-control'?'State the exposure among controls as a percentage above 0 and below 100.':'State the outcome among the unexposed as a percentage above 0 and below 100.');
  // A POWER THAT DETECTS NOTHING IS NOT A SMALLER STUDY (PR #60 review, 2026-12-16). z(alpha/2) + z(power) is 0 when
  // the power equals half the alpha -- confidence 80 with power 10 -- and Kelsey then asked for 0 subjects; below it
  // the sum is negative and (za + zb)² squares it back, so a weaker study read as a smaller one.
  const least=(100-i.confidencePercent)/2;
  if(i.powerPercent<=least)throw new Error(`A power of ${i.powerPercent}% at ${i.confidencePercent}% confidence `
    +`detects nothing a coin would not: state a power above ${least}%.`);
  const p0=i.baselinePercent/100,{kind:effect,value}=i.effect;
  // A CASE-CONTROL STUDY MEASURES EXPOSURE, NOT RISK: the ratio asked for here is between the exposed share of cases
  // and of controls, which is an odds ratio. Calling it a risk ratio wrote "To detect a risk ratio of 2 against 40% of
  // controls exposed" into Methods for a design that cannot estimate one (PR #60 review, 2026-12-16).
  if(kind==='case-control'&&effect==='risk ratio')
    throw new Error('A case-control study cannot detect a risk ratio: state an odds ratio, or the percentage of cases exposed.');
  if(!(Number.isFinite(value)&&value>0))throw new Error(`State the ${effect==='percent'?'percentage':effect} to detect, above 0.`);
  const p1=effect==='odds ratio'?p0*value/(1+p0*(value-1)):effect==='risk ratio'?p0*value:value/100;
  if(!within(p1,0,1))throw new Error(effect==='risk ratio'?`A risk ratio of ${value} over ${i.baselinePercent}% gives ${(p1*100).toFixed(1)}%, which is not a proportion.`
    :'State the percentage in the first group above 0 and below 100.');
  if(p1===p0)throw new Error('The two groups are the same: state an effect other than none.');
  const za=normalQuantile(1-(1-i.confidencePercent/100)/2),zb=normalQuantile(i.powerPercent/100),r=i.ratio;
  const pbar=(p1+r*p0)/(1+r),qbar=1-pbar,diff=p1-p0;
  const kelsey=(za+zb)**2*pbar*qbar*(r+1)/(r*diff*diff);
  const fleiss=(za*Math.sqrt((r+1)*pbar*qbar)+zb*Math.sqrt(r*p1*(1-p1)+p0*(1-p0)))**2/(r*diff*diff);
  const corrected=fleiss/4*(1+Math.sqrt(1+2*(r+1)/(fleiss*r*Math.abs(diff))))**2;
  const row=(method:MethodRow['method'],raw:number):MethodRow=>{const first=Math.ceil(raw),second=Math.ceil(raw*r);return {method,first,second,total:first+second};};
  return {kind,p1,p0,oddsRatio:p1*(1-p0)/(p0*(1-p1)),riskRatio:p1/p0,
    methods:[row('Kelsey',kelsey),row('Fleiss',fleiss),row('Fleiss with continuity correction',corrected)]};
}

export function sampleSize(params:SampleSizeParams):SampleSizeResult{
  return params.kind==='survey'?surveySampleSize(params.inputs):twoGroupSampleSize(params.kind,params.inputs);
}

/** WHICH CALCULATION A DESIGN IS OFFERED: a cohort compares two groups; a case-control study, cases and controls; a
 *  cross-sectional study either estimates one proportion or compares two. The others are offered none: an ecological
 *  study's units are groups already counted, a case series has no comparison group, and a diagnostic accuracy study's
 *  own calculation (for a sensitivity within a margin) is not built. */
export const SAMPLE_SIZES_FOR:Record<string,readonly SampleSizeKind[]>={
  'cohort':['two-groups'],'case-control':['case-control'],'cross-sectional':['survey','two-groups'],
  'ecological':[],'case-series':[],'diagnostic-accuracy':[]};

const pct=(v:number)=>`${Number(v.toFixed(4)).toLocaleString('en-US')}%`;
const n=(v:number)=>v.toLocaleString('en-US');
/** THE ASSUMPTIONS AND THE ANSWER IN ONE SENTENCE, for the Methods note and the receipt: never the number alone. */
export function sampleSizeSentence(params:SampleSizeParams,result:SampleSizeResult):string{
  if(params.kind==='survey'&&result.kind==='survey'){const i=params.inputs;
    return `A sample of ${n(result.total)} was planned`+(i.clusters>1?`, ${n(result.perCluster)} in each of ${n(i.clusters)} clusters`:'')
      +`, to estimate a proportion expected to be ${pct(i.expectedPercent)} within ${pct(i.marginPercent)} at ${pct(i.confidencePercent)} confidence, `
      +`in a population of ${n(i.population)}`+(i.designEffect!==1?`, with a design effect of ${i.designEffect}`:'')+'.';}
  if(params.kind!=='survey'&&result.kind!=='survey'){const i=params.inputs,cc=params.kind==='case-control';
    const [first,second]=cc?['cases','controls']:['exposed','unexposed'];
    const each=cc?`${i.ratio} control${i.ratio===1?'':'s'} for each case`:`${i.ratio} unexposed for each exposed`;
    const effect=i.effect.kind==='percent'?`${pct(i.effect.value)} ${cc?'of cases exposed':'among the exposed'}`:`${/^[aeiou]/.test(i.effect.kind)?'an':'a'} ${i.effect.kind} of ${i.effect.value}`;
    return `To detect ${effect} against ${pct(i.baselinePercent)} ${cc?'of controls exposed':'among the unexposed'}, with ${pct(i.powerPercent)} power `
      +`at ${pct(i.confidencePercent)} confidence (two-sided) and ${each}, the sample planned is `
      +result.methods.map(m=>`${n(m.first)} ${first} and ${n(m.second)} ${second} by ${m.method==='Kelsey'?'Kelsey et al.':m.method==='Fleiss'?'Fleiss':'Fleiss with a continuity correction'}`).join('; ')+'.';}
  return '';
}

/** A CALCULATION UNDER THE SAMPLING ANSWERED. A simple random or systematic sample has no design effect and no clusters,
 *  and a stratified one no clusters, whatever was typed: the typed numbers are kept, unchanged, for a change of answer.
 *  Cluster, multistage, convenience and an unanswered question leave the numbers as typed. */
export function underSampling(params:SampleSizeParams,sampling?:'simple'|'stratified'|'clustered'|'convenience'):SampleSizeParams{
  if(params.kind!=='survey')return params;
  if(sampling==='simple')return {kind:'survey',inputs:{...params.inputs,designEffect:1,clusters:1}};
  if(sampling==='stratified')return {kind:'survey',inputs:{...params.inputs,clusters:1}};
  return params;
}
