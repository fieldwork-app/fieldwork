import {geodesicMetres} from './earth.js';
import {kernelHere} from './kernel-handle.js';
import {latLngToCell,cellToBoundary,cellToLatLng} from 'h3-js';
import type {PointCollection,PointFeature,Position,WorkflowNode} from './types.js';
import type {Polygons} from './catchments.js';
import type {Receipt} from './results.js';

export function validatePrivacyNode(node:WorkflowNode):void {
  if(node.type!=='donut_geomask'&&node.type!=='aggregate_points_to_h3_cell')return;
  if(typeof node.params.label!=='string'||!node.params.label.trim()||node.params.label.length>100)throw new Error('Name the geoprivacy operation using 1–100 characters.');
  if(node.type==='donut_geomask'){
    const {innerM,outerM,seed}=node.params;
    if(!Number.isFinite(innerM)||!Number.isFinite(outerM)||innerM<0||outerM<=innerM||outerM>5000||!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw new Error('Use a 0–5,000 m donut with outer radius greater than inner radius and a 32-bit demonstration seed.');
    const draw=node.params.radialDraw;
    if(draw!==undefined&&draw!=='distance'&&draw!=='area')throw new Error('Draw the distance evenly over the distance or over the ring\u2019s area.');
  }else if(!Number.isInteger(node.params.resolution)||node.params.resolution<0||node.params.resolution>15||!Number.isInteger(node.params.minOccupancy)||node.params.minOccupancy<2||node.params.minOccupancy>100)throw new Error('Use H3 resolution 0–15 and minimum cell occupancy 2–100.');
}
function located(input:PointCollection):PointFeature[]{
  if(!input?.features?.length||input.features.some(f=>!f.geometry))throw new Error('Geoprivacy operations require 1 or more points with known coordinates. Review missing locations separately.');
  return input.features;
}
export function moveDonut(input:PointCollection,params:WorkflowNode<'donut_geomask'>['params']):PointCollection{
  validatePrivacyNode({id:'check',type:'donut_geomask',x:0,y:0,params});
  // A seeded bearing and a distance in the band, then the WGS84 geodesic that far: kernel/src/donut.rs since 2026-12-11
  // (TODO item 4), one call for every point, the same points to the bit as the TypeScript (tests/small-ports-kernel.test.mjs).
  const points=located(input),k=kernelHere(),n=points.length;
  if(!k.donut_prepare(n))throw new Error(`${n.toLocaleString('en')} points are more than the kernel's memory holds.`);
  const at=new Float64Array(k.memory.buffer,k.donut_ptr(),2*n);
  points.forEach((f,i)=>{at[2*i]=f.geometry!.coordinates[0]!;at[2*i+1]=f.geometry!.coordinates[1]!;});
  // EVEN OVER THE DISTANCE unless the step says area (gis-7, TODO item 21, 2026-12-20): unset is the draw every masked
  // export before then used, kept so a saved workflow moves its points where it always did.
  k.donut_run(params.innerM,params.outerM,params.seed>>>0,params.radialDraw==='area'?1:0);
  const moved=new Float64Array(k.memory.buffer,k.donut_ptr(),2*n);
  return {type:'FeatureCollection',features:points.map((_,i)=>
    ({type:'Feature' as const,id:`moved-${i+1}`,properties:{name:`Moved location ${i+1}`},geometry:{type:'Point' as const,coordinates:[moved[2*i]!,moved[2*i+1]!] as Position}}))};
}
export function aggregateHex(input:PointCollection,params:WorkflowNode<'aggregate_points_to_h3_cell'>['params']):Polygons{
  validatePrivacyNode({id:'check',type:'aggregate_points_to_h3_cell',x:0,y:0,params});const groups=new Map<string,number>();
  for(const f of located(input)){const [lon,lat]=f.geometry!.coordinates,id=latLngToCell(lat,lon,params.resolution);groups.set(id,(groups.get(id)||0)+1);}
  const kept=[...groups].filter(([,count])=>count>=params.minOccupancy).sort(([a],[b])=>a.localeCompare(b));
  return {kind:'hexbin',valueName:'Points in the cell',features:kept.map(([id,count])=>({id,siteId:id,name:`H3 cell ${id}`,count,value:count,geometry:{type:'Polygon',coordinates:[cellToBoundary(id,true) as Position[]]}})),sites:kept.map(([id])=>{const [lat,lon]=cellToLatLng(id);return {type:'Feature',id,properties:{name:`H3 cell ${id}`},geometry:{type:'Point',coordinates:[lon,lat]}};}),crs:'OGC:CRS84',method:`H3 cell aggregation, resolution ${params.resolution}; minimum occupancy ${params.minOccupancy}`,notes:[`${groups.size-kept.length} sparse cells omitted. Occupancy is not an anonymity guarantee.`],summary:{records:input.features.length,matched:kept.reduce((sum,[,count])=>sum+count,0),unmatched:input.features.length-kept.reduce((sum,[,count])=>sum+count,0),missingLocation:0,multiple:0,valueField:''}};
}
/** HOW FAR EACH POINT MOVED, least, median and most (2026-11-30, Compare point sets retired;
 *  docs/audits/compare-point-sets-retirement.md). Only the step that moved the points can pair each with its own original:
 *  the moved layer carries nothing that points back, on purpose, and the nearest moved point to an original is mostly
 *  another one's (12.3 m against 88.3 m on Snow's deaths). The geodesic distance on the ellipsoid the donut is drawn
 *  on, so the band lies inside the radii asked for. The band alone is stated; no point's own distance is. */
export function displacementBand(input:PointCollection,output:PointCollection):{minimum:number;median:number;maximum:number}|undefined{
  if(!input?.features?.length||input.features.length!==output.features.length)return undefined;
  const metres=input.features.map((f,i)=>geodesicMetres(f.geometry!.coordinates,output.features[i]!.geometry!.coordinates)).sort((a,b)=>a-b);
  return {minimum:metres[0]!,median:metres[(metres.length-1)>>1]!,maximum:metres.at(-1)!};
}
/** HOW MANY ORIGINALS LIE NEARER EACH MOVED POINT THAN ITS OWN, in input order (TODO item 21's plan (b), 2026-12-20):
 *  kernel/src/donut.rs#donut_nearer. One more is the point's spatial k. Only the step that moved the points can pair them. */
export function nearerOriginals(input:PointCollection,output:PointCollection):number[]|undefined{
  if(!input?.features?.length||input.features.length!==output.features.length)return undefined;
  const k=kernelHere(),n=input.features.length;
  if(!k.donut_pairs_prepare(n))throw new Error(`${n.toLocaleString('en')} points are more than the kernel's memory holds.`);
  const at=new Float64Array(k.memory.buffer,k.donut_pairs_ptr(),7*n);
  input.features.forEach((f,i)=>{at[2*i]=f.geometry!.coordinates[0]!;at[2*i+1]=f.geometry!.coordinates[1]!;});
  output.features.forEach((f,i)=>{at[2*n+2*i]=f.geometry!.coordinates[0]!;at[2*n+2*i+1]=f.geometry!.coordinates[1]!;});
  k.donut_nearer();
  return Array.from(new Float64Array(k.memory.buffer,k.donut_pairs_ptr()+48*n,n));
}
/** What a reader matching each moved point to its nearest original would find: how many moved points have their own
 *  original nearest (spatial k of 1), and the median k, the lower middle value at an even count. A teaching measure: it
 *  counts points, not the people living around them. */
export function spatialK(input:PointCollection,output:PointCollection):{ownNearest:number;median:number;count:number}|undefined{
  const nearer=nearerOriginals(input,output);
  if(!nearer)return undefined;
  const k=nearer.map(c=>c+1).sort((a,b)=>a-b);
  return {ownNearest:k.filter(v=>v===1).length,median:k[(k.length-1)>>1]!,count:k.length};
}
export function privacyReceipt(node:WorkflowNode<'donut_geomask'|'aggregate_points_to_h3_cell'>,runId:string,sourceId:string,inputCount:number,output:PointCollection|Polygons,input?:PointCollection):Receipt{
  const activity=`urn:fieldwork:run:${runId}:output:${node.id}:activity`,entity=`urn:fieldwork:run:${runId}:output:${node.id}`;
  const type=node.type==='donut_geomask'?'DonutGeomasking':'HexAggregation';
  const features=node.type==='donut_geomask'?(output as PointCollection).features:(output as Polygons).features;
  const outputCount=features.length;
  const band=node.type==='donut_geomask'&&input?displacementBand(input,output as PointCollection):undefined;
  const k=node.type==='donut_geomask'&&input?spatialK(input,output as PointCollection):undefined;
  const metres=(m:number)=>`[ a qudt:QuantityValue; qudt:numericValue ${m.toFixed(9)}; qudt:unit <http://qudt.org/vocab/unit/M> ]`;
  const parameters=node.type==='donut_geomask'?`fw:innerRadius [ a qudt:QuantityValue; qudt:numericValue ${node.params.innerM}; qudt:unit <http://qudt.org/vocab/unit/M> ]; fw:outerRadius [ a qudt:QuantityValue; qudt:numericValue ${node.params.outerM}; qudt:unit <http://qudt.org/vocab/unit/M> ]; fw:randomSeed ${node.params.seed}; fw:radialDraw "${node.params.radialDraw??'distance'}"`
    +(band?`; fw:displacementMinimum ${metres(band.minimum)}; fw:displacementMedian ${metres(band.median)}; fw:displacementMaximum ${metres(band.maximum)}`:'')
    +(k?`; fw:ownOriginalNearestCount ${k.ownNearest}; fw:spatialKMedian ${k.median}`:'')
    :`fw:h3Resolution ${node.params.resolution}; fw:minimumOccupancy ${node.params.minOccupancy}`;
  let facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix geo: <http://www.opengis.net/ont/geosparql#>.\n@prefix qudt: <http://qudt.org/schema/qudt/>.\n<${activity}> a fw:${type}, prov:Activity; prov:used <urn:fieldwork:run:${runId}:output:${sourceId}>; ${parameters}; fw:inputCount ${inputCount}; fw:outputCount ${outputCount}.\n<${entity}> a ${node.type==='donut_geomask'?'fw:MovedPointDataset':'fw:HexCellDataset'}, geo:FeatureCollection, prov:Entity; fw:recordCount ${outputCount}; prov:wasGeneratedBy <${activity}>; prov:wasDerivedFrom <urn:fieldwork:run:${runId}:output:${sourceId}>.\n`;
  for(const feature of features){const item=`${entity}:feature:${feature.id}`,geometry=`${item}:geometry`;
    const wkt=node.type==='donut_geomask'?`POINT (${(feature as PointFeature).geometry!.coordinates.join(' ')})`:`POLYGON (${(feature as Polygons['features'][number]).geometry.type==='Polygon'?(feature as Polygons['features'][number]).geometry.coordinates.map(r=>`(${r.map(c=>c.join(' ')).join(', ')})`).join(', '):''})`;
    facts+=`<${entity}> fw:member <${item}>.\n<${item}> a ${node.type==='donut_geomask'?'fw:MovedPoint':'fw:HexCell'}, geo:Feature; geo:hasGeometry <${geometry}>${node.type==='aggregate_points_to_h3_cell'?`; fw:recordCount ${(feature as Polygons['features'][number]).count}`:''}.\n<${geometry}> a geo:Geometry; geo:asWKT ${JSON.stringify('<http://www.opengis.net/def/crs/OGC/1.3/CRS84> '+wkt)}^^geo:wktLiteral.\n`;
  }
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],method:node.type==='donut_geomask'?'Reproducible educational displacement; seeded noncryptographic generator; no privacy guarantee.'
    +(band?` Each point moved ${band.minimum.toFixed(1)} to ${band.maximum.toFixed(1)} m, median ${band.median.toFixed(1)} m, along the geodesic on the WGS84 ellipsoid.`:'')
    +(k?` Nearest original its own: ${k.ownNearest} of ${k.count} moved points; originals at least as near, median ${k.median}.`:''):'H3 aggregation with sparse-cell omission; no anonymity guarantee.'};
}
