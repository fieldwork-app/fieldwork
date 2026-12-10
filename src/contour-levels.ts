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

/** The columns of a table that hold a number in every filled cell, offered as the column of levels. */
export function levelColumnsOf(table:DataTable):string[]{
  const file=sqlRowsOf(table);
  return file.columns.filter(c=>{const filled=file.rows.map(r=>r[c]).filter(v=>v!==null&&v!==undefined&&String(v).trim()!=='');
    return filled.length>0&&filled.every(v=>Number.isFinite(Number(v)));});
}
