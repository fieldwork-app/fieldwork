import {geodesicMetres} from './earth.js';
import {metresNorth} from './earth.js';
import type {Boundary} from './types.js';
import {partsTogether} from './spatial-predicates.js';
import type {Network, NetworkTravelMode} from './catchments.js';
import {geometryBounds} from './study-area.js';

/** A STREET NETWORK FROM A FILE THE PRACTITIONER ALREADY HOLDS.
 *
 *  The other path asks overpass-api.de for a study area's streets and pays for
 *  the whole response on every attempt. This one reads a published extract —
 *  Geofabrik's, downloaded once and kept on the computer — and clips it to the
 *  study area while it is decoded. A province no longer costs a request; it
 *  costs a file read.
 *
 *  The work is done by Graphways' Rust core compiled to WebAssembly: see
 *  vendor/street-engine-NOTICE.txt for what it is and what was patched, and
 *  docs/experiments/129-graphways-and-the-pbf-question.md for what it was
 *  measured at. The module holds the graph; this module takes the nodes and
 *  edges out and lets it go.
 *
 *  Nothing here reaches the network: the engine is a file in this build and the
 *  extract is a file on the device. */
export const ENGINE_URL='./vendor/street-engine.wasm';

/** The study area as a flat ring list: [lon,lat,...] with (NaN,NaN) between rings, which is what
 *  the engine indexes. A bounding box is what a service needs; this is what the practitioner drew.
 *  "The clip to the polygon study area is what we need as that has been the intent for the study
 *  area all along" -- 2026-10-22. */
/** THE PARTS TOGETHER (0.215): the engine reads the rings even-odd, so ground two parts both cover counted as outside,
 *  and two countries' outlines, drawn by different authorities, overlap along the border, where the roads cross. Over
 *  two boxes overlapping at Aba the DRC extract kept no junction within 5 km of the town, against 453 with the boxes
 *  touching. Several parts are unioned first; one part is handed over as it is. */
export function ringOf(boundary:Boundary):Float64Array{
  const polygons=partsTogether(boundary);
  const flat:number[]=[];
  for(const rings of polygons)
    for(const ring of rings){
      if(flat.length){flat.push(Number.NaN,Number.NaN);}
      for(const [lon,lat] of ring as [number,number][])flat.push(lon,lat);
    }
  return new Float64Array(flat);
}

interface Engine {
  memory:WebAssembly.Memory;
  alloc(length:number):number;
  set_bbox(west:number,south:number,east:number,north:number):void;
  set_polygon(pointer:number,values:number):void;
  set_two_pass(on:number):void;
  set_retain_all(on:number):void;
  set_walk_speed_kph(kph:number):void;
  install_panic_hook():void;
  graph_from_pbf(pointer:number,length:number,drive:number):number;
  export_nodes():number;
  node_values():number;
  export_edges():number;
  edge_values():number;
  drop_graph():void;
  drop_buffers():void;
  panic_ptr():number;
  panic_len():number;
}

/** What the engine was asked for, kept beside what it answered. */
export interface ExtractRequest {
  boundary:Boundary;
  mode:NetworkTravelMode;
  /** Metres beyond the study area's bounds, as the OSM download uses. */
  marginM?:number;
  /** Keep every OSM node instead of collapsing chains between junctions. */
  everyNode?:boolean;
  /** The walking speed the workflow uses, so travel times agree with it. */
  walkSpeedMPerMin?:number;
  onPhase?:(message:string)=>void;
}

export async function loadEngine(fetcher:typeof fetch=fetch):Promise<Engine>{
  const response=await fetcher(ENGINE_URL);
  if(!response.ok)throw new Error('The street engine could not be read from this build.');
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
  const engine=instance.exports as unknown as Engine;
  engine.install_panic_hook();
  return engine;
}

/** Build a network for `request.boundary` from `bytes`, a published .osm.pbf.
 *
 *  The extract is copied into the module's memory, which is the only way in:
 *  wasm32 has no filesystem. It is read twice — the ways first, so only the
 *  nodes a road refers to are kept — and both passes drop anything outside the
 *  study area. */
/** THE SAME WORK, OFF THE MAIN THREAD. Twenty to thirty seconds of synchronous WebAssembly is
 *  twenty to thirty seconds in which the page answers nothing, and Chrome offers to kill it. The
 *  extract is TRANSFERRED to the worker rather than copied, and the graph is transferred back, so
 *  neither crossing duplicates the bytes. */
export async function networkInWorker(bytes:Uint8Array,request:ExtractRequest):Promise<Network>{
  const size=bytes.length,{nodes,edges,junctions}=await flatInWorker(bytes,request);
  return networkFromBuffers(nodes,edges,request,size,junctions);
}
/** The engine's answer as it comes back, three numbers per node and per edge, for joining several extracts. */
export async function flatInWorker(bytes:Uint8Array,request:ExtractRequest):Promise<FlatGraph&{junctions:number}>{
  const worker=new Worker('./build/street-engine-worker.js');
  const [west,south,east,north]=geometryBounds(request.boundary);
  const margin=(request.marginM??0)/metresNorth((south+north)/2);
  try{
    const {nodes,edges,junctions}=await new Promise<{nodes:Float64Array;edges:Float64Array;junctions:number}>((resolve,reject)=>{
      worker.onmessage=({data})=>{
        if(data.phase){request.onPhase?.(data.phase);return;}
        if(data.error){reject(new Error(data.error));return;}
        resolve(data);
      };
      worker.onerror=event=>reject(new Error(event.message||'The street engine worker did not start.'));
      worker.onmessageerror=()=>reject(new Error('The street engine\'s answer could not be read. Read the network again.'));
      const ring=ringOf(request.boundary);
      // HANDED OVER, NOT COPIED (worker-5, the independent review of 2026-12-02): a copy kept the caller's view intact,
      // which no caller reads again, and held the extract twice, 416 MB more at the largest. The caller's bytes are empty
      // afterwards; a view onto part of a larger buffer is still copied, so only its own bytes go.
      const copy=bytes.byteOffset===0&&bytes.byteLength===bytes.buffer.byteLength?bytes:bytes.slice();
      worker.postMessage({engineUrl:new URL(ENGINE_URL,location.href).href,bytes:copy.buffer,
        bounds:[west-margin,south-margin,east+margin,north+margin],ring,mode:request.mode,
        everyNode:request.everyNode,
        walkSpeedKph:request.walkSpeedMPerMin?request.walkSpeedMPerMin*60/1000:undefined},
        [copy.buffer]);
    });
    return {nodes,edges,junctions};
  }finally{worker.terminate();}
}

/** THE ENGINE'S SPHERE, AND WGS84 (earth-7, docs/audits/earth-measure-standards.md; the practitioner, 2026-12-04:
 *  street lengths on WGS84, as every other measure in Fieldwork). Graphways measures each street as haversines on a
 *  sphere of 6,371,000 m, summed along a chain it collapsed. The length is scaled by the WGS84 geodesic over that
 *  sphere's haversine between the street's two ends, so a bend it measured is kept. A street whose ends meet keeps the
 *  engine's length: there is no distance between its ends to scale by. */
const ENGINE_SPHERE_M=6_371_000,RADIANS=Math.PI/180;
function onWgs84(lengthM:number,lon1:number,lat1:number,lon2:number,lat2:number):number{
  const h=Math.sin((lat2-lat1)*RADIANS/2)**2+Math.cos(lat1*RADIANS)*Math.cos(lat2*RADIANS)*Math.sin((lon2-lon1)*RADIANS/2)**2;
  const sphere=2*ENGINE_SPHERE_M*Math.asin(Math.sqrt(Math.min(1,h)));
  return sphere>1e-6?lengthM*geodesicMetres([lon1,lat1],[lon2,lat2])/sphere:lengthM;
}

/** The flat buffers, as the `Network` the widgets read. */
export function networkFromBuffers(flatNodes:Float64Array,flatEdges:Float64Array,
  request:ExtractRequest,bytes:number,junctions:number):Network{
  const nodes=new Array(flatNodes.length/3);
  for(let i=0,j=0;i<flatNodes.length;i+=3,j++)
    nodes[j]={id:'osm-'+flatNodes[i],coordinates:[flatNodes[i+1],flatNodes[i+2]] as [number,number]};
  const edges=new Array(flatEdges.length/3);
  for(let i=0,j=0;i<flatEdges.length;i+=3,j++){
    const a=flatEdges[i]!*3,b=flatEdges[i+1]!*3;
    edges[j]={from:'osm-'+flatNodes[a],to:'osm-'+flatNodes[b],
      lengthM:onWgs84(flatEdges[i+2]!,flatNodes[a+1]!,flatNodes[a+2]!,flatNodes[b+1]!,flatNodes[b+2]!)};
  }
  return {nodes,edges,source:extractSource(request,bytes,junctions)} as Network;
}


/** What this network is, in the sentence a reader of the workflow will see.
 *  The licence travels with it: ODbL requires attribution and this is where a
 *  practitioner meets it. */
export function extractSource(request:ExtractRequest,bytes:number,junctions:number):string{
  return `OpenStreetMap ${request.mode} network, read from a ${(bytes/1e6).toFixed(0)} MB published `
    +`.osm.pbf extract on this device and clipped to the study area; ${junctions.toLocaleString('en')} `
    +`junctions${request.everyNode?' with every node kept':' with chains between junctions collapsed'}. `
    +`© OpenStreetMap contributors, ODbL 1.0. Built by the street engine in this build `
    +`(see vendor/street-engine-NOTICE.txt). Verify the extract's date; it is whatever was downloaded.`;
}

/** What a network read from several extracts is: each file named, how they were joined. */
export function extractsSource(request:ExtractRequest,files:readonly {name:string;bytes:number}[],junctions:number):string{
  return `OpenStreetMap ${request.mode} network, read from ${files.length} published .osm.pbf extracts on this device `
    +`(${files.map(f=>`${f.name}, ${(f.bytes/1e6).toFixed(0)} MB`).join('; ')}) and clipped to the study area; each read with `
    +`every node kept, joined where they share OpenStreetMap nodes, and the chains between junctions collapsed, leaving `
    +`${junctions.toLocaleString('en')} junctions. Nearby junctions are not merged, as they are when one extract is read. `
    +`© OpenStreetMap contributors, ODbL 1.0. Built by the street engine in this build (see vendor/street-engine-NOTICE.txt). `
    +`Verify each extract's date; it is whatever was downloaded.`;
}

/** One extract read with every node kept, as the engine hands it back: nodes as [OSM id, lon, lat] and edges as
 *  [from index, to index, length on the engine's sphere], three numbers each. */
export interface FlatGraph {nodes:Float64Array;edges:Float64Array}

/** SEVERAL EXTRACTS, ONE NETWORK (0.215). Each is read with every node kept, so OpenStreetMap's node ids are shared
 *  where the files overlap, which they do along a border: the DRC's extract holds roads up to 42 km into South Sudan.
 *  Read with chains collapsed instead, each file keeps the junctions its own roads make, and over Juba to Ituri the two
 *  shared 503 junctions and did not connect. A node in both is one junction; an edge in both is kept once.
 *
 *  Then the chains between junctions are collapsed, as the engine collapses one extract's: a node is on a chain where
 *  it has two neighbours and the street runs through it the same way both sides, both ways or one way on. A ring of
 *  chain nodes keeps one. Lengths are summed. Unlike the engine, nearby junctions are not merged.
 *
 *  ON THE NUMBERS, NOT ON OBJECTS: over Ituri and Central Equatoria the two files hold 1.4 million nodes and 2.9 million
 *  edges, and as objects with string keys the tab's heap reached 1,340 MB. Only the collapsed network becomes objects. */
export function joinAndCollapse(parts:readonly FlatGraph[]):FlatGraph&{junctions:number}{
  // Every node once, by OSM id.
  const index=new Map<number,number>();const lon:number[]=[],lat:number[]=[],ids:number[]=[];
  const local:Int32Array[]=parts.map(p=>{const m=new Int32Array(p.nodes.length/3);
    for(let i=0,j=0;i<p.nodes.length;i+=3,j++){const id=p.nodes[i]!;let k=index.get(id);
      if(k===undefined){k=ids.length;index.set(id,k);ids.push(id);lon.push(p.nodes[i+1]!);lat.push(p.nodes[i+2]!);}m[j]=k;}
    return m;});
  const n=ids.length;
  // Every edge once, by its ends and its length to the decimetre.
  const seen=new Map<number,number[]>();const from:number[]=[],to:number[]=[],len:number[]=[];
  parts.forEach((p,pi)=>{const m=local[pi]!;
    for(let i=0;i<p.edges.length;i+=3){const a=m[p.edges[i]!]!,b=m[p.edges[i+1]!]!,l=p.edges[i+2]!;
      const key=a*n+b,tenth=Math.round(l*10),had=seen.get(key);
      if(had?.includes(tenth))continue;if(had)had.push(tenth);else seen.set(key,[tenth]);
      from.push(a);to.push(b);len.push(l);}});
  seen.clear();
  const m=from.length;
  // Out and in, as offsets into edge lists.
  const csr=(key:number[])=>{const start=new Int32Array(n+1);for(const k of key)start[k+1]!++;for(let i=0;i<n;i++)start[i+1]!+=start[i]!;
    const at=start.slice(0,n),list=new Int32Array(m);for(let e=0;e<m;e++)list[at[key[e]!]!++]=e;return {start,list};};
  const out=csr(from),into=csr(to);
  const onChain=new Uint8Array(n);
  for(let v=0;v<n;v++){
    const os=out.start[v]!,oe=out.start[v+1]!,is=into.start[v]!,ie=into.start[v+1]!,no=oe-os,ni=ie-is;
    if(!((no===2&&ni===2)||(no===1&&ni===1)))continue;
    let self=false;const near:number[]=[];
    for(let k=os;k<oe;k++){const w=to[out.list[k]!]!;if(w===v)self=true;if(!near.includes(w))near.push(w);}
    for(let k=is;k<ie;k++){const w=from[into.list[k]!]!;if(w===v)self=true;if(!near.includes(w))near.push(w);}
    if(self||near.length!==2)continue;
    if(no===1){onChain[v]=to[out.list[os]!]!!==from[into.list[is]!]!?1:0;continue;}
    const outs=[to[out.list[os]!]!,to[out.list[os+1]!]!],ins=[from[into.list[is]!]!,from[into.list[is+1]!]!];
    onChain[v]=near.every(w=>outs.includes(w)&&ins.includes(w))?1:0;
  }
  const kept=new Uint8Array(n);for(let v=0;v<n;v++)kept[v]=onChain[v]?0:1;
  const walked=new Uint8Array(m),ef:number[]=[],et:number[]=[],el:number[]=[];
  const walk=(s:number)=>{
    for(let k=out.start[s]!;k<out.start[s+1]!;k++){const first=out.list[k]!;if(walked[first])continue;walked[first]=1;
      let prev=s,at=to[first]!,l=len[first]!;
      while(!kept[at]){let next=-1;
        for(let q=out.start[at]!;q<out.start[at+1]!;q++){const e=out.list[q]!;if(to[e]!==prev){next=e;break;}}
        if(next<0)next=out.list[out.start[at]!]!;
        walked[next]=1;l+=len[next]!;prev=at;at=to[next]!;}
      ef.push(s);et.push(at);el.push(l);}};
  for(let v=0;v<n;v++)if(kept[v])walk(v);
  for(let v=0;v<n;v++)if(!kept[v]){let open=false;for(let k=out.start[v]!;k<out.start[v+1]!;k++)if(!walked[out.list[k]!])open=true;
    if(open){kept[v]=1;walk(v);}}
  // Renumbered, the kept nodes only.
  const renum=new Int32Array(n).fill(-1);let c=0;for(let v=0;v<n;v++)if(kept[v])renum[v]=c++;
  const nodes=new Float64Array(c*3);for(let v=0;v<n;v++)if(kept[v]){const r=renum[v]!*3;nodes[r]=ids[v]!;nodes[r+1]=lon[v]!;nodes[r+2]=lat[v]!;}
  const edges=new Float64Array(ef.length*3);for(let e=0;e<ef.length;e++){edges[e*3]=renum[ef[e]!]!;edges[e*3+1]=renum[et[e]!]!;edges[e*3+2]=el[e]!;}
  return {nodes,edges,junctions:c};
}
