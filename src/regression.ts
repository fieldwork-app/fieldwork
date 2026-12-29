/** LOGISTIC AND POISSON REGRESSION over a table's rows, fitted by the kernel. Experiment 167.
 *
 *  The practitioner, 2026-11-03: *"So do we need a regression widget?"*, then *"Let's just write our own regression for
 *  the kernel."*, and 2026-11-04: *"Why don't we develop the regression widget"*. The kernel fits; this builds the
 *  design matrix the way R's model.matrix does for the terms used, so a model written here and the same model in R
 *  have the same columns: an intercept, treatment-coded indicators for a categorical variable (reference first), and
 *  `bs(x, df, degree = 3)` for a spline, with knots where R puts them.
 *
 *  ONE DECLARED INTERACTION (audit findings ds-7 and stat-3's (d); the practitioner, 2026-12-19, yes): the exposure
 *  times one variable the model is already adjusted for, so its main effect is in the model, as R's `x * m` gives it.
 *  The columns are R's `x:m`, after every main effect, the exposure's levels varying fastest. Reported: each
 *  interaction term, the ratio of ratios, and for a categorical modifier the exposure's estimate within each of its
 *  levels, from the full covariance. With an interaction the exposure's own estimate is its effect where the modifier
 *  is at its reference (or 0, if numeric), and the sentence says so.
 *
 *  WHAT IS NOT DONE FOR THE PRACTITIONER. Variables are not chosen, interactions are not proposed, and a model that did
 *  not converge reports no estimate. A row missing any variable the model uses is left out and counted, as R's
 *  complete-case default does, and the count is part of the result. */
import {lonelySentence} from './survey-design.js';
import {normalUpper} from './normal-tail.js';
import {kernel} from './kernel.js';
import {adjustedP,MULTIPLICITY_NAMES} from './multiplicity.js';
import {wideRecords} from './data-table.js';
import {exclusionReason,exposureColumnsOf,modelParams,termNumber} from './regression-sample.js';
export {exposureColumnsOf,modelParams};

/** 'negbin': negative binomial (NB2), alpha by maximum likelihood in the kernel (kernel/src/negbin.rs). */
export type Family='logistic'|'poisson'|'negbin'|'linear';
/** Families of counts, with a rate ratio, an offset and strata. */
export const countFamily=(f:Family)=>f==='poisson'||f==='negbin';
export type TermKind='numeric'|'categorical'|'spline'|'quantiles';
export interface Term {column:string; as:TermKind; reference?:string; df?:number;
  /** Quantiles: how many groups (10, tenths). */
  groups?:number;
  /** A numeric exposure's ratio per this many units (10: per 10 µg/m³). */
  per?:number;
  /** One column per model when this adjustment follows the shift (experiment 185); see `modelParams`. */
  perModel?:string[]}
export interface RegressionSpec {
  family:Family;
  outcome:string;
  /** Logistic: which values of the outcome column are cases and which are controls; other values are left out. */
  cases?:string[]; controls?:string[];
  exposure:Term;
  adjust?:Term[];
  /** Poisson: fixed effects for each combination of these columns' values, absorbed rather than added as columns.
   *  One column, or several: municipality, year and month together compare weeks within each (experiment 182). */
  strata?:string|string[];
  /** Poisson: a column holding the log of person-time or population. */
  offset?:string;
  /** Standard errors: from the model, scaled by the Pearson dispersion, or HAC (Newey-West) with this many lags. */
  errors?:{kind:'model'}|{kind:'overdispersed'}|{kind:'hac'; lag:number}|{kind:'profile'};
  level?:number;
  /** ONE DECLARED INTERACTION: the exposure times `modifier`, which must be one of `adjust`. */
  interaction?:{modifier:string};
  /** NO EXPOSURE (the practitioner, 2026-12-19, of Hagelloch: k of the offspring distribution): the outcome alone, an
   *  intercept and nothing else, for a count model. `exposure` is then not read. */
  noExposure?:boolean;
  /** A SURVEY'S DESIGN, as Describe columns… declared it upstream (data-2): the model is then fitted under it. Never saved
   *  with the step: a run reads it from the table each time. */
  survey?:SurveyColumns;
}
export interface SurveyColumns {weight?:string; stratum?:string; cluster?:string}
export type Row=Record<string,string|number|null|undefined>;
/** The strata columns as a list: none, one, or several, as saved. */
export const strataOf=(strata:string|string[]|undefined):string[]=>
  (Array.isArray(strata)?strata:strata?[strata]:[]).map(c=>c.trim()).filter(Boolean);

/** `ratio` is the estimate as reported: a ratio for logistic and Poisson, a difference for linear regression. */
/** A TERM AS A TABLE NAMES IT (the label review, 2026-12-14): a level as its column and its value, "age_group7: 10-14",
 *  not R's "age_group710-14". The estimate keeps R's name, which the Validation Lab reads. */
export const termName=(e:Pick<Estimate,'term'|'column'|'level'>&{shown?:string}):string=>e.shown??(e.level!==undefined&&e.level!==''?`${e.column}: ${e.level}`:e.term);
export interface Estimate {term:string; column:string; level?:string; ratio:number; lower:number; upper:number;
  coefficient:number; se:number; p:number;
  /** THE INTERVAL ALLOWING FOR THE DISPERSION (the practitioner, 2026-12-19), where a Poisson interval takes it as 1:
   *  the Wald interval scaled by the Pearson dispersion, computed as the scaled fit computes it, so the two agree. */
  scaled?:{lower:number;upper:number};
  /** P ADJUSTED FOR THE NUMBER OF COMPARISONS (audit finding stat-3; the practitioner, 2026-12-19): with one model per
   *  exposure column and Holm or Benjamini-Hochberg asked for, each exposure term's p adjusted over every exposure term
   *  of every model fitted. Never on a term the models are adjusted for, and never on the interval. */
  q?:number;
  /** AN INTERACTION'S ESTIMATES (ds-7): `interaction` on an `x:m` term, the ratio of ratios; `within` on the
   *  exposure's estimate where the modifier is at one level, b_x + b_x:m, from the full covariance and always Wald.
   *  `shown` is the name the table and the sentence give it: "temp × mes: 2", "temp, where mes is 2". */
  interaction?:{modifier:string;modifierLevel?:string};
  within?:{modifier:string;modifierLevel:string};
  shown?:string;
  /** Why this term has no estimate: its category, or the reference, has no cases, no controls or no events, so the
   *  likelihood has no maximum and the fit stops somewhere along a ridge. Its numbers are then NaN and never shown. */
  unavailable?:string}
export interface RegressionResult {
  /** 'odds ratio' or 'rate ratio' as fitted; renamed by a declared design (a cross-sectional design's prevalence odds
   *  ratio), which is the name every display and the receipt then carry. */
  family:Family; measure:string;
  estimates:Estimate[];
  /** Columns adjusted for, as the model states them: an adjusted ratio names what it is adjusted for. */
  adjustedFor:string[];
  rows:{used:number; leftOut:number; reasons:Record<string,number>};
  /** The strata fitted and those dropped; for conditional logistic regression, the matched sets, and `multiCase` the
   *  sets with more than one case, left out because their exact conditional likelihood is not computed. */
  strata?:{used:number; dropped:number; multiCase?:number};
  iterations:number; loglik:number; dispersion:number; residualDf:number;
  /** NEGATIVE BINOMIAL: alpha, Var(y) = mu + alpha mu^2, with its Wald interval and standard error; k is 1 / alpha. */
  alpha?:{value:number;lower:number;upper:number;se:number};
  errors:string; level:number;
  /** The columns of the design matrix, in R's naming, so the model can be compared with R's. */
  columns:string[];
  /** EACH INPUT ROW'S FITTED VALUE, in the order the rows were given, null for a row left out (experiment 247: the
   *  practitioner, 2026-12-08, "Yes, in 0.222" to residuals). Undefined with strata, whose fitted values are within
   *  strata and not the model's. */
  fitted?:(number|null)[];
  /** UNDER A SURVEY'S DESIGN (data-2): the design, its degrees of freedom before the coefficients' (clusters less
   *  strata), the clusters and strata held, the strata of one cluster, and the error setting not used where one was
   *  chosen. `surveyNotEstimated` says why a declared design was not used. */
  survey?:SurveyColumns&{degreesOfFreedom:number;clusters:number;strata:number;lonely:string[];settingNotUsed?:string};
  surveyNotEstimated?:string;
}
/** WHY A DECLARED DESIGN IS NOT USED by this model, or undefined where the model is fitted under it. */
export function regressionNotUnderSurvey(spec:Pick<RegressionSpec,'family'|'strata'>):string|undefined{
  if(strataOf(spec.strata).length)return spec.family==='logistic'
    ?'The table declares a survey’s design; matched sets are not estimated under it.'
    :'The table declares a survey’s design; strata absorbed as fixed effects are not estimated under it.';
  if(spec.family==='negbin')return 'The table declares a survey’s design; a negative binomial model is not estimated under it.';
  return undefined;
}
const surveyDeclared=(d:SurveyColumns|undefined):d is SurveyColumns=>!!(d&&(d.weight||d.stratum||d.cluster));

const Z:Record<number,number>={90:1.6448536269514722,95:1.959963984540054,99:2.5758293035489004};
const KERNEL_ERRORS:Record<number,string>={
  [-1]:'The model has more columns than rows, or none.',
  [-2]:'An outcome value cannot be modelled: logistic outcomes must be case or control, Poisson outcomes counts.',
  [-3]:'Two or more columns of the model carry the same information (collinear), or a category never occurs.',
  [-4]:'The fit did not converge, so no estimate is reported.',
  [-5]:'Strata are absorbed for Poisson and negative binomial models only.',
  [-6]:'No stratum has any outcome, so the data carry no information.'};

/** R's quantile type 7, which `bs()` places its knots by. */
export function quantile7(sorted:number[],q:number):number{
  const h=(sorted.length-1)*q,lo=Math.floor(h),hi=Math.ceil(h);
  return sorted[lo]!+(h-lo)*(sorted[hi]!-sorted[lo]!);
}
/** R's `splines::bs(x, df, degree = 3, intercept = FALSE)`: knots at the quantiles of x, boundary at its range. */
export function bsBasis(x:number[],df:number,degree=3):{knots:number[];boundary:[number,number];basis:(v:number)=>number[]}{
  const interior=df-degree;
  if(interior<0)throw new Error(`A cubic spline needs at least ${degree} degrees of freedom.`);
  const sorted=[...x].sort((a,b)=>a-b);
  const knots=Array.from({length:interior},(_,i)=>quantile7(sorted,(i+1)/(interior+1)));
  const boundary:[number,number]=[sorted[0]!,sorted.at(-1)!];
  const t=[...Array(degree+1).fill(boundary[0]),...knots,...Array(degree+1).fill(boundary[1])];
  const count=t.length-degree-1;
  const basis=(v:number)=>{
    // Cox-de Boor, with the last interval closed so the upper boundary belongs to the last basis function.
    let b:number[]=Array.from({length:t.length-1},(_,i)=>(v>=t[i]!&&v<t[i+1]!)||(v===boundary[1]&&t[i]!<t[i+1]!&&t[i+1]===boundary[1])?1:0);
    for(let k=1;k<=degree;k++){
      const next:number[]=[];
      for(let i=0;i<t.length-1-k;i++){
        const left=t[i+k]!-t[i]!,right=t[i+k+1]!-t[i+1]!;
        next.push((left>0?(v-t[i]!)/left*b[i]!:0)+(right>0?(t[i+k+1]!-v)/right*b[i+1]!:0));
      }
      b=next;
    }
    return b.slice(1,count);
  };
  return {knots,boundary,basis};
}

const asNumber=(v:Row[string])=>v===null||v===undefined||v===''?NaN:typeof v==='number'?v:Number(String(v).trim());
const asText=(v:Row[string])=>v===null||v===undefined?'':String(v).trim();

export function fitRegression(input:Row[],spec:RegressionSpec):RegressionResult{
  const level=spec.level??95,z=Z[level];
  if(z===undefined)throw new Error(`${level}% is not an interval level this computes.`);
  // THE OUTCOME ALONE: a count model's mean, or its rate per unit of the offset, and for negative binomial its spread.
  if(spec.noExposure){
    if(!countFamily(spec.family))throw new Error('With no exposure, a model describes a count: choose Poisson or negative binomial.');
    if(spec.adjust?.length||strataOf(spec.strata).length||spec.interaction)
      throw new Error('With no exposure there is nothing to adjust, stratify or modify: remove those, or choose an exposure.');
  }
  const terms=spec.noExposure?[]:[spec.exposure,...(spec.adjust??[])];
  const seen=new Set<string>();
  for(const term of terms){if(seen.has(term.column))throw new Error(`"${term.column}" is in the model twice.`);seen.add(term.column);}
  if(seen.has(spec.outcome))throw new Error(`"${spec.outcome}" cannot be both the outcome and a variable.`);
  const strataColumns=strataOf(spec.strata);
  // CONDITIONAL LOGISTIC REGRESSION (item 28, 0.237): a logistic model with strata reads them as matched sets, and is
  // fitted on the conditional likelihood within each. Its intervals are from that likelihood, Wald or profile.
  const conditional=spec.family==='logistic'&&strataColumns.length>0;
  if(spec.family==='linear'&&strataColumns.length)throw new Error('Strata are for Poisson and negative binomial models, and matched sets for logistic ones.');
  if(!countFamily(spec.family)&&spec.offset)throw new Error('An offset is for Poisson and negative binomial models.');
  if(conditional&&spec.errors&&(spec.errors.kind==='hac'||spec.errors.kind==='overdispersed'))
    throw new Error('Conditional logistic regression\u2019s intervals are from its conditional likelihood: Wald or likelihood-ratio.');
  if(spec.family==='negbin'&&spec.errors&&(spec.errors.kind==='hac'||spec.errors.kind==='overdispersed'))
    throw new Error('A negative binomial model allows for the extra spread itself: its intervals are Wald or likelihood-ratio.');
  if(spec.family==='linear'&&spec.errors&&spec.errors.kind!=='model')
    throw new Error('A linear regression\u2019s intervals are from the model, on Student\u2019s t.');
  for(const c of strataColumns){if(seen.has(c))throw new Error(`"${c}" is both a variable and a strata column.`);
    if(c===spec.outcome)throw new Error(`"${c}" cannot be both the outcome and a strata column.`);}
  if(new Set(strataColumns).size!==strataColumns.length)throw new Error('A strata column is named twice.');
  if(spec.family==='logistic'&&!(spec.cases?.length&&spec.controls?.length))
    throw new Error('Say which outcome values are cases and which are controls.');
  const modifierTerm=spec.interaction?(spec.adjust??[]).find(t=>t.column===spec.interaction!.modifier):undefined;
  if(spec.interaction){
    if(!modifierTerm)throw new Error(`The interaction's modifier "${spec.interaction.modifier}" must also be a variable the model is adjusted for, so its own effect is in the model.`);
    for(const t of [spec.exposure,modifierTerm])if(t.as!=='numeric'&&t.as!=='categorical')
      throw new Error(`An interaction is built for numeric and categorical variables; ${t.column} enters as ${t.as==='spline'?'a spline':'groups'}. Enter it as numeric or categorical to declare one.`);
  }

  // COMPLETE CASES, counted by reason.
  const reasons:Record<string,number>={};
  const leave=(why:string)=>{reasons[why]=(reasons[why]??0)+1;};
  const used:Row[]=[];const outcome:number[]=[];const usedAt:number[]=[];
  // THE RULE IS IN regression-sample.ts, so the dialog can apply it without this kernel. Same rule, same words.
  const rule={family:spec.family,outcome:spec.outcome,cases:spec.cases,controls:spec.controls,
    terms,strata:spec.strata,offset:spec.offset};
  const surveyNot=surveyDeclared(spec.survey)?regressionNotUnderSurvey(spec):undefined;
  const survey=surveyDeclared(spec.survey)&&!surveyNot?spec.survey:undefined;
  const placeOf=(row:Row)=>{
    if(!survey)return null;
    const w=survey.weight?asNumber(row[survey.weight]):1;
    if(!Number.isFinite(w)||w<0||(survey.stratum&&!asText(row[survey.stratum]))||(survey.cluster&&!asText(row[survey.cluster])))return undefined;
    return {weight:w,stratum:survey.stratum?asText(row[survey.stratum]):'',cluster:survey.cluster?asText(row[survey.cluster]):undefined};
  };
  const places:{weight:number;stratum:string;cluster:string|undefined}[]=[];
  for(const [at,row] of input.entries()){
    const why=exclusionReason(row,rule);
    if(why){leave(why);continue;}
    const place=placeOf(row);
    if(place===undefined){leave('no usable weight, stratum or cluster');continue;}
    if(place)places.push(place);
    usedAt.push(at);
    const y=spec.family==='logistic'?(spec.cases!.includes(asText(row[spec.outcome]))?1:0):asNumber(row[spec.outcome]);
    used.push(row);outcome.push(y);
  }
  if(!used.length)throw new Error('No row has every variable the model uses.');

  // COLUMNS, named as R names them.
  const columns:string[]=strataColumns.length?[]:['(Intercept)'];
  const makers:((row:Row)=>number[])[]=[];
  const owner:{column:string;level?:string;report:boolean;interaction?:Estimate['interaction'];shown?:string}[]=strataColumns.length?[]
    :[{column:'(Intercept)',report:!!spec.noExposure,...(spec.noExposure?{shown:spec.offset?'rate':'mean count'}:{})}];
  // WHICH COLUMNS ARE ONE TERM'S CATEGORIES, and its reference, so a category with no cases can be found (separation).
  const indicators:{column:string;reference:string;first:number;count:number}[]=[];
  // EACH TERM'S OWN COLUMNS, for an interaction: index, R's name, the level it codes, and its value in a row.
  const parts=new Map<string,{name:string;level?:string;value:(row:Row)=>number}[]>();
  const categoricalReference=new Map<string,string>();
  for(const [index,term] of terms.entries()){
    const report=index===0||term.as!=='spline';
    if(term.as==='numeric'){
      // PER SO MANY UNITS: the column divided, so its coefficient is the change over that many (Bhaskaran's ozone10).
      const per=term.per&&term.per>0?term.per:1;
      columns.push(per===1?term.column:`${term.column} per ${per}`);owner.push({column:term.column,report});
      makers.push(row=>[termNumber(row[term.column])/per]);
      parts.set(term.column,[{name:columns.at(-1)!,value:row=>termNumber(row[term.column])/per}]);
    }else if(term.as==='quantiles'){
      // GROUPS OF ABOUT EQUAL SIZE, cut at the quantiles of the rows used, as R's cut(x, quantile(x, 0:g/g),
      // include.lowest = TRUE) cuts them: each group up to and including its upper break, the lowest including its lower.
      // The first group is the reference.
      const groups=Math.max(2,Math.round(term.groups??10));
      const sorted=used.map(row=>termNumber(row[term.column])).sort((a,b)=>a-b);
      const breaks=Array.from({length:groups+1},(_,k)=>quantile7(sorted,k/groups));
      if(new Set(breaks).size!==breaks.length)
        throw new Error(`${term.column} cannot be cut into ${groups} groups: too many rows share a value, so two cuts fall at the same place. Choose fewer groups.`);
      const label=(k:number)=>`${k===0?'[':'('}${+breaks[k]!.toPrecision(4)},${+breaks[k+1]!.toPrecision(4)}]`;
      const groupOf=(x:number)=>{let k=0;while(k<groups-1&&x>breaks[k+1]!)k++;return k;};
      indicators.push({column:term.column,reference:label(0),first:columns.length,count:groups-1});
      for(let k=1;k<groups;k++){columns.push(`${term.column}${label(k)}`);owner.push({column:term.column,level:label(k),report});}
      makers.push(row=>{const g=groupOf(termNumber(row[term.column]));return Array.from({length:groups-1},(_,k)=>g===k+1?1:0);});
    }else if(term.as==='categorical'){
      const levels=[...new Set(used.map(row=>asText(row[term.column])))].sort(collate);
      const reference=term.reference??levels[0]!;
      if(!levels.includes(reference))throw new Error(`"${reference}" is not a value of ${term.column}.`);
      const others=levels.filter(l=>l!==reference);
      if(!others.length)throw new Error(`${term.column} has one value only among the rows used, so it explains nothing.`);
      indicators.push({column:term.column,reference,first:columns.length,count:others.length});
      for(const l of others){columns.push(`${term.column}${l}`);owner.push({column:term.column,level:l,report});}
      makers.push(row=>others.map(l=>asText(row[term.column])===l?1:0));
      parts.set(term.column,others.map(l=>({name:`${term.column}${l}`,level:l,value:(row:Row)=>asText(row[term.column])===l?1:0})));
      categoricalReference.set(term.column,reference);
    }else{
      // A SPLINE EXPOSURE'S BASIS COEFFICIENTS ARE REPORTED, as R's summary shows them; one adjusted for is not (found
      // 2026-12-20: `report` was set and not used, so a spline exposure had no estimate and the sentence failed).
      const df=term.df??4;
      const {basis}=bsBasis(used.map(row=>termNumber(row[term.column])),df);
      for(let k=1;k<=df;k++){columns.push(`bs(${term.column}, df = ${df})${k}`);owner.push({column:term.column,level:`spline ${k}`,report});}
      makers.push(row=>basis(termNumber(row[term.column])));
    }
  }
  // THE INTERACTION'S COLUMNS, after every main effect, as R's model.matrix puts x:m: each modifier column in turn,
  // the exposure's columns varying fastest within it.
  const exposureAt=new Map<string,number>(),interactionAt:{j:number;x:number;level?:string}[]=[];
  if(spec.interaction){
    const xs=parts.get(spec.exposure.column)!,ms=parts.get(modifierTerm!.column)!;
    xs.forEach(x=>exposureAt.set(x.name,columns.indexOf(x.name)));
    for(const m of ms)for(const x of xs){
      interactionAt.push({j:columns.length,x:columns.indexOf(x.name),...(m.level!==undefined?{level:m.level}:{})});
      columns.push(`${x.name}:${m.name}`);
      const xPart=x.level!==undefined?`${spec.exposure.column}: ${x.level}`:spec.exposure.column;
      owner.push({column:spec.exposure.column,...(x.level!==undefined?{level:x.level}:{}),report:true,
        interaction:{modifier:modifierTerm!.column,...(m.level!==undefined?{modifierLevel:m.level}:{})},
        shown:`${xPart} × ${m.level!==undefined?`${modifierTerm!.column}: ${m.level}`:modifierTerm!.column}`});
      makers.push(row=>[x.value(row)*m.value(row)]);
    }
  }
  // THE KERNEL'S LIMITS (2026-12-09): 64 columns, and 8,000,000 cells, rows times columns.
  // ONE FEWER FOR A NEGATIVE BINOMIAL (Gemini's review of PR #65, note 1): alpha sits beside the coefficients in the
  // kernel's working matrices (`kernel/src/negbin.rs`, `if p + 1 > MAX_COLS`), so 64 design columns are refused there
  // with a shape error this check was meant to prevent. The number said is the number that fits.
  const columnCap=spec.family==='negbin'?63:64;
  if(columns.length>columnCap)throw new Error(`The model has ${columns.length} columns; the kernel fits at most ${columnCap}`
    +`${spec.family==='negbin'?', because a negative binomial fits alpha beside them':''}.`);
  if(used.length*columns.length>8_000_000)throw new Error(`The model has ${columns.length} columns over ${used.length.toLocaleString('en')} rows; the kernel holds at most 8,000,000 values.`);
  // THE DESIGN, built once: a refit for a profile interval reloads it without one column.
  const strataIndex=new Map<string,number>();
  const design=used.map(row=>[...(strataColumns.length?[]:[1]),...makers.flatMap(make=>make(row))]);
  const offsets=used.map(row=>spec.offset?asNumber(row[spec.offset]):0);
  const strata=used.map(row=>{if(!strataColumns.length)return 0xFFFFFFFF;const key=strataColumns.map(c=>asText(row[c])).join('\u001f');
    if(!strataIndex.has(key))strataIndex.set(key,strataIndex.size);return strataIndex.get(key)!;});
  // THE SURVEY'S CODES: strata as met, clusters within their stratum and coded in stratum order, as the kernel reads
  // them; with no cluster column each record is its own cluster.
  const stratumCode=new Map<string,number>(),clusterKey:string[]=[];
  if(survey){
    places.forEach((p,i)=>{if(!stratumCode.has(p.stratum))stratumCode.set(p.stratum,stratumCode.size);
      clusterKey.push(JSON.stringify([p.stratum,p.cluster??`row ${i}`]));});
  }
  const clusterCode=new Map<string,number>();
  if(survey){
    const keys=[...new Set(clusterKey)].sort((a,b)=>stratumCode.get(JSON.parse(a)[0])!-stratumCode.get(JSON.parse(b)[0])!);
    keys.forEach((k,c)=>clusterCode.set(k,c));
  }
  /** Loads the design, optionally with column `held` removed and its coefficient fixed at `at`, and fits it. */
  const fit=(held?:number,at=0):number=>{
    const width=columns.length-(held===undefined?0:1);
    // WHAT WAS REFUSED, SAID (Gemini's review of PR #65, note 1): every refused reset said the model had too many rows,
    // whatever the reason -- a width the kernel does not hold, or more cells than it has room for.
    if(!kernel.glm_reset(used.length,width))throw new Error(`The kernel refused a model of ${used.length.toLocaleString('en')} rows`
      +` and ${width} column${width===1?'':'s'}: it fits at most 250,000 rows, 64 columns, and 8,000,000 values in all.`);
    design.forEach((values,i)=>{
      let c=0;
      // EVERY VALUE THE KERNEL REFUSES IS SAID (2026-12-09): a refused row was left at zero and fitted on.
      values.forEach((v,j)=>{if(j!==held&&!kernel.glm_set_x(i,c++,v))throw new Error(`Row ${usedAt[i]!+1}: the kernel refused the value ${v} of ${columns[j]}.`);});
      if(!kernel.glm_set_row(i,outcome[i]!,offsets[i]!+(held===undefined?0:at*values[held]!),strata[i]!))
        throw new Error(`Row ${usedAt[i]!+1}: the kernel refused the outcome ${outcome[i]} or its offset.`);
      if(survey&&!kernel.glm_set_design(i,places[i]!.weight,stratumCode.get(places[i]!.stratum)!,clusterCode.get(clusterKey[i]!)!))
        throw new Error(`Row ${usedAt[i]!+1}: the kernel refused its weight ${places[i]!.weight}.`);
    });
    if(survey)return kernel.glm_fit_survey(spec.family==='logistic'?0:spec.family==='poisson'?1:2,100,1e-10);
    return kernel.glm_fit(spec.family==='logistic'?0:spec.family==='poisson'?1:spec.family==='negbin'?3:2,strataColumns.length?1:0,100,1e-10);
  };
  // SEPARATION (lab check 33, 2026-11-05): a category, or the reference, in which every row is a case, or none is,
  // or with no events at all, has no finite estimate. The fit stops somewhere along the ridge (Salmonella's 80+ age
  // group read 1.27e8 here and a standard error of 1,596,022 in statsmodels), so the term is said to be separated and
  // given no number. Found by the categories alone: a separation by a combination of terms is not detected.
  const separated=new Map<number,string>();
  // A TERM'S REFERENCE LEVEL, WHERE IT IS THE SEPARATED ONE, by its column: a numeric exposure within the modifier's
  // reference level is estimated from that level alone, and nothing above names it (the second review of PR #65).
  const referenceSeparated=new Map<string,string>();
  if(spec.family!=='linear')for(const t of indicators){
    const lacks=(inside:(row:number[])=>boolean)=>{
      let cases=0,controls=0,events=0;
      design.forEach((row,i)=>{if(!inside(row))return;const y=outcome[i]!;if(y>0){cases++;events+=y;}else controls++;});
      return spec.family==='logistic'?(!cases?'no cases':!controls?'no controls':''):(!events?'no events':'');
    };
    const own=(row:number[])=>row.slice(t.first,t.first+t.count);
    const reference=lacks(row=>own(row).every(v=>v===0));
    if(reference)referenceSeparated.set(t.column,`separated: ${t.column} ${t.reference}, the reference, has ${reference}`);
    for(let k=0;k<t.count;k++){
      const j=t.first+k,level=owner[j]!.level!;
      const here=lacks(row=>row[j]===1);
      if(here)separated.set(j,`separated: ${t.column} ${level} has ${here}`);
      else if(reference)separated.set(j,`separated: ${t.column} ${t.reference}, the reference, has ${reference}`);
    }
  }
  // AN INTERACTION OF A SEPARATED TERM IS SEPARATED (2026-12-21, the review of PR #65): the product of a column with no
  // finite estimate has none either, and the fit stops along the same ridge. Found by the levels, as the separation is.
  for(const i of interactionAt){
    const why=separated.get(i.x)??(i.level!==undefined
      ?[...separated.entries()].find(([j])=>owner[j]!.column===modifierTerm?.column&&owner[j]!.level===i.level)?.[1]
      :undefined);
    if(why!==undefined&&!separated.has(i.j))separated.set(i.j,why);
  }
  // A COMBINATION NO ROW HAS: its column is all zeros, and the kernel would call the model collinear. Said plainly.
  for(const {j} of interactionAt)if(design.every(row=>row[j]===0))
    throw new Error(`No row has ${owner[j]!.shown!.replace(' × ',' together with ')}, so their interaction cannot be estimated. Combine levels, or leave the interaction out.`);
  const status=fit();
  if(status!==0)throw new Error((KERNEL_ERRORS[status]??`The kernel refused the model (${status}).`)
    +(status===-4&&separated.size?` ${[...separated.values()][0]!.replace(/^separated: /,'')}, so the term is separated.`:''));
  // Read before any refit for a profile interval moves them.
  const fittedValues:(number|null)[]|undefined=strataColumns.length?undefined:input.map(()=>null);
  if(fittedValues)usedAt.forEach((at,i)=>{fittedValues[at]=kernel.glm_fitted_value(i);});

  const parameters=columns.length+(strataColumns.length?kernel.glm_used_strata():0);
  // UNDER THE DESIGN: the sandwich's covariance, and t on the design's degrees of freedom less k - 1, R svyglm's.
  const surveyDf=survey?kernel.glm_survey_df()-(columns.length-1):NaN;
  const residualDf=survey?surveyDf:kernel.glm_used_rows()-parameters;
  const dispersion=survey?NaN:residualDf>0?kernel.glm_pearson()/residualDf:NaN;
  const chosen=spec.errors??{kind:'model'};
  const errors:typeof chosen=survey?{kind:'model'}:chosen;
  const linear=spec.family==='linear';
  if(linear&&!survey&&!(residualDf>0))throw new Error('A linear regression needs more rows than columns, to estimate the spread of the residuals.');
  // LINEAR: the inverse information times the residual variance, the residual sum of squares over its degrees of
  // freedom; intervals and p on Student's t, as statsmodels' OLS gives them.
  const onT=linear||!!survey;
  const t=onT?(residualDf>0?kernel.t_quantile_two_sided(1-level/100,residualDf):NaN):z;
  const variance=(j:number)=>survey?kernel.glm_survey_covariance(j,j):linear?kernel.glm_covariance(j,j)*dispersion:errors.kind==='hac'?kernel.glm_hac_covariance(j,j,errors.lag,strataColumns.length?1:0)
    :errors.kind==='overdispersed'?kernel.glm_covariance(j,j)*Math.max(1,dispersion):kernel.glm_covariance(j,j);
  const tP=(v:number)=>residualDf>0?kernel.t_two_sided_p(v,residualDf):NaN;
  const estimates:Estimate[]=[];
  owner.forEach((o,j)=>{
    if(!o.report)return;
    const coefficient=kernel.glm_coefficient(j),se=Math.sqrt(variance(j));
    const tags={...(o.interaction?{interaction:o.interaction}:{}),...(o.shown?{shown:o.shown}:{})};
    if(separated.has(j)){estimates.push({term:columns[j]!,column:o.column,...(o.level?{level:o.level}:{}),...tags,
      ratio:NaN,lower:NaN,upper:NaN,coefficient:NaN,se:NaN,p:NaN,unavailable:separated.get(j)!});return;}
    const asOne=!survey&&spec.family==='poisson'&&(errors.kind==='model'||errors.kind==='profile')&&Number.isFinite(dispersion);
    const scaledSe=asOne?Math.sqrt(kernel.glm_covariance(j,j)*Math.max(1,dispersion)):NaN;
    estimates.push({term:columns[j]!,column:o.column,...(o.level?{level:o.level}:{}),...tags,
      ...(asOne?{scaled:{lower:Math.exp(coefficient-z*scaledSe),upper:Math.exp(coefficient+z*scaledSe)}}:{}),
      ...(linear?{ratio:coefficient,lower:coefficient-t*se,upper:coefficient+t*se}
        :{ratio:Math.exp(coefficient),lower:Math.exp(coefficient-t*se),upper:Math.exp(coefficient+t*se)}),
      coefficient,se,p:onT?tP(coefficient/se):2*normalUpper(Math.abs(coefficient/se))});
  });
  // THE EXPOSURE WITHIN EACH LEVEL OF A CATEGORICAL MODIFIER: b_x at the reference, b_x + b_x:m at each other level,
  // its variance v_xx + v_ii + 2 v_xi from the covariance the intervals use; Wald, whatever the intervals are.
  if(spec.interaction&&modifierTerm!.as==='categorical'){
    const covariance=(a:number,b:number)=>survey?kernel.glm_survey_covariance(a,b):linear?kernel.glm_covariance(a,b)*dispersion:errors.kind==='hac'?kernel.glm_hac_covariance(a,b,errors.lag,strataColumns.length?1:0)
      :errors.kind==='overdispersed'?kernel.glm_covariance(a,b)*Math.max(1,dispersion):kernel.glm_covariance(a,b);
    const reference=categoricalReference.get(modifierTerm!.column)!;
    const made=(term:string,column:string,level:string|undefined,modifierLevel:string,coefficient:number,se:number):Estimate=>{
      const xPart=level!==undefined?`${column}: ${level}`:column;
      return {term,column,...(level!==undefined?{level}:{}),within:{modifier:modifierTerm!.column,modifierLevel},
        shown:`${xPart}, where ${modifierTerm!.column} is ${modifierLevel}`,coefficient,se,
        ...(linear?{ratio:coefficient,lower:coefficient-t*se,upper:coefficient+t*se}
          :{ratio:Math.exp(coefficient),lower:Math.exp(coefficient-t*se),upper:Math.exp(coefficient+t*se)}),
        p:onT?tP(coefficient/se):2*normalUpper(Math.abs(coefficient/se))};};
    // The sum's variance is the kernel's (glm_sum_variance), scaled as a single coefficient's is.
    const sumVariance=(a:number,b:number)=>{if(survey)return covariance(a,a)+covariance(b,b)+2*covariance(a,b);
      const v=kernel.glm_sum_variance(a,b,errors.kind==='hac'?1:0,errors.kind==='hac'?errors.lag:0,strataColumns.length?1:0);
      return linear?v*dispersion:errors.kind==='overdispersed'?v*Math.max(1,dispersion):v;};
    // A SEPARATED TERM HAS NO ESTIMATE WITHIN A LEVEL EITHER (2026-12-21, the review of PR #65): the number here is the
    // sum of coefficients the main loop has already refused to report, so it was an unconverged ridge value with an
    // upper limit of Infinity, printed in the table, the sentence and the receipt as though it were an estimate.
    const noneOf=(e:Estimate,why:string):Estimate=>({...e,ratio:NaN,lower:NaN,upper:NaN,coefficient:NaN,se:NaN,p:NaN,
      unavailable:why});
    for(const [name,x] of exposureAt){
      const o=owner[x]!,b=kernel.glm_coefficient(x);
      const at=made(`${name} | ${modifierTerm!.column}=${reference}`,o.column,o.level,reference,b,Math.sqrt(covariance(x,x)));
      // WITHIN THE MODIFIER'S REFERENCE LEVEL there is nothing to estimate when that level is the separated one, even
      // where the exposure is numeric and so is in no indicator term of its own.
      const whyHere=separated.get(x)??referenceSeparated.get(modifierTerm!.column);
      estimates.push(whyHere!==undefined?noneOf(at,whyHere):at);
      for(const i of interactionAt.filter(i=>i.x===x)){
        const sum=b+kernel.glm_coefficient(i.j),v=sumVariance(x,i.j);
        const here=made(`${name} | ${modifierTerm!.column}=${i.level}`,o.column,o.level,i.level!,sum,Math.sqrt(v));
        const why=separated.get(x)??separated.get(i.j);
        estimates.push(why!==undefined?noneOf(here,why):here);
      }
    }
  }
  const fitted={used:kernel.glm_used_rows(),strataUsed:kernel.glm_used_strata(),strataDropped:kernel.glm_dropped_strata(),multiCase:kernel.glm_multi_case_strata(),
    iterations:kernel.glm_iterations(),loglik:kernel.glm_loglik()};
  // ALPHA, read before any refit for a profile interval moves it: its Wald interval on alpha's own scale, as statsmodels gives it.
  const surveyFit=survey?(()=>{
    const per=new Map<string,Set<string>>();clusterKey.forEach(k=>{const [h]=JSON.parse(k) as [string];const set=per.get(h)??new Set();set.add(k);per.set(h,set);});
    const notUsed=chosen.kind==='hac'?'HAC':chosen.kind==='profile'?'likelihood-ratio':chosen.kind==='overdispersed'?'scaled by the dispersion':undefined;
    return {...survey,degreesOfFreedom:kernel.glm_survey_df(),clusters:kernel.glm_survey_clusters(),strata:kernel.glm_survey_strata(),
      lonely:[...per].filter(([,c])=>c.size===1).map(([h])=>h),...(notUsed?{settingNotUsed:notUsed}:{})};})():undefined;
  const nb=spec.family==='negbin'?{alpha:kernel.glm_alpha(),se:Math.sqrt(kernel.glm_alpha_variance())}:undefined;

  // LIKELIHOOD-RATIO INTERVALS: each limit is where the log-likelihood, refitted with the coefficient held there, has
  // fallen by z^2/2 from its maximum -- R's confint() for a GLM. Asymmetric on the log scale where the data are thin,
  // which is where a Wald interval misleads. Found 2026-11-04: Salmonella's published intervals are of this kind.
  if(errors.kind==='profile'){
    // THE OUTCOME ALONE HAS ONE COEFFICIENT, AND A PROFILE INTERVAL FOR IT (2026-12-21, the practitioner: "Let's solve
    // the intercept only profile"). Holding it leaves nothing to estimate, which the kernel refused: glm_reset would
    // not take a design of no columns and glm_fit returned a shape error, so the interval was impossible and the
    // Inspector stopped offering it. The kernel now fits the offset by itself and gives that fit's log-likelihood,
    // which is the number each limit is found by.
    const target=fitted.loglik-z*z/2;
    const profile=(j:number,at:number)=>{const code=fit(j,at);return code===0?kernel.glm_loglik():-Infinity;};
    for(const e of estimates){
      if(e.unavailable||e.within)continue;
      const j=columns.indexOf(e.term);
      const limit=(direction:1|-1)=>{
        // Bracket by doubling the step from the estimate, then bisect on the coefficient.
        let inner=e.coefficient,step=Math.max(e.se,1e-3),outer=e.coefficient+direction*step;
        for(let k=0;k<60&&profile(j,outer)>target;k++){inner=outer;step*=2;outer=e.coefficient+direction*step;}
        if(!(profile(j,outer)<=target))return direction>0?Infinity:-Infinity;
        for(let k=0;k<80&&Math.abs(outer-inner)>1e-9;k++){
          const mid=(inner+outer)/2;
          if(profile(j,mid)>target)inner=mid;else outer=mid;
        }
        return (inner+outer)/2;
      };
      e.lower=Math.exp(limit(-1));e.upper=Math.exp(limit(1));
    }
  }
  return {family:spec.family,measure:spec.noExposure?(spec.offset?'rate':'mean count'):spec.family==='logistic'?'odds ratio':countFamily(spec.family)?'rate ratio':'difference',estimates,
    ...(nb?{alpha:{value:nb.alpha,lower:nb.alpha-z*nb.se,upper:nb.alpha+z*nb.se,se:nb.se}}:{}),
    adjustedFor:(spec.adjust??[]).map(t=>t.column).concat(strataColumns.length?[`${strataColumns.join(' × ')} (strata)`]:[]),
    rows:{used:used.length,leftOut:input.length-used.length,reasons},
    ...(strataColumns.length?{strata:{used:fitted.strataUsed,dropped:fitted.strataDropped,...(conditional?{multiCase:fitted.multiCase}:{})}}:{}),
    iterations:fitted.iterations,loglik:fitted.loglik,dispersion,residualDf,
    ...(fittedValues?{fitted:fittedValues}:{}),
    ...(surveyFit?{survey:surveyFit}:{}),...(surveyNot?{surveyNotEstimated:surveyNot}:{}),
    errors:survey?(residualDf>0?`the survey’s design (Taylor linearization, t on ${residualDf} degree${residualDf===1?'':'s'} of freedom)`
      // NONE LEFT (PR #69's review): it said "t on -1 degrees of freedom" where the clusters less the strata were spent.
      :'the survey’s design (Taylor linearization; no degrees of freedom are left for t, so no interval or p)'):linear?`Student's t (${residualDf} degrees of freedom)`:errors.kind==='hac'?`HAC (Newey-West, Bartlett, ${errors.lag} lags)`:errors.kind==='overdispersed'
      ?`model-based, scaled by the Pearson dispersion (${dispersion.toFixed(3)})`
      :errors.kind==='profile'?'likelihood-ratio (profile)':'model-based (Wald)',
    level,columns};
}

/** Categories in R's order for a character variable: sorted, numbers as text. */
const collate=(a:string,b:string)=>a<b?-1:a>b?1:0;


/** The widget's parameters as a fit specification. */
export interface RegressionParams {family:Family;outcome:string;cases?:string[];controls?:string[];exposure:Term;
  exposureColumns?:string[];adjust:Term[];
  strata?:string|string[];offset?:string;errors:'wald'|'profile'|'overdispersed'|'hac';hacLag?:number;order?:string;level?:number;
  /** 'rows': the table's rows, each with its fitted value and residual, in place of the estimates (experiment 247). */
  gives?:'estimates'|'rows';
  /** The outcome alone: a count model with no exposure (see RegressionSpec.noExposure). */
  noExposure?:boolean;
  /** With one model per exposure column, each exposure's p adjusted over them all (stat-3); none when absent. */
  multiplicity?:'none'|'holm'|'fdr';
  /** One declared interaction: the exposure times this variable, which is one of `adjust` (ds-7). */
  interaction?:{modifier:string};
  /** The survey's design, read by a run from the table upstream and never saved (data-2). */
  survey?:SurveyColumns}
export function specFrom(params:RegressionParams):RegressionSpec{
  if(!params.outcome?.trim())throw new Error('Choose the outcome column.');
  if(!params.noExposure&&!params.exposure?.column?.trim())throw new Error('Choose the exposure column.');
  if(params.noExposure&&(params.exposureColumns?.length??0)>1)throw new Error('With no exposure there is one model: clear the other exposure columns.');
  return {family:params.family,outcome:params.outcome,...(params.cases?{cases:params.cases}:{}),...(params.controls?{controls:params.controls}:{}),
    exposure:params.exposure,adjust:params.adjust??[],...(strataOf(params.strata).length?{strata:strataOf(params.strata)}:{}),...(params.offset?{offset:params.offset}:{}),
    errors:params.family==='linear'?{kind:'model'}:params.errors==='hac'?{kind:'hac',lag:params.hacLag??0}:params.errors==='profile'?{kind:'profile'}
      :params.errors==='overdispersed'?{kind:'overdispersed'}:{kind:'model'},
    level:params.level??95,...(params.interaction?.modifier?{interaction:{modifier:params.interaction.modifier}}:{}),
    ...(params.noExposure?{noExposure:true}:{}),...(params.survey?{survey:params.survey}:{})};
}

/** A table's rows as records: each key column and the value field, by name. */
export function rowsOf(table:{keys:string[];valueField:string;rows:{key:Record<string,string>;value:number|null}[];wide?:{measureKey:string}},order?:string):Row[]{
  // ONE ROW PER RECORD OF A WIDE FILE (2026-11-30, group C of the pickers): a melted table was fitted on one row per
  // record per column, and its columns could not be named. The records are put back together, each of the file's
  // columns a variable, as the file had them.
  // Records rebuilt whatever the rows' order; two sharing every key stay two, each fitted (PR #14's Copilot review).
  const whole=wideRecords(table);
  if(whole){
    const rows=whole.records.map(r=>({...r.key,...r.values}) as Row);
    if(order)rows.sort((a,b)=>{const x=String(a[order]??''),y=String(b[order]??'');return x<y?-1:x>y?1:0;});
    return rows;
  }
  const rows=table.rows.map(row=>({...row.key,[table.valueField]:row.value}) as Row);
  if(order)rows.sort((a,b)=>{const x=String(a[order]??''),y=String(b[order]??'');return x<y?-1:x>y?1:0;});
  return rows;
}

/** THE RESULT AS A TABLE: one row per term and statistic, so Table output draws a term per row. */
/** NEGATIVE BINOMIAL'S ALPHA AND k, AS ROWS (seen failing, 2026-12-20: Hagelloch's "Mean secondary cases and their
 *  spread" showed the mean alone). Their limits are named apart, "alpha lower 95%", so the table's declared interval
 *  stays the estimate's. k = 1 / alpha, its limits the other way about; where alpha's limit is 0 or below, k's is
 *  unbounded and left empty. */
function alphaRows(result:RegressionResult):{term:string;statistic:string;value:number|null}[]{
  const a=result.alpha;if(!a)return [];
  const k=(v:number)=>v>0&&Number.isFinite(v)?1/v:null,l=result.level;
  return [{term:'alpha',statistic:'alpha',value:a.value},{term:'alpha',statistic:`alpha lower ${l}%`,value:Number.isFinite(a.lower)?a.lower:null},
    {term:'alpha',statistic:`alpha upper ${l}%`,value:Number.isFinite(a.upper)?a.upper:null},
    {term:'k',statistic:'k',value:k(a.value)},{term:'k',statistic:`k lower ${l}%`,value:k(a.upper)},{term:'k',statistic:`k upper ${l}%`,value:k(a.lower)}];
}

export function regressionTable(result:RegressionResult,columns?:Record<string,{label?:string;unit?:string;description?:string;confirmed:boolean}>){
  // EACH TERM'S MEANING, from the column it comes from, where that column has an accepted description (experiment 172).
  const meaningOf=(column:string)=>{const m=columns?.[column];if(!m?.confirmed)return '';
    const text=m.label?.trim()||m.description?.trim()||'';return text?`${text}${m.unit?.trim()?` (${m.unit.trim()})`:''}`:'';};
  const meanings=Object.fromEntries(result.estimates.map(e=>[termName(e),meaningOf(e.column)+(e.level&&meaningOf(e.column)?`: ${e.level}`:'')]).filter(([,m])=>m));
  const name=result.measure;
  const statistics:[string,(e:Estimate)=>number][]=[[name,e=>e.ratio],[`lower ${result.level}%`,e=>e.lower],
    [`upper ${result.level}%`,e=>e.upper],['p',e=>e.p]];
  // A SEPARATED TERM'S STATISTICS ARE MISSING, not NaN: it has no estimate to show.
  const rows=[...result.estimates.flatMap(e=>statistics.map(([statistic,read])=>({key:{term:termName(e),statistic},value:e.unavailable?null:read(e)}))),
    ...alphaRows(result).map(x=>({key:{term:x.term,statistic:x.statistic},value:x.value}))];
  return {kind:'data-table' as const,keys:['term','statistic'],valueField:'value',rows,rowCount:rows.length,
    missingValueCount:rows.filter(r=>r.value===null).length,
    // THE INTERVAL, DECLARED: which statistic is the estimate and which are its limits (experiment 181).
    interval:{column:'statistic',estimate:name,lower:`lower ${result.level}%`,upper:`upper ${result.level}%`,p:'p',
      level:result.level,ratio:result.family!=='linear'},
    ...(Object.keys(meanings).length?{meanings}:{})};
}

/** THE DISPERSION A POISSON INTERVAL TAKES AS 1 (audit finding stat-5, 2026-12-19). Wald and likelihood-ratio intervals
 *  assume the variance equals the mean; the Pearson dispersion says how far the counts are from that, and was computed
 *  and never shown. Stated, with no threshold: whether it is large enough to matter is the reader's judgement. Scaled
 *  and HAC intervals allow for it already, and say so in their own name. */
function takesDispersionAsOne(params:RegressionParams,dispersion:number):boolean{
  return params.family==='poisson'&&params.errors!=='overdispersed'&&params.errors!=='hac'&&Number.isFinite(dispersion);
}

/** WHAT THE DISPERSION DOES TO THE INTERVAL, in words, beside the number (the practitioner, 2026-12-19, asking how to
 *  back the figure so it is not misread): how much more the counts vary than the interval assumes, and the interval
 *  that allows for it. No threshold, no flag. */
function dispersionSentence(dispersion:number,e:Estimate,level:number,round:(v:number)=>string):string{
  const said=` Pearson dispersion ${dispersion.toFixed(3)}`;
  if(dispersion<=1)return `${said}: the counts vary no more than these intervals assume, so allowing for it changes nothing.`;
  return `${said}: the counts vary about ${dispersion.toFixed(1)} times as much as these intervals assume.`
    +(e.scaled&&!e.unavailable?` Allowing for it, ${level}% ${round(e.scaled.lower)} to ${round(e.scaled.upper)}.`:'');
}

/** EACH POISSON MODEL'S DISPERSION, AS A FINDING for the data quality tab: listed, uncoloured, with the interval that
 *  allows for it. One per fitted model; none where the intervals already allow for it or the family is not Poisson. */
export function dispersionFindings(models:readonly {column:string;result?:RegressionResult|null}[],params:RegressionParams):
  {kind:'pearson-dispersion';rows:number[];column:string;text:string}[]{
  const round=(v:number)=>Math.abs(v)>=100?v.toFixed(0):Math.abs(v)>=10?v.toFixed(1):v.toFixed(3);
  return models.flatMap(m=>{const r=m.result;if(!r||!takesDispersionAsOne(params,r.dispersion))return [];
    const e=r.estimates[0]!;
    const interval=e.unavailable?'':` ${r.level}% ${round(e.lower)} to ${round(e.upper)} taking it as 1`
      +(e.scaled&&r.dispersion>1?`; ${round(e.scaled.lower)} to ${round(e.scaled.upper)} allowing for it`:'')+'.';
    return [{kind:'pearson-dispersion' as const,rows:[],column:m.column,
      text:`${m.column}: Pearson dispersion ${r.dispersion.toFixed(3)}.${interval}`}];});
}

/** What was fitted, in a sentence a reader can check against the paper they are reproducing. */
export function regressionSentence(result:RegressionResult,params:RegressionParams):string{
  const e=result.estimates[0]!;
  const round=(v:number)=>Math.abs(v)>=100?v.toFixed(0):Math.abs(v)>=10?v.toFixed(1):v.toFixed(3);
  const model=params.family==='logistic'?(result.strata?'Conditional logistic regression':'Logistic regression'):params.family==='poisson'?'Poisson regression':params.family==='negbin'?'Negative binomial regression':'Linear regression';
  const adjusted=result.adjustedFor.length?`, adjusted for ${result.adjustedFor.join(', ')}`:', unadjusted';
  // WHY EACH ROW WAS LEFT OUT, as counted: a control group not chosen is not a missing value.
  const reasons=Object.entries(result.rows.reasons).map(([why,n])=>`${n.toLocaleString('en')} ${why}`).join('; ');
  const left=result.rows.leftOut?` ${result.rows.leftOut.toLocaleString('en')} row${result.rows.leftOut===1?'':'s'} left out: ${reasons}.`:'';
  const strata=!result.strata?'':params.family==='logistic'
    // MATCHED SETS, said as sets: one without a case or a control says nothing, and one with two cases is left out.
    ?` ${result.strata.used.toLocaleString('en')} matched set${result.strata.used===1?'':'s'}${result.strata.dropped?`, ${result.strata.dropped} without a case or without a control dropped`:''}`
      +`${result.strata.multiCase?`, ${result.strata.multiCase} set${result.strata.multiCase===1?'':'s'} with more than one case left out, its exact conditional likelihood not computed`:''}.`
    :` ${result.strata.used.toLocaleString('en')} strata${result.strata.dropped?`, ${result.strata.dropped} without events dropped`:''}.`;
  if(params.noExposure){
    const per=params.offset?` per unit of the offset (${params.offset})`:' per row';
    return `${model} of ${params.outcome}, with no exposure: ${result.measure} ${round(e.ratio)} (${result.level}% ${round(e.lower)} to ${round(e.upper)})${per}`
      +`, ${result.errors} intervals, ${result.rows.used.toLocaleString('en')} rows.${left}`
      +(takesDispersionAsOne(params,result.dispersion)?dispersionSentence(result.dispersion,e,result.level,round):'')+alphaSentence(result)+surveySentence(result);
  }
  return `${model} of ${params.outcome} on ${params.exposure.column}${adjusted}: `
    // THE TERM AS THE TABLE BELOW NAMES IT (Gemini's review of PR #51): *age_group7: 10-14*, not R's *age_group710-14*.
    +(e.unavailable?`no ${result.measure} for ${termName(e)}, ${e.unavailable}`
      :`${result.measure} ${round(e.ratio)} (${result.level}% ${round(e.lower)} to ${round(e.upper)}) for ${termName(e)}${atReference(result,params)}`)
    +`, ${result.errors} intervals, ${result.rows.used.toLocaleString('en')} rows.${strata}${left}${separatedSentence(result,e)}`
    +(params.exposure.as==='spline'?' A spline\u2019s numbers are of its basis columns, one each, not a ratio per unit: they are read together, as a curve.':'')
    +interactionSentence(result,params,e,round)+alphaSentence(result)
    +(takesDispersionAsOne(params,result.dispersion)?dispersionSentence(result.dispersion,e,result.level,round):'')+surveySentence(result);
}

/** UNDER THE SURVEY'S DESIGN, in words (data-2): how the model was fitted, the strata of one cluster, a setting not
 *  used; or why a declared design was not used. */
export function surveySentence(result:Pick<RegressionResult,'survey'|'surveyNotEstimated'|'columns'>):string{
  if(result.surveyNotEstimated)return ` ${result.surveyNotEstimated}`;
  const d=result.survey;if(!d)return '';
  const plural=(n:number,w:string)=>`${n.toLocaleString('en')} ${w}${n===1?'':'s'}`;
  const named=[d.weight?`weight ${d.weight}`:'every record weighing 1',d.stratum?`stratum ${d.stratum}`:'one stratum',
    d.cluster?`cluster ${d.cluster}`:'each record its own cluster'];
  const k=d.degreesOfFreedom-(result.columns.length-1);
  return ` Fitted under the survey’s declared design (${named.join(', ')}): the coefficients weighted, their standard errors by Taylor`
    +` linearization with clusters taken as drawn with replacement and no finite population correction, the intervals t on`
    +` ${plural(k,'degree')} of freedom: ${plural(d.clusters,'cluster')} less ${plural(d.strata,'stratum').replace(/stratums$/,'strata')},`
    +` less ${plural(result.columns.length-1,'coefficient')} beside the intercept.`
    +(d.lonely.length?` ${lonelySentence(d.stratum,d.lonely,xs=>xs.join(', ')).trim()}`:'')
    +(d.settingNotUsed?` The ${d.settingNotUsed} intervals chosen are not used under the design.`:'');
}

/** ALPHA AND k, in words (the practitioner, 2026-12-19, of negative binomial: Hagelloch's superspreading and Brazil's
 *  dengue). Alpha is how far the counts spread beyond a Poisson model's; k = 1 / alpha is the measure of overdispersion
 *  the superspreading literature reports, small where a few rows hold most of the counts. */
function alphaSentence(result:RegressionResult):string{
  const a=result.alpha;if(!a)return '';
  // AT ITS BOUNDARY (kernel/src/negbin.rs): the counts vary no more than Poisson allows, and the fit is Poisson's.
  if(a.value===0)return ' Alpha is 0: the counts vary no more than a Poisson model allows, so these are the Poisson estimates.';
  const k=(v:number)=>v>0?(1/v).toFixed(3):'unbounded';
  return ` Alpha ${a.value.toFixed(3)} (${result.level}% ${a.lower.toFixed(3)} to ${a.upper.toFixed(3)}): the variance is the mean plus ${a.value.toFixed(3)} times its square, `
    +`so k = 1 / alpha = ${k(a.value)} (${k(a.upper)} to ${k(a.lower)}); the smaller k, the more the counts are held by a few rows.`;
}

/** WITH AN INTERACTION, WHERE THE EXPOSURE'S OWN ESTIMATE HOLDS: at the modifier's reference, or where it is 0. */
function atReference(result:RegressionResult,params:RegressionParams):string{
  const m=params.interaction?.modifier;if(!m)return '';
  const reference=result.estimates.find(x=>x.within?.modifier===m&&x.term.endsWith(`=${x.within.modifierLevel}`)&&!result.estimates.some(y=>y.interaction?.modifierLevel===x.within!.modifierLevel));
  return reference?`, where ${m} is ${reference.within!.modifierLevel}, its reference`:`, where ${m} is 0`;
}
const pWords=(p:number)=>!Number.isFinite(p)?'not computed':p<0.001?'< 0.001':p.toFixed(3);
/** THE INTERACTION IN WORDS (ds-7): the exposure's estimate within each other level of a categorical modifier, with
 *  the interaction's p for each; for a numeric modifier, how the ratio changes for each unit of it. */
function interactionSentence(result:RegressionResult,params:RegressionParams,e:Estimate,round:(v:number)=>string):string{
  const m=params.interaction?.modifier;if(!m)return '';
  const mine=(x:Estimate)=>x.column===e.column&&(x.level??'')===(e.level??'');
  const terms=result.estimates.filter(x=>x.interaction&&mine(x));
  const head=` The effect of ${params.exposure.column} is allowed to differ by ${m} (an interaction)`;
  if(terms.some(x=>x.interaction!.modifierLevel===undefined)){
    const x=terms[0]!;
    return `${head}: the ${result.measure} is multiplied by ${round(x.ratio)} (${result.level}% ${round(x.lower)} to ${round(x.upper)}) for each unit of ${m}, p ${pWords(x.p)}.`
      .replace(' is multiplied by',result.family==='linear'?' changes by':' is multiplied by');
  }
  const within=terms.map(x=>{const w=result.estimates.find(y=>y.within&&mine(y)&&y.within.modifierLevel===x.interaction!.modifierLevel);
    return w?`where ${m} is ${w.within!.modifierLevel}, ${round(w.ratio)} (${result.level}% ${round(w.lower)} to ${round(w.upper)}), interaction p ${pWords(x.p)}`:'';}).filter(Boolean);
  return `${head}: ${within.join('; ')}${params.errors==='profile'?'. Within each level, the intervals are Wald':''}.`;
}

/** EVERY OTHER SEPARATED TERM, named with its reason: the sentence otherwise speaks of the first estimate only. */
function separatedSentence(result:RegressionResult,except?:Estimate):string{
  const others=result.estimates.filter(x=>x.unavailable&&x!==except);
  return others.length?` No estimate for ${others.map(x=>`${x.term} (${x.unavailable})`).join('; ')}.`:'';
}

/** THE FIT AS RDF, so the N3 & evidence view shows a regression the way it shows a two-by-two. Experiment 176.
 *  `fw:RegressionModel` states what was fitted and how; each coefficient is an `fw:EpiEstimate` that names its term,
 *  its interval method and its level. `ontology/shapes/quality-and-design.ttl` holds the receipt to that. */
/** One fitted model as RDF statements about `entity`: the model's lines, then one estimate per term. */
function modelFacts(entity:string,result:RegressionResult,params:RegressionParams,runId:string,sourceNodeId:string,
  designDeclared:boolean):{lines:string[];estimates:string}{
  const quote=(v:string)=>JSON.stringify(v);
  // xsd:double's own spellings for an unbounded profile interval; JavaScript's "Infinity" is not one.
  const num=(v:number)=>`"${v===Infinity?'INF':v===-Infinity?'-INF':Number.isNaN(v)?'NaN':v}"^^xsd:double`;
  const int=(v:number)=>`"${v}"^^xsd:integer`;
  const term=(t:Term)=>`[ fw:termAttribute ${quote(t.column)}; fw:termEntry ${quote(t.as)}`
    +(t.reference?`; fw:termReference ${quote(t.reference)}`:'')+(t.df?`; fw:termDegreesOfFreedom ${int(t.df)}`:'')
    +(t.as==='quantiles'?`; fw:termGroupCount ${int(Math.max(2,Math.round(t.groups??10)))}`:'')
    +(t.as==='numeric'&&t.per&&t.per!==1?`; fw:termPerUnits ${num(t.per)}`:'')+' ]';
  const lines=[
    `${entity} a fw:RegressionModel`,
    `prov:wasDerivedFrom <urn:fieldwork:run:${runId}:output:${sourceNodeId}>`,
    `fw:modelFamily ${quote(result.family)}`,
    `fw:outcomeAttribute ${quote(params.outcome)}`,
    ...(params.noExposure?['fw:interceptOnly true']:[`fw:exposureAttribute ${quote(params.exposure.column)}`,`fw:exposureTerm ${term(params.exposure)}`]),
    ...(params.adjust??[]).map(t=>`fw:adjustmentTerm ${term(t)}`),
    ...strataOf(params.strata).map(c=>`fw:stratumAttribute ${quote(c)}`),
    ...(params.offset?.trim()?[`fw:offsetAttribute ${quote(params.offset.trim())}`]:[]),
    `fw:errorMethod ${quote(result.errors)}`,
    `fw:usedRecordCount ${int(result.rows.used)}`,
    `fw:leftOutRecordCount ${int(result.rows.leftOut)}`,
    ...(result.strata?[`fw:usedStratumCount ${int(result.strata.used)}`,`fw:droppedStratumCount ${int(result.strata.dropped)}`]:[]),
    `fw:iterationCount ${int(result.iterations)}`,
    ...(result.family==='poisson'&&Number.isFinite(result.dispersion)?[`fw:pearsonDispersion ${num(result.dispersion)}`]:[]),
    ...(result.alpha?[`fw:negativeBinomialAlpha ${num(result.alpha.value)}`,
      ...(Number.isFinite(result.alpha.lower)?[`fw:negativeBinomialAlphaLower ${num(result.alpha.lower)}`,`fw:negativeBinomialAlphaUpper ${num(result.alpha.upper)}`]:[])]:[]),
    ...(designDeclared?[]:['fw:noDesignDeclared true']),
    // THE SURVEY'S DESIGN (data-2): the columns declared, the method, the clusters and strata held, those of one cluster.
    ...(result.survey?[...(result.survey.weight?[`fw:surveyWeightField ${quote(result.survey.weight)}`]:[]),
      ...(result.survey.stratum?[`fw:surveyStratumField ${quote(result.survey.stratum)}`]:[]),
      ...(result.survey.cluster?[`fw:surveyClusterField ${quote(result.survey.cluster)}`]:[]),
      `fw:surveyVarianceMethod ${quote('Taylor linearization of the weighted score, clusters with replacement, no finite population correction')}`,
      `fw:surveyClusterCount ${int(result.survey.clusters)}`,`fw:surveyStratumCount ${int(result.survey.strata)}`,
      `fw:surveyLonelyStratumCount ${int(result.survey.lonely.length)}`]:[]),
    ...(result.surveyNotEstimated?[`fw:surveyNotEstimated ${quote(result.surveyNotEstimated)}`]:[]),
    ...(params.interaction?.modifier?[`fw:interactionModifier ${quote(params.interaction.modifier)}`]:[]),
    // Only where an estimate was adjusted: a single model with the setting left over from several states nothing.
    ...(params.multiplicity&&params.multiplicity!=='none'&&result.estimates.some(e=>e.q!==undefined)?[`fw:multipleComparisonAdjustment ${quote(MULTIPLICITY_NAMES[params.multiplicity])}`]:[]),
  ];
  const estimates=result.estimates.map(e=>`${entity} fw:estimate [ a fw:EpiEstimate; `
    +`fw:estimateName ${quote(result.measure)}; fw:modelTerm ${quote(e.term)}; `
    +(e.unavailable?`fw:estimateUnavailable ${quote(e.unavailable)}; `
      :`fw:estimateValue ${num(e.ratio)}; fw:intervalLower ${num(e.lower)}; fw:intervalUpper ${num(e.upper)}; `
        +(e.scaled?`fw:dispersionScaledLower ${num(e.scaled.lower)}; fw:dispersionScaledUpper ${num(e.scaled.upper)}; `:'')
        +(e.q!==undefined?`fw:adjustedPValue ${num(e.q)}; `:''))
    +(e.interaction?`fw:interactionModifierLevel ${quote(e.interaction.modifierLevel??'per unit')}; `:'')
    +(e.within?`fw:withinModifierLevel ${quote(e.within.modifierLevel)}; `:'')
    +`fw:intervalMethod ${quote(e.within&&result.errors==='likelihood-ratio (profile)'?'model-based (Wald)':result.errors)}; fw:intervalLevel ${int(result.level)} ].`).join('\n');
  return {lines,estimates};
}
const PREFIXES=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
  +`@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`;

export function regressionReceipt(node:{id:string},result:RegressionResult,params:RegressionParams,runId:string,
  sourceNodeId:string,designDeclared:boolean){
  const entity=`<urn:fieldwork:run:${runId}:output:${node.id}>`;
  const {lines,estimates}=modelFacts(entity,result,params,runId,sourceNodeId,designDeclared);
  const facts=PREFIXES+lines.join(';\n  ')+'.\n'+estimates+'\n';
  return {nodeId:node.id,kind:'computation' as const,facts,rules:'',input:facts,conclusions:[],
    method:regressionSentence(result,params),
    estimates:result.estimates,columns:result.columns,rows:result.rows,errors:result.errors,
    iterations:result.iterations,dispersion:result.dispersion,...(result.strata?{strata:result.strata}:{})};
}

/** THE EXPOSURE COLUMNS, ONE MODEL EACH (experiment 185). Two or more listed fit one model per column; one, or none
 *  listed, is the single model this widget has always fitted. */

export interface ModelRow {
  column:string;
  /** Null when this column's model could not be fitted; `reason` then says why. */
  result:RegressionResult|null; reason:string|null;
  /** The shift Relate brought this column at, in days, where it recorded one. */
  shiftDays?:number;
}

/** ONE MODEL PER EXPOSURE COLUMN, EACH ON ITS OWN ROWS (experiment 185). Every model is `fitRegression` with the
 *  exposure column swapped and nothing else changed, so each leaves out only the rows its own variables are missing
 *  on: a week with no value at one shift is still in the models of the shifts that have one. Fitting all of them on
 *  the rows common to every column would be a different analysis, and is not done.
 *
 *  ONE COLUMN CANNOT SINK THE OTHERS, as with the two-by-two's several exposures: a model that cannot be fitted is a
 *  row saying why. Only when none can is the step stopped. */
export function fitEachExposure(rows:Row[],params:RegressionParams,shifts?:Record<string,number>,
  measure?:string|null):ModelRow[]{
  const columns=exposurePlan(params);
  return fittedModels(columns.map((_column,k)=>fitModel(rows,params,columns,k,shifts,measure)),params);
}
/** THE SAME FITS, ONE AT A TIME, with `before` awaited ahead of each: the run reports "model k of n" and lets the page
 *  draw it, which one synchronous call of seven Poisson fits did not (Brazil, 35 s, the practitioner 2026-11-12). */
export async function fitEachExposureStepwise(rows:Row[],params:RegressionParams,shifts:Record<string,number>|undefined,
  measure:string|null|undefined,before:(k:number,of:number)=>Promise<void>):Promise<ModelRow[]>{
  const columns=exposurePlan(params),models:ModelRow[]=[];
  for(let k=0;k<columns.length;k++){await before(k,columns.length);models.push(fitModel(rows,params,columns,k,shifts,measure));}
  return fittedModels(models,params);
}
function exposurePlan(params:RegressionParams):string[]{
  if(params.noExposure&&(params.exposureColumns?.length??0)>1)throw new Error('With no exposure there is one model: clear the other exposure columns.');
  const columns=exposureColumnsOf(params);
  const empty=columns.findIndex(c=>!c);
  if(empty>=0)throw new Error(`Exposure column ${empty+1} is not chosen.`);
  const twice=columns.find((c,i)=>columns.indexOf(c)!==i);
  if(twice)throw new Error(`"${twice}" is listed twice as an exposure.`);
  const following=(params.adjust??[]).find(t=>t.perModel&&t.perModel.length!==columns.length);
  if(following)throw new Error(`"${following.column}" follows the shift, so it needs one column for each of the `
    +`${columns.length} models; it has ${following.perModel!.length}.`);
  return columns;
}
function fitModel(rows:Row[],params:RegressionParams,columns:string[],k:number,shifts?:Record<string,number>,measure?:string|null):ModelRow{
  const column=columns[k]!,shiftDays=shifts?.[column];
  const at=shiftDays===undefined?{}:{shiftDays};
  try{
    const fitted=fitRegression(rows,specFrom(modelParams(params,k)));
    return {column,result:measure?{...fitted,measure}:fitted,reason:null,...at};
  }catch(error){return {column,result:null,reason:error instanceof Error?error.message:String(error),...at};}
}
function fittedModels(models:ModelRow[],params:RegressionParams):ModelRow[]{
  if(!models.some(m=>m.result))throw new Error(`No exposure column could be fitted: `
    +models.map(m=>`${m.column} (${m.reason})`).join('; '));
  return adjustAcrossModels(models,params.multiplicity??'none');
}
/** EVERY EXPOSURE TERM'S p, ADJUSTED TOGETHER (stat-3): the family is each fitted model's exposure terms, a category's
 *  levels each one of them; a term with no estimate is not counted. 'none' leaves every estimate as it was. */
export function adjustAcrossModels(models:ModelRow[],method:NonNullable<RegressionParams['multiplicity']>):ModelRow[]{
  if(method==='none')return models;
  const at:{m:number;e:number}[]=[],ps:number[]=[];
  models.forEach((m,i)=>m.result?.estimates.forEach((e,j)=>{if(e.column===m.column&&!e.interaction&&!e.within&&!e.unavailable&&Number.isFinite(e.p)){at.push({m:i,e:j});ps.push(e.p);}}));
  const qs=adjustedP(ps,method);
  const out=models.map(m=>m.result?{...m,result:{...m.result,estimates:m.result.estimates.map(e=>({...e}))}}:m);
  at.forEach(({m,e},k)=>{out[m]!.result!.estimates[e]!.q=qs[k]!;});
  return out;
}
const qWords=(q:number)=>q<0.001?'q < 0.001':`q ${q.toFixed(3)}`;

/** MODEL k's OWN SETTINGS: the k-th exposure column, and the k-th column of every adjustment that follows the shift.
 *  Everything else is the same in every model. */

/** A shift column's name without its shift: `precip_total_semana_-14d` is `precip_total_semana`. */
const unshifted=(column:string)=>column.replace(/_[+-]?\d+d$/,'');

/** THE MODELS AS ONE LONG TABLE: a row per model, term and statistic, with the exposure column as a key, the shift as
 *  a number where Relate recorded one, and whether the term is the model's exposure or something it is adjusted for.
 *  The shape the lag chart reads, so no Append rows is needed to stack the models. */
export function regressionsTable(models:ModelRow[],columns?:Record<string,{label?:string;unit?:string;description?:string;confirmed:boolean}>){
  const first=models.find(m=>m.result)!.result!;
  const name=first.measure,level=first.level;
  const shifted=models.some(m=>m.shiftDays!==undefined);
  const statistics:[string,(e:Estimate)=>number][]=[[name,e=>e.ratio],[`lower ${level}%`,e=>e.lower],
    [`upper ${level}%`,e=>e.upper],['p',e=>e.p]];
  const rows:DataTableRow[]=[];
  const adjustedOver=models.some(m=>m.result?.estimates.some(e=>e.q!==undefined));
  for(const m of models){
    const keyOf=(term:string,role:string,statistic:string)=>({exposure:m.column,
      ...(shifted?{shift_days:m.shiftDays===undefined?'':String(m.shiftDays)}:{}),role,term,statistic});
    if(!m.result){for(const [statistic] of statistics)rows.push({key:keyOf(m.column,'exposure',statistic),value:null});continue;}
    for(const e of m.result.estimates){
      for(const [statistic,read] of statistics)
        rows.push({key:keyOf(termName(e),e.interaction?'interaction':e.within?'within a level':e.column===m.column?'exposure':'adjusted for',statistic),value:e.unavailable?null:read(e)});
      if(adjustedOver)if(e.column===m.column&&!e.interaction&&!e.within)rows.push({key:keyOf(termName(e),'exposure','q'),value:e.q??null});
    }
    for(const x of alphaRows(m.result))rows.push({key:keyOf(x.term,'dispersion',x.statistic),value:x.value});
  }
  const single=regressionTable(first,columns);
  const meanings=Object.assign({},...models.filter(m=>m.result).map(m=>(regressionTable(m.result!,columns) as {meanings?:Record<string,string>}).meanings??{}));
  return {kind:'data-table' as const,keys:['exposure',...(shifted?['shift_days']:[]),'role','term','statistic'],
    valueField:'value',rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length,
    interval:single.interval,
    ...(shifted?{numericKeys:{shift_days:'days'}}:{}),
    ...(Object.keys(meanings).length?{meanings}:{})};
}
type DataTableRow={key:Record<string,string>;value:number|null};

/** What was fitted, model by model, with the number of intervals said and that none is adjusted for it. */
export function regressionsSentence(models:ModelRow[],params:RegressionParams):string{
  // BY SIZE, WHATEVER THE SIGN, as regressionSentence rounds (the review of PR #39: -15.2345 was given three places).
  const round=(v:number)=>Math.abs(v)>=100?v.toFixed(0):Math.abs(v)>=10?v.toFixed(1):v.toFixed(3);
  const first=models.find(m=>m.result)!.result!;
  const model=params.family==='logistic'?'logistic regressions':params.family==='poisson'?'Poisson regressions':params.family==='negbin'?'negative binomial regressions':'linear regressions';
  // AN ADJUSTMENT THAT FOLLOWS THE SHIFT is named once, as the column without its shift, "at its own shift".
  const firstFitted=models.findIndex(m=>m.result);
  const followed=new Map((params.adjust??[]).filter(t=>t.perModel).map(t=>[t.perModel![firstFitted]!,t]));
  const named=first.adjustedFor.map(c=>followed.has(c)?`${unshifted(c)} at its own shift`:c);
  const adjusted=named.length?`, each adjusted for ${named.join(', ')}`:', each unadjusted';
  // EACH MODEL'S OWN COUNTS: rows, strata and dispersion differ from model to model, so none is stated once for all.
  const dispersed=/\(\d+(\.\d+)?\)$/.test(first.errors)||takesDispersionAsOne(params,first.dispersion);
  const fitted=models.filter(m=>m.result).map(m=>{const r=m.result!,e=r.estimates[0]!;
    return `${m.column}: ${e.unavailable?`no estimate, ${e.unavailable},`:`${round(e.ratio)} (${round(e.lower)} to ${round(e.upper)})${e.q!==undefined?`, ${qWords(e.q)}`:''}`} for ${e.level!==undefined&&e.level!==''?e.level:e.term}, `
      +`${r.rows.used.toLocaleString('en')} rows${r.rows.leftOut?`, ${r.rows.leftOut.toLocaleString('en')} left out`:''}`
      +(r.strata?`, ${r.strata.used.toLocaleString('en')} strata${r.strata.dropped?`, ${r.strata.dropped.toLocaleString('en')} without events dropped`:''}`:'')
      +(dispersed?`, dispersion ${r.dispersion.toFixed(3)}`:'')
      // EACH MODEL'S OWN ALPHA, as its dispersion is said (seen failing, 2026-12-20: Brazil's seven stated none).
      +(r.alpha?r.alpha.value===0?', alpha 0':`, alpha ${r.alpha.value.toFixed(3)}, k ${(1/r.alpha.value).toFixed(3)}`:'')
      +(r.estimates.some(x=>x.unavailable&&x!==e)?`, no estimate for ${r.estimates.filter(x=>x.unavailable&&x!==e).map(x=>x.term).join(', ')} (separated)`:'');});
  const failed=models.filter(m=>!m.result);
  const method=params.multiplicity??'none';
  const tested=models.reduce((s,m)=>s+(m.result?.estimates.filter(e=>e.q!==undefined).length??0),0);
  return `${models.length} ${model} of ${params.outcome}, one per exposure column and each on its own rows${adjusted}; `
    +`${first.measure}, ${dispersed?first.errors.replace(/the Pearson dispersion \(\d+(\.\d+)?\)$/,"each model's Pearson dispersion"):first.errors} intervals. ${fitted.join('. ')}. `
    +(method==='none'?`${fitted.length} ${first.level}% intervals, none adjusted for the number of comparisons.`
      :`Each exposure's p adjusted over the ${tested} exposure ${tested===1?'term':'terms'} by ${method==='holm'?"Holm's method, so the chance that any is below 0.05 by chance alone is at most 0.05":"Benjamini and Hochberg's method, so about one in twenty of those below 0.05 is expected to be by chance"}, and given as q; the ${fitted.length} ${first.level}% intervals are not adjusted.`)
    +(takesDispersionAsOne(params,first.dispersion)?' Each takes its Pearson dispersion as 1.':'')
    // THE DESIGN, said once from the first model fitted: every model reads the same declared columns.
    +surveySentence(first)
    +(failed.length?` Not fitted: ${failed.map(m=>`${m.column} (${m.reason})`).join('; ')}`:'');
}

/** EVERY MODEL IN ONE RECEIPT, each its own `fw:RegressionModel` with its own exposure, so the shapes hold each as
 *  they hold one. A model that could not be fitted has no statement: it has nothing the shapes could check. */
export function regressionsReceipt(node:{id:string},models:ModelRow[],params:RegressionParams,runId:string,
  sourceNodeId:string,designDeclared:boolean,method:string){
  const blocks=models.flatMap((m,i)=>{
    if(!m.result)return [];
    const entity=`<urn:fieldwork:run:${runId}:output:${node.id}:model:${i+1}>`;
    const {lines,estimates}=modelFacts(entity,m.result,modelParams(params,i),runId,sourceNodeId,designDeclared);
    return [lines.join(';\n  ')+'.\n'+estimates];
  });
  const facts=PREFIXES+blocks.join('\n')+'\n';
  return {nodeId:node.id,kind:'computation' as const,facts,rules:'',input:facts,conclusions:[],method,
    models:models.map(m=>({column:m.column,...(m.shiftDays!==undefined?{shiftDays:m.shiftDays}:{}),
      ...(m.result?{estimates:m.result.estimates,rows:m.result.rows,errors:m.result.errors,iterations:m.result.iterations,
        dispersion:m.result.dispersion,...(m.result.strata?{strata:m.result.strata}:{})}:{reason:m.reason})}))};
}

/** THE ROWS WITH THEIR FITTED VALUES AND RESIDUALS (experiment 247; the practitioner, 2026-12-08: "Yes, in 0.222"):
 *  each row as it came, read one record a row as the fit read it, with two columns more: `fitted`, the model's value
 *  for the row, and `residual`, the outcome less it, on the outcome's own scale. A row left out of the fit keeps its
 *  place with both empty. Handed on wide, as the file's records, so Join a table to the study area can key on it. */
export function rowsWithResiduals(table:{keys:string[];valueField:string;rows:{key:Record<string,string>;value:number|null}[];wide?:{measureKey:string;keys?:string[]}},
  rows:Row[],result:RegressionResult,outcome:string,family:Family,coded?:{cases?:readonly string[];controls?:readonly string[]}){
  if(!result.fitted)throw new Error('With strata, each fitted value is within its stratum, so no row is given a residual. Remove the strata to give rows.');
  const whole=wideRecords(table);
  const measureKey=whole?table.wide!.measureKey:'column';
  const subject=whole?whole.subject:table.keys;
  const columns=whole?whole.columns:[table.valueField];
  // TWO COLUMNS MORE, NEVER A SECOND OF THE SAME NAME (a second review of PR #39): a file with its own "residual" gave
  // each record two, and read back as twice the records.
  for(const made of ['fitted','residual'])if(columns.includes(made)||subject.includes(made))
    throw new Error(`The table already has a column "${made}". Rename it before this step, or give the estimates.`);
  // A LOGISTIC OUTCOME AS THE FIT READ IT: a case 1, a control 0. Its residual is that less the fitted probability.
  const observed=(row:Row)=>{
    if(family==='logistic'){const v=asText(row[outcome]);
      return coded?.cases?.includes(v)?1:coded?.controls?.includes(v)?0:null;}
    const v=typeof row[outcome]==='number'?row[outcome] as number:Number(row[outcome]);
    return Number.isFinite(v)?v:null;};
  const out:{key:Record<string,string>;value:number|null}[]=[];
  rows.forEach((row,i)=>{
    const key=Object.fromEntries(subject.map(k=>[k,row[k]===null||row[k]===undefined?'':String(row[k])]));
    for(const c of columns){const v=row[c];out.push({key:{...key,[measureKey]:c},value:typeof v==='number'?v:v===null||v===undefined||v===''?null:Number(v)});}
    const fitted=result.fitted![i]??null,y=observed(row);
    out.push({key:{...key,[measureKey]:'fitted'},value:fitted});
    out.push({key:{...key,[measureKey]:'residual'},value:fitted!==null&&y!==null?y-fitted:null});
  });
  return {kind:'data-table' as const,keys:[...subject,measureKey],valueField:'value',rows:out,rowCount:out.length,
    missingValueCount:out.filter(r=>r.value===null).length,wide:{keys:subject,measureKey,subjectKeys:subject}};
}

