/** QUERY TABLES WITH SQL'S BUILDER, ITS FORM (experiment 248, 2026-12-10): one part per clause, in plain words, above the
 *  query it writes. Every control has an id, so a redraw keeps the person's place. */
import {COMPARISONS,SUMMARIES,outputNames,tablesIn,type PlanColumn,type PlanTable,type QueryPlan,type Summary} from './query-builder.js';

type Esc=(v:unknown)=>string;
const columnValue=(c:PlanColumn|undefined)=>c?`${c.table}:${c.column}`:'';
const columnOf=(value:string):PlanColumn|undefined=>{const at=value.indexOf(':');
  return at<0?undefined:{table:Number(value.slice(0,at)),column:value.slice(at+1)};};
const options=(items:readonly {value:string;label:string}[],chosen:string,esc:Esc,blank?:string)=>
  (blank!==undefined?`<option value=""${chosen===''?' selected':''}>${esc(blank)}</option>`:'')
  +items.map(o=>`<option value="${esc(o.value)}"${o.value===chosen?' selected':''}>${esc(o.label)}</option>`).join('');
const remove=(id:string,what:string,esc:Esc)=>`<button type="button" class="button small danger" id="${id}" data-qb-remove="${esc(what)}">Remove</button>`;

/** The form, for the tables the step reads. `byHand`: the query in the box is no longer the one the form writes. */
export function builderMarkup(plan:QueryPlan,tables:readonly PlanTable[],esc:Esc,byHand:boolean):string{
  const reading=tablesIn(plan),two=reading.length>1;
  const columns=(numbersOnly=false)=>reading.flatMap(i=>(tables[i]?.columns??[])
    .filter(c=>!numbersOnly||tables[i]!.numbers.includes(c))
    .map(c=>({value:columnValue({table:i,column:c}),label:two?`${c} (${tables[i]!.name})`:c})));
  const tableItems=tables.map((t,i)=>({value:String(i),label:t.name}));
  const compare=(id:string,chosen:string)=>`<select id="${id}" aria-label="Comparison">${options(COMPARISONS.map(c=>({value:c,label:c})),chosen,esc)}</select>`;
  const results=outputNames(plan,tables).map(n=>({value:n,label:n}));
  const j=plan.join;

  const from=`<div class="qb-row"><label class="field-label" for="qb-from">From</label>`
    +`<select id="qb-from">${options(tableItems,String(plan.from),esc)}</select></div>`;
  const join=tables.length<2?'':`<div class="qb-row"><label class="field-label" for="qb-join">Join with</label>`
    +`<select id="qb-join">${options(tableItems.filter(t=>t.value!==String(plan.from)),j?String(j.table):'',esc,'No other table')}</select>`
    +(j?`<label class="field-label" for="qb-join-left">where the column of ${esc(tables[plan.from]?.name)}</label>`
      +`<select id="qb-join-left">${options((tables[plan.from]?.columns??[]).map(c=>({value:c,label:c})),j.left,esc,'Choose a column')}</select>`
      +`<label class="field-label" for="qb-join-right">matches the column of ${esc(tables[j.table]?.name)}</label>`
      +`<select id="qb-join-right">${options((tables[j.table]?.columns??[]).map(c=>({value:c,label:c})),j.right,esc,'Choose a column')}</select>`
      +`<fieldset class="qb-choice"><legend>A row of ${esc(tables[plan.from]?.name)} with no match</legend>`
      +`<label class="check"><input type="radio" name="qb-unmatched" id="qb-unmatched-keep" value="keep"${j.unmatched==='keep'?' checked':''}> is kept, its cells from ${esc(tables[j.table]?.name)} empty</label>`
      +`<label class="check"><input type="radio" name="qb-unmatched" id="qb-unmatched-drop" value="drop"${j.unmatched==='drop'?' checked':''}> is left out</label></fieldset>`:'')
    +'</div>';

  const where=`<fieldset class="qb-part"><legend>Keep rows where</legend>`
    +plan.where.map((w,i)=>`<div class="qb-row">`
      +`<select id="qb-where-column-${i}" aria-label="Column">${options(columns(),columnValue(w.column),esc)}</select>`
      +compare(`qb-where-compare-${i}`,w.compare)
      +(w.compare==='is empty'||w.compare==='is not empty'?''
        :`<input id="qb-where-value-${i}" aria-label="Value" value="${esc(w.value)}">`)
      +remove(`qb-where-remove-${i}`,`where:${i}`,esc)+'</div>').join('')
    +`<button type="button" class="button small" id="qb-where-add">Add a condition</button>`
    +(plan.where.length>1?'<small>A row is kept when every condition holds.</small>':'')+'</fieldset>';

  const group=`<fieldset class="qb-part"><legend>Group by</legend>`
    +(columns().map((c,i)=>`<label class="check"><input type="checkbox" id="qb-group-${i}" data-qb-group="${esc(c.value)}"`
      +`${plan.group.some(g=>columnValue(g)===c.value)?' checked':''}> ${esc(c.label)}</label>`).join(''))+'</fieldset>';

  const kinds=SUMMARIES.map(k=>({value:k,label:k}));
  const outputs=`<fieldset class="qb-part"><legend>Columns</legend>`
    +(plan.columns.length?'':`<small>${plan.group.length?'The grouped columns only, until a column is added.':'Every column, until one is added.'}</small>`)
    +plan.columns.map((o,i)=>`<div class="qb-row">`
      +`<select id="qb-col-kind-${i}" aria-label="What the column holds">${options(kinds,o.kind,esc)}</select>`
      +(o.kind==='count of rows'?'':`<select id="qb-col-column-${i}" aria-label="Of the column">${options(columns(o.kind!=='as it is'),columnValue(o.column),esc,'Choose a column')}</select>`)
      +(o.kind==='divided by'?`<select id="qb-col-over-${i}" aria-label="Divided by the column">${options(columns(true),columnValue(o.over),esc,'Choose a column')}</select>`
        +`<label class="qb-inline" for="qb-col-times-${i}">times</label><input id="qb-col-times-${i}" type="number" value="${esc(o.times??1)}">`:'')
      +`<label class="qb-inline" for="qb-col-as-${i}">named</label><input id="qb-col-as-${i}" value="${esc(o.as)}">`
      +remove(`qb-col-remove-${i}`,`columns:${i}`,esc)+'</div>').join('')
    +`<button type="button" class="button small" id="qb-col-add">Add a column</button></fieldset>`;

  const summarised=plan.group.length>0||plan.columns.some(o=>o.kind!=='as it is'&&o.kind!=='divided by');
  // SHOWN WHILE IT HOLDS A CONDITION, even with nothing summarised: hidden, it still blocked Apply (PR #42 review).
  const having=!summarised&&!plan.having.length?'':`<fieldset class="qb-part"><legend>Keep groups where</legend>`
    +plan.having.map((h,i)=>`<div class="qb-row">`
      +`<select id="qb-having-output-${i}" aria-label="Column of the result">${options(results,h.output,esc,'Choose a column')}</select>`
      +compare(`qb-having-compare-${i}`,h.compare)
      +(h.compare==='is empty'||h.compare==='is not empty'?'':`<input id="qb-having-value-${i}" aria-label="Value" value="${esc(h.value)}">`)
      +remove(`qb-having-remove-${i}`,`having:${i}`,esc)+'</div>').join('')
    +`<button type="button" class="button small" id="qb-having-add">Add a condition</button></fieldset>`;

  const order=`<fieldset class="qb-part"><legend>Order by</legend>`
    +plan.order.map((o,i)=>`<div class="qb-row">`
      +`<select id="qb-order-output-${i}" aria-label="Column of the result">${options(results,o.output,esc,'Choose a column')}</select>`
      +`<select id="qb-order-direction-${i}" aria-label="Direction">${options([{value:'up',label:'smallest first'},{value:'down',label:'largest first'}],o.descending?'down':'up',esc)}</select>`
      +remove(`qb-order-remove-${i}`,`order:${i}`,esc)+'</div>').join('')
    +`<button type="button" class="button small" id="qb-order-add">Add an order</button>`
    +(plan.order.length?'<small>Empty cells come last.</small>':'')+'</fieldset>';

  const handNote=byHand?`<div class="qb-hand" role="status"><p>The query below was changed by hand, so the form no longer writes it.</p>`
    +`<button type="button" class="button small" id="qb-rewrite">Replace the query with the form's</button></div>`:'';
  return `<fieldset class="query-builder"${byHand?' data-by-hand="true"':''}><legend>Build the query</legend>${handNote}${from}${join}${where}${group}${outputs}${having}${order}</fieldset>`;
}

/** Reads the form into the plan on every change and every press; `changed` writes the query and redraws. */
export function wireBuilder(root:HTMLElement,plan:QueryPlan,tables:readonly PlanTable[],changed:()=>void,rewrite:()=>void){
  const box=root.querySelector<HTMLElement>('.query-builder');if(!box)return;
  const at=(id:string)=>Number(id.slice(id.lastIndexOf('-')+1));
  box.addEventListener('change',e=>{
    const el=e.target as HTMLInputElement&HTMLSelectElement,id=el.id,v=el.value;
    if(id==='qb-from'){plan.from=Number(v);if(plan.join?.table===plan.from)delete plan.join;
      plan.where=[];plan.group=[];plan.columns=[];plan.having=[];plan.order=[];if(plan.join){plan.join.left='';}}
    else if(id==='qb-join'){if(v==='')delete plan.join;else plan.join={table:Number(v),left:'',right:'',unmatched:'keep'};
      const reading=tablesIn(plan);const kept=(c?:PlanColumn)=>!!c&&reading.includes(c.table);
      plan.where=plan.where.filter(w=>kept(w.column));plan.group=plan.group.filter(g=>kept(g));
      plan.columns=plan.columns.filter(o=>(!o.column||kept(o.column))&&(!o.over||kept(o.over)));}
    else if(id==='qb-join-left'&&plan.join){plan.join.left=v;
      // THE SAME NAME ON THE OTHER SIDE, when there is one: the usual case, still shown and changeable.
      if(!plan.join.right&&tables[plan.join.table]?.columns.includes(v))plan.join.right=v;}
    else if(id==='qb-join-right'&&plan.join)plan.join.right=v;
    else if(el.name==='qb-unmatched'&&plan.join)plan.join.unmatched=v==='drop'?'drop':'keep';
    else if(id.startsWith('qb-where-column-')){const c=columnOf(v);if(c)plan.where[at(id)]!.column=c;}
    else if(id.startsWith('qb-where-compare-'))plan.where[at(id)]!.compare=v as QueryPlan['where'][number]['compare'];
    else if(id.startsWith('qb-where-value-'))plan.where[at(id)]!.value=v;
    else if(el.dataset.qbGroup!==undefined){const c=columnOf(el.dataset.qbGroup);if(!c)return;
      plan.group=el.checked?[...plan.group,c]:plan.group.filter(g=>columnValue(g)!==el.dataset.qbGroup);}
    else if(id.startsWith('qb-col-kind-')){const o=plan.columns[at(id)]!,was=autoName(o);o.kind=v as Summary;
      if(o.kind==='count of rows'){delete o.column;delete o.over;}
      if(o.kind!=='divided by'){delete o.over;delete o.times;}
      // A COLUMN OF TEXT IS NOT KEPT for a summary of numbers, where the form no longer offers it (PR #42 review).
      if(o.column&&o.kind!=='as it is'&&!tables[o.column.table]?.numbers.includes(o.column.column))delete o.column;
      renamed(o,was);}
    else if(id.startsWith('qb-col-column-')){const o=plan.columns[at(id)]!,was=autoName(o),c=columnOf(v);
      if(c)o.column=c;else delete o.column;renamed(o,was);}
    else if(id.startsWith('qb-col-over-')){const o=plan.columns[at(id)]!,c=columnOf(v);if(c)o.over=c;else delete o.over;}
    else if(id.startsWith('qb-col-times-')){const n=Number(v);plan.columns[at(id)]!.times=Number.isFinite(n)&&v.trim()!==''?n:1;}
    else if(id.startsWith('qb-col-as-'))plan.columns[at(id)]!.as=v;
    else if(id.startsWith('qb-having-output-'))plan.having[at(id)]!.output=v;
    else if(id.startsWith('qb-having-compare-'))plan.having[at(id)]!.compare=v as QueryPlan['having'][number]['compare'];
    else if(id.startsWith('qb-having-value-'))plan.having[at(id)]!.value=v;
    else if(id.startsWith('qb-order-output-'))plan.order[at(id)]!.output=v;
    else if(id.startsWith('qb-order-direction-'))plan.order[at(id)]!.descending=v==='down';
    else return;
    changed();
  });
  box.addEventListener('click',e=>{
    const button=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!button)return;
    const first:PlanColumn={table:plan.from,column:tables[plan.from]?.columns[0]??''};
    if(button.id==='qb-rewrite'){rewrite();return;}
    if(button.id==='qb-where-add')plan.where.push({column:first,compare:'is',value:''});
    else if(button.id==='qb-col-add')plan.columns.push({kind:'count of rows',as:freeName('Rows',plan)});
    else if(button.id==='qb-having-add')plan.having.push({output:'',compare:'more than',value:''});
    else if(button.id==='qb-order-add')plan.order.push({output:'',descending:false});
    else if(button.dataset.qbRemove){const [part,i]=button.dataset.qbRemove.split(':') as [keyof QueryPlan,string];
      (plan[part] as unknown[]).splice(Number(i),1);}
    else return;
    changed();
  });
}

/** A NAME FROM WHAT THE COLUMN HOLDS, kept in step until the person types one of their own. */
function autoName(o:QueryPlan['columns'][number]):string{
  const c=o.column?.column??'';
  return o.kind==='count of rows'?'Rows':!c?'':o.kind==='as it is'?c:o.kind==='divided by'?`${c} per`
    :`${o.kind[0]!.toUpperCase()}${o.kind.slice(1)} of ${c}`;
}
function renamed(o:QueryPlan['columns'][number],was:string){
  if(!o.as.trim()||o.as===was||/^Rows \d+$/.test(o.as))o.as=autoName(o)||o.as;
}
function freeName(base:string,plan:QueryPlan):string{
  const taken=new Set(plan.columns.map(o=>o.as));let name=base,n=2;
  while(taken.has(name))name=`${base} ${n++}`;return name;
}
