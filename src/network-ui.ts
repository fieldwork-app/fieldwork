/** SHAPE AS A NETWORK AND NETWORK, in the standard Inspector and dialog (experiment 241). The step's settings are chosen in
 *  Configure…, with a preview on the table its last run was given; the Inspector says them in one sentence. */
import type {WorkflowNode} from './types.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {openConfigDialog} from './config-dialog.js';
import {fileKeyColumns} from './data-table.js';
import {dataTableMarkup} from './data-table-ui.js';
import {PREVIEW_ROWS} from './long-tables.js';
import {NETWORK_DEFAULTS,shapeAsNetwork,type NetworkSettings} from './network-shape.js';
import type {WorkflowRun} from './results.js';
import type {NetworkFigure} from './network-figure.js';
import {networkVegaSvg} from './network-vega.js';
import {NETWORK_FORMS,unplacedReason,type NetworkForm} from './network-forms.js';
import {DEFAULT_FIGURE_SECTIONS,figureSection,inWriteUp,type FigureSection} from './notes.js';

/** NETWORK'S KIT: the step kit, with the last run and the write-up control the application draws for every output. */
export interface NetworkKit extends StepKit {
  result:()=>WorkflowRun|undefined;
  writeUpSelect:(n:WorkflowNode)=>string;
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';
const result=(k:StepKit,id:string,otherwise:string)=>{const why=k.unfinished(id),method=k.method(id);
  return `<p class="standard-result${why?' standard-result-warning':''}">${k.esc(why?`The last run could not compute this step: ${why}`:method??otherwise)}</p>`;};

/** THE STEP'S SETTINGS IN ONE SENTENCE, or what is still to choose. */
export function shapeSettingsSentence(p:NetworkSettings):string{
  const s={...NETWORK_DEFAULTS,...p};
  const gives=p.gives==='links'?'Gives the links':'Gives the nodes';
  if(p.shape==='links')return p.from&&p.to
    ?`${gives} of a ${p.directed?'directed ':''}network, one link per pair named in ${p.from} and ${p.to}`
      +`${p.weight?`, weighted by ${p.weight}`:''}.`
    :'Choose the columns naming each link’s two ends in Configure…';
  return p.member&&p.group
    ?`${gives} of a network of ${p.member} linked when they share a ${p.group}, counted ${s.counting}`
      +`${p.thenBy?`; a ${p.member} left empty is compared by ${p.thenBy}`:''}`
      +`${p.name?`; ${p.thenBy?`one with both empty`:`a ${p.member} left empty`} is ${s.noIdentifier==='name'?`joined by ${p.name}`:'left out'}`:''}.`
    :'Choose the member column and the group column in Configure…';
}

/** THE SETTINGS A DRAFT KEEPS: only the chosen shape's own columns, so a setting left over from trying the other shape
 *  says nothing in the preview or the step. */
export function keptNetworkSettings(d:NetworkSettings&{seed?:number;layout?:NetworkSettings['layout']}):NetworkSettings{
  const kept:NetworkSettings=d.shape==='links'
    ?{shape:'links',gives:d.gives,from:d.from,to:d.to,...(d.weight?{weight:d.weight}:{}),...(d.directed?{directed:true}:{})}
    :{shape:'membership',gives:d.gives,member:d.member,...(d.thenBy?{thenBy:d.thenBy}:{}),group:d.group,...(d.counting?{counting:d.counting}:{}),
      ...(d.name?{name:d.name,...(d.noIdentifier?{noIdentifier:d.noIdentifier}:{})}:{})};
  if(d.gives==='nodes'&&d.layout==='none')kept.layout='none';
  else if(d.gives==='nodes'&&d.seed!==undefined)kept.seed=d.seed;
  return kept;
}
/** THE PREVIEW'S SETTINGS: the kept ones, not laid out. A layout is O(n²) a round, 2.2 s at 4,000 members in Node
 *  (2026-12-05), on every change in the dialog; the run lays it out. */
export function previewNetworkSettings(d:Parameters<typeof keptNetworkSettings>[0]):NetworkSettings{
  return {...keptNetworkSettings(d),layout:'none'};
}

function openShapeConfig(k:StepKit,node:WorkflowNode<'shape_table_as_network'>){
  const esc=k.esc,table=k.tableOn(node.id,'records');
  const columns=table?fileKeyColumns(table):[];
  const {label:_label,...held}=node.params;
  type Draft=NetworkSettings;
  const pick=(id:string,label:string,chosen:string|undefined,optional=false)=>`<div class="field"><label class="field-label" for="${id}">${esc(label)}</label>`
    +`<select id="${id}">${optional||!chosen?`<option value="">${optional?'None':'Choose a column'}</option>`:''}`
    +columns.map(c=>`<option value="${esc(c)}"${c===chosen?' selected':''}>${esc(c)}</option>`).join('')+'</select></div>';
  const radios=(name:string,legend:string,chosen:string,options:[string,string][])=>`<fieldset class="field"><legend class="field-label">${esc(legend)}</legend>`
    +options.map(([value,said])=>`<label class="radio-row"><input type="radio" name="${name}" value="${value}"${value===chosen?' checked':''}> ${esc(said)}</label>`).join('')
    +'</fieldset>';
  openConfigDialog<Draft>({id:'network-shape-config',widget:k.title('shape_table_as_network'),step:node.params.label||k.title('shape_table_as_network'),
    draft:structuredClone(held),
    sections:d=>{
      const s={...NETWORK_DEFAULTS,...d};
      const settings=radios('network-shape','What one row is',d.shape,[['links','One link: two columns name its two ends'],
          ['membership','One member of a group: members sharing a group are linked']])
        +(d.shape==='links'
          ?pick('network-from','One end is named in',d.from)+pick('network-to','The other end is named in',d.to)
            +pick('network-weight','Each row’s weight is in',d.weight,true)
            +`<label class="check-row"><input type="checkbox" id="network-directed"${d.directed?' checked':''}> Directed: a link points from the first column to the second</label>`
          :pick('network-member','The member is named in',d.member)
            +pick('network-then-by','Where that is empty, it is named in',d.thenBy,true)
            +pick('network-group','The group it belongs to is in',d.group)
            +radios('network-counting','How shared groups are counted',s.counting,[['full','Fully: each shared group adds 1 to the pair'],
              ['fractional','Fractionally: a group of n gives each of its pairs 1/(n−1)']])
            +pick('network-name','Its name, shown as the label, is in',d.name,true)
            +(d.name?radios('network-no-id','A member with its column empty',s.noIdentifier,[['name','Joined by its name'],['leave-out','Left out']]):''))
        +radios('network-gives','This step gives',d.gives,[['nodes','The nodes: degree, strength, connected group and position'],['links','The links: source, target and weight']])
        +(d.gives==='nodes'?radios('network-layout','Positions for the Network figure',s.layout,[['force','Laid out by forces from a seed'],['none','None: the nodes are only counted']])
          +(s.layout==='force'?`<div class="field"><label class="field-label" for="network-seed">Seed of the layout</label>`
            +`<input id="network-seed" type="number" min="0" max="4294967295" step="1" value="${s.seed}"></div>`:''):'');
      const ready=d.shape==='links'?d.from&&d.to:d.member&&d.group;
      if(!ready)return {settings,message:{tone:'warning',text:shapeSettingsSentence(d)},blocked:true};
      if(!table)return {settings,preview:'<p>Run the workflow once to see the network this makes.</p>'};
      try{
        const made=shapeAsNetwork(table,previewNetworkSettings(d));
        const laidLater=d.gives!=='links'&&keptNetworkSettings(d).layout!=='none';
        return {settings,preview:`<p class="select-preview-count">${esc(made.sentence)}</p>`
          +(laidLater?'<p>The x and y columns are laid out when the workflow runs.</p>':'')
          +dataTableMarkup(d.gives==='links'?made.links:made.nodes,esc,{pageSize:PREVIEW_ROWS})};
      }catch(error){return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};}
    },
    wire:(root,d,redraw)=>{
      const on=(selector:string,fn:(el:HTMLInputElement&HTMLSelectElement)=>void)=>root.querySelectorAll<HTMLInputElement&HTMLSelectElement>(selector)
        .forEach(el=>el.addEventListener('change',()=>{fn(el);redraw();}));
      const column=(key:'from'|'to'|'weight'|'member'|'thenBy'|'group'|'name')=>(el:HTMLSelectElement)=>{if(el.value)d[key]=el.value;else delete d[key];};
      on('input[name="network-shape"]',el=>{d.shape=el.value as Draft['shape'];});
      on('#network-from',column('from'));on('#network-to',column('to'));on('#network-weight',column('weight'));
      on('#network-member',column('member'));on('#network-then-by',column('thenBy'));on('#network-group',column('group'));on('#network-name',column('name'));
      on('#network-directed',el=>{if(el.checked)d.directed=true;else delete d.directed;});
      on('input[name="network-counting"]',el=>{d.counting=el.value as Draft['counting'];});
      on('input[name="network-no-id"]',el=>{d.noIdentifier=el.value as Draft['noIdentifier'];});
      on('input[name="network-gives"]',el=>{d.gives=el.value as Draft['gives'];});
      on('input[name="network-layout"]',el=>{d.layout=el.value as Draft['layout'];});
      on('#network-seed',el=>{d.seed=Number(el.value);});
    },
    apply:d=>{k.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='shape_table_as_network')return;
      const kept=keptNetworkSettings(d);
      t.params={label:t.params.label,...kept};});},
  },esc);
}

export const shapeInspector:OwnInspector<'shape_table_as_network'>={
  markup:(n,kit)=>{const k=kit as StepKit;
    return kit.section('Label',kit.name('network-shape-label',n.params.label||k.title('shape_table_as_network')))
      +kit.section('Inputs',kit.inputs(n,{records:'A table whose rows are links, or members of groups'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(shapeSettingsSentence(n.params))}</p>`+configure)
      +kit.section('Result',result(k,n.id,'Not run yet.'));},
  wire:(n,kit,root)=>{const k=kit as StepKit;root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=k.workflow().nodes.find(x=>x.id===n.id);if(node?.type==='shape_table_as_network')openShapeConfig(k,node as WorkflowNode<'shape_table_as_network'>);});},
};

/** NETWORK'S SETTINGS IN ONE SENTENCE: what it draws, and where its note goes in the write-up. */
export function networkSettingsSentence(p:{section?:string;form?:NetworkForm}):string{
  return (p.form==='matrix'?'Draws an adjacency matrix: a cell for each link, the nodes in order of connected group, then degree. '
      :p.form==='arc'?'Draws an arc diagram: the nodes along a line in order of connected group, then degree, each link an arc. '
      :'Draws each node where the nodes table places it, sized by its degree, and each link between the nodes it names. ')
    +(inWriteUp(p)?`Its note goes in the write-up under ${figureSection(p,'network_output')}.`
      :'It is left out of the write-up, and still drawn in the Results tab.');
}

/** NETWORK'S CONFIGURE… (the practitioner, 2026-12-07: "Build the configure dialog for network"): where its note goes in
 *  the write-up, as Chart, Table and Map choose it, previewed with the still picture the Notes and a gallery show. */
function openNetworkConfig(k:NetworkKit,node:WorkflowNode<'network_output'>){
  const esc=k.esc,name=node.params.label||k.title('network_output');
  const ran=k.result()?.outputs?.find(o=>o.nodeId===node.id) as unknown as {kind?:string;graph?:NetworkFigure}|undefined;
  const graph=ran?.kind==='network'?ran.graph:undefined;
  type Draft={section?:string;form?:NetworkForm};
  openConfigDialog<Draft>({id:'network-config',widget:k.title('network_output'),step:name,
    draft:{...(node.params.section?{section:node.params.section}:{}),...(node.params.form?{form:node.params.form}:{})},
    sections:d=>({settings:`<fieldset class="field"><legend class="field-label">Drawn as</legend>`
        +NETWORK_FORMS.map(f=>`<label class="radio-row"><input type="radio" name="network-form" value="${f.form}"${f.form===(d.form??'node-link')?' checked':''}> ${esc(f.label)}</label>`).join('')
        +'</fieldset>'
        +k.writeUpSelect({...node,params:{...node.params,section:d.section}} as WorkflowNode),
      preview:graph?'<div id="network-config-preview" class="network-config-preview"><p class="muted">Drawing the network\u2026</p></div>'
        +'<p class="muted">The last run, drawn as chosen above. Apply keeps it; nothing is run again.</p>'
        :'<p>Run the workflow once to see the network.</p>'}),
    wire:(root,d,redraw)=>{
      root.querySelector<HTMLSelectElement>('#output-section')?.addEventListener('change',e=>{
        const chosen=(e.target as HTMLSelectElement).value as FigureSection|'none';
        if(chosen===DEFAULT_FIGURE_SECTIONS.network_output)delete d.section;else d.section=chosen;});
      root.querySelectorAll<HTMLInputElement>('input[name="network-form"]').forEach(el=>el.addEventListener('change',()=>{
        if(el.value==='node-link')delete d.form;else d.form=el.value as NetworkForm;redraw();}));
      const host=root.querySelector<HTMLElement>('#network-config-preview');
      // A placed network needs x and y; a matrix and an arc diagram do not, and a nodes table without them is drawn so.
      const unplaced=graph?unplacedReason(graph.tables?.nodes?.keys??[],d.form):undefined;
      if(host&&unplaced){host.textContent=unplaced;return;}
      if(host&&graph)void networkVegaSvg(graph,{title:name,form:d.form??'node-link'})
        .then(svg=>{if(host.isConnected)host.innerHTML=svg;},e=>{if(host.isConnected)host.textContent=`The preview could not be drawn: ${e instanceof Error?e.message:String(e)}`;});
    },
    apply:d=>{k.keep(w=>{const t=w.nodes.find(x=>x.id===node.id);if(t?.type!=='network_output')return;
      if(d.section)t.params.section=d.section;else delete t.params.section;
      if(d.form)t.params.form=d.form;else delete t.params.form;});},
  },esc);
}

export const networkFigureInspector:OwnInspector<'network_output'>={
  markup:(n,kit)=>{const k=kit as StepKit;
    return kit.section('Label',kit.name('network-label',n.params.label||k.title('network_output')))
      +kit.section('Inputs',kit.inputs(n,{nodes:'Shape as a network, giving the nodes',links:'Shape as a network, giving the links'}))
      +kit.section('Settings',`<p id="network-settings-sentence" class="standard-sentence">${kit.esc(networkSettingsSentence(n.params))}</p>`+configure)
      +kit.section('Result',result(k,n.id,'Not run yet.'));},
  wire:(n,kit,root)=>{const k=kit as NetworkKit;root.querySelector('#configure-step')?.addEventListener('click',()=>{
    const node=k.workflow().nodes.find(x=>x.id===n.id);if(node?.type==='network_output')openNetworkConfig(k,node as WorkflowNode<'network_output'>);});},
};
