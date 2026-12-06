import type {DataTable} from './data-table.js';

/** A VALUE EDITED BY HAND, IN EDIT RECORDS… (experiment 214; in Data quality until 0.218). The practitioner, 2026-11-10: *"the ability to edit tables
 *  inline"*; 2026-11-13, an empty cell may be filled *"like any edit"*.
 *
 *  An edit is a declared change on the step, as a repair is (117): the records the step holds are never changed, the edit
 *  is applied to a copy when they are handed on, and it says what it replaced. Where the record no longer holds that
 *  value, the edit is not applied and is reported, rather than written over a value nobody saw. */
export interface CellEdit {
  /** A point's id, or a table's row as `row N`, counted from 1 in the order the table holds its rows. */
  record:string;
  column:string;
  /** The value read, as text; null where none was recorded. */
  from:string|null;
  /** The value written, as text; null to empty the cell. */
  to:string|null;
  at:string;
}
/** A RECORD ADDED BY HAND (experiment 214, 2026-11-29; built 0.218): a table's row, as the step stores it, its values as
 *  text. Its id is `added V`, V the version that added it, so an edit of one of its values, or its removal, names it
 *  whatever else is added or removed before or after. Tables only: a point needs a place, which this does not ask for. */
export interface RecordAdded {record:string; added:Record<string,string|null>; at:string}
/** A RECORD REMOVED BY HAND: removed only where the record still holds the values it held when removed, as an edit
 *  is applied only where the cell still holds the value it replaced. */
export interface RecordRemoved {record:string; removed:Record<string,string|null>; at:string}
export type RecordEdit=CellEdit|RecordAdded|RecordRemoved;
export const isCellEdit=<T extends RecordEdit>(e:T):e is T&CellEdit=>'column' in e;
// No cap on the log's length (removed 0.213, 2026-12-03): a million versions replay in 139 ms; see
// docs/audits/limits-outside-the-ledger.md.

/** EDITS ARE VERSIONED, AND NOTHING IS DELETED (the practitioner, 2026-11-13: *"The edit should be reversible and also
 *  versioned"*). The step keeps a log; each entry is a version. An edit adds one; taking an edit back adds one that
 *  revokes it; restoring an earlier version adds one that returns the values to that version. Version 0 is the records
 *  as imported. What the run applies is the log replayed. A log written before versions (plain edits) reads as versions
 *  1, 2, 3 in order. */
export type EditEntry=(RecordEdit&{version?:number})|{version:number;revokes:number;at:string}|{version:number;restore:number;at:string};
export const isEdit=(e:EditEntry):e is RecordEdit&{version?:number}=>'record' in e;
/** The version each entry is, its place in the log from 1. */
export const versionOf=(log:readonly EditEntry[],index:number)=>log[index]?.version??index+1;
/** The edits in force after the first `upTo` versions (all of them by default), each with the version that made it. */
export function editsAt(log:readonly EditEntry[],upTo=log.length):(RecordEdit&{version:number})[]{
  // BY VERSION, IN THE ORDER MADE (0.213, the brink trials): the list was copied for every edit and filtered for every
  // edit taken back, so replaying 50,000 versions took 2.4 s and 200,000 took 38 s. A map keeps the order and drops a
  // version at once.
  let state=new Map<number,RecordEdit&{version:number}>();
  for(let i=0;i<Math.min(upTo,log.length);i++){
    const e=log[i]!,v=versionOf(log,i);
    if(isEdit(e))state.set(v,{...e,version:v});
    else if('revokes' in e)state.delete(e.revokes);
    else state=new Map(editsAt(log,e.restore).map(x=>[x.version,x]));
  }
  return [...state.values()];
}
/** In words, for the history: what each version did. */
export function versionWords(log:readonly EditEntry[],index:number):string{
  const e=log[index]!;
  if(isEdit(e)){
    if('added' in e)return `added ${e.record}`;
    if('removed' in e)return `removed ${e.record}`;
    return `${e.column} of ${e.record}: ${e.from===null?'not recorded':`"${e.from}"`} to ${e.to===null?'emptied':`"${e.to}"`}`;
  }
  if('revokes' in e)return `took back version ${e.revokes}`;
  return e.restore===0?'restored the records as imported':`restored version ${e.restore}`;
}

/** A value as an edit compares and records it: absent, empty or null is not recorded. */
export const valueText=(v:unknown):string|null=>v===null||v===undefined||v===''?null:String(v);
/** What an edit writes: a number where it reads as one and the value it replaced was one, or nothing was recorded. */
const written=(to:string|null,before:unknown):unknown=>{
  if(to===null)return null;
  const n=Number(to);
  return to.trim()!==''&&Number.isFinite(n)&&(typeof before==='number'||before===null||before===undefined||before==='')?n:to;
};

export interface EditOutcome {applied:RecordEdit[]; stale:RecordEdit[]}

/** Point records, by id. Later edits of the same cell read what the earlier ones wrote. */
export function applyFeatureEdits<T extends {id?:string|number;properties?:Record<string,unknown>}>(
  features:readonly T[],edits:readonly RecordEdit[]):{features:T[]}&EditOutcome{
  if(!edits.length)return {features:features as T[],applied:[],stale:[]};
  const at=new Map(features.map((f,i)=>[String(f.id),i]));
  const working=features.map(f=>({...f,properties:{...f.properties}}));
  const applied:RecordEdit[]=[],stale:RecordEdit[]=[];
  for(const edit of edits){
    // A point is not added or removed here: it needs a place. A log that holds one is reported, not applied.
    if(!isCellEdit(edit)){stale.push(edit);continue;}
    const i=at.get(edit.record);
    if(i===undefined){stale.push(edit);continue;}
    const before=working[i]!.properties[edit.column];
    if(valueText(before)!==edit.from){stale.push(edit);continue;}
    working[i]!.properties[edit.column]=written(edit.to,before);applied.push(edit);
  }
  return {features:working as T[],applied,stale};
}

/** A table's rows, by position: a key column's value or the value column's. */
/** WHICH CELLS OF A ROW WERE EDITED BY HAND, carried on the row so a table shows it (the practitioner, 2026-11-13: "Can
 *  edited cells show up differently when viewing tables?"). A step that passes rows on keeps it; one that computes new
 *  rows has none, because a total over edited values is computed, not edited. */
export type EditedCells=Record<string,{from:string|null;version?:number}>;
export function applyTableEdits(table:DataTable,edits:readonly (RecordEdit&{version?:number})[]):{table:DataTable;ids:string[]}&EditOutcome{
  // EACH ROW KEEPS ITS ID (0.218): `row N` for the Nth row as imported, `added V` for a row added at version V. A row
  // removed is dropped at the end, so no other row's id moves and an edit made later still finds its row.
  const ids=table.rows.map((_,i)=>`row ${i+1}`);
  if(!edits.length)return {table,ids,applied:[],stale:[]};
  const rows=table.rows.map(r=>({...r,key:{...r.key}}));
  const at=new Map(ids.map((id,i)=>[id,i])),gone=new Set<number>();
  const applied:RecordEdit[]=[],stale:RecordEdit[]=[];
  const cellOf=(row:(typeof rows)[number],column:string)=>column===table.valueField?row.value:row.key[column];
  const numberOf=(v:string|null)=>{const n=v===null?null:Number(v);return n!==null&&v!.trim()!==''&&Number.isFinite(n)?n:null;};
  for(const edit of edits){
    if('added' in edit){
      if(at.has(edit.record)){stale.push(edit);continue;}
      const key=Object.fromEntries(table.keys.map(k=>[k,edit.added[k]??'']));
      const row={key,value:table.valueField?numberOf(edit.added[table.valueField]??null):null} as (typeof rows)[number];
      // EVERY VALUE OF AN ADDED ROW WAS WRITTEN BY HAND, and the table view marks it so.
      (row as {edited?:EditedCells}).edited=Object.fromEntries([...table.keys,...(table.valueField?[table.valueField]:[])]
        .map(c=>[c,{from:null,...(edit.version!==undefined?{version:edit.version}:{})}]));
      at.set(edit.record,rows.length);rows.push(row);ids.push(edit.record);applied.push(edit);continue;
    }
    const i=at.get(edit.record),row=i===undefined||gone.has(i)?undefined:rows[i];
    if(!row){stale.push(edit);continue;}
    if('removed' in edit){
      const same=Object.entries(edit.removed).every(([c,v])=>valueText(cellOf(row,c))===v);
      if(!same){stale.push(edit);continue;}
      gone.add(i!);applied.push(edit);continue;
    }
    const isValue=edit.column===table.valueField,isKey=table.keys.includes(edit.column);
    if(!(isValue||isKey)){stale.push(edit);continue;}
    const before=cellOf(row,edit.column);
    if(valueText(before)!==edit.from){stale.push(edit);continue;}
    // The value column holds numbers: a value that is not one is kept unknown, as the import keeps one.
    if(isValue)(row as {value:number|null}).value=numberOf(edit.to);
    else row.key[edit.column]=edit.to??'';
    const marked=row as {edited?:EditedCells};
    // The first value read is what the cell was; a later edit of the same cell keeps it, and its own version.
    marked.edited={...marked.edited,[edit.column]:{from:marked.edited?.[edit.column]?.from??edit.from,...(edit.version!==undefined?{version:edit.version}:{})}};
    applied.push(edit);
  }
  const kept=rows.filter((_,i)=>!gone.has(i)),keptIds=ids.filter((_,i)=>!gone.has(i));
  const missing=kept.filter(r=>r.value===null||r.value===undefined).length;
  return {table:{...table,rows:kept,rowCount:kept.length,missingValueCount:missing},ids:keptIds,applied,stale};
}

/** What the run says of the edits, in one sentence. */
export function editsSentence(o:EditOutcome,version?:number):string{
  const cells=o.applied.filter(isCellEdit),n=cells.length,filled=cells.filter(e=>e.from===null).length;
  const added=o.applied.filter(e=>'added' in e).length,removed=o.applied.filter(e=>'removed' in e).length;
  const records=[added?`${added} record${added===1?'':'s'} added`:'',removed?`${removed} record${removed===1?'':'s'} removed`:''].filter(Boolean);
  return (version!==undefined?`Version ${version} of this step's edits. `:'')+(n?`${n} value${n===1?'':'s'} edited by hand${filled?`, ${filled} of them filling an empty cell`:''}.`:'')
    +(records.length?`${n?' ':''}${records.join(' and ')} by hand.`:'')
    +(o.stale.length?` ${o.stale.length} edit${o.stale.length===1?' was':'s were'} not applied: the value ${o.stale.length===1?'it was':'they were'} made against is no longer there.`:'');
}

/** The edits as facts: each a revision of the records handed on, with the values before and after. */
export function editsFacts(entity:string,o:EditOutcome,version?:number):string{
  const q=(v:string|null)=>v===null?'""':JSON.stringify(v);
  const tail=(e:RecordEdit,state:'applied'|'stale')=>`fw:editApplied "${state==='applied'}"^^xsd:boolean; fw:editedAt ${JSON.stringify(e.at)} ].`;
  const one=(e:RecordEdit,state:'applied'|'stale')=>'added' in e||'removed' in e
    // A RECORD ADDED OR REMOVED carries its values, as JSON text, so the receipt says which record it was.
    ?`${entity} prov:qualifiedRevision [ a ${'added' in e?'fw:RecordAdded':'fw:RecordRemoved'}; fw:editedRecord ${JSON.stringify(e.record)}; `
      +`fw:recordValues ${JSON.stringify(JSON.stringify('added' in e?e.added:e.removed))}; `+tail(e,state)
    :`${entity} prov:qualifiedRevision [ a fw:CellEdit; fw:editedRecord ${JSON.stringify(e.record)}; `
      +`fw:boundAttribute ${JSON.stringify(e.column)}; fw:valueBefore ${q(e.from)}; fw:valueAfter ${q(e.to)}; `
      +`fw:filledEmptyCell "${e.from===null}"^^xsd:boolean; `+tail(e,state);
  return `@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +(version!==undefined?`${entity} fw:editVersion "${version}"^^xsd:integer.\n`:'')
    +[...o.applied.map(e=>one(e,'applied')),...o.stale.map(e=>one(e,'stale'))].join('\n')+'\n';
}

/** A record's values as an added or removed record carries them: text or null, by column. */
const validValues=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)
  &&Object.entries(v as Record<string,unknown>).every(([k,x])=>k.length<=200&&(x===null||typeof x==='string'&&x.length<=2000));
/** Checked as it arrives, as every parameter is. */
export function validEdits(edits:unknown):boolean{
  return Array.isArray(edits)&&edits.every((e,i)=>
    (e?.version===undefined||Number.isInteger(e.version)&&e.version===i+1)&&typeof e?.at==='string'&&e.at.length<=40&&(
    typeof e.record==='string'&&e.record.length<=200&&(
      typeof e.column==='string'&&e.column.length<=200&&(e.from===null||typeof e.from==='string'&&e.from.length<=2000)
      &&(e.to===null||typeof e.to==='string'&&e.to.length<=2000)&&e.added===undefined&&e.removed===undefined
      // ONE KIND AT ONCE (review of PR #24): an entry with a column and an addition was accepted and applied as an addition.
      ||e.column===undefined&&(validValues(e.added)&&e.removed===undefined||validValues(e.removed)&&e.added===undefined))
    ||Number.isInteger(e.revokes)&&e.revokes>=1&&e.revokes<=i
    ||Number.isInteger(e.restore)&&e.restore>=0&&e.restore<=i));
}

/** The words a marked cell carries on hover. */
export const editedTitle=(e:{from:string|null;version?:number})=>
  `Edited by hand${e.version!==undefined?`, version ${e.version}`:''}: was ${e.from===null?'not recorded':`\u201c${e.from}\u201d`}`;

/** The records as CSV, the columns as shown and an unknown value left empty, never written as zero. */
export function recordsCsv(view:{columns:readonly string[];rows:readonly Record<string,unknown>[]}):string{
  const field=(v:unknown)=>{const text=valueText(v);if(text===null)return '';
    return /[",\r\n]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;};
  return [view.columns.map(field).join(','),...view.rows.map(row=>view.columns.map(c=>field(row[c])).join(','))].join('\r\n')+'\r\n';
}
