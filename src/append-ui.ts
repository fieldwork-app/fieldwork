import {wordsHint} from './figure-words.js';
/** APPEND ROWS, IN THE STANDARD DIALOG (experiment 186, 2026-11-14: changed that day, so moved, as every widget touched
 *  is). The Inspector says in one sentence what is stacked; how many tables, the column naming each row's source and
 *  its labels, whether the labels are numbers, and a new key are here, with the stacked table as the preview, and
 *  nothing reaches the workflow until Apply. The controls keep the ids they had in the Inspector. */
import {recordsSaid,type DataTable} from './data-table.js';
import {PREVIEW_ROWS} from './long-tables.js';
import type {Escape,ParamsByType} from './types.js';
import {openConfigDialog} from './config-dialog.js';
import {columnMatches,columnMatchesMarkup} from './column-matches.js';
import {openWalkthrough} from './table-walkthrough.js';
import {appendWalkthrough} from './table-walkthroughs.js';
import {dataTableMarkup,wireTablePages} from './data-table-ui.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {appendRowsSql} from './sql-equivalent.js';
import {sqlConfigTab,wireSqlRun} from './sql-run-tab.js';
import {appendTables,appendSentence,appendTableCount,appendLabel,appendPort,valueMismatch,columnGrid,placeColumn,renameStacked,lineUpOf,fileColumnsOf,type StackUnder} from './append-rows.js';

type Params=ParamsByType['append_rows'];
export interface AppendDraft {count:number; nameSource:boolean; sourceColumn:string; labels:string[];
  numbers:boolean; unit:string; newKey:boolean; keyColumn:string;
  /** Each table's own column stacked under another name: the one most of the tables use, or one given. */
  stackUnder?:StackUnder[];
  /** Every table's value column stacked under this name; empty, each keeps its own. */
  valuesAs:string}

export function appendDraftOf(p:Params):AppendDraft{
  const count=appendTableCount(p);
  return {count,nameSource:!!p.nameSource,sourceColumn:p.sourceColumn??'source',
    labels:Array.from({length:count},(_,i)=>p.labels?.[i]??(i===0?p.firstLabel:i===1?p.secondLabel:undefined)??''),
    numbers:!!p.labelsAreNumbers,unit:p.labelsAreNumbers?.unit??'',newKey:p.newKey!==undefined,keyColumn:p.newKey??'row',
    ...(p.stackUnder?{stackUnder:p.stackUnder.map(m=>({...m}))}:{}),valuesAs:p.valuesAs??''};
}
export function applyAppendDraft(p:Params,d:AppendDraft):void{
  if(d.count<=2)delete p.tableCount;else p.tableCount=d.count;
  p.nameSource=d.nameSource;
  if(d.nameSource){p.sourceColumn=d.sourceColumn.trim()||'source';p.labels=d.labels.slice(0,d.count).map(l=>l.trim());
    delete p.firstLabel;delete p.secondLabel;
    if(d.numbers)p.labelsAreNumbers={unit:d.unit.trim()};else delete p.labelsAreNumbers;}
  else delete p.labelsAreNumbers;
  if(d.newKey)p.newKey=d.keyColumn.trim()||'row';else delete p.newKey;
  // Undefined: no choice made, so a complete match is lined up automatically; an array, even empty, is the person's.
  if(d.valuesAs.trim())p.valuesAs=d.valuesAs.trim();else delete p.valuesAs;
  if(d.stackUnder)p.stackUnder=d.stackUnder.filter(m=>m.table<d.count).map(m=>({...m}));else delete p.stackUnder;
}
const asParams=(d:AppendDraft):Params=>{const p={label:''} as Params;applyAppendDraft(p,d);return p;};

/** THE INSPECTOR'S ONE SENTENCE. */
export function appendSettingsSentence(p:Params):string{
  const count=appendTableCount(p),labels=Array.from({length:count},(_,i)=>appendLabel(p,i));
  return `Stacks the rows of ${count} tables, columns lined up by name`
    +(p.nameSource?`; "${p.sourceColumn||'source'}" says which: ${labels.join(', ')}${p.labelsAreNumbers?`, as numbers${p.labelsAreNumbers.unit?` in ${p.labelsAreNumbers.unit}`:''}`:''}`:'')
    +(p.newKey?`; "${p.newKey}" numbers every row as a new key`:'')
    +(p.stackUnder?.length?`; ${p.stackUnder.map(m=>`table ${m.table+1}'s "${m.column}" under "${m.as}"`).join(', ')}`:'')
    +(p.valuesAs?`; values stacked as "${p.valuesAs}"`:'')+'.';
}

export interface AppendConfigView {
  step:string;
  /** Each port's table, in port order, where the last run had it. */
  tables:(DataTable|undefined)[];
  /** The step feeding each port, by name. */
  sources:string[];
  /** The value column each step feeding a port declares, where it says without a run. */
  values?:(string|undefined)[];
  initial:AppendDraft;
  apply:(d:AppendDraft)=>void;
}

export function openAppendConfig(view:AppendConfigView,esc:Escape):void{
  let shown:DataTable|undefined;
  // AS SQL, A TAB OF THIS DIALOG (the practitioner, 2026-12-17, of Relate's: *"I think the AS SQL should be in Configure
  // dialog, as a tab"*). A UNION ALL of as many tables as the step has, which is the query least likely to be read in a
  // rail: one SELECT per table, each with the columns the grid above lines up.
  let ranOn:ReturnType<typeof sqlConfigTab>['run'];
  const asSql=(d:AppendDraft,made?:DataTable)=>{
    const ts=view.tables.slice(0,d.count),names=view.sources.slice(0,d.count);
    const ready=ts.length>=d.count&&ts.every(t=>t?.kind==='data-table');
    const {tab,run}=sqlConfigTab(esc,{ready,made,inputs:'the inputs',
      tables:ready?ts.map((t,i)=>({name:names[i]??'',table:t as DataTable})):[],
      make:()=>appendRowsSql(asParams(d),ts as DataTable[],names,appendTables,lineUpOf,appendLabel)});
    ranOn=run;return [tab];
  };
  openConfigDialog<AppendDraft>({
    id:'append-config',widget:'Append rows',step:view.step,draft:view.initial,
    sections:d=>{
      const name=(i:number)=>d.count===2?(i===0?'the first table':'the second table'):`table ${i+1}`;
      const settings='<p class="description">Stacks the tables’ rows in order, lining their columns up as Columns says: by name, '
        +'or a table’s own column under another’s name. All must measure the same thing in the same unit.</p>'
        // SHOWN ON A MADE-UP EXAMPLE (experiment 223), with the choices made below, before they are applied.
        +'<p><button class="button" id="append-show-me" data-show-me>Show me how it works</button></p>'
        +`<div class="inspector-actions"><button type="button" id="append-add-table" class="button small">＋ Add a table</button>`
        +`<button type="button" id="append-remove-table" class="button small"${d.count<=2?' disabled':''}>Remove the last table</button></div>`
        +`<p class="muted">${d.count} tables, one input each${view.sources.some(Boolean)?`: ${view.sources.slice(0,d.count).map((s,i)=>esc(s||`${name(i)}, not connected`)).join('; ')}`:''}.</p>`
        +'<!--values-->'
        +'<!--columns-->'
        +`<label class="check"><input type="checkbox" id="append-name-source"${d.nameSource?' checked':''}> Name the source of each row</label>`
        +(d.nameSource
          ?`<div class="field"><label class="field-label" for="append-source">Column naming the source</label>`
            +`<input id="append-source" maxlength="60" value="${esc(d.sourceColumn)}" placeholder="source"></div>`
            +Array.from({length:d.count},(_,i)=>{const id=i===0?'append-first':i===1?'append-second':`append-label-${i+1}`;
              return `<div class="field"><label class="field-label" for="${id}">Label for rows of ${name(i)}</label>`
                +`<input id="${id}" data-append-label="${i}" maxlength="60" value="${esc(d.labels[i]??'')}" placeholder="${i===0?'first':i===1?'second':`table ${i+1}`}"></div>`;}).join('')
            +wordsHint(esc)
            +`<label class="check"><input type="checkbox" id="append-numbers"${d.numbers?' checked':''}> The labels are numbers</label>`
            +(d.numbers?`<div class="field"><label class="field-label" for="append-numbers-unit">Their unit</label>`
              +`<input id="append-numbers-unit" maxlength="40" value="${esc(d.unit)}" placeholder="weeks before"></div>`:'')
          :'')
        +`<label class="check"><input type="checkbox" id="append-new-key"${d.newKey?' checked':''}> Create a new primary key</label>`
        +(d.newKey?`<div class="field"><label class="field-label" for="append-key">New key column</label>`
          +`<input id="append-key" maxlength="60" value="${esc(d.keyColumn)}"></div>`
          +`<p class="muted">Numbers every row 1 to N. The old key column stays${d.nameSource?', and source with the old key is kept as a second unique key':''}.</p>`:'');
      shown=undefined;
      // THE VALUE COLUMN, where the tables name theirs differently (2026-11-29): each table's own name, as its step gives
      // it, and the one to stack them all under. Offered only where there is a choice to make.
      const own=(view.tables.slice(0,d.count).map((t,i)=>t?.valueField??view.values?.[i])).filter((v):v is string=>!!v);
      const differ=new Set(own).size>1;
      const valuesBlock=differ||d.valuesAs
        ?'<fieldset><legend>Value column</legend><p class="muted">The tables name their values '
          +[...new Set(own)].map(v=>`"${esc(v)}"`).join(', ')+'. Stack them under one name only if they are the same quantity.</p>'
          +`<label class="field-label" for="append-values-as">Stack every value column as</label>`
          +`<select id="append-values-as"><option value="">each its own (refused while they differ)</option>`
          +[...new Set([...own,...(d.valuesAs?[d.valuesAs]:[])])].map(v=>`<option value="${esc(v)}"${v===d.valuesAs?' selected':''}>${esc(v)}</option>`).join('')
          +'</select></fieldset>'
        :'';
      const withValues=(html:string)=>html.replace('<!--values-->',valuesBlock);
      const tables=view.tables.slice(0,d.count);
      const names=view.sources.slice(0,d.count);
      if(tables.length<d.count||tables.some(t=>!t)){
        // EACH STEP'S VALUE COLUMN, as each declares it, and the one that differs, said before a run (2026-11-20).
        const values=(view.values??[]).slice(0,d.count);
        const known=values.length===d.count&&values.every(v=>!!v);
        const mismatch=known&&!d.valuesAs.trim()?valueMismatch(values.map(v=>({valueField:v!})),names):null;
        const list=values.some(Boolean)?'<ul class="append-values">'+Array.from({length:d.count},(_,i)=>
          `<li>${esc(names[i]||`${name(i)}, not connected`)}: value column ${values[i]?`<strong>${esc(values[i]!)}</strong>`:'not known until a run'}</li>`).join('')+'</ul>':'';
        return {settings:withValues(settings),preview:list+'<p class="muted">Run the workflow once every table is connected, '
          +'and the stacked table these settings make is shown here before they are applied.</p>',tabs:asSql(d),
          ...(mismatch?{message:{tone:'warning' as const,text:mismatch}}:{})};
      }
      // THE COLUMNS, AS A GRID (2026-11-20): every stacked column, which of each table's columns fills it, and the
      // name it is stacked under, each changeable; then each table as read, its columns marked with where they go.
      const ts=tables as DataTable[];
      const auto=!d.stackUnder,under=lineUpOf(ts,asParams(d));
      const grid=columnGrid(ts,under);
      const placedAs=(i:number,column:string)=>under.find(m=>m.table===i&&m.column===column)?.as??column;
      const lineUp='<fieldset class="append-grid"><legend>Columns</legend>'
        +'<p class="muted">One row per column of the stacked table. For each table, the column that fills it, or none: its rows are then empty there. '
        +'Rename a stacked column in its first box.</p>'
        // START AGAIN (2026-11-20): undoing earlier choices cell by cell left DR Congo's models' names stacked elsewhere.
        +(auto&&under.length?`<p class="notice" data-append-automatic>Lined up without asking, every name matching: ${under.map(m=>`${esc(names[m.table]||name(m.table))}'s "${esc(m.column)}" under "${esc(m.as)}"`).join('; ')}. Change any of it below.</p>`:'')
        +(!auto?'<p><button type="button" class="button small" id="append-grid-reset">Start again from what the tables hold</button></p>':'')
        // COLUMNS WHOSE VALUES MATCH THE FIRST TABLE'S, under another name (2026-11-22): each a button that stacks it there.
        +ts.slice(1).map((t,j)=>columnMatchesMarkup(columnMatches(ts[0]!,t,'fuzzy').filter(m=>m.first!==m.second&&!t.keys.includes(m.first)
            &&placedAs(j+1,m.second)!==m.first),
          {firstLabel:names[0]||name(0),secondLabel:names[j+1]||name(j+1),pick:'Stack under',table:j+1},esc)).join('')
        +'<div class="table-scroll"><table><thead><tr><th scope="col">Stacked as</th>'
        +ts.map((_,i)=>`<th scope="col">${esc(names[i]||name(i))}</th>`).join('')+'</tr></thead><tbody>'
        +grid.map((row,r)=>`<tr><td><input data-grid-name="${r}" aria-label="Stacked column ${r+1}, named" maxlength="60" value="${esc(row.as)}"></td>`
          +row.cells.map((cell,i)=>{
            const native=cell.column===row.as&&placedAs(i,row.as)===row.as;
            if(native)return `<td>${esc(row.as)}</td>`;
            const options=['<option value="">none</option>',...fileColumnsOf(ts[i]!).map(k=>`<option value="${esc(k)}"${k===cell.column?' selected':''}>${esc(k)}</option>`)].join('');
            return `<td><select data-grid-row="${r}" data-grid-table="${i}" aria-label="${esc(names[i]||name(i))}: column stacked as ${esc(row.as)}">${options}</select>`
              +(cell.suggested?`<p class="notice">Its "${esc(cell.suggested.column)}" may be this: ${cell.suggested.matched} of ${cell.suggested.of} of its names are here in another table.</p>`:'')+'</td>';}).join('')+'</tr>').join('')
        +'</tbody></table></div></fieldset>'
        +'<fieldset class="append-before"><legend>Before: each table as read</legend>'
        // EACH TABLE AS IT IS READ, WIDE WHERE ITS FILE WAS (2026-11-29): this grid drew every table's stored long rows,
        // its keys and one value column, and counted those rows. The renamings are said above each table.
        +ts.map((t,i)=>{const renamed=fileColumnsOf(t).filter(k=>placedAs(i,k)!==k);
          return `<details${i===0?' open':''}><summary>${esc(names[i]||name(i))} \u00b7 ${esc(recordsSaid(t as DataTable))}</summary>`
            +(renamed.length?`<p class="muted">${renamed.map(k=>`${esc(k)} stacked as ${esc(placedAs(i,k))}`).join('; ')}</p>`:'')
            +dataTableMarkup(t as DataTable,esc,{limit:PREVIEW_ROWS})+'</details>';}).join('')+'</fieldset>';
      try{
        const result=appendTables(tables as DataTable[],asParams(d),names);shown=result.table;
        return {settings:withValues(settings).replace('<!--columns-->',lineUp),tabs:asSql(d,result.table),preview:`<p><strong>After: the stacked table.</strong> ${esc(appendSentence(result,asParams(d)))}</p><div class="append-preview">${dataTableMarkup(result.table,esc,{pageSize:PREVIEW_ROWS})}</div>`};
      }catch(error){return {settings:withValues(settings).replace('<!--columns-->',lineUp),tabs:asSql(d),
        message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};}
    },
    wire:(root,d,redraw)=>{
      if(shown)wireTablePages(root.querySelector<HTMLElement>('.append-preview'),shown,esc,{pageSize:PREVIEW_ROWS});
      if(ranOn)wireSqlRun(root,{...ranOn,esc});
      const showMe=root.querySelector<HTMLButtonElement>('#append-show-me');
      if(showMe)showMe.onclick=()=>openWalkthrough(appendWalkthrough({nameSource:d.nameSource,sourceColumn:d.sourceColumn,labels:d.labels}),esc,showMe);
      const on=(id:string,f:(el:HTMLInputElement)=>void,ev='change')=>root.querySelector<HTMLInputElement>(id)?.addEventListener(ev,e=>{f(e.target as HTMLInputElement);redraw();});
      on('#append-add-table',()=>{d.count++;d.labels.push('');},'click');
      on('#append-remove-table',()=>{if(d.count>2){d.count--;d.labels=d.labels.slice(0,d.count);}},'click');
      on('#append-name-source',el=>{d.nameSource=el.checked;});
      on('#append-source',el=>{d.sourceColumn=el.value;});
      root.querySelectorAll<HTMLInputElement>('[data-append-label]').forEach(el=>el.addEventListener('change',()=>{
        d.labels[Number(el.dataset.appendLabel)]=el.value;redraw();}));
      on('#append-numbers',el=>{d.numbers=el.checked;});
      on('#append-numbers-unit',el=>{d.unit=el.value;});
      on('#append-new-key',el=>{d.newKey=el.checked;});
      on('#append-key',el=>{d.keyColumn=el.value;});
      root.querySelector<HTMLSelectElement>('#append-values-as')?.addEventListener('change',e=>{d.valuesAs=(e.target as HTMLSelectElement).value;redraw();});
      const ts=view.tables.slice(0,d.count) as DataTable[];
      root.querySelectorAll<HTMLSelectElement>('[data-grid-table]').forEach(el=>el.addEventListener('change',()=>{
        const under=lineUpOf(ts,asParams(d)),row=columnGrid(ts,under)[Number(el.dataset.gridRow)];if(!row)return;
        d.stackUnder=placeColumn(under,Number(el.dataset.gridTable),row.as,el.value||null);redraw();}));
      root.querySelector<HTMLButtonElement>('#append-grid-reset')?.addEventListener('click',()=>{delete d.stackUnder;redraw();});
      root.querySelectorAll<HTMLButtonElement>('[data-column-match][data-match-table]').forEach(b=>b.addEventListener('click',()=>{
        const [first,second]=b.dataset.columnMatch!.split('\u001f');if(!first||!second)return;
        d.stackUnder=placeColumn(lineUpOf(ts,asParams(d)),Number(b.dataset.matchTable),first,second);redraw();}));
      root.querySelectorAll<HTMLInputElement>('[data-grid-name]').forEach(el=>el.addEventListener('change',()=>{
        const under=lineUpOf(ts,asParams(d)),row=columnGrid(ts,under)[Number(el.dataset.gridName)];if(!row)return;
        d.stackUnder=renameStacked(ts,under,row.as,el.value);redraw();}));
    },
    apply:view.apply,
  },esc);
}

/** APPEND ROWS' INSPECTOR, out of app.ts (2026-11-20, touched for its columns grid): the name, the inputs, one sentence,
 *  Configure…, and what the last run did. */
/** THE SQL THE STEP AMOUNTS TO MOVED TO CONFIGURE (the practitioner, 2026-12-17: *"I think the AS SQL should be in
 *  Configure dialog, as a tab"*). Append's is a UNION ALL of as many tables as the step has: the query least readable
 *  of all of them in a 400-wide rail, and the one most worth reading. One home, and a pointer to it. */
const appendSql=(k:StepKit):string=>k.section('As SQL',
  '<p class="muted">The query this step amounts to is under <strong>Configure\u2026</strong>, in its '
  +'<strong>As SQL</strong> tab, where it can be read at full width and run on these tables.</p>');
export const appendInspector:OwnInspector<'append_rows'>={
  markup:(n,kit)=>{const k=kit as StepKit,p=n.params,why=k.unfinished(n.id);
    return kit.section('Label',kit.name('append-label',p.label||k.title('append_rows')))
      +kit.section('Inputs',kit.inputs(n))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(appendSettingsSentence(p))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:k.method(n.id)??'Not run yet.')}</p>`)
      +appendSql(k);},
  wire:(n,kit,root)=>{const k=kit as StepKit;
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const w=kit.workflow(),node=w.nodes.find(x=>x.id===n.id);
      if(node?.type!=='append_rows')return;
      const most=Math.max(appendTableCount(node.params),8);
      const ports=Array.from({length:most},(_,i)=>appendPort(i));
      const upstream=(port:string)=>{const from=w.edges.find(e=>e.to===n.id&&e.port===port)?.from;return w.nodes.find(x=>x.id===from);};
      openAppendConfig({
        step:node.params.label||k.title('append_rows'),
        tables:ports.map(port=>k.tableOn(n.id,port)),
        sources:ports.map(port=>{const up=upstream(port);return up?(up.params.label||k.title(up.type)):'';}),
        // WHAT EACH STEP SAYS ITS VALUE COLUMN IS, without a run (2026-11-20): a run stopped here leaves no tables to read.
        values:ports.map(port=>{const table=k.tableOn(n.id,port);if(table)return table.valueField;
          const up=upstream(port);
          if(up?.type==='sample_raster')return up.params.attribute||undefined;
          if(up?.type==='table_input')return up.params.valueField||undefined;
          return undefined;}),
        initial:appendDraftOf(node.params),
        apply:d=>k.keep(w=>{const target=w.nodes.find(x=>x.id===n.id);if(target?.type!=='append_rows')return;
          // FEWER TABLES DROP THE CONNECTIONS TO THE PORTS THAT GO.
          w.edges=w.edges.filter(e=>!(e.to===n.id&&ports.slice(d.count).includes(e.port)));
          applyAppendDraft(target.params,d);}),
      },kit.esc);
    });
  },
};
