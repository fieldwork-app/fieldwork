/** The distributed user manual: one page per widget, browsable inside the application.
 *
 *  The practitioner's proposal of 2026-10-14 -- a set of markdowns, "browsed within FieldWork not
 *  a markdown in the repo". The pages are compiled to HTML at build time by
 *  scripts/widget-manual.mjs, so nothing is parsed or fetched at run time, and the ontology entry
 *  for each widget carries `fw:userManual` pointing at the same page: "where is the documentation
 *  for this?" is a question the graph answers rather than a convention a reader has to know. */
import {escapeHtml} from './html-escape.js';
import pageKeys from '../widgets/manual-page-keys.json';
import {repositoryFile} from './site.js';
import {markDialogGuest} from './dialog-guests.js';

// THE PAGES LOAD WHEN A MANUAL IS FIRST OPENED (experiment 215; the practitioner, 2026-12-15: "Proceed with ... lazy
// loading"): 744 KB that every start read and few starts use. Which pages exist is known at once, from their names.
const PAGE_KEYS=new Set(pageKeys as string[]);
let loaded:Record<string,string>|undefined;
/** The read in flight, so that two asks while the pages are loading are one read and one answer (PR #60 review,
 *  2026-12-16). A failed read is not kept: the next ask tries again rather than refusing for the rest of the session. */
let reading:Promise<Record<string,string>>|undefined;
/** The compiled pages, read once, on first use. */
export const manualPages=():Promise<Record<string,string>>=>loaded?Promise.resolve(loaded)
  :(reading??=import('../widgets/manual-pages.json')
    .then(m=>loaded=m.default as Record<string,string>)
    .catch(error=>{reading=undefined;throw error;}));
export const hasManual=(nodeType:string):boolean=>PAGE_KEYS.has(nodeType);
/** A page for one of the application's own surfaces rather than a widget, keyed `surface:<name>`. */
const surfaceOf=(key:string):string|undefined=>key.startsWith('surface:')?key.slice('surface:'.length):undefined;
const sourcePath=(key:string):string=>surfaceOf(key)?`docs/surfaces/${surfaceOf(key)}.md`:`docs/widgets/${key}.md`;
export const manualSource=(nodeType:string):string=>
  repositoryFile(sourcePath(nodeType));


export function openManual(nodeType:string,title:string,esc:(v:string)=>string):void{
  if(!hasManual(nodeType))return;
  // ONE MANUAL AT A TIME: two clicks while the pages load queued two openings, and both appended a dialog with this
  // same id (PR #60 review, 2026-12-16). The one already open is the answer to the second ask.
  if(document.getElementById('manual-dialog'))return;
  if(!loaded){void manualPages().then(()=>openManual(nodeType,title,esc)).catch(()=>{});return;}
  const page=loaded[nodeType];
  if(!page)return;
  const dialog=document.createElement('dialog');
  dialog.id='manual-dialog';
  dialog.setAttribute('aria-labelledby','manual-title');
  dialog.innerHTML=`<div class="manual-head"><h2 id="manual-title">${esc(title)}</h2>`
    +`<div class="inspector-actions"><button class="button" id="manual-detach-page">Detach</button>`
    +`<button class="button" id="manual-close">Close</button></div></div>`
    +pageBody(nodeType,page,esc);
  if(dialog.querySelector('.manual-contents'))dialog.classList.add('manual-wide');
  document.body.append(dialog);
  wireContents(dialog);
  const close=()=>{dialog.close();dialog.remove();};
  dialog.querySelector<HTMLButtonElement>('#manual-close')!.onclick=close;
  dialog.querySelector<HTMLButtonElement>('#manual-detach-page')!.onclick=()=>{
    const scroll=dialog.scrollTop;close();keepPage({nodeType,title});renderManualPage(scroll);
    // SAID, so a dialog the page was opened from can step aside from it (Credentials, 2026-12-01).
    document.dispatchEvent(new CustomEvent('fieldwork:manual-detached'));};
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.showModal();
}

/** A PAGE'S CONTENTS (the practitioner, 2026-11-28: "Our Credentials Manual is now a long scroll. Let's add a side panel
 *  or top level menu"). From the page's own sections, on a page with five or more: beside the text where the window is
 *  wide enough, a menu above it where it is not (the detached panel). An entry scrolls to its section; no address
 *  changes, so nothing else in the application reads it as a navigation. */
const CONTENTS_FROM=5;
function withContents(page:string):{page:string;contents:string}{
  const found:{id:string;label:string}[]=[];
  const marked=page.replace(/<h3>([\s\S]*?)<\/h3>/g,(_,inner:string)=>{
    const id=`manual-section-${found.length+1}`;
    found.push({id,label:inner.replace(/<[^>]+>/g,'').trim()});
    return `<h3 id="${id}">${inner}</h3>`;});
  if(found.length<CONTENTS_FROM)return {page,contents:''};
  // The labels are the page's own heading text with its tags removed, so already escaped by the page's renderer.
  return {page:marked,contents:`<details class="manual-contents" open><summary>On this page</summary><ul>`
    +found.map(f=>`<li><a href="#${f.id}" data-manual-section="${f.id}">${f.label}</a></li>`).join('')+`</ul></details>`};
}
/** Each entry scrolls its section into view within the window or panel that holds it. */
function wireContents(root:HTMLElement):void{
  root.addEventListener('click',event=>{
    const link=(event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-manual-section]');
    if(!link)return;
    event.preventDefault();
    root.querySelector<HTMLElement>(`#${CSS.escape(link.dataset.manualSection!)}`)?.scrollIntoView({block:'start'});
  });
}
const pageBody=(nodeType:string,raw:string,esc:(v:string)=>string)=>{const {page,contents}=withContents(raw);
  // TWO BOXES: a container query styles what is inside the container, never the container itself.
  return `<div class="manual-layout"><div class="manual-grid${contents?' has-contents':''}">${contents}<article class="manual-body">${page}</article></div></div>`
  +`<p class="muted">This page is part of the manual carried in this build. Its source is `
  +`<a href="${manualSource(nodeType)}" target="_blank" rel="noopener noreferrer">${esc(sourcePath(nodeType))}</a>`
  +(surfaceOf(nodeType)?'.</p>':`, and the widget's ontology entry points at it with <code>fw:userManual</code>.</p>`);};

/** A WIDGET'S PAGE, DETACHED (the practitioner, 2026-11-14: "Can the Manual be detached?"), as a worked example's manual
 *  is (experiment 173): a panel that is not modal, so the step can be configured while the page is read; dragged by its
 *  header; held on this device, so a reload keeps it; closed only by Close. It opens at the top left of the canvas, clear
 *  of the Inspector where Configure… is, and above a worked example's manual, which opens at the bottom left. */
const PAGE_DETACHED='fieldwork-widget-manual-detached-v1';
interface DetachedPage {nodeType:string; title:string; left?:number; top?:number}
const heldPage=():DetachedPage|undefined=>{try{const raw=localStorage.getItem(PAGE_DETACHED);return raw?JSON.parse(raw) as DetachedPage:undefined;}catch{return undefined;}};
const keepPage=(state:DetachedPage|undefined)=>{
  try{if(state)localStorage.setItem(PAGE_DETACHED,JSON.stringify(state));else localStorage.removeItem(PAGE_DETACHED);}
  catch{/* the panel still opens; it is not remembered */}};
const escText=escapeHtml;
/** WHOLLY IN THE WINDOW WHERE IT FITS (the practitioner, Chrome and Safari, 2026-12-05: the detached manual cut off at
 *  the window's left edge, and over its right); where it does not, its top left corner is, so its title can be reached. */
const inWindow=(panel:HTMLElement,left:number,top:number)=>{const box=panel.getBoundingClientRect();
  return {left:Math.max(0,Math.min(left,innerWidth-box.width)),top:Math.max(0,Math.min(top,innerHeight-box.height))};};
/** MOVE THE DETACHED MANUAL, kept on screen and remembered as a drag of its title would be: for a dialog that makes room
 *  beside it (credentials-ui.ts). */
export function placeManual(left:number,top:number):void{
  const panel=document.getElementById('widget-manual-float'),now=heldPage();if(!panel||!now)return;
  const {left:l,top:t}=inWindow(panel,left,top);
  panel.style.left=`${l}px`;panel.style.top=`${t}px`;panel.style.right='auto';panel.style.bottom='auto';
  keepPage({...now,left:Math.round(l),top:Math.round(t)});
}
export function renderManualPage(scroll=0):void{
  const state=heldPage();
  if(state&&!loaded&&hasManual(state.nodeType)){void manualPages().then(()=>renderManualPage(scroll));return;}
  const page=state?loaded?.[state.nodeType]:undefined;
  let panel=document.getElementById('widget-manual-float');
  if(!state||!page){panel?.remove();return;}
  if(!panel){panel=document.createElement('aside');panel.id='widget-manual-float';panel.className='manual-float widget-manual-float';markDialogGuest(panel);
    panel.setAttribute('role','dialog');panel.setAttribute('aria-label',`Manual: ${state.title}`);document.body.append(panel);}
  panel.innerHTML=`<header class="manual-float-head"><strong>Manual \u00b7 ${escText(state.title)}</strong>`
    +`<button class="button small" id="widget-manual-float-close">Close</button></header>`
    +`<div class="manual-float-body">${pageBody(state.nodeType,page,escText)}</div>`;
  if(state.left!==undefined&&state.top!==undefined){
    const at=inWindow(panel,state.left,state.top);panel.style.left=`${at.left}px`;panel.style.top=`${at.top}px`;
    panel.style.right='auto';panel.style.bottom='auto';}
  panel.querySelector<HTMLElement>('.manual-float-body')!.scrollTop=scroll;
  // NARROW, SO A MENU ABOVE THE PAGE, closed until asked for.
  panel.querySelector<HTMLDetailsElement>('.manual-contents')?.removeAttribute('open');
  if(!panel.dataset.contentsWired){wireContents(panel);panel.dataset.contentsWired='1';}
  panel.querySelector<HTMLButtonElement>('#widget-manual-float-close')!.onclick=()=>{keepPage(undefined);renderManualPage();};
  const head=panel.querySelector<HTMLElement>('.manual-float-head')!;
  head.onpointerdown=e=>{
    if((e.target as HTMLElement).closest('button'))return;
    const box=panel!.getBoundingClientRect(),dx=e.clientX-box.left,dy=e.clientY-box.top;
    head.setPointerCapture(e.pointerId);
    head.onpointermove=m=>{const at=inWindow(panel!,m.clientX-dx,m.clientY-dy);
      panel!.style.left=`${at.left}px`;panel!.style.top=`${at.top}px`;panel!.style.right='auto';panel!.style.bottom='auto';};
    head.onpointerup=()=>{head.onpointermove=null;head.onpointerup=null;const placed=panel!.getBoundingClientRect(),now=heldPage();
      if(now)keepPage({...now,left:Math.round(placed.left),top:Math.round(placed.top)});};
  };
}
