/** MATCHED SETS (experiment 237, step 3; item 28, 0.237): a line list whose matched sets are named by a column, each set
 *  one case and one or more controls. Where every set is one case and one control, the pairs are counted by who was
 *  exposed -- both, the case only, the control only, neither -- and only the discordant pairs carry the comparison: the
 *  matched odds ratio is the case-only pairs over the control-only ones, with its exact interval, and McNemar's test
 *  asks whether the two kinds are as common as chance would make them.
 *
 *  WHERE A SET HOLDS MORE THAN ONE CONTROL (1:2 to 1:4 is routine field practice, `fepi-6`), each set is a stratum of its
 *  own and the figures are the Mantel-Haenszel odds ratio over the sets, its Robins-Breslow-Greenland interval and the
 *  Mantel-Haenszel chi-square; over pairs alone these are the pairs' own figures. Every control is kept: until 0.237 a
 *  1:2 set was left out, and with it most of a small investigation's data.
 *
 *  A set that is not one case with controls is left out and counted by its reason, never repaired. A set with more than
 *  one case needs the exact conditional likelihood over every way of choosing its cases, which is not computed here.
 *  The arithmetic is the kernel's. */
import type {DataTable} from './data-table.js';
import type {EpiEstimate,IntervalLevel} from './epi-estimate.js';
import {estimateUnavailable,quantileFor} from './epi-estimate.js';
import {kernel} from './kernel.js';
import type {TwoByTwoCells,TwoByTwoTest} from './two-by-two.js';

export type PairExclusion='a missing value'|'a value not named'|'no case'|'more than one case'|'no control';
/** Sets of one shape: how many controls, how many of them exposed, and whether the case was. */
export interface SetShape {controls:number;exposedControls:number;caseExposed:boolean;count:number}
export interface MatchedPairs {
  column:string;
  /** 'pairs' where every set included is one case and one control; 'sets' where any holds more controls. */
  shape:'pairs'|'sets';
  /** Pairs by exposure: both exposed, the case only, the control only, neither. Over the 1:1 sets only. */
  pairs:{both:number;caseOnly:number;controlOnly:number;neither:number};
  /** The sets included, counted by how many controls each holds. */
  byControls:Record<number,number>;
  /** The sets included, by shape, as the kernel reads them. */
  shapes:SetShape[];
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
  const excluded:Record<PairExclusion,number>={'a missing value':0,'a value not named':0,'no case':0,'more than one case':0,'no control':0};
  const pairs={both:0,caseOnly:0,controlOnly:0,neither:0};
  const byControls:Record<number,number>={};
  const shapes=new Map<string,SetShape>();
  const cells:TwoByTwoCells={exposedCases:0,exposedNonCases:0,unexposedCases:0,unexposedNonCases:0};
  for(const rows of sets.values()){
    const exposure=rows.map(r=>String(r.key[n.exposureColumn]??'').trim()),outcome=rows.map(r=>String(r.key[n.outcomeColumn]??'').trim());
    if([...exposure,...outcome].some(v=>!v)){excluded['a missing value']++;continue;}
    if(exposure.some(v=>v!==n.exposed&&v!==n.unexposed)||outcome.some(v=>v!==n.caseValue&&v!==n.nonCaseValue)){excluded['a value not named']++;continue;}
    const cases=outcome.filter(v=>v===n.caseValue).length,controls=outcome.length-cases;
    if(!cases){excluded['no case']++;continue;}
    if(cases>1){excluded['more than one case']++;continue;}
    if(!controls){excluded['no control']++;continue;}
    const at=outcome.indexOf(n.caseValue),caseExposed=exposure[at]===n.exposed;
    const exposedControls=exposure.filter((v,i)=>i!==at&&v===n.exposed).length;
    byControls[controls]=(byControls[controls]??0)+1;
    const key=`${controls}|${exposedControls}|${caseExposed?1:0}`;
    const shape=shapes.get(key)??shapes.set(key,{controls,exposedControls,caseExposed,count:0}).get(key)!;shape.count++;
    if(controls===1){const controlExposed=exposedControls===1;
      if(caseExposed&&controlExposed)pairs.both++;else if(caseExposed)pairs.caseOnly++;else if(controlExposed)pairs.controlOnly++;else pairs.neither++;}
    cells[caseExposed?'exposedCases':'unexposedCases']++;
    cells.exposedNonCases+=exposedControls;cells.unexposedNonCases+=controls-exposedControls;
  }
  const included=Object.values(byControls).reduce((t,k)=>t+k,0);
  if(!included)throw new Error(`No set in "${column}" is one case with one or more controls, so there is nothing to compare.`);
  const shape=Object.keys(byControls).every(k=>k==='1')?'pairs':'sets';
  return {matched:{column,shape,pairs,byControls,shapes:[...shapes.values()],sets:sets.size,included,excluded,unmatchedRows},cells};
}

const LABELS='results-panel' as const;
/** THE MATCHED ODDS RATIO AND McNEMAR'S TESTS, from the discordant pairs; over sets with more controls, the
 *  Mantel-Haenszel figures over the sets. */
export function matchedFigures(m:MatchedPairs,level:IntervalLevel):{estimates:EpiEstimate[];tests:TwoByTwoTest[]}{
  if(m.shape==='sets')return setFigures(m,level);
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
    // WHERE THE KERNEL GIVES NO VALUE (Copilot's review of PR #16): past 4,294,967,295 discordant pairs, the count it holds.
    :!Number.isFinite(two)||(statistic!==null&&!Number.isFinite(statistic))
      ?{name,statistic:null,oneTailed:null,twoTailed:null,method,conventionalLabel:label,conventionalLabelSource:LABELS,
        unavailable:`The exact computation gave no value for ${(b+c).toLocaleString('en-US')} discordant pairs.`}
    :{name,statistic,oneTailed:null,twoTailed:two,method,conventionalLabel:label,conventionalLabelSource:LABELS,unavailable:null};
  const u=kernel.matched_mcnemar_uncorrected(b,c),k=kernel.matched_mcnemar_corrected(b,c);
  const tests=[
    test('McNemar, uncorrected','McNemar','McNemar chi-square - uncorrected',u,kernel.chi_square_p_value(u)),
    test('McNemar, corrected','McNemar, corrected','McNemar chi-square - corrected',k,kernel.chi_square_p_value(k)),
    test('exact, matched pairs','exact binomial, discordant pairs','Exact two-sided p',null,kernel.matched_exact_two_sided(b,c)),
    test('mid-P exact, matched pairs','mid-P exact, discordant pairs','Mid-p exact two-sided',null,kernel.matched_exact_mid_p_two_sided(b,c))];
  return {estimates:[estimate],tests};
}

/** OVER SETS OF ONE CASE AND SEVERAL CONTROLS: each set a stratum, summed in the kernel as it is added. */
function setFigures(m:MatchedPairs,level:IntervalLevel):{estimates:EpiEstimate[];tests:TwoByTwoTest[]}{
  kernel.matched_sets_reset();
  for(const s of m.shapes)if(!kernel.matched_sets_add(s.controls,s.exposedControls,s.caseExposed?1:0,s.count))
    throw new Error(`A set of ${s.controls} controls was not accepted by the computation.`);
  const NAME='odds ratio, matched sets',METHOD='Mantel-Haenszel over the sets, Robins-Breslow-Greenland interval',LABEL='Odds Ratio (matched sets, MH)';
  const value=kernel.matched_sets_mh_odds_ratio(),z=quantileFor(level);
  const sizes=Object.entries(m.byControls).sort(([a],[b])=>+a-+b).map(([k,v])=>`${v} with ${k} ${+k===1?'control':'controls'}`).join(', ');
  const over=`Over ${m.included} sets of ${m.column}, each its own stratum: ${sizes}.`;
  let estimate:EpiEstimate;
  if(Number.isNaN(value))estimate=estimateUnavailable(NAME,level,METHOD,'No set holds a comparison: in every set the case and all its controls were exposed alike.',LABEL,LABELS);
  else if(value===Number.POSITIVE_INFINITY)estimate=estimateUnavailable(NAME,level,METHOD,'No set has an unexposed case with an exposed control, so the matched odds ratio is infinite.',LABEL,LABELS);
  else if(value===0)estimate={name:NAME,value:0,lower:null,upper:null,level,method:METHOD,conventionalLabel:LABEL,conventionalLabelSource:LABELS,unavailable:null,
    intervalUnavailable:'It is zero, so its interval, computed on its logarithm, is undefined.',notes:[over]};
  else{const lower=kernel.matched_sets_mh_odds_ratio_bound(z,0),upper=kernel.matched_sets_mh_odds_ratio_bound(z,1);
    estimate={name:NAME,value,lower:Number.isFinite(lower)?lower:null,upper:Number.isFinite(upper)?upper:null,level,method:METHOD,
      conventionalLabel:LABEL,conventionalLabelSource:LABELS,unavailable:null,notes:[over]};}
  const test=(name:string,method:string,label:string,statistic:number):TwoByTwoTest=>Number.isFinite(statistic)
    ?{name,statistic,oneTailed:null,twoTailed:kernel.chi_square_p_value(statistic),method,conventionalLabel:label,conventionalLabelSource:LABELS,unavailable:null}
    :{name,statistic:null,oneTailed:null,twoTailed:null,method,conventionalLabel:label,conventionalLabelSource:LABELS,
      unavailable:'Every set is concordant, so there is nothing to test.'};
  return {estimates:[estimate],tests:[
    test('Mantel-Haenszel, matched sets','Mantel-Haenszel chi-square over the sets','Chi-square - Mantel-Haenszel (matched sets)',kernel.matched_sets_mh_chi_square(0)),
    test('Mantel-Haenszel, matched sets, corrected','Mantel-Haenszel chi-square over the sets, corrected','Chi-square - Mantel-Haenszel corrected (matched sets)',kernel.matched_sets_mh_chi_square(1))]};
}
