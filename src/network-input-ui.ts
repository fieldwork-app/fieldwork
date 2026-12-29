/** STREET NETWORK, ON THE STANDARD (experiment 186), 2026-11-23: off the old catchment panel. Name, Inputs, Settings in
 *  one sentence and Configure…, Result with the network held. Every setting is in the dialog, and since 2026-12-03 so is
 *  getting the network -- a download, an extract, a file -- under its own heading; what it gets is kept on Apply. */
import {sizeWords} from './pbf-thin.js';
import type {Boundary,Workflow,WorkflowNode} from './types.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {openConfigDialog} from './config-dialog.js';
import {downloadLimits,NETWORK_NODE_LIMIT_MAX,NETWORK_MEASURED_NODES,JSON_EDITOR_ELEMENT_LIMIT,offersJsonEditor,
  defaultTravelMode,validateCatchmentNode,type Network,type NetworkTravelMode} from './catchments.js';
import {networkDownloadStatus} from './network-throttle.js';
import {payloadStoreKind,payloadBytes} from './payload-store.js';
import {extractsFor,extractPage,EXTRACT_CATALOGUE_TAKEN} from './extract-catalogue.js';
import {networkMeasures,measuresSentence} from './network-measures.js';
import {networkPreviewSvg,networkPreviewCaption,networkCoverage,PREVIEW_SCALE_NOTE} from './network-preview.js';
import {downloadOSMInTiles} from './network-tiles.js';
import {importNetwork,type OverpassStatus} from './street-network.js';
import {errorMessage} from './guards.js';

type Params=WorkflowNode<'network_input'>['params'];
type Method='file'|'osm'|'extract'|'overture'|'detections'|'lines';

export interface NetworkKit extends StepKit {
  /** The study area connected, and the published boundary it is, where one is. */
  area:(nodeId:string)=>{boundary:Boundary;boundaryID?:string}|undefined;
  /** Keeps a network on this device by its digest; null where it cannot. */
  keepNetwork:(network:Network)=>Promise<string|null>;
  /** A change that must reach storage: false where it was refused. */
  saved:(edit:(w:Workflow)=>void)=>boolean;
  say:(message:string,failure?:boolean)=>void;
  /** The network the last run built on this step, where it built one: a network from a line layer is not saved on the
   *  step, so this is the only place its Result can be read from. */
  built:(nodeId:string)=>Network|undefined;
}

/** A download in progress, the last failure and the last endpoint check, kept across Inspector redraws. Not fetched on
 *  render: every check is a request to a donated service. */
let downloadError:string|null=null,downloadPhase:string|null=null,downloading=false,actFailure:string|null=null;
let endpointStatuses:OverpassStatus[]|null=null,endpointsCheckedAt:string|null=null;
let reading=false,readPhase:string|null=null;
const DETECTIONS_PAGE='https://github.com/microsoft/RoadDetections';

const methodOf=(p:Params):Method=>p.inputMethod==='osm'||p.inputMethod==='extract'||p.inputMethod==='overture'||p.inputMethod==='detections'||p.inputMethod==='lines'?p.inputMethod:'file';
const modeOf=(p:Params,boundaryID?:string):NetworkTravelMode=>p.travelMode??defaultTravelMode(boundaryID);
const mb=(bytes:number)=>(bytes/1e6).toFixed(1);
const nodeIn=(w:Workflow,id:string)=>{const n=w.nodes.find(x=>x.id===id);return n?.type==='network_input'?n as WorkflowNode<'network_input'>:undefined;};
const MODE_WORDS:Record<NetworkTravelMode,string>={walking:'walking',driving:'driving'};

export function networkSentence(p:Params,boundaryID?:string):string{
  const m=methodOf(p),margin=(p.marginM??250).toLocaleString('en');
  if(m==='osm')return `A street network for ${MODE_WORDS[modeOf(p,boundaryID)]}, downloaded from OpenStreetMap for the study area and `
    +`${margin} m around it, up to ${(p.maxNodes??50000).toLocaleString('en')} junctions.`;
  if(m==='extract')return `A street network for ${MODE_WORDS[modeOf(p,boundaryID)]}, read from a published OpenStreetMap extract `
    +`and clipped to the study area and ${margin} m around it.`;
  if(m==='overture')return `A street network for ${MODE_WORDS[modeOf(p,boundaryID)]}, read from Overture Maps transportation for the study area `
    +`and ${margin} m around it.`;
  if(m==='detections')return 'A street network of the roads Microsoft detected in satellite imagery, read from its file on this device and clipped '
    +`to the study area and ${margin} m around it.`;
  if(m==='lines')return 'A network built from the connected line layer when the workflow runs, its lines joined where their vertices coincide.';
  return 'A street network read from a GraphML or JSON file.';
}

/** The picture, its measurement, and the sentence saying the network did not reach the ground asked for, where it did not. */
function preview(data:Network,boundary:Boundary|undefined,esc:(s:string)=>string):string{
  if(!data.nodes.length)return '';
  const coverage=networkCoverage(data,boundary),short=coverage.boundaryCovered!==null&&coverage.boundaryCovered<0.999;
  return `<div class="network-preview-frame">${networkPreviewSvg(data,boundary)}</div>`
    +`<p class="muted">${esc(networkPreviewCaption(coverage))}</p>`
    +(boundary?`<p class="${short?'notice':'muted'}">${esc(PREVIEW_SCALE_NOTE(coverage))}</p>`:'');
}

/** WHAT GETS THE NETWORK, in Configure… under its own heading (the practitioner, 2026-12-03: "Street network widget
 *  Inspector panel still has lots of config items on the panel itself, not on the config dialog"). Built from the draft,
 *  so a download uses the margin and limit shown beside it. What it fetches or reads waits in the dialog; Apply keeps it. */
function acquisition(d:NetworkDraft,data:Network,k:NetworkKit,area:ReturnType<NetworkKit['area']>):string{
  const esc=k.esc,limits=downloadLimits(Number(d.maxNodes)),m=d.inputMethod;
  const ready=d.acquired?`<p class="standard-result" data-network-acquired>${esc(`${d.acquired.nodes.toLocaleString('en')} junctions and `
    +`${d.acquired.edges.toLocaleString('en')} directed streets ${d.acquired.how}. Apply keeps them on this step.`)}</p>`:'';
  const failed=actFailure?`<p class="notice" role="alert" id="network-act-failure">${esc(actFailure)}</p>`:'';
  if(m==='osm')return (payloadStoreKind()==='indexeddb'?'':'<p class="notice" id="network-store-warning">Saved data is in the small store on this device, about 5 MB in all, so a street network will be refused. Export the workflow to keep one.</p>')
    +`<div class="inspector-actions"><button class="button primary" id="download-network"${downloading?' disabled':''}>${esc(downloading?downloadPhase??'Downloading bounded OSM network…':'Download OSM network')}</button>`
    +`<button class="button" id="stop-network-download"${downloading?'':' hidden'}>Stop</button></div>`
    +'<p id="network-download-status" role="status"></p>'
    +'<p class="muted">Sends the study area\'s bounds to overpass-api.de, which is asked to count first, so too large an area is refused before anything is sent. One request at a time, at least 60 seconds apart.</p>'
    +'<div class="field"><button class="button" id="check-endpoints">Check endpoint status</button><div id="endpoint-status"></div></div>'+ready;
  if(m==='extract'){
    const regions=area?extractsFor(area.boundary):[];
    return '<div class="field"><label class="field-label" for="network-extract">Published .osm.pbf extract, or one per country for an area across a border</label>'
      +'<input id="network-extract" type="file" multiple accept=".pbf,.osm.pbf,application/octet-stream"></div>'
      +'<p id="network-extract-status" class="muted" role="status"></p>'+failed
      // THE QUERY IS THE APP'S, THE FETCH IS THE BROWSER'S: Geofabrik sends no CORS header, so the links hand over the URL.
      +(!area?'':!regions.length?'<p class="muted">No catalogued extract covers this area.</p>'
        :'<p class="field-label">No extract yet? Find one covering this area</p><div class="extract-links">'
          +regions.map(r=>`<a class="button" data-extract-page href="${esc(extractPage(r))}" target="_blank" rel="noopener noreferrer">${esc(r.name)} ↗</a>`).join('')
          +`</div><small>${esc(`Each opens the region's page at ${new URL(regions[0]!.pbf).host}; download the .osm.pbf it lists there, which this application cannot fetch. `
            +`Catalogue of ${EXTRACT_CATALOGUE_TAKEN}; ODbL. A country is typically hundreds of megabytes. Choose the file above once it has landed.`)}</small>`)+ready;
  }
  if(m==='lines')return '<p class="muted">Connect a Line layer to this step\'s lines input. The network is built from it each time the workflow runs.</p>';
  if(m==='overture')return `<div class="inspector-actions"><button class="button primary" id="read-overture"${reading?' disabled':''}>${esc(reading?readPhase??'Reading…':'Read Overture roads')}</button></div>`
    +`<p id="network-overture-status" role="status">${esc(reading?readPhase??'':'')}</p>`+failed
    +'<p class="muted">Reads only the parts of Overture\'s road files that cover the study area. Its roads are mostly OpenStreetMap\'s; the network names its sources.</p>'+ready;
  if(m==='detections')return '<div class="field"><label class="field-label" for="network-detections">Microsoft road detections, the region\'s .zip or the .tsv inside</label>'
    +'<input id="network-detections" type="file" accept=".zip,.tsv,application/zip,text/tab-separated-values"></div>'
    +'<p id="network-detections-status" class="muted" role="status"></p>'+failed
    +`<p class="field-label">No file yet?</p><div class="extract-links"><a class="button" href="${esc(DETECTIONS_PAGE)}" target="_blank" rel="noopener noreferrer">Microsoft's road detections ↗</a></div>`
    +'<small>Lists a file per region of the world; download the one covering the study area, which this application cannot fetch. Middle Africa is 112 MB. ODbL. Choose the file above once it has landed; it is read where it sits.</small>'+ready;
  return '<div class="field"><label class="field-label" for="network-upload">GraphML or JSON file</label>'
    +'<input id="network-upload" type="file" accept=".json,.graphml,application/json,application/xml">'
    +`<small>${esc(`GraphML (directed, its CRS EPSG:4326), raw Overpass JSON, or a network this application saved; others up to ${mb(limits.maxBytes)} MB. A file keeps its own extent.`)}</small></div>`
    +failed+ready
    +(!data.nodes.length?'':!offersJsonEditor(data)
      ?`<p class="muted">${esc(`Too large to edit here: ${(data.nodes.length+data.edges.length).toLocaleString('en')} junctions and streets against ${JSON_EDITOR_ELEMENT_LIMIT.toLocaleString('en')}. Export the workflow to work on the graph.`)}</p>`
      :`<details><summary>Edit the network JSON</summary><label class="field-label" for="network-json">Nodes, edges and source</label>`
        +`<textarea id="network-json" rows="10">${esc(JSON.stringify(data,null,2))}</textarea>`
        +'<button class="button" id="save-network">Use these edits</button>'
        +'<p class="muted">Directed edges need from, to and lengthM in metres.</p></details>');
}

function paintEndpoints(root:ParentNode,esc:(s:string)=>string){
  const box=root.querySelector<HTMLElement>('#endpoint-status');if(!box)return;
  if(!endpointStatuses){box.innerHTML='';return;}
  box.innerHTML=endpointStatuses.map(s=>{
    const host=s.url.replace(/^https?:\/\//,'').replace(/\/api.*$/,'');
    const state=!s.reachable?`not answering: ${s.error||'no reply'}`
      :s.slotsAvailable===undefined?'answering; it did not say how busy it is'
      :s.slotsAvailable>0?`${s.slotsAvailable} of ${s.rateLimit??s.slotsAvailable} slots free now`
      :`busy${typeof s.waitSeconds==='number'?`, next slot in ${s.waitSeconds} s`:''}`;
    return `<p><strong>${esc(s.operator)}</strong> · ${esc(state)}${esc(s.runningQueries?`, ${s.runningQueries} running`:'')}`
      +`<br><span class="muted">${esc(host)}</span></p>`;
  }).join('')+`<p class="muted">${esc(`Checked ${endpointsCheckedAt??''}. Each answer is that instance's own.`)}</p>`;
}

/** THE DOWNLOAD BUTTON AND ITS LINE, each second: what the service allows now, and why not where it does not. */
export function networkDownloadTick(busy:boolean,root:ParentNode=document):void{
  const button=root.querySelector<HTMLButtonElement>('#download-network'),line=root.querySelector<HTMLElement>('#network-download-status');
  if(!button||!line)return;
  const state=networkDownloadStatus();
  button.disabled=busy||state.inFlight||state.waitSeconds>0;
  if(downloading)button.disabled=true;
  line.textContent=state.inFlight?(downloadPhase??'One OSM request is in progress.')
    :downloadError?downloadError+(state.waitSeconds?` Next attempt available in ${state.waitSeconds} seconds.`:'')
    :state.waitSeconds?`Next OSM download available in ${state.waitSeconds} seconds. Saved graphs are available offline.`
    :'Ready for one bounded OSM request; no automatic refresh.';
}

interface NetworkDraft {inputMethod:Method;travelMode:NetworkTravelMode;marginM:string;pauseSeconds:string;maxNodes:string;
  /** A network fetched or read in the dialog, kept on this device by digest and waiting for Apply. The network itself is
   *  held beside the draft, since the draft is compared as text on every close. */
  acquired?:{digest:string;nodes:number;edges:number;how:string}}

function linesResult(built:Network|undefined,boundary:Boundary|undefined,esc:(s:string)=>string):string{
  if(!built?.nodes.length)return '<p class="standard-result">Built from the connected line layer each time the workflow runs.</p>';
  return `<p class="standard-result">${esc(`${built.nodes.length.toLocaleString('en')} junctions and ${built.edges.length.toLocaleString('en')} directed streets, built from the connected line layer in the last run.`)}</p>`
    +`<p class="standard-result" data-network-measures>${esc(measuresSentence(networkMeasures(built)))}</p>`
    +preview(built,boundary,esc)+`<p class="muted">${esc(built.source)}</p>`;
}

export const networkInspector:OwnInspector<'network_input'>={
  markup:(n,kit)=>{const k=kit as NetworkKit,p=n.params,esc=kit.esc,area=k.area(n.id),why=k.unfinished(n.id);
    const held=p.data.provenance as Record<string,unknown>|undefined;
    return kit.section('Label',kit.name('network-label',p.label||k.title('network_input')))
      +kit.section('Inputs',kit.inputs(n,{area:'Study area',lines:'Line layer'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(networkSentence(p,area?.boundaryID))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>')
      +kit.section('Result',(why?`<p class="standard-result standard-result-warning">${esc(`The last run could not use this network: ${why}`)}</p>`:'')
        // BUILT WHEN THE WORKFLOW RUNS, from the line layer, and not saved on the step (PR #23's review, 2026-12-06): the
        // Result read "No network yet." after every run, because it looked only at what the step holds.
        +(p.inputMethod==='lines'?linesResult(k.built(n.id),area?.boundary,esc)
          :p.data.nodes.length
          ?`<p class="standard-result">${esc(`${p.data.nodes.length.toLocaleString('en')} junctions and ${p.data.edges.length.toLocaleString('en')} directed streets, saved on this step.`)}</p>`
            +`<p class="standard-result" data-network-measures>${esc(measuresSentence(networkMeasures(p.data)))}</p>`
            +preview(p.data,area?.boundary,esc)
            +`<p class="muted">${esc(p.data.source)}</p>`
            +(held?.travelMode&&held.provider!=='Microsoft'?`<p class="muted">${esc(`${held.provider==='Overture Maps Foundation'?'Read':'Downloaded'} for ${String(held.travelMode)}.`)}</p>`:'')
            +(held?`<p class="muted">${esc(held.fromCache
              ?`Served from this device's cache, first retrieved ${String(held.retrievedAt??'at an unrecorded time')}.`
              :held.retrievedAt||!held.importedAt?`${String(held.attribution??'OpenStreetMap contributors')}, retrieved ${String(held.retrievedAt??'at an unrecorded time')}.`
              :held.attribution?`${String(held.attribution)}, read ${String(held.importedAt)}.`
              :`Read from ${String(held.filename??'a file')}, ${String(held.importedAt)}.`)}</p>`:'')
            +'<div class="inspector-actions"><button class="button" id="save-network-file">Save the network to this device</button></div>'
          :'<p class="standard-result">No network yet.</p>'));},
  wire:(n,kit,root)=>{const k=kit as NetworkKit;
    root.querySelector('#save-network-file')?.addEventListener('click',async()=>{
      const node=nodeIn(kit.workflow(),n.id);if(!node?.params.data.nodes.length)return;
      const {saveNetworkFile}=await import('./network-file.js');
      saveNetworkFile(node.params.label||k.title('network_input'),node.params.data);});
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=nodeIn(kit.workflow(),n.id);if(!node)return;const p=node.params,area=k.area(n.id),boundaryID=area?.boundaryID;
      const fallback=defaultTravelMode(boundaryID);
      let pending:Network|undefined,stop:AbortController|undefined,closed=false,busyWith:string|null=null;
      downloadError=null;actFailure=null;
      const keep=async(network:Network,d:NetworkDraft,how:string)=>{
        const digest=await k.keepNetwork(network);
        if(!digest)throw new Error(`This ${mb(payloadBytes(network))} MB street network could not be kept on this device. Export the workflow to a file to keep it, or cover a smaller area.`);
        pending=network;d.acquired={digest,nodes:network.nodes.length,edges:network.edges.length,how};actFailure=null;
      };
      openConfigDialog<NetworkDraft>({id:'network-config',widget:'Street network',step:p.label||'',
        draft:{inputMethod:methodOf(p),travelMode:modeOf(p,boundaryID),marginM:String(p.marginM??250),
          pauseSeconds:String(p.pauseSeconds??60),maxNodes:String(p.maxNodes??50000)},
        sections:d=>{const num=(key:'marginM'|'pauseSeconds'|'maxNodes',label:string,min:number,max:number)=>
            `<div class="field"><label class="field-label" for="network-${key}">${label}</label>`
            +`<input id="network-${key}" data-network="${key}" type="number" min="${min}" max="${max}" value="${kit.esc(d[key])}"></div>`;
          const limits=downloadLimits(Number(d.maxNodes));
          const settings='<div class="field"><label class="field-label" for="network-input-method">Where the network comes from</label><select id="network-input-method">'
            +([['file','A GraphML or JSON file'],['osm','Download from OpenStreetMap'],['extract','A published .osm.pbf extract (Geofabrik)'],
              ['overture','Overture Maps transportation'],['detections','Microsoft road detections (a file)'],['lines','A line layer connected to this step']] as const)
              .map(([v,w])=>`<option value="${v}"${d.inputMethod===v?' selected':''}>${w}</option>`).join('')+'</select></div>'
            +(d.inputMethod==='file'||d.inputMethod==='lines'?''
              :`<div class="field"><label class="field-label" for="network-travel-mode">Travel mode to ${d.inputMethod==='osm'?'download':'read'} for</label><select id="network-travel-mode">`
                +(['walking','driving'] as const).map(v=>`<option value="${v}"${d.travelMode===v?' selected':''}>${v[0]!.toUpperCase()+v.slice(1)}</option>`).join('')+'</select>'
                +(d.inputMethod==='detections'?'<small>A detected road carries no class, access or direction, so both modes read the same roads, both ways.</small></div>'
                  :`<small>Walking keeps footways, paths and steps; driving keeps roads and their one-way rules${d.inputMethod==='extract'?', private roads, rest areas and service areas among them':''}.</small></div>`)
                +(p.travelMode===undefined&&d.travelMode===fallback&&fallback==='driving'
                  ?`<p class="muted">Default for a published ${kit.esc(/-(ADM[0-9])-/i.exec(boundaryID??'')?.[1]?.toUpperCase()??'')} unit.</p>`:'')
                +num('marginM',`${d.inputMethod==='osm'?'Download':'Clip'} margin outside the study area (metres)`,0,2000))
            +(d.inputMethod!=='osm'?''
              :num('pauseSeconds','Least pause between OpenStreetMap requests (seconds)',60,900)
                +num('maxNodes','Graph limit (junctions); streets allowed at 2.5 times this',500,NETWORK_NODE_LIMIT_MAX)
                +`<p class="muted">${kit.esc(`Accepts ${mb(limits.maxBytes)} MB and ${limits.maxFeatures.toLocaleString('en')} features.`)}</p>`
                +(Number(d.maxNodes)>NETWORK_MEASURED_NODES?`<p class="notice">${kit.esc(`Past the largest response this project has downloaded: ${NETWORK_MEASURED_NODES.toLocaleString('en')} junctions from 7.4 MB.`)}</p>`:''));
          const act={heading:'Get the network',body:acquisition(d,pending??p.data,k,area)};
          // NOT APPLIED MID-FETCH: what is arriving would land in a closed dialog and be lost.
          if(busyWith)return {settings,act,blocked:true,message:{tone:'warning' as const,text:`${busyWith} Apply is available when it finishes or is stopped.`}};
          let refusal:{blocked?:boolean;message?:{tone:'refusal';text:string}}={};
          try{validateCatchmentNode({...node,params:{...p,...paramsOf(d,p,fallback)}});}catch(error){refusal={blocked:true,message:{tone:'refusal',text:errorMessage(error)}};}
          return {settings,act,...refusal};},
        wire:(r,d,redraw)=>{
          const again=()=>{if(!closed)redraw();};
          const draftParams=():Params=>({...p,...paramsOf(d,p,fallback)});
          r.querySelector<HTMLSelectElement>('#network-input-method')!.onchange=e=>{d.inputMethod=(e.target as HTMLSelectElement).value as Method;actFailure=null;redraw();};
          r.querySelector<HTMLSelectElement>('#network-travel-mode')?.addEventListener('change',e=>{d.travelMode=(e.target as HTMLSelectElement).value as NetworkTravelMode;redraw();});
          r.querySelectorAll<HTMLInputElement>('[data-network]').forEach(el=>el.onchange=()=>{(d as unknown as Record<string,string>)[el.dataset.network!]=el.value;redraw();});
          r.querySelector('#network-upload')?.addEventListener('change',async e=>{
            const input=e.target as HTMLInputElement,file=input.files?.[0];if(!file)return;
            busyWith='Reading the file.';redraw();
            try{await keep(await importNetwork(file,draftParams().maxNodes),d,'read from the file');}
            catch(error){actFailure=errorMessage(error);}
            finally{busyWith=null;again();}
          });
          r.querySelector('#save-network')?.addEventListener('click',async()=>{
            // READ WHATEVER ITS LENGTH (2026-12-27): the text is already in the box, and 33 MB parses in about 0.1 s in
            // Chromium. Drawing the box is what costs, and JSON_EDITOR_ELEMENT_LIMIT decides whether it is offered.
            try{const text=r.querySelector<HTMLTextAreaElement>('#network-json')!.value;
              await keep(JSON.parse(text) as Network,d,'edited here');}
            catch(error){actFailure=errorMessage(error);}
            again();
          });
          // AN EXTRACT ON THIS DEVICE: read where it sits, clipped to the study area as it is decoded, in a worker so the
          // page stays answerable; only the network it yields is kept (experiment 129).
          r.querySelector('#network-extract')?.addEventListener('change',async e=>{
            const input=e.target as HTMLInputElement,files=[...input.files??[]],file=files[0];if(!file)return;
            const say=(m:string)=>{const status=r.ownerDocument.querySelector<HTMLElement>('#network-config #network-extract-status');if(status)status.textContent=m;};
            busyWith='Reading the extract.';redraw();
            let reading:File|undefined;
            try{if(!area)throw new Error('Connect a study area: the extract is clipped to it.');
              const q=draftParams();
              const {networkInWorker,flatInWorker,joinAndCollapse,networkFromBuffers,extractsSource}=await import('./street-engine.js');
              const request={boundary:area.boundary,mode:modeOf(q,boundaryID),marginM:q.marginM??250,walkSpeedMPerMin:75,onPhase:say};
              // SEVERAL EXTRACTS (0.215), one per country for an area across a border: each read with every node kept, one at a
              // time so only one file is held, then joined on OpenStreetMap's node ids and the chains between junctions collapsed.
              let network:import('./catchments.js').Network;
              // READ WHERE IT SITS (0.216): the File goes to the worker, which reads it a block at a time.
              if(files.length===1){reading=file;network=await networkInWorker(file,request);reading=undefined;}
              else{const read:(import('./street-engine.js').FlatGraph&{parts:number})[]=[];
                for(const [i,f] of files.entries()){reading=f;say(`Reading ${f.name}, ${i+1} of ${files.length}…`);
                  read.push(await flatInWorker(f,{...request,everyNode:true,
                    onPhase:m=>say(`${f.name}, ${i+1} of ${files.length}: ${m}`)}));}
                reading=undefined;say('Joining the extracts where their roads meet…');
                const joined=joinAndCollapse(read,{driving:request.mode==='driving'});
                const built=networkFromBuffers(joined.nodes,joined.edges,request,0,joined.junctions);
network={...built,source:extractsSource(request,files.map((f,i)=>({name:f.name,bytes:f.size,parts:read[i]!.parts})),joined.junctions)};}
              say('Keeping it on this device…');
              await keep(network,d,'read from the extract');}
            // THE FILE AND ITS SIZE with any failure, so a reader knows which file and how large it was.
            catch(error){actFailure=reading?`${reading.name}, ${sizeWords(reading.size)}: ${errorMessage(error)}`:errorMessage(error);}
            finally{busyWith=null;again();}
          });
          // OVERTURE, READ BY RANGE: the files the catalogue says cover the area, and only their parts that do.
          r.querySelector('#read-overture')?.addEventListener('click',async()=>{
            if(!area){actFailure='Connect a study area: its bounds are what is read.';redraw();return;}
            const q=draftParams();stop=new AbortController();reading=true;readPhase=null;busyWith='Reading Overture roads.';redraw();
            try{const {readOvertureNetwork}=await import('./overture-network.js');
              const network=await readOvertureNetwork({boundary:area.boundary,marginM:q.marginM??250,mode:modeOf(q,boundaryID),signal:stop.signal,
                onPhase:m=>{readPhase=m;const line=r.ownerDocument.querySelector<HTMLElement>('#network-config #network-overture-status');if(line)line.textContent=m;}});
              await keep(network,d,'read from Overture Maps');}
            catch(error){actFailure=errorMessage(error);}
            finally{reading=false;readPhase=null;stop=undefined;busyWith=null;again();}
          });
          // MICROSOFT'S DETECTIONS ON THIS DEVICE: the region's zip or its TSV, streamed where it sits; only the network is kept.
          r.querySelector('#network-detections')?.addEventListener('change',async e=>{
            const input=e.target as HTMLInputElement,file=input.files?.[0];if(!file)return;
            const say=(m:string)=>{const status=r.ownerDocument.querySelector<HTMLElement>('#network-config #network-detections-status');if(status)status.textContent=m;};
            busyWith='Reading the road detections.';redraw();
            try{if(!area)throw new Error('Connect a study area: the detections are clipped to it.');
              const q=draftParams();
              const {readRoadDetections}=await import('./road-detections.js');
              const network=await readRoadDetections(file,{boundary:area.boundary,marginM:q.marginM??250,mode:modeOf(q,boundaryID),onPhase:say});
              say('Keeping it on this device…');
              await keep(network,d,'read from the road detections');}
            catch(error){actFailure=errorMessage(error);}
            finally{busyWith=null;again();}
          });
          r.querySelector<HTMLButtonElement>('#check-endpoints')?.addEventListener('click',async e=>{
            const button=e.currentTarget as HTMLButtonElement;
            button.disabled=true;button.textContent='Asking each instance…';
            try{const {overpassStatuses}=await import('./street-network.js');
              endpointStatuses=await overpassStatuses();endpointsCheckedAt=new Date().toLocaleTimeString();}
            catch(error){endpointStatuses=null;actFailure=errorMessage(error);}
            again();
          });
          paintEndpoints(r,kit.esc);
          networkDownloadTick(false,r);
          const stopButton=r.querySelector<HTMLButtonElement>('#stop-network-download');
          // WHO ENDS AN ARRIVING DOWNLOAD: the person watching the megabytes climb, not a clock.
          if(stopButton)stopButton.onclick=()=>{stopButton.disabled=true;stopButton.textContent='Stopping…';stop?.abort();};
          r.querySelector<HTMLButtonElement>('#download-network')?.addEventListener('click',async()=>{
            if(!area){downloadError='Connect a study area: its bounds are what is downloaded.';redraw();return;}
            const q=draftParams();
            stop=new AbortController();downloading=true;downloadPhase=null;busyWith='Downloading.';redraw();
            try{const data=await downloadOSMInTiles(area.boundary,q.marginM??250,q.maxNodes,(q.pauseSeconds??60)*1000,!!(pending??p.data)?.nodes?.length,
                (phase,fraction)=>{downloadPhase=phase;
                  const line=r.querySelector<HTMLElement>('#network-download-status');if(line)line.textContent=phase;
                  const bar=r.querySelector<HTMLButtonElement>('#download-network');
                  if(bar){bar.textContent=phase;const pct=Math.round(Math.min(1,fraction??0)*100);
                    bar.style.backgroundImage=fraction===undefined?'':`linear-gradient(to right, var(--accent) ${pct}%, transparent ${pct}%)`;}},
                modeOf(q,boundaryID),stop.signal);
              // The graph goes to the payload store and the workflow keeps a reference (experiment 121).
              await keep(data,d,'downloaded from OpenStreetMap');downloadError=null;}
            catch(error){downloadError=errorMessage(error);}
            finally{downloading=false;downloadPhase=null;stop=undefined;busyWith=null;again();}
          });},
        apply:d=>{const net=pending,acq=d.acquired;
          const edit=(w:Workflow)=>{const t=nodeIn(w,n.id);if(!t)return;
            const q=paramsOf(d,t.params,fallback);Object.assign(t.params,q);if(q.travelMode===undefined)delete t.params.travelMode;
            if(net&&acq){t.params.data=net;t.params.dataRef=acq.digest;}};
          if(!net||!acq){kit.change(edit);return;}
          if(!k.saved(edit))k.say(`This ${mb(payloadBytes(net))} MB street network could not be saved with the workflow. Export the workflow to a file to keep it.`,true);},
        onClose:()=>{closed=true;stop?.abort();},
      },kit.esc);
    });
  },
};

/** A travel mode left to the default is not written, so the default can follow the study area until someone chooses. */
function paramsOf(d:NetworkDraft,p:Params,fallback:NetworkTravelMode):Partial<Params>{
  const chosen=p.travelMode!==undefined||d.travelMode!==fallback;
  if(d.inputMethod==='lines')return {inputMethod:'lines',travelMode:p.travelMode};
  return {inputMethod:d.inputMethod,...(d.inputMethod!=='file'?{marginM:Number(d.marginM)}:{}),
    ...(d.inputMethod==='osm'?{pauseSeconds:Number(d.pauseSeconds),maxNodes:Number(d.maxNodes)}:{}),
    travelMode:d.inputMethod!=='file'&&chosen?d.travelMode:p.travelMode};
}
