/** WHEN THE CANVAS MAY BE FITTED (2026-12-08). Separate from canvas.tsx so it can be tested without React. */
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
