/** STRATA (experiment 237, step 2): one two-by-two for each value of a third column, then the Mantel-Haenszel odds
 *  and risk ratios across them, the Mantel-Haenszel chi-square, and Breslow-Day's test of whether the strata's odds
 *  ratios agree. Snow's sub-districts supplied by both companies are the reason a stratum is named and never inferred.
 *
 *  The arithmetic is the kernel's. The strata are named by the practitioner, as the exposure and outcome are; a row with
 *  no value in the stratum column is in no stratum, counted and said, and the crude table is the strata added up, so the
 *  crude and adjusted figures describe the same subjects. */
import type {DataTable} from './data-table.js';
import type {EpiEstimate,IntervalLevel} from './epi-estimate.js';
import {estimateUnavailable,quantileFor} from './epi-estimate.js';
import {kernel} from './kernel.js';
import type {TwoByTwoCells,TwoByTwoTest} from './two-by-two.js';

export interface Stratum {value:string; cells:TwoByTwoCells; oddsRatio:number|null; riskRatio:number|null}
export interface Strata {
  column:string; strata:Stratum[];
  /** Rows with no value in the stratum column, in no stratum. */
  unplaced:number;
}

/** Each stratum's cells, by the caller's own cell rule, which refuses a missing or repeated cell as it does unstratified. */
export function strataOf(table:DataTable,column:string,named:{exposureColumn:string;exposed:string;unexposed:string;
  outcomeColumn:string;caseValue:string;nonCaseValue:string},
  cell:(sub:DataTable,exposure:string,outcome:string)=>number):Strata{
  if(!table.keys.includes(column))
    throw new Error(`This table has no "${column}" column to stratify by. Its columns are ${table.keys.join(', ')}.`);
  if(column===named.exposureColumn||column===named.outcomeColumn)
    throw new Error('Stratify by a third column: the exposure and the outcome are already the table\'s two sides.');
  const relevant=table.rows.filter(r=>[named.exposed,named.unexposed].includes(String(r.key[named.exposureColumn]??''))
    &&[named.caseValue,named.nonCaseValue].includes(String(r.key[named.outcomeColumn]??'')));
  const value=(r:DataTable['rows'][number])=>String(r.key[column]??'').trim();
  const values=[...new Set(relevant.map(value).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  if(values.length<2)throw new Error(`"${column}" holds ${values.length===1?'one value':'no value'} among these subjects, so there is nothing to stratify.`);
  // ONE PASS OVER THE TABLE, each row to its stratum (Copilot's review of PR #16: a filter per stratum read a 50,000-row
  // line list 50,000 times over when its ID column was chosen).
  const bucket=new Map<string,DataTable['rows']>();
  for(const r of table.rows){const v=value(r);if(v)(bucket.get(v)??bucket.set(v,[]).get(v)!).push(r);}
  const strata=values.map(v=>{
    const sub={...table,rows:bucket.get(v)??[]};
    let cells:TwoByTwoCells;
    try{cells={exposedCases:cell(sub,named.exposed,named.caseValue),exposedNonCases:cell(sub,named.exposed,named.nonCaseValue),
      unexposedCases:cell(sub,named.unexposed,named.caseValue),unexposedNonCases:cell(sub,named.unexposed,named.nonCaseValue)};}
    catch(error){throw new Error(`In the stratum ${column} "${v}": ${error instanceof Error?error.message:String(error)}`);}
    const {exposedCases:a,exposedNonCases:b,unexposedCases:c,unexposedNonCases:d}=cells;
    // ONLY A ZERO DENOMINATOR LEAVES A RATIO WITHOUT A VALUE (Copilot's review of PR #16): b or c for the odds ratio, c or
    // either group for the risk ratio. A stratum (0,10,5,5) has both ratios zero, and showed dashes.
    return {value:v,cells,oddsRatio:b&&c?kernel.odds_ratio(a,b,c,d):null,riskRatio:c&&a+b&&c+d?kernel.risk_ratio(a,b,c,d):null};
  });
  return {column,strata,unplaced:relevant.filter(r=>!value(r)).length};
}

/** The strata added up: the crude table over the same subjects. */
export const crudeOf=(s:Strata):TwoByTwoCells=>s.strata.reduce((t,{cells:c})=>({exposedCases:t.exposedCases+c.exposedCases,
  exposedNonCases:t.exposedNonCases+c.exposedNonCases,unexposedCases:t.unexposedCases+c.unexposedCases,
  unexposedNonCases:t.unexposedNonCases+c.unexposedNonCases}),{exposedCases:0,exposedNonCases:0,unexposedCases:0,unexposedNonCases:0});

const ADJUSTED_LABEL='results-panel' as const;
/** THE ADJUSTED ESTIMATES AND THE STRATIFIED TESTS, from the kernel over every stratum. */
/** THE KERNEL HOLDS THIS MANY STRATA (`MAX_STRATA` in kernel/src/lib.rs). */
export const MAX_STRATA=1024;
export function stratifiedFigures(s:Strata,level:IntervalLevel):{estimates:EpiEstimate[];tests:TwoByTwoTest[];informative:number}{
  // MORE STRATA THAN THE KERNEL HOLDS, said as such (Copilot's review of PR #16): it refused the tables past its limit,
  // and every figure then blamed zero cells.
  if(s.strata.length>MAX_STRATA){
    const why=`${s.strata.length.toLocaleString('en-US')} strata of ${s.column}, more than the ${MAX_STRATA.toLocaleString('en-US')} this computation holds.`;
    const none=(name:string,method:string,label:string):EpiEstimate=>estimateUnavailable(name,level,method,why,label,ADJUSTED_LABEL);
    const test=(name:string,method:string,label:string):TwoByTwoTest=>({name,statistic:null,oneTailed:null,twoTailed:null,method,
      conventionalLabel:label,conventionalLabelSource:ADJUSTED_LABEL,unavailable:why});
    return {informative:0,estimates:[none('odds ratio, Mantel-Haenszel','Robins-Breslow-Greenland','Odds Ratio (MH adjusted)'),
      none('risk ratio, Mantel-Haenszel','Greenland-Robins','Risk Ratio (MH adjusted)')],
      tests:[test('chi-square, Mantel-Haenszel, across strata','Mantel-Haenszel chi-square','Chi-square - Mantel-Haenszel (adjusted)'),
        test('chi-square, Mantel-Haenszel, across strata, corrected','Mantel-Haenszel chi-square, corrected','Chi-square - Mantel-Haenszel corrected (adjusted)'),
        test('Breslow-Day, odds ratios alike across strata','Breslow-Day','Breslow-Day test for odds ratio'),
        test('Breslow-Day-Tarone, odds ratios alike across strata','Breslow-Day-Tarone','Breslow-Day-Tarone test for odds ratio')]};
  }
  const z=quantileFor(level);
  // WHICH STRATA EACH FIGURE READS. The Mantel-Haenszel figures read every stratum with someone in each group: one where
  // everyone is a case still counts in the risk ratio (Copilot's review of PR #16: strata (10,90,5,95) and (100,0,10,0)
  // gave 2 for 62/51). Breslow-Day reads only those that also hold a case and a non-case: over MERS's age classes, three
  // of eight without, it had no value at all (lab check 58's first run).
  const groups=(x:Stratum)=>x.cells.exposedCases+x.cells.exposedNonCases>0&&x.cells.unexposedCases+x.cells.unexposedNonCases>0;
  const outcomes=(x:Stratum)=>x.cells.exposedCases+x.cells.unexposedCases>0&&x.cells.exposedNonCases+x.cells.unexposedNonCases>0;
  const load=(set:Stratum[])=>{set.forEach((x,i)=>{if(!kernel.stratified_set_table(i,x.cells.exposedCases,x.cells.exposedNonCases,
    x.cells.unexposedCases,x.cells.unexposedNonCases))throw new Error(`The stratum ${x.value} was not accepted by the computation.`);});return set.length;};
  const holding=s.strata.filter(x=>groups(x)&&outcomes(x));
  const n=load(s.strata.filter(groups)),informative=holding.length;
  const estimate=(name:string,method:string,label:string,value:number,lower:number,upper:number):EpiEstimate=>
    Number.isFinite(value)&&value>0
      ?{name,value,lower:Number.isFinite(lower)?lower:null,upper:Number.isFinite(upper)?upper:null,level,method,
        conventionalLabel:label,conventionalLabelSource:ADJUSTED_LABEL,unavailable:null,
        ...(Number.isFinite(lower)&&Number.isFinite(upper)?{}:{intervalUnavailable:'A bound of its interval could not be computed from these strata.'}),
        notes:[`Across ${s.strata.length} strata of ${s.column}, ${informative} of them holding a comparison: the strata's own comparisons, weighted, `
          +'so what differs between strata does not enter it.']}
      // ZERO IS A VALUE (Copilot's review of PR #16): strata (0,10,5,5) and (0,8,4,6) give zero over a denominator that is
      // not, and the interval, taken on the ratio's logarithm, has no lower end and no width to give.
      :value===0
        ?{name,value:0,lower:null,upper:null,level,method,conventionalLabel:label,conventionalLabelSource:ADJUSTED_LABEL,unavailable:null,
          intervalUnavailable:'It is zero, so its interval, computed on its logarithm, is undefined.',
          notes:[`Across ${s.strata.length} strata of ${s.column}: no exposed case in any stratum it weights.`]}
      :estimateUnavailable(name,level,method,'The strata hold no comparison this estimate can weight: in each, a cell it divides by is zero.',label,ADJUSTED_LABEL);
  const estimates=[
    estimate('odds ratio, Mantel-Haenszel','Robins-Breslow-Greenland','Odds Ratio (MH adjusted)',kernel.stratified_mh_odds_ratio(n),
      kernel.stratified_mh_odds_ratio_ci_lower(n,z),kernel.stratified_mh_odds_ratio_ci_upper(n,z)),
    estimate('risk ratio, Mantel-Haenszel','Greenland-Robins','Risk Ratio (MH adjusted)',kernel.stratified_mh_risk_ratio(n),
      kernel.stratified_mh_risk_ratio_ci_lower(n,z),kernel.stratified_mh_risk_ratio_ci_upper(n,z))];
  const chi=(name:string,method:string,label:string,value:number,df:number,why='The strata hold no comparison this test can use.'):TwoByTwoTest=>Number.isFinite(value)
    ?{name,statistic:value,oneTailed:null,twoTailed:df===1?kernel.chi_square_p_value(value):kernel.chi_square_p_value_df(value,df),
      method,conventionalLabel:label,conventionalLabelSource:ADJUSTED_LABEL,unavailable:null}
    :{name,statistic:null,oneTailed:null,twoTailed:null,method,conventionalLabel:label,conventionalLabelSource:ADJUSTED_LABEL,
      unavailable:why};
  const df=Math.max(1,informative-1);
  const mhUncorrected=kernel.stratified_mh_chi_square_uncorrected(n),mhCorrected=kernel.stratified_mh_chi_square_corrected(n);
  const k=load(holding);
  const bd=kernel.stratified_breslow_day_odds_ratio(k),bdt=kernel.stratified_breslow_day_tarone_odds_ratio(k);
  const tests=[
    chi('chi-square, Mantel-Haenszel, across strata','Mantel-Haenszel chi-square','Chi-square - Mantel-Haenszel (adjusted)',mhUncorrected,1),
    chi('chi-square, Mantel-Haenszel, across strata, corrected','Mantel-Haenszel chi-square, corrected','Chi-square - Mantel-Haenszel corrected (adjusted)',mhCorrected,1),
    // BRESLOW-DAY COMPARES STRATA, so it needs two that hold a comparison.
    ...([['Breslow-Day, odds ratios alike across strata','Breslow-Day','Breslow-Day test for odds ratio',bd],
      ['Breslow-Day-Tarone, odds ratios alike across strata','Breslow-Day-Tarone','Breslow-Day-Tarone test for odds ratio',bdt]] as const)
      .map(([name,method,label,value])=>informative<2
        ?chi(name,method,label,Number.NaN,df,`It compares strata, and ${informative?'only one holds':'none holds'} someone in each group with a case and a non-case.`)
        :chi(name,method,label,value,df))];
  return {estimates,tests,informative};
}
