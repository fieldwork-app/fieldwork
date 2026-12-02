/** MATCHED PAIRS (experiment 237, step 3): a line list whose matched sets are named by a column, each set one case and
 *  one control. The pairs are counted by who was exposed: both, the case only, the control only, neither. Only the
 *  discordant pairs carry the comparison, so the matched odds ratio is the case-only pairs over the control-only ones,
 *  with its exact interval, and McNemar's test asks whether the two kinds are as common as chance would make them.
 *
 *  A set that is not one case and one control is left out and counted by its reason, never repaired: a set with two
 *  controls is a different design (1:2 matching), not a pair with an extra row. The arithmetic is the kernel's. */
import type {DataTable} from './data-table.js';
import type {EpiEstimate,IntervalLevel} from './epi-estimate.js';
import {estimateUnavailable} from './epi-estimate.js';
import {kernel} from './kernel.js';
import type {TwoByTwoCells,TwoByTwoTest} from './two-by-two.js';

export type PairExclusion='a missing value'|'a value not named'|'more than one control'|'not one case and one control';
export interface MatchedPairs {
  column:string;
  /** Pairs by exposure: both exposed, the case only, the control only, neither. */
  pairs:{both:number;caseOnly:number;controlOnly:number;neither:number};
  sets:number; included:number;
  /** Sets left out, by reason, and rows with no set named. */
  excluded:Record<PairExclusion,number>; unmatchedRows:number;
}

interface Named {exposureColumn:string;exposed:string;unexposed:string;outcomeColumn:string;caseValue:string;nonCaseValue:string}

export function matchedPairsOf(table:DataTable,column:string,n:Named):{matched:MatchedPairs;cells:TwoByTwoCells}{
  if(!table.keys.includes(column))
    throw new Error(`This table has no "${column}" column naming the matched sets. Its columns are ${table.keys.join(', ')}.`);
  if(column===n.exposureColumn||column===n.outcomeColumn)
    throw new Error('Name the matched sets by a third column: the exposure and the outcome are already the table\'s two sides.');
  const sets=new Map<string,DataTable['rows']>();let unmatchedRows=0;
  for(const row of table.rows){const set=String(row.key[column]??'').trim();
    if(!set){unmatchedRows++;continue;}(sets.get(set)??sets.set(set,[]).get(set)!).push(row);}
  const excluded:Record<PairExclusion,number>={'a missing value':0,'a value not named':0,'more than one control':0,'not one case and one control':0};
  const pairs={both:0,caseOnly:0,controlOnly:0,neither:0};
  const cells:TwoByTwoCells={exposedCases:0,exposedNonCases:0,unexposedCases:0,unexposedNonCases:0};
  for(const rows of sets.values()){
    const exposure=rows.map(r=>String(r.key[n.exposureColumn]??'').trim()),outcome=rows.map(r=>String(r.key[n.outcomeColumn]??'').trim());
    if([...exposure,...outcome].some(v=>!v)){excluded['a missing value']++;continue;}
    if(exposure.some(v=>v!==n.exposed&&v!==n.unexposed)||outcome.some(v=>v!==n.caseValue&&v!==n.nonCaseValue)){excluded['a value not named']++;continue;}
    const cases=outcome.filter(v=>v===n.caseValue).length,controls=outcome.length-cases;
    if(cases===1&&controls>1){excluded['more than one control']++;continue;}
    if(cases!==1||controls!==1){excluded['not one case and one control']++;continue;}
    const caseExposed=exposure[outcome.indexOf(n.caseValue)]===n.exposed,controlExposed=exposure[outcome.indexOf(n.nonCaseValue)]===n.exposed;
    if(caseExposed&&controlExposed)pairs.both++;else if(caseExposed)pairs.caseOnly++;else if(controlExposed)pairs.controlOnly++;else pairs.neither++;
    cells[caseExposed?'exposedCases':'unexposedCases']++;cells[controlExposed?'exposedNonCases':'unexposedNonCases']++;
  }
  const included=pairs.both+pairs.caseOnly+pairs.controlOnly+pairs.neither;
  if(!included)throw new Error(`No set in "${column}" is one case and one control, so there is no pair to compare.`);
  return {matched:{column,pairs,sets:sets.size,included,excluded,unmatchedRows},cells};
}

const LABELS='results-panel' as const;
/** THE MATCHED ODDS RATIO AND McNEMAR'S TESTS, from the discordant pairs. */
export function matchedFigures(m:MatchedPairs,level:IntervalLevel):{estimates:EpiEstimate[];tests:TwoByTwoTest[]}{
  const b=m.pairs.caseOnly,c=m.pairs.controlOnly;
  const NAME='odds ratio, matched pairs',METHOD='exact, discordant pairs',LABEL='Odds Ratio (matched pairs)';
  let estimate:EpiEstimate;
  if(!b&&!c)estimate=estimateUnavailable(NAME,level,METHOD,'No pair is discordant: in every pair the case and the control were both exposed or both not, so the pairs hold no comparison.',LABEL,LABELS);
  else if(!c){
    // THE BOUND IT HAS IS SAID (Copilot's review of PR #16): with 15 case-only pairs and none control-only, the exact
    // interval starts at 3.5867, and an estimate without a value showed nothing of it in Results or the receipt.
    const lo=level===95?kernel.matched_odds_ratio_exact_lower(b,c,0.95):Number.NaN;
    estimate={...estimateUnavailable(NAME,level,METHOD,`No pair has only the control exposed, so the matched odds ratio is infinite (${b} pairs have only the case exposed)`
      +(Number.isFinite(lo)?`; its exact 95% interval starts at ${lo.toLocaleString('en-US',{maximumFractionDigits:4})}.`
        :level===95?'.':`; its exact interval is computed at 95% only, and this table asks for ${level}%.`),LABEL,LABELS),
      lower:Number.isFinite(lo)?lo:null};
  }
  else{
    const lower=level===95?kernel.matched_odds_ratio_exact_lower(b,c,0.95):Number.NaN,upper=level===95?kernel.matched_odds_ratio_exact_upper(b,c,0.95):Number.NaN;
    const whole=Number.isFinite(lower)&&Number.isFinite(upper);
    estimate={name:NAME,value:b/c,lower:Number.isFinite(lower)?lower:null,upper:Number.isFinite(upper)?upper:null,level,method:METHOD,
      conventionalLabel:LABEL,conventionalLabelSource:LABELS,unavailable:null,
      ...(whole?{}:{intervalUnavailable:level===95
        ?'Its exact interval could not be computed: more discordant pairs than the exact computation reaches.'
        :`Its exact interval is computed at 95% only; this table asks for ${level}%.`}),
      notes:[`${b} pairs with only the case exposed over ${c} with only the control exposed; the ${m.pairs.both+m.pairs.neither} concordant pairs carry no comparison.`
        +(level===95?'':' Its exact interval is computed at 95% only.')]};
  }
  const test=(name:string,method:string,label:string,statistic:number|null,two:number):TwoByTwoTest=>
    !(b+c)?{name,statistic:null,oneTailed:null,twoTailed:null,method,conventionalLabel:label,conventionalLabelSource:LABELS,
      unavailable:'No pair is discordant, so there is nothing to test.'}
    // BEYOND THE KERNEL'S REACH (Copilot's review of PR #16): it computes nothing past 100,000 discordant pairs.
    :!Number.isFinite(two)||(statistic!==null&&!Number.isFinite(statistic))
      ?{name,statistic:null,oneTailed:null,twoTailed:null,method,conventionalLabel:label,conventionalLabelSource:LABELS,
        unavailable:`${(b+c).toLocaleString('en-US')} discordant pairs, more than the 100,000 this computation reaches.`}
    :{name,statistic,oneTailed:null,twoTailed:two,method,conventionalLabel:label,conventionalLabelSource:LABELS,unavailable:null};
  const u=kernel.matched_mcnemar_uncorrected(b,c),k=kernel.matched_mcnemar_corrected(b,c);
  const tests=[
    test('McNemar, uncorrected','McNemar','McNemar chi-square - uncorrected',u,kernel.chi_square_p_value(u)),
    test('McNemar, corrected','McNemar, corrected','McNemar chi-square - corrected',k,kernel.chi_square_p_value(k)),
    test('exact, matched pairs','exact binomial, discordant pairs','Exact two-sided p',null,kernel.matched_exact_two_sided(b,c)),
    test('mid-P exact, matched pairs','mid-P exact, discordant pairs','Mid-p exact two-sided',null,kernel.matched_exact_mid_p_two_sided(b,c))];
  return {estimates:[estimate],tests};
}
