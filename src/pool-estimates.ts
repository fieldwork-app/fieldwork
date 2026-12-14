/** POOL ESTIMATES ACROSS STUDIES (experiment 245, admitted 2026-12-08). A table of studies, each with the events and the
 *  total of a proportion, pooled on the logit scale with a random effect for the difference between studies. The
 *  arithmetic is the kernel's (kernel/src/pool.rs); this reads the studies, says what it could not pool and why, and
 *  writes the table, the sentence and the receipt.
 *
 *  WHAT IT IS NOT. Totalling events over totals across studies, then a Rate, gives a crude proportion with no
 *  between-study variance; this says "pooled, random effects" and names its scale, estimator and interval, so the two are
 *  never read as one. It pools what it is given: pretreatment and acquired resistance, or two drug classes, are pooled
 *  apart by choosing them in Select rows first, or by grouping on the column that sets them apart. */
import {kernel} from './kernel.js';
import {Z_FOR_LEVEL} from './epi-estimate.js';
import type {Receipt} from './results.js';
import type {DataTable,TableFinding} from './data-table.js';

export const POOL_ESTIMATORS=['paule-mandel','dersimonian-laird'] as const;
export type PoolEstimator=typeof POOL_ESTIMATORS[number];
export const ESTIMATOR_WORDS:Record<PoolEstimator,string>={'paule-mandel':'Paule-Mandel','dersimonian-laird':'DerSimonian-Laird'};
/** THE MODEL (2026-12-09): the logit with inverse-variance weights, or the binomial-normal model by maximum likelihood,
 *  which Lin and Chu prefer and which needs no correction at zero. Absent is the logit, as every saved step was. */
export const POOL_MODELS=['logit','binomial-normal'] as const;
export type PoolModel=typeof POOL_MODELS[number];
export const MODEL_WORDS:Record<PoolModel,string>={logit:'Logit, inverse-variance weights','binomial-normal':'Binomial-normal, maximum likelihood'};
export const POOL_LEVEL=95;
export const POOLED_LABEL='Pooled, random effects';

export interface PoolOptions {studyField:string;eventsField:string;totalField:string;groupBy?:string;
  estimator:PoolEstimator;hartungKnapp:boolean;model?:PoolModel}
export interface PooledStudy {study:string;events:number;total:number;proportion:number;lower:number;upper:number;
  /** Its share of the weight, 0 to 1. None under the binomial-normal model, which has no inverse-variance weights. */
  weight?:number;
  /** 0.5 was added to its events and non-events: it had none, or all. Under the binomial-normal model, for its own
   *  interval only. */
  corrected:boolean}
export interface PooledGroup {label:string;studies:PooledStudy[];
  proportion:number;lower:number;upper:number;
  /** Undefined under three studies. */
  predictionLower?:number;predictionUpper?:number;
  tau2:number;i2:number;q:number;df:number;qp:number;
  /** What q is: Cochran's Q on the logits, or the likelihood ratio of each study its own proportion against one for all. */
  heterogeneity:'cochran-q'|'likelihood-ratio';
  /** The pooled logit and its random-effects standard error, for the test between groups. */
  logit:number;seRandom:number}
export interface PoolResult {options:PoolOptions;groups:PooledGroup[];
  /** Studies left out, each with why: no proportion can be read from it. Never refused, always said. */
  excluded:{study:string;why:string}[];
  /** A study appearing more than once in one pool: kept, and named, since its estimates are not independent. */
  repeated:{group:string;study:string}[];
  /** Groups with fewer than two studies, which cannot be pooled. */
  unpooled:{group:string;studies:number}[];
  /** Cochran's Q between the groups' pooled estimates, where there are two or more groups. */
  between?:{q:number;df:number;p:number}}

const expit=(x:number)=>1/(1+Math.exp(-x));
/** A plain whole count: a number, or a numeral written as text. */
const countOf=(raw:unknown):number|undefined=>{
  const n=typeof raw==='number'?raw:typeof raw==='string'&&/^\s*\d+(\.0+)?\s*$/.test(raw)?Number(raw):NaN;
  return Number.isFinite(n)&&Number.isInteger(n)&&n>=0?n:undefined;
};

export function validatePoolOptions(o:Partial<PoolOptions>):asserts o is PoolOptions{
  if(!o.studyField)throw new Error('Choose the column that names each study.');
  if(!o.eventsField)throw new Error('Choose the column of events: those with the outcome in each study.');
  if(!o.totalField)throw new Error('Choose the column of totals: those tested in each study.');
  if(o.eventsField===o.totalField)throw new Error('The events and the total are two different columns.');
  if(o.model!==undefined&&!POOL_MODELS.includes(o.model))throw new Error(`Choose the model: ${POOL_MODELS.map(m=>MODEL_WORDS[m]).join(' or ')}.`);
  if(!POOL_ESTIMATORS.includes(o.estimator as PoolEstimator))
    throw new Error(`Choose the between-study variance estimator: ${POOL_ESTIMATORS.map(e=>ESTIMATOR_WORDS[e]).join(' or ')}.`);
}

/** Pool each group's studies in the kernel. */
function poolOne(label:string,studies:{study:string;events:number;total:number}[],o:PoolOptions):PooledGroup{
  const k=studies.length,z=Z_FOR_LEVEL[POOL_LEVEL]!;
  if(!kernel.pool_prepare(k))throw new Error('There is not enough memory for these studies.');
  new Float64Array(kernel.memory.buffer,kernel.pool_ptr(0),2*k).set([...studies.map(s=>s.events),...studies.map(s=>s.total)]);
  const bn=o.model==='binomial-normal';
  const code=kernel.pool_run(bn?2:o.estimator==='paule-mandel'?0:1,o.hartungKnapp?1:0,1-POOL_LEVEL/100,z);
  if(code===-5)throw new Error(`The studies of ${label} could not be pooled by the binomial-normal model: the likelihood rises without end as the between-study variance grows. Try the logit model.`);
  if(code===-3&&bn)throw new Error(`The studies of ${label} have no events at all, or only events: there is no proportion to pool.`);
  if(code<0)throw new Error(`The studies of ${label} could not be pooled (kernel code ${code}).`);
  const out=new Float64Array(kernel.memory.buffer,kernel.pool_ptr(1),4*k+12).slice(),s=out.subarray(4*k);
  return {label,
    studies:studies.map((study,i)=>{const y=out[4*i]!,v=out[4*i+1]!;
      return {...study,proportion:study.events/study.total,lower:expit(y-z*Math.sqrt(v)),upper:expit(y+z*Math.sqrt(v)),
        ...(bn?{}:{weight:out[4*i+2]!}),corrected:out[4*i+3]===1};}),
    proportion:expit(s[0]!),lower:expit(s[2]!),upper:expit(s[3]!),
    ...(Number.isNaN(s[4]!)?{}:{predictionLower:expit(s[4]!),predictionUpper:expit(s[5]!)}),
    tau2:s[6]!,i2:s[7]!,q:s[8]!,df:s[9]!,qp:s[10]!,heterogeneity:bn?'likelihood-ratio':'cochran-q',logit:s[0]!,seRandom:s[11]!};
}

/** The studies, one record each, pooled within each group (or all together). */
export function poolEstimates(records:Record<string,unknown>[],o:PoolOptions):PoolResult{
  validatePoolOptions(o);
  const excluded:PoolResult['excluded']=[],byGroup=new Map<string,{study:string;events:number;total:number}[]>();
  records.forEach((r,i)=>{
    const study=String(r[o.studyField]??'').trim()||`row ${i+1}`;
    const events=countOf(r[o.eventsField]),total=countOf(r[o.totalField]);
    const why=events===undefined?`its ${o.eventsField} is not a whole count`:total===undefined?`its ${o.totalField} is not a whole count`
      :total===0?`its ${o.totalField} is 0`:events>total?`its ${o.eventsField} is more than its ${o.totalField}`:'';
    if(why){excluded.push({study,why});return;}
    const group=o.groupBy?String(r[o.groupBy]??'').trim()||'(none)':'all';
    if(!byGroup.has(group))byGroup.set(group,[]);
    byGroup.get(group)!.push({study,events:events!,total:total!});
  });
  const repeated:PoolResult['repeated']=[],unpooled:PoolResult['unpooled']=[],groups:PooledGroup[]=[];
  for(const [group,studies] of [...byGroup].sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}))){
    const seen=new Set<string>();
    for(const s of studies){if(seen.has(s.study))repeated.push({group,study:s.study});seen.add(s.study);}
    if(studies.length<2){unpooled.push({group,studies:studies.length});continue;}
    groups.push(poolOne(group,studies,o));
  }
  if(!groups.length)throw new Error(excluded.length&&!byGroup.size
    ?`No study gives a proportion: ${excluded.map(e=>`${e.study}, ${e.why}`).join('; ')}.`
    :'Pooling needs at least two studies in a group.');
  // COCHRAN'S Q BETWEEN GROUPS: their pooled logits weighted by their random-effects precision, on G - 1.
  let between:PoolResult['between'];
  if(groups.length>=2){
    const w=groups.map(g=>1/(g.seRandom*g.seRandom)),sw=w.reduce((a,b)=>a+b,0);
    const mean=groups.reduce((a,g,i)=>a+w[i]!*g.logit,0)/sw;
    const q=groups.reduce((a,g,i)=>a+w[i]!*(g.logit-mean)**2,0),df=groups.length-1;
    between={q,df,p:kernel.chi_square_p_value_df(q,df)};
  }
  return {options:o,groups,excluded,repeated,unpooled,...(between?{between}:{})};
}

const lowerName=`lower ${POOL_LEVEL}%`,upperName=`upper ${POOL_LEVEL}%`;
/** ONE ROW PER STUDY OR POOL AND STATISTIC, the interval declared, as Rate's is: Chart draws each estimate with its limits. */
export function poolTable(result:PoolResult):DataTable&{pool:PoolResult}{
  const o=result.options,grouped=!!o.groupBy;
  const keys=[...(grouped?[o.groupBy!]:[]),o.studyField,'statistic'];
  const rows:DataTable['rows']=[];
  const add=(group:string,study:string,pairs:[string,number|undefined][])=>{for(const [statistic,value] of pairs)
    rows.push({key:{...(grouped?{[o.groupBy!]:group}:{}),[o.studyField]:study,statistic},value:value===undefined?null:value});};
  for(const g of result.groups){
    for(const s of g.studies)add(g.label,s.study,[['proportion',s.proportion],[lowerName,s.lower],[upperName,s.upper],
      ...(s.weight===undefined?[]:[['weight (%)',100*s.weight] as [string,number]])]);
    add(g.label,POOLED_LABEL,[['proportion',g.proportion],[lowerName,g.lower],[upperName,g.upper],
      [`prediction lower ${POOL_LEVEL}%`,g.predictionLower],[`prediction upper ${POOL_LEVEL}%`,g.predictionUpper]]);
  }
  // ON THE DATA QUALITY TAB (experiment 245, D3): what was left out, and what is not independent. Kept, and said.
  const findings:TableFinding[]=[...result.excluded.map(e=>({kind:'excluded-study' as const,rows:[],column:o.studyField,value:e.study,
      text:`${e.study} is left out: ${e.why}.`})),
    ...result.repeated.map(r=>({kind:'repeated-study' as const,rows:[],column:o.studyField,value:r.study,
      text:`${r.study} appears more than once in one pool${grouped?` (${r.group})`:''}: its estimates are not independent.`}))];
  return {kind:'data-table',keys,valueField:'value',unit:'proportion',rows,rowCount:rows.length,...(findings.length?{findings}:{}),
    missingValueCount:rows.filter(r=>r.value===null).length,
    interval:{column:'statistic',estimate:'proportion',lower:lowerName,upper:upperName,level:POOL_LEVEL,ratio:false},pool:result} as never;
}

const pct=(x:number)=>`${(100*x).toFixed(1)}%`;
/** What the step did, in one line per pool, then what it left out. */
export function poolSentence(result:PoolResult):string{
  const o=result.options;
  const said=result.groups.map(g=>`${o.groupBy?`${g.label}: `:''}${pct(g.proportion)} (${POOL_LEVEL}% interval ${pct(g.lower)} to ${pct(g.upper)})`
    +` from ${g.studies.length} studies, I² ${Math.round(100*g.i2)}%`
    +(g.predictionLower===undefined?'':`, prediction interval ${pct(g.predictionLower)} to ${pct(g.predictionUpper!)}`));
  const bn=o.model==='binomial-normal';
  const method=bn?`Pooled on the logit scale, random effects, binomial-normal model, maximum likelihood, `
      +(o.hartungKnapp?'interval on t with k - 1 degrees of freedom':'normal interval')
    :`Pooled on the logit scale, random effects, ${ESTIMATOR_WORDS[o.estimator]}, `
      +(o.hartungKnapp?'modified Hartung-Knapp interval':'normal interval');
  const corrected=bn?0:result.groups.reduce((n,g)=>n+g.studies.filter(s=>s.corrected).length,0);
  const few=result.groups.some(g=>g.studies.length<=5);
  return [said.join('. ')+'.',method+'.',
    ...(bn?[result.groups.map(g=>`${o.groupBy?`${g.label}: `:''}likelihood ratio test of heterogeneity ${g.q.toFixed(2)} on ${g.df} df, p ${g.qp<0.0001?'< 0.0001':g.qp.toFixed(4)}`).join('; ')+'.']:[]),
    ...(result.between?[`Between groups, Q ${result.between.q.toFixed(2)} on ${result.between.df} df, p ${result.between.p<0.0001?'< 0.0001':result.between.p.toFixed(4)}.`]:[]),
    ...(corrected?[`${corrected} ${corrected===1?'study has':'studies have'} no events or all events: 0.5 was added to events and non-events.`]:[]),
    ...(few&&o.hartungKnapp?['With five or fewer studies of unequal size, even this interval may be unreliable.']:[]),
    ...(result.repeated.length?[`${result.repeated.map(r=>r.study).join(', ')} appear${result.repeated.length===1?'s':''} more than once in one pool; the estimates are not independent.`]:[]),
    ...(result.unpooled.length?[`Not pooled, with fewer than two studies: ${result.unpooled.map(u=>u.group).join(', ')}.`]:[]),
    ...(result.excluded.length?[`Left out: ${result.excluded.map(e=>`${e.study}, ${e.why}`).join('; ')}.`]:[])].join(' ');
}

export function poolReceipt(node:{id:string},result:PoolResult,runId:string,source:string):Receipt{
  const base=`urn:fieldwork:run:${runId}:`,entity=`<${base}output:${node.id}>`,activity=`<${base}output:${node.id}:activity>`;
  const quote=(value:string)=>JSON.stringify(value),num=(x:number)=>`"${x}"^^xsd:double`,o=result.options,bn=o.model==='binomial-normal';
  let facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n'
    +`${activity} a fw:PoolingComputation, prov:Activity; prov:used <${base}output:${source}>; `
    +`fw:studyField ${quote(o.studyField)}; fw:eventsField ${quote(o.eventsField)}; fw:totalField ${quote(o.totalField)}; `
    +`fw:poolingScale "logit"; `+(bn?`fw:poolingModel "binomial-normal"; fw:tau2Estimator "maximum likelihood"; `
      +`fw:intervalMethod ${quote(o.hartungKnapp?'t, k - 1 degrees of freedom':'normal')}; `
      :`fw:tau2Estimator ${quote(ESTIMATOR_WORDS[o.estimator])}; fw:intervalMethod ${quote(o.hartungKnapp?'modified Hartung-Knapp':'normal')}; `)
    +`fw:intervalLevel ${num(POOL_LEVEL)}.\n`
    +`${entity} a fw:PoolingResult, prov:Entity; prov:wasGeneratedBy ${activity}; `
    +`fw:excludedStudyCount "${result.excluded.length}"^^xsd:integer`
    // HOW MANY WERE CORRECTED, as the method sentence says it (0.229): each study says whether, and no fact said how many.
    +(bn?'':`; fw:continuityCorrectedStudyCount "${result.groups.reduce((n,g)=>n+g.studies.filter(s=>s.corrected).length,0)}"^^xsd:integer`)
    +(result.between?`; fw:betweenGroupQ ${num(result.between.q)}; fw:betweenGroupP ${num(result.between.p)}`:'')+'.\n';
  for(const [index,g] of result.groups.entries()){
    const pool=`<${base}output:${node.id}:pool:${index}>`;
    facts+=`${entity} fw:pooledGroup ${pool}.\n${pool} a fw:PooledGroup; fw:groupLabel ${quote(g.label)}; `
      +`fw:studyCount "${g.studies.length}"^^xsd:integer; fw:pooledProportion ${num(g.proportion)}; `
      +`fw:intervalLower ${num(g.lower)}; fw:intervalUpper ${num(g.upper)}; `
      +(g.predictionLower===undefined?'':`fw:predictionLower ${num(g.predictionLower)}; fw:predictionUpper ${num(g.predictionUpper!)}; `)
      +`fw:betweenStudyVariance ${num(g.tau2)}; fw:iSquared ${num(g.i2)}; `
      +(g.heterogeneity==='cochran-q'?`fw:cochranQ ${num(g.q)}; fw:cochranQp ${num(g.qp)}.\n`
        :`fw:likelihoodRatioHeterogeneity ${num(g.q)}; fw:likelihoodRatioHeterogeneityP ${num(g.qp)}.\n`);
    for(const [i,s] of g.studies.entries())
      facts+=`${pool} fw:pooledStudy ${pool.slice(0,-1)}:study:${i}>.\n${pool.slice(0,-1)}:study:${i}> a fw:PooledStudy; `
        +`fw:studyLabel ${quote(s.study)}; fw:eventsCount "${s.events}"^^xsd:integer; fw:totalCount "${s.total}"^^xsd:integer; `
        +(s.weight===undefined?'':`fw:studyWeight ${num(s.weight)}; `)+`fw:continuityCorrected ${s.corrected}.\n`;
  }
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:bn?`Proportions of ${o.eventsField} in ${o.totalField}, pooled across studies by the binomial-normal model: each `
      +`study's events binomial on its own logit, the logits normal about the pooled one, fitted by maximum likelihood with `
      +`adaptive Gauss-Hermite quadrature. ${POOL_LEVEL}% interval and prediction interval ${o.hartungKnapp?'on t with k - 1 degrees of freedom':'on the normal'}; `
      +`I² from the typical within-study variance; heterogeneity by the likelihood ratio test. No correction at zero; a `
      +`study with no events or all events has 0.5 added for its own interval only.`
    :`Proportions of ${o.eventsField} in ${o.totalField}, pooled across studies on the logit scale with a random effect: `
      +`between-study variance by ${ESTIMATOR_WORDS[o.estimator]}, ${POOL_LEVEL}% interval by ${o.hartungKnapp?'the modified Hartung-Knapp':'the normal'}, `
      +`prediction interval on k - 2 degrees of freedom where there are three studies or more. A study with no events or all `
      +`events has 0.5 added to its events and non-events. Each study's own interval is on the logit scale.`} as Receipt;
}
