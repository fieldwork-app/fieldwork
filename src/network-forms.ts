/** THE FORMS A NETWORK IS DRAWN AS (network-vega.ts), kept apart from the drawing so the run, in a worker, can check a
 *  step's form without loading anything that draws. */
export type NetworkForm='node-link'|'matrix'|'arc';
export const NETWORK_FORMS:readonly {form:NetworkForm;label:string}[]=[
  {form:'node-link',label:'Nodes and links, where the nodes table places them'},
  {form:'matrix',label:'An adjacency matrix: a cell for each link'},
  {form:'arc',label:'An arc diagram: the nodes along a line, each link an arc'}];
export const isNetworkForm=(v:unknown):v is NetworkForm=>NETWORK_FORMS.some(f=>f.form===v);
