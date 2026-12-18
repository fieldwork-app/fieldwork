/** QUERY TABLES WITH SQL (experiment 248; admission review 2026-12-10). One or more tables in, a single `SELECT` or
 *  `WITH … SELECT` over them, named by their steps' labels, and its rows out as a table.
 *
 *  WHAT IT KEEPS, as every table step keeps it:
 *  - Each input is loaded as As SQL shows it (`sqlRowsOf`): a wide file is one row per record with the file's columns;
 *    a key column is text, an empty cell ''; a column of numbers is numbers, an empty cell NULL.
 *  - The query reads. One statement, starting SELECT or WITH, run on a database of its own holding copies of the inputs
 *    and nothing else, so nothing outside it can change; a statement that changed a row there is refused anyway, since
 *    its rows would not be a table read from the inputs.
 *  - The query is kept verbatim in the receipt, with the engine and its version.
 *  - A new column of numbers has no unit unless one is declared on the step; the result says which have none. A column
 *    passed through under its own name keeps the unit its input declared.
 *  - No cap on rows, the query's length or time: none was decided.
 *
 *  THE RESULT'S COLUMNS. A column whose every value is a number, or empty, and at least one a number, is a column of
 *  numbers; any other is a key. One column of numbers is the table's value; several make a wide table, one row per
 *  record, as a wide file is read; none makes a table of keys. Which keys identify a row is not inferred. */
import type {SqlJsStatic} from 'sql.js';
import {sqlRowsOf,ident} from './sql-equivalent.js';
import type {DataTable} from './data-table.js';

export const SQLITE_ENGINE='SQLite (sql.js 1.14.1, with its extension functions)';

export interface QueryParams {
  label:string;
  /** The query, as written. */
  query?:string;
  /** How many tables it reads; absent or less than 1 is 1. */
  tableCount?:number;
  /** The unit of a column the query makes, as declared on the step. */
  units?:Record<string,string>;
}
export const queryPort=(index:number):string=>index===0?'records':`records_${index+1}`;
export const queryTableCount=(p:{tableCount?:number}):number=>Number.isInteger(p.tableCount)&&p.tableCount!>1?p.tableCount!:1;

/** The query with its comments taken out, to read its first word. */
const uncommented=(query:string)=>query.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g,' ').trim();

/** WHY A QUERY CANNOT RUN, before it runs, or null: nothing written, or a first word that is not SELECT or WITH. */
export function queryRefusal(query:string|undefined):string|null{
  const text=uncommented(query??'');
  if(!text)return 'Write a query in Configure…: a single SELECT over the tables connected.';
  if(!/^(select|with)\b/i.test(text))return `A query here reads tables: it starts with SELECT or WITH, and this one starts with "${text.split(/\s+/)[0]}".`;
  return null;
}

export interface QueryInput {name:string; table:DataTable}
export interface QueryResult {
  table:DataTable;
  sentence:string;
  rowsIn:number[];
  rowsOut:number;
  /** Columns of numbers the inputs did not have under that name. */
  newColumns:string[];
  /** Columns of numbers with no unit, declared or passed through. */
  unitless:string[];
}

/** Two inputs under one name could not be told apart in the query. */
export function sameNames(names:readonly string[]):string|null{
  const seen=new Map<string,number>();
  for(const n of names){const k=n.toLowerCase();seen.set(k,(seen.get(k)??0)+1);}
  const twice=[...seen].find(([,count])=>count>1);
  return twice?`Two tables are named "${names.find(n=>n.toLowerCase()===twice[0])}", so the query could not tell them apart. Rename one of the steps.`:null;
}

/** Each input's units: a table's value column's unit, and its columns' declared units. */
function unitsOf(table:DataTable):Record<string,string>{
  const out:Record<string,string>={};
  for(const [c,m] of Object.entries(table.columns??{}))if(m.unit?.trim())out[c]=m.unit.trim();
  if(table.unit?.trim()&&table.valueField)out[table.valueField]=table.unit.trim();
  return out;
}

export function queryTables(SQL:SqlJsStatic,inputs:readonly QueryInput[],params:QueryParams):QueryResult{
  const refusal=queryRefusal(params.query);if(refusal)throw new Error(refusal);
  const clash=sameNames(inputs.map(i=>i.name));if(clash)throw new Error(clash);
  const db=new SQL.Database();
  try{
    const rowsIn:number[]=[];
    const inputNumbers=new Set<string>();
    // ONE TRANSACTION for the copies: row by row, each insert was its own (PR #42 review measured 50,000 rows at 692 ms, 27 ms in one).
    db.run('BEGIN');
    for(const {name,table} of inputs){
      const file=sqlRowsOf(table);rowsIn.push(file.rows.length);
      for(const c of file.numbers)inputNumbers.add(c);
      if(!file.columns.length)throw new Error(`"${name}" has no columns, so there is nothing to query in it.`);
      db.run(`CREATE TABLE ${ident(name)} (${file.columns.map(c=>`${ident(c)} ${file.numbers.includes(c)?'REAL':'TEXT'}`).join(', ')})`);
      const insert=db.prepare(`INSERT INTO ${ident(name)} VALUES (${file.columns.map(()=>'?').join(', ')})`);
      for(const row of file.rows)insert.run(file.columns.map(c=>row[c]??null));
      insert.free();
    }
    db.run('COMMIT');
    // READ-ONLY ONCE THE INPUTS ARE IN: a WITH … DELETE that matched no row changed nothing, so counting changes let it
    // through (PR #42 review). SQLite now refuses any statement that would write; the count stays as a second check.
    db.run('PRAGMA query_only = ON');
    const changes=()=>Number(db.exec('SELECT total_changes()')[0]!.values[0]![0]);
    const before=changes();
    // ONE STATEMENT: the first is run, and anything after it but comments is refused rather than ignored. The iterator
    // frees a statement when it moves to the next, so only the first is taken from it.
    const statements=db.iterateStatements(params.query!),first=statements.next();
    if(first.done)throw new Error(queryRefusal('')!);
    const statement=first.value;
    if(uncommented(statements.getRemainingSQL().replace(/^[\s;]+/,''))){statement.free();
      throw new Error('A query here is one statement, and this one has more. Remove what follows the first ";".');}
    const columns:string[]=statement.getColumnNames();
    const raw:unknown[][]=[];
    const readOnly='This query changed rows. A query here only reads: write it as a SELECT.';
    try{while(statement.step())raw.push(statement.get());}
    catch(e){if(/readonly|read-only|query_only/i.test((e as Error).message))throw new Error(readOnly);throw e;}
    finally{statement.free();}
    if(changes()!==before)throw new Error(readOnly);
    if(!columns.length)throw new Error('This query gives no columns. A query here reads: write it as a SELECT.');
    if(new Set(columns.map(c=>c.toLowerCase())).size!==columns.length){
      const twice=columns.find((c,i)=>columns.findIndex(d=>d.toLowerCase()===c.toLowerCase())!==i);
      throw new Error(`Two columns of the result are called "${twice}". Name each with AS.`);}
    return resultTable(columns,raw,inputs,params,rowsIn,inputNumbers);
  }finally{db.close();}
}

function resultTable(columns:string[],raw:unknown[][],inputs:readonly QueryInput[],params:QueryParams,rowsIn:number[],inputNumbers:ReadonlySet<string>):QueryResult{
  const at=(c:string)=>columns.indexOf(c);
  // EVERY VALUE NULL IS STILL A COLUMN OF NUMBERS WHERE AN INPUT HAD IT AS ONE (Gemini's review of PR #64,
  // 2026-12-18). `any` demanded one non-null number, so a column that came out empty on every row -- Total within
  // groups over groups that each hold a missing cell, or Select rows keeping the rows whose numeric column is empty --
  // was demoted to a text key, where an empty cell reads as '' rather than NULL. The step's own table has NULL there,
  // so `Run it` reported `row 1 differs at "x": the step has null, the query ''` on a query that is in fact the same.
  // The evidence is the input's: a column the inputs loaded as REAL does not stop being numeric by coming out empty.
  const numbers=columns.filter(c=>{let any=false;
    for(const row of raw){const v=row[at(c)];if(v===null||v===undefined)continue;if(typeof v!=='number'||!Number.isFinite(v))return false;any=true;}
    return any||inputNumbers.has(c);});
  const keys=columns.filter(c=>!numbers.includes(c));
  const text=(v:unknown)=>v===null||v===undefined?'':v instanceof Uint8Array?`(${v.length} bytes)`:String(v);
  const keyOf=(row:unknown[])=>Object.fromEntries(keys.map(c=>[c,text(row[at(c)])]));
  const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:null;
  // UNITS: declared on the step, else the unit its input gave a column of that name, where every input giving it agrees.
  const declared=Object.fromEntries(Object.entries(params.units??{}).map(([c,u])=>[c,u.trim()]).filter(([,u])=>u));
  const passed:Record<string,string>={};
  for(const c of numbers){const given=[...new Set(inputs.flatMap(i=>{const u=unitsOf(i.table)[c];return u?[u]:[];}))];if(given.length===1)passed[c]=given[0]!;}
  const unit=(c:string)=>declared[c]??passed[c];
  const newColumns=numbers.filter(c=>!inputNumbers.has(c));
  const unitless=numbers.filter(c=>!unit(c));
  const described=Object.fromEntries(numbers.filter(c=>unit(c)).map(c=>[c,{unit:unit(c)!,origin:(declared[c]?'practitioner':'file') as 'practitioner'|'file',confirmed:true}]));
  let table:DataTable;
  if(numbers.length===1){
    const value=numbers[0]!;
    const rows=raw.map(row=>({key:keyOf(row),value:num(row[at(value)])}));
    table={kind:'data-table',keys,valueField:value,...(unit(value)?{unit:unit(value)}:{}),...(Object.keys(described).length?{columns:described}:{}),
      rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length};
  }else if(!numbers.length){
    const rows=raw.map(row=>({key:keyOf(row),value:null}));
    table={kind:'data-table',keys,valueField:'',rows,rowCount:rows.length,missingValueCount:0};
  }else{
    // SEVERAL COLUMNS OF NUMBERS: one row per record and column, marked wide, as a wide file is read.
    let measure='measure';for(let k=2;columns.some(c=>c.toLowerCase()===measure);k++)measure=`measure_${k}`;
    const rows=raw.flatMap(row=>numbers.map(c=>({key:{...keyOf(row),[measure]:c},value:num(row[at(c)])})));
    table={kind:'data-table',keys:[...keys,measure],valueField:'value',wide:{measureKey:measure,subjectKeys:keys},
      ...(Object.keys(described).length?{columns:described}:{}),
      rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length};
  }
  const sentence=`${inputs.map((i,n)=>`${rowsIn[n]!.toLocaleString('en-US')} row${rowsIn[n]===1?'':'s'} of ${i.name}`).join(' and ')} read; `
    +`${raw.length.toLocaleString('en-US')} row${raw.length===1?'':'s'} out, in ${columns.length} column${columns.length===1?'':'s'}`
    +(newColumns.length?`; new: ${newColumns.join(', ')}`:'')+'.'
    +(unitless.length?` No unit for ${unitless.join(', ')}: declare ${unitless.length===1?'it':'them'} in Configure….`:'')
    +' The query is the step\'s plan: a query that runs is not a query that is right.';
  return {table,sentence,rowsIn,rowsOut:raw.length,newColumns,unitless};
}
