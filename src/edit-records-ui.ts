/** EDIT RECORDS… (experiment 214; moved out of Data quality in 0.218).
 *
 *  The practitioner, 2026-11-29, on the Records tab of Data quality: *"is there a way to add rows to the table and export
 *  the updated table as CSV to persist the changes in a new CSV?"*, then *"I am also wondering why we need the table edit
 *  under Data Quality."* Decided: *"For edit records move edit out of data quality"*. Data quality keeps saying what is
 *  wrong and where, and opens this.
 *
 *  Every change is an entry in the step's edit log, versioned, and nothing is deleted: a value changed, a record added, a
 *  record removed, an edit taken back, an earlier version restored. The file is never written; the edits are applied to a
 *  copy when the records are handed on. Download as CSV writes that copy, as the table is shown, to a new file. */
import type {Escape} from './types.js';
import {openConfigDialog} from './config-dialog.js';
import {recordsCsv,valueText,editsAt,versionWords,versionOf,editedTitle,isCellEdit,type CellEdit,type EditEntry} from './cell-edits.js';

export interface RecordsView {
  title:string;
  columns:string[];
  /** The records as the steps downstream read them: repairs and edits applied. */
  rows:Record<string,unknown>[];
  /** Each record's id, in the order of `rows`, as an edit names it. */
  recordIds:string[];
  /** The step's edit log, every version. */
  edits:EditEntry[];
  /** Edits whose record or value is no longer there, so they were not applied. */
  staleEdits:number;
  onEdit:(edit:CellEdit)=>RecordsView|undefined;
  /** A record added, from a value for each column; absent where records cannot be added (Point data needs a place). */
  onAdd?:(values:Record<string,string|null>)=>RecordsView|undefined;
  /** A record removed, by its id. */
  onRemove?:(record:string)=>RecordsView|undefined;
  /** Take back the change a version made, as a new version. */
  onRemoveEdit:(version:number)=>RecordsView|undefined;
  /** Restore an earlier version, 0 being the records as imported, as a new version. */
  onRestore:(version:number)=>RecordsView|undefined;
  /** The column a new record must name, where the table is wide and its rows are one subject each. */
  required?:string;
  /** The name Download as CSV gives the file; absent where the records are not offered as a CSV. */
  csvName?:string;
}
const PAGE=50;

/** IN THE STANDARD DIALOG, KEPT ON APPLY (cfg-2, 0.237). Each change was written to the step the moment it was made, in a
 *  dialog of its own frame. The practitioner, 2026-12-24: "Full move so behaviors are consistent". The edit log is now a
 *  draft the application holds while this is open: every change below is a version in that draft, Apply writes the log
 *  as one change (one Undo), and Cancel, × and Escape ask before discarding. */
export interface RecordsFinish {
  /** Write the draft log to the step; false when it could not be saved. */
  apply:()=>boolean;
  /** The dialog closed without Apply. */
  discard:()=>void;
}
export function openEditRecords(first:RecordsView,esc:Escape,finish:RecordsFinish):void{
  let view=first,tab:'records'|'edits'='records',page=0;
  let redrawDialog=()=>{};
  const refresh=(next:RecordsView|undefined)=>{if(!next)return;view=next;redrawDialog();};

  const recordsTab=()=>{
    const ids=view.recordIds,pages=Math.max(1,Math.ceil(view.rows.length/PAGE));page=Math.min(page,pages-1);
    const from=page*PAGE,shown=view.rows.slice(from,from+PAGE),now=editsAt(view.edits).filter(isCellEdit);
    return `<p class="description">Each value as the steps downstream will read it. Change one and leave the box: it is `
      +`recorded as an edit on this step, with the value it replaced. The file is not changed.</p>`
      +`<div class="quality-records-nav"><button class="button small" data-records-page="${page-1}" ${page?'':'disabled'}>Previous</button>`
      +`<span>Records ${view.rows.length?(from+1).toLocaleString('en'):0} to ${Math.min(view.rows.length,from+PAGE).toLocaleString('en')} of ${view.rows.length.toLocaleString('en')}</span>`
      +`<button class="button small" data-records-page="${page+1}" ${page<pages-1?'':'disabled'}>Next</button></div>`
      +`<div class="quality-records"><table><thead><tr><th scope="col">Record</th>${view.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}`
      +(view.onRemove?'<th scope="col"><span class="visually-hidden">Remove</span></th>':'')+`</tr></thead><tbody>`
      +shown.map((row,k)=>{const id=ids[from+k]??String(from+k+1);
        return `<tr><th scope="row">${esc(id)}</th>${view.columns.map(c=>{const v=valueText(row[c]);
          const made=now.filter(e=>e.record===id&&e.column===c),edited=made.length>0;
          return `<td${edited?` class="is-edited cell-edited" data-cell-edited title="${esc(editedTitle({from:made[0]!.from,version:made.at(-1)!.version}))}"`:''}><input aria-label="${esc(c)} of ${esc(id)}" data-edit-record="${esc(id)}" data-edit-column="${esc(c)}" value="${esc(v??'')}" placeholder="not recorded"></td>`;}).join('')}`
          +(view.onRemove?`<td><button class="button small danger" data-remove-record="${esc(id)}" aria-label="Remove ${esc(id)}">Remove</button></td>`:'')+`</tr>`;}).join('')
      +`</tbody></table></div>`
      +(view.onAdd?`<h3 class="quality-heading">Add a record</h3><p class="description">A value for each column; leave a box empty for `
        +`a value not recorded.${view.required?` <code>${esc(view.required)}</code> names the record and must be given.`:''} `
        +`It is added at the end, as an edit on this step.</p>`
        +`<div class="quality-records"><table><thead><tr>${view.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody><tr>`
        +view.columns.map(c=>`<td><input aria-label="${esc(c)} of the new record" data-add-column="${esc(c)}" placeholder="not recorded"></td>`).join('')
        +`</tr></tbody></table></div><div class="inspector-actions"><button class="button" id="edit-records-add">Add the record</button></div>`
        +`<p id="edit-records-add-status" class="description" role="status"></p>`:'');
  };
  const editsTab=()=>{
    const log=view.edits,now=editsAt(log),cells=now.filter(isCellEdit),filled=cells.filter(e=>e.from===null).length;
    const added=now.filter(e=>'added' in e).length,removed=now.filter(e=>'removed' in e).length;
    const counts=[cells.length?`${cells.length} value${cells.length===1?'':'s'} edited by hand on this step${filled?`, ${filled} of them filling an empty cell`:''}`:'',
      added?`${added} record${added===1?'':'s'} added by hand`:'',removed?`${removed} record${removed===1?'':'s'} removed by hand`:''].filter(Boolean);
    const current=now.length
      ?`<p class="description">Version ${log.length}: ${counts.join('; ')}. `
        +`Each is applied to a copy when the records are handed on, and stated in the run.`
        +(view.staleEdits?` <strong>${view.staleEdits} ${view.staleEdits===1?'is':'are'} not applied</strong>: the record or value it was made against is no longer there.`:'')+`</p>`
        +`<ul class="quality-edits" data-quality-edits>`+[...now].reverse().map(e=>
          `<li>${'added' in e?`<strong>${esc(e.record)}</strong> added`:'removed' in e?`<strong>${esc(e.record)}</strong> removed`
            :`<code>${esc(e.column)}</code> of <strong>${esc(e.record)}</strong>: ${e.from===null?'<em>not recorded</em>':`“${esc(e.from)}”`} → `
            +`${e.to===null?'<em>emptied</em>':`“${esc(e.to)}”`}`} <span class="muted">version ${e.version}</span>`
          +` <button class="button small" data-remove-edit="${e.version}">Take back</button></li>`).join('')+`</ul>`
      :`<p class="description">${log.length?`Version ${log.length}: nothing is edited by hand now.`:'Nothing has been edited by hand. Edit a value, or add or remove a record, under Records.'}</p>`;
    // THE HISTORY, EVERY VERSION, NOTHING DELETED: a version can be restored, and the restoring is a version too.
    const history=log.length?`<h3 class="quality-heading">History</h3><p class="description">Every change, newest first. Taking an edit back `
      +`or restoring a version adds a version; none is deleted.</p><ol class="quality-history" reversed data-edit-history>`
      +log.map((_,i)=>i).reverse().map(i=>`<li value="${versionOf(log,i)}"><strong>Version ${versionOf(log,i)}</strong>: ${esc(versionWords(log,i))} `
        +`<span class="muted">${esc((log[i]!.at??'').slice(0,16).replace('T',' '))}</span>`
        +(i<log.length-1?` <button class="button small" data-restore-version="${versionOf(log,i)}">Restore this version</button>`:' <span class="pill">Now</span>')+`</li>`).join('')
      +`<li value="0"><strong>Version 0</strong>: the records as imported <button class="button small" data-restore-version="0">Restore this version</button></li></ol>`:'';
    return current+history;
  };
  const body=()=>`<div class="result-switch quality-tabs" role="tablist" aria-label="Records and edits">`
      +([['records','Records'],['edits',`Edits (${editsAt(view.edits).length})`]] as const).map(([key,label])=>
        `<button type="button" role="tab" aria-selected="${key===tab}" data-records-tab="${key}" class="${key===tab?'active':''}">${label}</button>`).join('')
      +`</div><div class="quality-body" tabindex="0" role="region" aria-label="Records">${tab==='records'?recordsTab():editsTab()}</div>`;
  const wire=(root:HTMLElement)=>{
    root.querySelectorAll<HTMLButtonElement>('[data-records-tab]').forEach(button=>{
      button.onclick=()=>{tab=button.dataset.recordsTab as typeof tab;redrawDialog();};});
    const csv=root.querySelector<HTMLButtonElement>('#edit-records-csv');
    if(csv)csv.onclick=()=>{
      const url=URL.createObjectURL(new Blob([recordsCsv(view)],{type:'text/csv'}));
      const a=document.createElement('a');a.href=url;a.download=view.csvName!;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
    root.querySelectorAll<HTMLButtonElement>('[data-records-page]').forEach(button=>{
      button.onclick=()=>{page=Number(button.dataset.recordsPage);redrawDialog();};});
    root.querySelectorAll<HTMLInputElement>('[data-edit-record]').forEach(box=>{
      const held=valueText(box.value);
      box.addEventListener('change',()=>{
        const to=valueText(box.value.trim());if(to===held)return;
        refresh(view.onEdit({record:box.dataset.editRecord!,column:box.dataset.editColumn!,from:held,to,at:new Date().toISOString()}));});
      // ENTER COMMITS THE VALUE AND DOES NOT PRESS APPLY.
      box.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();box.blur();}});
    });
    root.querySelectorAll<HTMLButtonElement>('[data-remove-record]').forEach(button=>{
      button.onclick=()=>refresh(view.onRemove?.(button.dataset.removeRecord!));});
    const add=root.querySelector<HTMLButtonElement>('#edit-records-add');
    if(add)add.onclick=()=>{
      const values=Object.fromEntries([...root.querySelectorAll<HTMLInputElement>('[data-add-column]')]
        .map(box=>[box.dataset.addColumn!,valueText(box.value.trim())]));
      const status=root.querySelector<HTMLElement>('#edit-records-add-status')!;
      if(view.required&&values[view.required]===null){status.textContent=`Give ${view.required} first: it names the record.`;return;}
      if(Object.values(values).every(v=>v===null)){status.textContent='Give at least one value.';return;}
      const next=view.onAdd?.(values);
      if(next){page=Math.max(0,Math.ceil(next.rows.length/PAGE)-1);refresh(next);}
    };
    root.querySelectorAll<HTMLButtonElement>('[data-remove-edit]').forEach(button=>{
      button.onclick=()=>refresh(view.onRemoveEdit(Number(button.dataset.removeEdit)));});
    root.querySelectorAll<HTMLButtonElement>('[data-restore-version]').forEach(button=>{
      button.onclick=()=>refresh(view.onRestore(Number(button.dataset.restoreVersion)));});
  };
  // THE TITLE AS THE STANDARD DIALOG NAMES A STEP: the widget's words, then the step's own name.
  const step=view.title.replace(/ · edit records$/,'');
  openConfigDialog<{edits:EditEntry[]}>({id:'edit-records',widget:'Edit records',step,wide:true,
    draft:{edits:structuredClone(first.edits)},
    sections:()=>({settings:body(),
      ...(view.csvName?{act:{heading:'Download',body:`<p class="description">The records as shown, with every edit in this draft, to a new CSV. The file it came from is not changed.</p><button type="button" class="button" id="edit-records-csv">Download as CSV</button>`}}:{})}),
    wire:(root,d,redraw)=>{redrawDialog=()=>{d.edits=structuredClone(view.edits);redraw();};wire(root);},
    apply:()=>{},
    applyAsync:async()=>{if(!finish.apply())throw new Error('The edits could not be saved on this device. The dialog is still open; try again.');return true;},
    onClose:finish.discard,
  },esc);
}
