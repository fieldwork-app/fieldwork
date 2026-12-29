/** SAMPLE SATELLITE FILES OVER AREAS, OR AT POINTS, FROM GRIDDED FILES (experiment 180).
 *
 *  The second reader of Sample satellite files at points or over areas, beside the Sentinel-5P swath reader. A gridded
 *  product (MODIS land surface temperature, a Cloud-Optimized GeoTIFF per layer in the sinusoidal projection) is read
 *  by range with terrio (experiment 221; geotiff.js until then). Each area is projected into the file's grid and its cells chosen by centre once per tile
 *  grid, since every file of a tile shares it; a point is the cell that contains it. Tiles are added before anything is
 *  divided. One row per place per period per platform: Terra and Aqua are different measurements and are never pooled.
 *
 *  Values are as the file states them, in kelvin after its scale factor. Nothing is filled. */
import type {DataTable} from './data-table.js';
import type {Boundary} from './types.js';
import type {CatalogItem} from './satellite-catalog.js';
import type {SatelliteProduct} from './satellite-products.js';
import fieldwork from '../examples/eo/routes-fieldwork.json';
import {sinusoidal,projectBoundary,cellsIn,sumWindow,addSums,emptySums,modisPasses,MODIS_RULES,
  type AreaSums,type Grid,type ModisQualityRule} from './satellite-areas.js';

/** One layer a product offers. `clear` is the layer counting clear days, where the product has one (temperature does,
 *  vegetation does not); `unit` is the layer's own where it differs from the product's (NDVI and EVI); `measures`
 *  completes the column's description: what the value is, and what it is not. */
export interface GridLayer {label:string; variable:string; column:string; quality?:string; clear?:string; unit?:string;
  measures?:string}
/** `scale` multiplies a stored value into the unit. `statedScale` is what the files' own `scale_factor` tag says where
 *  that is not `scale`: vegetation's files say 10000, a divisor, and temperature's say 0.02, a multiplier. The same tag
 *  means opposite things in two products of one instrument (0.149.0), so the reader states which, rather than guess. */
/** `projection` 'geographic' is a north-up EPSG:4326 grid (Copernicus DEM, experiment 235), read without projecting.
 *  `fill` null: the files declare no value for nothing retrieved. `timeless`: one surface, not a series, so it is
 *  searched without dates and its rows are not periods. */
export interface GridReader {format:'modis-cog'|'cog-geographic'|'cog-utm'; readOn:string; layers:Record<string,GridLayer>; scale:number; statedScale?:number;
  /** Added to a stored value after the scale, where a file's item states none (`raster:bands`). */
  offset?:number;
  fill:number|null; unit:string; projection:'modis-sinusoidal'|'geographic'|'utm'; period?:string; timeless?:boolean;
  quality:{default:ModisQualityRule; rules?:ModisQualityRule[]; note:string};
  /** Where an anonymous token for the files is fetched. None: the files are open to read as they are (Earth Search). */
  token?:string}
/** The quality rules a reader offers: its own list, or temperature's three. */
export const rulesOf=(reader:GridReader):ModisQualityRule[]=>reader.quality.rules??['produced-2k','good','produced'];
const unitOf=(reader:GridReader,layer:GridLayer)=>layer.unit??reader.unit;
/** The layer a step reads: the one it names, or the product's first, so a step moved to another product reads something
 *  that product has. */
export const layerKeyOf=(reader:GridReader,asked:string|undefined):string=>
  asked&&reader.layers[asked]?asked:Object.keys(reader.layers)[0]!;
/** The quality rule a step reads by: the one it names where this product offers it, else the product's default. */
export const ruleOf=(reader:GridReader,asked:ModisQualityRule|undefined):ModisQualityRule=>
  asked&&rulesOf(reader).includes(asked)?asked:reader.quality.default;
/** WHAT A LAYER IS, in a phrase: "Daytime land surface temperature", or the layer's own label where it says what it is. */
export const layerPhrase=(layer:GridLayer):string=>layer.measures?layer.label:`${layer.label} land surface temperature`;

const READERS=(fieldwork as unknown as {readers:Record<string,{format?:string}|string>}).readers;
export const gridReaderFor=(product:SatelliteProduct):GridReader|null=>{
  const found=READERS[product.route.id];
  return typeof found==='object'&&(found.format==='modis-cog'||found.format==='cog-geographic'||found.format==='cog-utm')?found as unknown as GridReader:null;};

/** A place to read: an area, its parts gathered, or a point. */
export type Place={id:string; name:string; kind:'area'; boundary:Boundary}|{id:string; name:string; kind:'point'; lon:number; lat:number};

/** THE PARTS OF ONE UNIT ARE ONE AREA: a municipality and its islands share an id in a joined layer, and are gathered
 *  into one MultiPolygon so its cells are counted once, under one name. */
export function areasFrom(features:readonly {id:string|number;name?:string;geometry?:Boundary|null}[]):Place[]{
  const byId=new Map<string,{name:string;polys:number[][][][]}>();
  for(const f of features){
    const g=f.geometry;if(!g||(g.type!=='Polygon'&&g.type!=='MultiPolygon'))continue;
    const id=String(f.id),held=byId.get(id)??{name:String(f.name??id),polys:[]};
    held.polys.push(...(g.type==='Polygon'?[g.coordinates as number[][][]]:g.coordinates as number[][][][]));
    byId.set(id,held);
  }
  return [...byId].map(([id,{name,polys}])=>({id,name,kind:'area' as const,
    boundary:(polys.length===1?{type:'Polygon',coordinates:polys[0]}:{type:'MultiPolygon',coordinates:polys}) as Boundary}));
}

/** What one place holds in one period on one platform, tiles added. */
export interface PlaceReading {placeId:string; period:string; end:string|null; platform:string; sums:AreaSums}

interface Image {getOrigin():number[]; getResolution():number[]; getWidth():number; getHeight():number; registration?:'PixelIsArea'|'PixelIsPoint';
  readRasters(o:{window:number[]}):Promise<ArrayLike<number>[]>; getGDALMetadata?(sample?:number):Promise<Record<string,string>|null>}

/** What the files said about their own values: how many stated their unit and scale factor, and that every one that
 *  did agreed with the product's. The practitioner, 2026-11-06: *"How do we know the unit is in K if we don't have a
 *  data dictionary?"* The file is the dictionary: each one is read for it, not only the first. */
/** `saved`: how many files' readings came from this device rather than the network (2026-11-09). */
/** `pointRegistered`: how many files placed their values at cell centres, so their grid was set half a cell out
 *  (experiment 235). */
export interface TagCheck {files:number; stated:number; saved?:number; pointRegistered?:number}
type Open=(url:string)=>Promise<Image>;

const tokens=new Map<string,{token:string;expires:number}>();
export async function tokenFor(endpoint:string|undefined,fetcher:typeof fetch):Promise<string|null>{
  if(!endpoint)return null;
  const held=tokens.get(endpoint);
  if(held&&held.expires-Date.now()>5*60_000)return held.token;
  let response:Response;
  try{response=await fetcher(endpoint);}
  catch{throw new Error('The anonymous token for these files could not be fetched. Check the connection; no account is needed.');}
  if(!response.ok)throw new Error(`The anonymous token request returned HTTP ${response.status}.`);
  const body=await response.json() as {token?:string;'msft:expiry'?:string};
  if(!body.token)throw new Error('The token response carried no token.');
  tokens.set(endpoint,{token:body.token,expires:Date.parse(body['msft:expiry']??'')||Date.now()+30*60_000});
  return body.token;
}

const gridKey=(g:Grid)=>`${g.origin.join(',')}|${g.resolution.join(',')}|${g.width}x${g.height}`;

/** WHICH SATELLITE, from the item, or from the product's own name where the item does not say. Planetary Computer
 *  left `platform` off some MODIS items of 2024 (Terra's h14v11 tile in most periods), and they were read as a third
 *  satellite, each half a state, with every municipality on the other tile "no cell": 2,044 rows of 8,280 in the first
 *  live run (experiment 180). MOD11A2 is Terra's product and MYD11A2 Aqua's, by NASA's naming. */
export const platformOf=(item:{id:string;platform:string|null})=>
  item.platform||(/^MOD/.test(item.id)?'terra':/^MYD/.test(item.id)?'aqua':'');

/** HOW A RUN READS ITS FILES (experiment 182). `concurrency` files are in flight at once: the time is network waiting,
 *  not arithmetic, so files overlap. `attempts` tries a file before the run stops, naming it. */
export interface ReadOptions {concurrency?:number; attempts?:number; retryMs?:number;
  /** Readings kept on this device across sessions (satellite-reading-store.ts). `reread` reads every file anyway, and
   *  keeps what it reads. */
  saved?:import('./satellite-reading-store.js').ReadingStore; reread?:boolean}
/** FILES IN FLIGHT AT ONCE, measured on 2026-11-06 (experiment 182): 48 MODIS files over 92 municipalities took 70 s
 *  one at a time in Chromium and 23 s from 3 on. The files' server speaks HTTP/1.1 and Chrome opens 6 connections to
 *  it, so more than 3 gains nothing in a browser; 6 costs nothing past that. Node, without the cap, kept gaining to 48. */
export const GRID_CONCURRENCY=6;

/** A FILE READ ONCE PER SESSION. The Brazil lag workflow ran twice, once before its joins were set and once after, and
 *  read every file both times. Keyed by the file, the layer, the quality rule and the places, so a different study
 *  area or rule reads again. Lives as long as the page. */
type FileResult={stated:boolean; point?:boolean; period:string; end:string|null; platform:string; sums:(AreaSums|null)[]};
const fileCache=new Map<string,FileResult>();
/** Which of the files held in this page came from the device's saved readings, so a run says so even the second time. */
const savedKeys=new Set<string>();
export const clearGridCache=()=>{fileCache.clear();savedKeys.clear();};
const placesKey=(places:readonly Place[])=>{
  // A short digest of the places, so the cache key does not hold every boundary. FNV-1a over their JSON.
  let h=0x811c9dc5;const text=JSON.stringify(places);
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}
  return `${places.length}:${h.toString(16)}`;
};

/** Reads every file at every place. `open` is terrio's `openImage` (src/terrio.ts), passed in so Node and the
 *  browser use the same code. One window per file covers all its places; the masks are made once per tile grid. */
export async function readGridFiles(items:readonly CatalogItem[],reader:GridReader,layerKey:string,rule:ModisQualityRule,
  places:readonly Place[],open:Open,fetcher:typeof fetch=fetch,onFile:(done:number,of:number)=>void=()=>{},
  tags:TagCheck={files:0,stated:0},options:ReadOptions={}):Promise<PlaceReading[]>{
  // A UTM PRODUCT (gis-2) is read into a raster in its own zone first; reading its files here at places is not built.
  if(reader.projection==='utm')throw new Error('These files are in a UTM zone: read them with Raster input from satellite files, '
    +'then connect that raster to Sample a raster.');
  const layer=reader.layers[layerKey];
  if(!layer)throw new Error(`This product has no "${layerKey}" layer. It has ${Object.keys(reader.layers).join(', ')}.`);
  const concurrency=Math.max(1,Math.floor(options.concurrency??GRID_CONCURRENCY));
  const attempts=Math.max(1,Math.floor(options.attempts??3)),retryMs=options.retryMs??1500;
  const where=placesKey(places);
  type Projected={b:Boundary;xy?:undefined}|{b?:undefined;xy:[number,number]};
  // A GEOGRAPHIC GRID is read in longitude and latitude as the places are given; MODIS's is projected into its sinusoid.
  const project=reader.projection==='geographic'?(x:number,y:number):[number,number]=>[x,y]:(x:number,y:number)=>sinusoidal(x,y);
  const projected:Projected[]=places.map(p=>p.kind==='area'?{b:reader.projection==='geographic'?p.boundary:projectBoundary(p.boundary,project)}:{xy:project(p.lon,p.lat)});
  const masks=new Map<string,({window:[number,number,number,number];mask:Uint8Array}|null)[]>();
  const results:FileResult[]=new Array(items.length);
  let token:string|null|undefined;
  const readOne=async(item:CatalogItem):Promise<FileResult>=>{
    if(token===undefined)token=await tokenFor(reader.token,fetcher);
    const href=(variable:string)=>{const f=item.files.find(x=>x.key===variable);
      if(!f)throw new Error(`Item ${item.id} has no ${variable} file.`);return token?`${f.href}${f.href.includes('?')?'&':'?'}${token}`:f.href;};
    // THE QUALITY FILE ONLY WHERE A RULE READS IT (0.214): under "all cells" every cell with a value passes, and opening it
    // cost a header and a window a file for nothing (48 files: 144 opened, now 96).
    const quality=layer.quality&&rule!=='all-cells'?layer.quality:undefined;
    const [value,qc,clear]=await Promise.all([open(href(layer.variable)),quality?open(href(quality)):null,layer.clear?open(href(layer.clear)):null]);
    // THE FILE'S OWN UNIT AND SCALE, read from every file. A file stating another stops the run, naming it, rather than
    // being converted on an assumption; a file stating none is counted and said.
    const md=await value.getGDALMetadata?.().catch(()=>null)??null;
    let stated=false;
    if(md&&(md.units!==undefined||md.scale_factor!==undefined)){
      const unit=unitOf(reader,layer),scale=reader.statedScale??reader.scale;
      if(md.units!==undefined&&md.units!==unit)
        throw Object.assign(new Error(`${item.id} states its unit as "${md.units}", not ${unit}. Nothing was converted; this product's reader expects ${unit}.`),{final:true});
      if(md.scale_factor!==undefined&&Math.abs(Number(md.scale_factor)-scale)>1e-9)
        throw Object.assign(new Error(`${item.id} states a scale factor of ${md.scale_factor}, not ${scale}. Nothing was read with the wrong one.`),{final:true});
      stated=true;
    }
    const grid:Grid={origin:value.getOrigin().slice(0,2) as [number,number],resolution:value.getResolution().slice(0,2) as [number,number],
      width:value.getWidth(),height:value.getHeight()};
    const key=gridKey(grid);
    if(!masks.has(key))masks.set(key,projected.map(x=>{
      if(x.b)return cellsIn(x.b,grid);
      const c=Math.floor((x.xy![0]-grid.origin[0])/grid.resolution[0]),r=Math.floor((x.xy![1]-grid.origin[1])/grid.resolution[1]);
      return c>=0&&r>=0&&c<grid.width&&r<grid.height?{window:[c,r,c+1,r+1] as [number,number,number,number],mask:Uint8Array.of(1)}:null;}));
    const cells=masks.get(key)!;
    const present=cells.filter(Boolean) as {window:[number,number,number,number];mask:Uint8Array}[];
    const period=(item.datetime??'').slice(0,10),end=item.end?.slice(0,10)??null,platform=platformOf(item);
    const sums:(AreaSums|null)[]=cells.map(()=>null);
    if(present.length){
      const U=[Math.min(...present.map(c=>c.window[0])),Math.min(...present.map(c=>c.window[1])),
        Math.max(...present.map(c=>c.window[2])),Math.max(...present.map(c=>c.window[3]))];
      const read=(image:Awaited<ReturnType<Open>>|null)=>image?image.readRasters({window:U}):Promise.resolve([null]);
      const [[V],[Q],[C]]=await Promise.all([read(value),read(qc),read(clear)]);
      const UW=U[2]!-U[0]!;
      cells.forEach((c,index)=>{
        if(!c)return;
        const [c0,r0,c1,r1]=c.window,w=c1-c0,n=w*(r1-r0),v=new Array<number>(n),q=new Array<number>(n),k=new Array<number>(n);
        for(let r=r0;r<r1;r++)for(let col=c0;col<c1;col++){
          const src=(r-U[1]!)*UW+(col-U[0]!),dst=(r-r0)*w+(col-c0);v[dst]=V![src]!;if(Q)q[dst]=Q[src]!;if(C)k[dst]=C[src]!;}
        sums[index]=sumWindow(c.mask,v,Q?q:null,C?k:null,reader.fill??Number.NaN,x=>modisPasses(x,rule));
      });
    }
    return {stated,point:value.registration==='PixelIsPoint',period,end,platform,sums};
  };
  // A FAILED FILE IS TRIED AGAIN, then named. One "Failed to fetch" among 180 files stopped a live run on 2026-11-06,
  // naming nothing. A file that states the wrong unit is not retried: it would say the same again.
  const withRetry=async(item:CatalogItem):Promise<FileResult>=>{
    const cacheKey=`${item.id}|${layerKey}|${rule}|${where}`;
    const cached=options.reread?undefined:fileCache.get(cacheKey);
    if(cached)return cached;
    // KEPT ON THIS DEVICE from an earlier session: the same file, read the same way at the same places.
    const kept=options.saved&&!options.reread?await options.saved.get(`grid|${cacheKey}`) as FileResult|undefined:undefined;
    if(kept&&Array.isArray(kept.sums)&&kept.sums.length===places.length){
      fileCache.set(cacheKey,kept);savedKeys.add(cacheKey);return kept;}
    for(let attempt=1;;attempt++){
      try{const result=await readOne(item);fileCache.set(cacheKey,result);savedKeys.delete(cacheKey);
        await options.saved?.put(`grid|${cacheKey}`,result);return result;}
      catch(e){
        if((e as {final?:boolean}).final)throw e;
        if(attempt>=attempts)throw new Error(`${item.id} could not be read after ${attempts} attempt${attempts===1?'':'s'}: `
          +`${e instanceof Error?e.message:String(e)}. The other files were read; run again to retry.`);
        await new Promise(resolve=>setTimeout(resolve,retryMs*attempt));
      }
    }
  };
  let next=0,done=0;
  const lane=async()=>{
    while(next<items.length){const index=next++;results[index]=await withRetry(items[index]!);onFile(++done,items.length);}
  };
  await Promise.all(Array.from({length:Math.min(concurrency,items.length)},lane));
  // MERGED IN THE ITEMS' ORDER, whatever order the files arrived in, so the table is the same at any concurrency.
  const merged=new Map<string,PlaceReading>();
  if(options.saved)tags.saved=(tags.saved??0)+items.filter(item=>savedKeys.has(`${item.id}|${layerKey}|${rule}|${where}`)).length;
  results.forEach(result=>{
    tags.files++;if(result.stated)tags.stated++;if(result.point)tags.pointRegistered=(tags.pointRegistered??0)+1;
    result.sums.forEach((sums,index)=>{
      const id=`${places[index]!.id}|${result.period}|${result.platform}`;
      const held=merged.get(id);
      if(sums)merged.set(id,{placeId:places[index]!.id,period:result.period,end:result.end,platform:result.platform,
        sums:held?addSums(held.sums,sums):sums});
      // A place this tile does not reach still has a row for the period, so "no cell" is said, not left out.
      else if(!held)merged.set(id,{placeId:places[index]!.id,period:result.period,end:result.end,platform:result.platform,sums:emptySums()});
    });
  });
  return [...merged.values()];
}

export type GridGap='no cell in the area'|'no retrieval'|'below quality threshold';
export const GRID_KEYS=['area','period_start','period_end','platform','layer','cells','cells_with_value','cells_passing',
  'value_min','value_max','clear_days','gap','measure'] as const;
export interface GridCounts {files:number; places:number; periods:number; rows:number; passing:number; belowQuality:number;
  noRetrieval:number; noCell:number}

/** THE UNIT A TEMPERATURE IS REPORTED IN. The file states kelvin; degrees Celsius and Fahrenheit are the same quantity
 *  by exact formulas. The practitioner, 2026-11-06, chose Celsius by default and asked for Fahrenheit beside kelvin,
 *  each stated on the result and in the receipt. A product whose unit is not K is reported as the file states it. */
export type ReportUnit='K'|'°C'|'°F';
export const reportUnit=(reader:GridReader,asked:ReportUnit|undefined,layer?:GridLayer):string=>
  reader.unit==='K'?(asked??'°C'):layer?unitOf(reader,layer):reader.unit;
const CONVERSIONS:Record<string,{apply:(k:number)=>number;says:string}>={
  '°C':{apply:k=>k-273.15,says:'°C = K − 273.15'},
  '°F':{apply:k=>k*9/5-459.67,says:'°F = K × 9/5 − 459.67'},
};
export const conversionSays=(reader:GridReader,unit:string)=>reader.unit==='K'?CONVERSIONS[unit]?.says??null:null;
const convert=(v:number,reader:GridReader,unit:string)=>reader.unit==='K'&&CONVERSIONS[unit]?CONVERSIONS[unit]!.apply(v):v;
const shown=(raw:number|null,reader:GridReader,unit:string)=>raw===null?'':String(+convert(raw*reader.scale,reader,unit).toFixed(2));

/** THE LONG TABLE: one row per place per period per platform. The value is the mean of the passing cells, in kelvin as
 *  the file states it; how many cells it rests on, and how many clear days, are on the same row. */
export function gridTable(places:readonly Place[],readings:readonly PlaceReading[],reader:GridReader,layerKey:string,
  rule:ModisQualityRule,areaColumn='area',asked?:ReportUnit):{table:DataTable;counts:GridCounts}{
  const layer=reader.layers[layerKey]!,name=new Map(places.map(p=>[p.id,p.name])),unit=reportUnit(reader,asked,layer);
  const counts:GridCounts={files:0,places:places.length,periods:new Set(readings.map(r=>r.period)).size,rows:0,passing:0,
    belowQuality:0,noRetrieval:0,noCell:0};
  const sorted=[...readings].sort((a,b)=>a.period.localeCompare(b.period)||a.platform.localeCompare(b.platform)
    ||String(name.get(a.placeId)).localeCompare(String(name.get(b.placeId))));
  const rows:DataTable['rows']=sorted.map(r=>{
    const s=r.sums;
    const gap:GridGap|null=s.cells===0?'no cell in the area':s.withValue===0?'no retrieval':s.passing===0?'below quality threshold':null;
    if(gap==='no cell in the area')counts.noCell++;else if(gap==='no retrieval')counts.noRetrieval++;
    else if(gap)counts.belowQuality++;else counts.passing++;
    return {key:{[areaColumn]:name.get(r.placeId)??r.placeId,period_start:r.period,period_end:r.end??'',platform:r.platform,
      layer:layer.label.toLowerCase(),cells:String(s.cells),cells_with_value:String(s.withValue),cells_passing:String(s.passing),
      value_min:shown(s.min,reader,unit),value_max:shown(s.max,reader,unit),
      clear_days:s.clearCells?String(+(s.clearSum/s.clearCells).toFixed(2)):'',gap:gap??'',measure:layer.column},
      value:gap?null:+convert(s.sum/s.passing*reader.scale,reader,unit).toFixed(3)};
  });
  counts.rows=rows.length;
  const keys=GRID_KEYS.map(k=>k==='area'?areaColumn:k);
  const table:DataTable={kind:'data-table',keys,valueField:layer.column,unit,
    primaryKey:[areaColumn,'period_start','platform'],
    columns:{
      [layer.column]:{unit,description:layer.measures
        ?`${layer.label}: the mean of the cells whose centre is in the area and that passed the quality rule (${MODIS_RULES[rule]}). ${layer.measures}`
        :`${layer.label} land surface temperature${conversionSays(reader,unit)?`, in ${unit} (the file states ${reader.unit}; ${conversionSays(reader,unit)})`:''}: the mean of the cells whose centre is in the area and that passed the quality rule (${MODIS_RULES[rule]}). The ground's skin where the sky was clear, not the air.`,origin:'file',confirmed:true},
      cells:{description:'Cells of the file whose centre is inside or on the area.',origin:'file',confirmed:true},
      cells_with_value:{description:'Of those, cells with a retrieved value.',origin:'file',confirmed:true},
      cells_passing:{description:'Of those, cells that passed the quality rule: the mean rests on these.',origin:'file',confirmed:true},
      clear_days:{description:layer.clear?'Mean number of clear days, of the eight, behind the passing cells: each 8-day value is the mean of its clear days only.'
        :'Empty: this product gives no count of clear days.',origin:'file',confirmed:true},
      gap:{description:'Where there is no value: no cell in the area, no retrieval (cloud or other), or below the quality threshold.',origin:'file',confirmed:true},
    },
    rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value==null).length};
  return {table,counts};
}

const plural=(n:number,one:string,many=one+'s')=>`${n.toLocaleString('en-US')} ${n===1?one:many}`;

export function gridSentence(c:GridCounts,reader:GridReader,layerKey:string,rule:ModisQualityRule,product:SatelliteProduct,
  kind:'area'|'point',asked?:ReportUnit,tags?:TagCheck):string{
  const layer=reader.layers[layerKey]!,unit=reportUnit(reader,asked,layer),stated=unitOf(reader,layer),scale=reader.statedScale??reader.scale;
  // ONE SURFACE, NOT A SERIES (experiment 235): a terrain model has no periods and no second satellite to keep apart.
  const opening=reader.timeless
    ?`Read ${plural(c.files,'file')} of ${product.route.label} at ${plural(c.places,kind==='area'?'area':'point')}: `
      +`${plural(c.rows,'row')}, one per ${kind}. The product is one surface, not a series; its files carry one catalogue date. `
      +`${c.passing} hold a mean of the cells with a value; ${c.noRetrieval} have no cell with a value, ${c.noCell} no cell in the ${kind==='area'?'area':'grid'}. `
    :`Read ${plural(c.files,'file')} of ${product.route.label} at ${plural(c.places,kind==='area'?'area':'point')} over `
      +`${plural(c.periods,`${reader.period??'8-day'} period`)}: ${plural(c.rows,'row')}, one per ${kind} per period per satellite, Terra and Aqua kept apart. `
      +`${c.passing} hold a mean of passing cells; ${c.belowQuality} have values none of which passed, ${c.noRetrieval} no retrieval, `
      +`${c.noCell} no cell in the ${kind==='area'?'area':'grid'}. `;
  return opening+`${layerPhrase(layer)}${unit===layer.label?', unitless':` in ${unit}`}`
    +`${conversionSays(reader,unit)?` (the file states ${reader.unit}; ${conversionSays(reader,unit)})`:''}, `
    +`${kind==='area'?'over the cells whose centre is in the area':'in the cell containing the point'}, quality rule: ${MODIS_RULES[rule]}. `
    +(tags?.pointRegistered?`${tags.pointRegistered===tags.files?'Every file':`${tags.pointRegistered} of ${tags.files} files`} placed its values at cell centres, so each cell was set half a cell out from the file's first value. `:'')
    +(layer.measures?'':`Land surface temperature is the ground's, not the air's. `)+'Nothing was filled.'
    +(reader.statedScale?` Each stored value was divided by ${reader.statedScale}, the files' scale factor, which for this product is a divisor.`:'')
    +(tags?(tags.stated===tags.files?` Every file stated its unit as ${stated} and its scale factor as ${scale}, and was read by them.`
      :` ${tags.files-tags.stated} of ${tags.files} files stated no unit or scale factor; the product's, ${stated} and ${scale}, were used for them.`):'')
    +(tags?.saved?` ${tags.saved===tags.files?'Every file was':`${tags.saved} of ${tags.files} files were`} taken from readings saved on this device from an earlier run, the same file read the same way at the same places${tags.saved===tags.files?'':'; the rest were read now'}.`:'');
}

export const CELL_CONVENTIONS={area:'cells whose centre is inside or on the area; the mean of those that passed; not area-weighted',
  point:'the cell containing the point'} as const;

export function gridFacts(entity:string,c:GridCounts,reader:GridReader,layerKey:string,rule:ModisQualityRule,
  product:SatelliteProduct,kind:'area'|'point',asked?:ReportUnit,saved=0):string{
  const q=(v:string)=>JSON.stringify(v),layer=reader.layers[layerKey]!,n=(v:number)=>`"${v}"^^xsd:integer`,unit=reportUnit(reader,asked,layer);
  return `@prefix fw: <urn:fieldwork:>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${entity} a fw:SatelliteAreaSample;\n`
    +`  fw:sampledRoute ${q(product.route.id)};\n  fw:sampledVariable ${q(layer.variable)};\n`
    +`  fw:satelliteValueUnit ${q(unit)};\n`
    +(conversionSays(reader,unit)?`  fw:unitAsStated ${q(reader.unit)};\n  fw:unitConversion ${q(conversionSays(reader,unit)!)};\n`:'')
    +`  fw:cellConvention ${q(CELL_CONVENTIONS[kind])};\n`
    +(layer.quality?`  fw:qualityVariable ${q(layer.quality)};\n`:'')+`  fw:qualityRule ${q(MODIS_RULES[rule])};\n`
    +`  fw:filesRead ${n(c.files)};\n  fw:filesFromDevice ${n(saved)};\n  fw:placesSampled ${n(c.places)};\n  fw:rowsWritten ${n(c.rows)};\n`
    +`  fw:rowsPassing ${n(c.passing)};\n  fw:rowsBelowQuality ${n(c.belowQuality)};\n  fw:rowsNoRetrieval ${n(c.noRetrieval)};\n`
    +`  fw:rowsNoCell ${n(c.noCell)};\n  fw:completenessRead true;\n  fw:imputed false.\n`;
}
