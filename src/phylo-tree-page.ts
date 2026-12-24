/** THE WHOLE TREE ON A PAGE OF ITS OWN (the practitioner, 2026-12-21, "Yes to 1 and 3", on the Makona tree in the charts
 *  example's gallery, 1,610 tips drawn 0.45 px apart). A gallery, the notes and a draft show the tree summarised, its
 *  clades collapsed until each row has 16 px; this opens every tip, 5 px apart, in the full window, with an axis in the
 *  tree's branch unit above and below. Pressing a clade's root collapses it, pressing a wedge opens it, and the summary
 *  and the whole tree are each one press away. */
import {openConfigDialog} from './config-dialog.js';
import {escapeHtml as esc} from './html-escape.js';
import {phyloTreeSvg,summaryCollapse,type PhyloSvgOptions,type PhyloTree} from './phylo-tree.js';

/** The gallery's summary: rows of 16 px, so a wedge's tip count is 14 px text on a row of its own, in the 560 px the
 *  tree had. */
export const SUMMARY_ROW_PX=16;
export const SUMMARY_ROWS=Math.floor(560/SUMMARY_ROW_PX);
/** The whole tree's rows: a 2 px tip, 1 px apart from the next. */
export const WHOLE_ROW_PX=5;

type Held={tree:PhyloTree;opts:PhyloSvgOptions};
const held=new Map<string,Held>();
let listening=false;
/** The button under a summarised tree, and what it opens. Kept by the figure's id, the newest drawing winning. */
export function wholeTreeButton(id:string,tree:PhyloTree,opts:PhyloSvgOptions,as:'paragraph'|'button'='paragraph'):string{
  held.set(id,{tree,opts});
  if(!listening&&typeof document!=='undefined'){listening=true;
    document.addEventListener('click',event=>{
      const button=(event.target as Element|null)?.closest?.<HTMLElement>('[data-whole-tree]');
      if(button)openWholeTree(button.dataset.wholeTree!);});}
  const button=`<button type="button" class="button" data-whole-tree="${esc(id)}">Open the whole tree</button>`;
  return as==='button'?button:`<p class="phylo-whole">${button}</p>`;
}
export function openWholeTree(id:string):void{
  const h=held.get(id);if(!h)return;
  const {tree,opts}=h;
  const summary=summaryCollapse(tree,SUMMARY_ROWS);
  const draw=(collapsed:ReadonlySet<number>)=>phyloTreeSvg(tree,{...opts,width:Math.max(760,(window.innerWidth||1200)-96),
    ...(tree.summary.tipCount>SUMMARY_ROWS?{rowPx:WHOLE_ROW_PX}:{}),axis:true,pressable:true,collapsed});
  // WHAT IS COLLAPSED IS A VIEW, NOT A SETTING: kept outside the dialog's draft, so closing it never asks whether to
  // discard changes, because there is nothing to apply.
  const d={collapsed:new Set<number>()};
  openConfigDialog<Record<string,never>>({id:'whole-tree-dialog',widget:'The whole tree',step:opts.title??tree.title??'',
    draft:{},readOnly:true,fullScreen:true,report:true,
    sections:()=>({settings:`<p class="inspector-actions"><button type="button" class="button" data-tree-all>Open every clade</button> `
      +`<button type="button" class="button" data-tree-summary>Collapse as the summary does</button></p>`
      +`<p>${d.collapsed.size?`${d.collapsed.size.toLocaleString('en')} clades collapsed. `:''}Press a square to collapse its clade; press a wedge to open it.</p>`
      +`<div class="phylo-whole-stage">${draw(d.collapsed)}</div>`}),
    wire:(root,_draft,redraw)=>{
      // A REDRAW KEEPS THE FOCUS (as the draft's does, 0.228): the pressed control is replaced by the redraw, and with
      // the focus left on nothing Escape no longer closed the dialog. Focus goes to the clade's wedge where it is one,
      // or to the first button.
      const again=(selector:string)=>{redraw();(root.querySelector<HTMLElement|SVGElement>(selector)??root.querySelector<HTMLElement>('[data-tree-all]'))?.focus();};
      const toggle=(el:Element|null)=>{const clade=el?.closest?.<SVGElement>('[data-clade]');if(!clade)return false;
        const i=Number(clade.dataset.clade);if(d.collapsed.has(i))d.collapsed.delete(i);else d.collapsed.add(i);
        again(`[data-clade="${i}"][tabindex]`);return true;};
      root.onclick=e=>{const t=e.target as Element;
        if(t.closest('[data-tree-all]')){d.collapsed=new Set();again('[data-tree-all]');return;}
        if(t.closest('[data-tree-summary]')){d.collapsed=new Set(summary);again('[data-tree-summary]');return;}
        toggle(t);};
      root.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&toggle(e.target as Element))e.preventDefault();};
    },apply:()=>{}},esc);
}
