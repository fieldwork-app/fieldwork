import type {Bounds} from './types.js';

/** WHICH OVERTURE FILES HOLD A STUDY AREA, FROM OVERTURE'S OWN CATALOGUE (docs/audits/overture-maps-themes.md).
 *
 *  Overture publishes each type as GeoParquet files on S3, and a STAC catalogue beside them. Each type's collection
 *  lists every file's extent, in the order of its item links; each item names the file and its size. A study area
 *  meets one to three of them. Without the catalogue every file's footer had to be read to learn the same thing:
 *  measured 2026-12-04 over Bunia, Overture Places read 16 footers, 44 MB in 52 requests and 8.9 s, for one row group,
 *  and one of two runs failed part-way. */
export const OVERTURE_STAC='https://stac.overturemaps.org';

export interface OvertureFile {href:string;bytes:number;bbox:Bounds}

/** A box meets another when they share any point. Boxes are west, south, east, north; a box across 180° has its west
 *  greater than its east, as RFC 7946 writes it, and is read as its two sides of the line (Gemini on PR #21). */
const sides=(a:readonly number[]):number[][]=>a[0]!>a[2]!?[[a[0]!,a[1]!,180,a[3]!],[-180,a[1]!,a[2]!,a[3]!]]:[[...a]];
const plain=(a:readonly number[],b:readonly number[])=>a[2]!>=b[0]!&&a[0]!<=b[2]!&&a[3]!>=b[1]!&&a[1]!<=b[3]!;
export const meets=(a:readonly number[],b:readonly number[])=>sides(a).some(x=>sides(b).some(y=>plain(x,y)));
export const meetsAny=(a:readonly number[],boxes:readonly Bounds[])=>boxes.some(b=>meets(a,b));

const json=async(url:string,fetcher:typeof fetch,what:string)=>{
  const response=await fetcher(url);
  if(!response.ok)throw new Error(`Overture's catalogue did not give ${what}: HTTP ${response.status} from ${url}.`);
  return response.json() as Promise<Record<string,unknown>>;
};

/** The release the catalogue names as latest. The release read is recorded with what was read, so a run stays
 *  reproducible though the default moves. */
export async function latestOvertureRelease(fetcher:typeof fetch=fetch):Promise<string>{
  const root=await json(`${OVERTURE_STAC}/catalog.json`,fetcher,'its list of releases');
  const latest=typeof root.latest==='string'?root.latest:'';
  if(!/^\d{4}-\d{2}-\d{2}\.\d+$/.test(latest))throw new Error('Overture\'s catalogue names no latest release this understands. Its layout may have changed.');
  return latest;
}

interface Link {rel?:string;href?:string}
interface Item {bbox?:number[];assets?:Record<string,{href?:string;'file:size'?:number}>}

/** The files of one theme and type whose extent meets any of the boxes. The collection's extents preselect; each
 *  chosen item's own extent confirms. Where the collection's extents are not one per item, every item is read. */
export async function overtureFilesFor(release:string,theme:string,type:string,boxes:readonly Bounds[],
  fetcher:typeof fetch=fetch):Promise<{files:OvertureFile[];total:number;collection:string}>{
  const collection=`${OVERTURE_STAC}/${release}/${theme}/${type}/collection.json`;
  const c=await json(collection,fetcher,`the ${theme} ${type} files of release ${release}`);
  const items=((c.links??[]) as Link[]).filter(l=>l.rel==='item'&&l.href).map(l=>new URL(l.href!,collection).href);
  if(!items.length)throw new Error(`Overture's catalogue lists no ${type} files for release ${release}.`);
  const extents=(((c.extent as {spatial?:{bbox?:number[][]}})?.spatial?.bbox)??[]).slice(1);
  const candidates=extents.length===items.length?items.filter((_,i)=>meetsAny(extents[i]!,boxes)):items;
  const files:OvertureFile[]=[];
  for(const url of candidates){
    const item=await json(url,fetcher,`the ${type} file ${url}`) as Item;
    if(!item.bbox||!meetsAny(item.bbox,boxes))continue;
    const asset=item.assets?.aws??Object.values(item.assets??{})[0];
    if(!asset?.href||!Number.isFinite(asset['file:size']))throw new Error(`Overture's catalogue entry ${url} names no file to read.`);
    files.push({href:asset.href,bytes:asset['file:size']!,bbox:item.bbox.slice(0,4) as Bounds});
  }
  return {files,total:items.length,collection};
}

const statistic=(value:unknown):number|null=>{const n=typeof value==='bigint'?Number(value):Number(value);return Number.isFinite(n)?n:null;};

interface RowGroupMeta {num_rows:bigint|number;columns:{meta_data?:{path_in_schema?:string[];statistics?:{min_value?:unknown;max_value?:unknown}}}[]}

/** Which row groups can hold a record meeting the boxes, by their recorded `bbox` statistics. A group without them
 *  cannot be excluded, so it is kept: missing a region is worse than reading more than needed. Overture's `bbox`
 *  columns are 32-bit, so they bracket the true coordinate; they select row groups, and coordinates come from the
 *  geometry. */
export function rowGroupWindows(metadata:{row_groups:RowGroupMeta[]},boxes:readonly Bounds[]){
  const windows:{start:number;end:number}[]=[];let offset=0,groups=0;
  for(const group of metadata.row_groups){
    const rows=Number(group.num_rows),bounds:Record<string,{min:number|null;max:number|null}>={};
    for(const column of group.columns){
      const path=(column.meta_data?.path_in_schema||[]).join('.');
      if(path.startsWith('bbox.'))bounds[path.slice(5)]={min:statistic(column.meta_data?.statistics?.min_value),max:statistic(column.meta_data?.statistics?.max_value)};
    }
    const {xmin,xmax,ymin,ymax}=bounds;
    const known=xmin?.min!=null&&xmax?.max!=null&&ymin?.min!=null&&ymax?.max!=null;
    if(!known||meetsAny([xmin!.min!,ymin!.min!,xmax!.max!,ymax!.max!],boxes))windows.push({start:offset,end:offset+rows});
    offset+=rows;groups++;
  }
  return {windows,groups};
}
