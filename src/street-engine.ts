import {geodesicMetres} from './earth.js';
import {bufferGeometry} from './geodesic-buffer.js';
import {metresEast,metresNorth} from './earth.js';
import type {Boundary} from './types.js';
import {partsTogether} from './spatial-predicates.js';
import type {Network, NetworkTravelMode} from './catchments.js';
import {geometryBounds} from './study-area.js';
import {sizeWords} from './pbf-thin.js';
import {EDGE_STRIDE,type FlatGraph} from './flat-join.js';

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
/** THE RING THE ENGINE CLIPS TO, WITH THE MARGIN (experiment 243, 0.217). Street network keeps the study area "and
 *  250 m around it", and a network downloaded from OpenStreetMap does; one read from an extract was clipped to the outline
 *  itself, the margin widening only the box. Uganda's outline leaves the Albert Nile out up to Pakwach, the bridge's
 *  middle node stands on the water's edge, and the bridge was dropped: West Nile's roads were cut off from the rest. The
 *  outline is buffered by the margin on the ground (on the ellipsoid since earth-8, 2026-12-11; Turf's sphere before) before the engine reads it. */
export function clipRingOf(boundary:Boundary,marginM=0):Float64Array{
  if(!(marginM>0))return ringOf(boundary);
  const geometry=bufferGeometry(boundary,marginM) as Boundary|undefined;
  return geometry&&(geometry.type==='Polygon'||geometry.type==='MultiPolygon')?ringOf(geometry):ringOf(boundary);
}
/** THE BOX AN EXTRACT IS THINNED TO, before the ring is read: the grown ring's own least and greatest positions, so
 *  it holds the ring at any latitude (PR #23's review, 2026-12-06). It was the outline's box widened by the margin in
 *  degrees north on all four sides, and a degree east is shorter than a degree north away from the equator: at 51.5° N
 *  the box fell 400 m short of a 1 km margin east and west, and the roads there were dropped before the ring was read.
 *  An outline across 180° keeps its own box, widened by the margin in degrees east at its poleward edge. */
export function extractBounds(boundary:Boundary,marginM=0,ring?:Float64Array):[number,number,number,number]{
  const [west,south,east,north]=geometryBounds(boundary);
  if(!(marginM>0))return [west,south,east,north];
  if(west>east){const dy=marginM/metresNorth((south+north)/2),dx=marginM/metresEast(Math.max(Math.abs(south),Math.abs(north)));
    return [west-dx,south-dy,east+dx,north+dy];}
  ring??=clipRingOf(boundary,marginM);let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;
  for(let i=0;i<ring.length;i+=2){const x=ring[i]!,y=ring[i+1]!;if(Number.isNaN(x))continue;
    if(x<w)w=x;if(x>e)e=x;if(y<s)s=y;if(y>n)n=y;}
  return [Math.min(w,west),Math.min(s,south),Math.max(e,east),Math.max(n,north)];
}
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

/** Build a network for `request.boundary` from `file`, a published .osm.pbf.
 *
 *  READ IN PIECES (0.216): the file is read a block at a time where it sits, and only the part of it the engine would
 *  keep from the box -- the roads with a node in it, and those nodes -- is copied into the engine's memory, which is the
 *  only way in: wasm32 has no filesystem. Handed the whole file, the engine's 4 GB stopped Africa's 7.98 GB extract
 *  before a single block was read (src/pbf-thin.ts). The engine reads that part twice, the ways first, and drops anything
 *  outside the study area. */
/** THE SAME WORK, OFF THE MAIN THREAD. Twenty to thirty seconds of synchronous WebAssembly is
 *  twenty to thirty seconds in which the page answers nothing, and Chrome offers to kill it. The
 *  file is handed to the worker as a File, which is a reference to it and not its bytes, and the
 *  graph is transferred back. */
export async function networkInWorker(file:Blob,request:ExtractRequest):Promise<Network>{
  const {nodes,edges,junctions,parts,joinedHere}=await flatInWorker(file,request);
  return networkFromBuffers(nodes,edges,request,file.size,junctions,joinedHere?parts:0);
}
/** The engine's answer as it comes back, three numbers per node and per edge, for joining several extracts. */
export async function flatInWorker(file:Blob,request:ExtractRequest):Promise<FlatGraph&{junctions:number;parts:number;joinedHere:boolean}>{
  const worker=new Worker('./build/street-engine-worker.js');
  const ring=clipRingOf(request.boundary,request.marginM??0),bounds=extractBounds(request.boundary,request.marginM??0,ring);
  try{
    const {nodes,edges,junctions,parts,joinedHere}=await new Promise<{nodes:Float64Array;edges:Float64Array;junctions:number;parts?:number;joinedHere?:boolean}>((resolve,reject)=>{
      worker.onmessage=({data})=>{
        if(data.phase){request.onPhase?.(data.phase);return;}
        if(data.error){reject(new Error(data.error));return;}
        resolve(data);
      };
      worker.onerror=event=>reject(new Error(event.message||'The street engine worker did not start.'));
      worker.onmessageerror=()=>reject(new Error('The street engine\'s answer could not be read. Read the network again.'));
      worker.postMessage({engineUrl:new URL(ENGINE_URL,location.href).href,file,
        bounds,ring,mode:request.mode,
        everyNode:request.everyNode,
        walkSpeedKph:request.walkSpeedMPerMin?request.walkSpeedMPerMin*60/1000:undefined});
    });
    return {nodes,edges,junctions,parts:parts??1,joinedHere:!!joinedHere};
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

/** Road classes by the number the street engine gives them (its `ROAD_CLASSES`, in Graphways' speed table's order). */
export const ROAD_CLASSES=['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary',
  'secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','track','road'] as const;

/** The flat buffers, as the `Network` the widgets read. A network built for driving keeps each segment's driving
 *  seconds, the metres of it timed at a posted speed, and its road class (0.229): the seconds scaled as its length is,
 *  from the engine's sphere to WGS84, so a time and a distance read along one route come from the same segments. */
export function networkFromBuffers(flatNodes:Float64Array,flatEdges:Float64Array,
  request:ExtractRequest,bytes:number,junctions:number,joined=0):Network{
  const nodes=new Array(flatNodes.length/3);
  for(let i=0,j=0;i<flatNodes.length;i+=3,j++)
    nodes[j]={id:'osm-'+flatNodes[i],coordinates:[flatNodes[i+1],flatNodes[i+2]] as [number,number]};
  const edges=new Array(flatEdges.length/EDGE_STRIDE);
  for(let i=0,j=0;i<flatEdges.length;i+=EDGE_STRIDE,j++){
    const a=flatEdges[i]!*3,b=flatEdges[i+1]!*3,sphere=flatEdges[i+2]!;
    const lengthM=onWgs84(sphere,flatNodes[a+1]!,flatNodes[a+2]!,flatNodes[b+1]!,flatNodes[b+2]!);
    const edge:Network['edges'][number]={from:'osm-'+flatNodes[a],to:'osm-'+flatNodes[b],lengthM};
    if(request.mode==='driving'){
      const scale=sphere>0?lengthM/sphere:1,seconds=flatEdges[i+3]!,posted=flatEdges[i+4]!,road=ROAD_CLASSES[flatEdges[i+5]!];
      if(Number.isFinite(seconds))edge.driveS=seconds*scale;
      if(posted>0)edge.postedM=posted*scale;
      if(road)edge.roadClass=road;
    }
    edges[j]=edge;
  }
  return {nodes,edges,source:extractSource(request,bytes,junctions,joined)} as Network;
}


/** What this network is, in the sentence a reader of the workflow will see.
 *  The licence travels with it: ODbL requires attribution and this is where a
 *  practitioner meets it. */
/** IN PARTS (0.216): the sentence says when the engine could not build the box at once. `joined` is 0 when the engine
 *  built and collapsed it; otherwise the number of parts it was built in with every node kept, joined and collapsed here. */
const partsWords=(joined:number)=>joined===1?' Too large for the street engine to collapse at once, it was built with every '
  +'node kept and its chains collapsed here; nearby junctions are not merged, as the engine merges them.'
  :joined>1?` Too large for the street engine at once, it was built in ${joined} parts with every node kept, joined where `
  +'they share OpenStreetMap nodes and its chains collapsed here; nearby junctions are not merged, as the engine merges them.':'';
export function extractSource(request:ExtractRequest,bytes:number,junctions:number,joined=0):string{
  return `OpenStreetMap ${request.mode} network, read from a ${sizeWords(bytes)} published `
    +`.osm.pbf extract on this device and clipped to the study area; ${junctions.toLocaleString('en')} `
    +`junctions${request.everyNode?' with every node kept':' with chains between junctions collapsed'}.${partsWords(joined)} `
    +`© OpenStreetMap contributors, ODbL 1.0. Built by the street engine in this build `
    +`(see vendor/street-engine-NOTICE.txt). Verify the extract's date; it is whatever was downloaded.`;
}

/** What a network read from several extracts is: each file named, how they were joined. */
export function extractsSource(request:ExtractRequest,files:readonly {name:string;bytes:number;parts?:number}[],junctions:number):string{
  return `OpenStreetMap ${request.mode} network, read from ${files.length} published .osm.pbf extracts on this device `
    +`(${files.map(f=>`${f.name}, ${sizeWords(f.bytes)}${(f.parts??1)>1?`, built in ${f.parts} parts`:''}`).join('; ')}) and clipped to the study area; each read with `
    +`every node kept, joined where they share OpenStreetMap nodes, and the chains between junctions collapsed, leaving `
    +`${junctions.toLocaleString('en')} junctions. Nearby junctions are not merged, as they are when one extract is read. `
    +`© OpenStreetMap contributors, ODbL 1.0. Built by the street engine in this build (see vendor/street-engine-NOTICE.txt). `
    +`Verify each extract's date; it is whatever was downloaded.`;
}

export {joinAndCollapse,type FlatGraph} from './flat-join.js';
