/** DESCRIPTIVE STATISTICS OF A TABLE'S COLUMNS (experiment 257, 2026-12-14).
 *
 *  The practitioner: *"We do not seem to have a widget for basic descriptive statistics that we can use for tables with
 *  numeric and categorical variables"*, then *"Can it do two variable and three variable comparisons?"*. Each column is
 *  described by what its kind has: a column of numbers by n, not recorded, mean, standard deviation, median, quartiles
 *  and range; a column of categories by the n and percent of each value. A **by** column describes each column within
 *  its groups, and a **within** column does that within each of its strata, beside an **All** group.
 *
 *  A CODE IS NOT A QUANTITY. A column the practitioner declared nominal or ordinal is categories whatever its values look
 *  like; one declared interval or ratio is numbers. A column nobody declared is read from its values, and said so.
 *
 *  NOT RECORDED IS NOT A VALUE: it is in no n, mean or percent, and is counted on its own. A record with no value in the
 *  by or within column forms its own group, so nothing is dropped.
 *
 *  DESCRIBING IS NOT TESTING. No test is computed here: a difference between two groups in this table is not a finding.
 *
 *  UNDER A SURVEY'S DESIGN (stat-1, 0.237): where Describe columns… names a column the sampling weight, the stratum or
 *  the cluster, each column is also estimated under that design, in the kernel (kernel/src/survey.rs): a number's
 *  mean and a category's percent, weighted, each with its standard error by Taylor linearization (clusters drawn with
 *  replacement, no finite population correction), its 95% interval, its degrees of freedom and its design effect; a
 *  percent's interval is Korn and Graubard's. A GROUP IS ESTIMATED WITHIN THE WHOLE DESIGN: its rows keep their
 *  weights and the rest weigh 0, so every cluster is counted, as svy estimates a `by` group. The same holds for a
 *  column's recorded values. A record with no usable weight, stratum or cluster is in no survey figure, and counted.
 */
import type {DataTable} from './data-table.js';
import {fileKeyColumns,wideRecords} from './data-table.js';
import type {Scale,Code,DesignRole} from './column-metadata.js';
import {surveyEstimate,type SurveyRow} from './survey-design.js';

export interface DescribeSettings {
  /** The columns to describe, in this order. Absent: every column but by and within, as the table has them. */
  columns?:string[];
  by?:string; within?:string;
  /** What a category's percent is of: each group's recorded values (the default), or each value's across the groups. */
  percentOf?:'group'|'value';
  /** PERCENTILES BEYOND THE QUARTILES (fepi-4, 0.236), for a column of numbers: the 90th and 95th of an onset-to-report
   *  lag say how long until most reports are in. Each between 0 and 100, R's type 7 as the quartiles are. */
  percentiles?:number[];
}
/** A percentile's statistic name: "90th percentile", "2.5th percentile". */
export const percentileName=(p:number)=>{
  if(!Number.isInteger(p))return `${p}th percentile`;
  const teen=p%100>=11&&p%100<=13;
  return `${p}${teen?'th':['th','st','nd','rd'][p%10]??'th'} percentile`;
};
/** The percentiles asked, checked and in order. */
export function percentilesOf(asked:readonly number[]|undefined):number[]{
  const list=[...new Set(asked??[])].sort((a,b)=>a-b);
  for(const p of list)if(!(Number.isFinite(p)&&p>0&&p<100))throw new Error(`A percentile is between 0 and 100, not ${p}. The median and quartiles are given already.`);
  return list;
}
export type Scales=Record<string,{scale?:Scale;codes?:readonly Code[];role?:DesignRole}>;
export interface Described {column:string; kind:'numbers'|'categories'; read:'declared'|'values'}
export interface DescribeResult {
  table:DataTable; described:Described[]; records:number;
  /** Records with no value in the by and the within column. */
  noBy:number; noWithin:number;
  /** The design the survey figures were estimated under, where one was declared. */
  design?:{weight?:string;stratum?:string;cluster?:string;level:number;
    /** Records in no survey figure: no usable weight, stratum or cluster. */ leftOut:number;
    /** Strata of the design with one cluster, centred on the overall mean. */ lonely:string[]};
  sentence:string;
}

export const ALL='All';
export const NOT_RECORDED='not recorded';
export const TIED_AS_MODE='values tied as mode';
export const NUMBER_STATISTICS=['n',NOT_RECORDED,'mean','standard deviation','median','mode',TIED_AS_MODE,
  'lower quartile','upper quartile','minimum','maximum'] as const;
export const CATEGORY_STATISTICS=['n','percent'] as const;
/** WHERE A DESIGN IS DECLARED, after the statistics above. The level is 95%. */
export const SURVEY_LEVEL=95;
export const SURVEY_NUMBER_STATISTICS=['survey mean','survey standard error','survey lower 95% limit','survey upper 95% limit',
  'survey degrees of freedom','design effect'] as const;
export const SURVEY_CATEGORY_STATISTICS=['survey percent','survey standard error','survey lower 95% limit','survey upper 95% limit',
  'survey degrees of freedom','design effect'] as const;

const absent=(v:unknown)=>v===undefined||v===null||(typeof v==='string'&&!v.trim());
/** Numeric text is a number; an empty string is not 0. As the column profile reads it. */
const asNumber=(v:unknown):number|undefined=>{
  if(typeof v==='number')return Number.isFinite(v)?v:undefined;
  if(typeof v!=='string'||!v.trim())return undefined;
  const n=Number(v.trim());return Number.isFinite(n)?n:undefined;
};
/** R's `quantile` type 7, its default: interpolated between the order statistics at (n − 1)p. */
export function quantile7(sorted:readonly number[],p:number):number{
  const h=(sorted.length-1)*p,lo=Math.floor(h),hi=Math.ceil(h);
  return sorted[lo]!+(h-lo)*(sorted[hi]!-sorted[lo]!);
}
/** THE MODE OF A COLUMN OF NUMBERS (the practitioner, 2026-12-16: "descriptive stats has no mode"), and how many values
 *  tied for it. A wide row holds one cell for each statistic, so a tie cannot be a list: the mode is the SMALLEST of the
 *  values that occur most often, settled with the practitioner the same day, and the tie count says how many did, so a
 *  column with two modes never reads as a column with one. Where no value repeats there is no mode, and both are empty:
 *  five ages recorded once each have no most frequent value, and reporting the smallest of them would invent one. */
export function modeOf(sorted:readonly number[]):{mode:number|null;tied:number|null}{
  if(!sorted.length)return {mode:null,tied:null};
  const count=new Map<number,number>();
  for(const v of sorted)count.set(v,(count.get(v)??0)+1);
  const most=Math.max(...count.values());
  if(most===1)return {mode:null,tied:null};
  const tiedValues=[...count.entries()].filter(([,n])=>n===most).map(([v])=>v);
  return {mode:Math.min(...tiedValues),tied:tiedValues.length};
}
/** Mean and the sample standard deviation (n − 1), by Welford's update, so a large column keeps its precision. */
function meanAndSd(values:readonly number[]):{mean:number;sd:number|null}{
  let mean=0,m2=0;
  values.forEach((x,i)=>{const d=x-mean;mean+=d/(i+1);m2+=d*(x-mean);});
  return {mean,sd:values.length>1?Math.sqrt(m2/(values.length-1)):null};
}
const plural=(n:number,one:string,many=`${one}s`)=>`${n.toLocaleString('en')} ${n===1?one:many}`;
const list=(items:readonly string[])=>items.length<=1?items.join(''):`${items.slice(0,-1).join(', ')} and ${items.at(-1)}`;

/** WHAT THE SURVEY FIGURES ARE, said once: the design, the method, and what was left out or centred. */
function designSentence(design:{weight?:string;stratum?:string;cluster?:string},leftOut:number,lonely:readonly string[],acrossToo:boolean):string{
  const parts=[design.weight?`weight ${design.weight}`:'every record weighing 1',design.stratum?`stratum ${design.stratum}`:'one stratum',
    design.cluster?`cluster ${design.cluster}`:'each record its own cluster'];
  return `The survey figures are estimated under the declared design (${list(parts)}): weighted, with standard errors by Taylor `
    +'linearization, clusters taken as drawn with replacement and no finite population correction, and 95% intervals on '
    +'the degrees of freedom of the clusters and strata holding each group; a percent’s interval is Korn and Graubard’s. '
    +'Each group is estimated within the whole design. '
    +(acrossToo?'A survey percent is of each group’s recorded values. ':'')
    +(lonely.length?`${list(lonely.map(s=>`${design.stratum} ${s}`))} ${lonely.length===1?'has':'have'} one cluster, centred on the overall mean. `:'')
    +(leftOut?`${plural(leftOut,'record')} with no usable weight, stratum or cluster ${leftOut===1?'is':'are'} in no survey figure. `:'');
}

/** The table's records, each with its columns by name, as the file had them: a table read wide put back together. */
export function recordsOf(table:DataTable):{columns:string[];records:Record<string,unknown>[]}{
  const whole=wideRecords(table);
  if(whole)return {columns:[...whole.subject,...whole.columns],records:whole.records.map(r=>({...r.key,...r.values}))};
  const columns=[...fileKeyColumns(table),table.valueField].filter((c,i,all)=>c&&all.indexOf(c)===i);
  return {columns,records:table.rows.map(r=>({...r.key,[table.valueField]:r.value}))};
}

/** A column's kind: declared, or read from its values (every value recorded reads as a number). */
function kindOf(column:string,values:readonly unknown[],scales:Scales,numericKeys:Record<string,string>|undefined):Described{
  const scale=scales[column]?.scale;
  if(scale==='nominal'||scale==='ordinal')return {column,kind:'categories',read:'declared'};
  if(scale==='interval'||scale==='ratio'||numericKeys?.[column]!==undefined)return {column,kind:'numbers',read:'declared'};
  const present=values.filter(v=>!absent(v));
  return {column,kind:present.length&&present.every(v=>asNumber(v)!==undefined&&typeof v!=='boolean')?'numbers':'categories',read:'values'};
}

/** A name of the step's own, All or not recorded, kept clear of the values the file has: a real value keeps its
 *  name and the step's takes a number after it (PR #59's review, 2026-12-15). */
const ownName=(base:string,values:ReadonlySet<string>)=>{let n=base;for(let i=2;values.has(n);i++)n=`${base} ${i}`;return n;};
/** A group or stratum: the name it is shown by and the records it holds. */
interface Group{label:string;holds:(r:Record<string,unknown>)=>boolean}
/** A grouping column's groups: All first, then its values in declared order where there is one, otherwise as first
 *  met; not recorded last. All and not recorded are the step's own and never taken for a value the file has. */
function groupsOf(records:readonly Record<string,unknown>[],column:string|undefined,scales:Scales):{groups:Group[];all:string;none:string}{
  const seen:string[]=[],had=new Set<string>();let none=false;
  if(column)for(const r of records){const v=r[column];if(absent(v)){none=true;continue;}const s=String(v).trim();if(!had.has(s)){had.add(s);seen.push(s);}}
  const codes=column?scales[column]?.codes??[]:[];
  const rank=(v:string)=>{const at=codes.findIndex(c=>c.value===v);return at<0?codes.length:at;};
  const ordered=codes.length?seen.map((v,at)=>({v,at})).sort((a,b)=>rank(a.v)-rank(b.v)||a.at-b.at).map(x=>x.v):seen;
  const allName=ownName(ALL,had),noneName=ownName(NOT_RECORDED,had);
  const groups:Group[]=[{label:allName,holds:()=>true},
    ...ordered.map(v=>({label:v,holds:(r:Record<string,unknown>)=>!absent(r[column!])&&String(r[column!]).trim()===v})),
    ...(none?[{label:noneName,holds:(r:Record<string,unknown>)=>absent(r[column!])}]:[])];
  return {groups,all:allName,none:noneName};
}

/** THE DESIGN THE SCALES DECLARE: each role's column, the first named where the table has it. */
function designIn(scales:Scales,columns:readonly string[]):{weight?:string;stratum?:string;cluster?:string}{
  const design:{weight?:string;stratum?:string;cluster?:string}={};
  for(const c of columns){const role=scales[c]?.role;if(role&&!design[role])design[role]=c;}
  return design;
}
/** EACH RECORD'S PLACE IN THE DESIGN, or null where it has none: a weight that is not a number at or above 0, or no
 *  stratum or cluster where one is declared. No weight declared, each weighs 1; no cluster, each is its own. */
function placesOf(records:readonly Record<string,unknown>[],design:{weight?:string;stratum?:string;cluster?:string})
    :({weight:number;stratum:string;cluster:string}|null)[]{
  return records.map((r,i)=>{
    const weight=design.weight?asNumber(r[design.weight]):1;
    if(weight===undefined||weight<0)return null;
    if(design.stratum&&absent(r[design.stratum]))return null;
    if(design.cluster&&absent(r[design.cluster]))return null;
    return {weight,stratum:design.stratum?String(r[design.stratum]).trim():'',cluster:design.cluster?String(r[design.cluster]).trim():`row ${i}`};
  });
}

export function describeTable(table:DataTable,settings:DescribeSettings={},scales:Scales={}):DescribeResult{
  const {columns:all,records}=recordsOf(table);
  const design=designIn(scales,all),designed=!!(design.weight||design.stratum||design.cluster);
  const designColumns=new Set([design.weight,design.stratum,design.cluster].filter(Boolean) as string[]);
  const by=settings.by?.trim()||undefined,within=settings.within?.trim()||undefined;
  for(const [what,column] of [['by',by],['within',within]] as const)
    if(column&&!all.includes(column))throw new Error(`This table has no "${column}" column to describe ${what}. Its columns are ${all.join(', ')}.`);
  if(by&&by===within)throw new Error('Describe by one column and within another: the two are the same column.');
  // NO COLUMNS NAMED IS EVERY COLUMN; AN EMPTY LIST IS NONE CHOSEN, and refused below (PR #59's review, 2026-12-15).
  // The design's own columns are not described unless named: a cluster's codes are not a finding.
  const asked=settings.columns?settings.columns:all.filter(c=>c!==by&&c!==within&&!designColumns.has(c));
  const missing=asked.filter(c=>!all.includes(c));
  if(missing.length)throw new Error(`This table has no ${missing.map(c=>`"${c}"`).join(', ')} column. Its columns are ${all.join(', ')}.`);
  const chosen=asked.filter(c=>c!==by&&c!==within);
  if(!chosen.length)throw new Error('Choose at least one column to describe, other than the by and within columns.');
  const described=chosen.map(c=>kindOf(c,records.map(r=>r[c]),scales,table.numericKeys));
  const percentOf=settings.percentOf??'group';
  const percentiles=percentilesOf(settings.percentiles);

  // THE TABLE'S HEADINGS: the file's own names for by and within; ours kept clear of them.
  // The value column is named with the keys, so it is never also one of them (PR #59's review, 2026-12-15).
  const taken=new Set([by,within].filter(Boolean) as string[]);
  const name=(base:string)=>{const n=ownName(base,taken);taken.add(n);return n;};
  const [cVariable,cKind,cValue,cStatistic,cNumber]=[name('column'),name('kind'),name('value'),name('statistic'),name('number')];
  const keys=[cVariable,cKind,cValue,...(within?[within]:[]),...(by?[by]:[]),cStatistic];

  const strataOf=groupsOf(records,within,scales),groupsBy=groupsOf(records,by,scales);
  const strata=strataOf.groups,groups=groupsBy.groups,everyGroup=groups[0]!;
  const subset=(stratum:Group,group:Group)=>records.filter(r=>stratum.holds(r)&&group.holds(r));

  // THE SURVEY FIGURES: every usable record given, those outside the group and value asked weighing 0.
  const places=designed?placesOf(records,design):[];
  const usable=places.filter(Boolean).length;
  let lonely:string[]=[];
  const survey=(inGroup:(r:Record<string,unknown>)=>boolean,valueOf:(r:Record<string,unknown>)=>number|undefined)=>{
    const given:SurveyRow[]=[];let any=false;
    records.forEach((r,i)=>{const at=places[i];if(!at)return;
      const v=inGroup(r)?valueOf(r):undefined,held=v!==undefined&&at.weight>0;
      if(held)any=true;
      given.push({value:held?v!:0,weight:held?at.weight:0,stratum:at.stratum,cluster:at.cluster});});
    if(!any)return null;
    const e=surveyEstimate(given,SURVEY_LEVEL);lonely=e.lonely;
    return e;
  };
  const read=(v:number)=>Number.isFinite(v)?v:null;

  const rows:DataTable['rows']=[];
  const push=(d:Described,value:string,stratum:Group,group:Group,statistic:string,v:number|null)=>rows.push({key:{
    [cVariable]:d.column,[cKind]:d.kind,[cValue]:value,...(within?{[within]:stratum.label}:{}),...(by?{[by]:group.label}:{}),[cStatistic]:statistic},
    value:v===null||!Number.isFinite(v)?null:v});

  const unnamed:string[]=[];
  for(const d of described){
    // EVERY VALUE IN EVERY GROUP, in the column's declared order where it has one, else by how many over all records.
    let levels:string[]=[];
    if(d.kind==='categories'){
      const count=new Map<string,number>();
      for(const r of records)if(!absent(r[d.column])){const s=String(r[d.column]).trim();count.set(s,(count.get(s)??0)+1);}
      const codes=scales[d.column]?.codes??[];
      const rank=(v:string)=>{const at=codes.findIndex(c=>c.value===v);return at<0?codes.length:at;};
      levels=[...count.keys()].sort((a,b)=>rank(a)-rank(b)||(scales[d.column]?.scale==='ordinal'?0:count.get(b)!-count.get(a)!));
    }
    const noneLevel=ownName(NOT_RECORDED,new Set(levels));
    if(noneLevel!==NOT_RECORDED&&records.some(r=>absent(r[d.column])))unnamed.push(`${d.column}’s records with no value are “${noneLevel}”`);
    for(const stratum of strata){
      // A VALUE'S PERCENT ACROSS THE GROUPS: of its recorded values in this stratum, the All group's included.
      const across=new Map<string,number>();
      if(percentOf==='value')for(const r of subset(stratum,everyGroup))if(!absent(r[d.column]))
        {const s=String(r[d.column]).trim();across.set(s,(across.get(s)??0)+1);}
      for(const group of groups){
        const held=subset(stratum,group),present=held.filter(r=>!absent(r[d.column]));
        if(d.kind==='numbers'){
          const numbers=present.map(r=>asNumber(r[d.column])).filter((n):n is number=>n!==undefined).sort((a,b)=>a-b);
          const unread=present.length-numbers.length,n=numbers.length;
          const {mean,sd}=n?meanAndSd(numbers):{mean:null,sd:null};
          const {mode,tied}=modeOf(numbers);
          const stat:Record<string,number|null>={n,[NOT_RECORDED]:held.length-present.length+unread,mean,'standard deviation':sd,
            median:n?quantile7(numbers,0.5):null,mode,[TIED_AS_MODE]:tied,
            'lower quartile':n?quantile7(numbers,0.25):null,'upper quartile':n?quantile7(numbers,0.75):null,
            minimum:n?numbers[0]!:null,maximum:n?numbers[n-1]!:null};
          for(const s of NUMBER_STATISTICS)push(d,'',stratum,group,s,stat[s]!);
          for(const p of percentiles)push(d,'',stratum,group,percentileName(p),n?quantile7(numbers,p/100):null);
          if(designed){
            const e=survey(r=>stratum.holds(r)&&group.holds(r),r=>absent(r[d.column])?undefined:asNumber(r[d.column]));
            const said=[e?.mean,e?.meanSe,e?.meanLower,e?.meanUpper,e?.degreesOfFreedom,e?.designEffect];
            SURVEY_NUMBER_STATISTICS.forEach((s,k)=>push(d,'',stratum,group,s,said[k]===undefined?null:read(said[k]!)));
          }
        }else{
          const count=new Map<string,number>();
          for(const r of present){const s=String(r[d.column]).trim();count.set(s,(count.get(s)??0)+1);}
          for(const level of levels){
            const n=count.get(level)??0,of=percentOf==='value'?across.get(level)??0:present.length;
            push(d,level,stratum,group,'n',n);push(d,level,stratum,group,'percent',of?100*n/of:null);
            if(designed){
              // A PERCENT UNDER THE DESIGN is of the group's recorded values, whatever the plain percent is of.
              const e=survey(r=>stratum.holds(r)&&group.holds(r),r=>absent(r[d.column])?undefined:String(r[d.column]).trim()===level?1:0);
              const said=e?[100*e.mean,100*e.meanSe,100*e.proportionLower,100*e.proportionUpper,e.degreesOfFreedom,e.designEffect]:[];
              SURVEY_CATEGORY_STATISTICS.forEach((s,k)=>push(d,level,stratum,group,s,e?read(said[k]!):null));
            }
          }
          const none=held.length-present.length;
          if(records.some(r=>absent(r[d.column]))){push(d,noneLevel,stratum,group,'n',none);push(d,noneLevel,stratum,group,'percent',null);}
        }
      }
    }
  }
  const noBy=by?records.filter(r=>absent(r[by])).length:0,noWithin=within?records.filter(r=>absent(r[within])).length:0;
  for(const [column,of] of [[by,groupsBy],[within,strataOf]] as const)if(column){
    if(of.all!==ALL)unnamed.push(`${column} has a value ${ALL}, so every record together is “${of.all}”`);
    if(of.none!==NOT_RECORDED&&records.some(r=>absent(r[column])))unnamed.push(`${column} has a value ${NOT_RECORDED}, so its records with none are “${of.none}”`);}
  const out:DataTable={kind:'data-table',keys,valueField:cNumber,rows,rowCount:rows.length,
    missingValueCount:rows.filter(r=>r.value===null).length,primaryKey:keys,
    shownWide:{measureKey:cStatistic,subjectKeys:keys.filter(k=>k!==cStatistic)}};
  const numbers=described.filter(d=>d.kind==='numbers'),categories=described.filter(d=>d.kind==='categories');
  const fromValues=described.filter(d=>d.read==='values').map(d=>d.column);
  const sentence=`Described ${plural(described.length,'column')} of ${plural(records.length,'record')}: `
    +[numbers.length?`${plural(numbers.length,'column')} of numbers (${list(numbers.map(d=>d.column))})`:'',
      categories.length?`${plural(categories.length,'column')} of categories (${list(categories.map(d=>d.column))})`:''].filter(Boolean).join(' and ')
    +(by?`, by ${by}`:'')+(within?`, within ${within}`:'')+'. '
    +(fromValues.length?`${list(fromValues)} ${fromValues.length===1?'has':'have'} no declared scale and ${fromValues.length===1?'was':'were'} read from ${fromValues.length===1?'its':'their'} values: say the scale in Describe columns… to be sure. `:'')
    +(categories.length?`A percent is of the recorded values ${percentOf==='value'?'of each value across the groups':'in each group'}. `:'')
    +(numbers.length?`${percentiles.length?'Quartiles and percentiles':'Quartiles'} are R’s type 7; the standard deviation divides by n − 1. `
      +'The mode is the smallest of the values that occur most often, and “values tied as mode” says how many did; '
      +'where no value repeats there is no mode. ':'')
    +(noBy?`${plural(noBy,'record')} with no ${by} ${noBy===1?'is':'are'} a group of ${noBy===1?'its':'their'} own, ${groupsBy.none}. `:'')
    +(noWithin?`${plural(noWithin,'record')} with no ${within} ${noWithin===1?'is':'are'} a stratum of ${noWithin===1?'its':'their'} own, ${strataOf.none}. `:'')
    +(unnamed.length?`${unnamed.map(u=>u[0]!.toUpperCase()+u.slice(1)).join('. ')}. `:'')
    +(designed?designSentence(design,records.length-usable,lonely,!!categories.length&&percentOf==='value'):'')
    +'Nothing here tests a difference.';
  return {table:out,described,records:records.length,noBy,noWithin,
    ...(designed?{design:{...design,level:SURVEY_LEVEL,leftOut:records.length-usable,lonely}}:{}),sentence:sentence.trim()};
}
