import {metricCRSAssertion} from './metric-crs.js';
import type {AreaValue} from './results.js';
import {geometryBounds} from './study-area.js';
import type {Boundary,Position,WorkflowNode} from './types.js';
import type {Catchment,Polygons} from './catchments.js';
import {metric} from './catchments.js';
import {ringAreaM2} from './convex-hull.js';
import type {Receipt} from './results.js';
import {unionPolygons} from './polygon-union.js';

type ClipPolygon=[number,number][][];

/** Overlapping and touching areas become one; separate areas stay separate.
 *
 *  GIS calls this dissolve. It answers "is anywhere reached", and deliberately not
 *  "how well is anywhere reached" — two catchments overlapping means two facilities
 *  cover the same ground, and combining them erases that. Both the summed area of
 *  the parts and the combined area are reported, so the overlap is a number rather
 *  than something a reader has to infer. */

const ringsOf=(geometry:Boundary):Position[][][]=>
  geometry.type==='MultiPolygon'?geometry.coordinates as Position[][][]
    :[geometry.coordinates as Position[][]];

export function validateCombinedAreaNode(node:WorkflowNode<'summarize_combined_area'>):void{
  const {zone,hemisphere}=node.params;
  if(!Number.isInteger(zone)||zone<1||zone>60||!['north','south'].includes(hemisphere))
    throw new Error('Choose a UTM zone from 1 to 60 and a hemisphere.');
  if(typeof node.params.label!=='string'||!node.params.label.trim()||node.params.label.length>60)
    throw new Error('Name the combined area using 1–60 characters.');
}

const netArea=(rings:Position[][]):number=>
  rings.reduce((net,ring,i)=>net+(i===0?ringAreaM2(ring):-ringAreaM2(ring)),0);

/** A VALUE READ AS A NUMBER: a number, or text that is one ("210"). Empty is no value; other text is not a number. */
export const numberOf=(v:unknown):number|'empty'|'text'=>{
  if(v===null||v===undefined||(typeof v==='string'&&!v.trim()))return 'empty';
  if(typeof v==='number')return Number.isFinite(v)?v:'text';
  if(typeof v==='string'&&Number.isFinite(Number(v.trim())))return Number(v.trim());
  return 'text';
};

/** DISSOLVE BY A COLUMN (gis-5, 2026-12-26; the practitioner chose Combined area to carry it, docs/directions.json
 *  `gis-5-tag-and-dissolve-extend-existing-widgets`): one polygon per value of the column, the union of the polygons
 *  holding it, with how many parts it holds and the sums of the number columns chosen, such as population. Polygons
 *  with no value are not dropped: they are combined into one polygon whose value is empty, and the notes say how many. */
function combinedByColumn(parts:Polygons['features'],node:WorkflowNode<'summarize_combined_area'>,runId:string,
  sourceNodeId:string,projection:ReturnType<typeof metric>,project:(rings:Position[][])=>ClipPolygon):{value:Polygons;receipt:Receipt}{
  const by=node.params.groupBy!,sum=node.params.sum??[];
  const columns=new Set(parts.flatMap(f=>Object.keys(f.properties??{})));
  const listed=()=>[...columns].join(', ')||'none';
  for(const c of [by,...sum])
    if(!columns.has(c))throw new Error(`"${c}" is not a column of the polygons. Their columns are ${listed()}.`);
  for(const c of sum){
    if(c===by)throw new Error(`"${c}" is the column combined by, and cannot also be summed.`);
    if(!parts.some(f=>typeof numberOf(f.properties?.[c])==='number')){
      const seen=[...new Set(parts.map(f=>f.properties?.[c]).filter(v=>numberOf(v)==='text').map(String))].slice(0,3);
      throw new Error(`"${c}" holds no numbers${seen.length?` (${seen.join(', ')}${seen.length===3?', …':''})`:''}, so it cannot be summed.`);
    }
  }
  if(by==='parts'||sum.includes('parts'))throw new Error('"parts" is the column that counts the polygons combined; rename yours to combine by it or sum it.');
  // GROUPS IN THE ORDER THEIR VALUES FIRST APPEAR, the value kept as the file wrote it.
  const groups=new Map<string,{value:import('./types.js').Scalar|null;members:typeof parts}>();
  for(const f of parts){
    const v=f.properties?.[by],empty=v===null||v===undefined||(typeof v==='string'&&!v.trim());
    const key=empty?'\u0000none':String(v);
    if(!groups.has(key))groups.set(key,{value:empty?null:v as import('./types.js').Scalar,members:[]});
    groups.get(key)!.members.push(f);
  }
  const empties:Record<string,number>={},texts:Record<string,string[]>={};
  let partsArea=0,totalArea=0,pieces=0;
  const features:Catchment[]=[...groups.values()].map((g,i)=>{
    const projected=g.members.flatMap(f=>ringsOf(f.geometry).map(project));
    const combined=(projected.length===1?[projected[0]]:unionPolygons(projected as Position[][][])) as ClipPolygon[];
    const area=combined.reduce((t,r)=>t+netArea(r),0);
    partsArea+=projected.reduce((t,r)=>t+netArea(r),0);totalArea+=area;pieces+=combined.length;
    const sums=Object.fromEntries(sum.map(c=>{let total=0;
      for(const f of g.members){const n=numberOf(f.properties?.[c]);
        if(typeof n==='number')total+=n;
        else if(n==='empty')empties[c]=(empties[c]??0)+1;
        else (texts[c]??=[]).push(String(f.properties?.[c]));}
      return [c,total];}));
    return {id:`combined-${i+1}`,name:g.value===null?`No ${by}`:String(g.value),siteId:`combined-${i+1}`,
      geometry:{type:'MultiPolygon',coordinates:combined.map(rings=>rings.map(r=>r.map(p=>projection.inverse(p))))},
      areaSquareMetres:Number(area.toFixed(2)),properties:{[by]:g.value,parts:g.members.length,...sums}};
  });
  const none=groups.get('\u0000none')?.members.length??0;
  const plural=(n:number,one:string,many:string)=>`${n.toLocaleString('en')} ${n===1?one:many}`;
  const notes=[
    `${plural(parts.length,'polygon','polygons')} combined by ${by} into ${plural(features.length,'polygon','polygons')} of ${plural(pieces,'separate piece','separate pieces')}, in ${projection.crs}.`,
    ...(none?[`${plural(none,'polygon has','polygons have')} no ${by}: combined into one polygon whose ${by} is empty.`]:[]),
    ...(sum.length?[`Summed: ${sum.join(', ')}.`]:[]),
    ...sum.flatMap(c=>[
      ...(empties[c]?[`${plural(empties[c]!,`${c} value is empty and adds`,`${c} values are empty and add`)} nothing.`]:[]),
      ...(texts[c]?.length?[`${plural(texts[c]!.length,`${c} value is`,`${c} values are`)} not a number (${[...new Set(texts[c])].slice(0,3).join(', ')}) and left out.`]:[])]),
    `The parts cover ${partsArea.toFixed(0)} m² between them and ${totalArea.toFixed(0)} m² once combined.`,
  ];
  const value:Polygons={features,sites:[],method:`Union of ${parts.length} areas by ${by} in ${projection.crs}`,crs:projection.crs,notes,
    siteSourceNodeId:sourceNodeId};
  const activity=`<urn:fieldwork:run:${runId}:${node.id}:combined>`;
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`${activity} a fw:CombinedArea, prov:Activity; fw:partCount ${parts.length}; fw:combinedPieceCount ${pieces}; `
    +`fw:groupedBy ${JSON.stringify(by)}; fw:groupCount ${features.length}; `
    +(sum.length?`fw:summedColumn ${sum.map(c=>JSON.stringify(c)).join(', ')}; `:'')
    +`fw:partsAreaSquareMetres ${partsArea.toFixed(2)}; fw:combinedAreaSquareMetres ${totalArea.toFixed(2)}; `
    +metricCRSAssertion(projection.crs)
    +`prov:used <urn:fieldwork:run:${runId}:${sourceNodeId}>.\n`;
  return {value,receipt:{nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`${value.method}. ${notes.slice(1).join(' ')}`}};
}

export function combinedArea(
  input:Polygons, node:WorkflowNode<'summarize_combined_area'>, runId:string, sourceNodeId:string,
):{value:Polygons;receipt:Receipt}{
  validateCombinedAreaNode(node);
  const {zone,hemisphere}=node.params;
  const parts=input.features.filter(f=>f.geometry);
  if(!parts.length)throw new Error('There are no areas to combine.');
  const projection=metric(zone,hemisphere);
  const project=(rings:Position[][]):ClipPolygon=>
    rings.map(r=>r.map(p=>projection.forward(p) as [number,number]));
  if(node.params.groupBy)return combinedByColumn(parts,node,runId,sourceNodeId,projection,project);
  const projected=parts.flatMap(f=>ringsOf(f.geometry).map(project));
  // In the kernel since gis-kernel-8 (2026-12-11), all at once: see polygon-union.ts.
  const combined=(projected.length===1?[projected[0]]:unionPolygons(projected as Position[][][])) as ClipPolygon[];
  // Net of holes, as the combined area is. Summing only outer rings here reported a
  // single hole-bearing area as overlapping itself: a 200 m square with a 50 m hole came
  // out as 40,000 m² of parts against 37,500 m² combined, and 2,500 m² "covered more than
  // once" with nothing to overlap. Reachable corridors keep their holes, so the isochrone
  // chain hit this on its union step.
  const partsArea=projected.reduce((total,rings)=>total+netArea(rings),0);
  const combinedAreaM2=combined.reduce((total,rings)=>total+netArea(rings),0);
  const geometry:Boundary={type:'MultiPolygon',
    coordinates:combined.map(rings=>rings.map(r=>r.map(p=>projection.inverse(p))))};
  const overlapM2=partsArea-combinedAreaM2;
  const notes=[
    `${parts.length} area${parts.length===1?'':'s'} combined into ${combined.length} separate piece${combined.length===1?'':'s'}, in ${projection.crs}.`,
    `The parts cover ${partsArea.toFixed(0)} m² between them and ${combinedAreaM2.toFixed(0)} m² once combined.`
      // Said only when there is something to say: "0 m² was covered more than once" is noise
      // on the common case, and both areas are already stated for anyone subtracting.
      +(overlapM2>=1?` ${overlapM2.toFixed(0)} m² was covered more than once.`:''),
    'Combining answers whether anywhere is covered, not how well. Two areas overlapping meant two things reached the same ground, and that is now gone.',
    'What distinguished the parts — which facility, which site — is discarded. That is the operation, not a defect.',
  ];
  const feature:Catchment={id:'combined',name:node.params.label,siteId:'combined',geometry,
    areaSquareMetres:Number(combinedAreaM2.toFixed(2))};
  const value:Polygons={features:[feature],sites:[],
    method:`Union of ${parts.length} areas in ${projection.crs}`,crs:projection.crs,notes,
    siteSourceNodeId:sourceNodeId};
  const activity=`<urn:fieldwork:run:${runId}:${node.id}:combined>`;
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix dcterms: <http://purl.org/dc/terms/>.\n`
    +`${activity} a fw:CombinedArea, prov:Activity; `
    +`fw:partCount ${parts.length}; `
    +`fw:combinedPieceCount ${combined.length}; `
    +`fw:partsAreaSquareMetres ${partsArea.toFixed(2)}; `
    +`fw:combinedAreaSquareMetres ${combinedAreaM2.toFixed(2)}; `
    +metricCRSAssertion(projection.crs)
    +`prov:used <urn:fieldwork:run:${runId}:${sourceNodeId}>.\n`;
  return {value,receipt:{nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`${value.method}. ${notes.slice(1).join(' ')}`}};
}

/** TWO STUDY AREAS ARE ONE STUDY AREA — the area half of the Combined area widget.
 *
 *  The practitioner, 2026-10-22: *"Can two adjacent study areas be merged as one polygon?"*, then,
 *  on being told the union widget could not be fed one: *"But a study area is a polygon."*, then
 *  *"So two study area polygons combined should still be a study area."*
 *
 *  All three sentences are the specification. The union that already existed -- Combined area --
 *  takes a POLYGONS result and returns one, which cannot then be given to the street network, the
 *  facilities or the clip, every one of which wants an AREA. So the merge is an area-to-area
 *  operation or it is of no use.
 *
 *  **Touching outlines are not dissolved.** Two provinces that share a border come in as two rings
 *  and stay as two rings: a published outline is somebody's record of where a boundary is, and
 *  welding two of them along a line they each describe slightly differently would invent a third
 *  line that no authority drew. For every question this application asks of a study area --
 *  is this point inside, what does the extract clip to, what is the bounding box -- a MultiPolygon
 *  of both answers exactly as a dissolved outline would. What it does not do is pretend the border
 *  is gone. */
export function combineAreas(node:WorkflowNode<'summarize_combined_area'>,parts:AreaValue[],runId:string):
  {value:AreaValue;receipt:Receipt}{
  const named=parts.filter(part=>part?.boundary);
  if(named.length<2)throw new Error('Connect two study areas to combine them.');
  const rings:Position[][][]=[];
  for(const part of named){
    const geometry=part.boundary;
    if(geometry.type==='Polygon')rings.push(geometry.coordinates as Position[][]);
    else for(const polygon of geometry.coordinates as Position[][][])rings.push(polygon);
  }
  const boundary:Boundary={type:'MultiPolygon',coordinates:rings};
  const areaId=`urn:fieldwork:run:${runId}:output:${node.id}`;
  const geometryId=`${areaId}:geometry`,activity=`${areaId}:combine`;
  const label=node.params.label?.trim()||named.map(part=>part.label).join(' + ');
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`@prefix geo: <http://www.opengis.net/ont/geosparql#>.\n`
    +`<${activity}> a fw:AreaCombination, prov:Activity; `
    +`fw:method "Outlines carried through unchanged as the parts of one MultiPolygon; touching "`
    +`"borders are not dissolved, because a published outline is a record of where a boundary is "`
    +`"and welding two of them would invent a line no authority drew".\n`
    +named.map(part=>`<${activity}> prov:used <${part.areaId}>.\n`).join('')
    +`<${areaId}> a fw:StudyArea, prov:Entity; prov:wasGeneratedBy <${activity}>; `
    +`rdfs:label ${JSON.stringify(label)}; fw:partCount ${named.length}; `
    +`geo:hasGeometry <${geometryId}>.\n`
    +`<${geometryId}> a geo:Geometry; fw:ringCount ${rings.length}.\n`;
  // The spatial reference of the first part: combining areas in different projections is a
  // question nobody has asked yet, and guessing an answer would bury it.
  return {
    value:{kind:'study-area',boundary,areaId,geometryId,label,bounds:geometryBounds(boundary),
      rows:[],centers:[],spatialReference:structuredClone(named[0].spatialReference)},
    receipt:{nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
      method:`${named.length} study areas carried through as ${rings.length} rings of one `
        +`MultiPolygon; touching borders are not dissolved`},
  };
}
