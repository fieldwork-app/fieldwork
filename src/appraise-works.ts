/** APPRAISE WORKS (experiment 232, its design review of 2026-11-29 and the decisions after it). A person reads each work a
 *  search found and decides, in two stages as PRISMA 2020 has them: on its title and abstract, then, if not excluded
 *  there, on its full text. Each decision names the review's criteria it met or failed, with words beside them, and who
 *  made it and when. A changed decision is appended, never written over: the latest is in force, and the earlier ones
 *  stay. The run reads the decisions kept on the step and touches no network.
 *
 *  It gives one table, the works with their decisions (D4). The marts, a table of the works' authors, of their countries,
 *  of journal by year and of the decisions themselves, come from the step after it, Appraisal summaries (named so by the practitioner 2026-12-02; Table of appraised works before) (the
 *  practitioner, 2026-11-30, choosing a step after it over several outputs). */
import type {DataTable} from './data-table.js';
import type {Receipt} from './results.js';
import type {WorkflowNode} from './types.js';
import type {Work} from './literature-search.js';
import {issueFacts,type FoundIssue} from './data-issues.js';

export type Stage='title-abstract'|'full-text';
export const STAGE_NAMES:Record<Stage,string>={'title-abstract':'Title and abstract','full-text':'Full text'};

/** THE REVIEW'S CRITERIA, proposed for the practitioner to rewrite (experiment 232): CHSP's axes, the domain and the
 *  PICOTS, the genre as its article type, and the two that are not about the question. PRISMA 2020 fixes none. */
export const CRITERIA=[
  ['domain','Domain: the disease or pathogen'],['population','Population'],['exposure','Exposure or intervention'],
  ['comparison','Comparison'],['outcome','Outcome'],['timing','Timing: the years'],['setting','Setting'],
  ['genre','Genre: the kind of article'],['duplicate','A duplicate not caught by DOI'],
] as const;
/** A FULL TEXT NOT HAD IS NOT A CRITERION FAILED (an observation on PR #15, 2026-12-01): it was one until then, and a report
 *  never read counted as assessed and excluded. PRISMA 2020 counts it apart, as not retrieved. A decision saved with it
 *  still reads, as not retrieved where it is the only reason. */
const RETIRED_CRITERIA={'full-text-not-available':'Full text not available'} as const;
export type Criterion=typeof CRITERIA[number][0]|keyof typeof RETIRED_CRITERIA;
export const CRITERION_NAMES={...Object.fromEntries(CRITERIA),...RETIRED_CRITERIA} as Record<Criterion,string>;

export interface Decision {
  /** The work's key in the works table: its DOI, or a source's own identifier. */
  work:string;
  stage:Stage;
  /** `not-retrieved`, at full text only: the report was sought and could not be had (PRISMA 2020's own box). */
  decision:'include'|'exclude'|'not-retrieved';
  /** For an include, the criteria it met; for an exclude, those it failed. */
  reasons:Criterion[];
  /** In the person's own words, beside the criteria or instead of them. */
  words?:string;
  by:{name:string;id?:string};
  at:string;
}
/** A PASSAGE KEPT FROM A WORK'S FULL TEXT (experiment 240, 2026-12-02): the source's words, found by a TextQuoteSelector
 *  in a section of the text Europe PMC sent, with the licence that text states. The quote is the source's, so the person
 *  is kept as who marked it, not as its author. */
export interface Mark {
  id:string; work:string; pmcid:string; section:string;
  selector:import('./full-text.js').TextQuoteSelector;
  licence:string; read:string;
  by:{name:string;id?:string}; at:string;
}
/** THE PERSON'S OWN NOTE FROM A KEPT PASSAGE: a précis, a paraphrase or a comment, in their words. A changed note is added
 *  after the earlier, which stays; the latest is in force. */
export interface MarkNote {mark:string; words:string; by:{name:string;id?:string}; at:string}
export interface Appraisal {decisions:Decision[]; marks?:Mark[]; markNotes?:MarkNote[]; classifications?:Classification[]}

/** CLASSIFYING WORKS (the practitioner, 2026-12-04: "a custom classification table so I can classify papers ... class_id,
 *  class_name, class_description ... either as single class or multi-class label"). The classes are the practitioner's,
 *  from a table on the step's second input; a work's classes are a person's choice, kept with who and when, a changed one
 *  added after the earlier, which stays. No class is a choice too. */
export interface ClassDef {id:string; name:string; description:string}
export interface Classification {work:string; classes:string[]; by:{name:string;id?:string}; at:string}
export type ClassMode='single'|'multiple';
export const CLASS_DEFAULT_MODE:ClassMode='multiple';

/** THE CLASSES A TABLE HOLDS, read as the file spells its columns. A missing column, an empty row or a repeated id is
 *  flagged and the rest read, never refused (diagnose, never refuse). */
export function readClasses(table:DataTable|null|undefined):{classes:ClassDef[];flags:string[];issues:FoundIssue[]}{
  if(!table)return {classes:[],flags:[],issues:[]};
  const has=(k:string)=>table.keys.includes(k);
  const flags:string[]=[],issues:FoundIssue[]=[];
  const said=(text:string,issue:FoundIssue)=>{flags.push(text);issues.push({...issue,says:text});};
  if(!has('class_id')&&!has('class_name')){
    const text=`The class table has no class_id or class_name column (it has ${table.keys.join(', ')||'none'}), so it gives no class.`;
    return {classes:[],flags:[text],issues:[{kind:'FieldMissing',column:'class_id',says:text},{kind:'FieldMissing',column:'class_name',says:text}]};}
  if(!has('class_id'))said('The class table has no class_id column: each class is known by its class_name.',{kind:'FieldMissing',column:'class_id'});
  if(!has('class_name'))said('The class table has no class_name column: each class is named by its class_id.',{kind:'FieldMissing',column:'class_name'});
  const idColumn=has('class_id')?'class_id':'class_name';
  const cell=(row:{key:Record<string,unknown>},k:string)=>has(k)?String(row.key[k]??'').trim():'';
  const classes:ClassDef[]=[],seen=new Set<string>(),repeated=new Map<string,number>();let empty=0;
  for(const row of table.rows){
    const id=cell(row,'class_id')||cell(row,'class_name'),name=cell(row,'class_name')||id;
    if(!id){empty++;continue;}
    if(seen.has(id)){repeated.set(id,(repeated.get(id)??1)+1);continue;}
    seen.add(id);classes.push({id,name,description:cell(row,'class_description')});
  }
  if(empty)said(`${empty.toLocaleString('en')} row${empty===1?' has':'s have'} no class, and ${empty===1?'is':'are'} left out.`,
    {kind:'ValueAbsent',column:idColumn,count:empty,of:table.rows.length});
  const times=(k:number)=>k===2?'twice':`${k} times`;
  if(repeated.size)said(`${[...repeated].map(([id,k])=>`${id} is in the class table ${times(k)}`).join('; ')}: the first row is kept.`,
    {kind:'KeyRepeated',column:idColumn,count:[...repeated.values()].reduce((a,k)=>a+k-1,0),of:table.rows.length});
  return {classes,flags,issues};
}
/** THE CLASSES IN FORCE for a work: the latest chosen, or none. */
export function classesInForce(classifications:readonly Classification[]|undefined,work:string):Classification|undefined{
  let latest:Classification|undefined;
  for(const c of classifications??[])if(c.work===work&&(!latest||c.at>=latest.at))latest=c;
  return latest;
}
/** A WORK'S CLASSES, checked and kept: a person's choice, one class only where the step takes one, from the table's. */
export function classify(appraisal:Appraisal|undefined,c:{work:string;classes:readonly string[]},by:{name:string;id?:string}|undefined,at:string,
  rules:{mode:ClassMode;known:readonly ClassDef[]}):Appraisal{
  if(!by?.name)throw new Error('Open your identity first: a work\u2019s classes are a person\u2019s choice, kept with their name.');
  const classes=[...new Set(c.classes)];
  if(rules.mode==='single'&&classes.length>1)throw new Error('This step gives each work one class: choose one.');
  for(const id of classes)if(!rules.known.some(k=>k.id===id))throw new Error(`"${id}" is not in the class table.`);
  return {...(appraisal??{decisions:[]}),classifications:[...(appraisal?.classifications??[]),
    {work:c.work,classes,by:{name:by.name,...(by.id?{id:by.id}:{})},at}]};
}
/** The classifications Apply has given, as for decisions. */
export const appliedClassifications=(params:{appraisal?:Appraisal;classificationsApplied?:number}):Classification[]=>{
  const all=params.appraisal?.classifications??[];return params.classificationsApplied===undefined?all:all.slice(0,params.classificationsApplied);};

/** Keeps a passage. A person must be named, as for a decision. */
export function keepMark(appraisal:Appraisal|undefined,m:Omit<Mark,'id'|'by'|'at'>,by:{name:string;id?:string}|undefined,at:string):Appraisal{
  if(!by?.name)throw new Error('Open your identity first: a kept passage is kept with the name of who marked it.');
  if(!m.selector.exact.trim())throw new Error('Select some words of one paragraph to keep.');
  const marks=appraisal?.marks??[];
  return {...(appraisal??{decisions:[]}),marks:[...marks,{...m,id:`mark-${marks.length+1}`,by:{name:by.name,...(by.id?{id:by.id}:{})},at}]};
}
/** Adds the person's note on a kept passage. */
export function noteOnMark(appraisal:Appraisal|undefined,mark:string,words:string,by:{name:string;id?:string}|undefined,at:string):Appraisal{
  if(!by?.name)throw new Error('Open your identity first: a note is kept with its author’s name.');
  if(!appraisal?.marks?.some(m=>m.id===mark))throw new Error('That passage is not kept.');
  const w=words.trim();if(!w)throw new Error('Write the note first.');
  return {...appraisal,markNotes:[...(appraisal.markNotes??[]),{mark,words:w,by:{name:by.name,...(by.id?{id:by.id}:{})},at}]};
}
/** The note in force on a kept passage: the latest written. */
export const noteInForce=(appraisal:Appraisal|undefined,mark:string)=>
  (appraisal?.markNotes??[]).filter(n=>n.mark===mark).reduce<MarkNote|undefined>((a,n)=>!a||n.at>=a.at?n:a,undefined);

/** THE DECISION IN FORCE for a work at a stage: the latest made, or none. */
export function inForce(decisions:readonly Decision[],work:string,stage:Stage):Decision|undefined{
  let latest:Decision|undefined;
  for(const d of decisions)if(d.work===work&&d.stage===stage&&(!latest||d.at>=latest.at))latest=d;
  return latest;
}

/** WHERE A WORK STANDS, from the decisions in force. An undecided work is not an excluded one. */
export type Standing='not screened'|'excluded at title and abstract'|'awaiting full text'|'not retrieved'|'excluded at full text'|'included';
/** A full-text decision that is a report not retrieved: so marked, or saved before 2026-12-01 as an exclusion whose only
 *  reason was the full text not being available. */
const notRetrieved=(d:Decision)=>d.decision==='not-retrieved'
  ||(d.decision==='exclude'&&d.reasons.length===1&&d.reasons[0]==='full-text-not-available'&&!d.words);
export function standing(decisions:readonly Decision[],work:string):Standing{
  const first=inForce(decisions,work,'title-abstract');
  if(!first)return 'not screened';
  if(first.decision==='exclude')return 'excluded at title and abstract';
  const second=inForce(decisions,work,'full-text');
  if(!second)return 'awaiting full text';
  if(notRetrieved(second))return 'not retrieved';
  return second.decision==='exclude'?'excluded at full text':'included';
}

/** A DECISION, CHECKED BEFORE IT IS KEPT, and the appraisal with it appended. A person's act: no identity, no decision.
 *  A work excluded at title and abstract has no full-text decision; an exclusion at full text has a reason, as PRISMA
 *  counts reports excluded by reason; at title and abstract one is optional, as PRISMA counts only the number. */
export function decide(appraisal:Appraisal|undefined,d:Omit<Decision,'by'|'at'>,by:{name:string;id?:string}|undefined,at:string):Appraisal{
  if(!by?.name)throw new Error('Open your identity first: a decision is a person’s, and is kept with their name.');
  const decisions=appraisal?.decisions??[];
  if(d.stage==='full-text'&&inForce(decisions,d.work,'title-abstract')?.decision!=='include')
    throw new Error('Include the work on its title and abstract first: only a work kept there is read in full.');
  if(d.decision==='not-retrieved'&&d.stage!=='full-text')
    throw new Error('Not retrieved is a full text\u2019s: a title and abstract are read, then included or excluded.');
  const words=d.words?.trim();
  if(d.stage==='full-text'&&d.decision==='exclude'&&!d.reasons.length&&!words)
    throw new Error('Say why it is excluded at full text: choose a criterion it fails, or write the reason.');
  for(const r of d.reasons)if(!CRITERIA.some(([k])=>k===r))throw new Error(`"${r}" is not one of the review's criteria.`);
  return {...(appraisal??{}),decisions:[...decisions,{work:d.work,stage:d.stage,decision:d.decision,reasons:[...new Set(d.reasons)],
    ...(words?{words}:{}),by:{name:by.name,...(by.id?{id:by.id}:{})},at}]};
}

/** THE WORKS THE TABLE STILL HOLDS, whole, where the search carried them: a step between may have kept fewer rows. */
export function worksOf(table:DataTable):Map<string,Work>{
  const carried=new Map((table.literature?.works??[]).map(w=>[w.key,w]));
  const held=new Map<string,Work>();
  for(const row of table.rows){const key=String(row.key.work??'');const w=carried.get(key);if(w)held.set(key,w);}
  return held;
}

const said=(reasons:readonly Criterion[],words?:string)=>[...reasons.map(r=>CRITERION_NAMES[r]),...(words?[words]:[])].join('; ');
const n=(x:number)=>x.toLocaleString('en');

/** THE COUNTS A PRISMA 2020 FLOW NEEDS, from the decisions in force over the works given. */
export function prismaCounts(decisions:readonly Decision[],works:readonly string[]){
  const by=new Map<Standing,number>();
  const excludedFor=new Map<string,number>();
  for(const w of works){
    const s=standing(decisions,w);by.set(s,(by.get(s)??0)+1);
    if(s==='excluded at full text'){const d=inForce(decisions,w,'full-text')!;
      for(const r of d.reasons.length?d.reasons.map(r=>CRITERION_NAMES[r]):['in the person’s own words'])excludedFor.set(r,(excludedFor.get(r)??0)+1);}
  }
  const of=(s:Standing)=>by.get(s)??0;
  return {works:works.length,notScreened:of('not screened'),screened:works.length-of('not screened'),
    excludedTitleAbstract:of('excluded at title and abstract'),awaitingFullText:of('awaiting full text'),
    // PRISMA 2020: reports sought for retrieval, those not retrieved, then those assessed for eligibility.
    soughtForRetrieval:of('awaiting full text')+of('not retrieved')+of('excluded at full text')+of('included'),notRetrieved:of('not retrieved'),
    assessedFullText:of('excluded at full text')+of('included'),excludedFullText:of('excluded at full text'),
    included:of('included'),excludedFor:[...excludedFor].sort((a,b)=>b[1]-a[1])};
}

export const APPRAISAL_COLUMNS=['title_abstract','title_abstract_reasons','full_text','full_text_reasons','standing','decided_by'] as const;
export const CLASS_COLUMNS=['classes','class_ids'] as const;

/** THE STEP ITSELF: the works with their decisions, every work or the included only, and the receipt with the counts. */
/** THE DECISIONS THE STEPS AFTER ARE GIVEN (the practitioner, 2026-12-04: "Appraise works decision - saved as an exception
 *  to usual Apply step. Apply here merely sets the current state of the warehouse"). Each decision is kept as it is made;
 *  Apply gives those made so far. Absent, every decision is given, as before. */
export const appliedDecisions=(params:{appraisal?:Appraisal;applied?:number}):Decision[]=>{
  const all=params.appraisal?.decisions??[];return params.applied===undefined?all:all.slice(0,params.applied);};
/** How many decisions are kept and not yet given. */
export const notYetApplied=(params:{appraisal?:Appraisal;applied?:number}):number=>
  (params.appraisal?.decisions.length??0)-appliedDecisions(params).length;
export function appraisedTable(node:WorkflowNode<'appraise_works'>,input:DataTable,runId:string,sourceNodeId:string,
  classTable?:DataTable|null,classSourceId?:string):{value:DataTable;receipt:Receipt}{
  if(!input?.keys?.includes('work'))
    throw new Error('Connect a table of works, as Find literature for each term gives: it has no work column to appraise by.');
  const decisions=appliedDecisions(node.params);
  const keys=input.rows.map(r=>String(r.key.work??''));
  const counts=prismaCounts(decisions,keys);
  // THE CLASSES, where a class table is connected or a class was kept.
  const classifications=appliedClassifications(node.params);
  const {classes:known,flags,issues}=readClasses(classTable);
  const classed=!!classTable||classifications.length>0;
  const nameOf=new Map(known.map(k=>[k.id,k.name]));
  const lost=new Set<string>();let classifiedWorks=0,losing=0;
  const classCells=(work:string)=>{const c=classesInForce(classifications,work);if(!c)return {classes:'',class_ids:''};
    if(c.classes.length)classifiedWorks++;
    const gone=c.classes.filter(id=>!nameOf.has(id));if(gone.length){losing++;gone.forEach(g=>lost.add(g));}
    return {classes:c.classes.map(id=>nameOf.get(id)??id).join('; '),class_ids:c.classes.join('; ')};};
  const rows=input.rows.map(row=>{
    const work=String(row.key.work??''),first=inForce(decisions,work,'title-abstract'),second=inForce(decisions,work,'full-text');
    const latest=[first,second].filter(Boolean).sort((a,b)=>a!.at<b!.at?1:-1)[0];
    return {key:{...row.key,title_abstract:first?.decision??'',title_abstract_reasons:first?said(first.reasons,first.words):'',
      full_text:second?.decision??'',full_text_reasons:second?said(second.reasons,second.words):'',
      standing:standing(decisions,work),decided_by:latest?`${latest.by.name}, ${latest.at.slice(0,10)}`:'',
      ...(classed?classCells(work):{})},value:row.value};
  }).filter(r=>!node.params.includedOnly||r.key.standing==='included');
  const added=[...APPRAISAL_COLUMNS,...(classed?CLASS_COLUMNS:[])] as string[];
  const table:DataTable={...input,keys:[...input.keys.filter(k=>!added.includes(k)),...added],
    rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length,record:{one:'work',many:'works'},
    // THE DECISIONS TRAVEL WITH ANY TABLE OF WORKS, not only Find literature's (PR #42 review): the flow counts every work
    // appraised, before Give the included works only takes the rest away.
    literature:{works:[],...input.literature,decisions,appraised:keys,...(classed?{classifications,classes:known}:{})},
    columns:{...input.columns,
      standing:{label:'Standing',origin:'practitioner',confirmed:false,description:'Where the work stands: not screened, excluded at a stage, awaiting its full text, its full text not retrieved, or included.'},
      title_abstract:{label:'Title and abstract',origin:'practitioner',confirmed:false,description:'The decision in force on its title and abstract.'},
      full_text:{label:'Full text',origin:'practitioner',confirmed:false,description:'The decision in force on its full text.'},
      ...(classed?{classes:{label:'Classes',origin:'practitioner',confirmed:false,description:'The classes in force for the work, by their names in the class table.'},
        class_ids:{label:'Class ids',origin:'practitioner',confirmed:false,description:'The same classes by their class_id.'}}:{})}};
  const people=[...new Set(decisions.filter(d=>keys.includes(d.work)).map(d=>d.by.name))];
  const changed=keys.reduce((m,w)=>m+(['title-abstract','full-text'] as const).filter(s=>decisions.filter(d=>d.work===w&&d.stage===s).length>1).length,0);
  const method=`${n(counts.works)} works: ${n(counts.screened)} screened on title and abstract, ${n(counts.excludedTitleAbstract)} excluded there; `
    +`${n(counts.soughtForRetrieval)} reports sought, ${n(counts.notRetrieved)} not retrieved; `
    +`${n(counts.assessedFullText)} assessed in full, ${n(counts.excludedFullText)} excluded`
    +(counts.excludedFor.length?` (${counts.excludedFor.map(([r,c])=>`${r} ${n(c)}`).join(', ')}; a report excluded for two reasons is counted under both)`:'')
    +`; ${n(counts.included)} included. ${n(counts.notScreened)} not yet screened and ${n(counts.awaitingFullText)} awaiting their full text, counted as such, never as excluded. `
    +(people.length?`Every decision a person’s: ${people.join(', ')}; none by an automation tool.`:'No decision made yet.')
    +(changed?` ${n(changed)} decision${changed===1?' was':'s were'} changed; each earlier one is kept.`:'')
    +(node.params.includedOnly?` The table gives the ${n(rows.length)} included works only.`:'')
    +(classed?` ${n(classifiedWorks)} work${classifiedWorks===1?'':'s'} classified, of ${n(keys.length)}, into the ${n(known.length)} class${known.length===1?'':'es'} of the class table`
      +` (${(node.params.classMode??CLASS_DEFAULT_MODE)==='single'?'one class a work':'any number of classes a work'}).`
      +(losing?` ${n(losing)} work${losing===1?' keeps':'s keep'} a class no longer in the class table: ${[...lost].join(', ')}.`:'')
      +(flags.length?` ${flags.join(' ')}`:''):'');
  const activity=`urn:fieldwork:run:${runId}:${node.id}:appraisal`;
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`<${activity}> a fw:Appraisal, prov:Activity; prov:used <urn:fieldwork:run:${runId}:${sourceNodeId}>; `
    +`fw:workCount ${counts.works}; fw:screenedCount ${counts.screened}; fw:excludedAtTitleAbstractCount ${counts.excludedTitleAbstract}; `
    +`fw:soughtForRetrievalCount ${counts.soughtForRetrieval}; fw:notRetrievedCount ${counts.notRetrieved}; fw:assessedInFullCount ${counts.assessedFullText}; fw:excludedAtFullTextCount ${counts.excludedFullText}; fw:includedCount ${counts.included}; `
    +`fw:notScreenedCount ${counts.notScreened}; fw:awaitingFullTextCount ${counts.awaitingFullText}`
    +(classed?`; fw:classifiedCount ${classifiedWorks}; fw:classCount ${known.length}`:'')
    +(classTable&&classSourceId?`; prov:used <urn:fieldwork:run:${runId}:${classSourceId}>`:'')
    +people.map(p=>`; prov:wasAssociatedWith [ a prov:Person; fw:personName ${JSON.stringify(p)} ]`).join('')+'.\n'
    // WHAT THE CLASS TABLE COULD NOT SAY, as data issues about it (experiment 207's vocabulary): said, never refused.
    +(classTable&&classSourceId?issueFacts(`<${activity}>`,`<urn:fieldwork:run:${runId}:${classSourceId}>`,`${activity}:classes`,
      [...issues,...(losing?[{kind:'ValueNotCoded' as const,column:'class_ids',count:losing,of:keys.length,
        says:`${n(losing)} work${losing===1?' keeps':'s keep'} a class no longer in the class table: ${[...lost].join(', ')}.`}]:[])]):'');
  return {value:table,receipt:{nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],method}};
}

