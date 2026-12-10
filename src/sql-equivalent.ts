/** THE SQL A TABLE STEP AMOUNTS TO, READ ONLY (experiment 248, question 6; the practitioner, 2026-12-09: "Show each
 *  step's SQL" first, before a SQL step). Each table step's Inspector shows the query that would make the same table in
 *  SQLite from the step's input, so a practitioner can learn SQL on their own data and see that two ways to a table are
 *  the same. Nothing here runs a query: the text is shown, and tests/sql-equivalent.test.mjs runs each one in SQLite
 *  on the step's input and compares the rows with the step's own result.
 *
 *  WHAT THE QUERY READS. The input is a table named by its step's label, with the columns of the file: a wide file is one
 *  row per record with its own columns, never one row per record per column. A key column is text, an empty cell an empty
 *  string; a number column is a number, an empty cell NULL (`sqlRowsOf`).
 *
 *  WHERE PLAIN SQL WOULD DIFFER, the query is written to match the step and a comment line in it says why. A setting
 *  this cannot write exactly is said as not shown, never approximated. */
import {wideRecords,type DataTable} from './data-table.js';
import type {ParamsByType} from './types.js';

export interface SqlShown {sql?:string; notShown?:string}

/** A name in a query: double quotes, a double quote doubled. */
export const ident=(name:string)=>`"${name.replace(/"/g,'""')}"`;
/** A text value in a query: single quotes, a single quote doubled. */
export const literal=(value:string)=>`'${value.replace(/'/g,"''")}'`;
const numberish=(v:string)=>v.trim()!==''&&Number.isFinite(Number(v));

/** THE TABLE THE QUERY READS: its columns, which hold numbers, and its rows, as the file has them. */
export interface SqlTable {columns:string[]; numbers:string[]; rows:Record<string,string|number|null>[]}
export function sqlRowsOf(table:DataTable):SqlTable{
  const wide=wideRecords(table);
  if(wide){
    const rows=wide.records.map(r=>({...Object.fromEntries(wide.subject.map(k=>[k,String(r.key[k]??'')])),
      ...Object.fromEntries(wide.columns.map(c=>[c,r.values[c]??null]))}));
    return {columns:[...wide.subject,...wide.columns],numbers:wide.columns,rows};
  }
  const value=table.valueField;
  const rows=table.rows.map(r=>({...Object.fromEntries(table.keys.map(k=>[k,String(r.key[k]??'')])),[value]:r.value??null}));
  return {columns:[...table.keys,value],numbers:[value],rows};
}
const measureOf=(table:DataTable)=>table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;

/** SELECT ROWS BY VALUE (0.8.0). */
export function selectRowsSql(p:ParamsByType['select_rows'],table:DataTable,input:string):SqlShown{
  const from=ident(input),made=measureOf(table),file=sqlRowsOf(table);
  const subject=made?file.columns.filter(c=>!file.numbers.includes(c)):[];
  if(p.first){
    const {n,by,order}=p.first,within=(p.first.within??[]).filter(Boolean);
    // A key column holds text: ranked as a number, so 9 comes before 10.
    const v=file.numbers.includes(by)?ident(by):`CAST(${ident(by)} AS REAL)`;
    // THE RANK'S NAME IS ONE THE TABLE DOES NOT HAVE, and the file's own columns are selected by name: a column already
    // called rank was read in its place (PR #40's review, 2026-12-09); SQLite matches names whatever their case, so
    // Rank is the same name (the final review).
    const held=new Set(file.columns.map(c=>c.toLowerCase()));
    let rank='rank';for(let k=2;held.has(rank);k++)rank=`rank_${k}`;
    return {sql:[
      `-- Ties for the last place are all kept, so RANK and not ROW_NUMBER; a row with no ${by} is not ranked.`,
      `-- Fieldwork lists the groups as they first come, each by its value; this query sets no order.`,
      `SELECT ${file.columns.map(ident).join(', ')} FROM (`,
      `  SELECT *, RANK() OVER (${within.length?`PARTITION BY ${within.map(ident).join(', ')} `:''}ORDER BY ${v} ${order==='largest'?'DESC':'ASC'}) AS ${ident(rank)}`,
      `  FROM ${from}`,
      `  WHERE ${ident(by)} IS NOT NULL AND ${ident(by)} <> ''`,
      `)`,
      `WHERE ${ident(rank)} <= ${n};`].join('\n')};
  }
  if(p.separator)return {notShown:'A cell listing several values is matched by any one of them; SQLite has no plain way to split a cell, so no query is shown.'};
  const column=p.keyColumn;
  // CHOOSING AMONG A WIDE FILE'S COLUMNS chooses columns, not rows.
  if(made&&column===made){
    const named=p.values.map(v=>v.trim()).filter(Boolean),kept=p.leaveOut?file.numbers.filter(c=>!named.includes(c)):named.filter(c=>file.numbers.includes(c));
    return {sql:[`-- Choosing among the file's columns keeps columns, not rows.`,`SELECT ${[...subject,...kept].map(ident).join(', ')}`,`FROM ${from};`].join('\n')};
  }
  if(p.range&&(p.range.from||p.range.to)){
    const values=file.rows.map(r=>String(r[column]??'')).filter(v=>v!=='');
    // DATES ONLY WHERE THE CELLS ARE DATES; a column with no values is read by the range's own ends (PR #40's review).
    const isDate=(v:string)=>/^\d{4}-\d{2}-\d{2}/.test(v);
    const dates=values.length?values.every(isDate):[p.range.from,p.range.to].filter(Boolean).every(v=>isDate(v!)),c=ident(column);
    const ends=dates
      ?[p.range.from&&`${c} >= ${literal(p.range.from)}`,p.range.to&&`substr(${c}, 1, 10) <= ${literal(p.range.to)}`]
      :[p.range.from&&`CAST(${c} AS REAL) >= ${Number(p.range.from)}`,p.range.to&&`CAST(${c} AS REAL) <= ${Number(p.range.to)}`];
    return {sql:[
      ...(dates&&p.range.to?[`-- A day as the end takes the whole day: a date and time on ${p.range.to} is kept.`]:[]),
      `SELECT *`,`FROM ${from}`,`WHERE ${c} <> ''`,...ends.filter(Boolean).map(e=>`  AND ${e}`)].join('\n')+';'};
  }
  const named=p.values.map(v=>v.trim()).filter(Boolean),c=ident(column);
  if(!column||!named.length)return {notShown:'Not set up yet: choose what to keep in Configure\u2026'};
  const list=named.map(v=>file.numbers.includes(column)&&numberish(v)?String(Number(v)):literal(v)).join(', ');
  if(p.leaveOut)return {sql:[
    `-- An empty cell is kept: NOT IN alone would drop it, since NULL is never NOT IN a list.`,
    `SELECT *`,`FROM ${from}`,`WHERE ${c} IS NULL OR ${c} NOT IN (${list});`].join('\n')};
  return {sql:[
    `-- In the order the values are named.`,
    `SELECT *`,`FROM ${from}`,`WHERE ${c} IN (${list})`,
    `ORDER BY CASE ${c} ${named.map((v,i)=>`WHEN ${file.numbers.includes(column)&&numberish(v)?String(Number(v)):literal(v)} THEN ${i}`).join(' ')} END, rowid;`].join('\n')};
}

/** TOTAL WITHIN GROUPS (0.11.0): one row per group. A share and each row beside its group are not shown yet. */
export function groupTableSql(p:ParamsByType['group_table'],table:DataTable,input:string):SqlShown{
  if(p.share)return {notShown:'Shares are not shown as SQL yet.'};
  if(p.beside)return {notShown:'Each row beside its group is not shown as SQL yet.'};
  const aggregate=p.aggregate??'sum';
  if(aggregate==='median')return {notShown:'SQLite has no MEDIAN, so no query is shown.'};
  const from=ident(input),made=measureOf(table),file=sqlRowsOf(table);
  const by=p.by.map(b=>b.trim()).filter(Boolean);
  if(!by.length)return {notShown:'Not set up yet: choose the columns to total within in Configure\u2026'};
  if(made&&by.includes(made))return {notShown:'Totals by a wide file\'s columns are not shown as SQL yet.'};
  if(made&&p.total&&!file.columns.includes(p.total))return {notShown:`This table has no "${p.total}" column.`};
  if(p.total&&table.numericKeys?.[p.total])return {notShown:`"${p.total}" is read in its unit, such as "4 hours"; that reading is not shown as SQL yet.`};
  // WHAT IS TOTALLED: the value column, the column chosen, or, on a wide file, each of its columns.
  const measures=aggregate==='count'?[]:p.total?[p.total]:made?file.numbers:[table.valueField];
  const keyColumn=(m:string)=>!file.numbers.includes(m);
  const read=(m:string)=>keyColumn(m)?`CAST(NULLIF(TRIM(${ident(m)}), '') AS REAL)`:ident(m);
  const sql=(m:string)=>{const v=read(m);
    const fn=aggregate==='sum'?'SUM':aggregate==='minimum'?'MIN':aggregate==='maximum'?'MAX':'AVG';
    // AN EMPTY CELL MAKES ITS GROUP'S TOTAL UNKNOWN, unless empty cells are excluded: SQL's aggregates skip it silently.
    const body=aggregate==='sum'&&p.excludeMissing?`COALESCE(SUM(${v}), 0)`:`${fn}(${v})`;
    return p.excludeMissing?body:`CASE WHEN COUNT(${v}) = COUNT(*) THEN ${body} END`;};
  const selected=[...by.map(ident),
    ...(aggregate==='count'?[`COUNT(*) AS ${ident(table.record?.many??'rows')}`]:measures.map(m=>`${sql(m)} AS ${ident(m)}`))];
  // THE GROUPS IN ORDER: by their numbers where every value of a column starts with one, otherwise as they first come.
  const leading=(v:string)=>/^\s*-?\d/.test(v);
  const groupsHeld=new Set(file.rows.map(r=>by.map(b=>String(r[b]??'')).join('\u0000')));
  const numbered=by.filter(b=>[...groupsHeld].every(g=>leading(g.split('\u0000')[by.indexOf(b)]??'')));
  // THE INNER TABLE'S NAME IS NOT THE INPUT'S: a step before named "first" compared each row with itself (PR #40's review),
  // and "First" too, since SQLite matches names whatever their case (the final review).
  let alias='first';for(let k=2;alias===input.toLowerCase();k++)alias=`first_${k}`;
  const order=numbered.length
    ?by.map(b=>numbered.includes(b)?`CAST(${ident(b)} AS REAL)`:`(SELECT MIN(rowid) FROM ${from} AS ${ident(alias)} WHERE ${ident(alias)}.${ident(b)} = ${from}.${ident(b)})`)
    :['MIN(rowid)'];
  return {sql:[
    ...(p.excludeMissing?[`-- Empty cells excluded: each group totals what was recorded.`]
      :aggregate==='count'?[]:[`-- A group holding an empty cell totals to nothing known, so the total is NULL there.`]),
    ...(aggregate==='sum'?[`-- Fieldwork rounds a sum to the most decimals among the values it adds.`]:[]),
    `SELECT ${selected.join(',\n       ')}`,`FROM ${from}`,`GROUP BY ${by.map(ident).join(', ')}`,`ORDER BY ${order.join(', ')};`].join('\n')};
}
