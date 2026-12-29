/** WHAT EACH STEP COMPUTES: the raster and satellite steps. Moved out of `executeWorkflow` on 2026-11-25 (code
 *  review), one function per step type, each given the run's context rather than reaching into the executor. The text
 *  of each step is as it stood in the switch; a step that ended there now returns its value. */
import {clipRaster,loadRaster,rasterReceipt} from './raster-workflow.js';
import type {DisplayValue,Receipt} from './results.js';
import {sampleRasters,sampleReceipt} from './sample-raster.js';
import {rasterPortsOf} from './raster-panels.js';
import type {RasterGrid} from './raster.js';
import {defaultKept,searchFacts,searchSentence} from './satellite-catalog.js';
import {productFacts,productFor,productSentence,type SatelliteProduct} from './satellite-products.js';
import type {PointInput} from './types.js';
import type {StepContext} from './core.js';
import {rereadOnce,streamedAtPoints,studyUnitAreas} from './core.js';
import {keptIsReduced} from './raster-workflow.js';

export async function runSampleRaster(ctx:StepContext<'sample_raster'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  // SATELLITE FILES (experiment 180), read as the satellite sampler read them, now this sampler's other source (205).
  if(node.params.source==='satellite-files'){
  const files=(inputs as unknown as {files?:{kind?:string;product?:SatelliteProduct;search?:import('./satellite-catalog.js').CatalogSearch}}).files;
  if(files?.kind!=='satellite-files'||!files.product||!files.search)throw new Error('Connect Search a satellite catalog to files: there are no files to read yet.');
  const raw=inputs.points as unknown as PointInput|undefined;
  // AREAS FROM A POLYGON LAYER, OR FROM A STUDY AREA'S UNITS: the 92 municipalities picked from geoBoundaries are
  // read as they are, one part per unit, parts of one unit sharing its id (experiment 180).
  const study=(inputs as unknown as {area?:{units?:{id:string;name:string}[];boundary?:import('./types.js').Boundary}}).area;
  const fromStudy=study?.units?.length&&study.boundary
    ?{features:study.units.map((unit,index)=>({id:unit.id,name:unit.name,geometry:{type:'Polygon' as const,
      coordinates:study.boundary!.type==='MultiPolygon'?study.boundary!.coordinates[index]!:study.boundary!.coordinates} as import('./types.js').Boundary}))}
    // A STUDY AREA DRAWN BY HAND, or with no named parts, is read as one area under its own name (2026-11-13: the
    // practitioner connected a drawn area and a raster and could not see what to do next).
    :study?.boundary?{features:[{id:(study as {label?:string}).label||'Study area',name:(study as {label?:string}).label||'Study area',geometry:study.boundary}]}
    :undefined;
  if(study&&!fromStudy)throw new Error('This study area has no outline yet. Choose it in the study area’s Configure…, or connect a polygon layer to areas.');
  const polygons=(inputs as unknown as {areas?:{features?:{id:string|number;name?:string;geometry?:import('./types.js').Boundary|null}[]}}).areas??fromStudy;
  if([raw,(inputs as {areas?:unknown}).areas,study].filter(Boolean).length>1)
    throw new Error('Connect one kind of place: points, a polygon layer, or a study area. One table holds one kind.');
  // A GRIDDED PRODUCT (MODIS, experiment 180) is read over areas or at points by terrio (experiment 221); a swath (Sentinel-5P) at
  // points by h5wasm. Which reader is the product's, not a setting.
  const grids=await import('./satellite-grid-sample.js');
  const gridReader=grids.gridReaderFor(files.product);
  if(gridReader){
    const features=!raw?[]:'layers' in raw?raw.layers.flatMap(l=>l.features):raw.features;
    const places:import('./satellite-grid-sample.js').Place[]=polygons
      ?grids.areasFrom(polygons.features??[])
      :features.filter(f=>f.geometry?.coordinates).map(f=>({id:String(f.id),name:String(f.properties?.name??f.id),kind:'point' as const,
        lon:(f.geometry!.coordinates as number[])[0]!,lat:(f.geometry!.coordinates as number[])[1]!}));
    if(!places.length)throw new Error(polygons?'The areas connected have no polygons to read over.':'Connect a point layer to points, or polygons to areas: the values are read there.');
    const kind=polygons?'area' as const:'point' as const;
    const layer=grids.layerKeyOf(gridReader,node.params.layer),rule=grids.ruleOf(gridReader,node.params.qualityRule);
    const {openImage}=await import('./terrio.js');
    const tags={files:0,stated:0,saved:0};
    const {deviceReadings}=await import('./satellite-reading-store.js');
    const {runDetail}=await import('./run-progress.js');
    const report=(done:number,of:number)=>runDetail({nodeId:node.id,label:node.params.label||'Sample satellite files',done,of,what:'satellite files'});
    report(0,files.search.items.length);
    const readings=await grids.readGridFiles(files.search.items,gridReader,layer,rule,places,openImage as never,fetch,report,tags,
      {saved:deviceReadings,...(rereadOnce.delete(node.id)?{reread:true}:{})})
      .finally(()=>runDetail(null));
    const column=node.params.placeColumn?.trim()||(kind==='area'?'area':'point_id');
    const unit=node.params.unit;
    const {table,counts}=grids.gridTable(places,readings,gridReader,layer,rule,column,unit);
    counts.files=files.search.items.length;
    const sentence=grids.gridSentence(counts,gridReader,layer,rule,files.product,kind,unit,tags);
    value={...table,sentence} as unknown as DisplayValue;
    const facts=grids.gridFacts(`<urn:fieldwork:run:${runId}:output:${node.id}>`,counts,gridReader,layer,rule,files.product,kind,unit,tags.saved);
    receipts.push({nodeId:node.id,kind:'computation',facts,rules:'',input:facts,conclusions:[],method:sentence} as unknown as Receipt);
    return value;
  }
  const sampling=await import('./satellite-sample.js');
  const reader=sampling.readerFor(files.product);
  if(!reader)throw new Error(`No reader is built yet for ${files.product.route.label}. Sentinel-5P NO₂, MODIS land surface temperature and MODIS vegetation on Planetary Computer have one.`);
  if(polygons)throw new Error(`${files.product.route.label} is read at points only: its files are swaths, and reading one over an area is not built. Connect points.`);
  const features=!raw?[]:'layers' in raw?raw.layers.flatMap(l=>l.features):raw.features;
  if(!features.length)throw new Error('Connect a point layer to points: the values are read at its points.');
  const placed=features.filter(f=>f.geometry?.coordinates).map(f=>({id:String(f.id),name:String(f.properties?.name??f.id),
    lon:(f.geometry!.coordinates as number[])[0]!,lat:(f.geometry!.coordinates as number[])[1]!}));
  const operator=node.params.qaOperator??'>=';
  const {readFiles}=await import('./satellite-sample-reader.js');
  const {runDetail}=await import('./run-progress.js');
  const report=(done:number,of:number)=>runDetail({nodeId:node.id,label:node.params.label||'Sample satellite files',done,of,what:'satellite files'});
  report(0,files.search.items.length);
  const {deviceReadings}=await import('./satellite-reading-store.js');
  const stats={saved:0};
  const readings=await readFiles(files.search.items,reader,placed,report,
    {saved:deviceReadings,stats,...(rereadOnce.delete(node.id)?{reread:true}:{})}).finally(()=>runDetail(null));
  const idColumn=!raw||'layers' in raw?undefined:raw.idColumn;
  const {table,counts}=sampling.sampleTable(placed,readings,files.search.from,files.search.until||files.search.from,reader,operator,features.length-placed.length,idColumn);
  const units=readings.find(r=>r.units)?.units??null;
  const sentence=sampling.sampleSentence(counts,reader,operator,files.product,stats.saved);
  value={...table,sentence} as unknown as DisplayValue;
  const facts=sampling.sampleFacts(`<urn:fieldwork:run:${runId}:output:${node.id}>`,counts,reader,operator,files.product,units,stats.saved);
  receipts.push({nodeId:node.id,kind:'computation',facts,rules:'',input:facts,conclusions:[],method:sentence} as unknown as Receipt);
  return value;}
  // THE RASTERS CONNECTED, in port order (2026-12-09). An empty port is skipped, the first as any other (PR #41's
  // review: Raster 2 alone was refused here and read by Contour lines).
  const wired=rasterPortsOf(node.params).filter(port=>(inputs as unknown as Record<string,unknown>)[port]);
  const grids=wired.map(port=>(inputs as unknown as Record<string,RasterGrid>)[port]!);
  if(!grids.length)throw new Error('Connect a prepared Raster input or Clip raster to Sample a raster.');
  if(node.params.over==='areas'&&grids.length>1)
    throw new Error(`${grids.length} rasters are connected. Over areas, Sample a raster totals one raster; several are read at points. Disconnect all but one, or read at points.`);
  // OVER AREAS (experiment 205): each area's cells totalled, no data counted apart, the share outside the raster said.
  if(node.params.over==='areas'){
    const {areaTotals,streamedAreaTotals,areaTotalsReceipt}=await import('./raster-areas.js');
    const study=(inputs as unknown as {area?:{units?:{id:string;name:string}[];boundary?:import('./types.js').Boundary}}).area;
    const layer=(inputs as unknown as {areas?:{features?:{id:string|number;name?:string;geometry?:import('./types.js').Boundary|null}[]}}).areas;
    if(study&&layer)throw new Error('Connect a polygon layer or a study area to areas, not both.');
    const fromStudy=study?.units?.length&&study.boundary?studyUnitAreas(study as {units:{id:string;name:string}[];boundary:import('./types.js').Boundary})
      :study?.boundary?[{id:'area',name:'Study area',geometry:study.boundary}]:undefined;
    const features=layer?.features??fromStudy;
    if(!features?.length)throw new Error('Connect a polygon layer or a study area to areas: the raster is totalled over each.');
    // A STREAMED RASTER (2026-11-19) is read from its source in strips, its kept copy being reduced.
    let totals;
    const raster=grids[0]!;
    if(keptIsReduced(raster.asset)){
      const {runDetail}=await import('./run-progress.js');
      try{totals=await streamedAreaTotals(features,raster,node.params,(pass,rows,of)=>runDetail({nodeId:node.id,
        label:node.params.label||'Sample a raster',done:rows,of,what:pass===1?'rows read':`rows read again (pass ${pass}, for the median)`}));}
      finally{runDetail(null);}
    }else totals=await areaTotals(features,raster,node.params);
    value=totals.value as unknown as DisplayValue;
    receipts.push(areaTotalsReceipt(node,totals.counts,runId,workflow.edges.find(e=>e.to===node.id&&e.port===wired[0])!.from));
    return value;
  }
  if(!inputs.points)throw new Error('Connect points or areas to Sample a raster: the raster is read at the points or totalled over the areas.');
  const read=await Promise.all(grids.map(grid=>keptIsReduced(grid.asset)?streamedAtPoints(inputs.points,grid):grid));
  const sampled=sampleRasters(inputs.points,read,node.params);value=sampled.value;
  receipts.push(sampleReceipt(node,grids,sampled.counts,runId,{
    points:workflow.edges.find(e=>e.to===node.id&&e.port==='points')!.from,
    raster:wired.map(port=>workflow.edges.find(e=>e.to===node.id&&e.port===port)!.from)}));return value;
}

export async function runRasterInput(ctx:StepContext<'raster_input'>):Promise<unknown>{
  const {inputs,node,receipts,runId}=ctx;
  let value:unknown;
  // SATELLITE FILES READ INTO ONE RASTER (experiment 250), over the study area's bounding window.
  if(node.params.source==='satellite-files'){
    const files=(inputs as unknown as {files?:{kind?:string;product?:SatelliteProduct;search?:import('./satellite-catalog.js').CatalogSearch}}).files;
    if(files?.kind!=='satellite-files'||!files.product||!files.search)throw new Error('Connect Search a satellite catalog to files: there are no files to read yet.');
    if(!inputs.area?.boundary)throw new Error('Connect a study area to area: the files are read over its bounding window.');
    const grids=await import('./satellite-grid-sample.js');
    const reader=grids.gridReaderFor(files.product);
    if(!reader)throw new Error(`No reader is built yet for ${files.product.route.label}, so its files cannot be read into a raster.`);
    const layerKey=grids.layerKeyOf(reader,node.params.layer);
    const {openImage}=await import('./terrio.js');
    const {readSatelliteRaster}=await import('./satellite-raster.js');
    const {satelliteGrid,satelliteRasterReceipt}=await import('./satellite-raster-grid.js');
    const {runDetail}=await import('./run-progress.js');
    const token=await grids.tokenFor(reader.token,fetch);
    const read=await readSatelliteRaster(files.search.items,reader,layerKey,inputs.area.boundary,openImage as never,token,
      (done,of)=>runDetail({nodeId:node.id,label:node.params.label||'Raster input',done,of,what:'satellite files'})).finally(()=>runDetail(null));
    const grid=await satelliteGrid(read,reader,layerKey,files.product,inputs.area.boundary);
    receipts.push(satelliteRasterReceipt(node,grid,read.counts,reader,layerKey,files.product,inputs.area,runId));
    return grid;
  }
  if(!node.params.asset)throw new Error('Prepare the raster window before running.');const grid=await loadRaster(node.params.asset,inputs.area);value=grid;receipts.push(rasterReceipt(node,grid,inputs.area,runId));return value;
}

/** CONTOUR LINES (experiment 250): a raster's levels as lines, each carrying its height. Several rasters are traced at the
 *  same levels, and a table's column can give the levels (2026-12-09). */
export async function runContourLines(ctx:StepContext<'contour_lines'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  const all=inputs as unknown as Record<string,unknown>;
  const wired=rasterPortsOf(node.params).filter(port=>all[port]);
  const grids=wired.map(port=>all[port] as RasterGrid);
  if(!grids.length||grids.some(grid=>!grid?.values))throw new Error('Connect a raster to Contour lines: Raster input, or Clip raster.');
  if(grids.some(grid=>keptIsReduced(grid.asset)))throw new Error('This raster is too large to keep whole, so its kept copy is coarser than the source. '
    +'Contours traced on it would be coarser than the raster. Choose a smaller study area.');
  const {contourLines,valueRange}=await import('./contour-lines.js');
  const {contourReceipt}=await import('./contour-receipt.js');
  const {rasterUnitsOf}=await import('./raster-units.js');
  // EACH RASTER'S UNIT, stated where they differ (PR #41's review); the first's names the levels.
  const units=grids.map(grid=>grid.asset?rasterUnitsOf(grid.asset)?.units??'':'');
  const unit=units[0]!,stated=[...new Set(units.filter(Boolean))];
  const p=node.params;
  const nameOf=(id:string)=>{const n=workflow.nodes.find(x=>x.id===id);return n?(n.params.label||n.type):id;};
  // LEVELS FROM A TABLE: each distinct number in the column, so a level a step before computes moves the line.
  const levelEdge=workflow.edges.find(e=>e.to===node.id&&e.port==='levels');
  let fromColumn:{column:string;table:string;levels:number[]}|undefined;
  if(all.levels){
    // THE COLUMN CHOSEN, or else the table's own value column, as the table states it (2026-12-09).
    const held=all.levels as import('./data-table.js').DataTable;
    const {levelsFromColumn,levelColumnFor}=await import('./contour-levels.js');
    const column=levelColumnFor(held,p.levelColumn);
    if(!column)throw new Error('A table is connected to levels: choose its column of levels in Contour lines’ Configure…');
    fromColumn={column,table:`“${nameOf(levelEdge!.from)}”`,levels:levelsFromColumn(held,column)};
    // CHECKED BEFORE ANYTHING IS TRACED (PR #41's review): an empty list of levels fell back to the interval, so every
    // raster was traced at it and the work thrown away.
    if(!fromColumn.levels.length)throw new Error(`“${fromColumn.column}” of ${fromColumn.table} holds no number, so there is no level to draw.`);
  }else if(!p.levels?.length&&!(p.interval>0))throw new Error('Choose an interval for Contour lines, greater than 0, or type the levels.');
  // ONE SET OF LEVELS FOR EVERY RASTER: the interval's levels over the range all of them hold.
  const ranges=grids.map(grid=>valueRange(grid.values)).filter((r):r is {min:number;max:number}=>!!r);
  const range=ranges.length?{min:Math.min(...ranges.map(r=>r.min)),max:Math.max(...ranges.map(r=>r.max))}:null;
  const sources=wired.map(port=>workflow.edges.find(e=>e.to===node.id&&e.port===port)!.from);
  // ASKED BEFORE TRACING PAST THREE SECONDS (the practitioner, 2026-12-14): the first level traced is timed, and the rest
  // asked about once, across every raster, before it is traced.
  const {longTraceQuestion,NotTraced,levelCount,eachLevel,belowCount}=await import('./contour-lines.js'),{askToGoOn}=await import('./run-ask.js');
  const cells=grids.reduce((a,grid)=>a+grid.metadata.width*grid.metadata.height,0);
  const goOn=(firstMs:number,left:number)=>{
    const question=longTraceQuestion(firstMs,left,cells);
    if(question&&!askToGoOn(`${p.label||'Contour lines'}: ${question} Trace them?`))throw new NotTraced(question);};
  const given=fromColumn?fromColumn.levels:p.levels?.length?[...p.levels].sort((a,b)=>a-b):null;
  // A UTM RASTER IS TRACED IN ITS OWN GRID, in metres, and what is traced is taken back to longitude and latitude
  // (gis-2): one call to the kernel per line or ring.
  const {isUTMRaster,pointsInGrid}=await import('./raster-crs.js');
  const backOf=(grid:RasterGrid)=>isUTMRaster(grid.metadata)
    ?(line:[number,number][])=>pointsInGrid(line,grid.metadata,true) as [number,number][]:undefined;
  // THE AREA BELOW EACH LEVEL, AS POLYGONS (2026-12-10): one feature per level and raster, named by its level.
  if(p.yields==='below'){
    const {areaBelow,bandsBelow}=await import('./contour-lines.js');
    const step=p.bandStep;
    const {polygonAreaM2}=await import('./earth.js');
    const {contourBelowReceipt}=await import('./contour-receipt.js');
    const count=given?given.length:range?levelCount(range.min,range.max,p.interval,p.base):0;
    const first=given?given[0]??0:range?Math.ceil((range.min-p.base)/p.interval)*p.interval+p.base:0;
    const last=given?given[given.length-1]??0:first+(count-1)*p.interval;
    const times=belowCount({first,last,count},step,range?.min??first)*grids.length;
    const levels:number[]=[],features:import('./catchments.js').Catchment[]=[],empty:number[]=[];
    const u=unit?` ${unit}`:'';
    let calls=0;const started=performance.now();
    for(const level of given??(range?eachLevel(range.min,range.max,p.interval,p.base):[])){let any=false;levels.push(level);
      grids.forEach((grid,i)=>{
        const raster=grids.length>1?nameOf(sources[i]!):undefined;
        // DEPTH IN BANDS (2026-12-10): the level, then a step below it, and on while any ground of this raster is lower.
        for(const {below,depth} of step?bandsBelow(level,step,range?.min??level):[{below:level,depth:0}]){
          const traced=areaBelow({width:grid.metadata.width,height:grid.metadata.height,origin:grid.metadata.origin,resolution:grid.metadata.resolution,values:grid.values},below);
          const back=backOf(grid);
          const shape=back?{...traced,coordinates:traced.coordinates.map(polygon=>polygon.map(ring=>back(ring)))}:traced;
          if(++calls===1)goOn(performance.now()-started,times-1);
          if(!shape.coordinates.length)continue;any=true;
          features.push({id:`${grids.length>1?`r${i+1}-`:''}below-${level}${step?`-d${depth}`:''}`,
            name:`${depth?`At least ${depth}${u} below ${level}`:`Below ${level}`}${depth?'':u}${raster?`, ${raster}`:''}`,
            geometry:shape,properties:{level,...(step?{depth,below}:{}),...(raster?{raster}:{})},
            ...(step?{value:depth}:{}),areaSquareMetres:Number(polygonAreaM2(shape).toFixed(2))});
        }
      });
      if(!any)empty.push(level);}
    const receipt=contourBelowReceipt(node,grids,{levels,empty,features:features.length,parts:features.reduce((a,f)=>a+(f.geometry.type==='MultiPolygon'?f.geometry.coordinates.length:1),0),
      areaM2:features.filter(f=>!(f.value as number|undefined)).reduce((a,f)=>a+(f.areaSquareMetres??0),0)},unit,runId,sources,{rasters:grids.length,...(step?{bandStep:step}:{}),...(fromColumn?{fromColumn,tableId:levelEdge!.from}:{})});
    receipts.push(receipt);
    // BANDED, the shade is the depth below the level, in blues unless the Map chooses other colours.
    return {features,sites:[],method:receipt.method,crs:'CRS84',notes:[receipt.method],layerName:p.label||'Below each level',
      ...(step?{valueName:`Depth below the level${unit?`, ${unit}`:''}`,ramp:'Blues' as const}:{valueName:'level'}),...(unit?{valueUnit:unit}:{})};
  }
  // THE FIRST RASTER'S FIRST LEVEL is timed; what is left is its other levels and every level of the rasters after it.
  const traced=grids.map((grid,i)=>contourLines({width:grid.metadata.width,height:grid.metadata.height,origin:grid.metadata.origin,
    resolution:grid.metadata.resolution,values:grid.values},{interval:p.interval,base:p.base,
    ...(given?{levels:given}:{}),...(i===0?{afterFirst:(ms:number,left:number)=>goOn(ms,(left+1)*grids.length-1)}:{}),
    majorEvery:fromColumn?0:p.majorEvery,shape:p.shape,toleranceM:p.toleranceM,unit,range,...(grids.length>1?{idPrefix:`r${i+1}-`}:{}),
    ...(backOf(grid)?{toLonLat:backOf(grid)}:{})}));
  const layer={...traced[0]!.layer,features:traced.flatMap(t=>t.layer.features)};
  const sum=(k:'lines'|'closed'|'vertices'|'tracedVertices'|'lengthKm')=>traced.reduce((a,t)=>a+t.counts[k],0);
  const counts={levels:traced[0]!.counts.levels,lines:sum('lines'),closed:sum('closed'),vertices:sum('vertices'),
    tracedVertices:sum('tracedVertices'),lengthKm:sum('lengthKm'),min:range?.min??null,max:range?.max??null};
  const receipt=contourReceipt(node,grids,counts,unit,runId,sources,{rasters:grids.length,...(stated.length>1?{units:stated}:{}),
    ...(fromColumn?{fromColumn,tableId:levelEdge!.from}:{})});
  receipts.push(receipt);
  return {...layer,sentence:receipt.method};
}

export async function runClipRaster(ctx:StepContext<'clip_raster'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  if(keptIsReduced(inputs.raster?.asset))throw new Error('This raster is too large to keep whole, so a clip of it '
    +'would be as large. Connect it to Sample a raster instead, which reads it over areas or at points.');
  const below=node.params.below;
  // THE LEVEL, FIRST (2026-12-10): read before any cell is touched, so a table that gives none stops the step at once.
  // A CONNECTED TABLE IS READ whether or not Configure… was applied (PR #42 review), as the dialog's sentence says it is.
  let level:{value:number;column?:string;table?:string}|undefined;
  const levelEdge=workflow.edges.find(e=>e.to===node.id&&e.port==='levels');
  const held=(inputs as unknown as {levels?:import('./data-table.js').DataTable}).levels;
  if(below||(levelEdge&&held)){
    if(levelEdge&&held){
      const {levelsFromColumn,levelColumnFor}=await import('./contour-levels.js');
      const column=levelColumnFor(held,below?.levelColumn);
      const name=`“${workflow.nodes.find(n=>n.id===levelEdge.from)?.params.label||levelEdge.from}”`;
      if(!column)throw new Error(`Choose the column of ${name} that holds the level, in Clip raster’s Configure…`);
      const found=levelsFromColumn(held,column);
      if(!found.length)throw new Error(`“${column}” of ${name} holds no number, so there is no level to keep the cells below.`);
      // ITS RECORDS, as the file has them: one record of two columns of numbers is one row, not two (PR #42 review).
      const {sqlRowsOf}=await import('./sql-equivalent.js');
      const records=sqlRowsOf(held).rows.length;
      if(records>1)throw new Error(`Clip raster keeps the cells below one level, and ${name} has ${records} rows. Choose one with Select rows first.`);
      level={value:found[0]!,column,table:name};
    }else if(typeof below?.level==='number'&&Number.isFinite(below.level))level={value:below.level};
    else throw new Error('Give the level to keep the cells below: type it in Configure…, or connect a table of levels.');
  }
  const clipped=clipRaster(inputs.raster,node.params.cutline?.geometry||inputs.area.boundary,node.params);
  let grid=clipped;
  if(level){
    // A CELL AT THE LEVEL IS NOT BELOW IT, as Contour lines counts a cell at the level as above.
    const values=clipped.values instanceof Float64Array?new Float64Array(clipped.values.length):new Float32Array(clipped.values.length);
    // THE LEVEL AS THE CELLS HOLD IT (gis-2, 2026-12-25): in 32 bits a cell at the level is at it, not below it.
    let kept=0,valid=0;const {levelAsHeld}=await import('./contour-lines.js'),under=levelAsHeld(clipped.values,level.value);
    for(let i=0;i<values.length;i++){const v=clipped.values[i]!;if(!Number.isFinite(v)){values[i]=NaN;continue;}valid++;
      if(v<under){values[i]=v;kept++;}else values[i]=NaN;}
    grid={...clipped,values,below:{level:level.value,kept,valid,...(level.column?{column:level.column}:{})}} as typeof clipped;
  }
  value=grid;receipts.push(rasterReceipt(node,grid,inputs.area,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='raster')!.from,level));return value;
}

// A DECLARATION RUNS BY BEING TRUE. There is nothing to compute, so the step emits the
// declaration itself and a receipt saying what was declared -- which is what makes it
// auditable rather than a comment. The value carries the design so a consumer wired by an
// edge reads it from its inputs; a consumer with no edge walks upstream for the node
// instead. Experiment 154.
export async function runFindSatelliteProducts(ctx:StepContext<'find_satellite_products'>):Promise<unknown>{
  const {node,receipts,runId}=ctx;
  let value:unknown;
  const product=node.params.topic&&node.params.route?productFor(node.params.topic,node.params.route):null;
  if(!product)throw new Error('Choose a satellite product: open Find satellite products and choose one.');
  value={kind:'satellite-product',product,sentence:productSentence(product)} as unknown as DisplayValue;
  const facts=productFacts(`<urn:fieldwork:run:${runId}:output:${node.id}>`,product);
  receipts.push({nodeId:node.id,kind:'computation',facts,rules:'',input:facts,conclusions:[],
    method:productSentence(product)} as unknown as Receipt);
  return value;
}

export async function runSearchSatelliteCatalog(ctx:StepContext<'search_satellite_catalog'>):Promise<unknown>{
  const {inputs,node,receipts,runId}=ctx;
  let value:unknown;
  const chosen=(inputs as unknown as {product?:{kind?:string;product?:SatelliteProduct}}).product;
  if(chosen?.kind!=='satellite-product'||!chosen.product)throw new Error('Connect Find satellite products: a search needs a chosen product.');
  const search=node.params.search;
  if(!search)throw new Error('Search the catalog first: open Search a satellite catalog, choose the dates and search.');
  if(search.collection!==chosen.product.route.collection||(search.productType??null)!==(chosen.product.route.productType??null))
    throw new Error('The saved search is for a different product than the one connected. Search again.');
  const kept=new Set(node.params.kept??defaultKept(search.items));
  const items=search.items.filter(i=>kept.has(i.id));
  const sentence=searchSentence(search,chosen.product)+` ${items.length} kept.`;
  value={kind:'satellite-files',product:chosen.product,search:{...search,items},sentence} as unknown as DisplayValue;
  const facts=searchFacts(`<urn:fieldwork:run:${runId}:output:${node.id}>`,search,items.length);
  receipts.push({nodeId:node.id,kind:'computation',facts,rules:'',input:facts,conclusions:[],method:sentence} as unknown as Receipt);
  return value;
}
