/** SELECT ROWS BY VALUE, IN THE STANDARD DIALOG (experiment 186).
 *
 *  The Inspector says in one sentence what the step keeps; the column, the values or the range, and the preview of
 *  what they keep are here, and nothing reaches the workflow until Apply. The controls keep the ids they had in the
 *  Inspector, so a manual names the same control in its new place. */
import type {DataTable} from './data-table.js';
import {PREVIEW_ROWS} from './long-tables.js';
import type {ParamsByType,Escape} from './types.js';
import {openWalkthrough} from './table-walkthrough.js';
import {selectWalkthrough} from './table-walkthroughs.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup,wireTablePages} from './data-table-ui.js';
import {selectRowsSql} from './sql-equivalent.js';
import {sqlConfigTab,wireSqlRun} from './sql-run-tab.js';
import {selectRows,selectRange,selectFirst,firstSentence,orderOf,rangeSentence,cellValues,type SelectResult} from './select-rows.js';

type SelectParams=ParamsByType['select_rows'];
export interface SelectDraft {keyColumn:string; values:string[]; mode:'values'|'leave-out'|'range'|'first'; range:{from:string;to:string}; separator:string;
  /** THE FIRST n BY THE KEY COLUMN (experiment 244): how many, which end, and the column to do it within, if any. */
  first:{n:number;order:'largest'|'smallest';within:string}}

export function selectDraftOf(p:SelectParams):SelectDraft{
  return {keyColumn:p.first?.by??p.keyColumn,values:[...p.values],mode:p.first?'first':p.range?'range':p.leaveOut?'leave-out':'values',
    range:{from:p.range?.from??'',to:p.range?.to??''},separator:p.separator??'',
    first:{n:p.first?.n??5,order:p.first?.order??'largest',within:p.first?.within?.[0]??''}};
}

/** What Apply writes. The ticked values are kept when a range is chosen, so going back to the list loses nothing. */
export function applySelectDraft(p:SelectParams,draft:SelectDraft):void{
  p.keyColumn=draft.keyColumn;
  p.values=draft.values.map(v=>v.trim()).filter(Boolean);
  if(draft.mode==='first'){p.first={n:draft.first.n,by:draft.keyColumn,order:draft.first.order,...(draft.first.within?{within:[draft.first.within]}:{})};
    delete p.range;delete p.leaveOut;}
  else delete p.first;
  if(draft.mode==='first'){/* set above */}
  else if(draft.mode==='range'){p.range={from:draft.range.from.trim(),to:draft.range.to.trim()};delete p.leaveOut;}
  else{delete p.range;if(draft.mode==='leave-out')p.leaveOut=true;else delete p.leaveOut;}
  // The separator is kept with a range too, like the ticked values, so going back to the list loses nothing.
  if(draft.separator.trim())p.separator=draft.separator.trim();else delete p.separator;
}

/** THE INSPECTOR'S ONE SENTENCE: what the step will keep, with its settings as they are. */
export function selectSentence(p:SelectParams):string{
  if(p.first)return firstSentence(p.first);
  if(!p.keyColumn)return 'Choose a column, and the values to keep, in Configure…';
  if(p.range){const from=p.range.from.trim(),to=p.range.to.trim();
    return from||to?`Keeps the rows with ${rangeSentence(p.keyColumn,from,to)}, both ends included.`
      :`Keeps a range of ${p.keyColumn}: give it a from, a to, or both, in Configure…`;}
  const named=p.values.filter(Boolean);
  if(!named.length)return `Choose the values of ${p.keyColumn} to ${p.leaveOut?'leave out':'keep'}, in Configure…`;
  const list=named.length>6?`${named.slice(0,6).join(', ')} and ${named.length-6} more`:named.join(', ');
  if(p.separator)return p.leaveOut?`Keeps every row except those whose ${p.keyColumn} lists ${list}.`
    :`Keeps the rows whose ${p.keyColumn} lists ${list}${named.length>1?', in that order':''}.`;
  return p.leaveOut?`Keeps every row except those whose ${p.keyColumn} is ${list}.`
    :`Keeps the rows whose ${p.keyColumn} is ${list}${named.length>1?', in that order':''}.`;
}

/** What the draft would keep of the table, or why it cannot. */
function selection(table:DataTable,draft:SelectDraft):SelectResult|{refusal:string}{
  try{return draft.mode==='first'?selectFirst(table,{n:draft.first.n,by:draft.keyColumn,order:draft.first.order,
      ...(draft.first.within?{within:[draft.first.within]}:{})})
    :draft.mode==='range'?selectRange(table,draft.keyColumn,draft.range.from,draft.range.to)
    :selectRows(table,draft.keyColumn,draft.values,draft.mode==='leave-out',draft.separator.trim());}
  catch(error){return {refusal:error instanceof Error?error.message:String(error)};}
}

export interface SelectConfigView {
  step:string;
  sourceLabel:string;
  /** Each key column, with the values it holds where they are on this device (empty where they are not). */
  shape:Record<string,string[]>;
  /** The table, where it can be resolved without a run; absent means the preview waits for one. */
  table?:DataTable;
  initial:SelectDraft;
  apply:(draft:SelectDraft)=>void;
}

const count=(n:number)=>n.toLocaleString();

export function openSelectConfig(view:SelectConfigView,esc:Escape):void{
  // A LONG LIST IS SEARCHED, not scrolled. The search only hides boxes, so narrowing unticks nothing; it is a reading
  // aid, not a setting, so it is kept here and survives the rebuild a tick causes.
  let filterText='',tickedOnly=false;
  let shown:{table:DataTable;options:{pageSize:number;roles:Record<string,'key'>}}|undefined;
  // AS SQL, A TAB OF THIS DIALOG (the practitioner, 2026-12-17: *"I think the AS SQL should be in Configure dialog, as
  // a tab"*, of Relate's; the same holds for every step that showed one in a 400-wide Inspector rail). Built from the
  // draft, so the query shown is the query these settings amount to, not the applied step's.
  let ranOn:ReturnType<typeof sqlConfigTab>['run'];
  const asSql=(draft:SelectDraft,made?:DataTable)=>{
    const p={label:view.step,keyColumn:'',values:[]} as SelectParams;applySelectDraft(p,draft);
    const {tab,run}=sqlConfigTab(esc,{ready:!!view.table,made,tables:view.table?[{name:view.sourceLabel,table:view.table}]:[],
      make:()=>selectRowsSql(p,view.table!,view.sourceLabel)});
    ranOn=run;return [tab];
  };
  // A WIDE FILE'S OWN COLUMNS, each with its values (2026-11-30, group C): choosing one keeps or drops whole records.
  // The melt's key, which keeps or drops columns, is offered once and said as the file's columns.
  const t=view.table,made=t?.wide&&t.keys.includes(t.wide.measureKey)?t.wide.measureKey:undefined;
  const shape:Record<string,string[]>={...view.shape};
  if(made&&t)for(const m of new Set(t.rows.map(r=>String(r.key[made]??''))))
    shape[m]=[...new Set(t.rows.filter(r=>String(r.key[made]??'')===m).map(r=>r.value===null?'':String(r.value)))];
  // THE TABLE'S VALUE COLUMN can be ranked by (experiment 244), though not chosen by value: it is offered for the first n.
  const valueColumn=t&&!made&&t.valueField&&!(t.valueField in shape)?t.valueField:undefined;
  const columnsFor=(mode:SelectDraft['mode'])=>[...Object.keys(shape),...(mode==='first'&&valueColumn?[valueColumn]:[])];
  const nameOf=(c:string)=>c===made?`which of its columns: ${[...new Set(t!.rows.map(r=>String(r.key[made]??'')))].join(', ')}`:c;

  openConfigDialog<SelectDraft>({
    id:'select-config',widget:'Select rows by value',step:view.step,draft:view.initial,
    sections:draft=>{
      // A cell listing several values offers each one on its own.
      const cells=shape[draft.keyColumn]??[],order=orderOf(cells);
      const held=draft.separator.trim()&&draft.mode!=='range'?[...new Set(cells.flatMap(c=>cellValues(c,draft.separator.trim())))]:cells;
      // The column is known but its values are not: a table whose rows are not on this device yet.
      const unseen=!held.length&&!!draft.keyColumn&&draft.keyColumn in shape;
      const rangeOffered=!!order||unseen||draft.mode==='range';
      const keep=draft.mode==='leave-out'?'Values to leave out':'Values to keep';

      const columns=columnsFor(draft.mode);
      let settings=`<p class="description">Keeps only the rows of <strong>${esc(view.sourceLabel)}</strong> whose chosen `
        +'column holds the values you name, in the order you name them.</p>'
        // SHOWN ON A MADE-UP EXAMPLE (experiment 223), with the way of choosing picked below.
        +'<p><button class="button" id="select-show-me" data-show-me>Show me how it works</button></p>'
        +`<div class="field"><label class="field-label" for="select-key">Key column to choose by</label>`
        +`<select id="select-key"${columns.length?'':' disabled'}>`
        +(columns.length?(draft.keyColumn&&columns.includes(draft.keyColumn)?'':'<option value="">Choose a column…</option>')
          :`<option value="">Connect a table first</option>`)
        +columns.map(c=>`<option value="${esc(c)}"${c===draft.keyColumn?' selected':''}>${esc(nameOf(c))}</option>`).join('')
        +'</select></div>';
      if(draft.keyColumn){
        settings+=`<div class="field"><label class="field-label" for="select-mode">Keep</label><select id="select-mode">`
          +`<option value="values"${draft.mode==='values'?' selected':''}>The values I tick</option>`
          +`<option value="leave-out"${draft.mode==='leave-out'?' selected':''}>Every value except those I tick</option>`
          +(rangeOffered?`<option value="range"${draft.mode==='range'?' selected':''}>A range of `
            +`${order==='date'?'dates':order==='number'?'numbers':'dates or numbers'}</option>`:'')
          +`<option value="first"${draft.mode==='first'?' selected':''}>The first rows by a number in this column</option>`
          +'</select></div>';
        if(draft.mode==='first')settings+=`<div class="field"><label class="field-label" for="select-first-n">How many rows</label>`
          +`<input id="select-first-n" type="number" min="1" step="1" value="${draft.first.n}"></div>`
          +`<div class="field"><label class="field-label" for="select-first-order">With the</label><select id="select-first-order">`
          +`<option value="largest"${draft.first.order==='largest'?' selected':''}>Largest values</option>`
          +`<option value="smallest"${draft.first.order==='smallest'?' selected':''}>Smallest values</option></select></div>`
          +`<div class="field"><label class="field-label" for="select-first-within">In each value of (optional)</label><select id="select-first-within">`
          +`<option value=""${draft.first.within?'':' selected'}>None: the whole table</option>`
          +Object.keys(shape).filter(c=>c!==draft.keyColumn).map(c=>`<option value="${esc(c)}"${c===draft.first.within?' selected':''}>${esc(nameOf(c))}</option>`).join('')
          +'</select><p class="description">Rows tied for the last place are all kept. A row with no number is left out.</p></div>';
        if(draft.mode!=='range'&&draft.mode!=='first')settings+=`<div class="field"><label class="field-label" for="select-separator">`
          +'Each cell lists several values, separated by (optional)</label>'
          +`<input id="select-separator" type="text" size="4" value="${esc(draft.separator)}" placeholder="for example ,">`
          +'<p class="description">A row is kept when any value in its cell is one you tick. Leave it empty when each cell holds one value.</p></div>';
        if(draft.mode==='first'){/* the fields above */}
        else if(draft.mode==='range'){
          const sorted=held.filter(Boolean).sort(order==='number'?(a,b)=>Number(a)-Number(b):undefined);
          const kind=!order?'text':order==='number'?'number':sorted.every(v=>v.length===10)?'date':'text';
          const end=(id:string,key:'from'|'to',label:string)=>`<label class="field-label" for="${id}">${label}</label>`
            +`<input id="${id}" type="${kind}" data-select-range="${key}" value="${esc(draft.range[key])}"`
            +(sorted.length?` min="${esc(sorted[0]!)}" max="${esc(sorted.at(-1)!)}"`:'')
            +` placeholder="${esc(sorted.length?(key==='from'?sorted[0]!:sorted.at(-1)!):key==='from'?'for example 2023-06-01':'for example 2023-06-14')}">`;
          settings+=`<div class="field">${end('select-from','from','From')}${end('select-to','to','To')}`
            +'<p class="description">Both ends are kept. Leave one empty to run from the start or to the end. '
            +(sorted.length?`${esc(draft.keyColumn)} runs from ${esc(sorted[0]!)} to ${esc(sorted.at(-1)!)}; rows keep the table’s order.`
              :'This table’s values are not on this device yet, so the range is checked when the workflow runs. Dates are written year-month-day.')
            +'</p></div>';
        }else if(held.length){
          settings+=`<fieldset class="field"><legend class="field-label">${keep}</legend>`
            +(held.length>12
              ?`<div class="select-filter"><input id="select-filter" type="search" placeholder="Find a value…" aria-label="Find a value" value="${esc(filterText)}">`
                +`<label class="check"><input type="checkbox" id="select-ticked-only"${tickedOnly?' checked':''}> Ticked only</label>`
                +`<p class="description" id="select-count">${draft.values.length} of ${held.length} ticked</p></div>`
              :'')
            +'<div class="select-values">'
            +held.map(v=>`<label class="check"><input type="checkbox" data-select-value="${esc(v)}"${draft.values.includes(v)?' checked':''}> ${esc(v)}</label>`).join('')
            // A VALUE THE STEP HOLDS AND THE TABLE DOES NOT still gets a box, marked, so it can be seen and unticked.
            +draft.values.filter(v=>!held.includes(v)).map(v=>`<label class="check absent"><input type="checkbox" data-select-value="${esc(v)}" checked> `
              +`${esc(v)} <span class="absent-note">not in this table</span></label>`).join('')
            +'</div></fieldset>';
        }else{
          settings+=`<div class="field"><label class="field-label" for="select-values">${keep}, one per line</label>`
            +`<textarea id="select-values" rows="4">${esc(draft.values.join('\n'))}</textarea></div>`;
        }
      }

      if(!draft.keyColumn)return {settings,preview:'<p class="muted">Choose the column to choose rows by.</p>',tabs:asSql(draft)};
      if(!view.table)return {settings,preview:'<p class="muted">Run the workflow once the table is connected, and the rows '
        +'these settings keep are shown here before they are applied.</p>',tabs:asSql(draft)};
      const picked=selection(view.table,draft);
      if('refusal' in picked)return {settings,message:{tone:'refusal',text:picked.refusal},blocked:true,tabs:asSql(draft)};
      const preview=`<p class="select-preview-count">Keeps <strong>${count(picked.kept)}</strong> of `
        +`${count(picked.kept+picked.dropped)} ${view.table?.wide&&draft.keyColumn!==view.table.wide.measureKey?"records":"rows"}; ${count(picked.dropped)} left out.</p>`
        +`<div class="relate-preview">${dataTableMarkup(picked.table,esc,{pageSize:PREVIEW_ROWS,roles:{[draft.keyColumn]:'key'}})}</div>`;
      shown={table:picked.table,options:{pageSize:PREVIEW_ROWS,roles:{[draft.keyColumn]:'key'}}};
      const decisions=picked.absent.length
        ?`<p>${picked.absent.length===1?'This value is':'These values are'} named and not in the table: `
          +picked.absent.map(v=>`<strong>${esc(v)}</strong>`).join(', ')
          +'. Each run reports '+(picked.absent.length===1?'it':'them')+', because asking for a row that is not there is '
          +'usually a typo or a changed table upstream. Untick '+(picked.absent.length===1?'it':'them')+' to stop.</p>'
        :undefined;
      return {settings,preview,...(decisions?{decisions}:{}),tabs:asSql(draft,picked.table)};
    },
    wire:(root,draft,redraw)=>{
      if(shown)wireTablePages(root.querySelector<HTMLElement>('.relate-preview'),shown.table,esc,shown.options);
      if(ranOn)wireSqlRun(root,{...ranOn,esc});
      const showMe=root.querySelector<HTMLButtonElement>('#select-show-me');
      if(showMe)showMe.onclick=()=>openWalkthrough(selectWalkthrough(draft.mode),esc,showMe);
      root.querySelector<HTMLSelectElement>('#select-key')?.addEventListener('change',e=>{
        const column=(e.target as HTMLSelectElement).value;
        if(column!==draft.keyColumn){draft.keyColumn=column;draft.values=[];draft.range={from:'',to:''};
          if(draft.mode==='range'&&!orderOf(shape[column]??[])&&(shape[column]??[]).length)draft.mode='values';}
        filterText='';tickedOnly=false;redraw();});
      root.querySelector<HTMLInputElement>('#select-separator')?.addEventListener('change',e=>{
        draft.separator=(e.target as HTMLInputElement).value;filterText='';tickedOnly=false;redraw();});
      root.querySelector<HTMLSelectElement>('#select-mode')?.addEventListener('change',e=>{
        draft.mode=(e.target as HTMLSelectElement).value as SelectDraft['mode'];redraw();});
      root.querySelector<HTMLInputElement>('#select-first-n')?.addEventListener('change',e=>{
        draft.first.n=Number((e.target as HTMLInputElement).value);redraw();});
      root.querySelector<HTMLSelectElement>('#select-first-order')?.addEventListener('change',e=>{
        draft.first.order=(e.target as HTMLSelectElement).value as 'largest'|'smallest';redraw();});
      root.querySelector<HTMLSelectElement>('#select-first-within')?.addEventListener('change',e=>{
        draft.first.within=(e.target as HTMLSelectElement).value;redraw();});
      root.querySelectorAll<HTMLInputElement>('[data-select-range]').forEach(el=>el.addEventListener('change',()=>{
        draft.range[el.dataset.selectRange as 'from'|'to']=el.value.trim();redraw();}));
      // The kept values are a LIST and their ORDER is the order a figure reads in, so a tick appends: unticking and
      // re-ticking a value moves it to the end, which is how a person reorders without a second control.
      root.querySelectorAll<HTMLInputElement>('[data-select-value]').forEach(el=>el.addEventListener('change',()=>{
        const value=el.dataset.selectValue!;
        draft.values=el.checked?[...draft.values.filter(v=>v!==value),value]:draft.values.filter(v=>v!==value);redraw();}));
      root.querySelector<HTMLTextAreaElement>('#select-values')?.addEventListener('change',e=>{
        draft.values=(e.target as HTMLTextAreaElement).value.split('\n').map(l=>l.trim()).filter(Boolean);redraw();});
      const filter=root.querySelector<HTMLInputElement>('#select-filter'),ticked=root.querySelector<HTMLInputElement>('#select-ticked-only');
      const narrow=()=>{const wanted=filterText.trim().toLowerCase();
        root.querySelectorAll<HTMLInputElement>('[data-select-value]').forEach(box=>{
          (box.closest('label') as HTMLElement).hidden=!((!wanted||box.dataset.selectValue!.toLowerCase().includes(wanted))&&(!tickedOnly||box.checked));});};
      filter?.addEventListener('input',()=>{filterText=filter.value;narrow();});
      ticked?.addEventListener('change',()=>{tickedOnly=ticked.checked;narrow();});
      narrow();
    },
    apply:view.apply,
  },esc);
}
