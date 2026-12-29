/** Keeping some rows of a table: by the values of a key column, every value but some, or a range of dates or numbers.
 *
 *  Selection is a different operation from arithmetic, useful wherever a table carries more rows than a figure should
 *  show. It sat beside Derive a value until that widget was retired into Apply ruleset (experiment 188, 2026-11-08).
 */
import {wideRecords,type DataTable} from './data-table.js';

export interface SelectResult {table:DataTable; kept:number; dropped:number; absent:string[]}

/** Keeps the rows whose `keyColumn` holds one of `values`, in the order named.
 *
 *  A named value the table does not have is reported rather than ignored: asking for a row that
 *  is not there is usually a typo or a changed upstream table, and silently returning fewer rows
 *  than asked for is how a figure ends up missing a category nobody noticed. */
/** A COLUMN OF THE TABLE, READ FOR EACH ROW (2026-11-30, group C of the pickers): a key column as it stands, or, on a
 *  melted wide file, one of the file's columns, each row reading its record's value there, so a filter on it keeps or
 *  drops whole records. Throws naming the columns the table has, the file's own where it was wide. */
function columnReader(table:DataTable,column:string):(row:DataTable['rows'][number])=>string{
  if(table.keys.includes(column))return row=>String(row.key[column]??'');
  const made=table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  const measures=made?[...new Set(table.rows.map(r=>String(r.key[made]??'')))]:[];
  if(!made||!measures.includes(column))
    throw new Error(`This table has no "${column}" column. Its columns are ${(made?[...table.keys.filter(k=>k!==made),...measures]:table.keys).join(', ')}.`);
  // EACH ROW READS ITS OWN RECORD (PR #14's Copilot review): read by its keys, two records sharing them both took the
  // last one's value, and "total = 20" kept the Alpha whose total was 10 beside the one whose total was 20.
  const held=new Map<DataTable['rows'][number],string>();
  for(const record of wideRecords(table)!.records){const v=record.values[column];
    for(const at of record.rows)held.set(table.rows[at]!,v===null||v===undefined?'':String(v));}
  return row=>held.get(row)??'';
}

/** RECORDS, NOT MELTED ROWS (2026-11-30): on a wide file a record is one row per column, so what is kept and left out
 *  is counted in records; selecting among its columns themselves counts rows, which is what changes. */
function inRecords(table:DataTable,keyColumn:string,result:SelectResult):SelectResult{
  const made=table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  if(!made||keyColumn===made)return result;
  // COUNTED, NOT DIVIDED: a ragged file's records do not each have every column.
  const all=wideRecords(table)!.records.length,kept=wideRecords(result.table)?.records.length??0;
  return {...result,kept,dropped:all-kept};
}
/** A CELL THAT LISTS SEVERAL VALUES (2026-12-08): a task assigned to two people is one row whose cell names both, with a
 *  separator between them. Given the separator, each value in a cell is read on its own, trimmed; without one, the cell
 *  is one value. */
export function cellValues(cell:string,separator?:string):string[]{
  return separator?cell.split(separator).map(v=>v.trim()).filter(Boolean):[cell];
}
export function selectRows(table:DataTable,keyColumn:string,values:string[],leaveOut=false,separator?:string):SelectResult {
  return inRecords(table,keyColumn,selectRowsOf(table,keyColumn,values,leaveOut,separator||undefined));
}
function selectRowsOf(table:DataTable,keyColumn:string,values:string[],leaveOut=false,separator?:string):SelectResult {
  const cell=columnReader(table,keyColumn),read=(row:DataTable['rows'][number])=>cellValues(cell(row),separator);
  const wanted=values.map(value=>value.trim()).filter(Boolean);
  if(!wanted.length)throw new Error(`Name at least one value of "${keyColumn}" to ${leaveOut?'leave out':'keep'}.`);
  // EVERY VALUE BUT THESE (experiment 182): twelve doubled weeks out of 833, which a list of values to keep would need
  // 821 ticks to say. Rows keep the table's order; a value named and not present is reported, as for keeping.
  if(leaveOut){
    const present=new Set(table.rows.flatMap(read));
    const absent=wanted.filter(value=>!present.has(value)),out=new Set(wanted);
    const rows=table.rows.filter(row=>!read(row).some(v=>out.has(v)));
    if(!rows.length)throw new Error(`Leaving out ${wanted.length===1?`"${wanted[0]}"`:`those ${wanted.length} values`} of "${keyColumn}" leaves no rows.`);
    return {table:{...table,rows,rowCount:rows.length,missingValueCount:rows.filter(row=>row.value===null).length},
      kept:rows.length,dropped:table.rows.length-rows.length,absent};
  }
  const present=new Set(table.rows.flatMap(read));
  const absent=wanted.filter(value=>!present.has(value));
  if(absent.length===wanted.length)
    throw new Error(`None of ${wanted.map(v=>`"${v}"`).join(', ')} is a value of "${keyColumn}" in this `
      +`table, which holds ${[...present].map(v=>`"${v}"`).join(', ')}. Nothing would be left to show.`);
  // Ordered by the values as named, so a 2x2 reads in the order the practitioner asked for
  // rather than the order the file happened to be written in.
  // A cell listing several values ranks by the first of them named.
  const rank=new Map(wanted.map((value,index)=>[value,index]));
  const rankOf=(row:DataTable['rows'][number])=>Math.min(...read(row).map(v=>rank.get(v)??Infinity));
  const rows=table.rows.filter(row=>rankOf(row)<Infinity).sort((x,y)=>rankOf(x)-rankOf(y));
  return {table:{...table,rows,rowCount:rows.length,
    missingValueCount:rows.filter(row=>row.value===null).length},
    kept:rows.length,dropped:table.rows.length-rows.length,absent};
}

/** WHETHER A COLUMN'S VALUES HAVE AN ORDER TO COMPARE BY, and which. The practitioner, 2026-11-03,
 *  ticking fourteen days out of 3,653: *"this is not frictionless"*. A range is two values instead
 *  of a list, but only where "between" means something: every value an ISO date, or every value a
 *  number. A column mixing the two, or holding text, is offered no range, because any order picked
 *  for it would be one this application invented. Empty cells do not decide it. */
export type ValueOrder='date'|'number';
const ISO_DATE=/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
export function orderOf(values:string[]):ValueOrder|undefined {
  const held=values.filter(value=>value!=='');
  if(!held.length)return undefined;
  if(held.every(value=>ISO_DATE.test(value)))return 'date';
  if(held.every(value=>value.trim()!==''&&Number.isFinite(Number(value))))return 'number';
  return undefined;
}

/** Inside `from` to `to`, both included; an empty end is open. ISO dates compare as text, which is
 *  their order; numbers as numbers, so 9 comes before 10. */
export function inRange(value:string,order:ValueOrder,from:string,to:string):boolean {
  if(value==='')return false;
  if(order==='number'){
    const n=Number(value);
    return (from===''||n>=Number(from))&&(to===''||n<=Number(to));
  }
  // AN END THAT IS A DAY TAKES THE WHOLE DAY (Gemini's review of PR #38, 2026-12-08): a date and time on that day,
  // 2025-08-20T15:00, sorts after 2025-08-20 as text and was dropped from a range ending on the 20th.
  const upTo=to.length===10&&value.length>10?value.slice(0,10):value;
  return (from===''||value>=from)&&(to===''||upTo<=to);
}

/** Keeps the rows whose `keyColumn` lies from `from` to `to`, both included, in the table's own
 *  order. A row with no value in the column is outside every range, so it is dropped and counted. */
export function selectRange(table:DataTable,keyColumn:string,from:string,to:string):SelectResult {
  return inRecords(table,keyColumn,selectRangeOf(table,keyColumn,from,to));
}
function selectRangeOf(table:DataTable,keyColumn:string,from:string,to:string):SelectResult {
  const read=columnReader(table,keyColumn);
  from=from.trim();to=to.trim();
  if(!from&&!to)throw new Error(`Give "${keyColumn}" a from, a to, or both.`);
  const values=table.rows.map(read);
  const order=orderOf(values);
  if(!order)throw new Error(`"${keyColumn}" holds values that are not all dates or all numbers, so it has no order `
    +'to take a range of. Choose the values to keep instead.');
  if(order==='number')for(const end of [from,to])if(end&&!Number.isFinite(Number(end)))
    throw new Error(`"${end}" is not a number, and "${keyColumn}" holds numbers.`);
  if(order==='date')for(const end of [from,to])if(end&&!ISO_DATE.test(end))
    throw new Error(`"${end}" is not a date written as year-month-day, and "${keyColumn}" holds dates.`);
  if(from&&to&&!inRange(to,order,from,''))
    throw new Error(`The range runs from ${from} to ${to}, which is backwards.`);
  const rows=table.rows.filter((_,index)=>inRange(values[index]!,order,from,to));
  if(!rows.length){
    const held=values.filter(Boolean).sort(order==='number'?(a,b)=>Number(a)-Number(b):undefined);
    throw new Error(`No row of "${keyColumn}" lies from ${from||'the start'} to ${to||'the end'}. `
      +`The column runs from ${held[0]} to ${held.at(-1)}. Nothing would be left to show.`);
  }
  return {table:{...table,rows,rowCount:rows.length,
    missingValueCount:rows.filter(row=>row.value===null).length},
    kept:rows.length,dropped:table.rows.length-rows.length,absent:[]};
}

/** What a range says in a receipt and on a node: the ends as given, an open end said as open. */
export const rangeSentence=(keyColumn:string,from:string,to:string)=>
  from&&to?`${keyColumn} from ${from} to ${to}`:from?`${keyColumn} from ${from} on`:`${keyColumn} up to ${to}`;

/** THE FIRST n BY A VALUE (the chart gallery's top-k and argmax, experiment 244; the practitioner, 2026-12-09: Select
 *  rows gains it, within each group if chosen). n = 1 within groups keeps the largest, or smallest, in each.
 *
 *  TIES ARE KEPT: two rows tied for the last place are both kept, since choosing one would be choosing by the file's
 *  order, which says nothing. A row with no value cannot be ranked: it is left out and counted. */
export interface FirstRequest {n:number; by:string; order:'largest'|'smallest'; within?:string[]}
export interface FirstResult extends SelectResult {noValue:number}
export function selectFirst(table:DataTable,request:FirstRequest):FirstResult{
  const {n,by,order}=request,within=(request.within??[]).filter(Boolean);
  if(!Number.isInteger(n)||n<1)throw new Error(`Keep a whole number of rows, 1 or more; "${n}" is not.`);
  const read=by===table.valueField&&!table.keys.includes(by)
    ?(row:DataTable['rows'][number])=>row.value===null||row.value===undefined?'':String(row.value):columnReader(table,by);
  // WHAT IS RANKED: a row, or on a wide file a record, all its rows kept or left out together (2026-11-30's rule).
  const made=table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  const units:number[][]=made&&by!==made?wideRecords(table)!.records.map(r=>r.rows):table.rows.map((_,i)=>[i]);
  const numbers=units.map(unit=>{const v=read(table.rows[unit[0]!]!).trim();return v===''?null:Number(v);});
  if(numbers.some(v=>v!==null&&!Number.isFinite(v)))
    throw new Error(`"${by}" holds values that are not numbers, so its rows cannot be ranked by it.`);
  const groupOf=within.map(column=>columnReader(table,column));
  const groupKey=(unit:number[])=>groupOf.map(f=>f(table.rows[unit[0]!]!)).join('\u0000');
  const groups=new Map<string,number[]>();
  units.forEach((unit,u)=>{if(numbers[u]===null)return;const g=groupKey(unit);if(!groups.has(g))groups.set(g,[]);groups.get(g)!.push(u);});
  const sign=order==='largest'?-1:1;
  const chosen:number[]=[];
  // The groups in the order they first came; within each, by the value, ties in the table's order.
  for(const members of groups.values()){
    const sorted=[...members].sort((a,b)=>sign*(numbers[a]!-numbers[b]!)||a-b);
    const last=sorted[Math.min(n,sorted.length)-1]!;
    for(const u of sorted)if(sign*(numbers[u]!-numbers[last]!)<=0)chosen.push(u);
  }
  const rows=chosen.flatMap(u=>units[u]!.map(i=>table.rows[i]!));
  const noValue=numbers.filter(v=>v===null).length;
  if(!rows.length)throw new Error(`No row of "${by}" holds a number, so none can be ranked.`);
  return {table:{...table,rows,rowCount:rows.length,missingValueCount:rows.filter(row=>row.value===null).length},
    kept:chosen.length,dropped:units.length-chosen.length,absent:[],noValue};
}
/** What the step keeps, in a sentence. */
export const firstSentence=(r:FirstRequest)=>{
  const within=(r.within??[]).filter(Boolean),each=within.length?` in each ${within.join(' and ')}`:'';
  return r.n===1&&within.length
    ?`Keeps the row with the ${r.order} ${r.by}${each}; rows tied for it are all kept.`
    :`Keeps the ${r.n} row${r.n===1?'':'s'} with the ${r.order} ${r.by}${each}; rows tied for the last place are all kept.`;
};

/** WHAT THE STEP DID, FOR THE READER OF A PRODUCT (0.237 item 33, the notes-audience read). The receipt's method line is
 *  republished into Methods as written (`src/core.ts`), and it was written for the Inspector: "kept Y of Ill" printed
 *  43 times across nine worked examples, with no subject, no verb and no full stop (notes-11 of
 *  docs/audits/notes-audience-2026-12-17.md). This sentence names the step, counts the rows, quotes every value named
 *  and glosses the column where somebody described it -- beside its name, never instead of it. Every value is listed:
 *  a reader of Methods is owed all of them, and the Inspector's shorter sentence is `selectSentence`. */
export interface SelectMethodParams {label?:string; keyColumn:string; values:string[]; leaveOut?:boolean; separator?:string;
  range?:{from:string;to:string}; first?:FirstRequest}
export function selectMethod(table:DataTable,p:SelectMethodParams,
  r:{kept:number;dropped:number;absent:string[];noValue?:number}):string{
  const many=table.record?.many??'rows',one=table.record?.one??'row',total=r.kept+r.dropped;
  const count=(n:number)=>n.toLocaleString('en');
  const said=table.columns?.[p.keyColumn],gloss=said?.label&&said.label!==p.keyColumn?said.label:said?.description;
  const column=(name:string)=>name===p.keyColumn&&gloss?`${name} (${gloss})`:name;
  const quoted=(values:string[])=>{const q=values.map(v=>`"${v}"`);
    return q.length<2?q.join(''):`${q.slice(0,-1).join(', ')} or ${q.at(-1)}`;};
  const which=(n:number)=>n===1?'the one':'those';
  const were=(n:number)=>n===1?'was':'were';
  const opening=(n:number,done:string)=>`In "${p.label||'Select rows by value'}", ${count(n)} of the ${count(total)} `
    +`${total===1?one:many} ${were(n)} ${done}`;
  if(p.first){
    const f=p.first,within=(f.within??[]).filter(Boolean),each=within.length?` in each ${within.join(' and ')}`:'';
    const lead=f.n===1?`the one with the ${f.order} ${f.by}${each}, rows tied for it all kept`
      :`the ${count(f.n)} with the ${f.order} ${f.by}${each}, rows tied for the last place all kept`;
    return `${opening(r.kept,'kept')}: ${lead}.`
      +(r.noValue?` Of those left out, ${count(r.noValue)} had no ${f.by} to rank by.`:'');
  }
  if(p.range){
    const from=p.range.from.trim(),to=p.range.to.trim(),dated=ISO_DATE.test(from||to);
    const span=from&&to?`from ${from} to ${to}, both ends included`
      :from?`${from} or ${dated?'later':'more'}`:`${to} or ${dated?'earlier':'less'}`;
    return `${opening(r.kept,'kept')}: ${which(r.kept)} whose ${column(p.keyColumn)} is ${span}.`;
  }
  const values=p.values.map(v=>v.trim()).filter(Boolean),verb=p.separator?'lists':'is';
  const list=p.separator?`, each cell read as a list separated by "${p.separator}"`:'';
  const absent=r.absent.length?` ${quoted(r.absent)} ${r.absent.length===1?'was':'were'} named and no ${one} holds `
    +`${r.absent.length===1?'it':'them'}.`:'';
  if(p.leaveOut)
    return `${opening(r.dropped,'left out')}: ${which(r.dropped)} whose ${column(p.keyColumn)} ${verb} ${quoted(values)}${list}.`
      +` The other ${count(r.kept)} ${were(r.kept)} kept.${absent}`;
  return `${opening(r.kept,'kept')}: ${which(r.kept)} whose ${column(p.keyColumn)} ${verb} ${quoted(values)}${list}.${absent}`;
}
