/** WHAT EACH STEP COMPUTES: the spatial steps: centres, geomasks, buffers, clips, distances, areas, grids, networks
 *  and catchments. Moved out of `executeWorkflow` on 2026-11-25 (code review), one function per step type, each given
 *  the run's context rather than reaching into the executor. The text of each step is as it stood in the switch; a
 *  step that ended there now returns its value. */
import {notSpeeds,roadSpeedsWords} from './road-speeds.js';
import {everyPair} from './distance-matrix.js';
import {networkFromLines} from './network-from-lines.js';
import {knowNetworkKey,keptByNetwork,networkWork} from './network-measures.js';
import facilityRegisters from '../widgets/facility-registers.json' with {type:'json'};
import {areaJoinReceipt,joinedPolygons,joinTableToAreas,keyColumnForRun} from './area-join.js';
import {measureArea} from './area-measurement.js';
import {bufferFeatures} from './buffer-point.js';
import {computeIsochrone} from './catchment-executor.js';
import {runDetail} from './run-progress.js';
import {catchmentReceipt,clipPolygons,type Network,type Polygons,summarizePolygons,validateNetwork,voronoi} from './catchments.js';
import {clipPointsReceipt,clipPointsToArea,clipPointsToPolygons} from './clip-points.js';
import {combineAreas,combinedArea} from './combined-area.js';
import {convexHull} from './convex-hull.js';
import {listFacilitiesValue,type RegisterEntry} from './facility-matching.js';
import {fillInteriorGaps} from './fill-interior-gaps.js';
import {aggregateHex,moveDonut,moveDonutBounded,notKeptSays,privacyReceipt,type BoundedDonut} from './geoprivacy.js';
import {facilitiesValue} from './health-facilities.js';
import {heldWater,heldWaterLevel,type HeldWater} from './held-water.js';
import {computeMeanCenter,type MeanCenter,meanCenterReceipt} from './mean-center.js';
import {snapToNetwork} from './network-snap.js';
import {nearestAlongStreets} from './street-routes.js';
import {GRID_METHOD,gridPoints} from './point-grid.js';
import {reachableNodes} from './reachable-nodes.js';
import type {DisplayValue,Receipt} from './results.js';
import type {Boundary,PointCollection,PointFeature,Scalar,NamedCandidate,StatedTime,DistanceUnit,WorkflowNode} from './types.js';
import type {StepContext} from './core.js';
import {TYPES,nearestPlaces} from './core.js';

/** THE ISOCHRONE IN A RUN, WATCHED AND STOPPABLE (0.238 item 13, 2026-12-29; the practitioner: "Yes"): with no count of
 *  sites and no budget on the whole run, a long one says how many sites it has done, and Stop ends its worker. */
async function isochroneInRun(node:WorkflowNode<'isochrone'>,sites:PointCollection,network:Network):Promise<Polygons>{
  const stopped=new AbortController(),label=node.params.label||'Network isochrone';
  let done=0,of=sites.features.length;
  const report=()=>runDetail({nodeId:node.id,label,done,of,what:'sites',verb:'Computing',stop:()=>stopped.abort()});
  report();
  try{
    return await computeIsochrone(sites,network,node.params,stopped.signal,(d,t)=>{done=d;of=t;report();});
  }catch(error){
    if(stopped.signal.aborted)throw new Error(`"${label}" was stopped after ${done.toLocaleString('en')} of `
      +`${of.toLocaleString('en')} sites. Nothing it computed was kept.`);
    throw error;
  }finally{runDetail(null);}
}

export async function runMeanCenter(ctx:StepContext<'mean_center'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  value=computeMeanCenter(inputs.points,node.params);receipts.push(meanCenterReceipt(node,value as MeanCenter,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='points')!.from));return value;
}

export async function runGeomask(ctx:StepContext<'donut_geomask'|'aggregate_points_to_h3_cell'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  const bounds=inputs as unknown as {area?:{boundary:Boundary};polygons?:{features?:{geometry?:Boundary|null}[]};water?:{features?:{geometry?:Boundary|null}[]}};
  const shapes=(layer?:{features?:{geometry?:Boundary|null}[]})=>(layer?.features??[]).map(f=>f.geometry).filter((g):g is Boundary=>g?.type==='Polygon'||g?.type==='MultiPolygon');
  let bounded:BoundedDonut|undefined;
  const port=(name:string)=>workflow.edges.find(e=>e.to===node.id&&e.port===name)?.from;
  // THE LAKES HELD FOR A PICKED STUDY AREA, without being asked (TODO item 42), where no water is connected.
  let held:HeldWater|null=null;
  if(node.type==='donut_geomask'&&node.params.heldWater!==false&&!bounds.water&&port('area')){
    const area=workflow.nodes.find(n=>n.id===port('area'));
    const b=area?.type==='study_area'?(area.params as {boundary?:{boundaryID?:string;unitID?:string}}).boundary:undefined;
    if(b?.boundaryID&&heldWaterLevel(b.boundaryID))held=await heldWater(b.boundaryID,(b.unitID??'').split(' ').filter(Boolean));
  }
  if(node.type==='donut_geomask'&&(bounds.area||bounds.polygons||bounds.water)){
    // ONE BOUNDARY, NOT TWO, as on Keep points inside the area: inside one and outside the other has no single answer.
    if(bounds.area&&bounds.polygons)throw new Error('Keep the points within a study area or a polygon layer, not both: '
      +'with two boundaries a point inside one and outside the other has no single answer. Disconnect one of them.');
    const made=moveDonutBounded(inputs.points,node.params,bounds.area?[bounds.area.boundary]:shapes(bounds.polygons),held?.shapes??shapes(bounds.water));bounded=made;
    // NAMED, NEVER DROPPED: each point not kept inside flags the widget (`dataIssues`), as the receipt states it.
    value=made.notKept.length?{...made.collection,issuedBy:node.id,dataIssues:made.notKept.map(x=>({field:`Moved location ${x.index+1}`,
      why:'boundary' as const,kind:'PointNotKeptInside' as const,count:1,of:made.collection.features.length,records:[x.index],says:notKeptSays(x.reason)}))}:made.collection;
  }else value=node.type==='donut_geomask'?moveDonut(inputs.points,node.params):aggregateHex(inputs.points,node.params);
  receipts.push(privacyReceipt(node,runId,port('points')!,inputs.points.features.length,value as PointCollection|Polygons,inputs.points,
    bounded&&{result:bounded,within:port('area')??port('polygons'),water:port('water'),...(held?.shapes.length?{heldWater:held}:{})}));return value;
}

export async function runFillInteriorGaps(ctx:StepContext<'fill_interior_gaps'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  const made=fillInteriorGaps(inputs.polygons,node,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='polygons')!.from);
  value=made.value;receipts.push(made.receipt);return value;
}

export async function runReachableNodes(ctx:StepContext<'reachable_nodes'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  const made=reachableNodes(inputs.sites,inputs.network,node,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='sites')!.from);
  value=made.value;receipts.push(made.receipt);return value;
}

export async function runSnapToNetwork(ctx:StepContext<'snap_to_network'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  const made=snapToNetwork(inputs.sites,inputs.network,node,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='sites')!.from);
  value=made.value;receipts.push(made.receipt);return value;
}

export async function runTravelOverGround(ctx:StepContext<'travel_over_ground'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  // THE PLACES ARE THE SOURCE the receipt cites: the answer is written onto them, and the friction surface and
  // the origins are named in the facts rather than claimed as what this layer derives from.
  const {travelValue}=await import('./friction-travel.js');
  const edge=workflow.edges.find(e=>e.to===node.id&&e.port==='places');
  if(!edge)throw new Error('Connect the places to answer for to this step’s Places port.');
  const made=travelValue(inputs.friction as never,inputs.origins as never,inputs.places as never,node,runId,edge.from);
  value=made.value as unknown as DisplayValue;receipts.push(made.receipt);return value;
}

export async function runSummarizeCombinedArea(ctx:StepContext<'summarize_combined_area'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  // Given areas it combines areas; given polygons it combines polygons. Same widget, same
  // sentence -- "overlapping and touching areas become one" -- and the output is whatever
  // kind went in, so a merged study area can be given to everything a study area feeds.
  if(node.params.yields==='area'){
    const merged=combineAreas(node,[inputs.area,inputs.area2],runId);
    value=merged.value;receipts.push(merged.receipt);return value;
  }
  const made=combinedArea(inputs.polygons,node,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='polygons')!.from);
  value=made.value;receipts.push(made.receipt);return value;
}

export async function runSummarizeHull(ctx:StepContext<'summarize_hull'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  const made=convexHull(inputs.points,node,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='points')!.from);
  value=made.value;receipts.push(made.receipt);return value;
}

export async function runFindHealthFacilities(ctx:StepContext<'find_health_facilities'>):Promise<unknown>{
  const {inputs,node,receipts,runId}=ctx;
  let value:unknown;
  // FROM A LIST (experiment 190): the table's names matched to registers; otherwise the facilities inside the area.
  if(node.params.mode==='list'){const got=listFacilitiesValue(node,inputs.list,
    facilityRegisters.registers as RegisterEntry[],runId);value=got.value as unknown as DisplayValue;receipts.push(got.receipt as unknown as Receipt);return value;}
  const got=facilitiesValue(node,runId);value=got.value;receipts.push(got.receipt);return value;
}

export async function runBufferPoint(ctx:StepContext<'buffer_point'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  // WHICH STEPS WOULD WINDOW A GRID THROUGH THIS SCOPE. The one-degree limit exists for them and for nothing
  // else, so a workflow with no raster in it is not held to it.
  const rasterSteps=workflow.nodes.filter(n=>n.type==='raster_input'||n.type==='clip_raster'||n.type==='sample_raster')
    .map(n=>n.params.label||TYPES[n.type].title);
  const made=bufferFeatures(
  {points:inputs.points,lines:(inputs as unknown as {lines?:import('./types.js').LineLayer}).lines,
    polygons:inputs.polygons},node,runId,{rasterSteps});
  value=made.value as unknown as DisplayValue;receipts.push(made.receipt);return value;
}

export async function runCatchmentSteps(ctx:StepContext<'network_input'|'voronoi'|'isochrone'|'clip_polygons'|'summarize_points_to_polygon'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  if(node.type==='network_input'){
    // An EMPTY network is almost always one that has not been downloaded, and acquiring it
    // is a separate, explicit action -- a button in the Inspector, not part of Run. Saying
    // only what the value lacks sent the practitioner round three times on 2026-10-19,
    // redownloading an area the span cap had refused and reading "needs at least one
    // junction" each time. The refusal now names the action.
    // BUILT FROM A LINE LAYER when the workflow runs, so a river or a crossing redrawn upstream is the network here.
    if(node.params.inputMethod==='lines'){
      const layer=(inputs as unknown as {lines?:import('./types.js').LineLayer}).lines;
      if(!layer?.features?.length)throw new Error(`"${node.params.label}" builds its network from a line layer. Connect a Line layer that holds lines to its lines input.`);
      const built=networkFromLines(layer,String(workflow.nodes.find(n=>n.id===workflow.edges.find(e=>e.to===node.id&&e.port==='lines')?.from)?.params.label??'lines'));
      validateNetwork(built);
      receipts.push(catchmentReceipt(node,built,runId,workflow.edges.filter(e=>e.to===node.id).map(e=>e.from)));return built;
    }
    const network=node.params.data;
    if(!network?.nodes?.length&&!network?.edges?.length)
      throw new Error(node.params.inputMethod==='file'
        ?`"${node.params.label}" has no street network yet. Select it and upload a GraphML or JSON file; running does not import one.`
        :node.params.inputMethod==='extract'
        ?`"${node.params.label}" has no street network yet. Select it and choose a published .osm.pbf extract; running the workflow does not read one.`
        :`"${node.params.label}" has no street network yet. Select it and download one in Configure\u2026 \u2014 running the workflow does not start the download.`);
    // CHECKED ONCE FOR WHAT IT IS (experiment 252): its content key goes with it, so the steps after it keep their work by it.
    knowNetworkKey(network,node.params.dataRef);
    keptByNetwork('checked',network,()=>{validateNetwork(network);networkWork.checked++;return true;});
  }
  // THE RUN'S OWN COPY, passed on (experiment 252): the run already works on a copy of the workflow, and copying the
  // network again took 586 ms on the DRC example's 119 MB network.
  value=node.type==='network_input'?node.params.data:node.type==='voronoi'?voronoi(inputs.sites,inputs.area.boundary,node.params.zone,node.params.hemisphere):node.type==='isochrone'?await isochroneInRun(node,inputs.sites,inputs.network):node.type==='clip_polygons'?clipPolygons(inputs.polygons,inputs.area.boundary):summarizePolygons(inputs.polygons,inputs.points,node.params);
  if(node.type==='voronoi'||node.type==='isochrone')(value as Polygons).siteSourceNodeId=workflow.edges.find(e=>e.to===node.id&&e.port==='sites')!.from;
  // THE POINTS SUMMARIZED, NAMED BY THEIR LAYER (2026-11-27), so a Map draws them as that layer: its size, colour and
  // shape as set in Map's Configure…, the same in the preview and the result.
  if(node.type==='summarize_points_to_polygon'){const from=workflow.edges.find(e=>e.to===node.id&&e.port==='points')?.from,source=workflow.nodes.find(n=>n.id===from);
    if(from)(value as Polygons).observationsFrom={id:from,label:(source?.params as {label?:string}|undefined)?.label||from};}
  receipts.push(catchmentReceipt(node,value as Polygons|Network,runId,workflow.edges.filter(e=>e.to===node.id).map(e=>e.from)));return value;
}

export async function runJoinTableToArea(ctx:StepContext<'join_table_to_area'>):Promise<unknown>{
  const {inputs,joins,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  // THE NAMES HAVE TO BE THERE. An area drawn by hand has no named parts, so there is
  // nothing to key on and saying so is better than matching nothing and drawing an empty
  // choropleth that looks like a finding.
  const layer=inputs.polygons as unknown as import('./catchments.js').Polygons|undefined;
  if(layer&&inputs.area)throw new Error('Connect a study area or a polygon layer to join to, not both.');
  if(!layer&&!inputs.area)throw new Error('Connect a study area or a polygon layer to join to.');
  const units=layer?layer.features.map(f=>({id:String(f.id),name:String(f.name)}))
    :(inputs.area as {units?:{id:string;name:string;code?:string}[]}).units;
  if(!units?.length)throw new Error('This study area has no named parts to join to. Acquire a boundary whose features carry names, or import one from a file and choose the name column.');
  // `records`, not `table`: `inputs` is keyed by PORT name, and the port is called records
  // to match every other widget that takes rows. Reading `inputs.table` here cost a run
  // that failed with "Cannot read properties of undefined" and named neither port.
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  const keyField=node.params.keyField||keyColumnForRun(table,units,node.params.normalisation??'fuzzy',node.params.valueColumn);
  const joined=joinTableToAreas(units,table,
    {keyField,normalisation:node.params.normalisation,
      categoryField:node.params.categoryField,frameField:node.params.frameField,
      ...(node.params.valueColumn?{valueColumn:node.params.valueColumn}:{})});
  joins[node.id]=joined;
  value=layer?joinedPolygons(undefined,joined,node.params.label,
    layer.features.map(f=>f.geometry as import('./types.js').Boundary),
    layer.features.map(f=>(f as unknown as {properties?:Record<string,Scalar>}).properties??{}))
    :joinedPolygons(inputs.area.boundary,joined,node.params.label);
  receipts.push(areaJoinReceipt(node,joined,runId,
    workflow.edges.find(e=>e.to===node.id&&e.port==='records')!.from,
    workflow.edges.find(e=>e.to===node.id&&(e.port==='area'||e.port==='polygons'))!.from));
  return value;
}

export async function runClipPointsToArea(ctx:StepContext<'clip_points_to_area'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  // ONE MASK, NOT TWO. Both connected is ambiguous -- a point inside the area and outside every polygon has
  // two answers -- so it is refused rather than resolved by a rule nobody chose.
  const layer=(inputs as unknown as {polygons?:{features?:{id?:unknown;name?:unknown;geometry:never}[]}}).polygons;
  if(layer&&inputs.area)throw new Error('Connect a study area or a polygon layer to keep points inside, not both: '
    +'with two masks a point inside one and outside the other has no single answer. Disconnect one of them.');
  if(!layer&&!inputs.area)throw new Error('Connect the study area, or the polygon layer, the points are kept inside.');
  const clipped=layer
    ?clipPointsToPolygons(inputs.points,layer as never,node.params.keepBoundary!==false,
      node.params.insideAttribute?.trim()||'inside_polygon',
      {...(node.params.carryColumns?.length?{carry:node.params.carryColumns}:{}),...(node.params.keepOutside?{keepOutside:true}:{})})
    :clipPointsToArea(inputs.points,inputs.area.boundary,node.params.keepBoundary!==false);
  // THE MASK IS WHICHEVER IS CONNECTED, for the message and the receipt as for the clip (reported 2026-11-28: a polygon
  // layer alone was clipped by, then the study area it did not have was read, and every such run failed).
  const maskEdge=workflow.edges.find(e=>e.to===node.id&&e.port===(layer?'polygons':'area'));
  const maskNode=workflow.nodes.find(n=>n.id===maskEdge?.from);
  const maskLabel=layer?((layer as {label?:string}).label||(maskNode?.params as {label?:string}|undefined)?.label||'the polygon layer')
    :(inputs.area.label||'the study area');
  if(!clipped.collection.features.length)throw new Error(
    `No points fall inside "${maskLabel}". `
    +`${clipped.outside} of ${clipped.inside+clipped.boundary+clipped.outside+clipped.missing} are outside it`
    +(clipped.missing?` and ${clipped.missing} carry no usable location`:'')+`. `
    +`Check that the area is the one you meant.`);
  const pointsEdge=workflow.edges.find(e=>e.to===node.id&&e.port==='points');
  receipts.push(clipPointsReceipt(node,clipped,runId,maskEdge?.from??node.id,pointsEdge?.from??node.id,
    layer?undefined:inputs.area.areaFacts,layer?{kind:'polygons',label:maskLabel}:undefined));
  const from=inputs.points as unknown as {sourceNodeId?:string;sourceKind?:string};
  value={...clipped.collection,sourceNodeId:from.sourceNodeId??node.id,
    sourceKind:from.sourceKind??'input-points',
    // SHOWN, NOT PASSED ON. The excluded points ride on the value so a map can draw them in
    // the Outside colour it already has, while every widget downstream receives only the
    // features that are in the area. A count says how many were lost; the points say
    // whether losing them was right, and a cluster over one border reads differently from
    // a scatter in all directions.
    ...(node.params.showExcluded!==false&&clipped.excluded.length?{excludedPoints:clipped.excluded}:{}),
  } as unknown as DisplayValue;
  return value;
}

export async function runMeasureDistance(ctx:StepContext<'measure_distance'>):Promise<unknown>{
  const {inputs,node}=ctx;
  let value:unknown;
  const named=node.params.named;
  if(named&&(!named.pointColumn||!named.candidateColumn))
    throw new Error(`Choose the column ${!named.pointColumn?'the point names its candidate in':'holding the candidate\u2019s name'} in this step\u2019s Configure…`);
  if(node.params.every){
    if(inputs.network)throw new Error('Every candidate is measured in a straight line. Disconnect the street network, or choose the nearest candidate in this step\u2019s Configure…');
    if(named)throw new Error('Choose every candidate or the one each point names in this step\u2019s Configure…, not both.');
    const {table}=everyPair(inputs.points,inputs.candidates,node.params.unit,node.params.candidateFilter);
    return table;
  }
  // ALONG THE STREETS where a network is connected (0.215): src/street-routes.ts.
  if(inputs.network)return measureAlongStreets(ctx);
  const stated=node.params.statedTime;
  const problem=stated&&statedTimeProblem(stated);
  if(problem)throw new Error(problem);
  const searched=nearestPlaces(inputs.points,inputs.candidates,node.params.unit,node.params.candidateFilter,node.params.named);
  const narrowed=node.params.candidateFilter?.length
    ? ` Candidates narrowed by ${node.params.candidateFilter.map(c=>`${c.field} ${c.comparator==='in'?'in':'not in'} {${c.values.join(', ')}}`).join('; ')}: ${searched.eligibleCount} of ${searched.candidateCount} eligible.`
    : '';
  // `locationSource` says where the subjects came from, which `access` carried and a general
  // search should too: a reader of a distance wants to know what was measured, not only from
  // what. Carried here so the value stays thin -- it is the points input's own provenance.
  const from=inputs.points as unknown as {sourceNodeId?:string; sourceKind?:string};
  const rows=stated?searched.rows.map(r=>({...r,...statedMinutes(r.distance,node.params.unit,stated)})):searched.rows;
  value={rows,centers:inputs.candidates.features,
    method:`Geodesic distance on the WGS84 ellipsoid (Karney, GeographicLib 2.2.0); CRS84 longitude/latitude; distances in ${node.params.unit}.${narrowed}${namedSaid(node.params.named,searched.namedSeveral)}${stated?' '+statedSaid(stated):''}`,
    candidateCount:searched.candidateCount,eligibleCount:searched.eligibleCount,
    locationSource:{nodeId:from.sourceNodeId,kind:from.sourceKind==='generated-grid'?from.sourceKind:'input-points'}} as unknown as DisplayValue;
  return value;
}

/** WHAT IS WRONG WITH A STATED TIME, or nothing (review of PR #50): a workflow read from a file can carry any number.
 *  Each a number above 0 and finite; a low and a high around the central one, so the low minutes are the fewest. */
export function statedTimeProblem(stated:StatedTime):string|undefined{
  const what=stated.by==='speed'?'speed':'time';
  const ok=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>0;
  if(!ok(stated.central))return `State the central ${what} in this step\u2019s Configure…`;
  for(const k of ['low','high'] as const)if(stated[k]!==undefined&&!ok(stated[k]))
    return `The ${k} ${what} stated, ${String(stated[k])}, is not a ${what} above 0. Set it again in this step\u2019s Configure…`;
  if(stated.low!==undefined&&stated.low>stated.central||stated.high!==undefined&&stated.high<stated.central)
    return `The stated ${what}s are out of order: low ${stated.low??'none'}, central ${stated.central}, high ${stated.high??'none'}. `
      +`The low is at most the central and the high at least it. Set them again in this step\u2019s Configure…`;
  return undefined;
}

/** A LEG'S MINUTES AS STATED (0.229): the stated time itself, or the distance at the stated speed, the high speed giving
 *  the low minutes. A row with no distance gets none. */
export function statedMinutes(distance:number|null,unit:DistanceUnit,stated:StatedTime):{minutes?:number;minutesLow?:number;minutesHigh?:number}{
  if(typeof distance!=='number'||!Number.isFinite(distance))return {};
  const km=unit==='metres'?distance/1000:distance;
  const at=(v:number)=>stated.by==='time'?v:km/v*60;
  const range=typeof stated.low==='number'&&typeof stated.high==='number';
  return {minutes:at(stated.central),...(range?stated.by==='time'?{minutesLow:at(stated.low!),minutesHigh:at(stated.high!)}
    :{minutesLow:at(stated.high!),minutesHigh:at(stated.low!)}:{})};
}
/** The stated time, said in the method, with where it comes from. */
export function statedSaid(stated:StatedTime):string{
  const range=typeof stated.low==='number'&&typeof stated.high==='number'?` (${stated.low} to ${stated.high})`:'';
  return (stated.by==='time'?`Minutes: ${stated.central} minutes${range}`:`Minutes: the distance at ${stated.central} km an hour${range}`)
    +`, as stated: ${stated.source.trim()||'no source given'}.`;
}
/** THE CANDIDATE EACH POINT NAMES, said in the method (0.217). */
function namedSaid(named:NamedCandidate|undefined,several:number):string{
  if(!named)return '';
  return ` Each point measured to the candidate it names, its ${named.pointColumn} matched to the candidate's ${named.candidateColumn} as written, not to the nearest; a point naming none, or a name no candidate carries, has no distance.`
    +(several?` ${several} point${several===1?'':'s'} named more than one candidate, and ${several===1?'was':'were'} measured to the nearer.`:'');
}
/** How many points and candidates joined the largest part past a nearer junction on another (0.216). */
function passedOverSaid({points,candidates}:{points:number;candidates:number}):string{
  const said=[points?`${points} point${points===1?'':'s'}`:'',candidates?`${candidates} candidate${candidates===1?'':'s'}`:''].filter(Boolean);
  return `${said.join(' and ')} joined the largest part past a nearer junction on a part not joined to it; the walk to the junction joined is charged as D1 or D3.`;
}

function measureAlongStreets(ctx:StepContext<'measure_distance'>):unknown{
  const {inputs,node}=ctx,p=node.params;
  // A SPEED SET THAT IS NOT A SPEED is said before anything is measured (review of PR #50), not used as the engine's.
  const unusable=notSpeeds(p.roadSpeedsKmh);
  if(unusable.length)throw new Error(`Speeds set for D2\u2019s time that are not speeds above 0 in km an hour: ${unusable.join(', ')}. `
    +'Set them again in this step\u2019s Configure…');
  const searched=nearestAlongStreets(inputs.points,inputs.candidates,inputs.network,{unit:p.unit,candidateFilter:p.candidateFilter,speedMPerMin:p.speedMPerMin,named:p.named,roadSpeedsKmh:p.roadSpeedsKmh});
  const narrowed=p.candidateFilter?.length
    ? ` Candidates narrowed by ${p.candidateFilter.map(c=>`${c.field} ${c.comparator==='in'?'in':'not in'} {${c.values.join(', ')}}`).join('; ')}: ${searched.eligibleCount} of ${searched.candidateCount} eligible.`
    : '';
  const from=inputs.points as unknown as {sourceNodeId?:string; sourceKind?:string};
  return {rows:searched.rows,centers:inputs.candidates.features,routes:searched.routes,
    method:`Along the streets: D1 from each point to its nearest junction and D3 from a candidate's nearest junction to it, `
      +`each junction the nearest on the network's largest connected part, as OSMnx keeps it; `
      +`geodesics on the WGS84 ellipsoid (Karney, GeographicLib 2.2.0); D2 the least total of the streets' stated lengths `
      +`between them, by Dijkstra; ${p.named?'of the candidates a point names, ':''}the nearest candidate the one whose D1 + D2 + D3 is least. Each street is followed one `
      +`way where the network says so. A route is drawn junction to junction, so where a network's chains between `
      +`junctions were collapsed its bends are not drawn. Distances in ${p.unit}`
      +(p.speedMPerMin?`; minutes at ${p.speedMPerMin} m/min over all three legs.`:'.')
      +(searched.rows.some(r=>typeof r.d2Minutes==='number')?` D2's time: each road at the speed posted on it where OpenStreetMap has one, `
        +`otherwise at its class speed, ${roadSpeedsWords(p.roadSpeedsKmh)}; 2 seconds at each traffic signal entered; `
        +`private roads, rest areas and service areas are driven.`:'')
      +(searched.passedOver.points+searched.passedOver.candidates?` ${passedOverSaid(searched.passedOver)}`:'')
      +(searched.unreached?` ${searched.unreached} point${searched.unreached===1?'':'s'} reached no candidate along the streets.`:'')
      +narrowed+namedSaid(p.named,searched.namedSeveral)+` Network: ${inputs.network.source}`,
    candidateCount:searched.candidateCount,eligibleCount:searched.eligibleCount,
    locationSource:{nodeId:from.sourceNodeId,kind:from.sourceKind==='generated-grid'?from.sourceKind:'input-points'}};
}

export async function runMeasureArea(ctx:StepContext<'measure_area'>):Promise<unknown>{
  const {inputs,node,receipts,runId}=ctx;
  let value:unknown;
  const computed=measureArea(node,inputs.area,runId);value=computed.value;receipts.push(computed.receipt);return value;
}

export async function runPointGrid(ctx:StepContext<'point_grid'>):Promise<unknown>{
  const {inputs,node,receipts,runId}=ctx;
  let value:unknown;
  const rows=gridPoints(inputs.area.boundary,node.params.spacingM);
  const features:PointFeature[]=rows.map(p=>({type:'Feature',id:p.id,properties:{name:p.name,samplingBasis:'regular-grid'},geometry:{type:'Point',coordinates:[...p.coordinates]}}));
  const step='<urn:fieldwork:run:'+runId+':grid:'+node.id+'>',dataset='<urn:fieldwork:run:'+runId+':output:'+node.id+'>';
  let facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix geo: <http://www.opengis.net/ont/geosparql#>.\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.\n'+step+' a fw:GridSampleGeneration; prov:used <'+inputs.area.areaId+'>; fw:spacingMetres '+node.params.spacingM+'; fw:generatedRecordCount '+rows.length+'.\n'+dataset+' a geo:FeatureCollection, prov:Entity; prov:wasGeneratedBy '+step+'.\n';
  for(const point of rows){const feature='<urn:fieldwork:run:'+runId+':grid:'+node.id+':'+point.id+'>';facts+=dataset+' rdfs:member '+feature+'.\n'+feature+' a geo:Feature; geo:hasGeometry [ a geo:Geometry; geo:asWKT '+JSON.stringify('<http://www.opengis.net/def/crs/OGC/1.3/CRS84> POINT ('+point.coordinates.join(' ')+')')+'^^geo:wktLiteral ].\n';}
  receipts.push({nodeId:node.id,kind:'computation',facts,rules:'',input:facts,conclusions:[],method:GRID_METHOD});
  value={...inputs.area,type:'FeatureCollection' as const,features,rows,sourceNodeId:node.id,sourceKind:'generated-grid',spacingM:node.params.spacingM} as unknown as DisplayValue;
  return value;
}
