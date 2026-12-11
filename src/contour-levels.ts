/** LEVELS FROM A TABLE'S COLUMN (2026-12-09, the practitioner: the sea level's contour "from the workflow"). Each distinct
 *  number the column holds, in order; a cell that is not a number is not a level. The column is read as the file has it. */
import type {DataTable} from './data-table.js';
import {sqlRowsOf} from './sql-equivalent.js';

export function levelsFromColumn(table:DataTable,column:string):number[]{
  const file=sqlRowsOf(table);
  if(!file.columns.includes(column))throw new Error(`The table connected to levels has no column “${column}”. Its columns: ${file.columns.join(', ')}.`);
  const numbers=file.rows.map(row=>row[column]).filter(v=>v!==null&&v!==undefined&&String(v).trim()!=='')
    .map(Number).filter(Number.isFinite);
  return [...new Set(numbers)].sort((a,b)=>a-b);
}

/** The columns of a table that hold a number in every filled cell, offered as the column of levels. A declared key is
 *  not one (2026-12-10): a tide gauge's PSMSL number identifies it, and counting it left two columns and no choice. */
export function levelColumnsOf(table:DataTable):string[]{
  const file=sqlRowsOf(table);
  // A KEY IS NOT A LEVEL, such as a gauge's identifier, unless the table declares it numeric (2026-12-10): rules write a
  // computed value as a key declared numeric with its unit, and a sea level worked out by rules is a level.
  const keys=new Set((table.keys||[]).filter(k=>!(table.numericKeys&&k in table.numericKeys)));
  return file.columns.filter(c=>!keys.has(c)).filter(c=>{const filled=file.rows.map(r=>r[c]).filter(v=>v!==null&&v!==undefined&&String(v).trim()!=='');
    return filled.length>0&&filled.every(v=>Number.isFinite(Number(v)));});
}

/** THE COLUMN OF LEVELS (PR #41's review): the one chosen; or else the table's own value column where it is a column of
 *  the table as it reads; or else its only column of numbers. A wide table's value field is the melted name "value",
 *  which is no column of the table, and naming it failed the run with "no column “value”". Undefined where a column has
 *  to be chosen. */
export function levelColumnFor(table:DataTable,chosen?:string):string|undefined{
  const picked=chosen?.trim();
  if(picked)return picked;
  const own=table.valueField?.trim();
  if(own&&sqlRowsOf(table).columns.includes(own))return own;
  const numbers=levelColumnsOf(table);
  return numbers.length===1?numbers[0]:undefined;
}
