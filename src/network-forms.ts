/** THE FORMS A NETWORK IS DRAWN AS (network-vega.ts), kept apart from the drawing so the run, in a worker, can check a
 *  step's form without loading anything that draws. */
export type NetworkForm='node-link'|'matrix'|'arc';
export const NETWORK_FORMS:readonly {form:NetworkForm;label:string}[]=[
  {form:'node-link',label:'Nodes and links, where the nodes table places them'},
  {form:'matrix',label:'An adjacency matrix: a cell for each link'},
  {form:'arc',label:'An arc diagram: the nodes along a line, each link an arc'}];
export const isNetworkForm=(v:unknown):v is NetworkForm=>NETWORK_FORMS.some(f=>f.form===v);
/** The form's name where a figure is named by its kind, as a gallery names a chart's (Bars, Heat map). */
export const networkFormName=(form:NetworkForm|undefined):string=>
  form==='matrix'?'Adjacency matrix':form==='arc'?'Arc diagram':'Nodes and links';
/** WHY NODES AND LINKS CANNOT BE DRAWN from this nodes table, or nothing (the review of 0.219): previewed without x and y,
 *  every node sat at one point. The run refuses it in the same words. */
export const unplacedReason=(keys:readonly string[],form:NetworkForm|undefined):string|undefined=>
  (form??'node-link')==='node-link'&&!(keys.includes('x')&&keys.includes('y'))
    ?'The nodes table has no x or y column, so its nodes cannot be placed. Draw it as an adjacency matrix or an arc diagram, '
      +'or lay out its positions by forces in Shape as a network\u2019s Configure\u2026'
    :undefined;
