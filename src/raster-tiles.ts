/** TILES FROM THIS DEVICE, LAID SIDE BY SIDE (Raster input 0.19.0, 2026-12-12).
 *
 *  A terrain model or a population surface often comes as many files, one per square of the globe: DeltaDTM's Asia is
 *  2,594 files of one degree. Raster input took one file, and a study area across a tile edge (Manila, on N14E120 and
 *  N14E121) needed the tiles joined outside Fieldwork first. The practitioner, on the 2,594: *"Hard to choose which to
 *  use without a preview."* Now several files, or a folder, are chosen; each file's header says where it lies; those
 *  reaching the study area are chosen, and the window over the area is read from each and laid side by side, at the
 *  files' own cells, as Raster input already lays a catalog's satellite files (src/satellite-raster.ts).
 *
 *  Nothing is resampled. Files whose cells differ in size, or that lie on grids offset by part of a cell, stop with
 *  both named: joining them would need resampling, which is not built. */
import {boundaryInGrid,cellSizeSaid,gridLonLatBounds} from './raster-crs.js';
import type {Boundary} from './types.js';
import {cellFloor,cellCeil,type RasterMetadata,type RasterValues} from './raster.js';
import {geometryBounds} from './study-area.js';
import {MAX_RASTER_CELLS} from './raster-limits.js';

export interface TileFile {name:string; metadata:RasterMetadata}
/** One file's part: the cells read from it (its own pixels) and where they go in the joined window. */
export interface TilePart {tile:number; window:[number,number,number,number]; at:[number,number]}
export interface TilePlan {
  /** The joined window, as a window read from one file is described. */
  metadata:RasterMetadata;
  /** The chosen files laid side by side, as one source: the window is a window of this. */
  source:RasterMetadata;
  window:[number,number,number,number];
  parts:TilePart[];
}

/** Whether a file reaches the study area's bounding box, widened by `padding` of the file's own cells. */
export function reachesArea(m:Pick<RasterMetadata,'bounds'|'resolution'>&{crs?:string},boundary:Boundary,padding=0):boolean{
  // IN THE FILE'S OWN GRID (gis-2): a UTM file's bounds are eastings and northings, so the area is taken into them.
  const [w,s,e,n]=geometryBounds(boundaryInGrid(boundary,{crs:m.crs??'EPSG:4326'})),px=padding*m.resolution[0],py=padding*-m.resolution[1];
  const [left,bottom,right,top]=m.bounds;
  return e+px>left&&w-px<right&&n+py>bottom&&s-py<top;
}

const close=(a:number,b:number,cell:number)=>Math.abs(a-b)<=1e-6*Math.abs(cell);
const wide=(m:Pick<RasterMetadata,'bytesPerPixel'|'sampleFormat'|'bits'>)=>m.bytesPerPixel>4||(m.sampleFormat!==3&&m.bits>=32);

/** The joined window over the study area, and each file's part of it. Every file given is laid out; choosing which
 *  files is the caller's (src/raster-ui.ts chooses those reaching the area, and the practitioner may change that). */
export function planTiles(tiles:readonly TileFile[],boundary:Boundary,padding=0):TilePlan{
  if(!tiles.length)throw new Error('Choose at least one file.');
  const first=tiles[0]!.metadata,[rx,ry]=first.resolution;
  for(const {name,metadata:m} of tiles){
    // ONE GRID FOR ALL (gis-2): files in two UTM zones, or in UTM and degrees, lie on two grids, and joining them would
    // need resampling.
    if((m.crs??'EPSG:4326')!==(first.crs??'EPSG:4326'))
      throw new Error(`${name} is in ${m.crs}, ${tiles[0]!.name} in ${first.crs}. Laying them side by side would need resampling, which is not built: read the files of one zone.`);
    if(!close(m.resolution[0],rx,rx)||!close(m.resolution[1],ry,ry))
      throw new Error(`${name} has cells of ${cellSizeSaid(m).replace(' x ',' by ')}, ${tiles[0]!.name} of ${cellSizeSaid(first).replace(' x ',' by ')}. `
        +'Laying them side by side would need resampling, which is not built.');
    const dx=(m.origin[0]-first.origin[0])/rx,dy=(m.origin[1]-first.origin[1])/ry;
    if(!close(dx,Math.round(dx),1)||!close(dy,Math.round(dy),1))
      throw new Error(`${name}'s cells are offset from ${tiles[0]!.name}'s by part of a cell. Laying them side by side would need resampling, which is not built.`);
    if((m.sourceRegistration??'PixelIsArea')!==(first.sourceRegistration??'PixelIsArea'))
      throw new Error(`${name} places its values at ${m.sourceRegistration?'grid nodes':'cell areas'}, ${tiles[0]!.name} at ${first.sourceRegistration?'grid nodes':'cell areas'}. `
        +'Read them one at a time.');
  }
  // THE FILES AS ONE SOURCE: the smallest rectangle on their shared grid holding every one.
  const west=Math.min(...tiles.map(t=>t.metadata.origin[0])),north=Math.max(...tiles.map(t=>t.metadata.origin[1]));
  const col=(m:RasterMetadata)=>Math.round((m.origin[0]-west)/rx),row=(m:RasterMetadata)=>Math.round((m.origin[1]-north)/ry);
  const width=Math.max(...tiles.map(t=>col(t.metadata)+t.metadata.width)),height=Math.max(...tiles.map(t=>row(t.metadata)+t.metadata.height));
  const widest=tiles.find(t=>wide(t.metadata))?.metadata??first;
  const source:RasterMetadata={...widest,width,height,origin:[west,north],resolution:[rx,ry],
    bounds:[west,north+height*ry,west+width*rx,north],blockWidth:first.blockWidth,blockHeight:first.blockHeight,
    noData:widest.noData,gdal:null,band:null,geoKeys:first.geoKeys,
    ...(first.sourceRegistration?{sourceRegistration:first.sourceRegistration}:{}),
    description:`${tiles.length} file${tiles.length===1?'':'s'} laid side by side`};
  // THE WINDOW over the area, on that grid and within it, as rasterWindow places one in a single file.
  const [w,s,e,n]=geometryBounds(boundaryInGrid(boundary,source)),px=padding*rx,py=padding*-ry;
  if(!reachesArea(source,boundary,padding))throw new Error('None of the chosen files reaches the study area: check that they cover it.');
  const window:[number,number,number,number]=[Math.max(0,cellFloor((w-px-west)/rx)),Math.max(0,cellFloor((n+py-north)/ry)),
    Math.min(width,cellCeil((e+px-west)/rx)),Math.min(height,cellCeil((s-py-north)/ry))];
  const ww=window[2]-window[0],wh=window[3]-window[1];
  if(ww<1||wh<1)throw new Error('The study area does not cover any cell of the chosen files.');
  // THE CELL LIMIT A KEPT RASTER ALREADY HAS (widgets/caps.json), as for catalog files: not a new one.
  if(ww*wh>MAX_RASTER_CELLS)throw new Error(`The window over this area is ${ww.toLocaleString('en')} by ${wh.toLocaleString('en')} cells, `
    +`past the ${MAX_RASTER_CELLS.toLocaleString('en')} a raster may keep. Choose a smaller study area.`);
  const parts:TilePart[]=[];
  tiles.forEach((t,tile)=>{
    const dc=col(t.metadata),dr=row(t.metadata);
    const a0=Math.max(window[0],dc),a1=Math.min(window[2],dc+t.metadata.width),b0=Math.max(window[1],dr),b1=Math.min(window[3],dr+t.metadata.height);
    if(a0<a1&&b0<b1)parts.push({tile,window:[a0-dc,b0-dr,a1-dc,b1-dr],at:[a0-window[0],b0-window[1]]});
  });
  // FILES ROUND THE AREA, NONE ON IT (Gemini's review of PR #45, 2026-12-13): their rectangle reached the area and no file
  // did, so the window was all no value, from no file.
  if(!parts.length)throw new Error('None of the chosen files reaches the study area: check that they cover it.');
  const origin:[number,number]=[west+window[0]*rx,north+window[1]*ry];
  const metadata:RasterMetadata={...source,width:ww,height:wh,origin,bounds:[origin[0],origin[1]+wh*ry,origin[0]+ww*rx,origin[1]]};
  return {metadata,source,window,parts};
}

/** THE WINDOW'S CELLS NO CHOSEN FILE HOLDS (Gemini's review of PR #45): a file missing between others, or one left out,
 *  inside the files' rectangle, where the study area's reach past the rectangle (`rasterOverhang`) cannot see it. */
export function uncoveredCells(plan:TilePlan):number{
  // Counted in bands of rows the same files cross, from the parts' edges: a cell at a time was a byte for each of up to
  // 166 million cells.
  const {width,height}=plan.metadata,boxes=plan.parts.map(({window:[c0,r0,c1,r1],at:[x,y]})=>[x,y,x+c1-c0,y+r1-r0] as const);
  const rows=[...new Set([0,height,...boxes.flatMap(b=>[b[1],b[3]])])].sort((a,b)=>a-b);
  let held=0;
  for(let i=0;i+1<rows.length;i++){
    const spans=boxes.filter(b=>b[1]<=rows[i]!&&b[3]>=rows[i+1]!).map(b=>[b[0],b[2]] as const).sort((a,b)=>a[0]-b[0]);
    let across=0,end=-Infinity;
    for(const [a,b] of spans){if(b<=end)continue;across+=b-Math.max(a,end);end=b;}
    held+=across*(rows[i+1]!-rows[i]!);
  }
  return width*height-held;
}
export const uncoveredSentence=(plan:TilePlan):string=>{const none=uncoveredCells(plan);
  return none?`${none.toLocaleString('en')} cell${none===1?'':'s'} of the window lie${none===1?'s':''} in none of the chosen files, so `
    +`${none===1?'it has no value':'they have no values'}.`:'';};

export interface TileCounts {files:number; filesRead:number; cells:number; noData:number;
  /** Cells two files both gave a value, and of those, cells where the values differ: the later file's is kept. */
  twice:number; differing:number}

/** Reads each part with `read` (a file's window, no data as NaN, as readRasterWindow gives it) and lays it in place. A
 *  cell keeps the value of the last file that gives one; no data never covers a value. */
export async function readTiles(plan:TilePlan,read:(tile:number,window:[number,number,number,number])=>Promise<RasterValues>,
  onPart:(done:number,of:number)=>void=()=>{}):Promise<{values:RasterValues;counts:TileCounts}>{
  const {width,height}=plan.metadata,values:RasterValues=wide(plan.metadata)?new Float64Array(width*height):new Float32Array(width*height);
  values.fill(Number.NaN);
  let twice=0,differing=0,done=0;onPart(0,plan.parts.length);
  for(const part of plan.parts){
    const cells=await read(part.tile,part.window),pw=part.window[2]-part.window[0],ph=part.window[3]-part.window[1];
    if(cells.length!==pw*ph)throw new Error('A file gave a window of the wrong size.');
    for(let r=0;r<ph;r++){const base=(part.at[1]+r)*width+part.at[0];
      for(let c=0;c<pw;c++){const v=cells[r*pw+c]!;if(!Number.isFinite(v))continue;
        const held=values[base+c]!;if(Number.isFinite(held)){twice++;if(held!==v)differing++;}
        values[base+c]=v;}}
    onPart(++done,plan.parts.length);
  }
  let noData=0;for(let i=0;i<values.length;i++)if(Number.isNaN(values[i]!))noData++;
  return {values,counts:{files:new Set(plan.parts.map(p=>p.tile)).size,filesRead:plan.parts.length,cells:values.length,noData,twice,differing}};
}

/** What was laid side by side, in one sentence: the files, the window, and any cell two files gave differently. */
export function tilesSentence(names:readonly string[],plan:TilePlan,counts:TileCounts):string{
  const listed=names.length<=4?names.join(', '):`${names.slice(0,3).join(', ')} and ${names.length-3} more`;
  return `${names.length} file${names.length===1?'':'s'} laid side by side (${listed}): ${plan.metadata.width.toLocaleString('en')} by `
    +`${plan.metadata.height.toLocaleString('en')} cells, ${counts.noData.toLocaleString('en')} with no value.`
    +(counts.differing?` ${counts.differing.toLocaleString('en')} cell${counts.differing===1?' was':'s were'} given different values by two files; the later file's is kept.`:'');
}

/** A FILE'S BOX ON LONGITUDE AND LATITUDE, where the chooser draws it: a UTM file's bounds are eastings and northings
 *  (gis-2). Kept per file, since a box is drawn on every change to what is chosen. */
const lonLatBoxes=new WeakMap<object,[number,number,number,number]>();
export function tileLonLatBounds(m:Pick<RasterMetadata,'bounds'|'crs'>):[number,number,number,number]{
  const known=lonLatBoxes.get(m);if(known)return known;
  const box=gridLonLatBounds(m) as [number,number,number,number];lonLatBoxes.set(m,box);return box;
}
/** The ground the chooser draws: the study area's box, widened by the size of a file around it, in degrees. */
export function tileFrame(tiles:readonly {reaches?:boolean;metadata?:RasterMetadata}[],boundary:Boundary):[number,number,number,number]{
  const [w,s,e,n]=geometryBounds(boundary),sized=tiles.find(t=>t.reaches&&t.metadata)?.metadata??tiles.find(t=>t.metadata)?.metadata;
  const box=sized?tileLonLatBounds(sized):null,dx=box?box[2]-box[0]:0,dy=box?box[3]-box[1]:0;
  return [w-dx,s-dy,e+dx,n+dy];
}
/** Whether a file lies in a frame of degrees. */
export const inTileFrame=(m:RasterMetadata,f:readonly number[])=>{const b=tileLonLatBounds(m);
  return b[2]>f[0]!&&b[0]<f[2]!&&b[3]>f[1]!&&b[1]<f[3]!;};
/** The ground drawn: the study area and every file shown, whole, in degrees. */
export function tilesExtent(shown:readonly RasterMetadata[],boundary:Boundary):[number,number,number,number]{
  const [aw,as,ae,an]=geometryBounds(boundary),boxes=shown.map(tileLonLatBounds);
  return [Math.min(aw,...boxes.map(b=>b[0])),Math.min(as,...boxes.map(b=>b[1])),Math.max(ae,...boxes.map(b=>b[2])),Math.max(an,...boxes.map(b=>b[3]))];
}

/** EACH FILE'S NAME ON THE MAP (the practitioner, 2026-12-12: the tiles should carry the filename, to map name to tile).
 *  `room` is each file's box on the map, in pixels; text is 14 px, about 8.4 px a character. Where the whole name does
 *  not fit, the name without what every name shares (cut back to a separator, so N14E120 and N14E121 do not share
 *  N14E12); where that does not fit either, its place in the list, counted from 1; where not even that fits, nothing. */
export function tileMapLabels(names:readonly string[],room:readonly {w:number;h:number}[],charPx=8.4,linePx=20)
    :{labels:string[];prefix:string;suffix:string;numbered:boolean}{
  const SEP=/[_\-. ]/;
  let prefix='',suffix='';
  if(names.length>1){
    let p=names.reduce((a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return a.slice(0,i);});
    while(p&&!SEP.test(p[p.length-1]!))p=p.slice(0,-1);
    const rest=names.map(n=>n.slice(p.length));
    let s=rest.reduce((a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[a.length-1-i]===b[b.length-1-i])i++;return a.slice(a.length-i);});
    while(s&&!SEP.test(s[0]!))s=s.slice(1);
    if(rest.every(r=>r.length>s.length)){prefix=p;suffix=s;}else prefix=p&&names.every(n=>n.length>p.length)?p:'';
  }
  const fits=(text:string,r:{w:number;h:number})=>r.h>=linePx&&text.length*charPx<=r.w-8;
  let numbered=false,shortened=false;
  const labels=names.map((name,i)=>{const r=room[i]!;if(fits(name,r))return name;
    const own=name.slice(prefix.length,name.length-suffix.length);
    if((prefix||suffix)&&own&&fits(own,r)){shortened=true;return own;}
    const place=String(i+1);if(fits(place,r)){numbered=true;return place;}return '';});
  return shortened?{labels,prefix,suffix,numbered}:{labels,prefix:'',suffix:'',numbered};
}
