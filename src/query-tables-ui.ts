/** QUERY TABLES WITH SQL'S STANDARD INSPECTOR AND DIALOG (experiment 248, 2026-12-10): the label, the inputs, the query,
 *  Configure… and what the last run said; in the dialog, how many tables, each by its step's name with its columns, the
 *  query, a unit for each new column of numbers, and the rows it makes, previewed on the tables the last run handed it. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector} from './inspector-kit.js';
import type {TableStepKit} from './table-steps-ui.js';
import type {DataTable} from './data-table.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup} from './data-table-ui.js';
import {PREVIEW_ROWS} from './long-tables.js';
import {sqlRowsOf} from './sql-equivalent.js';
import {queryTables,queryRefusal,queryTableCount,queryPort,sameNames,SQLITE_ENGINE} from './query-tables.js';
import {emptyPlan,planSql,type PlanTable,type QueryPlan} from './query-builder.js';
import {builderMarkup,wireBuilder} from './query-builder-ui.js';

type Params=WorkflowNode<'query_tables'>['params'];

/** What the step will do, in one sentence. */
export function querySentence(p:Params,names:readonly string[]):string{
  if(queryRefusal(p.query))return 'Not set up yet: write the query in Configure…';
  return `A SQL query over ${names.map(n=>`"${n}"`).join(' and ')}, run in ${SQLITE_ENGINE}.`;
}
const namesOf=(kit:TableStepKit,node:WorkflowNode<'query_tables'>,count=queryTableCount(node.params))=>
  Array.from({length:count},(_,i)=>kit.sourceName(node.id,queryPort(i),`table ${i+1}`));

async function openQueryConfig(kit:TableStepKit,node:WorkflowNode<'query_tables'>){
  const esc=kit.esc;
  // THE ENGINE FIRST, so the preview can run as the dialog draws; it is loaded once and kept.
  const {loadSQLite}=await import('./input-data.js');
  const SQL=await loadSQLite();
  type Draft={count:number;query:string;units:Record<string,string>;plan:QueryPlan;byHand:boolean};
  // EACH TABLE AND NAME BY ITS PLACE, for as many as are asked: a count above eight read past a list of eight and named
  // the ninth "undefined" (PR #42 review).
  const tableAt=(i:number):DataTable|undefined=>kit.tableOn(node.id,queryPort(i));
  const nameAt=(i:number):string=>kit.sourceName(node.id,queryPort(i),`table ${i+1}`);
  const tablesTo=(count:number)=>Array.from({length:count},(_,i)=>tableAt(i));
  const namesTo=(count:number)=>Array.from({length:count},(_,i)=>nameAt(i));
  // WHAT THE FORM KNOWS OF THE TABLES: their names and columns, once the steps before have handed them on.
  const shapesOf=(count:number):PlanTable[]|undefined=>{const ready=tablesTo(count);
    return ready.every(t=>t?.kind==='data-table')?ready.map((t,i)=>({name:nameAt(i),...sqlRowsOf(t!)})):undefined;};
  const plan=structuredClone(node.params.plan)??emptyPlan();
  const firstShapes=shapesOf(queryTableCount(node.params));
  let query=node.params.query??'';
  const byHand=!!query.trim()&&(!node.params.plan||!firstShapes||planSql(plan,firstShapes).sql!==query);
  // AN EMPTY STEP STARTS FROM THE FORM: every column of the first table, previewed at once.
  if(!query.trim()&&firstShapes)query=planSql(plan,firstShapes).sql??'';
  openConfigDialog<Draft>({id:'query-dialog',widget:kit.title('query_tables'),step:node.params.label||kit.title('query_tables'),wide:true,
    draft:{count:queryTableCount(node.params),query,units:{...(node.params.units??{})},plan,byHand},
    sections:draft=>{
      const listed=Array.from({length:draft.count},(_,i)=>{const t=tableAt(i);
        const file=t?.kind==='data-table'?sqlRowsOf(t):undefined;
        return `<li><strong>"${esc(nameAt(i))}"</strong>: `+(file?file.columns.map(c=>`${esc(c)}${file.numbers.includes(c)?' (numbers)':''}`).join(', ')
          :'its columns are shown once the workflow has run')+'</li>';}).join('');
      let settings=`<div class="field"><label class="field-label" for="query-count">How many tables it reads</label>`
        +`<input id="query-count" type="number" min="1" step="1" value="${draft.count}"></div>`
        +`<p>Each table is named by its step, in double quotes in the query:</p><ul class="query-tables">${listed}</ul>`;
      const shapes=shapesOf(draft.count);
      settings+=shapes?builderMarkup(draft.plan,shapes,esc,draft.byHand)
        :'<p>Run the workflow once to build the query from the tables\' columns; it can be written by hand before then.</p>';
      const formProblem=shapes&&!draft.byHand?planSql(draft.plan,shapes).problem:undefined;
      settings+=`<div class="field"><label class="field-label" for="query-text">The query</label>`
        +`<textarea id="query-text" class="query-text" rows="10" spellcheck="false">${esc(draft.query)}</textarea>`
        +`<small>One SELECT, or WITH … SELECT. A key column is text and an empty cell in it is ''; a column of numbers holds `
        +`numbers, and an empty cell is NULL. Divide as 1.0 * a / b: SQLite divides whole numbers as whole numbers.</small></div>`;
      if(formProblem)return {settings,message:{tone:'warning',text:formProblem},blocked:true};
      const refusal=queryRefusal(draft.query)??sameNames(namesTo(draft.count));
      if(refusal)return {settings,message:{tone:'warning',text:refusal},blocked:true};
      const ready=tablesTo(draft.count);
      if(!ready.every(t=>t?.kind==='data-table'))return {settings,preview:'<p>Run the workflow once to see the rows this makes.</p>'};
      try{
        const made=queryTables(SQL,ready.map((t,i)=>({table:t!,name:nameAt(i)})),{label:'',query:draft.query,units:draft.units});
        const numbers=sqlRowsOf(made.table).numbers;
        // A UNIT FOR EACH COLUMN OF NUMBERS NOT PASSED THROUGH WITH ONE (question 5): asked, as Apply ruleset asks it.
        const asked=numbers.filter(c=>made.newColumns.includes(c)||made.unitless.includes(c)||draft.units[c]!==undefined);
        if(asked.length)settings+=`<fieldset class="query-units"><legend>Units of the columns it makes</legend>`
          +asked.map((c,i)=>`<div class="field"><label class="field-label" for="query-unit-${i}">Unit of ${esc(c)}</label>`
            +`<input id="query-unit-${i}" data-query-unit="${esc(c)}" value="${esc(draft.units[c]??'')}" placeholder="For example cases per 1,000 people"></div>`).join('')
          +'<small>Left empty, the result says the column has no unit.</small></fieldset>';
        return {settings,preview:`<p class="select-preview-count">${esc(made.sentence)}</p>`+dataTableMarkup(made.table,esc,{pageSize:PREVIEW_ROWS})};
      }catch(error){return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};}
    },
    wire:(root,draft,redraw)=>{
      root.querySelector<HTMLInputElement>('#query-count')?.addEventListener('change',e=>{
        const n=Math.max(1,Math.round(Number((e.target as HTMLInputElement).value)||1));draft.count=n;
        // A FORM ON A TABLE NO LONGER READ starts again.
        if(draft.plan.from>=n||(draft.plan.join?.table??0)>=n)draft.plan=emptyPlan();redraw();});
      const shapes=shapesOf(draft.count);
      const written=()=>shapes?planSql(draft.plan,shapes).sql:undefined;
      if(shapes)wireBuilder(root,draft.plan,shapes,()=>{if(!draft.byHand){const sql=written();if(sql)draft.query=sql;}redraw();},
        // REPLACED WITH THE FORM'S even while the form cannot write one: the form's own problem is then said, where the
        // button did nothing, unsaid (PR #42 review). The query in the box stays until the form can write one.
        ()=>{const sql=written();if(sql)draft.query=sql;draft.byHand=false;redraw();});
      // THE QUERY AS TYPED, read when the box is left: redrawing as each key is pressed would take the cursor away.
      root.querySelector<HTMLTextAreaElement>('#query-text')?.addEventListener('change',e=>{draft.query=(e.target as HTMLTextAreaElement).value;
        draft.byHand=!shapes||written()!==draft.query;redraw();});
      root.querySelectorAll<HTMLInputElement>('[data-query-unit]').forEach(input=>input.addEventListener('change',()=>{
        const c=input.dataset.queryUnit!,u=input.value.trim();if(u)draft.units[c]=u;else delete draft.units[c];redraw();}));
    },
    apply:draft=>{kit.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='query_tables')return;
      // FEWER TABLES DROP THE CONNECTIONS TO THE PORTS THAT GO.
      const kept=new Set(Array.from({length:draft.count},(_,i)=>queryPort(i)));
      w.edges=w.edges.filter(e=>!(e.to===node.id&&/^records(_\d+)?$/.test(e.port)&&!kept.has(e.port)));
      if(draft.count>1)t.params.tableCount=draft.count;else delete t.params.tableCount;
      t.params.query=draft.query;
      // THE FORM IS KEPT unless it was never used: a query written by hand from an empty form.
      if(draft.byHand&&!draft.plan.columns.length&&!draft.plan.where.length&&!draft.plan.group.length&&!draft.plan.join)delete t.params.plan;
      else t.params.plan=draft.plan;
      const units=Object.fromEntries(Object.entries(draft.units).filter(([,u])=>u.trim()));
      if(Object.keys(units).length)t.params.units=units;else delete t.params.units;});},
  },esc);
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
export const queryInspector:OwnInspector<'query_tables'>={
  markup:(n,kit)=>{const k=kit as TableStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('query-label',p.label||'Query tables with SQL'))
      +kit.section('Inputs',kit.inputs(n))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(querySentence(p,namesOf(k,n)))}</p>`
        +(queryRefusal(p.query)?'':`<pre class="sql-equivalent" tabindex="0" role="region" aria-label="The query">${kit.esc(p.query)}</pre>`)+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);},
  wire:(n,kit,root)=>{root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=kit.workflow().nodes.find(x=>x.id===n.id);
    if(node?.type==='query_tables')void openQueryConfig(kit as TableStepKit,node as WorkflowNode<'query_tables'>);});},
};
