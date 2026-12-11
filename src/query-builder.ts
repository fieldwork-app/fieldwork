/** QUERY TABLES WITH SQL'S BUILDER (experiment 248, 2026-12-10): a form, one part per clause, that writes the query.
 *  The query stays the step's plan and the only thing that runs; the form is kept beside it so the dialog opens where
 *  it was left. Every SQLite pitfall the engine audit measured that a form can close is closed here, in the SQL it
 *  writes, and nowhere else. */
import {ident,literal} from './sql-equivalent.js';

/** A column of one of the step's tables, by the table's place among the inputs. */
export interface PlanColumn {table:number; column:string}
export type Comparison='is'|'is not'|'less than'|'at most'|'more than'|'at least'|'is empty'|'is not empty';
export const COMPARISONS:readonly Comparison[]=['is','is not','less than','at most','more than','at least','is empty','is not empty'];
export type Summary='as it is'|'count of rows'|'sum'|'mean'|'smallest'|'largest'|'median'|'divided by';
export const SUMMARIES:readonly Summary[]=['as it is','count of rows','sum','mean','smallest','largest','median','divided by'];
export interface PlanCondition {column:PlanColumn; compare:Comparison; value:string}
export interface PlanOutput {kind:Summary; column?:PlanColumn; over?:PlanColumn; times?:number; as:string}
export interface QueryPlan {
  from:number;
  join?:{table:number; left:string; right:string; unmatched:'keep'|'drop'};
  where:PlanCondition[];
  group:PlanColumn[];
  columns:PlanOutput[];
  having:{output:string; compare:Comparison; value:string}[];
  order:{output:string; descending:boolean}[];
}
/** What the builder knows of each table: its name in the query, its columns, which of them hold numbers. */
export interface PlanTable {name:string; columns:readonly string[]; numbers:readonly string[]}

export const emptyPlan=():QueryPlan=>({from:0,where:[],group:[],columns:[],having:[],order:[]});

const OPERATORS:Record<Exclude<Comparison,'is empty'|'is not empty'>,string>={'is':'=','is not':'<>','less than':'<','at most':'<=','more than':'>','at least':'>='};
const AGGREGATES:Partial<Record<Summary,string>>={sum:'SUM',mean:'AVG',smallest:'MIN',largest:'MAX',median:'MEDIAN'};
const numberish=(v:string)=>v.trim()!==''&&Number.isFinite(Number(v));

/** The tables the plan reads: the first, and the joined one if any. */
export const tablesIn=(plan:QueryPlan)=>plan.join?[plan.from,plan.join.table]:[plan.from];

/** The query a plan writes, or why it cannot write one. */
export function planSql(plan:QueryPlan,tables:readonly PlanTable[]):{sql?:string;problem?:string}{
  const t=(i:number)=>tables[i];
  if(!t(plan.from))return {problem:'Choose the table the rows come from.'};
  const reading=tablesIn(plan);
  const has=(c:PlanColumn)=>reading.includes(c.table)&&!!t(c.table)?.columns.includes(c.column);
  const isNumbers=(c:PlanColumn)=>!!t(c.table)?.numbers.includes(c.column);
  const col=(c:PlanColumn)=>`${ident(t(c.table)!.name)}.${ident(c.column)}`;
  const named=(c:PlanColumn)=>`${c.column} of ${t(c.table)?.name??'a table not read'}`;

  if(plan.join){const j=plan.join;
    if(j.table===plan.from||!t(j.table))return {problem:'Choose another table to join with.'};
    if(!t(plan.from)!.columns.includes(j.left)||!t(j.table)!.columns.includes(j.right))
      return {problem:`Choose the column of ${t(plan.from)!.name} and the column of ${t(j.table)!.name} that must match.`};}

  const condition=(left:string,compare:Comparison,value:string,numbers:boolean,what:string):{sql?:string;problem?:string}=>{
    if(compare==='is empty')return {sql:`(${left} IS NULL OR ${left} = '')`};
    if(compare==='is not empty')return {sql:`(${left} IS NOT NULL AND ${left} <> '')`};
    // A NUMBER IS COMPARED AS A NUMBER: '10' < '9' as text, and SQLite would say so without a word.
    if(numbers&&!numberish(value))return {problem:`${what} holds numbers; "${value}" is not one.`};
    return {sql:`${left} ${OPERATORS[compare]} ${numbers?String(Number(value)):literal(value)}`};
  };

  const where:string[]=[];
  for(const w of plan.where){
    if(!has(w.column))return {problem:`Keep rows where: ${named(w.column)} is not a column of the tables read.`};
    const made=condition(col(w.column),w.compare,w.value,isNumbers(w.column),named(w.column));
    if(made.problem)return made;where.push(made.sql!);}

  for(const g of plan.group)if(!has(g))return {problem:`Group by: ${named(g)} is not a column of the tables read.`};
  const grouped=plan.group.length>0;
  // SUMMARISED: within groups, or over every row at once when nothing is grouped and every column is a summary.
  // A ratio alone is taken row by row; beside a summary or within groups, it is the sum over the sum.
  const summarised=grouped||plan.columns.some(o=>o.kind!=='as it is'&&o.kind!=='divided by');
  const select:{sql:string;as:string;numbers:boolean;plain?:boolean}[]=plan.group.map(g=>({sql:col(g),as:g.column,numbers:isNumbers(g),plain:true}));
  if(!plan.columns.length&&!grouped){
    // EVERY COLUMN, a joined table's key once: two columns of one name would be refused.
    for(const i of reading)for(const c of t(i)!.columns){
      if(plan.join&&i===plan.join.table&&c===plan.join.right)continue;
      select.push({sql:col({table:i,column:c}),as:c,numbers:isNumbers({table:i,column:c}),plain:true});}
  }
  for(const o of plan.columns){
    const as=o.as.trim();
    if(!as)return {problem:'Give each column of the result a name.'};
    if(o.kind==='count of rows'){select.push({sql:'COUNT(*)',as,numbers:true});continue;}
    if(!o.column||!has(o.column))return {problem:`${as}: choose a column of the tables read.`};
    if(o.kind==='as it is'){
      // NEITHER GROUPED NOR SUMMARISED: SQLite would take it from one row of each group, and not say which.
      if(summarised&&!plan.group.some(g=>g.table===o.column!.table&&g.column===o.column!.column))
        return {problem:`${as}: the rows are summarised, so ${named(o.column)} must be grouped by or summarised.`};
      select.push({sql:col(o.column),as,numbers:isNumbers(o.column),plain:as===o.column.column});continue;}
    if(!isNumbers(o.column))return {problem:`${as}: ${named(o.column)} holds no numbers to ${o.kind==='divided by'?'divide':`take the ${o.kind} of`}.`};
    if(o.kind==='divided by'){
      if(!o.over||!has(o.over))return {problem:`${as}: choose the column to divide by.`};
      if(!isNumbers(o.over))return {problem:`${as}: ${named(o.over)} holds no numbers to divide by.`};
      const times=o.times??1;
      if(!Number.isFinite(times))return {problem:`${as}: "times" must be a number.`};
      // 1.0 * FIRST, so whole numbers are not divided as whole numbers; within groups, the sum over the sum.
      const [a,b]=summarised?[`SUM(${col(o.column)})`,`SUM(${col(o.over)})`]:[col(o.column),col(o.over)];
      select.push({sql:`1.0${times===1?'':` * ${times}`} * ${a} / ${b}`,as,numbers:true});continue;}
    select.push({sql:`${AGGREGATES[o.kind]}(${col(o.column)})`,as,numbers:true});
  }
  const names=select.map(s=>s.as.toLowerCase());
  const twice=select.find((s,i)=>names.indexOf(s.as.toLowerCase())!==i);
  if(twice)return {problem:`Two columns of the result are named ${twice.as}. Rename one.`};

  const byName=(name:string)=>select.find(s=>s.as===name);
  const having:string[]=[];
  for(const h of plan.having){
    if(!summarised)return {problem:'Keep groups where: choose what to group by, or summarise a column, first.'};
    const s=byName(h.output);
    if(!s)return {problem:`Keep groups where: the result has no column ${h.output}.`};
    // THE EXPRESSION, NOT ITS NAME: a name in HAVING is SQLite's leniency, and not every engine's.
    const made=condition(s.sql,h.compare,h.value,s.numbers,h.output);
    if(made.problem)return made;having.push(made.sql!);}
  const order:string[]=[];
  for(const o of plan.order){
    const s=byName(o.output);
    if(!s)return {problem:`Order by: the result has no column ${o.output}.`};
    // EMPTY CELLS LAST either way, as DuckDB orders them; SQLite alone would put them first. A column as it is is
    // ordered by its table and name, since a bare name both joined tables have is ambiguous; a text column's empty cell
    // is '', not NULL, so it is made NULL to come last (PR #42 review).
    const by=s.plain||!s.numbers?s.sql:ident(o.output);
    order.push(`${s.numbers?by:`NULLIF(${by}, '')`}${o.descending?' DESC':''} NULLS LAST`);}

  const j=plan.join;
  const sql=['SELECT '+select.map(s=>s.plain?s.sql:`${s.sql} AS ${ident(s.as)}`).join(',\n       '),
    `FROM ${ident(t(plan.from)!.name)}`,
    ...(j?[`${j.unmatched==='keep'?'LEFT JOIN':'JOIN'} ${ident(t(j.table)!.name)} ON ${col({table:plan.from,column:j.left})} = ${col({table:j.table,column:j.right})}`]:[]),
    ...(where.length?['WHERE '+where.join('\n  AND ')]:[]),
    ...(grouped?['GROUP BY '+plan.group.map(col).join(', ')]:[]),
    ...(having.length?['HAVING '+having.join('\n   AND ')]:[]),
    ...(order.length?['ORDER BY '+order.join(', ')]:[])].join('\n');
  return {sql};
}

/** The names of the result's columns, as the plan writes them, for Keep groups where and Order by to choose from. */
export function outputNames(plan:QueryPlan,tables:readonly PlanTable[]):string[]{
  const names=plan.group.map(g=>g.column);
  if(!plan.columns.length&&!plan.group.length){
    for(const i of tablesIn(plan))for(const c of tables[i]?.columns??[])
      if(!(plan.join&&i===plan.join.table&&c===plan.join.right))names.push(c);
    return names;}
  return [...names,...plan.columns.map(o=>o.as.trim()).filter(Boolean)];
}
