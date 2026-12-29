/** SATELLITE FILES READ INTO ONE RASTER (experiment 250).
 *
 *  Raster input's second source. The files a catalog search found over the study area are read by range over the
 *  area's bounding window and laid side by side into one grid, at the files' own cells: nothing is resampled. Built for
 *  products on a north-up longitude-latitude grid (`projection: 'geographic'` in the reader), the elevation models
 *  first. A product on another grid (MODIS's sinusoid) is not read into a raster; Sample a raster reads it over areas
 *  or at points.
 *
 *  Files whose cells differ in size stop the run, naming both sizes: laying them together would need resampling, which
 *  is not built. Copernicus DEM's files do so above 50° of latitude, where its cells widen. */
import {boundaryInGrid,utmOfCRS,type RasterCRS} from './raster-crs.js';
import type {Boundary} from './types.js';
import type {CatalogItem} from './satellite-catalog.js';
import type {GridReader} from './satellite-grid-sample.js';
import {MAX_RASTER_CELLS} from './raster-limits.js';

interface Image {getOrigin():number[]; getResolution():number[]; getWidth():number; getHeight():number;
  readRasters(o:{window:number[]}):Promise<ArrayLike<number>[]>; getCRS?():string}
export type OpenImage=(url:string)=>Promise<Image>;

export interface SatelliteRasterCounts {files:number; filesReaching:number; width:number; height:number; cells:number;
  noData:number; resolution:[number,number];
  /** The cells are metres on a side (a UTM grid), not degrees. */
  metres?:boolean}
export interface SatelliteRaster {width:number; height:number; origin:[number,number]; resolution:[number,number];
  values:Float32Array; bounds:[number,number,number,number]; counts:SatelliteRasterCounts;
  /** The files' grid: EPSG:4326, or the WGS84 UTM zone they share (gis-2). */
  crs:RasterCRS}

/** The bounding box of an area: west, south, east, north. */
export function boundaryBox(b:Boundary):[number,number,number,number]{
  let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;
  const rings=b.type==='Polygon'?b.coordinates:b.coordinates.flat();
  for(const ring of rings)for(const [x,y] of ring as number[][]){if(x!<w)w=x!;if(x!>e)e=x!;if(y!<s)s=y!;if(y!>n)n=y!;}
  return [w,s,e,n];
}

const sameSize=(a:readonly number[],b:readonly number[])=>Math.abs(a[0]!-b[0]!)<=1e-12*Math.abs(a[0]!)+1e-15&&Math.abs(a[1]!-b[1]!)<=1e-12*Math.abs(a[1]!)+1e-15;

/** Reads every file's part of the window. `open` is terrio's `openImage`, passed in so Node and the browser share this;
 *  `token` is appended to each file's address where the product's storage needs one. */
export async function readSatelliteRaster(items:readonly CatalogItem[],reader:GridReader,layerKey:string,area:Boundary,
  open:OpenImage,token:string|null,onFile:(done:number,of:number)=>void=()=>{}):Promise<SatelliteRaster>{
  // A UTM PRODUCT (gis-2): Sentinel-2 and Landsat files are read in their own zone's grid, never resampled.
  if(reader.projection!=='geographic'&&reader.projection!=='utm')throw new Error('These files are on a projected grid, not in longitude and latitude, '
    +'so they are not read into one raster. Sample a raster reads them over areas or at points.');
  const layer=reader.layers[layerKey];
  if(!layer)throw new Error(`This product has no "${layerKey}" layer. It has ${Object.keys(reader.layers).join(', ')}.`);
  if(!items.length)throw new Error('The search found no files over this area: there is nothing to read.');
  const fileOf=(item:CatalogItem)=>item.files.find(x=>x.key===layer.variable);
  const href=(item:CatalogItem)=>{const f=fileOf(item);
    if(!f)throw new Error(`Item ${item.id} has no ${layer.variable} file.`);
    return token?`${f.href}${f.href.includes('?')?'&':'?'}${token}`:f.href;};
  // EVERY FILE'S HEADER FIRST: the grid is the first file's, and every other must have its cell size.
  const images=await Promise.all(items.map(async item=>({item,image:await open(href(item))})));
  const first=images[0]!.image,[rx,ry]=first.getResolution() as [number,number],[ox,oy]=first.getOrigin() as [number,number];
  // ONE GRID: the first file's CRS, which every other must share. A UTM product's files in two zones lie on two grids.
  const crsOf=(image:Image)=>reader.projection==='utm'?image.getCRS?.()??'':'EPSG:4326';
  const crs=crsOf(first) as RasterCRS;
  if(reader.projection==='utm'&&!utmOfCRS(crs))throw new Error(`${images[0]!.item.id} is in ${crs||'a coordinate system it does not state'}, not WGS84 UTM, so it is not read here.`);
  for(const {item,image} of images)if(crsOf(image)!==crs)
    throw new Error(`${item.id} is in ${crsOf(image)}, ${images[0]!.item.id} in ${crs}. Laying them into one raster would need resampling, which is not built: `
      +'search a smaller area, or dates on which one zone covers it.');
  const units=reader.projection==='utm'?'metres':'degrees';
  for(const {item,image} of images)if(!sameSize(image.getResolution(),[rx,ry]))
    throw new Error(`${item.id} has cells of ${image.getResolution().slice(0,2).map(v=>Math.abs(v)).join(' by ')} ${units}, `
      +`${images[0]!.item.id} of ${Math.abs(rx)} by ${Math.abs(ry)}. Laying them into one raster would need resampling, which is not built.`);
  // THE AREA'S BOX IN THE FILES' GRID: the outline taken into a UTM zone first.
  const box=boundaryBox(boundaryInGrid(area,{crs}));
  // THE WINDOW, on the first file's grid, covering the area's box.
  const c0=Math.floor((box[0]-ox)/rx),c1=Math.ceil((box[2]-ox)/rx),r0=Math.floor((box[3]-oy)/ry),r1=Math.ceil((box[1]-oy)/ry);
  const width=c1-c0,height=r1-r0;
  if(width<1||height<1)throw new Error('The study area has no extent to read over.');
  // THE CELL LIMIT A KEPT RASTER ALREADY HAS (widgets/caps.json), not a new one.
  if(width*height>MAX_RASTER_CELLS)throw new Error(`The window over this area is ${width.toLocaleString('en')} by ${height.toLocaleString('en')} cells, `
    +`past the ${MAX_RASTER_CELLS.toLocaleString('en')} a raster may keep. Choose a smaller study area.`);
  const values=new Float32Array(width*height).fill(Number.NaN);
  const fill=reader.fill;
  let done=0,reaching=0;
  onFile(0,images.length);
  for(const {item,image} of images){
    // A STORED VALUE TIMES THE SCALE PLUS THE OFFSET, as the item states them for this file, or the reader's scale.
    const file=fileOf(item)!,scale=file.scale??reader.scale??1,offset=file.offset??reader.offset??0;
    const [fx,fy]=image.getOrigin() as [number,number],fw=image.getWidth(),fh=image.getHeight();
    // The file's place on the window's grid, in whole cells: files of one product share a grid.
    const dc=Math.round((fx-ox)/rx)-c0,dr=Math.round((fy-oy)/ry)-r0;
    const a0=Math.max(0,dc),a1=Math.min(width,dc+fw),b0=Math.max(0,dr),b1=Math.min(height,dr+fh);
    if(a0<a1&&b0<b1){
      reaching++;
      const [cells]=await image.readRasters({window:[a0-dc,b0-dr,a1-dc,b1-dr]});
      const w=a1-a0;
      for(let r=b0;r<b1;r++)for(let c=a0;c<a1;c++){
        const v=cells![(r-b0)*w+(c-a0)]!;
        // ONLY A VALUE IS WRITTEN: files overlap at their edges, and a later file's fill there erased an earlier file's
        // value (PR #40's review, 2026-12-09). The window starts as no value everywhere.
        if(Number.isFinite(v)&&(fill===null||v!==fill))values[r*width+c]=v*scale+offset;
      }
    }
    onFile(++done,images.length);
  }
  let noData=0;for(let i=0;i<values.length;i++)if(Number.isNaN(values[i]!))noData++;
  const origin:[number,number]=[ox+c0*rx,oy+r0*ry];
  const bounds:[number,number,number,number]=[origin[0],origin[1]+height*ry,origin[0]+width*rx,origin[1]];
  return {width,height,origin,resolution:[rx,ry],values,bounds,crs,
    counts:{files:items.length,filesReaching:reaching,width,height,cells:width*height,noData,resolution:[rx,ry],...(reader.projection==='utm'?{metres:true}:{})}};
}
