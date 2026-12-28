/** THE AUTHORED RULES, EVALUATED DIRECTLY (experiment 188).
 *
 *  The practitioner, 2026-11-07: *"But we cannot let N3 be an obstacle to functionality."* The tree a practitioner
 *  builds in the rules dialog is what a step runs. Where every rule can be written in N3 it is compiled and the reasoner
 *  runs it, as before; where a rule computes a value, this runs the same tree, and a test holds the two to the same
 *  answers on the rules both can run.
 *
 *  It reads a record as `authoredFacts` writes it, so a condition means here exactly what it means to the reasoner: a
 *  bound attribute becomes its predicate and a `…Known` fact; a term is compared as the term N3 would see; a number by
 *  value. Rules are applied until nothing new is concluded, as forward chaining does, so a value one rule computes can
 *  be read by another (deaths ÷ houses, then × 10,000).
 *
 *  What N3 would leave silent is said here. A division by zero gives an empty value, as Derive a value does, and is
 *  counted. An operand with no value gives no value, and is named. Two rules giving one record different values give
 *  it none, and the conflict is reported, never settled by whichever rule came first.
 */
import {dayNumber,minuteNumber,assembleDateTime,knownPredicate,readValue,termFor,type FieldBinding,type SubjectRecord} from './authored-application.js';
import {isComputed,isWrittenDateTime,isDatePart,isCountTokens,isAddPoints,isWordComparator,isSettingReference,settingNamed,readsPrevious,readsPreviousRows,columnReads,otherwiseProblems,containedWords,textItems,tokenItems,
  type AuthoredRule,type ComputeOperator,type Operand,type AuthoredOrder,type AuthoredOtherwise,type AuthoredConclusion} from './authored-rules.js';
import {orderOf} from './select-rows.js';
import {datePartOf,isNamePart,DATE_PART_UNITS} from './date-parts.js';
import type {Scalar} from './types.js';
import type {DataTable} from './data-table.js';
import {isWide,wideSubjects} from './authored-application.js';

export const OPERATOR_WORDS:Record<ComputeOperator,string>={minus:'minus',plus:'plus',times:'times',dividedBy:'divided by'};
const apply:Record<ComputeOperator,(a:number,b:number)=>number|null>={
  minus:(a,b)=>a-b,plus:(a,b)=>a+b,times:(a,b)=>a*b,dividedBy:(a,b)=>b===0?null:a/b};

/** A predicate's local name, the column a conclusion becomes: `fwa:band` → `band`. */
export const localName=(curie:string)=>curie.includes(':')?curie.slice(curie.indexOf(':')+1):curie;

export interface RecordOutcome {
  /** What was concluded, by the predicate's local name: a category's term, or a computed number. Null is a division
   *  by zero, as Derive a value writes it. */
  values:Record<string,string|number|null>;
  /** The rules that fired, numbered from 1 as the dialog numbers them. */
  rules:number[];
  divisionsByZero:string[];
  missing:{column:string; operands:string[]}[];
  conflicts:{column:string; values:(string|number|null)[]; rules:number[]}[];
  /** A column that reads the previous row and got no value, because there was no single previous row, and why. */
  noPrevious:{column:string; why:NoPrevious}[];
  /** A date and time that could not be written from its parts, and what was seen (2026-11-15). */
  unreadable:{column:string; saw:string}[];
  /** A column whose value read below the previous row's: a cumulative count that fell. Kept as computed, and said. */
  fell:string[];
  /** COLUMNS THAT TOOK THEIR OTHERWISE (experiment 192): no rule gave them a value. */
  defaulted:string[];
}
/** WHY A ROW HAS NO PREVIOUS ONE. The first of its group; no row for the period before; one of two rows for one period;
 *  after such a pair, where every later row's previous one is uncertain; or no value to order it by. */
export type NoPrevious='first'|'period-missing'|'repeated'|'after-repeated'|'unordered';
export interface Evaluation {
  records:RecordOutcome[];
  /** Records each rule fired for, by rule number. */
  matchedByRule:number[];
  /** Records that took each column's otherwise, by column (experiment 192). */
  defaultedByColumn?:Record<string,number>;
  unmatched:number;
  /** The columns that hold computed numbers, as against categories. */
  computedColumns:string[];
  /** THE NEW COLUMNS IN THE ORDER THE RULES ARE WRITTEN, then the otherwise columns (0.231): the order the table gives them
   *  and its SQL selects them in, whichever row first holds a value. */
  columnOrder?:string[];
  /** Dates and times a rule writes from their parts, as ISO text (2026-11-15). */
  writtenColumns?:string[];
  /** Parts of a date a rule writes, numbers and names (2026-12-08). */
  partColumns?:string[];
  /** Whether a rule looks for words, which the reasoner cannot do (audit ruleset-9). */
  looksForWords?:boolean;
  /** What each computed column measures and its unit, where stated. */
  computedMeta?:Record<string,{meaning?:string; unit?:string}>;
  /** The records in the order the rules read them: the step's sort, or as they arrived. Indices into `records`. */
  sequence:number[];
  order?:AuthoredOrder;
}

const DAY=86_400_000;
/** The date one period before, written as the column writes it, year-month-day. */
function periodBefore(date:string,previous:'day'|'week'|'month'):string{
  const t=Date.parse(`${date}T00:00:00Z`);
  if(previous==='day')return new Date(t-DAY).toISOString().slice(0,10);
  if(previous==='week')return new Date(t-7*DAY).toISOString().slice(0,10);
  const d=new Date(t);d.setUTCMonth(d.getUTCMonth()-1);
  // 31 March has no 31 February: the month before is the month before, not 3 March.
  if(d.getUTCDate()!==new Date(t).getUTCDate())d.setUTCDate(0);
  return d.toISOString().slice(0,10);
}

/** THE STEP'S SORT, AND EACH ROW'S PREVIOUS ONE (experiment 188, stage 4). Groups keep the order their first row
 *  arrived in; within a group, rows are ordered by `by`, as dates or as numbers where every value is one, else as
 *  text. A row's previous one is the row before it in its group, or the row one period earlier. Two rows for one value
 *  of `by` have no single previous row, and nor does any row after them in their group: a guessed one would be worse. */
export function orderRecords(records:SubjectRecord[],order:AuthoredOrder):{sequence:number[]; previous:{index:number|null; why?:NoPrevious}[]}{
  const text=(v:unknown)=>v===null||v===undefined?'':String(v);
  const byValues=records.map(r=>text(r.properties[order.by]));
  const kind=orderOf(byValues);
  if(order.previous!=='row'&&kind!=='date')
    throw new Error(`"Previous ${order.previous}" needs ${order.by} to hold dates, written year-month-day. `
      +'Choose a date column to sort by, or read the previous row recorded.');
  const groups=new Map<string,number[]>();
  records.forEach((r,i)=>{const key=order.within.map(c=>text(r.properties[c])).join('\u0000');
    (groups.get(key)??groups.set(key,[]).get(key)!).push(i);});
  const compare=(a:number,b:number)=>{const x=byValues[a]!,y=byValues[b]!;
    if(x===''||y==='')return x===y?a-b:x===''?1:-1;
    if(kind==='number')return Number(x)-Number(y)||a-b;
    return x<y?-1:x>y?1:a-b;};
  const sequence:number[]=[];
  const previous:{index:number|null; why?:NoPrevious}[]=records.map(()=>({index:null}));
  for(const members of groups.values()){
    const sorted=[...members].sort(compare);
    sequence.push(...sorted);
    const counts=new Map<string,number>();
    for(const i of sorted)if(byValues[i])counts.set(byValues[i]!,(counts.get(byValues[i]!)??0)+1);
    const firstRepeat=sorted.findIndex(i=>(counts.get(byValues[i]!)??0)>1);
    const at=new Map(sorted.filter(i=>byValues[i]).map(i=>[byValues[i]!,i]));
    sorted.forEach((i,position)=>{
      if(!byValues[i]){previous[i]={index:null,why:'unordered'};return;}
      if(firstRepeat>=0&&position>=firstRepeat){
        previous[i]={index:null,why:(counts.get(byValues[i]!)??0)>1?'repeated':'after-repeated'};return;}
      if(position===0){previous[i]={index:null,why:'first'};return;}
      if(order.previous==='row'){previous[i]={index:sorted[position-1]!};return;}
      const before=at.get(periodBefore(byValues[i]!,order.previous));
      previous[i]=before===undefined?{index:null,why:'period-missing'}:{index:before};
    });
  }
  return {sequence,previous};
}

/** A fact as N3 would write it, so equality is the reasoner's term equality. */
/** `day`: a date's day number, kept apart from `number` so a date is never compared with a number (experiment 200). */
type Fact={text:string;
  /** The value as the record holds it, for words looked for in it (2026-11-21): the term drops punctuation, "N/V" is fwa:N_V. */
  raw?:string; number?:number; day?:number;
  /** Minutes from 1970-01-01T00:00, for a date (its midnight) or a date and time, so a difference can be in hours. */
  minute?:number};

function factsOf(record:SubjectRecord,bindings:FieldBinding[]):Map<string,Fact>{
  const facts=new Map<string,Fact>();
  for(const binding of bindings){
    const raw=record.properties?.[binding.attribute];
    const known=readValue(raw,binding.kind).known;
    facts.set(knownPredicate(binding.predicate),{text:String(known)});
    if(!known)continue;
    if(binding.kind==='number'){const n=Number(raw);facts.set(binding.predicate,{text:String(n),number:n});}
    else if(binding.kind==='boolean')facts.set(binding.predicate,{text:String(raw===true||raw==='true')});
    else if(binding.kind==='date'){const day=dayNumber(raw);facts.set(binding.predicate,{text:JSON.stringify(String(raw).trim()),day,...(day!==undefined?{minute:day*1440}:{})});}
    else if(binding.kind==='datetime'){const minute=minuteNumber(raw);
      facts.set(binding.predicate,{text:JSON.stringify(String(raw).trim()),...(minute!==undefined?{minute,day:Math.floor(minute/1440)}:{})});}
    else facts.set(binding.predicate,{text:termFor(raw as Scalar),raw:String(raw)});
  }
  return facts;
}

/** A condition's value as the term the compiler writes, with a setting bound to its number. */
function valueTerm(value:unknown,settings:Record<string,number>):Fact|undefined{
  const setting=settingNamed(value);
  if(setting!==undefined){const n=settings[setting];return n===undefined?undefined:{text:String(n),number:n};}
  if(typeof value==='number')return {text:String(value),number:value};
  if(typeof value==='boolean')return {text:String(value)};
  const text=String(value);
  return {text:/^[a-zA-Z][a-zA-Z0-9_-]*:[^\s]*$/.test(text)?text:JSON.stringify(text)};
}

function holds(condition:AuthoredRule['any'][number]['all'][number],facts:Map<string,Fact>,settings:Record<string,number>):boolean{
  const fact=facts.get(condition.field);
  const against=valueTerm(condition.value,settings);
  if(!fact||!against)return false;
  // WORDS (2026-11-21): any of them, or none, in the text as recorded, ignoring capitals.
  if(condition.comparator==='contains'||condition.comparator==='notContains'){
    const text=(fact.raw??fact.text).toLowerCase(),found=containedWords(condition.value).some(w=>text.includes(w));
    return condition.comparator==='contains'?found:!found;
  }
  // AN ITEM THAT STARTS WITH (2026-11-26): a code in a list, as ESSENCE's ^[;/ ]J10^ reads one.
  if(condition.comparator==='startsWith'||condition.comparator==='notStartsWith'){
    const items=textItems(fact.raw??fact.text),found=containedWords(condition.value).some(w=>items.some(item=>item.startsWith(w)));
    return condition.comparator==='startsWith'?found:!found;
  }
  // WHOLE-TOKEN MEMBERSHIP (Spike 3): exact match on a delimited token so M41L never matches M141L.
  if(condition.comparator==='containsToken'||condition.comparator==='notContainsToken'){
    const items=new Set(tokenItems(fact.raw??fact.text));
    const found=containedWords(condition.value).some(w=>items.has(w));
    return condition.comparator==='containsToken'?found:!found;
  }
  if(condition.comparator==='equals')return fact.text===against.text;
  // IS NOT (experiment 192): a recorded value that differs. A value not recorded has no fact here, and returned above.
  if(condition.comparator==='notEquals')return fact.text!==against.text;
  if(fact.number===undefined||against.number===undefined)return false;
  switch(condition.comparator){
    case 'greaterThan':return fact.number>against.number;
    case 'notGreaterThan':return !(fact.number>against.number);
    case 'lessThan':return fact.number<against.number;
    case 'notLessThan':return !(fact.number<against.number);
  }
  return false;
}

function operandValue(operand:Operand,facts:Map<string,Fact>,settings:Record<string,number>,
  previousFacts?:Map<string,Fact>,per?:string):number|undefined{
  if(typeof operand==='number')return operand;
  if(isSettingReference(operand))return settings[operand.setting];
  // A DATE GIVES ITS DAY NUMBER here only: the static check allows a date only in a difference of two dates.
  const fact=readsPrevious(operand)?previousFacts?.get(operand.field):facts.get(operand.field);
  // A DIFFERENCE IN A NAMED UNIT reads minutes; without one, a date gives its day number, as before.
  return per?fact?.minute:fact?.number??fact?.day;
}
const operandLabel=(operand:Operand,labelOf:(predicate:string)=>string)=>
  typeof operand==='number'?String(operand):isSettingReference(operand)?operand.setting
    :readsPrevious(operand)?`${labelOf(operand.field)} in the previous row`:labelOf(operand.field);

/** Every record's outcome under these rules. Settings are the step's bound numbers, by name. */
export function evaluateAuthored(records:SubjectRecord[],bindings:FieldBinding[],rules:AuthoredRule[],
  settings:Record<string,number>={},order?:AuthoredOrder,otherwise:AuthoredOtherwise[]=[]):Evaluation{
  const problems=otherwiseProblems({rules,otherwise});
  if(problems.length)throw new Error(problems[0]);
  // WHAT EACH OTHERWISE WAITS FOR: every defaulted column its column's rules read, directly or through other columns.
  const reads=columnReads(rules),defaulted=new Set(otherwise.map(o=>o.predicate));
  // AN OTHERWISE WRITES THE COLUMN ITS RULES WRITE (2026-11-12): where a rule names its column, the default goes there too,
  // not under the term's own name, which split one verdict into two columns.
  const columnOf=(p:string)=>rules.flatMap(r=>r.then).find(t=>t.predicate===p&&t.column?.trim())?.column?.trim()??localName(p);
  const waitsFor=new Map(otherwise.map(o=>{const seen=new Set<string>(),stack=[...(reads.get(o.predicate)??[])];
    while(stack.length){const c=stack.pop()!;if(seen.has(c))continue;seen.add(c);stack.push(...(reads.get(c)??[]));}
    return [o.predicate,[...seen].filter(c=>defaulted.has(c))];}));
  const defaultedByColumn:Record<string,number>={};
  // A RULE BETWEEN ROWS NEEDS AN ORDER, named on the step. A file's row order is not a declaration.
  if(readsPreviousRows({rules})&&!order?.by)
    throw new Error('A rule reads the previous row, so the records need an order: choose the column to sort them by.');
  if(order?.by&&records.length&&!records.some(r=>order.by in r.properties))
    throw new Error(`These records have no "${order.by}" column to sort by.`);
  const sorted=order?.by?orderRecords(records,order):null;
  const sequence=sorted?.sequence??records.map((_,i)=>i);
  const finalFacts:(Map<string,Fact>|undefined)[]=[];
  const labelOf=(predicate:string)=>{const b=bindings.find(x=>x.predicate===predicate);return b?.attribute??localName(predicate);};
  const matchedByRule=rules.map(()=>0);
  // ADDITIVE SCORE COLUMNS (Spike 3): a column whose rules use `addPoints` sums every firing rule (0 when none fire)
  // rather than conflicting; mixing `addPoints` with non-additive conclusions on the same column is refused.
  const scorePredicates=new Set<string>();
  const nonScorePredicates=new Set<string>(otherwise.map(o=>o.predicate));
  for(const rule of rules)for(const t of rule.then)(isAddPoints(t)?scorePredicates:nonScorePredicates).add(t.predicate);
  for(const p of scorePredicates)if(nonScorePredicates.has(p))
    throw new Error(`${columnOf(p)} mixes additive points with fixed or computed conclusions. Keep additive score columns separate.`);
  const scoreList=[...scorePredicates];
  const scoreWaitsFor=new Map(scoreList.map(p=>{const seen=new Set<string>(),stack=[...(reads.get(p)??[])];
    while(stack.length){const c=stack.pop()!;if(seen.has(c))continue;seen.add(c);stack.push(...(reads.get(c)??[]));}
    return [p,[...seen].filter(c=>scorePredicates.has(c))];}));
  // A PART OF A DATE that is a number (its epi week, its month) is a computed column too, declared numeric with its unit.
  const computedColumns=[...new Set(rules.flatMap(r=>r.then.filter(c=>isComputed(c)||isCountTokens(c)||isAddPoints(c)||(isDatePart(c)&&!isNamePart(c.datePart.part)))
    .map(c=>c.column?.trim()||localName(c.predicate))))];
  // DATES AND TIMES WRITTEN by a rule: text, ISO 8601, not numbers (2026-11-15).
  const writtenColumns=[...new Set(rules.flatMap(r=>r.then.filter(isWrittenDateTime).map(c=>c.column?.trim()||localName(c.predicate))))];
  let unmatched=0;
  const outcomes:RecordOutcome[]=[];
  // IN THE STEP'S ORDER, so a row's previous one has been evaluated, and its computed values can be read too.
  for(const recordIndex of sequence){
    const record=records[recordIndex]!;
    const facts=factsOf(record,bindings);
    finalFacts[recordIndex]=facts;
    const before=sorted?.previous[recordIndex];
    const previousFacts=before?.index!=null?finalFacts[before.index]:undefined;
    const outcome:RecordOutcome={values:{},rules:[],divisionsByZero:[],missing:[],conflicts:[],noPrevious:[],fell:[],defaulted:[],unreadable:[]};
    // What each rule concluded for each predicate, so a conflict names both rules.
    const given=new Map<string,{value:string|number|null; rule:number}[]>();
    const fired=new Set<number>();
    // FORWARD CHAINING: apply every rule until a pass concludes nothing new. Bounded by the rule count, since each pass
    // that changes anything fires at least one rule that had not fired.
    // A rule whose computed operand another rule concludes waits for it. When a pass changes nothing and a rule is still
    // waiting, one last pass runs it, so an operand that never came (a division by zero upstream) is named, not lost.
    const applied=new Set<string>();
    const finalizedScores=new Set<string>();
    const scoreTotals=new Map<string,{sum:number; rules:number[]}>();
    for(let stage=0;stage<=otherwise.length+scoreList.length;stage++){
    let last=false;
    for(let pass=0;pass<=rules.length+1;pass++){
      let changed=false,waiting=false;
      rules.forEach((rule,index)=>{
        if(fired.has(index))return;
        if(!rule.any.some(group=>group.all.every(c=>holds(c,facts,settings))))return;
        // A computed value whose operands are not known yet waits for a later pass, as a rule waits for its premises.
        const pending=rule.then.filter(isComputed).some(c=>[c.compute.left,c.compute.right]
          .some(o=>typeof o==='object'&&!isSettingReference(o)&&!readsPrevious(o)&&rules.some(r=>r.then.some(t=>t.predicate===o.field))
            &&!facts.has(o.field)))
          // A PART OF A DATE A LATER RULE WRITES waits for it too (audit ruleset-8).
          ||rule.then.filter(isDatePart).some(c=>rules.some(r=>r.then.some(t=>t.predicate===c.datePart.date))&&!facts.has(c.datePart.date))
          ||rule.then.filter(isCountTokens).some(c=>rules.some(r=>r.then.some(t=>t.predicate===c.countTokens.field))&&!facts.has(c.countTokens.field));
        if(pending&&!last){waiting=true;return;}
        fired.add(index);changed=true;
        for(const conclusion of rule.then){
          const column=conclusion.column?.trim()||localName(conclusion.predicate);
          let value:string|number|null;
          if(isAddPoints(conclusion)){
            const pts=isSettingReference(conclusion.addPoints)?settings[conclusion.addPoints.setting]:conclusion.addPoints;
            if(pts===undefined||!Number.isFinite(pts)){
              outcome.missing.push({column,operands:[isSettingReference(conclusion.addPoints)?conclusion.addPoints.setting:'points']});
              continue;
            }
            const cur=scoreTotals.get(conclusion.predicate)??{sum:0,rules:[]};
            cur.sum=Math.round((cur.sum+pts)*1e9)/1e9;
            cur.rules.push(index+1);
            scoreTotals.set(conclusion.predicate,cur);
            continue;
          }else if(isCountTokens(conclusion)){
            const fact=facts.get(conclusion.countTokens.field);
            if(!fact){outcome.missing.push({column,operands:[labelOf(conclusion.countTokens.field)]});continue;}
            const present=new Set(tokenItems(fact.raw??fact.text));
            const targets=[...new Set(containedWords(conclusion.countTokens.tokens))];
            value=targets.filter(t=>present.has(t)).length;
            facts.set(conclusion.predicate,{text:String(value),number:value});
          }else if(isWrittenDateTime(conclusion)){
            // A DATE AND TIME FROM ITS PARTS, each in its declared form; what does not fit is said, never guessed.
            const d=conclusion.datetime,attr=(p:string)=>bindings.find(b=>b.predicate===p)?.attribute??localName(p);
            const year=d.year===undefined?undefined:isSettingReference(d.year)?settings[d.year.setting]:d.year;
            // ONE DATE FOR EVERY RECORD, as the source gives it (Oswego's supper), or each record's own.
            const made=d.on!==undefined?assembleDateTime(d.on,'year-month-day',undefined,d.time?record.properties?.[attr(d.time)]:undefined,d.clock)
              :assembleDateTime(record.properties?.[attr(d.date)],d.form,year,d.time?record.properties?.[attr(d.time)]:undefined,d.clock);
            if('unreadable' in made){outcome.unreadable.push({column,saw:made.unreadable});continue;}
            value=made.iso;
            const minute=d.time?minuteNumber(made.iso):dayNumber(made.iso)!*1440;
            facts.set(conclusion.predicate,{text:JSON.stringify(made.iso),...(minute!==undefined?{minute,day:Math.floor(minute/1440)}:{})});
          }else if(isDatePart(conclusion)){
            // A PART OF A DATE, from a date column or a date a rule wrote; a record with no date says which it lacked.
            const day=facts.get(conclusion.datePart.date)?.day;
            if(day===undefined){outcome.missing.push({column,operands:[labelOf(conclusion.datePart.date)]});continue;}
            value=datePartOf(day,conclusion.datePart.part);
            // A NAME IS A CATEGORY, as a record's own is, so a later rule can ask whether the weekday is Saturday.
            facts.set(conclusion.predicate,typeof value==='number'?{text:String(value),number:value}:{text:termFor(value),raw:value});
          }else if(isComputed(conclusion)){
            const {left,operator,right}=conclusion.compute;
            // NO SINGLE PREVIOUS ROW: no value, and why, rather than a value from whichever row happened to come first.
            if((readsPrevious(left)||readsPrevious(right))&&before&&before.index===null){
              outcome.noPrevious.push({column,why:before.why??'first'});continue;}
            const per=conclusion.compute.per;
            const a=operandValue(left,facts,settings,previousFacts,per),b=operandValue(right,facts,settings,previousFacts,per);
            if(a===undefined||b===undefined){
              outcome.missing.push({column,operands:[...(a===undefined?[operandLabel(left,labelOf)]:[]),
                ...(b===undefined?[operandLabel(right,labelOf)]:[])]});
              continue;
            }
            value=apply[operator](a,b);
            // IN THE UNIT IT NAMES: minutes between two date-times, over 1440 for days or 60 for hours.
            if(per&&value!==null)value=Math.round(value/({days:1440,hours:60,minutes:1}[per])*1e6)/1e6;
            // A VALUE THAT FELL from the previous row's, such as a cumulative count corrected down. Kept, and said.
            for(const side of [left,right])if(readsPrevious(side)){
              const now=facts.get(side.field)?.number,then=previousFacts?.get(side.field)?.number;
              if(now!==undefined&&then!==undefined&&now<then&&!outcome.fell.includes(column))outcome.fell.push(column);}
            if(value===null)outcome.divisionsByZero.push(column);
            else facts.set(conclusion.predicate,{text:String(value),number:value});
          }else{
            const term=valueTerm(conclusion.value,settings);
            // A CATEGORY READS AS IT WAS TYPED (experiment 192): the term's underscores are the spaces the person wrote.
            value=localName(conclusion.value??'').replace(/_/g,' ');
            if(term)facts.set(conclusion.predicate,term);
          }
          (given.get(column)??given.set(column,[]).get(column)!).push({value,rule:index+1});
        }
      });
      if(!changed){if(waiting&&!last){last=true;continue;}break;}
    }
    // FINALIZE ADDITIVE SCORE COLUMNS whose upstream score dependencies have settled (sum of fired points, 0 if none).
    const readyScores=scoreList.filter(p=>!finalizedScores.has(p)&&(scoreWaitsFor.get(p)??[]).every(d=>finalizedScores.has(d)));
    if(readyScores.length){
      for(const p of readyScores){
        finalizedScores.add(p);
        const column=columnOf(p);
        const total=scoreTotals.get(p)?.sum??0;
        const fromRules=scoreTotals.get(p)?.rules??[0];
        facts.set(p,{text:String(total),number:total});
        given.set(column,[{value:total,rule:fromRules[0]??0}]);
      }
      continue;
    }
    // OTHERWISE, once the rules have run: each column no rule gave a value, whose waited-for columns are settled.
    const settled=(p:string)=>applied.has(p)||given.has(columnOf(p));
    const ready=otherwise.filter(o=>!applied.has(o.predicate)&&(waitsFor.get(o.predicate)??[]).every(settled));
    if(!ready.length)break;
    for(const o of ready){
      applied.add(o.predicate);
      const column=columnOf(o.predicate);
      if(given.has(column))continue;
      const term=valueTerm(o.value,settings);
      if(term)facts.set(o.predicate,term);
      given.set(column,[{value:localName(o.value).replace(/_/g,' '),rule:0}]);
      outcome.defaulted.push(column);
      defaultedByColumn[column]=(defaultedByColumn[column]??0)+1;
    }
    }
    for(const [column,list] of given){
      const distinct=[...new Set(list.map(g=>g.value))];
      if(distinct.length>1){outcome.conflicts.push({column,values:distinct,rules:list.map(g=>g.rule)});continue;}
      outcome.values[column]=distinct[0]!;
    }
    outcome.rules=[...fired].sort((a,b)=>a-b).map(i=>i+1);
    for(const i of fired)matchedByRule[i]!++;
    if(!fired.size)unmatched++;
    outcomes[recordIndex]=outcome;
  }
  // ONE DATE TAKEN FROM ANOTHER IS IN DAYS: not a guess, what the difference is. Stated where its author stated none.
  const isDate=(o:Operand)=>typeof o==='object'&&'field' in o&&bindings.some(b=>b.predicate===o.field&&b.kind==='date');
  const computedMeta=Object.fromEntries(rules.flatMap(r=>r.then.filter(c=>isComputed(c)||isDatePart(c))).map(c=>[c.column?.trim()||localName(c.predicate),
    {...(c.meaning?.trim()?{meaning:c.meaning.trim()}:{}),
      ...(c.unit?.trim()?{unit:c.unit.trim()}
        // A NUMBERED PART OF A DATE is in weeks, years, months or weekdays; a name has no unit.
        :c.datePart?(DATE_PART_UNITS[c.datePart.part]?{unit:DATE_PART_UNITS[c.datePart.part]!}:{})
        :c.compute!.per?{unit:c.compute!.per}:isDate(c.compute!.left)&&isDate(c.compute!.right)?{unit:'days'}:{})}]));
  const columnOrder=[...new Set([...rules.flatMap(r=>r.then.map(c=>c.column?.trim()||localName(c.predicate))),...otherwise.map(o=>columnOf(o.predicate))])];
  const partColumns=[...new Set(rules.flatMap(r=>r.then.filter(isDatePart).map(c=>c.column?.trim()||localName(c.predicate))))];
  const looksForWords=rules.some(r=>r.any.some(g=>g.all.some(c=>isWordComparator(c.comparator))));
  return {records:outcomes,matchedByRule,unmatched,computedColumns,columnOrder,writtenColumns,computedMeta,
    ...(partColumns.length?{partColumns}:{}),...(looksForWords?{looksForWords}:{}),sequence,...(order?.by?{order}:{}),
    ...(otherwise.length?{defaultedByColumn}:{})};
}

/** The records with what was concluded: new key columns on a table's rows, new properties on points. A computed number
 *  is written as its digits, an empty value as nothing, as a key column holds text. */
/** New columns in the order the rules are written, not the order the first row happened to receive them: a row whose
 *  first rule had nothing to compute from gave the second rule's column first, so one step's columns came out in two
 *  orders for two tables (0.231, found running its SQL on the sea-level example). */
function inRuleOrder(columns:string[],evaluation:Evaluation):string[]{
  const at=(c:string)=>{const i=evaluation.columnOrder?.indexOf(c)??-1;return i<0?Infinity:i;};
  return columns.map((c,i)=>({c,i})).sort((a,b)=>at(a.c)-at(b.c)||a.i-b.i).map(x=>x.c);
}
export function evaluatedTable(table:DataTable,evaluation:Evaluation):DataTable{
  if(isWide(table))return evaluatedWideTable(table,evaluation);
  // IN THE STEP'S ORDER: a table sorted for its rules comes out sorted, as the preview's Sorted table shows it.
  const rows=evaluation.sequence.map(i=>{const row=table.rows[i]!;return {...row,key:{...row.key,...Object.fromEntries(
    Object.entries(evaluation.records[i]?.values??{}).map(([k,v])=>[k,v===null?'':String(v)]))}};});
  const added=inRuleOrder([...new Set(rows.flatMap(r=>Object.keys(r.key)))].filter(k=>!table.keys.includes(k)),evaluation);
  // Every row carries every new column, empty where nothing was concluded, so a column is never missing from a row.
  for(const row of rows)for(const k of added)if(!(k in row.key))row.key[k]='';
  // A COMPUTED COLUMN IS A NUMBER, declared so, with the unit its author stated: a ruleset after this one reads it as a
  // number, not as text it cannot read (experiment 198).
  const computed=evaluation.computedColumns.filter(k=>added.includes(k));
  const numericKeys=computed.length?{...(table.numericKeys??{}),...Object.fromEntries(computed.map(k=>[k,evaluation.computedMeta?.[k]?.unit??'']))}:table.numericKeys;
  return {...table,rows,keys:[...table.keys,...added],...(numericKeys?{numericKeys}:{}),...described(table,evaluation),
    ...(added.length?{concluded:[...new Set([...(table.concluded??[]),...added])]}:{})};
}

/** THE NEW COLUMNS' DESCRIPTIONS, where their author stated them, beside the table's own. */
function described(table:DataTable,evaluation:Evaluation):Pick<DataTable,'columns'>|object{
  const stated=Object.entries(evaluation.computedMeta??{}).filter(([,m])=>m.meaning||m.unit);
  if(!stated.length)return {};
  return {columns:{...(table.columns??{}),...Object.fromEntries(stated.map(([column,m])=>[column,
    {...(m.meaning?{label:m.meaning}:{label:column}),...(m.unit?{unit:m.unit}:{}),origin:'practitioner' as const,confirmed:true}]))}};
}

/** WHAT THE RULES DID, FOR THE READER OF A PRODUCT (0.237 item 33, the notes-audience read). The receipt's method is
 *  republished into Methods as written, and `evaluationSentence` was written for the run record: why the reasoner was
 *  not used, each rule a number, and the records no rule matched by ID -- 30 of the 80 strings left to read on
 *  2026-12-27 (notes-12). This names the step, says each rule by what it gives, counts the records, and names a value
 *  given when no rule applies as such. A record a rule could not compute for is still named: it is what to check. */
export interface RulesetMethodParams {label?:string;
  rules:{then:AuthoredConclusion[]}[]; otherwise?:{predicate:string;value:string}[]; one?:string; many?:string}
export function rulesetMethod(evaluation:Evaluation,p:RulesetMethodParams,labels:string[]):string{
  const n=evaluation.records.length,one=p.one??'record',many=p.many??'records';
  const count=(k:number)=>k.toLocaleString('en');
  const records=(k:number)=>`${count(k)} ${k===1?one:many}`;
  const columnOf=(c:AuthoredConclusion)=>c.column?.trim()||localName(c.predicate);
  const gloss=(c:AuthoredConclusion)=>{const meaning=c.meaning?.trim()||evaluation.computedMeta?.[columnOf(c)]?.meaning;
    return meaning&&meaning!==columnOf(c)?`${columnOf(c)} (${meaning})`:columnOf(c);};
  const gives=(c:AuthoredConclusion)=>c.compute?`computes ${gloss(c)}`
    :c.datetime?`writes ${gloss(c)} as a date and time`
    :c.datePart?`writes ${gloss(c)}, the ${c.datePart.part} of ${c.datePart.date}`
    :c.countTokens?`counts into ${gloss(c)} how many of "${c.countTokens.tokens}" ${c.countTokens.field} lists`
    :c.addPoints!==undefined?`adds ${typeof c.addPoints==='number'?c.addPoints:`the setting ${c.addPoints.setting}`} points to ${gloss(c)}`
    :`gives ${gloss(c)} "${localName(c.value??'').replace(/_/g,' ')}"`;
  const reach=(k:number)=>k===n&&n>1?`all ${count(k)}`:k===n?'it':`${count(k)} of them`;
  const ruleWords=p.rules.map((r,i)=>{const k=evaluation.matchedByRule[i]??0;
    return `${i===0?'Rule':'rule'} ${i+1}, which ${r.then.map(gives).join(' and ')}, ${i===0?'applied to ':'to '}${i===0?reach(k):count(k)}`;});
  const listed=ruleWords.length<2?ruleWords.join(''):`${ruleWords.slice(0,-1).join(', ')}, and ${ruleWords.at(-1)}`;
  const order=evaluation.order?`The ${many} were read in order of ${evaluation.order.by}`
    +(evaluation.order.within.length?` within each ${evaluation.order.within.join(' and ')}`:'')
    +(evaluation.order.previous==='row'?', each against the row before it. '
      :`, each against the row for the previous ${evaluation.order.previous}. `)+previousSentence(evaluation,labels)+' ':'';
  const unmatched=evaluation.records.filter(r=>!r.rules.length).length;
  const otherwiseValue=(column:string)=>{const v=p.otherwise?.find(o=>localName(o.predicate)===column||o.predicate===column)?.value;
    return v===undefined?undefined:localName(v).replace(/_/g,' ');};
  const defaults=Object.entries(evaluation.defaultedByColumn??{}).map(([c,k])=>{const v=otherwiseValue(c);
    return `${records(k)} took ${v!==undefined?`"${v}"`:'the value'} for ${c}, the value given when no rule gives one. `;}).join('');
  const unstated=evaluation.computedColumns.filter(c=>!evaluation.computedMeta?.[c]?.unit);
  return (`In "${p.label||'Apply ruleset'}", ${count(p.rules.length)} rule${p.rules.length===1?' was':'s were'} applied to ${records(n)}. `
    +order+(listed?`${listed}. `:'')
    +(unmatched?`${records(unmatched)} matched no rule. `:'')
    +defaults+problemSentences(evaluation,labels,records)
    +(unstated.length?`No unit was stated for ${unstated.join(', ')}. `:'')
    // HOW THEY RAN, last: the reasoner cannot compute a value or look for words (experiment 188, audit ruleset-9), and a
    // reader of N3 & evidence finds no N3 rules for them.
    +`The rules were evaluated directly rather than by the N3 reasoner, because ${evaluation.computedColumns.length
      ||evaluation.writtenColumns?.length||evaluation.partColumns?.length?'a rule computes a value'
      :evaluation.looksForWords?'a rule looks for words':'a column has a value for when no rule gives one'}.`).trim();
}

/** THE RECORDS A RULE COULD NOT GIVE A VALUE, named, five at most: a division by zero, a missing value to compute from,
 *  two rules disagreeing, a date part that did not read. Shared by the run record's sentence and the reader's. */
function problemSentences(evaluation:Evaluation,labels:string[],records:(k:number)=>string):string{
  const named=(list:number[])=>list.slice(0,5).map(i=>labels[i]).join(', ')+(list.length>5?` and ${list.length-5} more`:'');
  const where=(test:(r:RecordOutcome)=>boolean)=>evaluation.records.flatMap((r,i)=>test(r)?[i]:[]);
  const zero=where(r=>r.divisionsByZero.length>0),missing=where(r=>r.missing.length>0),conflict=where(r=>r.conflicts.length>0);
  const unread=where(r=>r.unreadable.length>0),has=(k:number)=>k===1?'has':'have';
  return (zero.length?`${records(zero.length)} ${has(zero.length)} an empty value, from a division by zero: ${named(zero)}. `:'')
    +(missing.length?`${records(missing.length)} ${has(missing.length)} no value, because a value to compute from is missing: ${named(missing)}. `:'')
    +(conflict.length?`${records(conflict.length)} ${has(conflict.length)} no value, because two rules gave different values: ${named(conflict)}. `:'')
    +(unread.length?`${records(unread.length)} ${has(unread.length)} no date and time, because a part did not read as declared: `
      +unread.slice(0,5).map(i=>`${labels[i]} (${evaluation.records[i]!.unreadable.map(u=>u.saw).join('; ')})`).join(', ')
      +(unread.length>5?` and ${unread.length-5} more`:'')+'. ':'');
}

/** A WIDE TABLE, FOLDED BACK (experiment 188). A category is a key column on every row of its subject. A computed value
 *  is a new measure: one row per subject, named for the column, after the table's own rows and in subject order, which
 *  is the row Derive a value adds. A division by zero is a row with an empty value, as Derive a value writes it; a value
 *  that could not be computed, or that two rules disagree on, is no row, and is in the run's method. */
function evaluatedWideTable(table:DataTable&{wide:NonNullable<DataTable['wide']>},evaluation:Evaluation):DataTable{
  const {rowSubject,subjectKey}=wideSubjects(table);
  const computed=new Set(evaluation.computedColumns);
  const categoriesOf=(s:number)=>Object.fromEntries(Object.entries(evaluation.records[s]?.values??{})
    .filter(([k])=>!computed.has(k)).map(([k,v])=>[k,v===null?'':String(v)]));
  const categoryColumns=inRuleOrder([...new Set(evaluation.records.flatMap(r=>Object.keys(r.values).filter(k=>!computed.has(k))))],evaluation);
  const withCategories=(key:Record<string,string>,s:number)=>{const c=categoriesOf(s);
    return {...key,...Object.fromEntries(categoryColumns.map(k=>[k,c[k]??'']))};};
  const rows=table.rows.map((row,i)=>({...row,key:withCategories(row.key,rowSubject[i]!)}));
  for(const column of evaluation.computedColumns)
    subjectKey.forEach((key,s)=>{
      const values=evaluation.records[s]?.values??{};
      if(!(column in values))return;
      const v=values[column];
      rows.push({key:withCategories({...key,[table.wide.measureKey]:column},s),value:typeof v==='number'?v:null});
    });
  return {...table,rows,rowCount:rows.length,keys:[...table.keys,...categoryColumns.filter(k=>!table.keys.includes(k))],
    missingValueCount:rows.filter(r=>r.value===null).length,...described(table,evaluation)};
}

/** The step's sort, in words: "Sorted by week_start within place; the previous row is the previous week's." */
export function orderSentence(order:AuthoredOrder):string{
  return `Sorted by ${order.by}${order.within.length?` within each ${order.within.join(' and ')}`:''}; `
    +(order.previous==='row'?'the previous row is the row recorded before.':`the previous row is the previous ${order.previous}'s.`);
}

/** WHERE THERE WAS NO SINGLE PREVIOUS ROW, and where a value fell, counted and named: each leaves only an empty or a
 *  negative cell in the table, which says nothing about why. */
export function previousSentence(evaluation:Evaluation,labels:string[]):string{
  const order=evaluation.order;
  if(!order)return '';
  const named=(list:number[])=>list.slice(0,5).map(i=>labels[i]).join(', ')+(list.length>5?` and ${list.length-5} more`:'');
  const where=(why:NoPrevious)=>evaluation.records.flatMap((r,i)=>r.noPrevious.some(x=>x.why===why)?[i]:[]);
  const group=order.within.length?order.within.join(' and '):'table';
  const period=order.previous==='row'?'row':order.previous;
  const parts=([
    ['first',`the first of their ${group}`],
    ['period-missing',`no row for the previous ${period}`],
    ['repeated',`one ${order.by} recorded twice in their ${group}`],
    ['after-repeated',`after a ${order.by} recorded twice`],
    ['unordered',`no ${order.by} to sort by`],
  ] as [NoPrevious,string][]).map(([why,words])=>{const list=where(why);
    return list.length?`${list.length.toLocaleString('en')} ${words}: ${named(list)}`:'';}).filter(Boolean);
  const total=evaluation.records.filter(r=>r.noPrevious.length).length;
  const fell=evaluation.records.flatMap((r,i)=>r.fell.length?[i]:[]);
  return (total?`${total.toLocaleString('en')} record${total===1?' has':'s have'} no value from the previous row, because there is no single previous row (${parts.join('; ')}).`:'Every record had a previous row.')
    +(fell.length?` ${fell.length.toLocaleString('en')} record${fell.length===1?'':'s'} fell below the previous row, and ${fell.length===1?'is':'are'} kept as computed: ${named(fell)}.`:'');
}

/** NEW COLUMNS NOBODY DESCRIBED, named: a finding, as an undescribed column of an imported table is. */
export function undescribedSentence(evaluation:Evaluation):string{
  const none=evaluation.computedColumns.filter(c=>!evaluation.computedMeta?.[c]?.unit);
  return none.length?`The new column${none.length===1?'':'s'} ${none.join(', ')} ${none.length===1?'states':'state'} no unit.`:'';
}
