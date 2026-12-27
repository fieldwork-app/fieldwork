/** A RASTER TOTALLED OVER AREAS (experiment 205): the second half of "Sample a raster at points or over areas".
 *
 *  Each area's cells are the cells whose centre is inside or on it, by the rule Clip raster and the satellite sampler use
 *  (`rasterCellPredicate`, cell centre), which lab check 02 holds against rasterio. Their values are summed, never
 *  averaged first. A cell the raster marks as no data is counted apart and adds nothing: no data is not zero. A cell of
 *  the area beyond the raster's window is counted as outside, so an area the window does not cover says so instead of
 *  reading as a small total. A cell is counted whole or not at all: not area-weighted, which is said in the receipt;
 *  unless Configure asks for each cell by the share of it the area covers (gis-4, 2026-12-25; src/raster-coverage.ts). */
import {boundaryInGrid,gridProjection} from './raster-crs.js';
import type {Boundary,WorkflowNode} from './types.js';
import type {Receipt} from './results.js';
import type {RasterGrid} from './raster.js';
import {calculateArea} from './area-computation.js';
import {kernel} from './kernel.js';
import {heldSums,heldReader,streamedTotals,type StreamedTotal} from './raster-stream.js';
import {coveredTotals} from './raster-coverage.js';
/** Each crossed cell's share, for the Validation Lab's fixture (check 93), from the module that finds it. */
export {crossedCells} from './raster-coverage.js';

export interface AreaTotalCounts {areas:number; cells:number; noData:number; outside:number; empty:number;
  /** The plane a cell's share is taken in: the grid's own (gis-2). */
  plane?:'longitude and latitude'|'eastings and northings'}
interface AreaFeature {id:string|number; name?:string; geometry?:Boundary|null}

/** EACH ROW'S RUNS OF CELLS WHOSE CENTRE IS INSIDE OR ON THE AREA, from the kernel (kernel/src/cells.rs, the rule's one
 *  statement since 2026-12-02; gis-kernel-2). Computed once per row from where the outline crosses the row's centre
 *  line, rather than by testing each cell (2026-11-13: that took Botswana's ten districts over WorldPop past ten
 *  minutes). Holes and parts are read even-odd, as rings never cross. Returns, for each row from `r0`, inclusive column
 *  runs [first, last]. */
export function centreRuns(geometry:Boundary,origin:readonly number[],resolution:readonly number[],r0:number,r1:number):[number,number][][]{
  const [ox,oy]=origin as [number,number],[rx,ry]=resolution as [number,number];
  const edges:number[]=[];
  for(const poly of geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates)
    for(const ring of poly as [number,number][][])
      for(let i=1;i<ring.length;i++)edges.push((ring[i-1]![0]-ox)/rx,(ring[i-1]![1]-oy)/ry,(ring[i]![0]-ox)/rx,(ring[i]![1]-oy)/ry);
  const rows=Math.max(0,r1-r0);
  if(!rows)return [];
  if(!kernel.cells_prepare(edges.length/4))throw new Error('There is not enough memory to find this area\'s cells.');
  new Float64Array(kernel.memory.buffer,kernel.cells_ptr(0),edges.length).set(edges);
  const total=kernel.cells_runs(r0,rows);
  if(total<0)throw new Error('There is not enough memory to find this area\'s cells.');
  const counts=new Uint32Array(kernel.memory.buffer,kernel.cells_ptr(1),rows),runs=new Int32Array(kernel.memory.buffer,kernel.cells_ptr(2),total*2);
  let at=0;
  return Array.from(counts,c=>{const row:[number,number][]=[];for(let k=0;k<c;k++,at++)row.push([runs[at*2]!,runs[at*2+1]!]);return row;});
}

/** One area's total: its cells inside the window, those with no data, and those beyond the window, by the kernel. */
export function totalOver(geometry:Boundary,grid:Pick<RasterGrid,'metadata'|'values'>):StreamedTotal{
  return heldSums([geometry],grid.metadata,grid.values as ArrayLike<number|null>)[0]!;
}

/** THE ZONAL STATISTICS experiment 209 chose, per area, of the cells with a value, each counted whole: mean, median (of two
 *  middle values, their mean), standard deviation of those cells as the whole population (divided by n, as numpy and
 *  rasterstats give by default), smallest and largest, how many are above zero and their share, and the total over the
 *  area's size on the sphere, as Calculate area gives it. Per cell, as a mean is: a latitude-longitude grid's cells are not
 *  equal in area. */
type AreaSums=StreamedTotal;
function zonalStatistics(geometry:Boundary,t:AreaSums){
  // BY SHARE (gis-4): each cell weighs the share of it the area covers, so the mean, the standard deviation and the
  // share above zero are weighted; the count of cells above zero is still of cells. No weighted median is given.
  const n=t.share??t.cells,mean=n?t.total/n:null;
  // THE MEDIAN comes found by the kernel's passes (src/raster-stream.ts), the values never sorted here.
  const median=t.median??null;
  const sd=n&&mean!==null?Math.sqrt(Math.max(0,t.squares/n-mean*mean)):null;
  const km2=calculateArea(geometry,'km2').value;
  return {cell_mean:mean,cell_median:median,cell_sd:sd,cell_min:t.min,cell_max:t.max,
    cells_populated:t.populated,share_populated:n?(t.populatedShare??t.populated)/n:null,area_km2:km2,density_km2:n&&km2>0?t.total/km2:null};
}

/** Every area's total, as polygons carrying it, so they can be mapped and related like any other polygon layer. */
export async function areaTotals(features:readonly AreaFeature[],grid:RasterGrid,params:WorkflowNode<'sample_raster'>['params']){
  // A UTM RASTER (gis-2): each outline is taken into its grid; the sums and the shares are of its own cells.
  const placed=features.filter(f=>f.geometry),geometries=placed.map(f=>boundaryInGrid(f.geometry!,grid.metadata));
  // THE KERNEL'S PASSES, as a streamed raster's: the sums, and where asked the exact median by reading again.
  const count=countedValues(params);
  const totals=params.cellStatistics&&params.cellWeight!=='covered'
    ?await streamedTotals(geometries,grid.metadata,[0,0,grid.metadata.width,grid.metadata.height],
      heldReader(grid.metadata.width,grid.values as ArrayLike<number|null>),{median:true,...(count?{count}:{})})
    :heldSums(geometries,grid.metadata,grid.values as ArrayLike<number|null>,count);
  return areaTotalsFrom(placed,params.cellWeight==='covered'
    ?await coveredTotals(geometries,grid.metadata,[0,0,grid.metadata.width,grid.metadata.height],
      heldReader(grid.metadata.width,grid.values as ArrayLike<number|null>),totals,centreRuns,undefined,count)
    :totals,params,planeOf(grid.metadata));
}
const planeOf=(metadata:{crs:string})=>gridProjection(metadata).units==='metre'?'eastings and northings' as const:'longitude and latitude' as const;
/** A STREAMED RASTER TOTALLED OVER AREAS (2026-11-19): its full cells read from the source in strips, by the same rule. */
export async function streamedAreaTotals(features:readonly AreaFeature[],grid:RasterGrid,params:WorkflowNode<'sample_raster'>['params'],
    progress?:(pass:number,rows:number,of:number)=>void){
  const asset=grid.asset;
  const {streamedSource,keptIsReduced}=await import('./raster-workflow.js');
  if(!keptIsReduced(asset))throw new Error('This raster is not streamed.');
  const {openStripReader}=await import('./raster.js'),{streamedTotals}=await import('./raster-stream.js');
  const placed=features.filter(f=>f.geometry),source=asset.source.metadata;
  const geometries=placed.map(f=>boundaryInGrid(f.geometry!,source));
  const reader=await openStripReader(await streamedSource(asset),undefined,source);
  try{
    const count=countedValues(params);
    const totals=await streamedTotals(geometries,source,asset.window,reader.read,
      {median:!!params.cellStatistics&&params.cellWeight!=='covered',...(progress?{progress}:{}),...(count?{count}:{})});
    return areaTotalsFrom(placed,params.cellWeight==='covered'
      ?await coveredTotals(geometries,source,asset.window,reader.read,totals,centreRuns,undefined,count):totals,params,planeOf(source));
  }finally{reader.free();}
}
/** THE VALUES TO COUNT (0.237; the practitioner, 2026-12-27: "Values I name"), as Configure… holds them; none, none. */
export const countedValues=(params:Pick<WorkflowNode<'sample_raster'>['params'],'countValues'>):number[]|undefined=>
  params.countValues?.length?[...params.countValues]:undefined;
/** Each named value's two columns: how many of an area's cells hold it, and their share of the cells with a value. */
function valueCounts(t:AreaSums,values:readonly number[]|undefined){
  if(!values)return {};
  const n=t.share??t.cells;
  return Object.fromEntries(values.flatMap((v,j)=>{const c=t.counts?.[j]??0;
    return [[`cells_${v}`,c],[`share_${v}`,n?c/n:null]];}));
}
function areaTotalsFrom(features:readonly AreaFeature[],totals:readonly AreaSums[],params:WorkflowNode<'sample_raster'>['params'],
    plane:AreaTotalCounts['plane']){
  const column=params.attribute?.trim()||'total';
  const counts:AreaTotalCounts={areas:0,cells:0,noData:0,outside:0,empty:0,...(plane==='eastings and northings'?{plane}:{})};
  const out=features.map((f,i)=>{
    const t=totals[i]!;
    counts.areas++;counts.cells+=t.cells;counts.noData+=t.noData;counts.outside+=t.outside;if(!t.cells)counts.empty++;
    const total=t.cells?t.total:null;
    return {id:String(f.id),name:f.name??String(f.id),geometry:f.geometry!,
      ...(total!==null?{value:total}:{}),
      properties:{[column]:total,cells:t.cells,...(t.share!==undefined?{cells_covered:t.share}:{}),
        cells_no_data:t.noData,cells_outside_raster:t.outside,
        // THE CELLS' OWN STATISTICS, when asked: of the cells with a value, each counted whole. A mean of cells is not a
        // density per square kilometre unless the cells are equal in area, which a latitude-longitude grid's are not.
        ...(params.cellStatistics?zonalStatistics(f.geometry!,t):{}),
        ...valueCounts(t,countedValues(params))}};
  });
  const sentence=areaTotalsSentence(counts,column,params.valueUnit,params.cellStatistics,params.cellWeight,countedValues(params));
  return {value:{features:out,sites:[],crs:'EPSG:4326',layerName:params.label||'Raster totals',featuresNamed:true,
    valueName:params.valueUnit?.trim()?`${column}, ${params.valueUnit.trim()}`:column,valueColumn:column,
    ...(params.valueUnit?.trim()?{valueUnit:params.valueUnit.trim()}:{}),
    method:sentence,notes:[sentence]},counts,sentence};
}

export function areaTotalsSentence(c:AreaTotalCounts,column:string,unit?:string,cellStatistics?:boolean,cellWeight?:'centre'|'covered',
    counted?:readonly number[]):string{
  const covered=cellWeight==='covered';
  return `${column} totalled over ${c.areas} area${c.areas===1?'':'s'}: ${c.cells.toLocaleString('en-US')} cells `
    +(covered?`the areas cover${unit?.trim()?`, in ${unit.trim()}`:''}, each by the share of it the area covers, in ${c.plane??'longitude and latitude'}.`
      :`whose centre is inside or on an area${unit?.trim()?`, in ${unit.trim()}`:''}, each counted whole, not area-weighted.`)
    +(cellStatistics?(covered
      ?' With each area\u2019s cell mean, standard deviation (of the cells as the whole population), smallest and largest, of the cells with a value, each weighed by its share; no median, which is not given by share; how many cells are above zero and the share they cover; its size on the sphere in km\u00b2 and the total per km\u00b2.'
      :' With each area\u2019s cell mean, median, standard deviation (of the cells as the whole population), smallest and largest, of the cells with a value; how many are above zero and their share; its size on the sphere in km\u00b2 and the total per km\u00b2.'):'')
    +(c.noData?` ${c.noData.toLocaleString('en-US')} cells with no data added nothing; no data is not zero.`:'')
    +(c.outside?` ${c.outside.toLocaleString('en-US')} cells of the areas lie beyond the raster's window and are not in any total.`:'')
    +(c.empty?` ${c.empty} area${c.empty===1?' has':'s have'} no cell with a value, and no total.`:'')
    +(counted?.length?` The cells of value ${counted.length>1?`${counted.slice(0,-1).join(', ')} and ${counted.at(-1)}`:counted[0]} `
      +`are counted in each area${cellWeight==='covered'?', each by its share':''}, with ${counted.length>1?'each one\u2019s':'their'} `
      +'share of the cells with a value.':'');
}

export function areaTotalsReceipt(node:WorkflowNode<'sample_raster'>,counts:AreaTotalCounts,runId:string,raster:string):Receipt{
  const base=`urn:fieldwork:run:${runId}:`,activity=`<${base}output:${node.id}:activity>`;
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${activity} a fw:RasterAreaTotal, prov:Activity; prov:used <${base}output:${raster}>; `
    +(node.params.cellWeight==='covered'
      ?`fw:cellRule "share of the cell the area covers, in ${counts.plane??'longitude and latitude'}; cells no edge crosses by their centre"; `
      :`fw:cellRule "cell centre inside or on the area; counted whole, not area-weighted"; `)
    +(node.params.cellStatistics&&node.params.cellWeight==='covered'?`fw:cellStatisticsGiven "mean, population standard deviation, minimum, maximum, of the cells with a value, weighed by share; cells above zero and the share they cover; and the total over the area's size on the sphere"; `
      :node.params.cellStatistics?`fw:cellStatisticsGiven "mean, median, population standard deviation, minimum, maximum, cells above zero and their share, of the cells with a value; and the total over the area's size on the sphere"; `:'')
    +`fw:areaCount "${counts.areas}"^^xsd:nonNegativeInteger; fw:totalledCellCount "${counts.cells}"^^xsd:nonNegativeInteger; `
    +`fw:noDataCellCount "${counts.noData}"^^xsd:nonNegativeInteger; fw:outsideRasterCellCount "${counts.outside}"^^xsd:nonNegativeInteger; `
    +`fw:areasWithoutValueCount "${counts.empty}"^^xsd:nonNegativeInteger.\n`;
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:areaTotalsSentence(counts,node.params.attribute?.trim()||'total',node.params.valueUnit,node.params.cellStatistics,node.params.cellWeight)};
}
