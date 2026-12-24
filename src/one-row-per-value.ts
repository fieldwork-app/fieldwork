/** ONE ROW PER VALUE OF A LISTED CELL (experiment 246, 2026-12-08).
 *
 *  A cell can list several values: a task assigned to `Ana, Ben`, a work by `Smith, J; Lee, K`. Counted as it stands,
 *  `Ana, Ben` is a person of its own. This step copies each row once for each value its chosen column lists, that
 *  column then holding the one value, so a count, a total or a network reads one value a row.
 *
 *  WHAT A COPY CARRIES. Every other column, whole: a two-person task's 4 hours is on both copies, 8 in all. A share
 *  column says what part of the row each copy is (1/n), so a total of the shares counts each row that came in once.
 *
 *  THE SEPARATOR IS DECLARED, never guessed: a comma may sit inside a name. Values are trimmed; a value named twice in
 *  one cell is kept once; an empty cell keeps its row, with no value and a share of 1. Each is counted and said.
 *
 *  A TABLE READ WIDE is held melted, one row per value column of each record. Every melted row of a record carries the
 *  same cell, so copying row by row copies whole records; the share column joins the record's subject columns.
 */
import type {DataTable} from './data-table.js';
import {fileKeyColumns,wideRecords} from './data-table.js';
import {cellValues} from './select-rows.js';

export interface SplitSettings {column:string; separator:string}
export interface SplitResult {
  table:DataTable; shareColumn:string;
  /** Rows in and out; rows whose cell listed more than one value; values named twice in one cell; empty cells. */
  rowsIn:number; rowsOut:number; listed:number; repeated:number; empty:number;
  sentence:string;
}

const plural=(n:number,one:string,many=`${one}s`)=>`${n.toLocaleString('en')} ${n===1?one:many}`;

export function oneRowPerValue(table:DataTable,settings:SplitSettings):SplitResult{
  const column=settings.column?.trim(),separator=settings.separator??'';
  if(!column)throw new Error('Choose the column whose cells list several values.');
  const columns=fileKeyColumns(table);
  if(!columns.includes(column))
    throw new Error(`This table has no "${column}" column. Its columns are ${columns.join(', ')}.`);
  if(!separator)throw new Error(`Give the separator between the values in "${column}", such as a comma or a semicolon. `
    +'It is never guessed: a comma may sit inside a name.');
  const taken=new Set([...table.keys,...(table.wide?[...new Set(table.rows.map(r=>String(r.key[table.wide!.measureKey]??'')))]:[])]);
  let shareColumn='share';
  for(let n=2;taken.has(shareColumn);n++)shareColumn=`share ${n}`;

  const rows:DataTable['rows']=[];
  for(const row of table.rows){
    const values=[...new Set(cellValues(String(row.key[column]??''),separator))];
    if(!values.length){rows.push({key:{...row.key,[column]:'',[shareColumn]:'1'},value:row.value});continue;}
    const share=String(1/values.length);
    for(const value of values)rows.push({key:{...row.key,[column]:value,[shareColumn]:share},value:row.value});
  }
  // COUNTED PER RECORD, not per melted row: a wide record is several rows, and "2 cells listed several" means records.
  const made=table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  const cells=made?wideRecords(table)!.records.map(r=>String(r.key[column]??'')):table.rows.map(r=>String(r.key[column]??''));
  let listed=0,repeated=0,empty=0,recordsOut=0;
  for(const cell of cells){
    const all=cellValues(cell,separator),values=new Set(all).size;
    recordsOut+=Math.max(1,values);if(values>1)listed++;repeated+=all.length-values;if(!values)empty++;
  }
  const recordsIn=cells.length;

  // ONE RECORD A ROW, KEPT SO: where a row was a record (a declared record, or a key of one column naming each row once),
  // each copy is a record too, and says what it is. A table read wide keeps its own reading, from `wide`.
  const pk=table.primaryKey;
  const recordRows=!made&&(!!table.record||(pk?.length===1&&new Set(table.rows.map(r=>String(r.key[pk[0]!]??''))).size===table.rows.length));
  const {findings:_findings,alternateKeys,record,...rest}=table;
  const recordOut=recordRows?{one:`${record?.one??'row'} for one value of ${column}`,many:`${record?.many??'rows'}, one for each value of ${column}`}:undefined;
  // THE SHARE IS A NUMBER, DECLARED SO (`ds-4`, 2026-12-23): SQL holds a key column as numbers only where it is declared.
  const out:DataTable={...rest,keys:[...table.keys,shareColumn],rows,rowCount:rows.length,
    numericKeys:{...(table.numericKeys??{}),[shareColumn]:''},
    missingValueCount:rows.filter(r=>r.value===null).length,
    ...(table.primaryKey?{primaryKey:table.primaryKey.includes(column)?table.primaryKey:[...table.primaryKey,column]}:{}),
    ...(alternateKeys?{alternateKeys:alternateKeys.map(k=>k.includes(column)?k:[...k,column])}:{}),
    ...(table.wide?{wide:{...table.wide,subjectKeys:[...table.wide.subjectKeys,shareColumn]}}:{}),
    ...(recordOut?{record:recordOut}:{})};
  const noun=made?'record':'row';
  const sentence=`${plural(recordsIn,noun)} became ${plural(recordsOut,noun)}, one for each value of ${column} `
    +`separated by "${separator}"; ${plural(listed,'cell')} listed more than one`
    +(repeated?`, ${plural(repeated,'value')} named twice in a cell kept once`:'')
    +(empty?`, ${plural(empty,'empty cell')} kept as ${empty===1?'its':'their'} own ${noun}${empty===1?'':'s'}`:'')
    +`. ${shareColumn} holds each ${noun}'s part of the one it came from.`;
  return {table:out,shareColumn,rowsIn:recordsIn,rowsOut:recordsOut,listed,repeated,empty,sentence};
}
