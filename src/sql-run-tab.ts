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
import {sqlRowsOf,sqlSectionBody,type SqlShown} from './sql-equivalent.js';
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
  // THE COLUMNS ARE COMPARED AS A SET, NOT IN THEIR ORDER, AND THAT IS A FINDING RATHER THAN A CHOICE (2026-12-18,
  // Gemini's review of 0.234, which proposed comparing them positionally). Trying it turned Relate's own comparison
  // red: on Hagelloch's self-join the step's table has "case_ID" where its query has "gender", so the generator and
  // the step order their columns differently and the two tables differ in a way a reader can see. Enforcing order
  // here would report "not the same table" on every Relate step until that is fixed, which is a change to what Run it
  // says about working examples and is the practitioner's to make. Recorded as `sql-21` in docs/audits/widget_sql.md.
  if(a.rows.length!==b.rows.length)
    return {same:false,why:`the step made ${a.rows.length} rows and the query made ${b.rows.length}`};
  // A NUMBER AND THE TEXT OF THAT NUMBER ARE ONE CELL; A SPACE IS NOT NOTHING. This used to end in `String(v).trim()`,
  // which was meant for the number case and quietly forgave whitespace too: a query that trimmed text the step kept,
  // or left '   ' where the step wrote '', was reported as the same table (2026-12-18).
  const write=(v:unknown):string=>v===null||v===undefined?'∅'
    :typeof v==='number'?String(Number(v.toPrecision(12))):String(v);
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

/** WHAT A WIDGET HANDS OVER to have its As SQL tab built. */
export interface SqlTabInput {
  /** Whether every table the query reads is here. False shows the waiting line and no Run it. */
  ready:boolean;
  /** The query, as `sql-equivalent.ts` writes it. Run only when `ready`; a refusal is caught and said. */
  make:()=>SqlShown;
  /** The step's own table, where the dialog has made one. Without it there is nothing to compare against. */
  made?:DataTable|undefined;
  /** The step's inputs, named exactly as the query names them. */
  tables:readonly QueryInput[];
  /** `the input` or `the inputs`, for the sentence under the query. */
  inputs?:string;
  /** WHERE NO TABLE OF THE STEP'S OWN CAN BE HAD, what to say in place of Run it. Apply ruleset's is made by the run,
   *  not by its dialog, so there is nothing here to compare a query against and the tab says so rather than offering a
   *  button that would compare it with nothing. */
  instead?:string;
}

/** THE AS SQL TAB OF A CONFIGURE DIALOG, and what **Run it** needs to be wired.
 *
 *  One builder for every step that has one (Relate, Select rows by value, Total within groups, Append rows, Apply
 *  ruleset), because five copies of this arrangement would be five chances for the query a widget shows and the query
 *  it runs to drift apart.
 *
 *  `run` is undefined where there is no query, or no table of the step's own to compare what comes back with. Both
 *  happen honestly: a step whose choices make it refuse has no query, and a step whose input has not arrived has no
 *  table. The tab says which, and no button appears that could not do anything. */
export function sqlConfigTab(esc:Escape,input:SqlTabInput):{tab:{id:string;label:string;body:string};
    run?:{sql:string;made:DataTable;tables:readonly QueryInput[]}}{
  // THE QUERY IS WRITTEN ONCE PER REDRAW, not twice. `relateTableSql` and `applyRulesetSql` RUN the step to write the
  // query -- that is how they refuse exactly where it refuses -- so asking for it again to find out whether there is
  // one would run the step a second time on every keystroke the dialog redraws on.
  let shown:SqlShown|undefined;
  if(input.ready)try{shown=input.make();}catch(error){shown={notShown:errorMessage(error)};}
  const sql=shown?.sql;
  const made=input.made;
  // EACH TABLE NAMED ONCE, or the query cannot be run here: two steps of the same label, which nothing stops a person
  // from making, would be two tables of one name in SQLite. The query still reads correctly; only Run it is held, and
  // the reason is given rather than the button quietly vanishing.
  const names=input.tables.map(t=>t.name);
  // CASE AS query-tables READS IT (Gemini's review of PR #64): `sameNames` lowercases before comparing, so "Cases" and
  // "cases" are one table to the query and were two to this guard -- the button offered, the query refused.
  const named=input.tables.length>0&&names.every(Boolean)
    &&new Set(names.map(n=>n.toLowerCase())).size===names.length;
  const can=!!sql&&!!made&&named;
  // NOTHING IS SAID ABOUT RUNNING A QUERY THAT IS NOT THERE: where the step refuses, the body above has already said so
  // in the step's own words, and a line about Run it underneath would answer a question nobody asked.
  const after=can?sqlRunControls(esc,names.join(' and '))
    :!input.ready||!sql?''
    :made&&!named?'<p class="muted">Run it needs each table named once. Two of the steps feeding this one have the same '
      +'name, so the query cannot be run here until one is renamed.</p>'
    :input.instead?`<p class="muted">${esc(input.instead)}</p>`
    :'<p class="muted">Run it appears once there is a query and a table to compare it with.</p>';
  const body=sqlSectionBody(input.ready,()=>shown!,esc,input.inputs??'the input',can)+after;
  return {tab:{id:'sql',label:'As SQL',body},
    ...(can?{run:{sql:sql!,made:made!,tables:input.tables}}:{})};
}
