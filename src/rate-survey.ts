import type {Scalar} from './types.js';
import {surveyEstimate,type SurveyEstimate,type SurveyRow} from './survey-design.js';

/** RATE UNDER A SURVEY'S DESIGN (data-2, 2026-12-27; stat-1's order, decided 2026-12-19: intervals from the weights,
 *  strata and clusters themselves). Where the table declares a weight, a stratum or a cluster (Describe columns…), each
 *  group's rate is the ratio of its weighted events to its weighted units, its standard error by Taylor linearization in
 *  the kernel (kernel/src/survey.rs's ratio), clusters taken as drawn with replacement, no finite population correction.
 *  A group is estimated within the whole design: its records keep their weights, every other weighs 0. Its interval is
 *  t on the degrees of freedom of the clusters and strata holding it; where the rate is a proportion of records each
 *  counted 0 or 1 out of 1, it is Korn and Graubard's, as Descriptive statistics gives a percent's. */
export interface RateDesign {weight?:string; stratum?:string; cluster?:string}
export interface SurveyRate {
  /** On the rate's own scale, by its multiplier. Null where the group has no record in the design, with the reason. */
  rate:number|null; reason?:string;
  se?:number; lower?:number; upper?:number; degreesOfFreedom?:number; designEffect?:number;
  /** The records in the figure: those of the group with a weight above 0. */
  records?:number; intervalMethod?:string;
}
export interface SurveyRates {design:RateDesign; level:number; leftOut:number; lonely:string[]; overall:SurveyRate; sentence:string}

export const SURVEY_LEVEL=95;
export const designDeclared=(d:RateDesign|undefined):d is RateDesign=>!!(d&&(d.weight||d.stratum||d.cluster));
export const designColumns=(d:RateDesign|undefined)=>[d?.weight,d?.stratum,d?.cluster].filter((c):c is string=>!!c);

const absent=(v:unknown)=>v===null||v===undefined||String(v).trim()==='';
const asNumber=(v:unknown)=>{if(absent(v))return undefined;const n=typeof v==='number'?v:Number(String(v).trim());return Number.isFinite(n)?n:undefined;};
const plural=(n:number,word:string)=>`${n.toLocaleString('en-US')} ${word}${n===1?'':'s'}`;
const list=(items:readonly string[])=>items.length<2?items.join(''):`${items.slice(0,-1).join(', ')} and ${items.at(-1)}`;

/** EACH RECORD'S PLACE IN THE DESIGN, or null where it has none: a weight that is not a number at or above 0, or no
 *  stratum or cluster where one is declared. No weight declared, each weighs 1; no cluster, each is its own. */
function placesOf(records:readonly {properties:Record<string,Scalar>}[],d:RateDesign){
  return records.map((r,i)=>{
    const p=r.properties,weight=d.weight?asNumber(p[d.weight]):1;
    if(weight===undefined||weight<0)return null;
    if(d.stratum&&absent(p[d.stratum]))return null;
    if(d.cluster&&absent(p[d.cluster]))return null;
    return {weight,stratum:d.stratum?String(p[d.stratum]).trim():'',cluster:d.cluster?String(p[d.cluster]).trim():`row ${i}`};
  });
}

/** The survey figure of each group named in `groups`, and over every record. `keys[i]` is record i's group; `numerator`
 *  and `denominator` its two counts, as Rate read them. */
export function surveyRates(records:readonly {properties:Record<string,Scalar>}[],keys:readonly string[],
    numerator:readonly number[],denominator:readonly number[],groups:readonly string[],
    o:{rateKind:'proportion'|'ratio';multiplier:number;interval?:boolean},design:RateDesign)
    :{byGroup:Map<string,SurveyRate>;survey:SurveyRates}{
  const places=placesOf(records,design);
  let lonely:string[]=[];
  const estimateFor=(inGroup:(i:number)=>boolean):SurveyRate=>{
    const given:SurveyRow[]=[];let held=0,ones=true;
    places.forEach((at,i)=>{if(!at)return;const k=inGroup(i)&&at.weight>0;
      if(k){held++;if(denominator[i]!==1||(numerator[i]!==0&&numerator[i]!==1))ones=false;}
      given.push({value:k?numerator[i]!:0,units:k?denominator[i]!:0,weight:k?at.weight:0,stratum:at.stratum,cluster:at.cluster});});
    if(!held)return {rate:null,reason:'No record of this group has a place in the design, so it has no survey figure.'};
    let e:SurveyEstimate;
    try{e=surveyEstimate(given,SURVEY_LEVEL);}catch(error){return {rate:null,reason:(error as Error).message};}
    lonely=e.lonely;
    const m=o.multiplier,df=e.degreesOfFreedom;
    const kg=o.rateKind==='proportion'&&ones;
    const [lower,upper]=kg?[e.proportionLower,e.proportionUpper]:[e.meanLower,e.meanUpper];
    const read=(v:number)=>Number.isFinite(v)?v*m:undefined;
    return {rate:e.mean*m,se:e.meanSe*m,...(read(lower)!==undefined?{lower:read(lower)}:{}),...(read(upper)!==undefined?{upper:read(upper)}:{}),
      degreesOfFreedom:df,...(Number.isFinite(e.designEffect)?{designEffect:e.designEffect}:{}),records:held,
      intervalMethod:kg?'Korn and Graubard':!(df>0)?'none: no degrees of freedom':`t on ${plural(df,'degree')} of freedom`};
  };
  const byGroup=new Map(groups.map(g=>[g,estimateFor(i=>keys[i]===g)]));
  const overall=estimateFor(()=>true);
  const leftOut=places.filter(p=>!p).length;
  const effects=[...byGroup.values()].map(s=>s.designEffect).filter((d):d is number=>d!==undefined);
  const said=(v:number)=>v.toLocaleString('en-US',{maximumSignificantDigits:3});
  const parts=[design.weight?`weight ${design.weight}`:'every record weighing 1',design.stratum?`stratum ${design.stratum}`:'one stratum',
    design.cluster?`cluster ${design.cluster}`:'each record its own cluster'];
  const sentence=`The survey figures are estimated under the declared design (${list(parts)}): each group’s weighted events over `
    +'its weighted units, with standard errors by Taylor linearization, clusters taken as drawn with replacement and no finite '
    +'population correction'+(o.interval?`, and ${SURVEY_LEVEL}% intervals on the degrees of freedom of the clusters and strata holding each group`
      +(o.rateKind==='proportion'?'; a proportion of records each counted 0 or 1 takes Korn and Graubard’s':''):'')+'. '
    +'Each group is estimated within the whole design; the table carries the survey figures, and the unweighted rates stay in the result. '
    +(effects.length?`Design effect${effects.length===1?'':'s'} ${effects.length===1?said(effects[0]!):`${said(Math.min(...effects))} to ${said(Math.max(...effects))}`}. `:'')
    +(lonely.length?`${list(lonely.map(s=>`${design.stratum} ${s}`))} ${lonely.length===1?'has':'have'} one cluster, centred on the overall mean. `:'')
    +(leftOut?`${plural(leftOut,'record')} with no usable weight, stratum or cluster ${leftOut===1?'is':'are'} in no survey figure. `:'');
  return {byGroup,survey:{design,level:SURVEY_LEVEL,leftOut,lonely,overall,sentence:sentence.trim()}};
}
