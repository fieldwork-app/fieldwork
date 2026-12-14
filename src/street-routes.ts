/** EACH POINT'S NEAREST CANDIDATE ALONG THE STREETS, AND THE WAY THERE (0.215).
 *
 *  The practitioner, 2026-12-04, routing between a province of South Sudan and one of the DRC: *"the important outputs
 *  to produce (1) point to point routes (which can be superimposed as thick lines over thin faint street networks) (2)
 *  distance and travel time between two points for those routes"*. Measure distance measured a straight line; with a
 *  street network connected it measures the glossary's three route distance legs (docs/glossary.md#route-distance-legs):
 *  D1 from the point onto the network, D2 along it, D3 off it to the candidate. Experiment 123 recorded the practitioner
 *  settling that the three legs are a core method; this is the form it takes. The nearest candidate is the one whose
 *  total is least, as OSMnx's `shortest_path(weight='length')` is least by length, with both straight legs counted.
 *
 *  NO UTM ZONE. The isochrone projects into one zone and refuses a place outside it, and a route from Juba (zone 36) to
 *  Bunia (zone 35) crosses two. Here the straight legs are geodesics on WGS84 (Karney, the kernel's), the streets their
 *  stated lengths, and a projection is used only to find the junction nearest a point: a sinusoidal one about the
 *  network's middle meridian, in which a junction's nearness is true to well under a metre across a country. */
import type {Position,CandidateCondition,NamedCandidate,DistanceUnit,LineFeature,LineLayer} from './types.js';
import type {PointCollection,PointFeature} from './types.js';
import type {NearestRow} from './results.js';
import type {Network} from './catchments.js';
import {joinStreets} from './catchments.js';
import {satisfies,namedBy} from './nearest-neighbour.js';
import {geodesicMetres} from './earth.js';
import {nearestTargetRoute} from './network-search.js';
import {keptByNetwork,networkWork} from './network-measures.js';
import {isSpeed} from './road-speeds.js';

type Adjacency=Map<string,{to:string;lengthM:number;driveS?:number;postedM?:number;roadClass?:string;waitS?:number}[]>;
/** The network as the search and the snap read it, kept for what the network is (experiment 252). */
function onStreets(network:Network){
  return keptByNetwork('routing',network,()=>{networkWork.prepared++;
  const adjacency:Adjacency=new Map();
  for(const e of network.edges){const list=adjacency.get(e.from);const arc={to:e.to,lengthM:e.lengthM,driveS:e.driveS,postedM:e.postedM,roadClass:e.roadClass,waitS:e.waitS};if(list)list.push(arc);else adjacency.set(e.from,[arc]);}
  // The middle meridian as the mean direction of the junctions' longitudes, and each longitude taken within 180° of it,
  // so a network across 180° is centred there and not near 0° (Gemini on PR #21).
  const r=6371008.8,rad=Math.PI/180;let sx=0,sy=0;
  for(const n of network.nodes){sx+=Math.cos(n.coordinates[0]*rad);sy+=Math.sin(n.coordinates[0]*rad);}
  const middle=Math.atan2(sy,sx)/rad,offset=(lon:number)=>((lon-middle)%360+540)%360-180;
  const project=(c:Position):Position=>[r*offset(c[0])*rad*Math.cos(c[1]*rad),r*c[1]*rad];
  const projected=new Map(network.nodes.map(n=>[n.id,project(n.coordinates)]));
  return {adjacency,projected,project};});
}

export interface RouteSettings {unit:DistanceUnit;candidateFilter?:CandidateCondition[];speedMPerMin?:number;named?:NamedCandidate;
  /** Speeds set in Configure… for D2's time, km an hour by road class, `other` for a class the table does not list
   *  (0.229). A class not named keeps the engine's speed; a segment posted with a speed keeps it. */
  roadSpeedsKmh?:Readonly<Record<string,number>>}
/** `passedOver`: the points and candidates that joined the largest part past a nearer junction on another (0.216). */
export interface StreetDistances {rows:NearestRow[];routes:LineLayer;candidateCount:number;eligibleCount:number;unreached:number;passedOver:{points:number;candidates:number};
  /** Points naming more than one candidate, each measured to the nearer of those it names (0.217). */
  namedSeveral:number}

export function nearestAlongStreets(places:PointCollection,centers:PointCollection,network:Network,settings:RouteSettings):StreetDistances{
  const {unit,candidateFilter,speedMPerMin,named,roadSpeedsKmh}=settings;
  const located=centers.features.filter(f=>f.geometry);
  const valid=located.filter(f=>satisfies(f.properties,candidateFilter));
  const inUnit=(m:number)=>unit==='metres'?m:m/1000;
  const {adjacency,projected,project}=onStreets(network);
  const node=new Map(network.nodes.map(n=>[n.id,n.coordinates]));
  // On the network's largest part, as OSMnx keeps it (0.216): a point beside a cut-off stub joins the streets that go on.
  const passedOver={points:0,candidates:0};
  const snap=(c:Position,who:'points'|'candidates')=>{const {node:j,passedOver:past}=joinStreets(network,projected,project(c));
    if(past)passedOver[who]++;return {id:j.id,metres:geodesicMetres(c,j.coordinates)};};
  // Each junction a candidate joins at, with the shortest walk off it; of two candidates at one junction, the nearer.
  // Each candidate is joined to the streets once, whichever points name it.
  const joined=new Map<PointFeature,{id:string;metres:number}>();
  if(network.nodes.length)for(const c of valid)joined.set(c,snap(c.geometry!.coordinates,'candidates'));
  const targetsOf=(among:PointFeature[])=>{const targets=new Map<string,number>(),owner=new Map<string,PointFeature>();
    for(const c of among){const s=joined.get(c);if(!s)continue;const held=targets.get(s.id);
      if(held===undefined||s.metres<held){targets.set(s.id,s.metres);owner.set(s.id,c);}}
    return {targets,owner};};
  const all=targetsOf(valid);
  // THE CANDIDATES A POINT NAMES (0.217), their junctions kept by the name, so points naming one share them.
  const byName=new Map<string,ReturnType<typeof targetsOf>>();let namedSeveral=0;
  // D2 AND ITS TIME FROM THE SAME SEGMENTS (0.229, TODO item 1; the practitioner, 2026-12-13: "road leg uses the time
  // of the same route the kilometres come from"). Of two segments between the same junctions D2 takes the shorter, and
  // its seconds with it. The seconds are the network's, at each road's class speed or its posted one; a network without
  // them on every segment of the way, a walking one among them, gives no time rather than part of one.
  // A SPEED SET FOR THE CLASS (0.229) times a segment where nothing is posted on it; its wait at a signal is kept. Since
  // 0.229 a driving network's segment holds one class and is posted all along or not at all, so this is exact.
  const secondsOf=(arc:{lengthM:number;driveS?:number;postedM?:number;roadClass?:string;waitS?:number})=>{
    const kmh=roadSpeedsKmh?.[arc.roadClass??'other'];
    return isSpeed(kmh)&&!(arc.postedM!>0)?arc.lengthM/(kmh/3.6)+(arc.waitS??0):arc.driveS!;};
  // A ROUTE OF NO SEGMENTS is timed only on a network that carries driving times (review of PR #50): a point and its
  // candidate at one junction gave a walking network a D2 time of 0 and a receipt naming driving speeds.
  const driven=[...adjacency.values()].some(arcs=>arcs.some(a=>typeof a.driveS==='number'));
  const along=(path:string[])=>{let m=0,s=0,posted=0,timed=driven;for(let i=1;i<path.length;i++){
    const arc=adjacency.get(path[i-1]!)!.filter(a=>a.to===path[i]).reduce((a,b)=>b.lengthM<a.lengthM?b:a);
    m+=arc.lengthM;posted+=arc.postedM??0;if(typeof arc.driveS==='number')s+=secondsOf(arc);else timed=false;}
    return {metres:m,...(timed?{seconds:s,postedM:posted}:{})};};
  const features:LineFeature[]=[];let unreached=0;
  const rows=places.features.map(place=>{
    const base={id:place.id,name:place.properties.name,attributes:{...place.properties},coordinates:place.geometry?.coordinates??null,distance:null,unit,center:null};
    if(!place.geometry)return {...base,reason:'This point has no coordinates.'};
    if(!valid.length)return {...base,reason:'No candidate point with valid coordinates is available.'};
    if(!network.nodes.length){unreached++;return {...base,reason:'The street network has no junctions, so nothing can be reached along it.'};}
    let {targets,owner}=all;
    if(named){const chosen=namedBy(place.properties,valid,named);
      if(chosen.reason)return {...base,reason:chosen.reason};
      if(chosen.among.length>1)namedSeveral++;
      const key=String(place.properties[named.pointColumn]).trim();
      ({targets,owner}=byName.get(key)??byName.set(key,targetsOf(chosen.among)).get(key)!);}
    const from=snap(place.geometry.coordinates,'points');
    const way=nearestTargetRoute(adjacency,from.id,targets,Infinity,from.metres);
    if(!way){unreached++;return {...base,reason:'No candidate can be reached along the streets from where this point joins them.'};}
    const road=along(way.path),best=owner.get(way.nodeId)!,d1=from.metres,d2=road.metres,d3=way.arrivalM,total=d1+d2+d3;
    const minutes=speedMPerMin?total/speedMPerMin:undefined;
    const legs={d1:inUnit(d1),d2:inUnit(d2),d3:inUnit(d3)};
    const roadTime=road.seconds!==undefined?{d2Minutes:road.seconds/60,d2AtPostedSpeed:inUnit(road.postedM!)}:undefined;
    features.push({type:'Feature',id:`${place.id}-route`,properties:{name:`${place.properties.name} to ${best.properties.name}`,
      point_id:place.id,nearest_id:best.id,distance:inUnit(total),unit,...legs,...(minutes!==undefined?{minutes}:{}),
      ...(roadTime?{d2_minutes:roadTime.d2Minutes,d2_at_posted_speed:roadTime.d2AtPostedSpeed}:{})},
      geometry:{type:'LineString',coordinates:[place.geometry.coordinates,...way.path.map(id=>node.get(id)!),best.geometry!.coordinates] as [number,number][]}});
    return {...base,distance:inUnit(total),legs,...(minutes!==undefined?{minutes}:{}),...roadTime,
      center:{id:best.id,name:best.properties.name,coordinates:best.geometry!.coordinates,attributes:{...best.properties}}};
  }) as NearestRow[];
  return {rows,routes:{kind:'lines',features,source:'routes',routes:true},candidateCount:located.length,eligibleCount:valid.length,unreached,passedOver,namedSeveral};
}
