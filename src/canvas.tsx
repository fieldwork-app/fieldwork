import type {Node,NodeProps,Edge,Connection} from '@xyflow/react';
import type {Workflow,WorkflowNode,NodeDefinition,NodeType} from './types.js';
import {PORT_ROLES,portBase,portRows,MORE_HANDLE} from './port-names.js';
import {readyToFit,FIT_PADDING} from './canvas-fit.js';
import {symbolOf,symbolShapes,sourceSymbol,SYMBOL_WORDS,type PortSymbol} from './port-symbols.js';

/** ESCAPE DISMISSES A TIP (ui-5, WCAG 1.4.13): every description or output tip showing, on a hovered or focused step or
 *  library tile, is hidden until the pointer or focus leaves the element showing it. Registered once for the page. */
if(typeof document!=='undefined'&&!(globalThis as {__tipEscape?:boolean}).__tipEscape){
  (globalThis as {__tipEscape?:boolean}).__tipEscape=true;
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const showing=[...document.querySelectorAll<HTMLElement>('.node:hover,.palette-node:hover,.palette-node:focus-visible,.react-flow__handle.node-output:hover')];
    const focused=document.activeElement?.closest('.react-flow__node')?.querySelector<HTMLElement>(':scope>.node');
    if(focused)showing.push(focused);
    const fresh=showing.filter(el=>!el.hasAttribute('data-tip-dismissed'));
    // ONE ESCAPE, ONE THING: dismissing a tip is all it does, so the step keeps its focus and its selection.
    if(fresh.length)event.stopPropagation();
    for(const el of fresh){
      el.setAttribute('data-tip-dismissed','');
      const host=el.closest('.react-flow__node')??el;
      const clear=()=>{el.removeAttribute('data-tip-dismissed');host.removeEventListener('pointerleave',clear);host.removeEventListener('focusout',clear);};
      host.addEventListener('pointerleave',clear);host.addEventListener('focusout',clear);
    }
  },true);
}

export interface NodeDescription extends Record<string,unknown> {definition:NodeDefinition;
  /** The node found something at the run. Separate from `alert`, which is the text on the badge:
   *  closing the badge takes the text away and must not take away the signal that there is
   *  something to look at. */
  flagged?:boolean;
  /** What arrives at each connected port: the port, the kind the source sends, and the source's name. */
  inputsIn?:InputIn[];
  /** Whether the step can take another input, so the blank port is drawn; and what it takes, in words. */
  canAdd?:boolean;takes?:string;type:NodeType;label:string;subtitle:string;
  /** What the subtitle could not hold, for the hover box: every column of a table of many (2026-12-04). */
  more?:string;detail:string;status?:string;glow?:boolean;alert?:string;
  /** What a gallery takes from this step, while the project is writing towards one (experiment 244). */
  gallery?:string;
  /** How many sections of the story map this step is, while the project is writing towards one (experiment 251). */
  story?:string}
export interface InputIn {port:string;kind:string;from:string}
type OperationFlowNode=Node<NodeDescription,'operation'>;
export interface CanvasAPI {update:(graph:Workflow,selection:string|null|undefined,statuses?:Record<string,string>)=>void;fit:()=>void;zoomIn:()=>void;zoomOut:()=>void;setBusy:(busy:boolean)=>void;
  /** The part of the canvas on screen, in canvas units, or null before it is laid out. */
  visibleArea:()=>{x:number;y:number;width:number;height:number}|null;
  /** Scrolls the canvas, at its zoom, to bring a node into the middle of the view. */
  reveal:(id:string)=>void;
  /** Centres a node and zooms to at least 100%, so a step the run stopped at can be read beside its message. */
  focus:(id:string)=>void}
export interface CanvasCallbacks {selectEdge:(id:string)=>void;ready:(api:CanvasAPI)=>void;describe:(node:WorkflowNode,status?:string)=>NodeDescription;select:(id:string)=>void;clear:()=>void;move:(id:string,position:{x:number;y:number})=>void;connect:(connection:Connection)=>void;valid:(connection:Connection|Edge)=>boolean;remove:(ids:string[])=>void;removeEdges:(ids:string[])=>void;zoom:(zoom:number)=>void}
import {useState, useEffect, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {ReactFlow, ReactFlowProvider, Background, Handle, Position, useNodesState, useEdgesState, useReactFlow, useUpdateNodeInternals, useNodesInitialized} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '../flow.css';
/** A KIND'S SYMBOL (port-symbols.ts), drawn in the text colour; the name beside it carries the meaning. */
const Symbol=({symbol}:{symbol:PortSymbol})=><svg className="port-symbol" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" dangerouslySetInnerHTML={{__html:symbolShapes(symbol)}}/>;
function OperationNode({id,data,selected}:NodeProps<OperationFlowNode>) {
  const t=data.definition;
  const role=t.group==='Sources'?'input':t.group==='Outputs'?'output':'processing';
  // ONE MODEL FOR EVERY WIDGET (0.204.0; settled 2026-10-15 for the Map, experiment 116 for the rest, restated by the
  // practitioner 2026-11-27): the connected inputs, each a row with its kind's symbol and the source's name, and one blank
  // port while the step can take more. A drop on the blank port is bound by what arrives, and asks only when more than
  // one input fits. The declared ports stay underneath: saved workflows, receipts and port contracts are written in them.
  const inputsIn=(data.inputsIn as InputIn[]|undefined)??[];
  const type=data.type as NodeType;
  const roleOf=(port:string)=>PORT_ROLES[type]?.[port]??PORT_ROLES[type]?.[portBase(port)];
  const addLabel=type==='map_output'?'+ Add a layer':'+ Add an input';
  const outputSymbol=t.output?symbolOf(t.output):undefined;
  // THE OUTPUT NAMED BY WHAT IT CARRIES: Sample a raster gives points at points and areas over areas.
  const outputLabel=outputSymbol?SYMBOL_WORDS[outputSymbol]:'';
  const updateInternals=useUpdateNodeInternals();
  // Handle positions are cached by React Flow, so whatever changes which handles are drawn invalidates them, or a freshly
  // drawn port is a drop target the library does not know the position of.
  useEffect(()=>{updateInternals(id);},[id,JSON.stringify(inputsIn),data.canAdd,updateInternals]);
  // REACT FLOW'S CORNER LINK IS HIDDEN (`hideAttribution` on the canvas below): one Tab from a node reached it with a faint focus ring,
  // and Enter left Fieldwork for reactflow.dev (the practitioner, 2026-11-16). It is credited in Help instead; MIT asks
  // for no attribution on screen.
  // A PORT IS A POINTER'S DROP TARGET, hidden from assistive technology (aria-hidden on each Handle): connecting by
  // keyboard or screen reader is the Inspector's list for each input (the Section 508 audit, 2026-11-16).
  return <div data-node-role={role} className={`node ${t.color} ${selected?'selected':''} ${data.status==='running'?'running':''} ${data.status==='failed'?'failed':''} ${data.glow?'just-finished':''} ${data.flagged??data.alert?'alerting':''}`}>
    <div className="node-heading">{sourceSymbol(type)?<span className="node-icon"><Symbol symbol={sourceSymbol(type)!}/></span>:<span className="node-icon">{t.icon}</span>}<div><strong>{data.label}</strong><span className="node-id">{t.group}</span></div>{data.gallery&&<span className="node-gallery" data-gallery-mark title={data.gallery} aria-label={data.gallery}>Gallery</span>}{data.story&&<span className="node-gallery" data-story-mark title={data.story} aria-label={data.story}>Story</span>}</div>
    {/* THE WIDGET'S OWN DESCRIPTION, THE SAME ON EVERY NODE OF ITS KIND, IS NOT ON THE CANVAS. From 2026-11-27 it showed
        on the selected node only; selected, a node grew by it over the node beneath (Hagelloch's Point data node, 145 to
        236 px on Chromium), and a click meant for that node landed on the selected one. The practitioner, 2026-11-28:
        a node is the same size selected as not. A subtitle that says something about this node stays. */}
    {data.subtitle!==t.description&&<div className="node-subtitle">{data.subtitle}</div>}
    {/* ON HOVER INSTEAD (the practitioner, 2026-11-28: "Description can also be on hover"), over the canvas and not in
        the node's height, at 14 px: the browser's own title box draws smaller system text. */}
    <div className="hover-description" aria-hidden="true">{t.description}{data.more&&<span className="hover-more">{data.more}</span>}</div>
    {t.inputs.length>0&&<div className="node-ports">
      {/* ONE ROW PER KIND (0.228, port-names.ts `portRows`): two or more inputs of one kind share a row that says how many
          and names them, the whole list in its hover box, in the Inspector and in Manage layers. */}
      {rowsOf(type,inputsIn).map(({handle,items})=>{const {port,kind}=items[0]!,symbol=symbolOf(kind),role=roleOf(port);
        const names=items.map(i=>i.from),many=items.length>1;
        // THE REST, where there are more kinds than rows: how many of each, every name on hover.
        if(handle===MORE_HANDLE){const each=new Map<string,number>();
          for(const i of items){const word=SYMBOL_WORDS[symbolOf(i.kind)];each.set(word,(each.get(word)??0)+1);}
          const said=`${items.length} more: ${[...each].map(([word,n])=>`${n} ${word}`).join(', ')}`;
          return <div className="node-port-row node-more-inputs" key={handle} data-row={handle} title={`${said}. ${names.join(', ')}`}>
            <Handle aria-hidden="true" type="target" position={Position.Left} id={handle} style={{top:'50%'}}/>
            <span className="port-name">{said}</span>
          </div>;}
        return <div className="node-port-row" key={handle} data-row={handle}
          title={`${role?`${role}: `:''}${many?`${items.length} ${SYMBOL_WORDS[symbol]}: ${names.join(', ')}`:`${SYMBOL_WORDS[symbol]} from ${names[0]}`}`}>
          <Handle aria-hidden="true" type="target" position={Position.Left} id={handle} style={{top:'50%'}}/>
          <Symbol symbol={symbol}/>
          <span className="port-name">{role&&<span className="port-role">{role} </span>}{many?`${items.length} ${SYMBOL_WORDS[symbol]}: ${names.join(', ')}`:names[0]}</span>
        </div>;})}
      {!!data.canAdd&&<div className="node-port-row node-add-layer" key="layer" title={`${addLabel.slice(2)}: ${String(data.takes??'')}`}>
        <Handle aria-hidden="true" type="target" position={Position.Left} id="layer" style={{top:'50%'}}/>
        <span>{addLabel}</span>
      </div>}
    </div>}
    {/* ONE OUTPUT CONNECTOR PER NODE, on its right edge, with no row of its own (the practitioner, 2026-11-27: "make
        them one connector per node … I am also able to hover each one and see what shape is coming out. I do that a
        lot."). Hovering shows the kind's symbol and its name. */}
    {t.output&&outputSymbol&&<Handle aria-hidden="true" type="source" position={Position.Right} id="out" className="node-output">
      <span className="node-output-tip"><Symbol symbol={outputSymbol}/>{outputLabel}</span>
    </Handle>}
    {data.alert&&<div className="node-alert" role="alert">
      <span title={data.alert}>⚠ {data.alert}</span>
      {/* Dismissible, because a badge that cannot be closed covers the node it is about and the
          practitioner has already read it. It comes back on the next run: dismissing a FINDING
          permanently would make the canvas quieter and less true, and the detail stays in the
          Inspector either way. */}
      <button type="button" className="node-alert-close" data-dismiss-alert={id}
        aria-label={`Dismiss the alert on ${data.label}`} title="Dismiss until the next run"
        onPointerDown={event=>{event.stopPropagation();}}
        onClick={event=>{event.stopPropagation();}}>×</button>
    </div>}
    <div className="node-bottom"><span>{data.detail}</span><span className="count">{data.status==='done'?'✓ Done':data.status==='running'?'Running…':data.type==='policy'?'N3 · WASM':'●'}</span></div>
  </div>;
}
/** The rows drawn for the inputs connected, in the order the first of each kind arrived. */
function rowsOf(type:NodeType,inputsIn:readonly InputIn[]):{handle:string;items:InputIn[]}[]{
  const handles=portRows(type,inputsIn.map(i=>i.port)),rows=new Map<string,InputIn[]>();
  for(const input of inputsIn){const handle=handles.get(input.port)!;rows.set(handle,[...(rows.get(handle)??[]),input]);}
  return [...rows].map(([handle,items])=>({handle,items}));
}
const nodeTypes={operation:OperationNode};
export function mountCanvas(container:HTMLElement,callbacks:CanvasCallbacks):CanvasAPI{
  const notReady=()=>{throw new Error('Canvas is not mounted yet');};
  const api:CanvasAPI={update:notReady,fit:notReady,zoomIn:notReady,zoomOut:notReady,setBusy:notReady,visibleArea:()=>null,reveal:()=>{},focus:()=>{}};
  function Flow(){
    const [nodes,setNodes,onNodesChange]=useNodesState<OperationFlowNode>([]),[edges,setEdges,onEdgesChange]=useEdgesState<Edge>([]),[busy,setBusy]=useState(false);
    const flow=useReactFlow<OperationFlowNode,Edge>();
    const initialized=useNodesInitialized(),[fitRequest,setFitRequest]=useState(0),fitted=useRef(0);
    // A REVEAL WAITS FOR A FIT (2026-12-10): a node added while an import's fit was still animating was revealed from the
    // viewport as it stood mid-animation, and the reveal's own animation stopped the fit there (168% of a fit from 180%
    // to 104%, the map node under the toolbar). Fits asked for and finished are counted; a reveal asked for between them
    // is kept and run when the last one settles, so it moves from the fitted view.
    const fitsAsked=useRef(0),fitsSettled=useRef(0),revealAfterFit=useRef<string|null>(null);
    useEffect(()=>{
      if(fitRequest===fitted.current||!initialized||!nodes.length||nodes.some(n=>!n.measured?.width||!n.measured?.height))return;
      // Imported nodes enter React state before React Flow measures them.
      // Fit the committed, measured graph rather than the previous empty canvas.
      // A FIT IS FOR THE REQUEST IT WAS SCHEDULED FOR (2026-12-08, Verify on WebKit): an opening workflow's fit still
      // waiting for its frame when an import asked for another cleared the import's request, and React Flow settled the
      // old fit on the first imported node it measured, framing that node alone. Requests are numbered, the frame
      // answers only its own, and it fits only when React Flow's own nodes are the ones drawn and all measured.
      const asked=fitRequest,frame=requestAnimationFrame(()=>{
        // THE WORKFLOW'S OWN NODES, by id, each measured at the size it is drawn (src/canvas-fit.ts).
        const drawnSize=(id:string)=>{const el=container.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(id)}"]`);
          return el?{width:el.offsetWidth,height:el.offsetHeight}:null;};
        if(!readyToFit(flow.getNodes(),nodes,drawnSize))return;
        fitted.current=asked;
        // Settled when its animation ends, or when it would have: a pan during the fit interrupts the animation, and an
        // interrupted one never resolves.
        const settle=()=>{if(fitsSettled.current>=asked)return;fitsSettled.current=asked;
          const id=revealAfterFit.current;if(id&&fitsSettled.current>=fitsAsked.current){revealAfterFit.current=null;api.reveal(id);}};
        // PADDING IS A PERCENTAGE SINCE REACT FLOW 13 (2026-12-16). A bare number is now pixels, so the 0.16 that framed
        // the canvas with a sixth of itself in air became a sixth of ONE PIXEL: every widget flush against the edge.
        // The library's own table converts a legacy padding p to p/(2+2p) of the viewport, and 0.16 is 6.9%.
        void flow.fitView({padding:FIT_PADDING,duration:220}).then(settle);setTimeout(settle,300);
      });
      return ()=>cancelAnimationFrame(frame);
    },[fitRequest,initialized,nodes,flow]);
    useEffect(()=>{
      api.update=(graph,selection,statuses={})=>{
        // Keep React Flow's measured dimensions across status and selection updates.
        // Dropping them during a run can leave an unchanged node hidden until it resizes.
        setNodes(previous=>{const current=new Map(previous.map(n=>[n.id,n]));return graph.nodes.map(n=>({...current.get(n.id),id:n.id,type:'operation',position:{x:n.x,y:n.y},selected:n.id===selection,data:callbacks.describe(n,statuses[n.id])}));});
        // A CONNECTION IS SELECTED BY A CLICK, NOT REMOVED (2026-11-20): a click removed it at once, and on a dense canvas a
        // drag meant to pan took two of DR Congo's connections. Selected, it is drawn darker and thicker; Delete or the
        // Inspector's Remove connection removes it. Its band is 8 px, the line's own width, not 20.
        const chosenEdge=selection?.startsWith('edge:')?selection.slice(5):undefined;
        // EACH CONNECTION TO ITS ROW (portRows), the rows of each node worked out once.
        const rows=new Map<string,Map<string,string>>();
        const handleOf=(e:{to:string;port:string})=>{let r=rows.get(e.to);
          if(!r){r=portRows((graph.nodes.find(n=>n.id===e.to)?.type??'') as NodeType,graph.edges.filter(x=>x.to===e.to).map(x=>x.port));rows.set(e.to,r);}
          return r.get(e.port)??e.port;};
        setEdges(graph.edges.map(e=>({id:e.id,source:e.from,sourceHandle:'out',target:e.to,targetHandle:handleOf(e),type:'default',
          selected:e.id===chosenEdge,style:e.id===chosenEdge?{stroke:'var(--edge-selected)',strokeWidth:4}:{stroke:'var(--edge-stroke)',strokeWidth:2},interactionWidth:8})));
      };
      api.fit=()=>{fitsAsked.current++;setFitRequest(r=>r+1);};api.zoomIn=()=>flow.zoomIn();api.zoomOut=()=>flow.zoomOut();api.setBusy=setBusy;
      // A NEW NODE IS PLACED WHERE IT CAN BE SEEN (2026-11-28): the visible area, so a free place is looked for there first,
      // and a reveal for when there was none.
      api.visibleArea=()=>{const r=container.getBoundingClientRect();if(!r.width||!r.height)return null;
        const a=flow.screenToFlowPosition({x:r.left,y:r.top}),b=flow.screenToFlowPosition({x:r.right,y:r.bottom});
        return {x:a.x,y:a.y,width:b.x-a.x,height:b.y-a.y};};
      // THE WHOLE NODE, not its corner (review of #8): a node placed beside a source near the edge began inside the view and
      // ran 300 px out of it, and a check of its top left did not scroll. Measured once drawn; scrolled, at the zoom as it
      // is, only where some of it is out of view.
      api.reveal=id=>{if(fitsSettled.current<fitsAsked.current){revealAfterFit.current=id;return;}let tries=0;const go=()=>{const n=flow.getNode(id);
        if(!n?.measured?.width){if(++tries<10)requestAnimationFrame(go);return;}
        const w=n.measured.width,h=n.measured.height??0,view=api.visibleArea();
        if(!view)return;
        // AS LITTLE AS BRINGS IT IN (2026-11-28): centring the new node moved the rest of the canvas half a screen for a
        // node a few pixels over the edge, and the steps beside it went out of view. Each axis moves only by what is
        // over, with a margin; a node wider or taller than the view is aligned to its top left.
        const m=24,shift=(at:number,size:number,start:number,span:number)=>
          size+2*m>span?start+m-at:at<start+m?start+m-at:at+size>start+span-m?start+span-m-(at+size):0;
        const dx=shift(n.position.x,w,view.x,view.width),dy=shift(n.position.y,h,view.y,view.height);
        if(!dx&&!dy)return;
        const vp=flow.getViewport();
        void flow.setViewport({x:vp.x+dx*vp.zoom,y:vp.y+dy*vp.zoom,zoom:vp.zoom},{duration:200});};
        requestAnimationFrame(go);};
      // THE STEP A RUN STOPPED AT, IN VIEW AND READABLE (the practitioner, 2026-12-12: "when workflow stops at a node the
      // canvas should zoom to the node at least 100% and center it so the user knows which widget is affected and reads
      // the toast with it in view"). On a large workflow fitted to the screen the red halo was off screen or too small to
      // read. A zoom above 100% is kept; below, it becomes 100%. Waits for a fit under way, as reveal does.
      api.focus=id=>{let tries=0;const go=()=>{if(fitsSettled.current<fitsAsked.current){if(++tries<30)requestAnimationFrame(go);return;}
        const n=flow.getNode(id);
        if(!n?.measured?.width){if(++tries<30)requestAnimationFrame(go);return;}
        const zoom=Math.max(1,flow.getViewport().zoom);
        const centre=(m:{width?:number;height?:number},duration:number)=>flow.setCenter(n.position.x+(m.width??0)/2,n.position.y+(m.height??0)/2,{zoom,duration});
        // CENTRED AGAIN IF THE STEP GROWS (0.228, 2026-12-13): the stop's message is drawn on the step after the move
        // begins, and the step centred at its old height sat 8 px low (tests/a-stopped-step-is-brought-into-view, two
        // runs in three). Watched for a few frames after the move; each change of size centres it again.
        let size={...n.measured};
        void centre(size,250).then(()=>{let frames=0;const settle=()=>{const now=flow.getNode(id)?.measured;
          if(now?.width&&(now.width!==size.width||now.height!==size.height)){size={...now};void centre(size,0);}
          if(++frames<20)requestAnimationFrame(settle);};requestAnimationFrame(settle);});};
        requestAnimationFrame(go);};
      callbacks.ready(api);
    },[]);
    return <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
      onNodeClick={(_,n)=>callbacks.select(n.id)}
      onFocusCapture={e=>{
        // FOCUS SELECTS, BY KEYBOARD: a widget reached by Tab becomes the selected one, so the Inspector follows the
        // keyboard and the arrow keys move what has the focus (the Section 508 audit, 2026-11-16).
        const el=e.target as HTMLElement;const id=el.classList?.contains('react-flow__node')?el.getAttribute('data-id'):null;
        if(id&&el.matches(':focus-visible')&&!el.classList.contains('selected'))callbacks.select(id);}} onPaneClick={e=>{const id=edgeAt(e.clientX,e.clientY);if(id)callbacks.selectEdge(id);else callbacks.clear();}}
      onNodeDragStop={(_,n)=>callbacks.move(n.id,n.position)} onConnect={c=>callbacks.connect(c)} isValidConnection={callbacks.valid}
      onNodesDelete={ns=>callbacks.remove(ns.map(n=>n.id))} onEdgesDelete={es=>callbacks.removeEdges(es.map(e=>e.id))}
      onEdgeClick={(_,e)=>callbacks.selectEdge(e.id)} onMove={(_,v)=>callbacks.zoom(v.zoom)}
      proOptions={{hideAttribution:true}} nodesDraggable={!busy} nodesConnectable={!busy} deleteKeyCode={busy?null:['Backspace','Delete']} minZoom={.3} maxZoom={1.8}
      connectionLineStyle={{stroke:'var(--edge-drawing)',strokeWidth:2}} fitViewOptions={{padding:FIT_PADDING}}
      // THE CANVAS KEEPS ITS OWN COLOURS. React Flow 13 follows the system colour mode unless told not to, so a
      // practitioner whose machine is in dark mode would get a dark canvas under Fieldwork's own theme, which the
      // application never asked for and the Theme control does not know about. Opted out until the two are one choice.
      forceColorMode="light">
      <Background gap={18} size={1}/>
    </ReactFlow>;
  }
  /** THE CONNECTION UNDER A CLICK ON THE CANVAS (gate 230, 2026-11-20). xyflow marks every connection `nopan`, so a drag
   *  begun on one never panned: the canvas stood still under the pointer. Connections now take no pointer events, a drag
   *  anywhere pans, and a click asks the browser which connection, if any, is under it. */
  function edgeAt(x:number,y:number):string|undefined{
    // The browser's own hit test, with connections taking the pointer for this one question: the same in every engine.
    container.classList.add('edges-hit');
    try{const g=document.elementFromPoint(x,y)?.closest('.react-flow__edge');
      return g?.getAttribute('data-id')??g?.getAttribute('data-testid')?.replace('rf__edge-','')??undefined;}
    finally{container.classList.remove('edges-hit');}
  }
  createRoot(container).render(<ReactFlowProvider><Flow/></ReactFlowProvider>);
  return api;
}
