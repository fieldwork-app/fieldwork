/** `TABLES`: the analysis under a two-by-two, in the order a trained reader looks for it.
 *
 *  The application has drawn a 2x2 since 2026-10-26 -- Snow's houses with and without a cholera
 *  death, derived in the application and totalled -- and showed counts and margins and nothing
 *  else. This is the analysis, and the reason it could not wait is a measured misreading rather
 *  than a missing feature.
 *
 *  THE 8.40 PROBLEM, AND WHAT IT IS ACTUALLY ABOUT. The South London project shows a
 *  `rate_ratio` of 8.40 on houses; the risk ratio on PEOPLE, from Tables VIII and XII, is 5.35.
 *  The first draft of this file said the gap was rate-versus-risk. It is not, and the fixture for
 *  lab check 30 refuted it before this shipped: a risk ratio over the same houses is
 *  8.401853429780243, which is the rate ratio's value BIT FOR BIT. Deaths per house IS a risk
 *  when a house can hold at most one death, so the two are the same division. Only the intervals
 *  differ -- 6.8410 to 10.3189 from the Poisson form, 6.8450 to 10.3128 from Katz, which at two
 *  decimals reads 6.84 to 10.32 against 6.85 to 10.31.
 *
 *  So the 57% gap is the DENOMINATOR -- a house against a person -- and not the estimand. Which
 *  makes the hazard worse rather than milder. A reader who takes 8.40 for the risk ratio beside
 *  the houses table is RIGHT, and is thereby taught that the substitution is safe; the number
 *  that moves is the one nothing on the screen names, the subject being counted. The direction
 *  `recognisable-not-identical-an-epi-kernel-of-our-own` says training makes the misreading
 *  near-certain, and this is the mechanism: the layout shows the statistics and not the subject.
 *
 *  WHAT IT COMPUTES, by the standard methods each is named for: risk in each group,
 *  the risk ratio with a Katz log interval, the odds ratio with a Wald log interval, and the
 *  risk difference with an unpooled Wald interval. NOT the tests -- Pearson, Mantel-Haenszel,
 *  Yates, Fisher, mid-P. Those are a larger piece, and experiment 141's rule is that tests are
 *  not started to meet a date.
 *
 *  FOUR CELLS OUT OF A TABLE THAT MAY HOLD MORE. Snow's people-denominated table has THREE
 *  strata, because 16 of 32 sub-districts were supplied by both companies -- which is Snow's own
 *  confounding and the reason he went to the house level. So the exposed and unexposed groups are
 *  named by the practitioner rather than taken as the first two rows, and the stratum left out is
 *  reported. Naming it is the analysis; inferring it would be guessing which comparison was
 *  meant.
 *
 *  WHAT IT IS NOT. A contrast between two supplied populations, not a measured effect. Nothing
 *  here adjusts for anything the two groups did not share, and the interval describes sampling
 *  variation in these counts alone.
 */
import type {DataTable} from './data-table.js';
import type {EpiEstimate,IntervalLevel} from './epi-estimate.js';
import type {ConventionalLabelSource} from './epi-estimate.js';
import {estimateUnavailable,oddsRatio,quantileFor,riskDifference,riskRatio} from './epi-estimate.js';
import {kernel} from './kernel.js';
import {crudeOf,strataOf,stratifiedFigures,type Strata} from './two-by-two-strata.js';
import {matchedFigures,matchedPairsOf,type MatchedPairs} from './two-by-two-matched.js';
import type {RateTwoByTwoResult} from './two-by-two-rates.js';

/** The conventional name a classic two-by-two results panel prints for each of these quantities, transcribed from a
 *  panel that builds that table from literal strings. Read off source on 2026-10-26 on the practitioner's pointer, and
 *  therefore a DEDUCTION from a rendering, not a reading of the original program, which is why every estimate carries
 *  the source beside the label.
 *
 *  The panel heads its columns `Parameter | Estimate | 95% confidence interval` and prints, in
 *  this order: `Odds Ratio (cross product)`, `Odds Ratio (conditional MLE)`, `Risk Ratio (RR)`,
 *  `Risk Difference (RD%)`. Two of those have no counterpart here and that is worth stating
 *  rather than hiding: the conditional MLE odds ratio is not computed, and the tests it prints
 *  below that table -- `Chi-square - uncorrected`, `Chi-square - Mantel-Haenszel`, `Chi-square -
 *  corrected (Yates)`, `Mid-p exact`, `Fisher exact` -- are not built.
 *
 *  AND THE RISK DIFFERENCE IS NOT ON THE SAME SCALE. That panel's `RD%` is the proportion times
 *  one hundred; this result carries the proportion. Same quantity, different scale on screen, and
 *  Snow's 0.004093 reads there as 0.4093%. A recognisability difference rather than a
 *  disagreement, so it is said on the estimate instead of being silently reconciled. */
const RESULTS_PANEL:ConventionalLabelSource='results-panel';

export interface TwoByTwoRequest {
  /** The key column holding the exposure, and the two of its values being compared. */
  exposureColumn:string; exposed:string; unexposed:string;
  /** THE POPULATION'S VACCINE COVERAGE, a percentage, for Farrington's screening method (0.236): stated by the
   *  practitioner, since no table of cases holds it. Absent, no screening-method estimate. */
  populationCoverage?:number;
  /** The key column holding the outcome, and which of its values is the case. */
  outcomeColumn:string; caseValue:string; nonCaseValue:string;
  level:IntervalLevel;
  /** THE TABLE'S ROLE, declared and never inferred: each row is one subject, as in a line list, so
   *  a cell is how many rows agree. Absent, each row holds a count, as every saved workflow means.
   *  Experiment 161, step 2.
   *
   *  THE TWO READINGS DISAGREE ABOUT AN EMPTY CELL, which is why this cannot be guessed. In a table
   *  of totals a missing row means nobody counted it. In a line list everybody is present, so a
   *  combination nobody fell into is a true zero. */
  rowsAreSubjects?:boolean;
  /** THE RATE LAYOUT, declared and never inferred: the outcome column holds an event count under
   *  `caseValue` and the units at risk under this value, in place of cases and non-cases. Absent,
   *  the table is cases and non-cases, as every saved workflow means. See `two-by-two-rates.ts`. */
  unitsAtRiskValue?:string;
  /** A THIRD COLUMN, DECLARED (experiment 237, step 2): one table per value, and the Mantel-Haenszel figures across
   *  them. Absent, one table, as every saved workflow means. */
  stratumColumn?:string;
  /** THE MATCHED SETS, DECLARED (experiment 237, step 3): a line list, each set one case and one control. */
  matchColumn?:string;
}
export interface TwoByTwoCells {
  exposedCases:number; exposedNonCases:number;
  unexposedCases:number; unexposedNonCases:number;
}
export interface TwoByTwoResult {
  kind:'two-by-two';
  request:TwoByTwoRequest;
  cells:TwoByTwoCells;
  exposedTotal:number; unexposedTotal:number; caseTotal:number; nonCaseTotal:number; total:number;
  riskExposed:number|null; riskUnexposed:number|null;
  /** In the order a trained reader reads them. */
  estimates:EpiEstimate[];
  /** Values of the exposure column this table held and the request did not name. Reported
   *  because a stratum silently excluded from a comparison is the commonest way a 2x2 misleads. */
  strataLeftOut:string[];
  /** The same for the outcome column. A subject with an unrecorded outcome is in neither column. */
  outcomesLeftOut:string[];
  warnings:string[];
  /** HOW FAR THE CONTRAST COULD BE CHANCE (experiment 237, step 1): the tests a trained reader reads beside the table,
   *  in a results panel's order. Absent on a result saved before 0.211.0. */
  tests?:TwoByTwoTest[];
  /** The strata and the count of those informative, where a stratum column is named. */
  strata?:Strata&{informative:number};
  /** The pairs, where matched sets are named. */
  matched?:MatchedPairs;
  /** Each cell's count were exposure and outcome unrelated, in a, b, c, d order: what the chi-squares lean on. */
  expected?:[number,number,number,number];
  /** How a run read this table. `design` null means none was connected, so the measures carry
   *  neutral names. `rowProportion` null means a/(a+b) is no quantity under that design, so no
   *  surface may call it one. Absent only where `computeTwoByTwo` is called directly. */
  reading?:{design:string|null; rowProportion:string|null; withheld:string[]; notEstimable:string[]};
  /** The share of cases exposed, and the fractions the reported ratio gives (fepi-2). Set by a run after the design is
   *  read; absent on a result saved before 0.236. */
  impact?:import('./two-by-two-impact.js').TwoByTwoImpact;
  /** Ordered levels and the chi-square for trend, where scores are declared (fepi-2). */
  trend?:import('./two-by-two-impact.js').TwoByTwoTrend;
  /** UNDER A SURVEY'S DESIGN (data-2), where Describe columns… declared one: each group's weighted risk and the design;
   *  the measures are among `estimates`, beside the unweighted ones. Or why none is estimated. */
  survey?:import('./two-by-two-survey.js').TwoByTwoSurvey;
  surveyNotEstimated?:string;
}

/** ONE TEST, its statistic where it has one and each p value the method gives. A p value says how often counts this
 *  far from no association would arise by chance were there none; it is reported beside the estimates, never instead of
 *  them, and nothing calls it significant. */
export interface TwoByTwoTest {
  name:string;
  /** The chi-square, or null for an exact test, which has none. */
  statistic:number|null;
  oneTailed:number|null; twoTailed:number|null;
  method:string;
  conventionalLabel:string; conventionalLabelSource:ConventionalLabelSource;
  /** Why it has no value, where it has none. */
  unavailable:string|null;
}

/** THE TESTS OF ONE TABLE, from the kernel (experiment 237, step 1). Pearson's, the Mantel-Haenszel and Yates'
 *  chi-squares each with the p of a chi-square on one degree of freedom; Fisher's exact test one- and two-tailed; the
 *  mid-P exact test one-tailed, as the kernel computes it. Every chi-square divides by the four margins, so where no
 *  subject is a case, or none is not, none of them has a value; the exact tests then have nothing to vary either. */
/** WHERE THE EXACT COMPUTATIONS CAN COUNT (Copilot's review of PR #16): they step through whole numbers one at a time,
 *  and past 2^53 - 1 adding one no longer changes a double, so (1e16, 1, 1, 1) looped for ever and froze the page. A
 *  reason where a count or a margin is past that range, null where every one is within it. */
export function beyondExactRange(a:number,b:number,c:number,d:number):string|null{
  return [a,b,c,d,a+b,c+d,a+c,b+d,a+b+c+d].every(Number.isSafeInteger)?null
    :`A count or margin here is past ${Number.MAX_SAFE_INTEGER.toLocaleString('en-US')}, the largest whole number the exact computation counts one by one, so it is not run.`;
}
export function twoByTwoTests(a:number,b:number,c:number,d:number,caseValue:string,nonCaseValue:string,exactTests=true):TwoByTwoTest[]{
  const label=(conventionalLabel:string)=>({conventionalLabel,conventionalLabelSource:RESULTS_PANEL});
  const empty=!(a+c)?`No subject is "${caseValue}"`:!(b+d)?`No subject is "${nonCaseValue}"`:null;
  const chi=(name:string,method:string,conventional:string,value:number):TwoByTwoTest=>empty
    ?{name,statistic:null,oneTailed:null,twoTailed:null,method,...label(conventional),
      unavailable:`${empty}, so a margin is zero and the chi-square has no value.`}
    :{name,statistic:value,oneTailed:null,twoTailed:kernel.chi_square_p_value(value),method,...label(conventional),unavailable:null};
  const beyond=beyondExactRange(a,b,c,d);
  const exact=(name:string,method:string,conventional:string,one:number,two:number|null):TwoByTwoTest=>beyond
    ?{name,statistic:null,oneTailed:null,twoTailed:null,method,...label(conventional),unavailable:beyond}
    :empty
    ?{name,statistic:null,oneTailed:null,twoTailed:null,method,...label(conventional),
      unavailable:`${empty}, so every table with these margins is this one and there is nothing to test.`}
    :!Number.isFinite(one)||(two!==null&&!Number.isFinite(two))
      ?{name,statistic:null,oneTailed:null,twoTailed:null,method,...label(conventional),
        unavailable:'More than 100,000 tables share these margins, more than the exact test enumerates.'}
    :{name,statistic:null,oneTailed:one,twoTailed:two,method,...label(conventional),unavailable:null};
  return [
    chi('chi-square, uncorrected','Pearson chi-square','Chi-square - uncorrected',kernel.pearson_chi_square(a,b,c,d)),
    chi('chi-square, Mantel-Haenszel','Mantel-Haenszel chi-square','Chi-square - Mantel-Haenszel',kernel.mantel_haenszel_chi_square(a,b,c,d)),
    chi('chi-square, corrected','Yates corrected chi-square','Chi-square - corrected (Yates)',kernel.yates_chi_square(a,b,c,d)),
    // NOT CALLED AT ALL past the safe range: the kernel would not return. Left out where the caller shows none.
    ...(exactTests?[
    exact('mid-P exact','mid-P exact','Mid-p exact',beyond?Number.NaN:kernel.mid_p_exact_one_tailed(a,b,c,d),null),
    exact('Fisher exact','Fisher exact','Fisher exact',beyond?Number.NaN:kernel.fisher_exact_one_tailed(a,b,c,d),
      beyond?null:kernel.fisher_exact_two_tailed(a,b,c,d))]:[]),
  ];
}

/** Below this many cases the normal approximations are doing most of the work. Reported, never
 *  a refusal: the same threshold and the same choice as `rate_ratio`'s SMALL_COUNT. */
export const SMALL_CELL=5;

/** One cell's value, refused where it is missing, repeated, empty, negative or, for a count, fractional.
 *  `units` is the rate layout's units at risk, which may be person-time and so need not be whole. */
export const cellOf=(table:DataTable,request:TwoByTwoRequest,exposure:string,outcome:string,
  kind:'count'|'units'='count'):number=>{
  const matching=table.rows.filter(row=>row.key[request.exposureColumn]===exposure
    &&row.key[request.outcomeColumn]===outcome);
  if(request.rowsAreSubjects)return matching.length;
  if(!matching.length)
    throw new Error(`This table has no row for ${request.exposureColumn} "${exposure}" with `
      +`${request.outcomeColumn} "${outcome}". A two-by-two needs all four cells, and a missing `
      +'cell is not a zero: nobody counted it.');
  if(matching.length>1)
    throw new Error(`This table has ${matching.length} rows for ${request.exposureColumn} `
      +`"${exposure}" with ${request.outcomeColumn} "${outcome}", so the cell is not one number. `
      +'Total the table within those two columns first.');
  const value=matching[0].value;
  if(value===null)
    throw new Error(`The cell for ${request.exposureColumn} "${exposure}" with `
      +`${request.outcomeColumn} "${outcome}" is empty. An empty cell is unknown, not zero, and a `
      +'two-by-two computed as though it were zero would understate that group.');
  if(value<0)throw new Error(`The cell for "${exposure}" with "${outcome}" is ${value}. `
    +'A count cannot be negative, so this table is not counts of anything.');
  if(kind==='count'&&!Number.isInteger(value))
    throw new Error(`The cell for "${exposure}" with "${outcome}" is ${value}, which is not a whole `
      +'number. A two-by-two counts subjects; a table of rates or percentages is a different thing '
      +'and these estimates would be meaningless on it.');
  return value;
};

/** THE FOUR CELLS ONLY, checked as a run checks them, and the strata or pairs they come from (Copilot's review of
 *  PR #16): the dialog's preview needs the cells, not the statistics, which took 3.8 s a redraw over 20 strata of
 *  8,000. The run takes its cells from here too, so the preview and the run cannot count them differently. */
export function twoByTwoCells(table:DataTable,request:TwoByTwoRequest):{cells:TwoByTwoCells;strata:Strata|null;paired:ReturnType<typeof matchedPairsOf>|null}{
  const {exposureColumn,outcomeColumn,exposed,unexposed,caseValue,nonCaseValue,level}=request;
  quantileFor(level);
  for(const [name,column] of [['exposure',exposureColumn],['outcome',outcomeColumn]] as const){
    if(!column.trim())throw new Error(`Name the column holding the ${name}.`);
    if(!table.keys.includes(column))
      throw new Error(`This table has no "${column}" column to read the ${name} from. `
        +`Its columns are ${table.keys.join(', ')}.`);
  }
  if(exposureColumn===outcomeColumn)
    throw new Error('The exposure and the outcome must be different columns. '
      +'A table cross-tabulated against itself has only its diagonal.');
  if(exposed===unexposed)
    throw new Error('The exposed and unexposed groups must be different values. '
      +'A group compared with itself gives a risk ratio of 1 by construction.');
  if(caseValue===nonCaseValue)
    throw new Error('The case and non-case values must be different.');

  // STRATIFIED, THE CRUDE TABLE IS THE STRATA ADDED UP, each stratum's cells read by the same cell rule.
  if(request.matchColumn&&!request.rowsAreSubjects)
    throw new Error('Matched pairs are read from a line list, one row per subject. Tick "Each row is one subject".');
  if(request.matchColumn&&request.stratumColumn)
    throw new Error('Name matched sets or strata, not both: the matching is already the strata, one per pair.');
  const strata=request.stratumColumn?strataOf(table,request.stratumColumn,request,(sub,e,o)=>cellOf(sub,request,e,o)):null;
  // MATCHED, THE CRUDE TABLE IS THE SUBJECTS OF THE PAIRS COUNTED.
  const paired=request.matchColumn?matchedPairsOf(table,request.matchColumn,request):null;
  const cells=paired?paired.cells:strata?crudeOf(strata):{
    exposedCases:cellOf(table,request,exposed,caseValue),
    exposedNonCases:cellOf(table,request,exposed,nonCaseValue),
    unexposedCases:cellOf(table,request,unexposed,caseValue),
    unexposedNonCases:cellOf(table,request,unexposed,nonCaseValue)};
  return {cells,strata,paired};
}

/** WHAT A CALLER WILL SHOW (Copilot's review of PR #16): the several-exposure table shows each exposure's first estimate
 *  only, and enumerating every table with its margins for Fisher's and mid-P tests and the conditional MLE, once per
 *  exposure, blocked the page on long line lists for figures nobody saw. `exact: false` leaves those three out; every
 *  other figure is computed as it is for one exposure. */
export interface TwoByTwoOptions {exact?:boolean}
export function computeTwoByTwo(table:DataTable,request:TwoByTwoRequest,options:TwoByTwoOptions={}):TwoByTwoResult {
  const exact=options.exact??true;
  const {exposureColumn,outcomeColumn,exposed,unexposed,caseValue,nonCaseValue,level}=request;
  const {cells,strata,paired}=twoByTwoCells(table,request);
  const {exposedCases:a,exposedNonCases:b,unexposedCases:c,unexposedNonCases:d}=cells;
  const exposedTotal=a+b,unexposedTotal=c+d;
  // A GROUP WITH NOBODY IN IT, said without naming a risk, which a case-control study has none of; and where the
  // exposure column is empty in every row, that is what is said (Salmonella's andobst2 and three more, 2026-11-15).
  const emptyGroup=(group:string,role:string)=>{
    const held=table.rows.some(row=>String(row.key[exposureColumn]??'').trim()!=='');
    return held?`No subject is "${group}" in ${exposureColumn}, so the ${role} group is empty and there is nothing to compare.`
      :`${exposureColumn} is empty in every row, so neither group has anyone in it and there is nothing to compare.`;};
  if(!exposedTotal)throw new Error(emptyGroup(exposed,'exposed'));
  if(!unexposedTotal)throw new Error(emptyGroup(unexposed,'unexposed'));

  const riskExposed=a/exposedTotal,riskUnexposed=c/unexposedTotal;
  const estimates:EpiEstimate[]=[];

  // THE RISK RATIO. Katz: the standard error of ln(RR) is sqrt(1/a - 1/(a+b) + 1/c - 1/(c+d)),
  // which is not the rate ratio's sqrt(1/a + 1/c) -- a risk has its denominator in both terms
  // because the numerator is part of it. The two forms differ by terms of order 1/n, so on a
  // rare outcome the BOUNDS stay close while the point estimates coincide exactly: Snow's houses
  // give 6.8450 to 10.3128 here against 6.8410 to 10.3189 there. That closeness is a fact about
  // his data and not a licence -- make the outcome common and the two part company.
  const RISK_RATIO='risk ratio',KATZ='Katz log',RISK_RATIO_LABEL='Risk Ratio (RR)';
  if(!c)estimates.push(estimateUnavailable(RISK_RATIO,level,KATZ,
    `"${unexposed}" has 0 ${caseValue}, so its risk is zero and the ratio has no value. `
    +'Adding half a case to every cell would make one, but that is an assumption rather than '
    +'a measurement.',RISK_RATIO_LABEL,RESULTS_PANEL));
  else if(!a)estimates.push(estimateUnavailable(RISK_RATIO,level,KATZ,
    `"${exposed}" has 0 ${caseValue}, so the ratio is 0 and its log interval is undefined.`,
    RISK_RATIO_LABEL,RESULTS_PANEL));
  else {
    estimates.push({name:RISK_RATIO,...riskRatio(a,b,c,d,level),level,
      method:KATZ,conventionalLabel:RISK_RATIO_LABEL,conventionalLabelSource:RESULTS_PANEL,
      unavailable:null,
      // THE SUBJECT, not the estimand. What makes this incomparable with another ratio on this
      // canvas is what it counts, which is the thing the taught layout does not show.
      notes:[`A risk per ${table.unit?.trim()||'subject as this table counts them'}. `
        +'A ratio computed over a different subject -- a house rather than a person -- is a '
        +'different quantity even when the arithmetic looks the same.']});
  }

  // THE ODDS RATIO, Wald on the log scale. Every cell appears in the standard error, which is why
  // a single empty cell takes it out and leaves the risk ratio standing.
  // `(cross product)` is the panel's own qualifier and is kept: it distinguishes this ad/bc odds
  // ratio from the `Odds Ratio (conditional MLE)` printed beside it, which is a different
  // estimator, computed below since 0.211.0. Dropping the qualifier would make this label claim both.
  const ODDS_RATIO='odds ratio',WALD_LOG='Wald log',
    ODDS_RATIO_LABEL='Odds Ratio (cross product)';
  const empty=[[a,`${exposed} ${caseValue}`],[b,`${exposed} ${nonCaseValue}`],
    [c,`${unexposed} ${caseValue}`],[d,`${unexposed} ${nonCaseValue}`]] as const;
  const zeroCells=empty.filter(([count])=>count===0).map(([,label])=>label);
  if(zeroCells.length)estimates.push(estimateUnavailable(ODDS_RATIO,level,WALD_LOG,
    `${zeroCells.join(' and ')} ${zeroCells.length===1?'is':'are'} zero. `
    +'The Wald interval takes the reciprocal of every cell, so a zero cell leaves it undefined.',
    ODDS_RATIO_LABEL,RESULTS_PANEL));
  else {
    estimates.push({name:ODDS_RATIO,...oddsRatio(a,b,c,d,level),level,
      method:WALD_LOG,conventionalLabel:ODDS_RATIO_LABEL,conventionalLabelSource:RESULTS_PANEL,
      unavailable:null,
      notes:[...(riskExposed<0.1&&riskUnexposed<0.1
        ?['Both risks are under 10%, so the odds ratio is close to the risk ratio here. '
          +'They are still different quantities.']
        :['The outcome is common in at least one group, so the odds ratio is further from '
          +'the risk ratio than textbook examples suggest.'])]});
  }

  // THE RISK DIFFERENCE, unpooled Wald, and symmetric: a difference is on the scale it was
  // measured on, so no log and no back-transformation.
  const difference=riskDifference(a,b,c,d,level);
  estimates.push({name:'risk difference',...difference,level,
    method:'Wald unpooled',conventionalLabel:'Risk Difference (RD%)',
    conventionalLabelSource:RESULTS_PANEL,unavailable:null,
    notes:['A difference of risks, on the same scale as the risks themselves. '
      +'Unpooled: each group contributes its own variance rather than a common one.',
      // The scale difference, said where the number is, because the label carries a % and this
      // value does not. A reader comparing the two screens must not read 0.004093 against 0.4093%
      // and conclude the implementations disagree.
      `A classic results panel prints this as a percentage under "Risk Difference (RD%)": `
      +`${(difference.value*100).toFixed(4)}% for the same figure. Same quantity, different scale.`]});

  // THE ODDS RATIO, CONDITIONAL MLE (experiment 237; the practitioner, 2026-12-01: the convention in the literature):
  // the odds ratio at which the expected a, given the four margins, is the observed a, under the noncentral
  // hypergeometric distribution. Twice, with Fisher's exact interval and with the mid-P one, as a results panel prints
  // them. A zero in b or c makes it infinite, so it has no value to print; a zero in a or d makes it zero.
  const CONDITIONAL='odds ratio, conditional MLE',CONDITIONAL_LABEL='Odds Ratio (conditional MLE)';
  const fraction=level/100;
  const beyond=beyondExactRange(a,b,c,d);
  const mle=!exact||beyond?Number.NaN:kernel.conditional_odds_ratio(a,b,c,d);
  if(exact)for(const [method,lower,upper] of [
    ['Fisher exact',kernel.conditional_odds_ratio_fisher_lower,kernel.conditional_odds_ratio_fisher_upper],
    ['mid-P exact',kernel.conditional_odds_ratio_mid_p_lower,kernel.conditional_odds_ratio_mid_p_upper]] as const){
    // NOT A NUMBER IS NOT INFINITY (Copilot's review of PR #16): the kernel gives NaN past what it enumerates, and
    // a=b=c=d=100,000, no cell zero, was called infinite.
    if(beyond){estimates.push(estimateUnavailable(CONDITIONAL,level,method,beyond,CONDITIONAL_LABEL,RESULTS_PANEL));continue;}
    if(Number.isNaN(mle)){
      // A ZERO OUTCOME MARGIN FIRST (Copilot's review of PR #16): with nobody of one outcome only one table has these
      // margins, and no odds ratio is estimable; the enumeration limit is another matter.
      const margin=!(a+c)?`No subject is "${caseValue}"`:!(b+d)?`No subject is "${nonCaseValue}"`:null;
      estimates.push(estimateUnavailable(CONDITIONAL,level,method,margin
        ?`${margin}, so only one table has these margins and no odds ratio is estimable.`
        :'More than 100,000 tables share these margins, more than the exact computation enumerates; the cross-product odds ratio above stands.',
        CONDITIONAL_LABEL,RESULTS_PANEL));
      continue;
    }
    if(!Number.isFinite(mle)){
      // NO VALUE TO PRINT, BUT A BOUND: the interval's lower end is finite and is carried as a number (lab check 55).
      const lo=lower(a,b,c,d,fraction);
      estimates.push({...estimateUnavailable(CONDITIONAL,level,method,
        `${!b?`${exposed} ${nonCaseValue}`:`${unexposed} ${caseValue}`} is zero, so the conditional MLE is infinite`
        +(Number.isFinite(lo)?`; its ${method} interval starts at ${lo.toLocaleString('en-US',{maximumFractionDigits:4})}.`:'.'),
        CONDITIONAL_LABEL,RESULTS_PANEL),lower:Number.isFinite(lo)?lo:null});
      continue;
    }
    const lo=lower(a,b,c,d,fraction),hi=upper(a,b,c,d,fraction);
    estimates.push({name:CONDITIONAL,value:mle,lower:Number.isFinite(lo)?lo:null,upper:Number.isFinite(hi)?hi:null,level,
      method,conventionalLabel:CONDITIONAL_LABEL,conventionalLabelSource:RESULTS_PANEL,unavailable:null,
      ...(Number.isFinite(lo)&&Number.isFinite(hi)?{}:{intervalUnavailable:Number.isFinite(hi)
        ?'The lower bound of its interval could not be computed.':'The upper bound of its interval is infinite.'}),
      notes:[`The ratio that makes the observed count of "${exposed}" ${caseValue} the expected one, given the table's `
        +'margins: an exact method, not the cross-product.'
        +(Number.isFinite(hi)?'':' The upper bound is infinite.')]});
  }

  const named=new Set([exposed,unexposed]);
  const strataLeftOut=[...new Set(table.rows.map(row=>row.key[exposureColumn]))]
    .filter(value=>value!==undefined&&!named.has(value));
  const namedOutcomes=new Set([caseValue,nonCaseValue]);
  const outcomesLeftOut=[...new Set(table.rows.map(row=>row.key[outcomeColumn]))]
    .filter(value=>value!==undefined&&!namedOutcomes.has(value));
  const warnings:string[]=[];
  if(request.rowsAreSubjects)warnings.push('Counted rows, one subject each. This cannot tell whether '
    +'a person appears on two rows.');
  if(outcomesLeftOut.length)warnings.push(
    `This table also holds ${outcomesLeftOut.map(v=>`"${v}"`).join(', ')} in `
    +`"${outcomeColumn}", left out of this comparison. Those subjects are in neither column.`);
  const small=empty.filter(([count])=>count<SMALL_CELL);
  if(small.length)warnings.push(
    `${small.map(([count,label])=>`${label} is ${count}`).join(', ')}. `
    +`Below about ${SMALL_CELL} the normal approximations above are doing most of the work; `
    +'read the counts, not only the bounds.');
  if(strataLeftOut.length)warnings.push(
    `This table also holds ${strataLeftOut.map(v=>`"${v}"`).join(', ')} in `
    +`"${exposureColumn}", left out of this comparison. Those subjects are in neither group, so `
    +'the totals below are of the two named groups and not of the table.');
  // THE TESTS, and what the chi-squares lean on: each cell's count were the two columns unrelated.
  const n=a+b+c+d;
  const expected:[number,number,number,number]=[exposedTotal*(a+c)/n,exposedTotal*(b+d)/n,unexposedTotal*(a+c)/n,unexposedTotal*(b+d)/n];
  const tests=twoByTwoTests(a,b,c,d,caseValue,nonCaseValue,exact);
  // ACROSS THE STRATA: the Mantel-Haenszel ratios after the crude ones, the stratified tests after the crude tests.
  const across=strata?stratifiedFigures(strata,level):null;
  if(across){estimates.push(...across.estimates);tests.push(...across.tests);}
  // OVER THE PAIRS: the matched odds ratio after the crude ones, McNemar's tests after the crude tests.
  if(paired){const m=matchedFigures(paired.matched,level);estimates.push(...m.estimates);tests.push(...m.tests);
    const out=Object.entries(paired.matched.excluded).filter(([,k])=>k);
    if(out.length)warnings.push(`Sets of ${paired.matched.column} left out: ${out.map(([why,k])=>`${k} with ${why}`).join('; ')}. `
      +'Only sets of one case and one control are pairs.');
    const u=paired.matched.unmatchedRows;
    if(u)warnings.push(`${u} ${u===1?'row names':'rows name'} no set in ${paired.matched.column}, and ${u===1?'is':'are'} in no pair.`);}
  if(strata?.unplaced)warnings.push(`${strata.unplaced} ${request.rowsAreSubjects?(strata.unplaced===1?'row has':'rows have'):(strata.unplaced===1?'count has':'counts have')} no value in "${strata.column}" `
    +`and ${strata.unplaced===1?'is':'are'} in no stratum, nor in the crude table above.`);
  const smallest=Math.min(...expected);
  if(a+c&&b+d&&smallest<SMALL_CELL)warnings.push(`The smallest expected count is ${smallest.toFixed(2)}, under `
    +`${SMALL_CELL}: the chi-squares rest on an approximation there, and Fisher's exact test does not.`);
  return {kind:'two-by-two',request,cells,exposedTotal,unexposedTotal,
    caseTotal:a+c,nonCaseTotal:b+d,total:exposedTotal+unexposedTotal,
    riskExposed,riskUnexposed,estimates,strataLeftOut,outcomesLeftOut,warnings,tests,expected,
    ...(strata&&across?{strata:{...strata,informative:across.informative}}:{}),...(paired?{matched:paired.matched}:{})};
}

/** The sentence a reader should be given, with both groups named and the estimand said out loud.
 *
 *  Named here rather than in the Inspector for the reason `rateRatioSentence` is: the figure, the
 *  table and the receipt cannot word the same finding three ways. */
export const twoByTwoSentence=(r:TwoByTwoResult):string=>{
  const {exposed,unexposed,caseValue}=r.request;
  const pct=(risk:number|null)=>risk===null?'none':`${(risk*100).toFixed(3)}%`;
  // THE FIRST MEASURE REPORTED LEADS, which is the risk ratio unless a design or a practitioner
  // removed it. A difference is printed finer than a ratio because it is usually far smaller.
  const lead=r.estimates[0];
  const said=lead?(lead.reportedAs??lead.name):'';
  const digits=/difference/.test(said)?4:2;
  const proportions=r.reading?.rowProportion===null?''
    :` ${pct(r.riskExposed)} ${caseValue} against ${pct(r.riskUnexposed)}`;
  const comma=proportions?',':'';
  return `${exposed} against ${unexposed}:`+proportions
    +(!lead?`${comma} with no measure reported under this design`
      :lead.value!==null
      ?`${comma} ${/^[aeiou]/.test(said)?'an':'a'} ${said} of ${lead.value.toFixed(digits)} `
        +`(${lead.level}% interval ${lead.lower!.toFixed(digits)} to ${lead.upper!.toFixed(digits)}, `
        +`${lead.method})`
      :`${comma} with no ${said}: ${lead.unavailable??''}`)
    +`, from ${r.exposedTotal.toLocaleString()} and ${r.unexposedTotal.toLocaleString()} subjects.`;
};

/** THE DESIGN ON THE RECEIPT, after the two-by-two's own facts: the columns declared, the method, the records left out,
 *  the strata of one cluster, and each group's weighted risk. The measures are among the receipt's estimates already. */
function twoByTwoSurveyFacts(survey:import('./two-by-two-survey.js').TwoByTwoSurvey,exposed:string,unexposed:string):string{
  const quote=(v:string)=>JSON.stringify(v),num=(v:number)=>`"${v}"^^xsd:double`;
  const {design}=survey;
  const group=(label:string,r:import('./two-by-two-survey.js').SurveyRisk|null)=>`;\n  fw:surveyGroup [ a fw:RateGroup; fw:groupLabel ${quote(label)}; `
    +(r===null?`fw:surveyRateUnavailable ${quote('No record of this group has a weight above 0.')} ]`
      :`fw:surveyRateValue ${num(r.risk)}; fw:surveyStandardError ${num(r.se)}; fw:surveyDegreesOfFreedom ${num(r.degreesOfFreedom)}`
        +(r.lower!==null&&r.upper!==null?`; fw:surveyIntervalLower ${num(r.lower)}; fw:surveyIntervalUpper ${num(r.upper)}`:'')
        +(r.designEffect!==null?`; fw:surveyDesignEffect ${num(r.designEffect)}`:'')+`; fw:surveyIntervalMethod "Korn and Graubard" ]`);
  return (design.weight?`;\n  fw:surveyWeightField ${quote(design.weight)}`:'')
    +(design.stratum?`;\n  fw:surveyStratumField ${quote(design.stratum)}`:'')
    +(design.cluster?`;\n  fw:surveyClusterField ${quote(design.cluster)}`:'')
    +`;\n  fw:surveyVarianceMethod "Taylor linearization, clusters with replacement, no finite population correction"`
    +`;\n  fw:surveyRecordsLeftOut "${survey.leftOut}"^^xsd:integer;\n  fw:surveyLonelyStratumCount "${survey.lonely.length}"^^xsd:integer`
    +group(exposed,survey.exposed)+group(unexposed,survey.unexposed);
}

export function twoByTwoReceipt(node:{id:string},result:TwoByTwoResult,runId:string,
  sourceNodeId:string){
  const entity=`<urn:fieldwork:run:${runId}:output:${node.id}>`;
  const quote=(v:string)=>JSON.stringify(v);
  const num=(v:number)=>`"${v}"^^xsd:double`;
  const {cells,request}=result;
  const estimateFacts=result.estimates.map(estimate=>
    `${entity} fw:estimate [ a fw:EpiEstimate; fw:estimateName ${quote(estimate.reportedAs??estimate.name)}; `
    +`fw:intervalMethod ${quote(estimate.method)}; `
    +`fw:intervalLevel "${estimate.level}"^^xsd:integer; `
    +(estimate.value===null
      ?`fw:estimateUnavailable ${quote(estimate.unavailable??'')}`
      :estimate.lower!==null&&estimate.upper!==null
        ?`fw:estimateValue ${num(estimate.value)}; fw:intervalLower ${num(estimate.lower)}; fw:intervalUpper ${num(estimate.upper)}`
          +(estimate.exactQuantile?`; fw:intervalZ ${num(1.96)}; fw:exactQuantileZ ${num(estimate.exactQuantile.z)}; `
            +`fw:exactQuantileLower ${num(estimate.exactQuantile.lower)}; fw:exactQuantileUpper ${num(estimate.exactQuantile.upper)}`:'')
        // A VALUE WITH AN INTERVAL NOT WHOLE: the bounds it has, and why (Copilot's review of PR #16).
        :`fw:estimateValue ${num(estimate.value)}`
          +(estimate.lower!==null?`; fw:intervalLower ${num(estimate.lower)}`:'')
          +(estimate.upper!==null?`; fw:intervalUpper ${num(estimate.upper)}`:'')
          +`; fw:intervalUnavailable ${quote(estimate.intervalUnavailable??'A bound of its interval was not computed.')}`)
    // Written even when null, so a receipt states that nobody has verified the label rather than
    // staying silent about a field the direction requires. See epi-estimate.ts.
    // THE SOURCE TRAVELS WITH THE LABEL, always. A receipt carrying `fw:conventionalLabel` and no
    // provenance would let a label deduced from a results panel be read as one verified against the
    // original program -- two different claims, and the distinction this pair of fields
    // exists to keep.
    +(estimate.conventionalLabel
      ?`; fw:conventionalLabel ${quote(estimate.conventionalLabel)}; `
        +`fw:conventionalLabelSource ${quote(estimate.conventionalLabelSource??'unstated')}; `
        +`fw:conventionalLabelStatus ${quote(estimate.conventionalLabelSource==='original-program'?'verified':'deduced')}`
      :'; fw:conventionalLabelStatus "unread"')+' ].').join('\n');
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${entity} a fw:TwoByTwo;\n`
    +`  prov:wasDerivedFrom <urn:fieldwork:run:${runId}:output:${sourceNodeId}>;\n`
    +`  fw:exposureAttribute ${quote(request.exposureColumn)};\n`
    +`  fw:exposedGroup ${quote(request.exposed)};\n`
    +`  fw:unexposedGroup ${quote(request.unexposed)};\n`
    +`  fw:outcomeAttribute ${quote(request.outcomeColumn)};\n`
    +`  fw:caseValue ${quote(request.caseValue)};\n`
    +`  fw:exposedCaseCount "${cells.exposedCases}"^^xsd:integer;\n`
    +`  fw:exposedNonCaseCount "${cells.exposedNonCases}"^^xsd:integer;\n`
    +`  fw:unexposedCaseCount "${cells.unexposedCases}"^^xsd:integer;\n`
    +`  fw:unexposedNonCaseCount "${cells.unexposedNonCases}"^^xsd:integer;\n`
    +`  fw:subjectCount "${result.total}"^^xsd:integer`
    +result.strataLeftOut.map(value=>`;\n  fw:stratumLeftOut ${quote(value)}`).join('')
    +(result.reading?.withheld??[]).map(name=>`;\n  fw:withheldEstimate ${quote(name)}`).join('')
    +(result.reading?.notEstimable??[]).map(name=>`;\n  fw:notEstimable ${quote(name)}`).join('')
    +(result.reading?.design===null?`;\n  fw:noDesignDeclared true`:'')
    +(result.expected?`;\n  fw:smallestExpectedCount ${num(Math.min(...result.expected))}`:'')
    +(result.strata?`;\n  fw:stratumAttribute ${quote(result.strata.column)};\n  fw:stratumCount "${result.strata.strata.length}"^^xsd:integer;\n`
      +`  fw:informativeStratumCount "${result.strata.informative}"^^xsd:integer`:'')
    +(result.impact?.casesExposed!=null?`;\n  fw:casesExposedProportion ${num(result.impact.casesExposed)}`:'')
    // THE COVERAGE STATED FOR THE SCREENING METHOD, and why it gave no estimate where it gave none (0.236).
    +(result.request.populationCoverage!==undefined?`;\n  fw:populationCoverage ${num(result.request.populationCoverage)}`:'')
    +(result.impact?.screeningUnavailable?`;\n  fw:screeningUnavailable ${quote(result.impact.screeningUnavailable)}`:'')
    // EACH MEASURE AS AN ESTIMATE: its interval's method and level always, and both bounds or why it has none (review of
    // PR #68: the shape held every fw:EpiEstimate to them, and these gave the level nowhere).
    +(result.impact?.measures??[]).map(m=>`;\n  fw:impactMeasure [ a fw:EpiEstimate; fw:estimateName ${quote(m.name)}; fw:estimateValue ${num(m.value)}; fw:formula ${quote(m.method)}`
      +`; fw:intervalMethod ${quote(m.intervalMethod)}; fw:intervalLevel "${request.level}"^^xsd:integer`
      +(m.lower!==null&&m.upper!==null?`; fw:intervalLower ${num(m.lower)}; fw:intervalUpper ${num(m.upper)}`
        :`; fw:intervalUnavailable ${quote(m.intervalUnavailable??'No interval is computed for this measure.')}`)+' ]').join('')
    +(result.trend?`;\n  fw:trendAttribute ${quote(result.trend.column)};\n  fw:trendLevelCount "${result.trend.levels.length}"^^xsd:integer`
      +(result.trend.chiSquare!==null?`;\n  fw:trendChiSquare ${num(result.trend.chiSquare)};\n  fw:trendPValue ${num(result.trend.p!)}`
        :`;\n  fw:trendUnavailable ${quote(result.trend.unavailable??'')}`)
      +result.trend.levels.map(l=>`;\n  fw:trendLevel [ a fw:TrendLevel; fw:trendLevelValue ${quote(l.value)}; fw:trendScore ${num(l.score)}; fw:trendCaseCount "${l.cases}"^^xsd:integer; fw:trendNonCaseCount "${l.nonCases}"^^xsd:integer ]`).join(''):'')
    +(result.matched?`;\n  fw:matchedSetAttribute ${quote(result.matched.column)};\n`
      // OVER PAIRS, the pairs and the discordant ones; OVER SETS WITH MORE CONTROLS, the sets and their controls (item 28).
      +(result.matched.shape==='pairs'
        ?`  fw:matchedPairCount "${result.matched.included}"^^xsd:integer;\n`
          +`  fw:discordantPairCount "${result.matched.pairs.caseOnly+result.matched.pairs.controlOnly}"^^xsd:integer`
        :`  fw:matchedSetCount "${result.matched.included}"^^xsd:integer;\n`
          +`  fw:matchedControlCount "${Object.entries(result.matched.byControls).reduce((t,[k,v])=>t+Number(k)*v,0)}"^^xsd:integer`):'')
    +(result.survey?twoByTwoSurveyFacts(result.survey,request.exposed,request.unexposed):'')
    +(result.surveyNotEstimated?`;\n  fw:surveyNotEstimated ${quote(result.surveyNotEstimated)}`:'')
    +`.\n`
    +estimateFacts+'\n'
    // THE TESTS, each with its method and the label a results panel prints for it (experiment 237, step 1).
    +(result.tests??[]).map(test=>`${entity} fw:test [ a fw:AssociationTest; fw:testName ${quote(test.name)}; `
      +`fw:testMethod ${quote(test.method)}; `
      +(test.unavailable?`fw:testUnavailable ${quote(test.unavailable)}`
        :[test.statistic===null?'':`fw:testStatistic ${num(test.statistic)}`,
          test.oneTailed===null?'':`fw:pValueOneTailed ${num(test.oneTailed)}`,
          test.twoTailed===null?'':`fw:pValueTwoTailed ${num(test.twoTailed)}`].filter(Boolean).join('; '))
      +`; fw:conventionalLabel ${quote(test.conventionalLabel)}; fw:conventionalLabelSource ${quote(test.conventionalLabelSource)}; `
      +`fw:conventionalLabelStatus "deduced" ].`).join('\n')+((result.tests??[]).length?'\n':'');
  return {nodeId:node.id,kind:'computation' as const,facts,rules:'',input:facts,conclusions:[],
    method:twoByTwoSentence(result)
      +' Each estimate names its interval method, and the conventional label a classic results panel'
      +' prints for the same quantity, read from that panel rather than from the original program.'
      +' No agreement with another program is claimed: the labels are a deduction from a rendering,'
      +' and the numbers are standard methods named honestly.'
      +((result.tests??[]).length?' Its tests, chi-square and exact, are each named by method beside the estimates.':'')
      +' A contrast between two groups as they were supplied, not a measured effect: nothing'
      +' here adjusts for anything the two groups did not share.'
      +result.warnings.map(warning=>` ${warning}`).join('')};
}

/** THE COMPLETE TWO-BY-TWO: the four cells in their letters, every margin, and the total.
 *
 *  The practitioner, 2026-10-31, on the figure the node published: *"This 2x2 table claims it has
 *  the risk ratio but it does not"*, and then: *"The margin totals are also missing ... The
 *  rationale for labeling each cell A, B, C, D, totals A+C, etc. is because the equations map
 *  these labels, and in fact should come as a unit. You see the complete 2x2 table, the equations
 *  and the value substitutions, that makes for a very clear process in the Methods."*
 *
 *  WHAT WAS WRONG. `core.ts` published four bare counts and carried this whole result along on
 *  the value, where nothing read it: `caseTotal`, `nonCaseTotal` and `total` reached no surface at
 *  all, and `riskExposed`/`riskUnexposed` reached none either. The machined note meanwhile names
 *  $a$, $b$, $c$ and $d$ and writes every formula in $a+b$ and $c+d$ -- and justified doing so by
 *  saying the letters were "prose about the letters rather than a second rendering of the table
 *  the node already draws". The table the node already drew had no letters and no margins, so the
 *  formulas pointed at nothing a reader could see.
 *
 *  THE LETTERS ARE THE JOIN, which is the practitioner's point and the reason this is one
 *  structure rather than two. $\mathrm{RR} = (a/(a+b)) / (c/(c+d))$ is checkable by eye only when
 *  $a$ and $a+b$ are both on the figure. An FETP-trained reader is taught the letters; the
 *  equations are written in them; the table has to carry them or the notation is decoration.
 *
 *  A MARGIN IS DERIVED AND IS NOT A CELL. Each one carries the expression it was computed from
 *  rather than a bare number, so a total cannot be read as a fifth observed count -- the same
 *  distinction `cellOf` enforces when it refuses to treat an empty cell as a zero. `total` is
 *  the two named groups and not the source table, which is what `strataLeftOut` warns about and
 *  what this makes checkable: South London's N is 186,787 against a table of 486,936.
 *
 *  Pure, and stating no markup: the result tab, Quick Look and the write-up's figure all draw
 *  from this, and a second arrangement of the same numbers is how two surfaces come to disagree.
 */
export interface TwoByTwoMargin {
  /** The margin in the letters the equations use: `a+b`, `a+c`, `N`. */
  expression:string;
  value:number;
}
export interface TwoByTwoGrid {
  exposureColumn:string; outcomeColumn:string;
  /** Exposed then unexposed, as the request named them. */
  rowLabels:[string,string];
  /** Case then non-case. */
  columnLabels:[string,string];
  /** In reading order: a, b on the first row; c, d on the second. */
  cells:[[{letter:string;value:number},{letter:string;value:number}],
         [{letter:string;value:number},{letter:string;value:number}]];
  rowTotals:[TwoByTwoMargin,TwoByTwoMargin];
  columnTotals:[TwoByTwoMargin,TwoByTwoMargin];
  total:TwoByTwoMargin;
}

export function twoByTwoGrid(result:TwoByTwoResult):TwoByTwoGrid{
  const {exposureColumn,outcomeColumn,exposed,unexposed,caseValue,nonCaseValue}=result.request;
  const c=result.cells;
  return {
    exposureColumn,outcomeColumn,
    rowLabels:[exposed,unexposed],
    columnLabels:[caseValue,nonCaseValue],
    cells:[[{letter:'a',value:c.exposedCases},{letter:'b',value:c.exposedNonCases}],
           [{letter:'c',value:c.unexposedCases},{letter:'d',value:c.unexposedNonCases}]],
    rowTotals:[{expression:'a+b',value:result.exposedTotal},
               {expression:'c+d',value:result.unexposedTotal}],
    columnTotals:[{expression:'a+c',value:result.caseTotal},
                  {expression:'b+d',value:result.nonCaseTotal}],
    total:{expression:'N',value:result.total},
  };
}

/** AN ESTIMATE AS A READER OF A JOURNAL MEETS IT: the value, its interval, and the method that
 *  produced the interval.
 *
 *  The practitioner, 2026-10-31: *"And confidence intervals are reported where needed. Certain
 *  journals will even require them."* They are computed already, at the level the step declares
 *  -- `INTERVAL_LEVELS` offers 90, 95 and 99 -- and until now they reached a reader only as
 *  typeset mathematics inside the Methods note. Nothing is estimated here that was not estimated
 *  before; this reports what `computeTwoByTwo` already returned.
 *
 *  AN ESTIMATE WITHOUT AN INTERVAL SAYS WHY, rather than printing a blank. `unavailable` carries
 *  the reason and `interval` is null, which are two different facts from an interval of zero
 *  width -- the distinction every other absence in this project is held to. */
export interface TwoByTwoEstimateRow {
  name:string;
  value:number|null;
  /** Null where there is none, in which case `unavailable` says why. */
  interval:{lower:number;upper:number;level:IntervalLevel}|null;
  method:string;
  /** Wilson's interval at the exact quantile, beside the method, where the interval is the kernel's Wilson. */
  exactQuantile?:{z:number;lower:number;upper:number};
  unavailable:string|null;
  /** The conventional name for the same quantity, where a source has been read for it. */
  conventionalLabel:string|null;
}

export const twoByTwoEstimateRows=(result:Pick<TwoByTwoResult,'estimates'>):TwoByTwoEstimateRow[]=>
  result.estimates.map(e=>({
    name:e.reportedAs??e.name,value:e.value,
    interval:e.lower===null||e.upper===null?null:{lower:e.lower,upper:e.upper,level:e.level},
    method:e.method,unavailable:e.unavailable??e.intervalUnavailable??null,conventionalLabel:e.conventionalLabel,
    ...(e.exactQuantile?{exactQuantile:e.exactQuantile}:{}),
  }));

/** THE RATE LAYOUT'S SENTENCE AND RECEIPT, here with the four-cell ones so the widget's receipts are written in one
 *  module. The layout itself is `two-by-two-rates.ts`. */
const rateFigure=(value:number):string=>value.toLocaleString('en-US');

/** The sentence a reader is given, with both groups and the units at risk named. One function, so the figure, the
 *  table and the receipt cannot word the same finding three ways. */
export const rateTwoByTwoSentence=(r:RateTwoByTwoResult):string=>{
  const {exposed,unexposed,caseValue,unitsAtRiskValue}=r.request;
  const lead=r.estimates[0];
  const said=lead?.reportedAs??lead?.name??'';
  const counts=`from ${rateFigure(r.cells.exposedEvents)} ${caseValue} in ${rateFigure(r.cells.exposedUnitsAtRisk)} `
    +`${unitsAtRiskValue} and ${rateFigure(r.cells.unexposedEvents)} in ${rateFigure(r.cells.unexposedUnitsAtRisk)}.`;
  return `${exposed} against ${unexposed}: `
    +(!lead?'no measure reported under this design, '
      :lead.value!==null
      ?`a ${said} of ${lead.value.toFixed(2)} (${lead.level}% interval ${lead.lower!.toFixed(2)} to `
        +`${lead.upper!.toFixed(2)}, ${lead.method}), `
      :`no ${said}: ${lead.unavailable??''} `)
    +counts;
};

export function rateTwoByTwoReceipt(node:{id:string},result:RateTwoByTwoResult,runId:string,sourceNodeId:string){
  const entity=`<urn:fieldwork:run:${runId}:output:${node.id}>`;
  const quote=(v:string)=>JSON.stringify(v);
  const num=(v:number)=>`"${v}"^^xsd:double`;
  const {cells,request}=result;
  const estimateFacts=result.estimates.map(estimate=>
    `${entity} fw:estimate [ a fw:EpiEstimate; fw:estimateName ${quote(estimate.reportedAs??estimate.name)}; `
    +`fw:intervalMethod ${quote(estimate.method)}; fw:intervalLevel "${estimate.level}"^^xsd:integer; `
    +(estimate.value===null
      ?`fw:estimateUnavailable ${quote(estimate.unavailable??'')}`
      :`fw:estimateValue ${num(estimate.value)}; fw:intervalLower ${num(estimate.lower!)}; `
        +`fw:intervalUpper ${num(estimate.upper!)}`)
    +'; fw:conventionalLabelStatus "unread" ].').join('\n');
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${entity} a fw:TwoByTwo;\n`
    +`  prov:wasDerivedFrom <urn:fieldwork:run:${runId}:output:${sourceNodeId}>;\n`
    +`  fw:exposureAttribute ${quote(request.exposureColumn)};\n`
    +`  fw:exposedGroup ${quote(request.exposed)};\n`
    +`  fw:unexposedGroup ${quote(request.unexposed)};\n`
    +`  fw:outcomeAttribute ${quote(request.outcomeColumn)};\n`
    +`  fw:caseValue ${quote(request.caseValue)};\n`
    +`  fw:unitsAtRiskValue ${quote(request.unitsAtRiskValue)};\n`
    +`  fw:exposedCaseCount "${cells.exposedEvents}"^^xsd:integer;\n`
    +`  fw:exposedUnitsAtRisk ${num(cells.exposedUnitsAtRisk)};\n`
    +`  fw:unexposedCaseCount "${cells.unexposedEvents}"^^xsd:integer;\n`
    +`  fw:unexposedUnitsAtRisk ${num(cells.unexposedUnitsAtRisk)}`
    +result.strataLeftOut.map(value=>`;\n  fw:stratumLeftOut ${quote(value)}`).join('')
    +(result.reading?.design===null?`;\n  fw:noDesignDeclared true`:'')
    +`.\n`+estimateFacts+'\n';
  return {nodeId:node.id,kind:'computation' as const,facts,rules:'',input:facts,conclusions:[],
    method:rateTwoByTwoSentence(result)
      +' The interval is a log-normal approximation and is not a p-value.'
      +' It treats the events as independent, which a transmitted disease is not: deaths that cluster are'
      +' over-dispersed, so an interval of this kind is narrower than the data warrants.'
      +' A contrast between two groups as they were supplied, not a measured effect: nothing here adjusts for'
      +' anything the two groups did not share.'
      +result.warnings.map(warning=>` ${warning}`).join('')};
}
