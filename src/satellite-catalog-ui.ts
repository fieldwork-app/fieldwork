/** THE DIALOG FOR SEARCH A SATELLITE CATALOG, in Fieldwork's dialog style.
 *
 *  Three columns and their wording adapted from JLT's STAC Browser (https://github.com/jltobias/JupyterLite-STAC-Browser,
 *  commit 945d8b3, MIT): *Connect & discover*, *Coverage, in context*, *Inspect & reuse*. The practitioner, 2026-11-05:
 *  *"Let's follow FW style for dialogs."* What Fieldwork changes: the catalog and collection come from the chosen
 *  product and the area from the workflow's study area, so neither is chosen twice; each file says its licence as
 *  read, sign-in, whether a browser can read it, its attribution, and that its completeness is not yet known. The area
 *  is a connected Study area's extent, or four edges typed here, JLT's W/S/E/N field: 0.28.0 required the Study area
 *  and its Search stayed grey without one, *"not enough for the search"* (the practitioner, 2026-11-05).
 *  Experiment 179. */
import type {Escape} from './types.js';
import {SIGN_IN_WORDS,isTimeless,type SatelliteProduct} from './satellite-products.js';
import {citationMarkup} from './satellite-products-ui.js';
import {bboxOf,defaultKept,searchCatalog,searchSentence,typedBox,type BBox,type CatalogItem,type CatalogSearch} from './satellite-catalog.js';
import {productFor} from './satellite-products.js';
import type {OwnInspector} from './inspector-kit.js';
import {openConfigDialog} from './config-dialog.js';
import type {WorkflowNode} from './types.js';
import {gridReaderFor} from './satellite-grid-sample.js';
import {readerFor} from './satellite-sample.js';

/** THE FILES A READER READS, so a search stores those and not every asset an item lists (experiment 182). A product
 *  with no reader keeps every file. */
export function filesRead(product:SatelliteProduct):((key:string,file:{href:string;type:string|null})=>boolean)|undefined{
  const grid=gridReaderFor(product);
  if(grid){const keys=new Set(Object.values(grid.layers).flatMap(l=>[l.variable,l.quality,l.clear]));return key=>keys.has(key);}
  if(readerFor(product))return (_key,file)=>/netcdf/i.test(file.type??'')||/\.nc(\?|$)/.test(file.href);
  return undefined;
}

/** Footprints and the study area, drawn as an outline map in longitude and latitude. Offline: no tiles. */
export function coverageSvg(area:BBox,items:CatalogItem[],selected:string|undefined,esc:Escape):string{
  const boxes=[area,...items.map(i=>i.bbox).filter((b):b is BBox=>!!b)];
  const W=Math.min(...boxes.map(b=>b[0])),S=Math.min(...boxes.map(b=>b[1])),E=Math.max(...boxes.map(b=>b[2])),N=Math.max(...boxes.map(b=>b[3]));
  const w=360,h=240,pad=8,sx=(w-2*pad)/Math.max(E-W,1e-6),sy=(h-2*pad)/Math.max(N-S,1e-6),s=Math.min(sx,sy);
  const x=(lon:number)=>pad+(lon-W)*s,y=(lat:number)=>h-pad-(lat-S)*s;
  const rect=(b:BBox,cls:string,id='')=>`<rect class="${cls}"${id?` data-sat-footprint="${esc(id)}"`:''} x="${x(b[0]).toFixed(1)}" `
    +`y="${y(b[3]).toFixed(1)}" width="${((b[2]-b[0])*s).toFixed(1)}" height="${((b[3]-b[1])*s).toFixed(1)}"/>`;
  return `<svg class="satellite-coverage" viewBox="0 0 ${w} ${h}" role="img" aria-label="Study area and item footprints">`
    +items.filter(i=>i.bbox).map(i=>rect(i.bbox!,`footprint${i.id===selected?' is-selected':''}`,i.id)).join('')
    +rect(area,'study-area')+`</svg>`;
}

/** The streams in words. The codes stay beside them, as the catalog spells them. */
export const STREAM_WORDS:Record<string,string>={NRTI:'near real time (NRTI)',OFFL:'offline (OFFL)',RPRO:'reprocessed (RPRO)'};

/** What one file is, from the product: the column JLT's Inspect & reuse becomes. */
export function inspectMarkup(item:CatalogItem|undefined,product:SatelliteProduct,esc:Escape):string{
  if(!item)return '<p class="muted">Select an item to inspect its files.</p>';
  const f=product.facts,year=item.datetime?.slice(0,4)??'[Year]';
  const row=(label:string,value:string)=>`<div class="detail-row"><span>${esc(label)}</span><strong>${value}</strong></div>`;
  return `<h3>${esc(item.id)}</h3>`
    +row('Time',esc(item.datetime??'not stated'))+row('Platform',esc(item.platform??'not stated'))
    +row('Stream',esc(item.stream?STREAM_WORDS[item.stream]??item.stream:'not stated'))+row('Orbit',esc(item.orbit!=null?String(item.orbit):'not stated'))
    +row('Sign-in',esc(f?SIGN_IN_WORDS[f.signIn]:'not checked'))
    +row('Licence',product.licence?`${product.licence.open?'Open':'Restricted'} <span class="muted">(read ${esc(product.licence.readOn)})</span>`
      :'<span class="muted">not yet read</span>')
    +row('In a browser',esc(f?.browserReadable??'not checked'))
    +row('Completeness','<span class="muted">not known until a reader opens the file</span>')
    +row('Citation',citationMarkup(f?.citation??null,esc))
    +(product.licence?.attribution?`<p class="satellite-note">Attribute as <q>${esc(product.licence.attribution.original.replace('[Year]',year))}</q>; `
      +`once sampled or changed, <q>${esc(product.licence.attribution.modified.replace('[Year]',year))}</q>.</p>`:'')
    +`<h4>Files</h4><ul class="satellite-files">`+item.files.map(file=>
      `<li><strong>${esc(file.key)}</strong> <span class="muted">${esc(file.type??'type not stated')} · ${esc(file.host)}`
      +`${file.roles.length?' · '+esc(file.roles.join(', ')):''}</span></li>`).join('')+`</ul>`
    +`<p class="muted satellite-note">The files are not read here. Reading the pixels at your points is the next step.</p>`;
}

/** EACH SATELLITE THE SEARCH FOUND, a box keeping or dropping all its files (the practitioner, 2026-12-01: "This
 *  workflow is still slow": 1,443 Aqua files read for a workflow that keeps Terra's rows). Shown where there is more
 *  than one platform; the platform as the catalog names it. */
function platformsMarkup(items:readonly CatalogItem[],kept:ReadonlySet<string>,esc:Escape):string{
  const platforms=[...new Set(items.map(i=>i.platform).filter((p):p is string=>!!p))];
  if(platforms.length<2)return '';
  return `<fieldset class="satellite-platforms" id="cat-platforms"><legend class="field-label">Satellites</legend>`
    +platforms.map(p=>{const of=items.filter(i=>i.platform===p),n=of.filter(i=>kept.has(i.id)).length;
      return `<label class="check"><input type="checkbox" value="${esc(p)}" data-cat-platform="${esc(p)}"${n?' checked':''}> `
        +`${esc(p)} · ${n.toLocaleString('en-US')} of ${of.length.toLocaleString('en-US')} files kept</label>`;}).join('')
    +`</fieldset>`;
}

export interface CatalogDialogState {from:string; until:string; box?:BBox; search?:CatalogSearch; kept?:string[]}

/** ON THE STANDARD STEP DIALOG (0.237; the practitioner, 2026-12-27: "see Done instead of Apply or Cancel and no x
 *  button"). It had a frame of its own, closed by a Done at the top, and wrote the dates, the search and each file kept
 *  to the step as they changed. Now the heading and ×, Cancel and Apply are the standard ones: all of it is a draft until
 *  Apply, and Cancel, × or Escape ask before they discard it. The body is built once and draws itself, so a search, a
 *  file ticked or an edge half typed is not thrown away when the dialog asks. */
export function openSatelliteCatalogDialog(step:string,product:SatelliteProduct|null,area:BBox|null,initial:CatalogDialogState,esc:Escape,
  apply:(next:CatalogDialogState)=>void):void{
  openConfigDialog<CatalogDialogState>({id:'satellite-catalog-dialog',widget:'Search a satellite catalog',step,draft:initial,
    wide:true,previewBeside:false,bodyOnce:true,
    sections:()=>({settings:'<div id="cat-root"></div>'}),
    wire:(root,draft)=>catalogBody(root.querySelector<HTMLElement>('#cat-root')!,product,area,draft,esc),
    apply},esc);
}

function catalogBody(dialog:HTMLElement,product:SatelliteProduct|null,area:BBox|null,state:CatalogDialogState,esc:Escape):void{
  let selected=state.search?.items[0]?.id,busy=false,message='';
  // The edges as typed, kept as text so a half-typed value is not thrown away on re-render.
  const edges=(state.box??['','','','']).map(String);
  const typed=()=>typedBox(edges[0],edges[1],edges[2],edges[3]);
  const searchArea=():BBox|null=>area??('box' in typed()?(typed() as {box:BBox}).box:null);
  // COLUMN 02 ALONE, so typing an edge redraws the area without replacing the field being typed into.
  const coverage=():string=>{const search=state.search,kept=new Set(state.kept??(search?defaultKept(search.items):[])),shown=searchArea();
    return search?coverageSvg(search.bbox,search.items,selected,esc)
        +`<p class="satellite-note">${esc(searchSentence(search,product!))}</p>`
        +platformsMarkup(search.items,kept,esc)
        +`<ul class="satellite-items">`+search.items.map(i=>`<li class="${i.id===selected?'is-selected':''}">`
          +`<label class="check"><input type="checkbox" data-cat-keep="${esc(i.id)}" ${kept.has(i.id)?'checked':''}> </label>`
          +`<button class="text-button" data-cat-select="${esc(i.id)}">${esc(i.datetime?.replace('T',' ').slice(0,16)??i.id)}</button>`
          +(i.stream||i.orbit!=null?` <span class="muted">${esc([i.stream?STREAM_WORDS[i.stream]??i.stream:'',i.orbit!=null?`orbit ${i.orbit}`:''].filter(Boolean).join(' · '))}</span>`:'')
          +`</li>`).join('')+`</ul>`
        :shown?coverageSvg(shown,[],undefined,esc)+'<p class="muted">The area to search. No items loaded yet: choose the dates and search.</p>'
        :'<p class="muted">No items loaded. Choose the area and dates, and search.</p>';};
  // A REDRAW KEEPS THE READER'S PLACE (Copilot's review of PR #16): the list's scroll, and the focus on the box that
  // was pressed, a satellite's or a file's, which the redraw replaces.
  // `was` is noted when the box is pressed, before the redraw replaces it.
  const redrawKeepingPlace=(was:HTMLElement|null)=>{
    const list=dialog.querySelector('.satellite-items'),top=list?.scrollTop??0;
    const which=was?.dataset.catPlatform!==undefined?`[data-cat-platform="${CSS.escape(was.dataset.catPlatform)}"]`
      :was?.dataset.catKeep!==undefined?`[data-cat-keep="${CSS.escape(was.dataset.catKeep)}"]`:null;
    render();
    const again=dialog.querySelector('.satellite-items');if(again)again.scrollTop=top;
    if(which)dialog.querySelector<HTMLElement>(which)?.focus();};
  const render=()=>{
    const search=state.search,check=typed();
    const missing=!product?'Connect Find satellite products and choose a product first.'
      :!area&&'problem' in check?check.problem:'';
    dialog.innerHTML=(!product?`<p class="notice">${esc(missing)}</p>`:'')
      +`<div class="satellite-columns">`
      // 01 · Connect & discover
      +`<section><span class="inspector-section">01 · Connect &amp; discover</span>`
      +(product?`<p><strong>${esc(product.route.label)}</strong></p><p class="muted satellite-note">Catalog <code>${esc(product.route.endpoint)}</code>`
        +` · collection <code>${esc(product.route.collection)}</code>${product.route.productType?` · product <code>${esc(product.route.productType)}</code>`:''}</p>`:'')
      +(area?`<p class="muted satellite-note">Study area extent: W ${area[0].toFixed(3)}, S ${area[1].toFixed(3)}, E ${area[2].toFixed(3)}, N ${area[3].toFixed(3)}</p>`
        :`<fieldset class="satellite-box"><legend class="field-label">Area to search, in decimal degrees</legend>`
          +(['West','South','East','North'] as const).map((edge,i)=>`<label>${edge}<input id="cat-${edge.toLowerCase()}" inputmode="decimal" `
            +`value="${esc(edges[i])}" placeholder="${['-74.26','40.49','-73.70','40.92'][i]}"></label>`).join('')
          +`<p class="muted satellite-note">Or connect a Study area to the <strong>area</strong> port, and its extent is used.</p>`
          +`<p class="notice" role="status"${product&&missing?'':' hidden'}>${esc(product?missing:'')}</p></fieldset>`)
      +(product&&isTimeless(product)
        ?`<p class="satellite-note">No dates: this product is one surface, not a series.</p>`
        :`<div class="field"><label class="field-label" for="cat-from">From</label><input id="cat-from" type="date" value="${esc(state.from)}"></div>`
          +`<div class="field"><label class="field-label" for="cat-until">Until</label><input id="cat-until" type="date" value="${esc(state.until)}"></div>`)
      +`<button class="button primary" id="cat-search"${missing||busy?' disabled':''}>${busy?'Searching…':'Search'}</button>`
      +`<p class="muted satellite-note">A search reads catalog records only, every page of them, and keeps the files a reader reads. No data file is downloaded.</p>`
      +(message?`<p class="notice notice-warning" role="alert">${esc(message)}</p>`:'')+`</section>`
      // 02 · Coverage, in context
      +`<section><span class="inspector-section">02 · Coverage, in context</span><div id="cat-coverage">`+coverage()+`</div></section>`
      // 03 · Inspect & reuse
      +`<section><span class="inspector-section">03 · Inspect &amp; reuse</span>`
      +(product&&search?inspectMarkup(search.items.find(i=>i.id===selected),product,esc):'<p class="muted">Select an item to inspect its files.</p>')
      +`</section></div>`
      +`<p class="muted satellite-note">Search and layout adapted from JLT's STAC Browser (MIT), commit 945d8b3.</p>`;
    const read=()=>{const from=dialog.querySelector<HTMLInputElement>('#cat-from'),until=dialog.querySelector<HTMLInputElement>('#cat-until');
      if(from&&until)Object.assign(state,{from:from.value,until:until.value});};
    for(const id of ['#cat-from','#cat-until']){const input=dialog.querySelector<HTMLInputElement>(id);if(input)input.onchange=()=>{read();};}
    dialog.querySelector<HTMLButtonElement>('#cat-search')!.onclick=async()=>{
      const bbox=searchArea();
      if(!product||!bbox)return;read();busy=true;message='';render();
      try{const result={...await searchCatalog(product,bbox,state.from,state.until,fetch,filesRead(product)),areaFrom:area?'study area' as const:'typed extent' as const};
        Object.assign(state,{search:result,kept:defaultKept(result.items)});selected=result.items[0]?.id;}
      catch(error){message=error instanceof Error?error.message:String(error);}
      finally{busy=false;render();}
    };
    // Typing an edge re-checks the box; the field keeps its focus because only the status and button change.
    (['west','south','east','north'] as const).forEach((edge,i)=>{
      const input=dialog.querySelector<HTMLInputElement>(`#cat-${edge}`);if(!input)return;
      input.oninput=()=>{edges[i]=input.value;const now=typed();
        dialog.querySelector<HTMLButtonElement>('#cat-search')!.disabled=busy||!product||'problem' in now;
        const status=dialog.querySelector('.satellite-box [role="status"]');
        if(status){status.textContent='problem' in now?now.problem:'';(status as HTMLElement).hidden=!('problem' in now);}};
      input.onchange=()=>{const now=typed();if('box' in now){Object.assign(state,{box:now.box});}
        // Once searched, column 02 shows the search's own extent and items, wired by render; it is left alone.
        if(!state.search)dialog.querySelector('#cat-coverage')!.innerHTML=coverage();};
    });
    dialog.querySelectorAll<HTMLButtonElement>('[data-cat-select]').forEach(b=>{b.onclick=()=>{selected=b.dataset.catSelect;render();};});
    dialog.querySelectorAll<SVGRectElement>('[data-sat-footprint]').forEach(r=>{r.addEventListener('click',()=>{selected=r.dataset.satFootprint;render();});});
    // A SATELLITE KEPT OR DROPPED WHOLE: every file of that platform, the ones a search keeps by default. Read from
    // every box at once, so one change event after several boxes are set settles them all; a satellite whose box agrees
    // with what is kept keeps any file ticked or unticked one at a time.
    dialog.querySelector<HTMLFieldSetElement>('#cat-platforms')?.addEventListener('change',event=>{
      const pressed=event.target as HTMLElement;
      const all=state.search?.items??[],keep=new Set(state.kept??defaultKept(all));
      for(const box of dialog.querySelectorAll<HTMLInputElement>('#cat-platforms input[type=checkbox]')){
        const items=all.filter(i=>i.platform===box.value),on=items.some(i=>keep.has(i.id));
        if(box.checked&&!on)for(const id of defaultKept(items))keep.add(id);
        if(!box.checked&&on)for(const i of items)keep.delete(i.id);
      }
      Object.assign(state,{kept:all.map(i=>i.id).filter(id=>keep.has(id))});redrawKeepingPlace(pressed);});
    dialog.querySelectorAll<HTMLInputElement>('[data-cat-keep]').forEach(box=>{box.onchange=()=>{
      const keep=new Set(state.kept??(state.search?defaultKept(state.search.items):[]));if(box.checked)keep.add(box.dataset.catKeep!);else keep.delete(box.dataset.catKeep!);
      Object.assign(state,{kept:[...keep]});
      // EACH SATELLITE'S BOX REDRAWN FROM WHAT IS KEPT (Copilot's review of PR #16): Aqua's files unticked one at a time
      // left its box ticked, and toggling Terra then brought them all back. The list keeps its place.
      redrawKeepingPlace(box);};});
  };
  render();
}

/** SEARCH A SATELLITE CATALOG'S INSPECTOR, the standard one (experiment 186), held here rather than in app.ts
 *  (2026-11-19: touched for the month-at-a-time search, so moved, as every touched widget is). Name, the two inputs,
 *  one sentence and Configure…, which opens the search dialog adapted from JLT's STAC Browser, and what was found. */
const upstreamOf=(n:WorkflowNode<'search_satellite_catalog'>,workflow:ReturnType<Parameters<OwnInspector<'search_satellite_catalog'>['wire']>[1]['workflow']>,port:string)=>{
  const e=workflow.edges.find(x=>x.to===n.id&&x.port===port);return e?workflow.nodes.find(m=>m.id===e.from):undefined;};
export const searchCatalogInspector:OwnInspector<'search_satellite_catalog'>={
  markup:(n,kit)=>{
    const {esc}=kit,p=n.params,search=p.search,kept=p.kept??(search?defaultKept(search.items):[]);
    const finder=upstreamOf(n,kit.workflow(),'product');
    const product=finder?.type==='find_satellite_products'&&finder.params.topic&&finder.params.route?productFor(finder.params.topic,finder.params.route):null;
    const sentence=!product?'Connect Find satellite products, which says what to search for.'
      :search?`Searches ${product.route.collection}${search.timeless?', with no dates,':` from ${search.from} to ${search.until}`}, over ${search.areaFrom==='typed extent'?'the typed extent':'the study area'}. Reads catalog records only: no file is downloaded.`
      :`Searches ${product.route.collection} over the study area, or edges you type${isTimeless(product)?', with no dates: the product is one surface':', between two dates'}. Reads catalog records only: no file is downloaded.`;
    return kit.section('Label',kit.name('catalog-label',p.label||'Search a satellite catalog'))
      +kit.section('Inputs',kit.inputs(n,{product:'The product to search for',area:'The area to search, its extent'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(sentence)}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure\u2026</button></div>')
      +kit.section('Result',search
        ?`<div class="detail-row"><span>Area</span><strong>${esc(search.areaFrom??'study area')}: W ${search.bbox[0]}, S ${search.bbox[1]}, E ${search.bbox[2]}, N ${search.bbox[3]}</strong></div>`
          +`<div class="detail-row"><span>Dates</span><strong>${search.timeless?'none: one surface':`${esc(search.from)} to ${esc(search.until)}`}</strong></div>`
          +`<div class="detail-row"><span>Items</span><strong>${search.items.length} found, ${kept.length} kept</strong></div>`
          +(search.truncated?'<p class="notice notice-warning">The search stopped at its limit; narrow the dates for the rest.</p>':'')
        :'<p class="notice">Not searched yet.</p>');
  },
  wire:(n,kit,root)=>{
    const button=root.querySelector<HTMLButtonElement>('#configure-step');
    if(!button)return;
    button.addEventListener('click',()=>{
      const workflow=kit.workflow(),node=workflow.nodes.find((x):x is WorkflowNode<'search_satellite_catalog'>=>x.id===n.id&&x.type==='search_satellite_catalog');
      if(!node)return;
      const finder=upstreamOf(node,workflow,'product'),area=upstreamOf(node,workflow,'area');
      const product=finder?.type==='find_satellite_products'&&finder.params.topic&&finder.params.route?productFor(finder.params.topic,finder.params.route):null;
      const geometry=area?.type==='study_area'?(area.params as {geometry?:{type:string;coordinates:unknown}}).geometry:undefined;
      const p=node.params;
      openSatelliteCatalogDialog(p.label||'Search a satellite catalog',product,bboxOf(geometry as Parameters<typeof bboxOf>[0]),{from:p.from,until:p.until,box:p.box,search:p.search,kept:p.kept},kit.esc,next=>{
        kit.change(w=>{const target=w.nodes.find(x=>x.id===n.id);if(target?.type==='search_satellite_catalog')Object.assign(target.params,next);});
      });
    });
  },
};
