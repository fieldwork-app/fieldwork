/** Running an authored ruleset over records: facts in, conclusions back onto the records.
 *
 *  The declared rulesets each have a fact generator of their own, written for the shape they
 *  expect -- `extentN3` for polygons with an area, `facilityN3` for facilities with a named rule.
 *  An authored ruleset has no such generator, because nobody wrote one for rules nobody had
 *  written yet. This is the generic one, and what makes it possible is that the practitioner says
 *  which attribute means what: a **field binding**, which is the same mechanism
 *  [115](../docs/experiments/115-decomposing-the-projection-extract.md) needs for a table
 *  contract and [61](../docs/experiments/61-input-dimensions.md) called "the ability to say which
 *  column means what".
 *
 *  Nothing here guesses. An attribute whose meaning has not been declared takes no part, and a
 *  declared attribute that is missing from a record produces `…Known false` rather than a zero or
 *  a silence -- which is what lets a ruleset conclude Unknown instead of concluding nothing.
 */
import type {PointCollection,PointFeature,Scalar} from './types.js';
import {closestColumn} from './ruleset-json.js';
import {wideRecords,unitNumber,type DataTable} from './data-table.js';
import type {ReasonerQuad} from './worker-types.js';

/** One thing the rules are applied to, whatever shape it arrived in.
 *
 *  Until 2026-10-16 this path read a point layer and nothing else: `inputs.subjects as
 *  PointCollection`, straight into `authoredFacts`. So rules could be written about places and
 *  not about a table, which is half of the data anybody has -- Snow's Table 1 is dates and
 *  counts and carries no place at all. The rules themselves never cared: a rule reads a
 *  predicate, and a predicate is bound to an attribute. Only the two ends did.
 *
 *  So both ends normalise to this, and the rule layer between them is untouched. */
export interface SubjectRecord {
  /** Stable within one run, and what the reasoner's subject IRI is built from. */
  id:string;
  /** What a reader is shown when this record is named -- in the unmatched list, in a receipt. */
  label:string;
  properties:Record<string,Scalar|null>;
}

const isTable=(input:unknown):input is DataTable=>
  (input as DataTable|null)?.kind==='data-table';

/** The records of a point layer or of a long-format table, in one shape.
 *
 *  A table row is keyed by its declared key columns and carries one declared value, so the
 *  attributes a rule can read are exactly the key columns plus the value field -- which is the
 *  same contract the table widget already states, read the other way round. */
export function authoredSubjects(input:PointCollection|DataTable):SubjectRecord[]{
  if(isTable(input)&&isWide(input))return wideSubjects(input).records;
  if(isTable(input)){
    // The columns that name a row: those declared, else the first key column that tells every row apart.
    const naming=input.primaryKey?.length?input.primaryKey
      :[input.keys.find(k=>input.rows.every(r=>r.key[k])&&new Set(input.rows.map(r=>r.key[k])).size===input.rows.length)].filter((k):k is string=>!!k);
    return input.rows.map((row,index)=>({
      // Positional. A key can repeat across rows in a long-format table, so a key-derived id
      // would silently merge two records into one subject and the reasoner would conclude about
      // whichever won.
      id:`row-${index}`,
      // NAMED BY ITS DECLARED KEY, where one is declared: joining every key column printed a whole record into a run's
      // sentence ("case-141 · Case 141 · 141 · 50 · 4 · f …", Hagelloch, experiment 208, 2026-11-12).
      label:(naming.length?naming.map(k=>row.key[k]??''):Object.values(row.key)).filter(Boolean).join(' · ')||`Row ${index+1}`,
      properties:{...row.key,...numbersOf(row.key,input.numericKeys),[input.valueField]:row.value}}));
  }
  return (input?.features??[]).map(feature=>({
    id:String(feature.id),
    label:String(feature.properties?.name??feature.id),
    properties:feature.properties as Record<string,Scalar|null>}));
}

/** A COLUMN THE TABLE DECLARES NUMERIC IS READ AS A NUMBER (experiment 197). Relate brings a value column across as a
 *  key with its unit in `numericKeys`; held as text, the rules read "1124" as unreadable and concluded nothing. An empty
 *  cell stays absent; text that is not a number stays text, and is reported as unreadable as before. */
function numbersOf(key:Record<string,string>,numeric:Record<string,string>|undefined):Record<string,Scalar|null>{
  const out:Record<string,Scalar|null>={};
  for(const column of Object.keys(numeric??{})){
    const raw=key[column];
    if(raw===undefined)continue;
    if(String(raw).trim()==='')out[column]=null;
    // "4 hours" IN A COLUMN DECLARED IN HOURS is 4 (2026-12-08); a value in another unit stays text, unreadable.
    else{const read=unitNumber(String(raw),numeric![column]);if(read.value!==null)out[column]=read.value;}
  }
  return out;
}

/** Whether a table arrived wide and still holds its measure column, so its subjects can be rebuilt. */
export const isWide=(table:DataTable):table is DataTable&{wide:NonNullable<DataTable['wide']>}=>
  !!table.wide&&table.keys.includes(table.wide.measureKey)&&table.wide.subjectKeys.every(k=>table.keys.includes(k));

/** ONE RECORD PER SUBJECT, as the wide file had it (experiment 188): the subject columns, and one number per measure,
 *  rebuilt as `rate.fromTable` rebuilds them. `rowSubject[i]` is the record row i belongs to, so a conclusion about a
 *  subject reaches every one of its rows. A measure with no value is left absent, never written as zero. */
export function wideSubjects(table:DataTable&{wide:NonNullable<DataTable['wide']>}):
  {records:SubjectRecord[];rowSubject:number[];subjectKey:Record<string,string>[]}{
  const {subjectKeys}=table.wide;
  // EVERY RECORD, NOT EVERY SUBJECT (PR #14's Copilot review, 2026-11-30): two records sharing their keys were one subject,
  // the second's values written over the first's, as Rate's were. Rebuilt by `wideRecords`, whatever the rows' order.
  const whole=wideRecords(table)!,records:SubjectRecord[]=[],subjectKey:Record<string,string>[]=[],rowSubject:number[]=new Array(table.rows.length);
  whole.records.forEach((record,at)=>{
    const key=Object.fromEntries(Object.entries(record.key).map(([k,v])=>[k,String(v??'')]));
    subjectKey.push(key);
    records.push({id:`subject-${at}`,label:subjectKeys.map(k=>key[k]).join(' · ')||`Subject ${at+1}`,
      // A number brought as a key, by Relate, read as a number here too (2026-11-14: a census share related onto a
      // wide table of shares was unreadable to the rules, while the same column on a long table was read).
      properties:{...key,...numbersOf(key,table.numericKeys),...Object.fromEntries(Object.entries(record.values).filter(([,v])=>v!==null))}});
    for(const r of record.rows)rowSubject[r]=at;
  });
  return {records,rowSubject,subjectKey};
}

export const AUTHORED_SUBJECT='subject';
const NS='urn:fieldwork:';
/** Where a practitioner's own vocabulary lives.
 *
 *  Authored rules MINT TERMS -- `waitMinutes`, `Short`, `LongOrClosed` are words somebody wrote
 *  while authoring, and the ontology cannot know them in advance. Putting them in `fw:` would
 *  make a practitioner's coinage indistinguishable from the framework's vocabulary, in receipts
 *  and in the coupling ledger that checks every `fw:` term is declared. They get a namespace of
 *  their own, so a reader can always tell which is which, and the ontology stays exactly what
 *  this application defines. Found on 2026-10-15 by building the ruleset worked example: it
 *  minted thirty terms in one afternoon. */
export const AUTHORED_NS='urn:fieldwork:authored:';
export const AUTHORED_PREFIX=`@prefix fw: <${NS}>.\n@prefix fwa: <${AUTHORED_NS}>.\n`
  +'@prefix math: <http://www.w3.org/2000/10/swap/math#>.\n@prefix log: <http://www.w3.org/2000/10/swap/log#>.\n';

/** What one attribute of a record means, in the vocabulary the rules are written in. */
export interface FieldBinding {
  /** The attribute on the record, as imported. */
  attribute:string;
  /** The predicate the rules use, in CURIE form: `fwa:waitMinutes`. */
  predicate:string;
  /** `date`: a day written year-month-day (experiment 200), so one date can be taken from another, giving days.
   *  `datetime`: a day and a time of day, `1940-04-19T00:30`, so a difference can be in hours (experiment 188,
   *  2026-11-15). No time zone: the record's local time. */
  kind:'number'|'boolean'|'term'|'date'|'datetime';
  /** Shown to a reader, and carried into the explanation. */
  label?:string;
  unitLabel?:string;
}

const curieLocal=(curie:string)=>curie.slice(curie.indexOf(':')+1);
/** `fwa:waitMinutes` → `fwa:waitMinutesKnown`. The convention the shipped rulesets already use:
 *  absence is a FACT, stated, never inferred from silence. */
export const knownPredicate=(predicate:string)=>`${predicate}Known`;

/** A term value as the rules will see it: `clinic` → `fwa:clinic`, so a rule can match it. */
export const termFor=(value:Scalar):string=>
  `fwa:${String(value).trim().replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'None'}`;

/** Whether a record's value can be read as the kind its binding declares, and if not, why.
 *
 *  Factored out of `authoredFacts` so that the facts and the report of what went wrong cannot
 *  disagree. Both answers come from this one reading: a value this calls unreadable is exactly a
 *  value the rules were told is not there.
 *
 *  The distinction it draws is the one the result cannot. A date with no count and a count
 *  written as "3" both produce `…Known false`, both reach the Unrecorded branch, and in the
 *  output they are the same word. They are not the same problem: one is data nobody collected,
 *  the other is data somebody collected and this step could not read. 2026-10-16.
 */
/** A DATE AS A DAY NUMBER, for taking one from another: days since 1970-01-01, in UTC so no clock change moves a day.
 *  Only year-month-day, and only a day that exists: 1861-02-30 is not read as March. */
export function dayNumber(raw:unknown):number|undefined{
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw??'').trim());
  if(!m)return undefined;
  const t=Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3])),d=new Date(t);
  if(d.getUTCFullYear()!==Number(m[1])||d.getUTCMonth()!==Number(m[2])-1||d.getUTCDate()!==Number(m[3]))return undefined;
  return Math.round(t/86_400_000);
}
/** A date and time of day, `YYYY-MM-DDTHH:MM` with optional seconds, as minutes from 1970-01-01T00:00, or undefined. No
 *  time zone is read or assumed: two times in one record are compared as written. */
export function minuteNumber(raw:unknown):number|undefined{
  const m=/^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(raw??'').trim());
  if(!m)return undefined;
  const day=dayNumber(m[1]),h=Number(m[2]),min=Number(m[3]),sec=Number(m[4]??0);
  if(day===undefined||h>23||min>59||sec>59)return undefined;
  return day*1440+h*60+min+sec/60;
}
export const DATE_FORMS=['month/day','day/month','month/day/year','day/month/year','year-month-day'] as const;
export type DateForm=typeof DATE_FORMS[number];
export const CLOCKS=['12-hour','24-hour'] as const;
export type Clock=typeof CLOCKS[number];
/** A DATE AND TIME PUT TOGETHER (experiment 188, 2026-11-15): a date in a declared form, the year where the form has
 *  none, and a time on a declared clock. `4/19`, 1940, `12:30 AM` → `1940-04-19T00:30`. A value that does not fit is
 *  never guessed: the reason is returned, naming what was seen. */
export function assembleDateTime(date:unknown,form:DateForm,year:number|undefined,time?:unknown,clock?:Clock):{iso:string}|{unreadable:string}{
  const d=String(date??'').trim(),t=time===undefined?undefined:String(time??'').trim();
  if(!d)return {unreadable:'no date'};
  let y:number|undefined,mo:number,da:number;
  if(form==='year-month-day'){const m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(d);if(!m)return {unreadable:`"${d}" is not year-month-day`};y=+m[1]!;mo=+m[2]!;da=+m[3]!;}
  else{
    const withYear=form.endsWith('/year');
    const m=(withYear?/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/:/^(\d{1,2})\/(\d{1,2})$/).exec(d);
    if(!m)return {unreadable:`"${d}" is not ${form}`};
    const [a,b]=[+m[1]!,+m[2]!];
    [mo,da]=form.startsWith('month')?[a,b]:[b,a];
    if(withYear){if(m[3]!.length===2)return {unreadable:`"${d}" has a two-digit year`};y=+m[3]!;}
  }
  y??=year;
  if(y===undefined||!Number.isInteger(y))return {unreadable:'no year: give the year as a setting'};
  const iso=`${String(y).padStart(4,'0')}-${String(mo).padStart(2,'0')}-${String(da).padStart(2,'0')}`;
  if(dayNumber(iso)===undefined)return {unreadable:`"${d}" is not a day of ${y}`};
  if(t===undefined)return {iso};
  if(!t)return {unreadable:'no time'};
  let h:number,mi:number;
  if(clock==='12-hour'){
    const m=/^(\d{1,2}):(\d{2})\s*([AaPp])\.?\s*[Mm]\.?$/.exec(t);
    if(!m)return {unreadable:`"${t}" is not a 12-hour time`};
    h=+m[1]!;mi=+m[2]!;
    if(h<1||h>12||mi>59)return {unreadable:`"${t}" is not a 12-hour time`};
    const pm=m[3]!.toLowerCase()==='p';
    h=h%12+(pm?12:0);
  }else{
    const m=/^(\d{1,2}):(\d{2})$/.exec(t);
    if(!m)return {unreadable:`"${t}" is not a 24-hour time`};
    h=+m[1]!;mi=+m[2]!;
    if(h>23||mi>59)return {unreadable:`"${t}" is not a 24-hour time`};
  }
  return {iso:`${iso}T${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`};
}
export type ValueReading={known:true}|{known:false;why:'missing'|'unreadable';saw:string};
export function readValue(raw:Scalar|null|undefined,kind:FieldBinding['kind']):ValueReading{
  if(raw===undefined||raw===null||raw==='')return {known:false,why:'missing',saw:''};
  if(kind==='number'&&!(typeof raw==='number'&&Number.isFinite(raw)))
    return {known:false,why:'unreadable',saw:String(raw)};
  if(kind==='date'&&dayNumber(raw)===undefined)return {known:false,why:'unreadable',saw:String(raw)};
  if(kind==='datetime'&&minuteNumber(raw)===undefined)return {known:false,why:'unreadable',saw:String(raw)};
  return {known:true};
}

/** What the records could not tell this step, per bound field.
 *
 *  The practitioner, 2026-10-16: *"we must surface the issue on the widget as a toast message
 *  that I can then read and close."* A run that quietly bands a third of its records Unrecorded
 *  has answered the question it was asked and hidden the thing worth knowing. */
/** `absent`: no record carries the column at all (7-1-7's response date on MERS, 2026-11-12), not a value left out. */
export interface DataIssue {field:string; why:'missing'|'unreadable'|'absent'|'contract'|'design'|'boundary'; count:number; of:number; says:string;
  /** `contract` (experiment 254): what the table fails of its ruleset's contract, in the ontology's kind. `design` (0.231
   *  item 3): how a figure is drawn from data that is right, such as a count shaded on areas. `boundary` (TODO item 41):
   *  a moved point the donut could not keep inside its boundary or out of water. */
  kind?:import('./data-issues.js').DataIssueKind;
  /** WHICH RECORDS, by position (experiment 207): a count across issues is the size of their union, never a sum. */
  records?:number[]}
export function authoredDataIssues(input:PointCollection|DataTable,bindings:FieldBinding[]):DataIssue[]{
  const subjects=authoredSubjects(input);
  const issues:DataIssue[]=[];
  for(const binding of bindings){
    const named=binding.label||binding.attribute;
    // A COLUMN THE RECORDS DO NOT HAVE is one finding about the data, not a missing value in every record.
    if(subjects.length&&!subjects.some(record=>Object.hasOwn(record.properties??{},binding.attribute))){
      // THE NEAREST COLUMN, and what does arrive (2026-11-21): "chief_complain" was meant to be "chief_complaint".
      const arriving=[...new Set(subjects.flatMap(r=>Object.keys(r.properties??{})))],near=closestColumn(binding.attribute,arriving);
      issues.push({field:binding.attribute,why:'absent',count:subjects.length,of:subjects.length,records:subjects.map((_,i)=>i),
        says:`These records have no column ${binding.attribute}, so none has a value for ${named}.`
          +(near?` Did you mean ${near}?`:'')+` Their columns are ${arriving.slice(0,8).join(', ')}${arriving.length>8?` and ${arriving.length-8} more`:''}.`});
      continue;
    }
    const readings=subjects.map(record=>readValue(record.properties?.[binding.attribute],binding.kind));
    const missingAt=readings.flatMap((r,i)=>!r.known&&r.why==='missing'?[i]:[]),missing=missingAt.length;
    const unreadableAt=readings.flatMap((r,i)=>!r.known&&r.why==='unreadable'?[i]:[]);
    const unreadable=readings.filter(r=>!r.known&&r.why==='unreadable');
    if(missing)issues.push({field:binding.attribute,why:'missing',count:missing,of:subjects.length,records:missingAt,
      says:`${missing} of ${subjects.length} records have no value for ${named}. The rules were told it is `
        +`not recorded, so whatever they conclude for those records is a conclusion about an absence.`});
    if(unreadable.length){
      const examples=[...new Set(unreadable.map(r=>(r as {saw:string}).saw))].slice(0,3);
      issues.push({field:binding.attribute,why:'unreadable',count:unreadable.length,of:subjects.length,records:unreadableAt,
        says:`${unreadable.length} of ${subjects.length} records carry a value for ${named} that is not ${({number:'a number',date:'a date',datetime:'a date and time',boolean:'true or false',term:'text'} as Record<string,string>)[binding.kind]??'readable'} `
          +`(${examples.map(e=>`"${e}"`).join(', ')}${examples.length<unreadable.length?', and others':''}). `
          +`They were read as not recorded, which is the same answer this step gives for a value nobody `
          +`collected -- and this is not that. Correct the column, or bind it as text.`});
    }
  }
  return issues;
}

export function authoredFacts(input:PointCollection|DataTable,bindings:FieldBinding[]):string{
  const subjects=authoredSubjects(input);
  if(!subjects.length)throw new Error('Connect records to classify. There is nothing to apply rules to.');
  if(!bindings.length)throw new Error('Say which attribute means what before this step can apply any rule: no field is bound.');
  const prefix=AUTHORED_PREFIX;
  const lines=subjects.map(record=>{
    const subject=`<${NS}${AUTHORED_SUBJECT}:${encodeURIComponent(record.id)}>`;
    const parts:string[]=[];
    for(const binding of bindings){
      const raw=record.properties?.[binding.attribute];
      const known=readValue(raw,binding.kind).known;
      parts.push(`${knownPredicate(binding.predicate)} ${known}`);
      if(!known)continue;
      // A DATE IS WRITTEN AS THE COMPILER WRITES A DATE, quoted (audit ruleset-9): as a term, "date equals" never matched.
      parts.push(`${binding.predicate} ${binding.kind==='number'?Number(raw)
        :binding.kind==='boolean'?raw===true||raw==='true'
        :binding.kind==='date'||binding.kind==='datetime'?JSON.stringify(String(raw).trim())
        :termFor(raw)}`);
    }
    return `${subject} ${parts.join('; ')}.`;
  });
  return prefix+lines.join('\n')+'\n';
}

/** Every conclusion the reasoner reached, per subject: predicate local name → value local name.
 *
 *  Deliberately not `extractDecisions`, which knows the three statuses of one ruleset by name. An
 *  authored ruleset declares its own vocabulary and may conclude two things at once, so this
 *  reads what is there and the caller decides what it means. A subject the rules did not classify
 *  is simply absent, which is a result and not an error -- 65's rule that a ruleset may leave a
 *  subject unmatched, provided it says so. */
export function authoredConclusions(conclusions:ReasonerQuad[]):Map<string,Record<string,string>> {
  const bySubject=new Map<string,Record<string,string>>();
  for(const quad of conclusions){
    if(!quad.subject.startsWith(NS+AUTHORED_SUBJECT+':'))continue;
    const id=quad.subject.slice((NS+AUTHORED_SUBJECT+':').length);
    const local=(iri:string)=>iri.startsWith(AUTHORED_NS)?iri.slice(AUTHORED_NS.length)
      :iri.startsWith(NS)?iri.slice(NS.length):iri;
    const predicate=curieLocal(local(quad.predicate));
    // A CATEGORY READS AS IT WAS TYPED (experiment 192): "Cannot be classified", which the term spells with underscores,
    // as the rules dialog already shows it.
    const value=local(quad.object).replace(/_/g,' ');
    const held=bySubject.get(id)??{};
    if(held[predicate]!==undefined&&held[predicate]!==value)
      throw new Error(`The rules reached two different ${predicate} conclusions for one record. `
        +`Conclusions have to be mutually exclusive: no rule may fire alongside another that disagrees with it.`);
    held[predicate]=value;
    bySubject.set(id,held);
  }
  return bySubject;
}

/** The records, carrying what the rules concluded about them.
 *
 *  The subject comes back whole, as extent-review 1.1.0 returns its polygons: a decision about a
 *  record that cannot be drawn is a decision nothing downstream can use. */
const inOrder=(columns:string[],order:string[])=>{const at=(c:string)=>{const i=order.indexOf(c);return i<0?Infinity:i;};
  return columns.map((c,i)=>({c,i})).sort((a,b)=>at(a.c)-at(b.c)||a.i-b.i).map(x=>x.c);};
export function authoredProjection(
  input:PointCollection|DataTable,bindings:FieldBinding[],conclusions:ReasonerQuad[],
  /** The rules' columns in the order they are written: the order the new columns take, whichever row is reached first (0.231). */
  columnOrder:string[]=[],
):{features:PointFeature[];rows:Record<string,Scalar|null>[];unmatched:string[];table?:DataTable}{
  const reached=authoredConclusions(conclusions);
  const subjects=authoredSubjects(input);
  const unmatched:string[]=[];
  const concludedFor=(record:SubjectRecord)=>{
    const concluded=reached.get(encodeURIComponent(record.id))??{};
    if(!Object.keys(concluded).length)unmatched.push(record.label);
    return concluded;
  };

  if(isTable(input)){
    // The conclusions become key columns. A long-format table's row is a key and one value, and
    // a key column is exactly what a concluded term is: a label this row now carries. The value
    // field is untouched, so what the table MEASURES is still the thing it measured.
    // A WIDE TABLE's conclusions are about its subjects, so each reaches every row of its subject (188).
    const rowSubject=isWide(input)?wideSubjects(input).rowSubject:input.rows.map((_,i)=>i);
    const seen=new Map<number,Record<string,string>>();
    const rows=input.rows.map((row,index)=>{const s=rowSubject[index]!;
      if(!seen.has(s))seen.set(s,concludedFor(subjects[s]!));
      return {...row,key:{...row.key,...seen.get(s)}};});
    const table:DataTable={...input,rows,
      keys:[...input.keys,...inOrder([...new Set(rows.flatMap(r=>Object.keys(r.key)))].filter(k=>!input.keys.includes(k)),columnOrder)]};
    return {features:[],
      rows:rows.map(row=>({...row.key,[input.valueField]:row.value})),
      unmatched,table};
  }

  const features=input.features.map((feature,index)=>
    ({...feature,properties:{...feature.properties,...concludedFor(subjects[index])}}));
  const rows=features.map((feature,index)=>{
    const row:Record<string,Scalar|null>={id:feature.id,name:feature.properties.name};
    for(const binding of bindings)row[binding.label||binding.attribute]=feature.properties[binding.attribute]??null;
    for(const [predicate,value] of Object.entries(reached.get(encodeURIComponent(subjects[index].id))??{}))row[predicate]=value;
    return row;
  });
  return {features,rows,unmatched};
}

/** The receipt for a step that applied rules the practitioner wrote.
 *
 *  A declared ruleset's receipt cites the artefact it applied: id, version, title, basis. An
 *  authored one has no artefact to cite, so it carries **the rules themselves** -- which is the
 *  stronger thing, and the reason this is reproducible at all. It also states the field bindings,
 *  because a conclusion about `fwa:waitMinutes` means nothing to a reader who cannot see which
 *  column that was, and the subjects the rules left unmatched, because 65 requires a ruleset that
 *  leaves a subject unclassified to say so rather than let it pass as classified.
 */
export function authoredReceipt(
  node:{id:string;params:{label?:string}},
  authored:{title:string;mustNotBeReadAs:string;fields:FieldBinding[]},
  facts:string,rules:string,conclusions:ReasonerQuad[],unmatched:string[],
  runId:string,edges:{to:string;from:string}[],dataIssues:DataIssue[]=[],
  /** The data the issues are about (experiment 207): where what this step read came in. Its first input by default. */
  about?:string,
){
  const activity=`<${NS}run:${runId}:ruleset:${node.id}>`;
  const sources=edges.filter(e=>e.to===node.id).map(e=>`<${NS}run:${runId}:output:${e.from}>`);
  const bindings=authored.fields.map(field=>
    `${activity} fw:fieldBinding [ fw:boundAttribute ${JSON.stringify(field.attribute)}; `
    +`fw:boundPredicate ${JSON.stringify(field.predicate)}; fw:boundKind ${JSON.stringify(field.kind)} ].`).join('\n');
  // What the records could not tell this step, in the evidence rather than only on the screen.
  // The practitioner, 2026-10-16: *"These fail conditions must be represented also in the
  // ontology."* A notice a reader can close is not a record. A receipt that says a quarter of
  // the records were read as unrecorded is the difference between a result somebody can audit
  // and a result they have to take on trust -- and the two kinds are distinguished here as they
  // are in the interface, because a value nobody collected and a value this could not read are
  // not the same finding.
  // Stated in DQV's terms as well as this project's: a reading problem IS a quality
  // measurement of one metric over one resource, and saying so lets a reader with DQV tooling
  // read it without knowing this ontology. Researched 2026-10-17; experiment 117.
  const upstream=about??sources[0]??activity;
  const problems=dataIssues.map((issue,i)=>
    // A data issue too (experiment 207), with its kind, column and meaning; and ABOUT THE DATA, an upstream problem (the practitioner, 2026-11-12): the data lists it among its quality
    // measurements, and this step is what found it.
    `${upstream} dqv:hasQualityMeasurement <${NS}run:${runId}:ruleset:${node.id}:issue:${i+1}>.\n`
    +`${activity} fw:readingProblem <${NS}run:${runId}:ruleset:${node.id}:issue:${i+1}>.\n`
    +`<${NS}run:${runId}:ruleset:${node.id}:issue:${i+1}> a fw:ReadingProblem, fw:DataIssue; dqv:computedOn ${upstream}; prov:wasGeneratedBy ${activity}; `
    +`fw:issueKind ${issue.kind?`fw:${issue.kind}`:issue.why==='absent'?'fw:FieldMissing':issue.why==='missing'?'fw:ValueAbsent':'fw:ValueUnreadable'}; fw:issueColumn ${JSON.stringify(issue.field)}; `
    +`rdfs:comment ${JSON.stringify(issue.says)}; `
    // A FINDING AGAINST THE RULESET'S CONTRACT is measured as its own kind, not as absent values (review of PR #50).
    +`dqv:isMeasurementOf ${issue.why==='contract'&&issue.kind?`fw:${issue.kind}`:issue.why==='unreadable'?'fw:unreadableValues':'fw:absentValues'}; `
    +`fw:boundAttribute ${JSON.stringify(issue.field)}; `
    +`fw:problemKind ${issue.why==='contract'&&issue.kind?`fw:${issue.kind}`:issue.why==='unreadable'?'fw:ValueUnreadable':'fw:ValueAbsent'}; `
    +`fw:affectedRecordCount ${issue.count}; fw:consideredRecordCount ${issue.of}.`).join('\n');
  const statement=`@prefix fw: <${NS}>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +(problems?`@prefix dqv: <http://www.w3.org/ns/dqv#>.\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.\n`:'')
    +`${activity} a fw:RuleApplication, prov:Activity; fw:ruleSource "authored"; `
    +`fw:rulesetTitle ${JSON.stringify(authored.title)}; `
    +`fw:mustNotBeReadAs ${JSON.stringify(authored.mustNotBeReadAs)}; `
    +`fw:unmatchedSubjectCount ${unmatched.length}`
    +(sources.length?`; prov:used ${sources.join(', ')}`:'')+'.\n'
    +(bindings?bindings+'\n':'')
    +(problems?problems+'\n':'');
  return {nodeId:node.id,
    facts:statement+facts,input:statement+facts+'\n'+rules,rules,conclusions,
    method:`Applied ${authored.fields.length} bound field${authored.fields.length===1?'':'s'} to rules written in this workflow. `
      +(unmatched.length?`${unmatched.length} record${unmatched.length===1?'':'s'} matched no rule and carry no conclusion: ${unmatched.slice(0,5).join(', ')}${unmatched.length>5?' and more':''}. `
        :'Every record matched a rule. ')
      // Stated in the method too, because a reader scanning what this step did should not have
      // to parse N3 to learn that some of its conclusions are about absences.
      +(dataIssues.length
        ?dataIssues.map(issue=>issue.why==='contract'?issue.says:`${issue.count} of ${issue.of} records had `
          +`${issue.why==='unreadable'?'an unreadable value':issue.why==='absent'?'no column':'no value'} for ${issue.field}, and the rules were `
          +`told it was not recorded.`).join(' ')
        :'Every bound value was readable.')};
}

/** WHAT A DIRECTLY EVALUATED STEP READ AND CONCLUDED, PER RECORD, as N3 for its receipt (experiment 207, 2026-11-12).
 *  The reasoner path writes the facts it reasoned over; a step evaluated directly wrote none, so its receipt said nothing
 *  about a value it read or computed. Each record is one subject; each bound column its predicate, a date as an
 *  xsd:date, a number as a number; each computed or concluded column under the predicate its rule names. */
/** THE RULES AS WRITTEN, for a receipt whose rules were evaluated directly (audit of audits, 2026-12-11): a computed
 *  value or an otherwise has no N3 form, so the receipt said nothing of the rules that made its values. They are kept
 *  as N3 comments, the authored tree and the settings it ran with, so the receipt's input stays N3 a reasoner reads. */
export function writtenRules(authored:{rules:unknown; otherwise?:unknown; order?:unknown},settings:Record<string,unknown>|undefined):string{
  const written={rules:authored.rules,...(authored.otherwise?{otherwise:authored.otherwise}:{}),
    ...(authored.order?{order:authored.order}:{}),...(settings&&Object.keys(settings).length?{settings}:{})};
  return ['# RULES EVALUATED DIRECTLY, AS WRITTEN. A computed value or an otherwise has no N3 form, so they are stated, not compiled.',
    ...JSON.stringify(written,null,2).split('\n').map(line=>`# ${line}`)].join('\n')+'\n';
}

export function evaluatedRecordFacts(
  records:{id:string; properties?:Record<string,unknown>}[],bindings:FieldBinding[],
  outcomes:{values:Record<string,string|number|null>}[],
  rules:{then:{predicate:string; column?:string; value?:unknown}[]}[],otherwise:{predicate:string; value?:string}[]=[],
):string{
  // Each column's predicate, and each category's term as the rules wrote it (`fw:Met`), by the value the table shows.
  const predicateOf=new Map<string,string>(),termOf=new Map<string,string>();
  const category=(column:string,value:unknown)=>{if(typeof value==='string'&&value.includes(':'))
    termOf.set(`${column}\u0000${curieLocal(value).replace(/_/g,' ')}`,value);};
  for(const rule of rules)for(const t of rule.then){const column=t.column??curieLocal(t.predicate);predicateOf.set(column,t.predicate);category(column,t.value);}
  for(const o of otherwise){
    const column=rules.flatMap(r=>r.then).find(t=>t.predicate===o.predicate&&t.column?.trim())?.column?.trim()??curieLocal(o.predicate);
    predicateOf.set(column,o.predicate);category(column,o.value);}
  const literal=(value:unknown,kind:FieldBinding['kind']):string|null=>{
    const read=readValue(value as Scalar|null|undefined,kind);
    if(!read.known)return null;
    return kind==='number'?String(Number(value)):kind==='boolean'?String(value===true||value==='true')
      :kind==='date'?`${JSON.stringify(String(value).trim())}^^<http://www.w3.org/2001/XMLSchema#date>`
      :kind==='datetime'?`${JSON.stringify(String(value).trim().replace(' ','T'))}^^<http://www.w3.org/2001/XMLSchema#dateTime>`:termFor(value as Scalar);
  };
  const lines=records.map((record,i)=>{
    const parts:string[]=[];
    for(const b of bindings){
      const value=literal(record.properties?.[b.attribute],b.kind);
      parts.push(`${knownPredicate(b.predicate)} ${value!==null}`);
      if(value!==null)parts.push(`${b.predicate} ${value}`);
    }
    for(const [column,value] of Object.entries(outcomes[i]?.values??{})){
      const predicate=predicateOf.get(column);
      if(!predicate||value===null||value==='')continue;
      parts.push(`${predicate} ${typeof value==='number'?String(value):termOf.get(`${column}\u0000${value}`)??termFor(value)}`);
    }
    return `<${NS}${AUTHORED_SUBJECT}:${encodeURIComponent(record.id)}> ${parts.join('; ')}.`;
  });
  return AUTHORED_PREFIX+lines.join('\n')+'\n';
}
