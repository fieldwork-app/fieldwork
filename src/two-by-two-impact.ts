/** WHAT A CONTRAST MEANS FOR THE CASES, AND WHETHER IT GRADES WITH DOSE (`fepi-2`, 0.236).
 *
 *  THE IMPACT MEASURES. A ratio says how much more often the exposed fell ill; it does not say how much of the
 *  outbreak the exposure accounts for. A garnish eaten by 4 of 46 cases can carry a larger ratio than the vehicle eaten
 *  by 43 of them, and only the share of cases exposed tells the two apart. So:
 *
 *  - the share of cases exposed, $a/(a+c)$, which is arithmetic over the cases alone and so stands under every design,
 *    declared or not;
 *  - where a design is declared and the ratio it reports is above 1, the attributable fraction among the exposed,
 *    $(R-1)/R$, and the population attributable fraction by Miettinen's (1974) case-based formula,
 *    $\frac{a}{a+c}\cdot\frac{R-1}{R}$, which holds for a risk ratio in a cohort and an odds ratio in a case-control
 *    study alike;
 *  - where that ratio is below 1, the prevented fraction among the exposed, $1-R$: vaccine effectiveness where the
 *    exposure is vaccination, which only the practitioner knows, so the name says both.
 *
 *  UNDECLARED, ONLY THE SHARE. An attributable fraction reads the ratio as a cause, and with no design connected the ratio
 *  carries the name of its arithmetic; naming a fraction "attributable" over it would assert what the neutral name
 *  declines to. The interval of each fraction is the ratio's interval carried through the same function, which is
 *  monotone; the population fraction has none here, and says so.
 *
 *  THE TREND. Levels of one exposure in order, each with a score: the cases and non-cases at each level, the odds of
 *  each against the lowest, and the extended Mantel-Haenszel chi-square for linear trend (Mantel 1963), from the kernel's
 *  `trend_*` functions, compiled and tested since they were written and unreachable until now. */
import type {DataTable} from './data-table.js';
import {kernel} from './kernel.js';
import {cellOf,type TwoByTwoRequest,type TwoByTwoResult} from './two-by-two.js';

export interface ImpactMeasure {
  name:string; value:number; lower:number|null; upper:number|null;
  /** The formula in the letters and the ratio it read. */
  method:string;
  /** Why it has no interval, where it has none. */
  intervalUnavailable?:string;
}
export interface TwoByTwoImpact {
  /** a/(a+c): null where there are no cases. */
  casesExposed:number|null;
  /** The ratio the fractions are read from, by the name the design reports it under; null where none applies. */
  from:string|null;
  measures:ImpactMeasure[];
  /** Why no fraction is reported, where none is. */
  unavailable:string|null;
}

/** The ratio the design reports first, of the two a fraction can be read from. */
const leadRatio=(result:TwoByTwoResult)=>result.estimates.find(e=>(e.name==='risk ratio'||e.name==='odds ratio')&&e.value!==null);

export function impactOf(result:TwoByTwoResult):TwoByTwoImpact{
  const {exposedCases:a,unexposedCases:c}=result.cells;
  const casesExposed=a+c?a/(a+c):null;
  const none=(why:string):TwoByTwoImpact=>({casesExposed,from:null,measures:[],unavailable:why});
  if(casesExposed===null)return none('There are no cases, so no share of them is exposed.');
  if(!result.reading||result.reading.design===null)
    return none('No study design is connected, so the ratio is not read as a cause and no fraction is attributed to it.');
  if(result.reading.design==='diagnostic-accuracy')return none('A test against its reference has no exposure to attribute cases to.');
  const ratio=leadRatio(result);
  if(!ratio||ratio.value===null)return none('No risk ratio or odds ratio is reported here, so no fraction is read from one.');
  const R=ratio.value,named=ratio.reportedAs??ratio.name;
  const {lower:L,upper:U}=ratio;
  if(R===1)return none(`The ${named} is 1, so there is no excess to attribute and nothing prevented.`);
  if(R>1){
    const af=(r:number)=>(r-1)/r;
    return {casesExposed,from:named,unavailable:null,measures:[
      {name:'attributable fraction among the exposed',value:af(R),lower:L===null?null:af(L),upper:U===null?null:af(U),
        method:`(R − 1) / R, R the ${named}`},
      {name:'population attributable fraction',value:casesExposed*af(R),lower:null,upper:null,
        method:`a/(a+c) × (R − 1) / R (Miettinen 1974), R the ${named}`,
        intervalUnavailable:'No interval is computed for the population fraction here.'}]};
  }
  return {casesExposed,from:named,unavailable:null,measures:[
    {name:'prevented fraction among the exposed (vaccine effectiveness where the exposure is vaccination)',value:1-R,
      lower:U===null?null:1-U,upper:L===null?null:1-L,method:`1 − R, R the ${named}`}]};
}

export interface TrendLevel {value:string; score:number; cases:number; nonCases:number;
  /** The odds at this level against the lowest-scored one; null where a cell it divides by is zero. */
  oddsRatio:number|null}
export interface TwoByTwoTrend {
  column:string; levels:TrendLevel[];
  chiSquare:number|null; p:number|null;
  /** Why there is no chi-square, where there is none. */
  unavailable:string|null;
}

/** The kernel holds this many levels; past it, the trend is said to be unavailable rather than cut short. */
const KERNEL_ROWS=1024;

/** THE LEVELS, IN THE ORDER OF THEIR SCORES, each read by the cell rule the four cells are: a missing row in a table of
 *  counts is not a zero. The reference is the lowest score. */
export function trendOf(table:DataTable,request:TwoByTwoRequest,scores:readonly {value:string;score:number}[]):TwoByTwoTrend{
  const column=request.exposureColumn;
  for(const {value,score} of scores)if(!Number.isFinite(score))
    throw new Error(`The score for ${column} "${value}" is not a number. Each level in a trend needs one.`);
  const levels=[...scores].sort((x,y)=>x.score-y.score).map(({value,score})=>({value,score,
    cases:cellOf(table,request,value,request.caseValue),nonCases:cellOf(table,request,value,request.nonCaseValue),oddsRatio:null as number|null}));
  const trend:TwoByTwoTrend={column,levels,chiSquare:null,p:null,unavailable:null};
  if(levels.length<2)return {...trend,unavailable:'A trend needs at least two scored levels.'};
  if(new Set(levels.map(l=>l.score)).size<2)return {...trend,unavailable:'Every level has the same score, so there is no gradient to test.'};
  if(levels.length>KERNEL_ROWS)return {...trend,unavailable:`More than ${KERNEL_ROWS} levels, more than the trend test holds.`};
  kernel.trend_reset();
  levels.forEach((l,i)=>{if(!kernel.trend_set_row(i,l.score,l.cases,l.nonCases))throw new Error(`The level "${l.value}" could not be read into the trend.`);});
  for(const [i,l] of levels.entries()){const or=kernel.trend_odds_ratio(i,levels.length);l.oddsRatio=Number.isFinite(or)?or:null;}
  const chi=kernel.trend_chi_square(levels.length);
  if(!Number.isFinite(chi))return {...trend,unavailable:'Every subject is a case, or none is, so the trend has no variance to test against.'};
  return {...trend,chiSquare:chi,p:kernel.trend_p_value(levels.length)};
}
