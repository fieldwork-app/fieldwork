/** NETWORK, THE FIGURE (experiment 241; Cytoscape.js, decided 2026-12-03). It draws what the two tables hold and computes
 *  nothing: each node where the nodes table places it (Cytoscape's preset layout, never its own, which starts at
 *  random), sized by its degree, each link between the nodes it names. Cytoscape draws on a canvas, which a keyboard and
 *  a screen reader cannot reach, so a list of the nodes stands beside it: choosing one there or in the drawing selects
 *  it with its neighbours in both. The tables themselves are the figure's text, and download as CSV and GraphML. */
import type {DataTable} from './data-table.js';
import {escapeHtml} from './html-escape.js';
import {tableCsv} from './write-up-figures.js';
import type {NetworkForm} from './network-forms.js';

export interface FigureNode {id:string;label:string;x:number;y:number;degree:number;component:string}
export interface FigureLink {source:string;target:string;weight:number}
export interface NetworkFigure {
  nodes:FigureNode[]; links:FigureLink[];
  /** Links naming a node the nodes table does not hold: not drawn, counted. */
  notDrawn:number;
  directed:boolean;
  /** The form it is drawn as: a matrix and an arc diagram order the nodes and place none. */
  form:NetworkForm;
  sentence:string;
  tables:{nodes:DataTable;links:DataTable};
}

const count=(v:number,one:string,many=one+'s')=>`${v.toLocaleString('en')} ${v===1?one:many}`;

export function networkFigure(nodes:DataTable,links:DataTable,form:NetworkForm='node-link'):NetworkFigure{
  const at=(row:{key:Record<string,string>},c:string)=>String(row.key[c]??'').trim();
  const drawn:FigureNode[]=[],held=new Set<string>();
  for(const row of nodes.rows){
    const id=at(row,'id');if(!id||held.has(id))continue;held.add(id);
    drawn.push({id,label:at(row,'name')||id,x:Number(at(row,'x'))||0,y:Number(at(row,'y'))||0,
      degree:Number(at(row,'degree'))||0,component:at(row,'component')});
  }
  let notDrawn=0;
  const joined:FigureLink[]=[];
  for(const row of links.rows){
    const source=at(row,'source'),target=at(row,'target');
    if(!held.has(source)||!held.has(target)){notDrawn++;continue;}
    const weight=Number(at(row,'weight'));
    joined.push({source,target,weight:Number.isFinite(weight)?weight:1});
  }
  const directed=nodes.keys.includes('in_degree');
  const sentence=`${count(drawn.length,'node')} and ${count(joined.length,'link')} drawn`
    +(directed?', each link pointing from its source to its target':'')
    +(notDrawn?`; ${count(notDrawn,'link')} not drawn, naming a node the nodes table does not hold`:'')
    // WHAT THE FORM SAYS (the review of 0.219): a matrix and an arc diagram order the nodes and place none.
    +(form==='matrix'?`. Each cell is a link, ${directed?'its source on the row and its target in the column':'between the nodes of its row and its column'}`
        +', shaded by its weight where weights differ; the nodes are in order of connected group, then degree, then name.'
      :form==='arc'?'. The nodes are along a line in order of connected group, then degree, then name, and each link is an arc '
        +'above it; how far apart two nodes sit means nothing a reader can measure.'
      :'. Each node is where the nodes table places it and sized by its degree; where a node sits, and how far apart two '
        +'sit, mean nothing a reader can measure.');
  return {nodes:drawn,links:joined,notDrawn,directed,form,sentence,tables:{nodes,links}};
}

/** The figure's facts, typed fw:NetworkFigure: what it drew from which tables, and what it did not. */
export function networkFigureFacts(runId:string,nodeId:string,nodesFrom:string,linksFrom:string,figure:NetworkFigure,
  spec?:Record<string,unknown>):string{
  const n=(v:number)=>`"${v}"^^xsd:integer`;
  return `@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`<urn:fieldwork:run:${runId}:view:${nodeId}> a fw:NetworkFigure, prov:Activity; `
    +`prov:used <urn:fieldwork:run:${runId}:output:${nodesFrom}>, <urn:fieldwork:run:${runId}:output:${linksFrom}>;\n`
    +`  fw:nodesDrawn ${n(figure.nodes.length)}; fw:linksDrawn ${n(figure.links.length)}; fw:linksNotDrawn ${n(figure.notDrawn)};\n`
    +`  fw:networkForm "${figure.form}"; `
    +(figure.form==='node-link'?`fw:positionsMeaning "none a reader can measure"`:`fw:nodeOrder "connected group, then degree, then name"`)
    // THE SPECIFICATION IT IS DRAWN FROM, its data named and not copied (network-vega.ts#recordedNetworkSpec).
    +(spec?`;\n  fw:rendererSpecification ${JSON.stringify(JSON.stringify(spec))}`:'')+'.\n';
}

/** GRAPHML, for Cytoscape desktop, Gephi or networkx: every column of both tables kept as the tables hold it. */
export function networkGraphml(figure:NetworkFigure):string{
  const x=escapeHtml;
  const {nodes,links}=figure.tables;
  // Each node once and only the links drawn, so every edge names a node the file holds; the CSVs keep every row.
  const once=new Set<string>();
  const nodeRows=nodes.rows.filter(r=>{const id=String(r.key.id??'').trim();if(!id||once.has(id))return false;once.add(id);return true;});
  const linkRows=links.rows.filter(r=>once.has(String(r.key.source??'').trim())&&once.has(String(r.key.target??'').trim()));
  const left=links.rows.length-linkRows.length;
  const numeric=(t:DataTable,k:string)=>!!t.numericKeys&&k in t.numericKeys;
  const nodeKeys=nodes.keys.filter(k=>k!=='id'),linkKeys=links.keys.filter(k=>k!=='source'&&k!=='target');
  const keyLine=(on:'node'|'edge',t:DataTable,k:string)=>`  <key id="${on}-${x(k)}" for="${on}" attr.name="${x(k)}" attr.type="${numeric(t,k)?'double':'string'}"/>`;
  const data=(on:string,row:{key:Record<string,string>},keys:string[])=>keys.map(k=>`<data key="${on}-${x(k)}">${x(String(row.key[k]??''))}</data>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n`
    +nodeKeys.map(k=>keyLine('node',nodes,k)).join('\n')+(nodeKeys.length?'\n':'')
    +linkKeys.map(k=>keyLine('edge',links,k)).join('\n')+(linkKeys.length?'\n':'')
    +(left?`  <!-- ${left.toLocaleString('en')} ${left===1?'link naming a node the nodes table does not hold is':'links naming a node the nodes table does not hold are'} not in this file -->\n`:'')
    +`  <graph id="network" edgedefault="${figure.directed?'directed':'undirected'}">\n`
    +nodeRows.map(r=>`    <node id="${x(String(r.key.id??''))}">${data('node',r,nodeKeys)}</node>`).join('\n')+'\n'
    +linkRows.map((r,i)=>`    <edge id="e${i}" source="${x(String(r.key.source??''))}" target="${x(String(r.key.target??''))}">${data('edge',r,linkKeys)}</edge>`).join('\n')
    +'\n  </graph>\n</graphml>\n';
}

export const networkCsv=(figure:NetworkFigure,which:'nodes'|'links')=>tableCsv(figure.tables[which]);

type Escape=(s:string)=>string;
/** The panel: the drawing, the list beside it, what is selected, and the downloads. */
export function networkPanelMarkup(figure:NetworkFigure,esc:Escape,title:string):string{
  const listed=[...figure.nodes].sort((a,b)=>b.degree-a.degree||a.label.localeCompare(b.label));
  return `<div class="network-figure">`
    +(title?`<h3 class="network-title">${esc(title)}</h3>`:'')
    +`<div class="network-body"><div id="network-canvas" class="network-canvas" role="img" aria-label="${esc(figure.sentence)}"></div>`
    +`<div class="network-side"><label class="field-label" for="network-find">Nodes, most linked first</label>`
    +`<input id="network-find" type="search" placeholder="Find a node…">`
    +`<ul id="network-list" class="network-list">${listed.map(n=>`<li><button type="button" data-network-node="${esc(n.id)}">`
      +`${esc(n.label)} <span class="muted">${n.degree} link${n.degree===1?'':'s'}</span></button></li>`).join('')}</ul>`
    +`<p id="network-selected" class="network-selected" aria-live="polite">Choose a node to see what it is linked to.</p></div></div>`
    +`<div class="inspector-actions"><button class="button small" data-network-download="nodes">Nodes (CSV)</button>`
    +`<button class="button small" data-network-download="links">Links (CSV)</button>`
    +`<button class="button small" data-network-download="graphml">Both (GraphML)</button></div></div>`;
}

/** Cytoscape's elements: a node by its own id; an edge with no id, so Cytoscape gives it one no node holds. */
export function networkElements(figure:NetworkFigure){
  const most=Math.max(1,...figure.nodes.map(n=>n.degree));
  return [...figure.nodes.map(n=>({group:'nodes' as const,data:{id:n.id,label:n.label,size:16+24*Math.sqrt(n.degree/most)},position:{x:n.x,y:n.y}})),
    ...figure.links.map(l=>({group:'edges' as const,data:{source:l.source,target:l.target,weight:l.weight}}))];
}

/** Draws into the panel networkPanelMarkup wrote, and wires the list, the search and the downloads. Cytoscape is loaded
 *  here, on the first network drawn, as a chunk of its own. */
export async function drawNetwork(root:HTMLElement,figure:NetworkFigure,save:(name:string,text:string,type:string)=>void,
  form:import('./network-forms.js').NetworkForm='node-link'):Promise<()=>void>{
  const host=root.querySelector<HTMLElement>('#network-canvas')!;
  // A MATRIX OR AN ARC DIAGRAM is Vega's to draw (Cytoscape draws nodes and links only): the figure the Notes show, with
  // the list, the search and the downloads as for the canvas. Choosing a node names its neighbours from the links table.
  if(form!=='node-link')return drawStillNetwork(root,host,figure,save,form);
  const style=getComputedStyle(root);
  const colour=(name:string,fallback:string)=>style.getPropertyValue(name).trim()||fallback;
  const ink=colour('--ink','#1a1a1a'),accent=colour('--green','#1f6f5c'),line=colour('--muted','#6b6b6b'),
    surface=colour('--surface-raised','#ffffff'),mark=colour('--warning','#b35c00');
  const {default:cytoscape}=await import('cytoscape');
  const cy=cytoscape({container:host,
    elements:networkElements(figure),
    layout:{name:'preset'},
    style:[
      {selector:'node',style:{'background-color':accent,width:'data(size)',height:'data(size)',label:'data(label)','font-size':14,
        color:ink,'text-valign':'bottom','text-margin-y':4,'text-outline-color':surface,'text-outline-width':2,'min-zoomed-font-size':14}},
      {selector:'edge',style:{'line-color':line,width:1.5,'curve-style':'straight',opacity:0.7,
        ...(figure.directed?{'target-arrow-shape':'triangle','target-arrow-color':line}:{})}},
      {selector:'.faded',style:{opacity:0.15}},
      // The chosen node and its neighbours are named at any zoom: they are what the reader asked about.
      {selector:'node.chosen',style:{'background-color':mark,'border-color':ink,'border-width':3,'min-zoomed-font-size':0,'z-index':10}},
      {selector:'edge.chosen',style:{'line-color':mark,'target-arrow-color':mark,width:3,opacity:1}},
    ],
    wheelSensitivity:0.3,
  });
  cy.fit(undefined,24);
  const said=root.querySelector<HTMLElement>('#network-selected')!;
  const list=root.querySelector<HTMLElement>('#network-list')!;
  const choose=(id:string|null)=>{
    cy.elements().removeClass('faded chosen');
    list.querySelectorAll('[aria-pressed]').forEach(b=>b.removeAttribute('aria-pressed'));
    if(!id){said.textContent='Choose a node to see what it is linked to.';return;}
    const node=cy.getElementById(id);if(node.empty())return;
    const near=node.closedNeighborhood();
    cy.elements().not(near).addClass('faded');near.addClass('chosen');
    list.querySelector(`[data-network-node="${CSS.escape(id)}"]`)?.setAttribute('aria-pressed','true');
    const names=node.neighborhood('node').map(n=>String(n.data('label'))).sort((a,b)=>a.localeCompare(b));
    said.textContent=`${node.data('label')}: linked to ${names.length?names.join(', '):'nothing'}.`;
  };
  cy.on('tap','node',e=>choose(e.target.id()));
  cy.on('tap',e=>{if(e.target===cy)choose(null);});
  list.querySelectorAll<HTMLButtonElement>('[data-network-node]').forEach(b=>b.onclick=()=>choose(b.dataset.networkNode!));
  root.querySelector<HTMLInputElement>('#network-find')!.oninput=e=>{
    const q=(e.target as HTMLInputElement).value.trim().toLowerCase();
    list.querySelectorAll<HTMLLIElement>('li').forEach(li=>{li.hidden=!!q&&!li.textContent!.toLowerCase().includes(q);});
  };
  root.querySelectorAll<HTMLButtonElement>('[data-network-download]').forEach(b=>b.onclick=()=>{
    const which=b.dataset.networkDownload;
    if(which==='graphml')save('network.graphml',networkGraphml(figure),'application/graphml+xml');
    else save(`network-${which}.csv`,networkCsv(figure,which as 'nodes'|'links'),'text/csv');
  });
  return ()=>cy.destroy();
}

async function drawStillNetwork(root:HTMLElement,host:HTMLElement,figure:NetworkFigure,save:(name:string,text:string,type:string)=>void,
  form:import('./network-forms.js').NetworkForm):Promise<()=>void>{
  const {networkVegaSvg}=await import('./network-vega.js');
  host.classList.add('network-still-host');
  host.innerHTML=await networkVegaSvg(figure,{form});
  const label=new Map(figure.nodes.map(n=>[n.id,n.label]));
  const near=new Map<string,Set<string>>();
  for(const l of figure.links){for(const [a,b] of [[l.source,l.target],[l.target,l.source]] as const){
    if(a===b)continue;if(!near.has(a))near.set(a,new Set());near.get(a)!.add(b);}}
  const said=root.querySelector<HTMLElement>('#network-selected')!;
  const list=root.querySelector<HTMLElement>('#network-list')!;
  list.querySelectorAll<HTMLButtonElement>('[data-network-node]').forEach(b=>b.onclick=()=>{
    list.querySelectorAll('[aria-pressed]').forEach(x=>x.removeAttribute('aria-pressed'));b.setAttribute('aria-pressed','true');
    const id=b.dataset.networkNode!,names=[...(near.get(id)??[])].map(x=>label.get(x)??x).sort((a,c)=>a.localeCompare(c));
    said.textContent=`${label.get(id)??id}: linked to ${names.length?names.join(', '):'nothing'}.`;});
  root.querySelector<HTMLInputElement>('#network-find')!.oninput=e=>{
    const q=(e.target as HTMLInputElement).value.trim().toLowerCase();
    list.querySelectorAll<HTMLLIElement>('li').forEach(li=>{li.hidden=!!q&&!li.textContent!.toLowerCase().includes(q);});
  };
  root.querySelectorAll<HTMLButtonElement>('[data-network-download]').forEach(b=>b.onclick=()=>{
    const which=b.dataset.networkDownload;
    if(which==='graphml')save('network.graphml',networkGraphml(figure),'application/graphml+xml');
    else save(`network-${which}.csv`,networkCsv(figure,which as 'nodes'|'links'),'text/csv');
  });
  return ()=>{};
}
