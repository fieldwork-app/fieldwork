/** WHICH ROWS A REGRESSION IS FITTED ON, and why the others are left out.
 *
 *  Split out of `regression.ts` on 2026-11-25 so the dialog can say what the fit will do without loading the model's
 *  kernel. Regression's Preview had counted rows that merely held a non-empty value in every column the plan names,
 *  which is a weaker test than the fit's: the fit also drops an outcome that is neither a case nor a control, a
 *  categorical written `NA`, a numeric that is not a number, and a missing stratum or offset. The Preview therefore
 *  promised a larger sample than the run would use (review of 0.197.0).
 *
 *  Two readers of one rule, rather than two rules that agree today: this file holds the rule, `fitRegression` calls
 *  it, and so does the Preview. The kernel stays where it was. */
export type Row=Record<string,string|number|null|undefined>;
export type Term={column:string;as:'numeric'|'categorical'|'spline'|'quantiles';reference?:string;df?:number;
  /** QUANTILES: how many groups of about equal size, cut at the quantiles of the rows used (10, tenths). */
  groups?:number;
  /** A NUMERIC EXPOSURE'S UNIT: the ratio is given per this many of the column's units (per 10 µg/m³). */
  per?:number;
  /** ONE MODEL PER EXPOSURE COLUMN (experiment 185): this variable follows the shift, and model k is adjusted for
   *  `perModel[k]` in its place. */
  perModel?:string[]};

export const asNumber=(v:Row[string]):number=>
  v===null||v===undefined||v===''?NaN:typeof v==='number'?v:Number(String(v).trim());
export const asText=(v:Row[string]):string=>v===null||v===undefined?'':String(v).trim();
/** A NUMBER, OR A DATE AS DAYS (2026-12-09, London's ozone: a spline of time over the days of the series). A date written
 *  as ISO 8601, with or without its time of day, is days since 1970-01-01 UTC; a spline of it is the same as of the day's
 *  number in the series, since a B-spline basis follows its knots when the axis is moved or stretched. */
const ISO_DATE=/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;
export const termNumber=(v:Row[string]):number=>{
  const n=asNumber(v);if(Number.isFinite(n))return n;
  const s=asText(v);if(!ISO_DATE.test(s))return NaN;
  const zoned=/(?:Z|[+-]\d{2}:?\d{2})$/.test(s),t=Date.parse(s.length===10?`${s}T00:00:00Z`:zoned?s.replace(' ','T'):`${s.replace(' ','T')}Z`);
  return Number.isFinite(t)?t/86400000:NaN;
};

/** Regression's strata as a list: one column, several, or none. */
export const strataOf=(strata:string|string[]|undefined):string[]=>
  (Array.isArray(strata)?strata:strata?[strata]:[]).map(c=>c.trim()).filter(Boolean);

export interface SampleRule {
  family:'logistic'|'poisson'|'negbin'|'linear';
  outcome:string;
  cases?:string[];
  controls?:string[];
  terms:Term[];
  strata?:string|string[];
  offset?:string;
}

/** Why this row is not fitted, or null where it is. The reasons are the run's own words, so the Preview and the
 *  receipt describe the same exclusion. */
export function exclusionReason(row:Row,rule:SampleRule):string|null{
  if(rule.family==='logistic'){
    const v=asText(row[rule.outcome]);
    if(!(rule.cases??[]).includes(v)&&!(rule.controls??[]).includes(v))
      return `${rule.outcome} neither case nor control`;
  }else if(rule.family==='linear'){
    if(!Number.isFinite(asNumber(row[rule.outcome])))return `${rule.outcome} missing or not a number`;
  }else{
    const y=asNumber(row[rule.outcome]);
    if(!Number.isFinite(y)||y<0)return `${rule.outcome} missing or not a count`;
  }
  const missing=rule.terms.find(term=>term.as==='categorical'
    ?asText(row[term.column])===''||asText(row[term.column]).toUpperCase()==='NA'
    :!Number.isFinite(termNumber(row[term.column])));
  if(missing)return `${missing.column} missing`;
  const noStratum=strataOf(rule.strata).find(c=>asText(row[c])==='');
  if(noStratum)return `${noStratum} missing`;
  if(rule.offset&&!Number.isFinite(asNumber(row[rule.offset])))return `${rule.offset} missing`;
  return null;
}

/** THE EXPOSURE COLUMNS, one model each (experiment 185), and the parameters of model k.
 *
 *  Moved here from `regression.ts` on 2026-11-26 for the same reason as the rule above: the Preview must enumerate
 *  the models the run will fit, and it had reported the first exposure's sample as though it were every model's.
 *  With two exposures it said 4 of 4 usable where only 2 were usable for the second. Pure parameter work, no kernel.
 */
export const exposureColumnsOf=(params:{exposure:Term;exposureColumns?:string[]}):string[]=>
  (params.exposureColumns?.length??0)>1?params.exposureColumns!.map(c=>c.trim()):[params.exposure.column];

export function modelParams<T extends {exposure:Term;exposureColumns?:string[];adjust?:Term[];interaction?:{modifier:string}}>(params:T,k:number):T{
  const column=exposureColumnsOf(params)[k]!;
  // A MODIFIER THAT FOLLOWS THE SHIFT is model k's own column, as its main effect is.
  const following=params.interaction?(params.adjust??[]).find(t=>t.perModel&&t.column===params.interaction!.modifier):undefined;
  return {...params,exposure:{...params.exposure,column},exposureColumns:[column],
    adjust:(params.adjust??[]).map(({perModel,...t})=>perModel?{...t,column:perModel[k]!}:t),
    ...(following?{interaction:{modifier:following.perModel![k]!}}:{})};
}
