import {escapeHtml} from './html-escape.js';
import type {WorkflowNode,Escape} from './types.js';
import type {EvidenceReference,ReferenceRole} from './evidence.js';
import {REFERENCE_ROLES,referenceURL,validateReferences} from './evidence.js';
import {attachPDF,readPDF,verifiedPDF} from './evidence-storage.js';
import {errorMessage,required} from './guards.js';
import {openConfigDialog} from './config-dialog.js';

const esc:Escape=escapeHtml;
export function evidenceInspector(node:WorkflowNode):string {
  const refs=node.references||[];
  return `<section class="node-evidence"><div class="inspector-divider"></div><h3>Evidence references (${refs.length})</h3><p class="description">Record where the data came from, or the evidence supporting this step.</p>${refs.length?`<ul>${refs.map(r=>`<li>${esc(r.title)} <small>${esc(REFERENCE_ROLES[r.role])} · ${r.kind==='pdf'?'PDF':'URL'}</small></li>`).join('')}</ul>`:'<p class="muted">No references attached yet.</p>'}<button id="manage-references" class="button small">Manage references</button></section>`;
}
/** THE REFERENCES EDITOR, IN THE STANDARD DIALOG (cfg-2, 0.237). Each reference was written to the workflow the moment
 *  it was saved, in a dialog of its own frame. The practitioner, 2026-12-24: "Full move so behaviors are consistent".
 *  Now the list is a draft: Add the reference puts one in it, Remove takes one out, Apply writes the list as one change
 *  (one Undo), and Cancel, × and Escape ask before discarding. A PDF is kept on this device by its digest when it is
 *  added, as before; a reference cancelled leaves its bytes stored, unreferenced, as removing one always did.
 *  The body is built once (`bodyOnce`): a chosen PDF lives in its file box, which a rebuild would empty. */
interface ReferenceForm {kind:'url'|'pdf';role:ReferenceRole;title:string;url:string;authors:string;published:string;locator:string;notes:string;file:string}
interface EvidenceDraft {refs:EvidenceReference[];form:ReferenceForm;editing:string|null}
const FILE_HINT='Up to 5 MB per PDF, 10 MB total per workflow. Stored on this device and included in Export.';

export function openEvidenceEditor(node:WorkflowNode,onSave:(refs:EvidenceReference[])=>boolean):void {
  const role:ReferenceRole=['study_area','places','centers','point_input','facilities','alert'].includes(node.type)?'data':'method';
  const blank=():ReferenceForm=>({kind:'url',role,title:'',url:'',authors:'',published:'',locator:'',notes:'',file:''});
  const empty=JSON.stringify(blank());
  let problem='',adding=false;
  const settings=`<p>Document a data source, method, assumption or background reference. Attaching a reference does not verify it or make it a reasoning input.</p>`
    +`<div id="evidence-list"></div>`;
  const form=`<form id="reference-form"><p id="reference-form-title" class="field-label">Add a reference</p>
      <div class="evidence-fields"><label>Reference type<select id="reference-kind"><option value="url">Web URL</option><option value="pdf">Upload PDF</option></select></label>
      <label>What does it support?<select id="reference-role"><option value="data">Data source</option><option value="method">Method or processing step</option><option value="assumption">Assumption or parameter</option><option value="context">Background context</option></select></label></div>
      <label>Title <input id="reference-title" maxlength="200" placeholder="Annual census 2022" required></label>
      <label id="reference-url-field">URL <input id="reference-url" type="url" maxlength="2000" placeholder="https://..."></label>
      <label id="reference-pdf-field" hidden>PDF file <input id="reference-pdf" type="file" accept="application/pdf,.pdf"><small id="reference-file-hint">${FILE_HINT}</small></label>
      <div class="evidence-fields"><label>Author or organization <input id="reference-authors" maxlength="300" placeholder="Census office"></label><label>Publication date or year <input id="reference-published" maxlength="100" placeholder="2022"></label></div>
      <label>Page, table or section <input id="reference-locator" maxlength="200" placeholder="Table 4, page 27"></label>
      <label>How this supports the step <textarea id="reference-notes" rows="3" maxlength="2000" placeholder="Population totals used as the sampling denominator."></textarea></label>
      <p class="muted">URLs are saved as links; their contents are not downloaded. PDFs are retained exactly as uploaded, without text extraction.</p>
      <p id="evidence-status" role="status"></p>
      <div class="inspector-actions"><button id="reference-save" type="submit" class="button">Add the reference</button><button id="reference-cancel-edit" class="button" type="button">Clear the form</button></div>
    </form>`;
  openConfigDialog<EvidenceDraft>({id:'evidence-dialog',widget:'Evidence references',step:node.params.label||node.type,bodyOnce:true,
    draft:{refs:structuredClone(node.references||[]),form:blank(),editing:null},
    sections:d=>({settings,act:{heading:'A reference',body:form},
      // WHAT IS TYPED AND NOT ADDED IS NOT APPLIED SILENTLY: Apply waits until it is added or cleared.
      message:problem?{tone:'refusal',text:problem}
        :JSON.stringify(d.form)!==empty?{tone:'warning',text:'Add the reference, or clear the form, before Apply.'}:undefined,
      blocked:adding||JSON.stringify(d.form)!==empty}),
    wire:(root,d,redraw)=>{
      const el=<T extends HTMLElement=HTMLElement>(id:string)=>required(root.querySelector<T>('#'+id));
      const input=(id:string)=>el<HTMLInputElement>(id),select=(id:string)=>el<HTMLSelectElement>(id);
      const status=(text:string)=>{el('evidence-status').textContent=text;};
      const kind=()=>{const pdf=select('reference-kind').value==='pdf';el('reference-url-field').hidden=pdf;el('reference-pdf-field').hidden=!pdf;input('reference-url').required=!pdf;};
      // THE FORM AND THE DRAFT, one from the other.
      const read=()=>{d.form={kind:select('reference-kind').value as 'url'|'pdf',role:select('reference-role').value as ReferenceRole,
        title:input('reference-title').value,url:input('reference-url').value,authors:input('reference-authors').value,
        published:input('reference-published').value,locator:input('reference-locator').value,notes:el<HTMLTextAreaElement>('reference-notes').value,
        file:input('reference-pdf').files?.[0]?.name??''};};
      const fill=(f:ReferenceForm)=>{select('reference-kind').value=f.kind;select('reference-role').value=f.role;
        for(const key of ['title','url','authors','published','locator'] as const)input('reference-'+key).value=f[key];
        el<HTMLTextAreaElement>('reference-notes').value=f.notes;input('reference-pdf').value='';kind();};
      const reset=()=>{d.editing=null;d.form=blank();fill(d.form);el('reference-form-title').textContent='Add a reference';
        el('reference-save').textContent='Add the reference';el('reference-file-hint').textContent=FILE_HINT;};
      const say=(text:string)=>{problem=text;redraw();};
      // A FORM DIFFERING FROM THE STEP'S IS NOT A DRAFT: an edit opened and not changed leaves Apply free.
      const settle=()=>{if(d.editing){const ref=d.refs.find(r=>r.id===d.editing);if(ref&&JSON.stringify(d.form)===JSON.stringify(formOf(ref)))d.form=blank();}};
      const formOf=(ref:EvidenceReference):ReferenceForm=>({kind:ref.kind,role:ref.role,title:ref.title,url:ref.kind==='url'?ref.url:'',
        authors:ref.authors,published:ref.published,locator:ref.locator,notes:ref.notes,file:''});
      async function renderList(){
        const list=el('evidence-list');
        list.innerHTML=d.refs.map(ref=>`<article class="evidence-card" data-reference="${esc(ref.id)}"><h3>${esc(ref.title)}</h3><p>${esc(REFERENCE_ROLES[ref.role])}${ref.authors?' · '+esc(ref.authors):''}${ref.published?' · '+esc(ref.published):''}</p>${ref.locator?`<p>Locator: ${esc(ref.locator)}</p>`:''}${ref.notes?`<p>${esc(ref.notes)}</p>`:''}${ref.kind==='url'?`<a href="${esc(referenceURL(ref.url))}" target="_blank" rel="noopener noreferrer">Open URL ↗</a><p class="muted evidence-url">${esc(ref.url)}</p>`:`<p>${esc(ref.filename)} · ${(ref.bytes/1000).toFixed(1)} KB</p><small class="evidence-hash">SHA-256: ${ref.sha256}</small><p data-file-status role="status">Checking local PDF…</p><button class="button small" type="button" data-download="${esc(ref.id)}">Download PDF</button>`}<small>Added ${esc(ref.addedAt)} · updated ${esc(ref.modifiedAt)}</small><div class="inspector-actions"><button class="button small" type="button" data-edit-reference="${esc(ref.id)}">Edit reference</button><button class="button small danger" type="button" data-remove-reference="${esc(ref.id)}">Remove reference</button></div></article>`).join('')||'<p class="notice">No references attached to this step.</p>';
        for(const button of list.querySelectorAll<HTMLButtonElement>('[data-edit-reference]'))button.onclick=()=>{
          if(adding)return;if(JSON.stringify(d.form)!==empty){say('Add or clear the reference in the form before editing another.');return;}
          const ref=required(d.refs.find(r=>r.id===button.dataset.editReference));
          reset();d.editing=ref.id;fill(formOf(ref));d.form=formOf(ref);
          el('reference-form-title').textContent='Edit reference';el('reference-save').textContent='Keep the changes';
          if(ref.kind==='pdf')el('reference-file-hint').textContent=`Current file: ${ref.filename}. Choose a file only to replace or restore it.`;
          problem='';redraw();input('reference-title').focus();};
        for(const button of list.querySelectorAll<HTMLButtonElement>('[data-remove-reference]'))button.onclick=()=>{
          if(adding)return;if(JSON.stringify(d.form)!==empty){say('Add or clear the reference in the form before removing one.');return;}
          d.refs=d.refs.filter(r=>r.id!==button.dataset.removeReference);problem='';
          status('Reference removed. Apply removes it from the step.');void renderList();redraw();};
        for(const button of list.querySelectorAll<HTMLButtonElement>('[data-download]'))button.onclick=async()=>{
          const ref=d.refs.find(r=>r.id===button.dataset.download);if(ref?.kind!=='pdf')return;
          try{const bytes=await verifiedPDF(ref),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=ref.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}catch(error){say(errorMessage(error));}
        };
        for(const ref of d.refs)if(ref.kind==='pdf'){
          const card=list.querySelector(`[data-reference="${ref.id}"]`),fileStatus=card?.querySelector('[data-file-status]');
          try{const file=await readPDF(ref.sha256);if(fileStatus)fileStatus.textContent=file?'PDF available on this device (offline).':'PDF missing on this device. Edit to reattach it, or import a bundle.';}catch(error){if(fileStatus)fileStatus.textContent=errorMessage(error);}
        }
      }
      root.addEventListener('input',()=>{read();settle();problem='';redraw();});
      root.addEventListener('change',()=>{read();settle();redraw();});
      select('reference-kind').addEventListener('change',kind);
      input('reference-pdf').addEventListener('change',()=>{const file=input('reference-pdf').files?.[0];
        if(file&&!input('reference-title').value){input('reference-title').value=file.name.replace(/\.pdf$/i,'');read();redraw();}});
      el('reference-cancel-edit').onclick=()=>{reset();problem='';status('');redraw();};
      el<HTMLFormElement>('reference-form').onsubmit=async e=>{
        e.preventDefault();if(adding)return;adding=true;problem='';redraw();
        const controls=[...root.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement|HTMLButtonElement>('input,select,textarea,#reference-form button')];controls.forEach(c=>c.disabled=true);
        try{
          const previous=d.refs.find(r=>r.id===d.editing),now=new Date().toISOString(),f=d.form;
          const metadata={id:previous?.id||crypto.randomUUID(),title:f.title.trim(),role:f.role,authors:f.authors.trim(),published:f.published.trim(),locator:f.locator.trim(),notes:f.notes.trim(),addedAt:previous?.addedAt||now,modifiedAt:now};
          let ref:EvidenceReference;
          if(f.kind==='url')ref={...metadata,kind:'url',url:referenceURL(f.url.trim())};
          else{const file=input('reference-pdf').files?.[0];if(file){ref={...metadata,...await attachPDF(file)};}else if(previous?.kind==='pdf')ref={...previous,...metadata};else throw new Error('Choose a PDF file to attach.');}
          const next=d.editing?d.refs.map(r=>r.id===d.editing?ref:r):[...d.refs,ref];validateReferences(next);
          d.refs=next;const edited=!!d.editing;reset();
          status(edited?'Reference changed. Apply keeps it.':'Reference added. Apply keeps it.');void renderList();
        }catch(error){problem=errorMessage(error);}
        finally{adding=false;controls.forEach(c=>c.disabled=false);redraw();}
      };
      fill(d.form);void renderList();
    },
    apply:()=>{},
    // ONE CHANGE, AND IT CAN FAIL: storage full keeps the dialog open with the list as drafted.
    applyAsync:async d=>{if(!onSave(d.refs))throw new Error('The references could not be saved on this device. The dialog is still open; try again.');return true;},
  },esc);
}
