import type {ChartSummary} from './results.js';
import type {WorkflowNode} from './types.js';
import {chartVegaSpec,wrapToWidth} from './chart-vega.js';
import {FIGURE_TYPE} from './presentation.js';

type ChartParams=WorkflowNode<'chart_output'>['params'];

/** A chart as a standalone SVG figure: the specification the receipt stores, rendered.
 *
 *  Rewritten 2026-10-13, the day it was written. The first version drew the bars by hand -- axes,
 *  scaling, label rotation, overflow geometry, about two hundred lines -- so that the classic HTML
 *  bars, which are `<div>`s with no SVG to take, could be exported at all.
 *
 *  That made a THIRD rendering of one chart: Vega-Lite on screen, the classic bars on screen, and a
 *  hand-drawn SVG for export. The guarantee it offered was "the same file whichever renderer is on
 *  screen", which is true and is the weaker of the two available. The stronger one is that **the
 *  exported file is what the receipt says was drawn** -- and `fw:rendererSpecification` already
 *  carries that specification, and `vega` is already a pinned dependency that renders it with no
 *  DOM at all.
 *
 *  So the export is now the receipt's own figure. A chart on the classic bars still exports, because
 *  the specification is derived for the purpose; what it cannot do is disagree with the receipt.
 *
 *  Found by the practitioner asking why Observable Plot had not been considered. The answer was that
 *  it could not store a specification as data -- and the better answer was that nothing needed to be
 *  drawn by hand in the first place. */
export async function standaloneChartSvg(chart:ChartSummary,params:ChartParams,
  context:{sourceId?:string;runId?:string;sourceLabel?:string}={},figure:{width?:number}={}):Promise<string>{
  // Forced to the Vega-Lite renderer so a chart drawn on the classic bars still has a figure to
  // export. Everything else about the specification -- titles, axis names, source note, orientation,
  // colours, the Tufte axis configuration -- is the practitioner's, unchanged.
  const spec=chartVegaSpec(chart,{...params,renderer:'vega-lite'},{...context,...(figure.width?{width:figure.width}:{})});
  // AT THE WRITE-UP'S COLUMN WIDTH, labels included (0.228 item 7, 2026-12-12): drawn wider and shrunk into the column, a
  // chart's 14 px ticks were read at 7.9 px (the target outputs audit, A8). Only a single view fits; panels keep theirs.
  // ONE VIEW, which fit-x fits; a composite (panels, a concatenation) keeps a width per panel, even with one at its top.
  const composite=['facet','hconcat','vconcat','concat','repeat','spec'].some(k=>k in (spec as object));
  const single=!composite&&typeof (spec as {width?:unknown}).width==='number';
  if(figure.width&&figure.width>0&&single)
    Object.assign(spec,{width:figure.width,autosize:{type:'fit-x',contains:'padding'}});
  // THE TITLE WRAPPED TO THE WIDTH ASKED (TODO item 43): a title is one line, at 20 px, and the side-by-side pyramids'
  // was 800 px of it, wider than the panels, so the drawing kept its width however the panels were narrowed. The
  // subtitle, wrapped for the panels' own width, is wrapped again for this one. 16 px each side is Vega-Lite's padding.
  if(figure.width&&figure.width>0)rewrapTitle(spec,figure.width-32);
  const [vegaLite,vega]=await Promise.all([import('vega-lite'),import('vega')]);
  const draw=async(s:unknown)=>{const view=new vega.View(vega.parse(vegaLite.compile(s as never).spec),{renderer:'none'});
    try{return await view.toSVG();}finally{view.finalize();}};
  let svg=await draw(spec);
  // PANELS NO WIDER THAN ASKED (TODO item 43): fit-x fits one view, so panels kept their own widths and were drawn up
  // to 795 px for a 653 px column, their 14 px labels read at 11.5. The drawing's width is the panels' share, which
  // narrows with them, and the axes and labels beside them, which do not: two drawings give both, and the panels are
  // narrowed once more where the first estimate missed.
  const wide=(t:string)=>Number(/^<svg\b[^>]*\swidth="([\d.]+)"/.exec(t)?.[1]);
  if(figure.width&&figure.width>0&&!single&&wide(svg)>figure.width+0.5){
    const target=figure.width,original=structuredClone(spec);
    const at=async(k:number)=>{const tried=structuredClone(original);if(!narrowPanels(tried,k))return null;const t=await draw(tried);return {k,t,w:wide(t)};};
    let a={k:1,t:svg,w:wide(svg)},b=await at(target/a.w);
    for(let i=0;b&&i<3&&b.w>target+0.5;i++){
      // The straight line through the two drawings, where it is one; otherwise the same share again.
      const k=b.w!==a.w?b.k+(target-b.w)*(b.k-a.k)/(b.w-a.w):b.k*target/b.w;
      const next=await at(Math.max(0.05,Math.min(b.k,k*0.995)));
      if(!next)break;a=b;b=next;
    }
    if(b)svg=b.t;
  }
  return svg;
}
/** Every panel's own width in a composite specification, times `k`; false where there is none to narrow. */
function narrowPanels(spec:unknown,k:number):boolean{
  let any=false;
  const walk=(v:unknown,key?:string)=>{
    if(Array.isArray(v)){v.forEach(x=>walk(x));return;}
    if(!v||typeof v!=='object'||key==='data'||key==='datasets'||key==='encoding'||key==='config'||key==='mark'||key==='scale')return;
    const o=v as Record<string,unknown>;
    if(typeof o.width==='number'){o.width=Math.max(60,Math.floor(o.width*k));any=true;}
    for(const [name,child] of Object.entries(o))if(name!=='width')walk(child,name);
  };
  walk(spec);
  return any;
}
/** A specification's title and subtitle broken to `width` px: wrapToWidth's 14 px measure, scaled to each one's size. */
function rewrapTitle(spec:unknown,width:number):void{
  const title=(spec as {title?:unknown}).title;
  if(!title||typeof title!=='object')return;
  const t=title as {text?:unknown;subtitle?:unknown};
  const wrap=(v:unknown,px:number)=>{const lines=(Array.isArray(v)?v:[v]).filter((x):x is string=>typeof x==='string');
    return lines.length?wrapToWidth(lines.join(' '),width*14/px):v;};
  if(t.text!==undefined)t.text=wrap(t.text,FIGURE_TYPE.title);
  // Each part of a subtitle stays its own paragraph: a source note is not run into the line before it.
  if(Array.isArray(t.subtitle))t.subtitle=(t.subtitle as unknown[]).flatMap(line=>typeof line==='string'?wrapToWidth(line,width*14/FIGURE_TYPE.subtitle):[line]);
  else if(typeof t.subtitle==='string')t.subtitle=wrapToWidth(t.subtitle,width*14/FIGURE_TYPE.subtitle);
}
