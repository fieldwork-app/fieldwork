import {asyncBufferFromUrl,parquetMetadataAsync,parquetReadObjects} from 'hyparquet';
import {compressors} from 'hyparquet-compressors';
import {geodesicMetres,metresEast,metresNorth} from './earth.js';
import type {Boundary,Bounds,Position} from './types.js';
import {validateNetwork,type Network,type NetworkTravelMode} from './catchments.js';
import {walkAdmits,DRIVABLE_HIGHWAYS} from './street-network.js';
import {extentBoxes,geometryExtent} from './study-area.js';
import {pointRelations} from './spatial-predicates.js';
import {OVERTURE_STAC,latestOvertureRelease,overtureFilesFor,rowGroupWindows,meetsAny} from './overture-stac.js';

/** A STREET NETWORK FROM OVERTURE MAPS TRANSPORTATION (docs/audits/overture-maps-themes.md).
 *
 *  Overture publishes the world's roads as `segment` records: a line, its class, the `connectors` along it (each a
 *  junction id and its place as a fraction of the line), and rules for access and direction. The files that hold a
 *  study area come from Overture's catalogue, the row groups from their bbox statistics, and only those rows are read,
 *  by range. Measured 2026-12-04 over Bunia: one file of 128, 2 MB of footer, 1.7 MB of rows, under 2 seconds.
 *
 *  The graph is built as the extract's is: a junction at each connector, one edge between consecutive connectors with
 *  the length along the line between them on WGS84, kept where any point of it lies in the study area. The class and
 *  access rules are the OpenStreetMap filters' own, read off Overture's columns; MODE_RULES says how. */
export const OVERTURE_TRANSPORT_LICENCE='ODbL-1.0';
export const OVERTURE_TRANSPORT_ATTRIBUTION='© OpenStreetMap contributors and the other sources each segment names, through Overture Maps Foundation; ODbL 1.0';

interface When {heading?:string|null;during?:string|null;mode?:string[]|null;using?:string[]|null;recognized?:string[]|null;vehicle?:unknown[]|null}
interface Rule {access_type?:string;when?:When|null;between?:number[]|null}
export interface OvertureSegment {
  id:string;subtype?:string|null;class?:string|null;
  connectors?:{connector_id:string;at:number}[]|null;
  access_restrictions?:Rule[]|null;
  road_flags?:{values?:string[]|null;between?:number[]|null}[]|null;
  sources?:{dataset?:string|null}[]|null;
  geometry?:{type?:string;coordinates?:Position[]}|null;
}

/** Overture's road classes (schema, transportation/segment): OpenStreetMap's highway values, a link carried as a
 *  subclass of its road's class, and `unknown` for what OSM calls `road`. */
export const OVERTURE_ROAD_CLASSES=['motorway','trunk','primary','secondary','tertiary','residential','living_street',
  'unclassified','service','pedestrian','footway','steps','path','track','cycleway','bridleway','unknown'] as const;
/** How the walking and driving filters read Overture's columns: walking every class OSMnx's walk filter admits, which
 *  is every class but motorway; driving the drive list, with `unknown` as `road`.
 *  The modes are Overture's: a rule naming no mode binds every mode. */
export const MODE_RULES:Record<NetworkTravelMode,{classes:readonly string[];modes:readonly string[];headingNeedsMode:boolean;note:string}>={
  walking:{classes:OVERTURE_ROAD_CLASSES.filter(walkAdmits),modes:['foot'],headingNeedsMode:true,
    note:'A direction rule binds a walker only where it names foot: Overture writes OpenStreetMap\'s vehicle one-way as a rule naming no mode, and a vehicle one-way does not bind a walker.'},
  driving:{classes:[...DRIVABLE_HIGHWAYS.filter(c=>!c.endsWith('_link')&&c!=='road'),'unknown'],modes:['vehicle','motor_vehicle','car'],headingNeedsMode:false,
    note:'Direction rules naming no mode, or naming vehicle, motor vehicle or car, are honoured.'},
};

const overlaps=(between:number[]|null|undefined,a:number,b:number)=>!between||(between[0]!<b&&between[1]!>a);

/** What the rules say of one stretch of a segment, from fraction a to b, for one mode. */
export function stretchRules(rules:Rule[]|null|undefined,mode:NetworkTravelMode,a:number,b:number):{open:boolean;forward:boolean;backward:boolean}{
  const m=MODE_RULES[mode];let denied=false,privateOnly=false,permitted=false,conditional=false,forward=true,backward=true;
  for(const r of rules??[]){
    if(!overlaps(r.between,a,b))continue;
    const w=r.when??{},named=!!w.mode?.length,binds=!named||w.mode!.some(x=>m.modes.includes(x));
    if(!binds||w.using?.length||w.vehicle?.length)continue;
    if(w.during){conditional=true;continue;}
    if(w.heading){
      if(r.access_type==='denied'&&(named||!m.headingNeedsMode)){if(w.heading==='backward')backward=false;else if(w.heading==='forward')forward=false;}
      continue;
    }
    if(r.access_type==='denied'){if(named)return {open:false,forward,backward};denied=true;}
    else if(w.recognized?.includes('as_private'))privateOnly=true;
    else if(named)permitted=true;
  }
  return {open:!conditional&&(permitted||(!denied&&!privateOnly)),forward,backward};
}

const underConstruction=(flags:OvertureSegment['road_flags'],a:number,b:number)=>
  (flags??[]).some(f=>f.values?.includes('is_under_construction')&&overlaps(f.between,a,b));

/** The graph from the segments read. A segment's connector is placed at the vertex whose share of the line's length is
 *  nearest its `at`, so a junction is a point the line was drawn through. */
export function networkFromOverture(segments:Iterable<OvertureSegment>,boundary:Boundary,mode:NetworkTravelMode):
  {nodes:Network['nodes'];edges:Network['edges'];segments:number;datasets:Record<string,number>}{
  const rules=MODE_RULES[mode],classes=new Set(rules.classes);
  // First the stretches the class and rules allow, with the points each was drawn through; then one test of all those
  // points against the study area; then the stretches with a point inside become edges.
  interface Stretch {segment:number;line:Position[];i:number;j:number;u:string;x:string;lengthM:number;forward:boolean;backward:boolean}
  const stretches:Stretch[]=[],sources:(string[])[]=[],points:Position[]=[];
  // Two connectors placed at one vertex are one junction (Gemini on PR #21): with no stretch between them the road broke
  // there. Each is joined to the first placed there, and every stretch's ends are read through the join.
  const same=new Map<string,string>();
  const root=(id:string):string=>{let r=id;while(same.has(r))r=same.get(r)!;return r;};
  for(const s of segments){
    if(s.subtype!=='road'||!classes.has(String(s.class)))continue;
    const line=s.geometry?.type==='LineString'?s.geometry.coordinates??[]:[];
    const connectors=[...(s.connectors??[])].filter(c=>c?.connector_id&&Number.isFinite(c.at)).sort((x,y)=>x.at-y.at);
    if(line.length<2||connectors.length<2)continue;
    const along=[0];for(let i=1;i<line.length;i++)along.push(along[i-1]!+geodesicMetres(line[i-1]!,line[i]!));
    const total=along.at(-1)!;if(!(total>0))continue;
    let from=0;const at:number[]=[];
    for(const c of connectors){let best=from;for(let i=from;i<line.length;i++){if(Math.abs(along[i]!/total-c.at)<=Math.abs(along[best]!/total-c.at))best=i;else if(along[i]!/total>c.at)break;}at.push(best);from=best;}
    const index=sources.length;let any=false;
    for(let k=1;k<connectors.length;k++){
      const i=at[k-1]!,j=at[k]!,a=connectors[k-1]!.at,b=connectors[k]!.at;
      if(j<=i){const u=root('ovt-'+connectors[k-1]!.connector_id),x=root('ovt-'+connectors[k]!.connector_id);if(u!==x)same.set(x,u);continue;}
      if(underConstruction(s.road_flags,a,b))continue;
      const r=stretchRules(s.access_restrictions,mode,a,b);if(!r.open||(!r.forward&&!r.backward))continue;
      stretches.push({segment:index,line,i,j,u:'ovt-'+connectors[k-1]!.connector_id,x:'ovt-'+connectors[k]!.connector_id,lengthM:along[j]!-along[i]!,forward:r.forward,backward:r.backward});
      for(let v=i;v<=j;v++)points.push(line[v]!);any=true;
    }
    if(any)sources.push([...new Set((s.sources??[]).map(x=>x?.dataset??'unnamed'))]);
  }
  const relations=pointRelations(points,boundary);
  const positions=new Map<string,Position>(),edges:Network['edges']=[],kept=new Set<number>();let p=0;
  for(const t of stretches){
    let inside=false;for(let v=t.i;v<=t.j;v++)if(relations[p++]!=='Outside')inside=true;
    if(!inside)continue;
    t.u=root(t.u);t.x=root(t.x);if(t.u===t.x)continue;
    if(!positions.has(t.u))positions.set(t.u,t.line[t.i]!);if(!positions.has(t.x))positions.set(t.x,t.line[t.j]!);
    if(t.forward)edges.push({from:t.u,to:t.x,lengthM:t.lengthM});if(t.backward)edges.push({from:t.x,to:t.u,lengthM:t.lengthM});
    kept.add(t.segment);
  }
  const datasets:Record<string,number>={};
  for(const k of kept)for(const d of sources[k]!)datasets[d]=(datasets[d]??0)+1;
  return {nodes:[...positions].map(([id,coordinates])=>({id,coordinates})),edges,segments:kept.size,datasets};
}

export const OVERTURE_SEGMENT_COLUMNS=['id','subtype','class','connectors','access_restrictions','road_flags','sources','geometry','bbox'];

export interface OvertureNetworkRequest {
  boundary:Boundary;marginM:number;mode:NetworkTravelMode;release?:string;fetcher?:typeof fetch;
  onPhase?:(message:string)=>void;signal?:AbortSignal;
}

/** The study area's boxes, widened by the margin: the files and row groups read are those meeting them. */
export function readBoxes(boundary:Boundary,marginM:number):Bounds[]{
  const b=geometryExtent(boundary),mid=(b[1]+b[3])/2,dy=marginM/metresNorth(mid),dx=marginM/metresEast(mid);
  return extentBoxes(boundary).map(([w,s,e,n])=>[Math.max(-180,w-dx),s-dy,Math.min(180,e+dx),n+dy] as Bounds);
}

export async function readOvertureNetwork(q:OvertureNetworkRequest):Promise<Network>{
  const fetcher=q.fetcher??fetch,say=q.onPhase??(()=>{});
  let bytes=0;
  const counting:typeof fetch=async(input,init)=>{q.signal?.throwIfAborted();const r=await fetcher(input,{...init,signal:q.signal});
    const body=await r.arrayBuffer();bytes+=body.byteLength;return new Response(body,{status:r.status,statusText:r.statusText,headers:r.headers});};
  const release=q.release||await latestOvertureRelease(counting);
  const boxes=readBoxes(q.boundary,q.marginM);
  say(`Overture ${release}: finding the road files that cover the area…`);
  const {files,total,collection}=await overtureFilesFor(release,'transportation','segment',boxes,counting);
  if(!files.length)throw new Error(`No Overture ${release} road file covers this study area.`);
  const segments:OvertureSegment[]=[];let rowsRead=0,groupsRead=0,groups=0;
  for(const [n,f] of files.entries()){
    say(`Reading the index of road file ${n+1} of ${files.length} (${total} in the release)…`);
    const file=await asyncBufferFromUrl({url:f.href,byteLength:f.bytes,fetch:counting});
    const metadata=await parquetMetadataAsync(file);
    const {windows,groups:g}=rowGroupWindows(metadata,boxes);groups+=g;groupsRead+=windows.length;
    for(const [k,w] of windows.entries()){
      say(`Reading roads: file ${n+1} of ${files.length}, part ${k+1} of ${windows.length}; ${(bytes/1e6).toFixed(1)} MB so far…`);
      const rows=await parquetReadObjects({file,metadata,compressors,columns:OVERTURE_SEGMENT_COLUMNS,rowStart:w.start,rowEnd:w.end}) as (OvertureSegment&{bbox?:{xmin:number;ymin:number;xmax:number;ymax:number}})[];
      rowsRead+=rows.length;
      for(const r of rows){const x=r.bbox;if(x&&meetsAny([x.xmin,x.ymin,x.xmax,x.ymax],boxes))segments.push(r);}
    }
  }
  say(`Building the ${q.mode} network from ${segments.length.toLocaleString('en')} road segments…`);
  const built=networkFromOverture(segments,q.boundary,q.mode);
  if(!built.nodes.length)throw new Error(`Overture ${release} has no ${q.mode} roads inside this study area.`);
  const datasets=Object.entries(built.datasets).sort((a,b)=>b[1]-a[1]).map(([d,n])=>`${d} ${n.toLocaleString('en')}`).join(', ');
  const network:Network={nodes:built.nodes,edges:built.edges,
    source:`Overture Maps transportation ${release}, ${q.mode}: road segments read by range from Overture's GeoParquet and clipped to the study area; `
      +`${built.nodes.length.toLocaleString('en')} junctions at Overture's connectors. Segments by source: ${datasets}. ${OVERTURE_TRANSPORT_ATTRIBUTION}. `
      +`Classes and access rules read as the OpenStreetMap ${q.mode} filter reads its tags; conditional rules close a stretch. ${MODE_RULES[q.mode].note} `
      +'No turn restrictions, speed limits or grade.',
    provenance:{provider:'Overture Maps Foundation',license:OVERTURE_TRANSPORT_LICENCE,attribution:OVERTURE_TRANSPORT_ATTRIBUTION,
      url:collection,release,files:files.map(f=>f.href),filesInRelease:total,rowGroups:groups,rowGroupsRead:groupsRead,rowsRead,
      segmentsKept:built.segments,datasets:built.datasets,bytesRead:bytes,retrievedAt:new Date().toISOString(),travelMode:q.mode,
      bounds:boxes,marginM:q.marginM,boundary:structuredClone(q.boundary),catalogue:OVERTURE_STAC}};
  validateNetwork(network);
  return network;
}
