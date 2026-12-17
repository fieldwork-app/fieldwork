/** WHEN THE CANVAS MAY BE FITTED (2026-12-08). Separate from canvas.tsx so it can be tested without React. */

/** HOW MUCH AIR THE FIT LEAVES ROUND THE WIDGETS, as a share of the viewport.
 *
 *  React Flow 13 reads a bare number as PIXELS; until 12 it was a legacy unit, a share of the drawn bounds. The canvas
 *  asked for 0.16 and got 0.16 of a pixel, which frames every widget hard against the edge. The library's conversion
 *  from a legacy padding p is p/(2 + 2p) of the viewport, so the 0.16 this canvas has always used is 6.9%.
 *
 *  Here rather than in canvas.tsx because canvas.tsx needs React to import and so cannot be tested; this number
 *  governs what the practitioner sees every time a workflow opens, and a number nothing can check is how the unit
 *  change got through in the first place. */
export const FIT_PADDING='6.9%';
/** The legacy padding this replaces, and the library's conversion, so the two can be checked against each other. */
export const LEGACY_FIT_PADDING=0.16;
export const legacyPaddingAsShare=(p:number):number=>p/(2+2*p);
export interface DrawnNode {id:string; measured?:{width?:number; height?:number}}

/** Whether the nodes React Flow holds are the workflow's nodes, by id, each measured at the size it is drawn.
 *
 *  BY ID, NOT BY COUNT, AND AT ITS DRAWN SIZE (Gemini's note on PR #37): the canvas keeps a node's measured size across
 *  updates, by id, so a node does not vanish during a run; a workflow imported over one with a node of the same id began
 *  with that node's size. A size that differs from the one drawn is not this node's yet; the resize observer measures it,
 *  the nodes change, and the fit is tried again. */
export function readyToFit(drawn:readonly DrawnNode[],expected:readonly {id:string}[],
  drawnSize:(id:string)=>{width:number;height:number}|null):boolean{
  if(drawn.length!==expected.length)return false;
  const ids=new Set(expected.map(n=>n.id));
  return drawn.every(n=>{
    if(!ids.has(n.id)||!n.measured?.width||!n.measured?.height)return false;
    const size=drawnSize(n.id);
    return !!size&&Math.abs(size.width-n.measured.width)<=1&&Math.abs(size.height-n.measured.height)<=1;
  });
}
