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
 *  monotone. The population fraction's is found by the delta method on ln(1 − PAF) (pafInterval, below); where a
 *  measure has no interval, it says why.
 *
 *  THE TREND. Levels of one exposure in order, each with a score: the cases and non-cases at each level, the odds of
 *  each against the lowest, and the extended Mantel-Haenszel chi-square for linear trend (Mantel 1963), from the kernel's
 *  `trend_*` functions, compiled and tested since they were written and unreachable until now. */
import type {DataTable} from './data-table.js';
import {kernel} from './kernel.js';
import {Z_FOR_LEVEL} from './epi-estimate.js';
import {cellOf,type TwoByTwoRequest,type TwoByTwoResult} from './two-by-two.js';

export interface ImpactMeasure {
  name:string; value:number; lower:number|null; upper:number|null;
  /** The formula in the letters and the ratio it read. */
  method:string;
  /** Why it has no interval, where it has none. */
  intervalUnavailable?:string;
  /** How its interval is worked out, always: the receipt's estimate shape holds every measure to one (review of PR #68). */
  intervalMethod:string;
  /** True where the bounds are the ratio's carried through a monotone function, not an interval of its own. */
  carriedFromRatio?:true;
}
export interface TwoByTwoImpact {
  /** a/(a+c): null where there are no cases. */
  casesExposed:number|null;
  /** The ratio the fractions are read from, by the name the design reports it under; null where none applies. */
  from:string|null;
  measures:ImpactMeasure[];
  /** Why no fraction is reported, where none is. */
  unavailable:string|null;
  /** Why the screening method gave no estimate, where the coverage was stated and it gave none. */
  screeningUnavailable?:string;
}

/** The ratio the design reports first, of the two a fraction can be read from. */
const leadRatio=(result:TwoByTwoResult)=>result.estimates.find(e=>(e.name==='risk ratio'||e.name==='odds ratio')&&e.value!==null);

/** WHAT A CONTRAST MEANS FOR THE CASES, and, where the population's coverage is stated, the screening method's vaccine
 *  effectiveness beside it. */
export function impactOf(result:TwoByTwoResult):TwoByTwoImpact{
  const base=impactFromRatio(result);
  const coverage=result.request.populationCoverage;
  if(coverage===undefined||result.reading?.design==='diagnostic-accuracy')return base;
  const screening=screeningMethod(result,coverage);
  return typeof screening==='string'?{...base,screeningUnavailable:screening}:{...base,measures:[...base.measures,screening]};
}

/** FARRINGTON'S SCREENING METHOD (0.236, the practitioner's decision of 2026-12-22): from the cases alone and the
 *  population's coverage. With PCV = a/(a+c), the share of cases vaccinated, and PPV the coverage,
 *  VE = 1 − [PCV/(1 − PCV)] · [(1 − PPV)/PPV], the cases' odds of vaccination against the population's. Its interval is
 *  Wald's on the logit of PCV, SE = √(1/a + 1/c), with PPV taken as known: the logistic regression of vaccination among
 *  cases with logit(PPV) as an offset, which is Farrington's (1993) model with one stratum. A coverage measured with
 *  error makes the true interval wider. The exposed group must be the vaccinated one. */
export const SCREENING_METHOD='vaccine effectiveness, screening method';
function screeningMethod(result:TwoByTwoResult,coverage:number):ImpactMeasure|string{
  const {exposedCases:a,unexposedCases:c}=result.cells;
  const method=`1 − [PCV/(1 − PCV)] · [(1 − PPV)/PPV], PCV = a/(a+c) the cases vaccinated, PPV = ${coverage}% the population's coverage (Farrington 1993)`;
  if(!(coverage>0&&coverage<100))return `No screening-method estimate: the coverage must be above 0% and below 100%, not ${coverage}%.`;
  if(a+c===0)return 'No screening-method estimate: there are no cases.';
  const ppv=coverage/100,pcv=a/(a+c),logit=(p:number)=>Math.log(p/(1-p));
  // EVERY CASE ON ONE SIDE: none vaccinated gives 100% with no interval; none unvaccinated gives no finite estimate.
  if(c===0)return 'No screening-method estimate: every case is vaccinated, so the odds have no finite value.';
  const intervalMethod='Wald on the logit of PCV, PPV taken as known';
  if(a===0)return {name:SCREENING_METHOD,value:1,lower:null,upper:null,method,intervalMethod,
    intervalUnavailable:'No vaccinated case, so the estimate is 100% and its interval is not computed.'};
  const z=Z_FOR_LEVEL[result.request.level];
  const centre=logit(pcv)-logit(ppv),half=z?z*Math.sqrt(1/a+1/c):NaN;
  return {name:SCREENING_METHOD,value:1-Math.exp(centre),
    ...(Number.isFinite(half)?{lower:1-Math.exp(centre+half),upper:1-Math.exp(centre-half)}
      :{lower:null,upper:null,intervalUnavailable:`No interval at ${result.request.level}%.`}),method,intervalMethod};
}

function impactFromRatio(result:TwoByTwoResult):TwoByTwoImpact{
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
  // CARRIED THROUGH: a fraction that is a monotone function of the ratio takes the ratio's bounds through it, and has no
  // interval where the ratio has none.
  const carried=(formula:string,lower:number|null,upper:number|null)=>({lower,upper,carriedFromRatio:true as const,
    intervalMethod:`the ${named}'s interval carried through ${formula}`,
    ...(lower===null||upper===null?{intervalUnavailable:`The ${named} has no interval, so none is carried through.`}:{})});
  if(R>1){
    const af=(r:number)=>(r-1)/r;
    return {casesExposed,from:named,unavailable:null,measures:[
      {name:'attributable fraction among the exposed',value:af(R),...carried('(R − 1) / R',L===null?null:af(L),U===null?null:af(U)),
        method:`(R − 1) / R, R the ${named}`},
      {name:'population attributable fraction',value:casesExposed*af(R),...pafInterval(result,ratio.name),
        method:`a/(a+c) × (R − 1) / R (Miettinen 1974), R the ${named}`}]};
  }
  return {casesExposed,from:named,unavailable:null,measures:[
    {name:'prevented fraction among the exposed (vaccine effectiveness where the exposure is vaccination)',value:1-R,
      ...carried('1 − R',U===null?null:1-U,L===null?null:1-L),method:`1 − R, R the ${named}`}]};
}

/** THE POPULATION FRACTION'S INTERVAL (0.236, the practitioner's decision of 2026-12-22): by the delta method on
 *  ln(1 − PAF), which is a ratio of two proportions in the letters.
 *
 *  From the odds ratio (case-control), 1 − PAF = (c/m₁) / (d/m₀), the unexposed shares of the cases and of the controls,
 *  so Var ln(1 − PAF) = a/(c·m₁) + b/(d·m₀), with m₁ = a + c and m₀ = b + d.
 *  From the risk ratio (each group binomial, its size fixed), 1 − PAF = c/m₁ · N/n₀, so only a and c vary:
 *  Var ln(1 − PAF) = a·b/(n₁·m₁²) + a²·d/(c·m₁²·n₀), with n₁ = a + b and n₀ = c + d.
 *  The bounds are 1 − exp(ln(1 − PAF) ± z·√Var). Derived here, not read from a primary source; lab check 85 holds it to
 *  statsmodels' fit of each design's sampling model. None where a cell it divides by is 0, which a ratio above 1 already
 *  rules out: kept as a guard. */
function pafInterval(result:TwoByTwoResult,ratio:string):{lower:number|null;upper:number|null;intervalUnavailable?:string;intervalMethod:string}{
  const {exposedCases:a,exposedNonCases:b,unexposedCases:c,unexposedNonCases:d}=result.cells;
  const m1=a+c,m0=b+d,n1=a+b,n0=c+d;
  const z=Z_FOR_LEVEL[result.request.level];
  const intervalMethod='delta method on ln(1 − PAF)';
  const none=(why:string)=>({lower:null,upper:null,intervalUnavailable:why,intervalMethod});
  if(!z)return none(`No interval at ${result.request.level}%.`);
  const variance=ratio==='odds ratio'
    ?(c>0&&d>0&&m1>0&&m0>0?a/(c*m1)+b/(d*m0):NaN)
    :(c>0&&m1>0&&n1>0&&n0>0?a*b/(n1*m1*m1)+a*a*d/(c*m1*m1*n0):NaN);
  if(!Number.isFinite(variance))return none('No interval: a cell it divides by is 0.');
  const centre=ratio==='odds ratio'?Math.log((c/m1)/(d/m0)):Math.log((c/m1)*((n1+n0)/n0));
  const half=z*Math.sqrt(variance);
  return {lower:1-Math.exp(centre+half),upper:1-Math.exp(centre-half),intervalMethod};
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

/** THE LEVELS, IN THE ORDER OF THEIR SCORES, each read by the cell rule the four cells are: a missing row in a table of
 *  counts is not a zero. The reference is the lowest score. */
export function trendOf(table:DataTable,request:TwoByTwoRequest,scores:readonly {value:string;score:number}[]):TwoByTwoTrend{
  const column=request.exposureColumn;
  for(const {value,score} of scores)if(!Number.isFinite(score))
    throw new Error(`The score for ${column} "${value}" is not a number. Each level in a trend needs one.`);
  // ONE PASS OVER THE TABLE, each row to its level (2026-12-27), as the strata are: a filter for each level's two cells
  // read the table twice for every level, and 50,000 levels took 53 s in Chromium.
  const byLevel=new Map<string,DataTable['rows']>();
  for(const row of table.rows){const v=row.key[column];if(typeof v==='string')(byLevel.get(v)??byLevel.set(v,[]).get(v)!).push(row);}
  const levels=[...scores].sort((x,y)=>x.score-y.score).map(({value,score})=>{const sub={...table,rows:byLevel.get(value)??[]};
    return {value,score,cases:cellOf(sub,request,value,request.caseValue),nonCases:cellOf(sub,request,value,request.nonCaseValue),
      oddsRatio:null as number|null};});
  const trend:TwoByTwoTrend={column,levels,chiSquare:null,p:null,unavailable:null};
  if(levels.length<2)return {...trend,unavailable:'A trend needs at least two scored levels.'};
  if(new Set(levels.map(l=>l.score)).size<2)return {...trend,unavailable:'Every level has the same score, so there is no gradient to test.'};
  kernel.trend_reset();
  levels.forEach((l,i)=>{if(!kernel.trend_set_row(i,l.score,l.cases,l.nonCases))throw new Error(`The level "${l.value}" could not be read into the trend.`);});
  for(const [i,l] of levels.entries()){const or=kernel.trend_odds_ratio(i,levels.length);l.oddsRatio=Number.isFinite(or)?or:null;}
  const chi=kernel.trend_chi_square(levels.length);
  if(!Number.isFinite(chi))return {...trend,unavailable:'Every subject is a case, or none is, so the trend has no variance to test against.'};
  return {...trend,chiSquare:chi,p:kernel.trend_p_value(levels.length)};
}
