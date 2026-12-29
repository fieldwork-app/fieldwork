/** Sample a raster at point locations, writing one attribute onto the layer.
 *
 *  A sampled value is the value of the cell containing the point under PixelIsArea, at the
 *  raster's resolution. It is not a measurement at the point, no interpolation is performed and
 *  none is claimed, and sampling creates no data the source lacks.
 *
 *  OR, CHOSEN AND STATED, BETWEEN THE FOUR NEAREST CELL CENTRES (experiment 198). A geoid or a mean sea surface is a
 *  smooth field, and its published value at a point is interpolated: PROJ reads EGM2008 bilinearly. Taken from the
 *  containing cell of its 2.5' grid, EGM2008 at the Manila gauge was 8 cm from PROJ's value. A missing value among the
 *  four gives no value, never a guess, and a point without four cells around it is outside. No-data cells and points
 *  outside the raster are counted separately and carry no value: a point outside is a question
 *  about coverage, a no-data cell is a statement by the source.
 *  See docs/experiments/67-sample-raster-at-points.md. */
import type {PointCollection,PointFeature,WorkflowNode} from './types.js';
import type {Receipt} from './results.js';
import type {RasterGrid} from './raster.js';
import {validAttributeKey} from './attribute-schema.js';
import {cellSizeSaid,gridProjection,pointsInGrid} from './raster-crs.js';

export interface SampleCounts {sampled:number; noData:number; outside:number; unlocated:number;
  /** With several rasters: how many points each gave a value, in port order. */
  byRaster?:number[]}
export interface SampleResult {value:PointCollection & {sampleCounts:SampleCounts}; counts:SampleCounts}

const text=(value:unknown)=>typeof value==='string'?value.trim():'';

/** The cell containing a coordinate, or null when it falls outside the grid. */
export function cellAt(metadata:RasterGrid['metadata'],coordinates:[number,number]):[number,number]|null{
  const [x,y]=coordinates,[rx,ry]=metadata.resolution;
  // A negative resolution makes Math.floor return -0 on the origin edge, which indexes
  // correctly but reads back as "-0" wherever a cell index is recorded. Normalise it.
  const zero=(value:number)=>value===0?0:value;
  const column=zero(Math.floor((x-metadata.origin[0])/rx)),row=zero(Math.floor((y-metadata.origin[1])/ry));
  if(!Number.isFinite(column)||!Number.isFinite(row))return null;
  if(column<0||row<0||column>=metadata.width||row>=metadata.height)return null;
  return [column,row];
}

/** Draft validation. An empty attribute name is an unfinished node, not an invalid one; an
 *  unusable one is wrong whenever it is present. */
export function validateSampleNode(node:WorkflowNode<'sample_raster'>):void{
  const name=text(node.params.attribute);
  if(name&&!validAttributeKey(name))throw new Error(`"${name}" is not a usable attribute name. Start with a letter and use letters, digits or underscores.`);
  // THE VALUES WHOSE CELLS ARE COUNTED over each area: numbers, each named once. As many as are named.
  const counted=node.params.countValues;
  if(counted!==undefined){
    if(!Array.isArray(counted)||counted.some(v=>typeof v!=='number'||!Number.isFinite(v)))throw new Error('The values whose cells are counted must be numbers.');
    const twice=counted.find((v,i)=>counted.indexOf(v)!==i);
    if(twice!==undefined)throw new Error(`The value ${twice} is named twice among the values whose cells are counted.`);
  }
}

/** What must hold to run. */
export function requireRunnableSample(node:WorkflowNode<'sample_raster'>):void{
  validateSampleNode(node);
  if(!text(node.params.attribute))throw new Error('Name the attribute to write for Sample raster.');
}

/** Between the four cell centres around a coordinate: the value, null where one of them has none, or 'outside' where the
 *  point has not four cells around it. */
export function bilinearAt(grid:Pick<RasterGrid,'metadata'|'values'>,coordinates:[number,number],isNoData:(v:number|null)=>boolean):number|null|'outside'{
  const m=grid.metadata,[x,y]=coordinates,[rx,ry]=m.resolution;
  const fx=(x-m.origin[0])/rx-0.5,fy=(y-m.origin[1])/ry-0.5,c0=Math.floor(fx),r0=Math.floor(fy);
  if(!Number.isFinite(fx)||!Number.isFinite(fy)||c0<0||r0<0||c0+1>=m.width||r0+1>=m.height)return 'outside';
  const at=(c:number,r:number):number|null=>{const v=grid.values[r*m.width+c];return v!==undefined&&Number.isFinite(v)?v:null;};
  const v=[at(c0,r0),at(c0+1,r0),at(c0,r0+1),at(c0+1,r0+1)];
  if(v.some(isNoData))return null;
  const tx=fx-c0,ty=fy-r0,[a,b,c,d]=v as number[];
  return a*(1-tx)*(1-ty)+b*tx*(1-ty)+c*(1-tx)*ty+d*tx*ty;
}

export function sampleRaster(points:PointCollection,grid:RasterGrid,params:WorkflowNode<'sample_raster'>['params']):SampleResult{
  return sampleRasters(points,[grid],params);
}

/** One raster's reading at a coordinate: its value, null where it says it has none, or 'outside'. */
function readingAt(grid:RasterGrid,coordinates:[number,number],params:WorkflowNode<'sample_raster'>['params']):number|null|'outside'{
  const noData=grid.metadata.noData;
  // null already marks a masked or absent cell; a declared no-data value and a non-finite
  // sample are the same answer. None of them is zero.
  const isNoData=(v:number|null)=>v===null||!Number.isFinite(v)||(typeof noData==='number'&&v===noData);
  let raw:number|null;
  if(params.method==='bilinear'){
    const read=bilinearAt(grid,coordinates,isNoData);
    if(read==='outside')return 'outside';
    raw=read;
  }else{
    const cell=cellAt(grid.metadata,coordinates);
    if(!cell)return 'outside';
    const v=grid.values[cell[1]*grid.metadata.width+cell[0]];raw=v!==undefined&&Number.isFinite(v)?v:null;
  }
  return isNoData(raw)?null:raw;
}

/** SEVERAL RASTERS, READ IN ORDER (2026-12-09: eight cities' ground grids, one step). A point takes its value from the
 *  first raster that holds one there; where none does, it is a no-data point if one of them covers it, and outside if
 *  none does. `byRaster` counts the points each raster gave a value. One raster reads exactly as before. */
export function sampleRasters(points:PointCollection,grids:readonly RasterGrid[],params:WorkflowNode<'sample_raster'>['params']):SampleResult{
  requireRunnableSample({id:'check',type:'sample_raster',x:0,y:0,params});
  const name=text(params.attribute);
  // A UTM RASTER (gis-2): each point is taken into its grid; EPSG:4326 is read as it stands. Any other is refused by name.
  for(const grid of grids)gridProjection(grid.metadata);
  // An existing attribute is never overwritten: a sample must not silently replace survey data.
  const existing=points.features.find(f=>f.properties&&Object.hasOwn(f.properties,name));
  if(existing)throw new Error(`The layer already has an attribute called "${name}". Choose another name; Sample raster does not overwrite an existing attribute.`);
  const counts:SampleCounts={sampled:0,noData:0,outside:0,unlocated:0,...(grids.length>1?{byRaster:grids.map(()=>0)}:{})};
  // EACH GRID'S OWN COORDINATES FOR EVERY POINT, taken in one call to the kernel per grid.
  const placed=points.features.map(f=>f.geometry?.coordinates as [number,number]|undefined);
  const located=placed.filter((c):c is [number,number]=>!!c);
  const inGrids=grids.map(grid=>pointsInGrid(located,grid.metadata));
  let next=0;
  const features=points.features.map((f,index):PointFeature=>{
    const coordinates=placed[index];
    if(!coordinates){counts.unlocated++;return structuredClone(f);}
    const k=next++;
    let covered=false;
    for(const [i,grid] of grids.entries()){
      const read=readingAt(grid,inGrids[i]![k] as [number,number],params);
      if(read==='outside')continue;
      covered=true;
      if(read===null)continue;
      counts.sampled++;if(counts.byRaster)counts.byRaster[i]!++;
      return {...structuredClone(f),properties:{...f.properties,[name]:read}};
    }
    if(covered)counts.noData++;else counts.outside++;
    return structuredClone(f);
  });
  return {value:{type:'FeatureCollection',features,sampleCounts:counts},counts};
}

export function sampleReceipt(node:WorkflowNode<'sample_raster'>,given:RasterGrid|readonly RasterGrid[],counts:SampleCounts,runId:string,sources:{points:string;raster:string|readonly string[]}):Receipt{
  const grids=Array.isArray(given)?given as readonly RasterGrid[]:[given as RasterGrid];
  const rasters=typeof sources.raster==='string'?[sources.raster]:sources.raster;
  const base=`urn:fieldwork:run:${runId}:`,activity=`<${base}output:${node.id}:activity>`;
  const unit=text(node.params.valueUnit);
  const [rx,ry]=grids[0]!.metadata.resolution;
  const size=(g:RasterGrid)=>cellSizeSaid(g.metadata);
  const sizes=[...new Set(grids.map(size))];
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${activity} a fw:RasterPointSample, prov:Activity; `
    +`prov:used <${base}output:${sources.points}>, ${rasters.map(r=>`<${base}output:${r}>`).join(', ')}; `
    +`fw:sampledAttribute ${JSON.stringify(node.params.attribute.trim())}; `
    +`fw:valueUnitStatus ${JSON.stringify(unit?'stated':'unstated')}; `
    +(unit?`fw:sampledValueUnit ${JSON.stringify(unit)}; `:'')
    +`fw:cellSizeX "${Math.abs(rx)}"^^xsd:decimal; fw:cellSizeY "${Math.abs(ry)}"^^xsd:decimal; `
    +(grids.length>1?`fw:rasterCount "${grids.length}"^^xsd:integer; fw:rasterOrder ${JSON.stringify('first raster holding a value')}; `:'')
    +`fw:sampleConvention ${JSON.stringify(node.params.method==='bilinear'?'bilinear between the four nearest cell centres':'containing cell, PixelIsArea; no interpolation')}; `
    +`fw:sampledCount "${counts.sampled}"^^xsd:integer; fw:noDataCount "${counts.noData}"^^xsd:integer; `
    +`fw:outsideRasterCount "${counts.outside}"^^xsd:integer; fw:unlocatedCount "${counts.unlocated}"^^xsd:integer.\n`;
  const at=sizes.length===1?sizes[0]:`${sizes.join(', ')}, by raster`;
  const several=grids.length>1?` ${grids.length} rasters were read in order, each point taking its value from the first that holds one there: ${counts.byRaster!.map((n,i)=>`${n.toLocaleString('en')} from raster ${i+1}`).join(', ')}.`:'';
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`${node.params.method==='bilinear'?`Value interpolated bilinearly between the four cell centres nearest each point, at ${at}; a missing value among the four gives none. An interpolated value`:`Value of the raster cell containing each point, at ${at}, under PixelIsArea. No interpolation is performed. A cell value`} is not a measurement at the point, and sampling creates no data missing from the source. No-data cells (${counts.noData}), points outside the raster${grids.length>1?'s':''} (${counts.outside}) and points without coordinates (${counts.unlocated}) carry no value and are never zero-filled.${several}`};
}
