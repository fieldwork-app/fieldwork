import type {DataTable} from './data-table.js';
import type {EpiEstimate} from './epi-estimate.js';
import type {TwoByTwoRequest,TwoByTwoResult} from './two-by-two.js';
import {surveyContrast,surveyEstimate,lonelySentence,type SurveyRow} from './survey-design.js';

/** TWO-BY-TWO UNDER A SURVEY'S DESIGN (data-2, 2026-12-27; stat-1's order, decided 2026-12-19: intervals from the
 *  weights, strata and clusters themselves). Where the line list declares a weight, a stratum or a cluster (Describe
 *  columns…), each group's risk is its weighted share of cases, and the risk difference, risk ratio and odds ratio are
 *  the contrast of the two risks, their standard errors by Taylor linearization in the kernel (kernel/src/survey.rs's
 *  contrast), clusters taken as drawn with replacement, no finite population correction, intervals t on the degrees of
 *  freedom of the clusters and strata holding either group. Each group's risk has Korn and Graubard's interval, as
 *  Descriptive statistics gives a percent's.
 *
 *  ONLY ONE ROW PER SUBJECT, ONE EXPOSURE, AND NO STRATA OR MATCHED SETS: a table of counts has no records to weigh, and
 *  the Mantel-Haenszel and matched figures are not estimated under a design. Said, not refused. The measures follow
 *  what the study design reports: each is added beside the unweighted estimate of its name, and only where that one is
 *  kept. */
export interface TwoByTwoDesign {weight?:string; stratum?:string; cluster?:string}
export interface SurveyRisk {risk:number; se:number; lower:number|null; upper:number|null; degreesOfFreedom:number; designEffect:number|null; records:number}
export interface TwoByTwoSurvey {
  design:TwoByTwoDesign; level:number; leftOut:number; lonely:string[];
  exposed:SurveyRisk|null; unexposed:SurveyRisk|null; degreesOfFreedom:number; refused?:string;
  estimates:EpiEstimate[]; sentence:string;
}
export const designDeclared=(d:TwoByTwoDesign|undefined):d is TwoByTwoDesign=>!!(d&&(d.weight||d.stratum||d.cluster));
export const UNDER_DESIGN=', under the survey’s design';

const absent=(v:unknown)=>v===null||v===undefined||String(v).trim()==='';
const asNumber=(v:unknown)=>{if(absent(v))return undefined;const n=typeof v==='number'?v:Number(String(v).trim());return Number.isFinite(n)?n:undefined;};
const plural=(n:number,word:string)=>`${n.toLocaleString('en-US')} ${word}${n===1?'':'s'}`;
const list=(items:readonly string[])=>items.length<2?items.join(''):`${items.slice(0,-1).join(', ')} and ${items.at(-1)}`;
const read=(v:number)=>Number.isFinite(v)?v:null;

/** WHY A DECLARED DESIGN GIVES NO SURVEY FIGURES for this request, or undefined where it gives them. */
export function surveyNotEstimated(request:TwoByTwoRequest&{exposureColumns?:string[]}):string|undefined{
  if(request.unitsAtRiskValue!==undefined)return 'The table declares a survey’s design; events over units at risk are not estimated under it.';
  if(!request.rowsAreSubjects)return 'The table declares a survey’s design, and its rows are counts, not subjects, so nothing is estimated under it.';
  if(request.stratumColumn)return 'The table declares a survey’s design; the Mantel-Haenszel figures across strata are not estimated under it.';
  if(request.matchColumn)return 'The table declares a survey’s design; matched sets are not estimated under it.';
  if((request.exposureColumns?.length??0)>1)return 'The table declares a survey’s design; several exposures at once are not estimated under it.';
  return undefined;
}

/** The survey figures, and the estimates to add to `result`'s after the study design has been read. */
export function twoByTwoSurvey(table:DataTable,request:TwoByTwoRequest,result:Pick<TwoByTwoResult,'estimates'>,design:TwoByTwoDesign):TwoByTwoSurvey{
  const columns=[...table.keys,table.valueField];
  for(const c of [design.weight,design.stratum,design.cluster])if(c&&!columns.includes(c))
    throw new Error(`The design names "${c}", and the table has no such column. Its columns are: ${columns.join(', ')}.`);
  const at=(row:DataTable['rows'][number],column:string)=>column===table.valueField?row.value:row.key[column];
  const {exposureColumn,outcomeColumn,exposed,unexposed,caseValue,nonCaseValue,level}=request;
  let leftOut=0;
  const rows:(SurveyRow&{group:1|0|-1})[]=[];
  table.rows.forEach((row,i)=>{
    const weight=design.weight?asNumber(at(row,design.weight)):1;
    if(weight===undefined||weight<0||(design.stratum&&absent(at(row,design.stratum)))||(design.cluster&&absent(at(row,design.cluster)))){leftOut++;return;}
    const e=String(at(row,exposureColumn)??'').trim(),o=String(at(row,outcomeColumn)??'').trim();
    const outcome=o===caseValue?1:o===nonCaseValue?0:null;
    const group=outcome===null?-1:e===exposed?1:e===unexposed?0:-1;
    rows.push({value:outcome??0,weight,group,stratum:design.stratum?String(at(row,design.stratum)).trim():'',
      cluster:design.cluster?String(at(row,design.cluster)).trim():`row ${i}`});
  });
  // A REFUSAL IS SAID ON EVERY MEASURE, never thrown: the unweighted figures stand whatever the design gives.
  let k:ReturnType<typeof surveyContrast>,refused:string|undefined;
  try{k=surveyContrast(rows,level);}catch(error){refused=(error as Error).message;
    k={riskExposed:NaN,riskUnexposed:NaN,difference:NaN,differenceSe:NaN,differenceLower:NaN,differenceUpper:NaN,ratio:NaN,logRatioSe:NaN,
      ratioLower:NaN,ratioUpper:NaN,oddsRatio:NaN,logOddsSe:NaN,oddsLower:NaN,oddsUpper:NaN,degreesOfFreedom:NaN,level};}
  // EACH GROUP'S RISK, its interval Korn and Graubard's: the group's records keep their weights, every other weighs 0.
  let lonely:string[]=[];
  const risk=(g:1|0):SurveyRisk|null=>{
    if(!rows.some(r=>r.group===g&&r.weight>0))return null;
    const e=surveyEstimate(rows.map(r=>r.group===g?r:{...r,value:0,weight:0}),level);lonely=e.lonely;
    return {risk:e.mean,se:e.meanSe,lower:read(e.proportionLower),upper:read(e.proportionUpper),degreesOfFreedom:e.degreesOfFreedom,
      designEffect:read(e.designEffect),records:e.rows};};
  const riskExposed=risk(1),riskUnexposed=risk(0);
  const df=k.degreesOfFreedom,method=refused||!(df>0)?'Taylor linearization':`Taylor linearization, t on ${plural(df,'degree')} of freedom`;
  const figure=(name:string,value:number,lower:number,upper:number,why:string):Omit<EpiEstimate,'reportedAs'>=>{
    why=refused??why;
    const v=read(value),lo=read(lower),hi=read(upper);
    // NO DEGREES OF FREEDOM is the reason where there are none (PR #69's review): a risk of 1/2 was blamed as 0 or 1.
    const intervalWhy=!refused&&!(df>0)?'No interval: there are no degrees of freedom.':why;
    return {name:name+UNDER_DESIGN,value:v,lower:v===null?null:lo,upper:v===null?null:hi,level,method,conventionalLabel:null,conventionalLabelSource:null,
      unavailable:v===null?why:null,...(v!==null&&(lo===null||hi===null)?{intervalUnavailable:intervalWhy}:{}),notes:[]};};
  const zero=(g:string)=>`The weighted risk among "${g}" is 0, so the ratio's log interval is undefined.`;
  const made:Record<string,Omit<EpiEstimate,'reportedAs'>>={
    'risk ratio':figure('risk ratio',k.ratio,k.ratioLower,k.ratioUpper,k.riskUnexposed===0?`"${unexposed}" has a weighted risk of 0, so the ratio has no value.`:zero(exposed)),
    'odds ratio':figure('odds ratio',k.oddsRatio,k.oddsLower,k.oddsUpper,'A weighted risk of 0 or 1 in a group gives the odds ratio no value or no interval.'),
    'risk difference':figure('risk difference',k.difference,k.differenceLower,k.differenceUpper,'No interval: there are no degrees of freedom.')};
  // BESIDE EACH UNWEIGHTED ESTIMATE THE STUDY DESIGN KEPT, under its reported name.
  const seen=new Set<string>();
  const estimates=result.estimates.flatMap(e=>made[e.name]&&!seen.has(e.name)&&seen.add(e.name)?[{...made[e.name]!,...(e.reportedAs?{reportedAs:e.reportedAs+UNDER_DESIGN}:{})}]:[]);
  const parts=[design.weight?`weight ${design.weight}`:'every record weighing 1',design.stratum?`stratum ${design.stratum}`:'one stratum',
    design.cluster?`cluster ${design.cluster}`:'each record its own cluster'];
  const pct=(v:number|null)=>v===null?'':`${(100*v).toLocaleString('en-US',{maximumFractionDigits:1})}%`;
  const said=(r:SurveyRisk|null,g:string)=>r===null?`none of "${g}" (no record with a weight above 0)`:`${pct(r.risk)} of "${g}"`+(r.lower!==null&&r.upper!==null?` (${level}% interval ${pct(r.lower)} to ${pct(r.upper)})`:'');
  const sentence=`Under the declared design (${list(parts)}), weighted: ${said(riskExposed,exposed)} and ${said(riskUnexposed,unexposed)} are ${caseValue}, `
    +`each interval Korn and Graubard’s; `+(refused?`the measures are not estimated under it: ${refused} `
    :`the measures’ standard errors by Taylor linearization, clusters taken as drawn with replacement and no finite `
    +(df>0?`population correction, their intervals t on the ${plural(df,'degree')} of freedom of the clusters and strata holding either group. `
      :'population correction; the clusters and strata holding either group leave no degrees of freedom, so no measure has an interval. '))
    +lonelySentence(design.stratum,lonely,list)
    +(leftOut?`${plural(leftOut,'record')} with no usable weight, stratum or cluster ${leftOut===1?'is':'are'} in no survey figure. `:'');
  return {design,level,leftOut,lonely,exposed:riskExposed,unexposed:riskUnexposed,degreesOfFreedom:df,...(refused?{refused}:{}),estimates,sentence:sentence.trim()};
}

