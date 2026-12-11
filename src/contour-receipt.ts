/** WHAT CONTOUR LINES SAYS IT DID (experiment 250): the levels, the method, the count and length of the lines, and how
 *  they were drawn. */
import type {WorkflowNode} from './types.js';
import type {Receipt} from './results.js';
import type {RasterGrid} from './raster.js';
import type {ContourCounts} from './contour-lines.js';

const SHAPES={traced:'drawn as traced',simplified:'simplified by Douglas-Peucker',smoothed:'smoothed by one round of Chaikin\'s corner cutting, then simplified by Douglas-Peucker'} as const;

/** Where the levels came from when not from the settings, and how many rasters were traced (2026-12-09). */
export interface ContourSource {fromColumn?:{column:string;table:string;levels:number[]}; rasters?:number;
  /** Each raster's unit where they state different ones (PR #41's review). */ units?:string[]}

/** Cell sizes in arc seconds, each distinct size once, "by raster" where they differ (PR #41's review: several rasters were
 *  described by the first's cells). */
const cellsSaid=(cells:readonly (readonly [number,number])[])=>{
  const sizes=[...new Set(cells.map(c=>`${+(Math.abs(c[0])*3600).toFixed(2)}″ by ${+(Math.abs(c[1])*3600).toFixed(2)}″`))];
  return sizes.length===1?`${sizes[0]} apart`:`${sizes.join(' or ')} apart, by raster`;
};

export function contourSentence(p:WorkflowNode<'contour_lines'>['params'],c:ContourCounts,unit:string,
  cell:readonly [number,number]|readonly (readonly [number,number])[],from:ContourSource={}):string{
  const cells=(Array.isArray(cell[0])?cell:[cell]) as readonly (readonly [number,number])[];
  const u=unit?` ${unit}`:'',several=(from.rasters??1)>1;
  const levels=from.fromColumn?`at the ${from.fromColumn.levels.length===1?'level':'levels'} in "${from.fromColumn.column}" of ${from.fromColumn.table}, ${from.fromColumn.levels.join(', ')}${u}`
    :p.levels?.length?`at the levels ${p.levels.join(', ')}${u}`:`every ${p.interval}${u} from ${p.base}${u}`;
  const range=c.min===null?`The raster${several?'s hold':' holds'} no value, so no line was drawn.`
    :`The raster${several?`s, ${from.rasters} traced at the same levels, run`:' runs'} from ${+c.min.toFixed(2)} to ${+c.max!.toFixed(2)}${u}.`;
  const shape=p.shape==='traced'?SHAPES.traced:`${SHAPES[p.shape]} at ${p.toleranceM} m`;
  return `Contour lines ${levels}: ${c.lines.toLocaleString('en')} line${c.lines===1?'':'s'} at ${c.levels} level${c.levels===1?'':'s'}, `
    +`${c.closed.toLocaleString('en')} of them closed, ${Math.round(c.lengthKm).toLocaleString('en')} km in all. ${range} `
    +(from.units&&new Set(from.units).size>1?`The rasters state different units, ${[...new Set(from.units)].join(' and ')}: each is traced at the same numbers in its own unit. `:'')
    +`Traced by marching squares between the centres of cells ${cellsSaid(cells)}, `
    +`each crossing placed by linear interpolation; a cell at a level counts as above it; a saddle is settled by the mean of its four cells; `
    +`a line stops where a cell has no value. Lines ${shape}: ${c.tracedVertices.toLocaleString('en')} positions traced, ${c.vertices.toLocaleString('en')} drawn.`
    +(p.majorEvery>0&&!p.levels?.length&&!from.fromColumn?` Every ${p.majorEvery}${p.majorEvery===2?'nd':p.majorEvery===3?'rd':'th'} level a major line, labelled with its height.`:'');
}

/** WHAT THE AREA BELOW EACH LEVEL SAYS IT DID (2026-12-10). */
export interface BelowCounts {levels:number[]; empty:number[]; features:number; parts:number; areaM2:number}
export function contourBelowReceipt(node:WorkflowNode<'contour_lines'>,grids:readonly RasterGrid[],c:BelowCounts,unit:string,runId:string,sourceIds:readonly string[],
  from:ContourSource&{tableId?:string;bandStep?:number}={}):Receipt{
  const activity=`<urn:fieldwork:run:${runId}:contours:${node.id}>`,result=`<urn:fieldwork:run:${runId}:output:${node.id}>`,
    source=sourceIds.map(id=>`<urn:fieldwork:run:${runId}:output:${id}>`).join(', ')+(from.tableId?`, <urn:fieldwork:run:${runId}:output:${from.tableId}>`:'');
  const u=unit?` ${unit}`:'',several=(from.rasters??1)>1,p=node.params;
  const levels=from.fromColumn?`the ${c.levels.length===1?'level':'levels'} in "${from.fromColumn.column}" of ${from.fromColumn.table}, ${c.levels.join(', ')}${u}`
    :p.levels?.length?`${c.levels.join(', ')}${u}`:`every ${p.interval}${u} from ${p.base}${u}`;
  const km2=c.areaM2/1e6;
  const method=`The area below ${levels}: ${c.features.toLocaleString('en')} polygon${c.features===1?'':'s'}${several?` over ${from.rasters} rasters`:''}, `
    +`${c.parts.toLocaleString('en')} part${c.parts===1?'':'s'}, ${km2<10?+km2.toFixed(3):Math.round(km2).toLocaleString('en')} km² ${from.bandStep?'below the level':'in all'}.`
    // DEPTH IN BANDS (2026-12-10): each band lies inside the one above it, so its area is not added to the total.
    +(from.bandStep?` With it, bands every ${from.bandStep}${u} below each level, each the area at least that far below, drawn inside the one above it and shaded by its depth.`:'')
    +(c.empty.length?` Nothing below ${c.empty.join(', ')}${u}.`:'')
    +` Traced as the lines are, by marching squares between the centres of cells ${cellsSaid(grids.map(g=>g.metadata.resolution))}, each crossing placed by linear interpolation; `
    +`a cell at a level counts as above it. A cell with no value counts as above, so it is a hole and is not filled; the area stops at the raster's outer cells' centres.`;
  const facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n'
    +`${activity} a fw:ContourTracing, prov:Activity; prov:used ${source}; fw:contourMethod "marching-squares/linear/saddle-mean"; fw:contourYields "below"; `
    +`fw:contourLevels ${JSON.stringify(c.levels.join(','))}${from.fromColumn?`; fw:contourLevelColumn ${JSON.stringify(from.fromColumn.column)}`:''}.\n`
    +`${result} a fw:ContourAreaBelow, prov:Entity; prov:wasGeneratedBy ${activity}; prov:wasDerivedFrom ${source}; fw:polygonCount ${c.features}; `
    +`fw:areaSquareMetres "${c.areaM2.toFixed(2)}"^^xsd:decimal${unit?`; fw:contourUnit ${JSON.stringify(unit)}`:''}.\n`;
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],method} as unknown as Receipt;
}

export function contourReceipt(node:WorkflowNode<'contour_lines'>,grid:RasterGrid|readonly RasterGrid[],c:ContourCounts,unit:string,runId:string,sourceId:string|readonly string[],
  from:ContourSource&{tableId?:string}={}):Receipt{
  const activity=`<urn:fieldwork:run:${runId}:contours:${node.id}>`,result=`<urn:fieldwork:run:${runId}:output:${node.id}>`,
    source=(typeof sourceId==='string'?[sourceId]:sourceId).map(id=>`<urn:fieldwork:run:${runId}:output:${id}>`).join(', ')
      +(from.tableId?`, <urn:fieldwork:run:${runId}:output:${from.tableId}>`:'');
  const grids=(Array.isArray(grid)?grid:[grid]) as readonly RasterGrid[];
  const method=contourSentence(node.params,c,unit,grids.map(g=>g.metadata.resolution),from);
  const facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n'
    +`${activity} a fw:ContourTracing, prov:Activity; prov:used ${source}; fw:contourMethod "marching-squares/linear/saddle-mean"; `
    +(from.fromColumn?`fw:contourLevels ${JSON.stringify(from.fromColumn.levels.join(','))}; fw:contourLevelColumn ${JSON.stringify(from.fromColumn.column)}`
      :node.params.levels?.length?`fw:contourLevels ${JSON.stringify(node.params.levels.join(','))}`:`fw:contourInterval "${node.params.interval}"^^xsd:decimal; fw:contourBase "${node.params.base}"^^xsd:decimal`)
    +`; fw:lineShape "${node.params.shape}"${node.params.shape==='traced'?'':`; fw:simplificationToleranceM "${node.params.toleranceM}"^^xsd:decimal`}.\n`
    +`${result} a fw:ContourLines, prov:Entity; prov:wasGeneratedBy ${activity}; prov:wasDerivedFrom ${source}; fw:lineCount ${c.lines}; fw:levelCount ${c.levels}; `
    +`fw:vertexCount ${c.vertices}; fw:lengthKm "${c.lengthKm.toFixed(3)}"^^xsd:decimal${unit?`; fw:contourUnit ${JSON.stringify(unit)}`:''}.\n`;
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],method} as unknown as Receipt;
}
