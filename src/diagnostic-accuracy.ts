/** A TEST READ AGAINST A REFERENCE STANDARD (the practitioner, 2026-12-15: "when appropriate can we add sensitivity and
 *  specificity, PPV to 2x2 computation?").
 *
 *  Under a declared diagnostic accuracy design the two-by-two's rows are the test's result, positive then negative, and
 *  its columns the reference standard's, the condition present then absent. So a is a true positive, b a false
 *  positive, c a false negative and d a true negative:
 *
 *    sensitivity a/(a+c), specificity d/(b+d), positive predictive value a/(a+b), negative predictive value d/(c+d).
 *
 *  THE PREDICTIVE VALUES DEPEND ON HOW COMMON THE CONDITION IS, so they stand only where the table's prevalence is the
 *  population's: where people were enrolled as they came (consecutively, or at random). Where a number with the
 *  condition and a number without were chosen, the column totals are the study's choice, as a case-control study's
 *  are, and only sensitivity and specificity, proportions within each column, can be estimated.
 *
 *  Each is a proportion with the interval the kernel gives a frequency, as Rate's are: exact (Clopper-Pearson) below a
 *  denominator of 300, the Wilson score from 300, at 95%. At 90% or 99% the value is reported and the interval is not,
 *  and says so, as the matched odds ratio's exact interval does. */
import {kernel} from './kernel.js';
import type {EpiEstimate,IntervalLevel} from './epi-estimate.js';
import {RATE_EXACT_BELOW,exactQuantileOf} from './rate.js';
import type {TwoByTwoCells} from './two-by-two.js';

export const DIAGNOSTIC_MEASURES=['sensitivity','specificity','positive predictive value','negative predictive value'] as const;
export type DiagnosticMeasure=typeof DIAGNOSTIC_MEASURES[number];
/** The two that need the table's prevalence to be the population's. */
export const PREDICTIVE_VALUES:readonly string[]=['positive predictive value','negative predictive value'];

/** HOW PEOPLE CAME INTO A DIAGNOSTIC ACCURACY STUDY: as they came, so the prevalence stands, or chosen by their reference
 *  result, so it does not. Not stated is a third answer, and the predictive values are then not reported: the
 *  prevalence is not assumed to stand. */
export const ENROLMENTS=['consecutive','by-reference'] as const;
export type Enrolment=typeof ENROLMENTS[number];
export const ENROLMENT_WORDS:Record<Enrolment,string>={
  'consecutive':'as they came, consecutively or at random',
  'by-reference':'chosen by their reference result, a number with the condition and a number without'};
export const isEnrolment=(v:unknown):v is Enrolment=>typeof v==='string'&&(ENROLMENTS as readonly string[]).includes(v);
/** Whether the predictive values stand under this enrolment. */
export const predictiveValuesStand=(enrolment:unknown):boolean=>enrolment==='consecutive';
/** Why they are not reported, where they are not. */
export const predictiveValuesBecause=(enrolment:unknown):string=>enrolment==='by-reference'
  ?'People were chosen by their reference result, so the table\'s prevalence is the study\'s choice and the predictive '
    +'values, which depend on it, are not estimable. Sensitivity and specificity are proportions within each column and '
    +'stand.'
  :'How people were enrolled is not stated, so the table\'s prevalence is not known to be the population\'s and the '
    +'predictive values are not reported. State it in Study design.';

/** What each measure divides, in the letters the equations use. */
export const DIAGNOSTIC_FORMULA:Record<DiagnosticMeasure,{of:'a'|'d';over:'a+c'|'b+d'|'a+b'|'c+d';symbol:string}>={
  'sensitivity':{of:'a',over:'a+c',symbol:'Se'},
  'specificity':{of:'d',over:'b+d',symbol:'Sp'},
  'positive predictive value':{of:'a',over:'a+b',symbol:'PPV'},
  'negative predictive value':{of:'d',over:'c+d',symbol:'NPV'},
};
const NONE:Record<DiagnosticMeasure,string>={
  'sensitivity':'No one in the table has the condition by the reference standard, so there is no sensitivity.',
  'specificity':'No one in the table is free of the condition by the reference standard, so there is no specificity.',
  'positive predictive value':'No one in the table tested positive, so there is no positive predictive value.',
  'negative predictive value':'No one in the table tested negative, so there is no negative predictive value.',
};

/** The interval method for a denominator, as Rate words it. */
export const proportionIntervalMethod=(denominator:number)=>denominator<RATE_EXACT_BELOW?'exact (Clopper-Pearson)':'Wilson score';

/** The four measures of one table, in the order a reader of a diagnostic accuracy study reads them. */
export function diagnosticEstimates(cells:TwoByTwoCells,level:IntervalLevel):EpiEstimate[]{
  const letter={a:cells.exposedCases,b:cells.exposedNonCases,c:cells.unexposedCases,d:cells.unexposedNonCases};
  const total=(over:string)=>over.split('+').reduce((sum,l)=>sum+letter[l as keyof typeof letter],0);
  return DIAGNOSTIC_MEASURES.map(name=>{
    const {of,over}=DIAGNOSTIC_FORMULA[name],k=letter[of],n=total(over),method=proportionIntervalMethod(n);
    const base={name,level,method,conventionalLabel:null,conventionalLabelSource:null,notes:[]};
    if(!n)return {...base,value:null,lower:null,upper:null,unavailable:NONE[name]};
    if(level!==95)return {...base,value:k/n,lower:null,upper:null,unavailable:null,
      intervalUnavailable:`Its interval is computed at 95% only; this step is set to ${level}%.`};
    const exact=exactQuantileOf(k,n);
    return {...base,value:k/n,lower:kernel.frequency_ci_lower(k,n),upper:kernel.frequency_ci_upper(k,n),unavailable:null,
      ...(exact?{exactQuantile:exact}:{})};
  });
}
