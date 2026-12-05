/** STUDY AREA'S INSPECTOR, OUT OF APP.TS (2026-11-20: touched when its shape began to be named by digest in every receipt,
 *  and when DR Congo's provinces were made quick to choose). The name; no inputs; one sentence, the country and the map,
 *  which is this step's dialog; and what it holds -- the shape, what the boundary repair removed, and every extent it has
 *  had. The map stays in app.ts, which reads the project's other study areas from storage; the kit opens it. */
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {countryName,countryOfArea} from './boundary-source.js';
import {countriesOfArea} from './area-countries.js';
import {openTableViewer} from './table-viewer.js';

export interface StudyAreaKit extends StepKit {
  /** The map, to select or edit the area. */
  edit:(nodeId:string)=>void;
  /** The N3 view, at this step's facts. */
}

export function geometryVertices(geometry:{type:string;coordinates:unknown}|undefined):number{
  if(!geometry)return 0;
  const rings=(geometry.type==='MultiPolygon'
    ?(geometry.coordinates as number[][][][]).flat()
    :geometry.coordinates as number[][][])||[];
  // The closing point repeats the first, so each ring counts one fewer.
  return rings.reduce((total,ring)=>total+Math.max(0,ring.length-1),0);
}

export const studyAreaInspector:OwnInspector<'study_area'>={
  markup:(n,kit)=>{
    // THE STANDARD INSPECTOR (experiment 186): the name; no inputs; one sentence, the country and the map, which is this
    // step's dialog; and what it holds -- the shape, what the boundary repair removed, and every extent it has had.
    const p=n.params,esc=kit.esc;
    let content='';
    content+=kit.section('Name',`<form id="study-area-label-form" class="field"><label class="field-label" for="study-area-label">Study area label</label><input id="study-area-label" maxlength="100" required value="${esc(p.label||'My study area')}"><button type="submit" class="button small">Apply label</button></form>`);
    content+=kit.section('Inputs',kit.inputs(n));
    // THE COUNTRY, SAID ONCE, HERE (the practitioner, 2026-10-23: "pick country once. Not twice."). Every widget that needs
    // one reads it from the area. Stated from an acquired boundary, or listed in Configure… (experiment 204), where it and
    // what the units are called are set since 2026-12-04 (one Configure… on Study area).
    // Every level's country, for an area across a border (0.215).
    const acquired=countriesOfArea({boundary:(n.params as {boundary?:{boundaryID?:string;levels?:{boundaryID?:string}[]}}).boundary});
    const listed=acquired.length?acquired:countriesOfArea(n.params as {countries?:string[];country?:string});
    const countryField=` <span id="area-countries-sentence">${listed.length?`Countries: ${esc(listed.map(c=>`${countryName(c)} (${c})`).join(', '))}.`:'Countries not stated.'}</span>`;
    const geometry=p.source==='drawn'?p.geometry:undefined;
    content+=kit.section('Settings',`<p class="standard-sentence">${esc(geometry?`${p.selectionMode==='bbox'?'A bounding box':p.selectionMode==='circle'?'A circle':geometry.type==='MultiPolygon'&&(geometry.coordinates as unknown[]).length>1?`${(geometry.coordinates as unknown[]).length.toLocaleString('en')} polygons`:'A polygon'} of ${geometryVertices(geometry).toLocaleString('en')} vertices, in longitude, latitude order.`
      :'No area yet: choose one in Configure….')}`+countryField+'</p>'
      +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure\u2026</button></div>');
    let held='';
    if(p.source==='drawn'){
      const boundary=p.boundary;
      const repairs=boundary?.repairs??[];
      held+=`<p class="standard-result">${geometry?`${esc(p.label)}: ${p.selectionMode==='bbox'?'bounding box':'polygon'} · ${geometryVertices(geometry)} vertices`
        +(boundary?` · from ${esc(boundary.source)}`:''):'Not selected yet.'}</p>`
        +(repairs.length?`<p>The boundary repair removed ${repairs.length} of ${boundary!.vertices} published vertices: `
          +`${repairs.filter(r=>r.kind==='repeated').length} repeated straight after themselves, ${repairs.filter(r=>r.kind==='spike').length} at the tip of a zero-width spike`
          +`${(()=>{const spiked=[...new Set(repairs.filter(r=>r.kind==='spike').map(r=>r.unit))];return spiked.length?` (${spiked.map(esc).join(', ')})`:'';})()}. `
          +'No outline encloses a different area; each vertex is listed in the evidence.</p>':'')
        // ITS PARTS, BY NAME (2026-11-20): a boundary from geoBoundaries holds a table of its units, which a join matches
        // against, and which was seen only downstream, once joined.
        +(boundary?.units?.length?`<p data-area-parts>${boundary.units.length.toLocaleString('en')} parts, each named as its boundary names it. `
          +'<button type="button" class="text-button" id="area-view-parts">View the parts</button></p>':'');
        // NO LINK TO N3 FROM AN INSPECTOR (the practitioner, 2026-11-28).
        if(n.params.source==='drawn'&&(n.params.revisions?.length??0)>1){
          const history=n.params.revisions!;
          held+=`<span class="inspector-section">Extent history</span>`
            +`<p class="muted">${history.length} extents kept. Restoring one records a new extent carrying the old shape; nothing is removed.</p>`
            +`<ul class="record-list">`+history.map((r,i)=>{
              const current=i===history.length-1;
              const vertices=r.geometry?.coordinates?.[0]?.length;
              return `<li><span>v${i+1} · ${esc(new Date(r.at).toLocaleString())}`
                +`${r.restoredFrom?` · restored v${r.restoredFrom}`:''}`
                +`${vertices?` · ${vertices-1} vertices`:''}</span>`
                +(current?'<strong>current</strong>'
                  :`<button class="text-button" data-restore-extent="${i}">Restore this extent</button>`)+`</li>`;
            }).join('')+`</ul>`;
        }
    }
    content+=kit.section('Result',held);
    return content;
  },
  wire:(n,kit,root)=>{const k=kit as StudyAreaKit;
    const field=root.querySelector<HTMLInputElement>('#study-area-label');
    root.querySelector('#study-area-label-form')?.addEventListener('submit',e=>{e.preventDefault();if(!field)return;const label=field.value.trim();
      if(!label){field.setCustomValidity('Enter a label for the study area.');field.reportValidity();return;}
      kit.change(w=>{const t=w.nodes.find(x=>x.id===n.id);if(t)t.params.label=label;});});
    field?.addEventListener('input',()=>field.setCustomValidity(''));
    // A committed geometry is stamped, so the receipt can say WHEN the area was revised; restoring one records a new
    // extent carrying the old shape, appended, never truncated: the chain has to be able to say the area was once wider.
    root.querySelectorAll<HTMLButtonElement>('[data-restore-extent]').forEach(b=>b.addEventListener('click',()=>kit.change(w=>{
      const target=w.nodes.find(x=>x.id===n.id);
      if(target?.type!=='study_area'||target.params.source!=='drawn')return;
      const history=target.params.revisions??[],chosen=history[Number(b.dataset.restoreExtent)];
      if(!chosen)return;
      target.params.geometry=structuredClone(chosen.geometry);
      target.params.selectionMode=chosen.selectionMode;
      target.params.revisions=[...history,{at:new Date().toISOString(),
        geometry:structuredClone(chosen.geometry),selectionMode:chosen.selectionMode,
        restoredFrom:Number(b.dataset.restoreExtent)+1}];
    })));
    root.querySelector('#configure-step')?.addEventListener('click',()=>k.edit(n.id));
    root.querySelector('#area-view-parts')?.addEventListener('click',()=>{
      const t=kit.workflow().nodes.find(x=>x.id===n.id);if(t?.type!=='study_area'||t.params.source!=='drawn')return;
      const units=t.params.boundary?.units??[];
      openTableViewer({title:`${t.params.label||'Study area'} \u00b7 its parts`,columns:['name','id'],rows:units.map(u=>({name:u.name,id:u.id})),
        note:`${units.length.toLocaleString('en')} parts, named as ${t.params.boundary?.source??'its boundary'} names them. A table joined to this area matches these names.`},kit.esc);});
  },
};
