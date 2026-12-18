/** THE QUERY, RUN IN THE DIALOG, ON THE STEP'S OWN TABLES.
 *
 *  The practitioner, 2026-12-17, having asked for As SQL to move into Configure: *"But Open in Query Tables in another
 *  widget, that might be disruptive. I am thinking more in the same configure dialog but a tab"*; and, of what the
 *  whole thing is for: *"when users see how a table is queried in SQL and how that query actually 'transforms' a table
 *  is enlightening [...] maximize its value for learning, and validation."*
 *
 *  So the query is not only shown. **Run it** executes it here, on this step's real inputs, and says whether what came
 *  back is the table the step itself made. Nothing is added to the canvas and no workflow is changed: the dialog is
 *  reading, exactly as the preview beside it reads.
 *
 *  ONE ENGINE, NOT TWO. It runs through `queryTables`, the same function the Query tables with SQL step runs and the
 *  same `SQLITE_ENGINE` its receipt names, loaded by `loadSQLite` on demand. A second implementation written here
 *  would make an agreement between them worth nothing.
 *
 *  AND AGREEING IS NOT BEING RIGHT. What this reports is that two implementations gave the same rows on this data.
 *  It is evidence about the shown query, not a proof of the step, and the words say so. */
import {loadSQLite} from './input-data.js';
import {queryTables,SQLITE_ENGINE,type QueryInput} from './query-tables.js';
import {sqlRowsOf} from './sql-equivalent.js';
import {errorMessage} from './guards.js';
import type {DataTable} from './data-table.js';
import type {Escape} from './types.js';

export const SQL_RUN='sql-run', SQL_RUN_RESULT='sql-run-result';

/** WHAT THE TWO TABLES AGREE ON, cell by cell, in order. Pure, so it is tested without a browser.
 *
 *  Compared as the eye compares them: every column of the step's table, every row, each value written out. A number
 *  and the text of that number are the same cell here, because SQLite hands back a REAL where the step holds the
 *  string it read, and a difference of representation is not a difference of result. */
export function sameRows(step:DataTable,got:DataTable):{same:true;rows:number;columns:number}
  |{same:false;why:string}{
  const a=sqlRowsOf(step),b=sqlRowsOf(got);
  const missing=a.columns.filter(c=>!b.columns.includes(c));
  if(missing.length)return {same:false,why:`the query's table has no ${missing.map(c=>`"${c}"`).join(', ')} column`
    +(missing.length===1?'':'s')+`; it has ${b.columns.map(c=>`"${c}"`).join(', ')}`};
  const extra=b.columns.filter(c=>!a.columns.includes(c));
  if(extra.length)return {same:false,why:`the query's table has ${extra.map(c=>`"${c}"`).join(', ')} that the step's does not`};
  if(a.rows.length!==b.rows.length)
    return {same:false,why:`the step made ${a.rows.length} rows and the query made ${b.rows.length}`};
  const write=(v:unknown):string=>v===null||v===undefined?'∅'
    :typeof v==='number'?String(Number(v.toPrecision(12))):String(v).trim();
  for(let i=0;i<a.rows.length;i++)for(const column of a.columns){
    const was=write(a.rows[i]![column]),now=write(b.rows[i]![column]);
    if(was!==now)return {same:false,why:`row ${i+1} differs at "${column}": the step has ${was}, the query ${now}`};
  }
  return {same:true,rows:a.rows.length,columns:a.columns.length};
}

/** The tab's run control and the place its answer goes. Shown only where there is a query and tables to run it on. */
export function sqlRunControls(esc:Escape,what:string):string{
  return `<div class="sql-run"><button type="button" class="button" id="${SQL_RUN}">Run it</button>`
    +`<p class="muted">Runs this query here, on ${esc(what)}, and compares what comes back with the table the step `
    +`itself made. Nothing is added to your workflow.</p>`
    +`<div id="${SQL_RUN_RESULT}" class="sql-run-result" role="status" aria-live="polite"></div></div>`;
}

/** Connects **Run it**. `tables` are the step's inputs, named as the query names them; `made` is the step's own table. */
export function wireSqlRun(root:ParentNode,{sql,tables,made,esc}:{sql:string;tables:readonly QueryInput[];
    made:DataTable;esc:Escape}):void{
  const button=root.querySelector<HTMLButtonElement>(`#${SQL_RUN}`);
  const said=root.querySelector<HTMLElement>(`#${SQL_RUN_RESULT}`);
  if(!button||!said)return;
  button.onclick=async()=>{
    button.disabled=true;
    said.className='sql-run-result';
    said.textContent='Loading the engine…';
    try{
      const SQL=await loadSQLite();
      const result=queryTables(SQL,tables,{label:'As SQL',query:sql});
      const check=sameRows(made,result.table);
      said.className=`sql-run-result ${check.same?'is-same':'is-different'}`;
      said.innerHTML=check.same
        ? `<p><strong>The same table.</strong> ${check.rows.toLocaleString('en')} rows and ${check.columns} columns, `
          +`every cell equal to the one the step made. Run in ${esc(SQLITE_ENGINE)}.</p>`
          +'<p class="muted">Two implementations gave the same rows on this data. That is what agreement means here; '
          +'it does not establish that either is right.</p>'
        : `<p><strong>Not the same table.</strong> ${esc(check.why)}.</p>`
          +`<p class="muted">Run in ${esc(SQLITE_ENGINE)}. A difference is worth reporting: the query is meant to be `
          +'what this step amounts to.</p>';
    }catch(error){
      said.className='sql-run-result is-different';
      said.innerHTML=`<p><strong>The query did not run.</strong> ${esc(errorMessage(error))}</p>`;
    }finally{button.disabled=false;}
  };
}
