import {PMTiles} from 'pmtiles';
import {contentHash} from './project-files.js';
import {keepBytes,readPDF} from './evidence-storage.js';

/** A BASEMAP IMPORTED ONCE, FOR ONE AREA, AND KEPT ON THE DEVICE. Experiment 163.
 *
 *  The practitioner, 2026-11-02: *"import the tiles one time while connected and use the study area
 *  as boundary"*, and *"we keep specs not the asset."* So the spec below travels in the workflow and
 *  the tiles do not. Another laptop presses Import and gets what is published then, which is why
 *  `basemapLimitation` says so and why no digest here is checked against anything from elsewhere.
 *
 *  ONE PACKED FILE RATHER THAN A ROW PER TILE, in the store project files use, read when a map asks.
 *  `payload-store` is loaded whole at start-up, and Nigeria at zoom 10 is about 33 MB. */
export const TILE_SOURCE='https://data.source.coop/protomaps/openstreetmap/v4.pmtiles';
export const TILE_CREDIT='© OpenStreetMap contributors, ODbL · Protomaps';
export const TILE_MAX_ZOOMS=[8,9,10,11] as const;
export const TILE_DEFAULT_MAX_ZOOM=10;

export interface TileExtractSpec {
  source:string;
  /** West, south, east, north, from what the map draws. */
  bounds:[number,number,number,number];
  minZoom:number;
  maxZoom:number;
  /** When the archive was built, as it says. */
  built?:string;
  /** Local handle for the packed tiles: says nothing on another device, where it finds nothing. */
  digest?:string;
  tiles?:number;
  bytes?:number;
}

// 180° IS THE GRID'S EAST EDGE, so it falls in the last column rather than one past it.
const tileX=(lon:number,z:number)=>Math.min(2**z-1,Math.floor((lon+180)/360*2**z));
const tileY=(lat:number,z:number)=>{const r=lat*Math.PI/180;
  return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z);};

/** Every tile touching the boundary, lowest zoom first. */
export function tilesIn(bounds:TileExtractSpec['bounds'],minZoom:number,maxZoom:number):[number,number,number][]{
  const [west,south,east,north]=bounds,found:[number,number,number][]=[];
  for(let z=minZoom;z<=maxZoom;z++){
    // ACROSS 180° (gis-8): west greater than east is an extent that crosses the antimeridian, so the columns run from
    // west to the grid's east edge and on from its west edge to east, not back across the whole planet.
    const columns=west>east?[[tileX(west,z),2**z-1],[0,tileX(east,z)]]:[[tileX(west,z),tileX(east,z)]];
    for(const [from,to] of columns)
      for(let x=from!;x<=to!;x++)
        for(let y=tileY(north,z);y<=tileY(south,z);y++)found.push([z,x,y]);
  }
  return found;
}

/** THE EXTENT OF EVERYTHING A MAP DREW, from every `coordinates` array in its output: a study area,
 *  points and polygons alike. The first version read polygon layers only, so a map of a study area
 *  imported nothing; the practitioner, 2026-11-02: *"import tiles does not work"*. */
export function drawnBounds(value:unknown):TileExtractSpec['bounds']|null{
  let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;
  // THE LONGITUDES DRAWN, so the extent can be the narrowest run of them (gis-8): the least and greatest longitude of
  // islands either side of 180° is a band round the whole planet.
  const longitudes=new Set<number>();
  const visit=(node:unknown,inCoordinates:boolean)=>{
    if(Array.isArray(node)){
      if(inCoordinates&&node.length>=2&&typeof node[0]==='number'&&typeof node[1]==='number'){
        const [lon,lat]=node as number[];
        if(Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon!)<=180&&Math.abs(lat!)<=90){
          west=Math.min(west,lon!);east=Math.max(east,lon!);south=Math.min(south,lat!);north=Math.max(north,lat!);
          longitudes.add(lon===-180?180:lon!);}
        return;
      }
      for(const item of node)visit(item,inCoordinates);return;
    }
    if(node&&typeof node==='object')
      for(const [key,item] of Object.entries(node))visit(item,inCoordinates||key==='coordinates');
  };
  visit(value,false);
  if(!(west<=east&&south<=north))return null;
  // The widest gap between longitudes drawn is where the extent is open. Across 180° it is the gap from the greatest
  // round to the least; where another gap is wider, the extent runs from that gap's east side round to its west side
  // and crosses 180°, which is the same rule `geometryExtent` keeps for a study area's parts.
  const sorted=[...longitudes].sort((a,b)=>a-b);
  let widest=sorted[0]!+360-sorted.at(-1)!,at=-1;
  for(let i=1;i<sorted.length;i++){const gap=sorted[i]!-sorted[i-1]!;if(gap>widest){widest=gap;at=i;}}
  if(at<0)return [west,south,east,north];
  const eastSide=sorted[at-1]!;
  return [sorted[at]!,south,eastSide===180?-180:eastSide,north];
}

/** A four-byte index length, the index as JSON, then the tiles end to end. */
export function packTiles(tiles:Map<string,Uint8Array>):Uint8Array<ArrayBuffer>{
  const index:Record<string,[number,number]>={};let at=0;
  for(const [key,bytes] of tiles){index[key]=[at,bytes.length];at+=bytes.length;}
  const head=new TextEncoder().encode(JSON.stringify(index));
  const packed=new Uint8Array(4+head.length+at);
  new DataView(packed.buffer).setUint32(0,head.length);
  packed.set(head,4);
  let write=4+head.length;
  for(const bytes of tiles.values()){packed.set(bytes,write);write+=bytes.length;}
  return packed;
}
export function unpackTile(packed:Uint8Array<ArrayBuffer>,key:string):Uint8Array<ArrayBuffer>|null{
  const length=new DataView(packed.buffer,packed.byteOffset).getUint32(0);
  const index=JSON.parse(new TextDecoder().decode(packed.subarray(4,4+length))) as Record<string,[number,number]>;
  const found=index[key];
  return found?packed.slice(4+length+found[0],4+length+found[0]+found[1]):null;
}

/** Fetches the tiles for a spec by range request and keeps them. Absent tiles are ocean or nothing
 *  and are not an error; the archive has no tile there. */
export async function importTiles(request:Pick<TileExtractSpec,'source'|'bounds'|'minZoom'|'maxZoom'>,
  progress:(done:number,total:number)=>void):Promise<TileExtractSpec>{
  const archive=new PMTiles(request.source);
  const metadata=await archive.getMetadata() as {version?:string;'planetiler:osm:osmosisreplicationtime'?:string};
  const wanted=tilesIn(request.bounds,request.minZoom,request.maxZoom);
  const held=new Map<string,Uint8Array>();
  let next=0,done=0;
  const worker=async()=>{
    while(next<wanted.length){
      const [z,x,y]=wanted[next++]!;
      const tile=await archive.getZxy(z,x,y);
      if(tile)held.set(`${z}/${x}/${y}`,new Uint8Array(tile.data));
      progress(++done,wanted.length);
    }
  };
  await Promise.all(Array.from({length:8},worker));
  const packed=packTiles(held),digest=await contentHash(packed);
  await keepBytes(new Map([[digest,packed]]));
  const built=metadata['planetiler:osm:osmosisreplicationtime'];
  return {...request,...(built?{built}:{}),digest,tiles:held.size,bytes:packed.length};
}

const opened=new Map<string,Uint8Array<ArrayBuffer>>();
export async function tilesOnDevice(digest:string|undefined):Promise<Uint8Array<ArrayBuffer>|null>{
  if(!digest)return null;
  const held=opened.get(digest)??await readPDF(digest);
  if(held)opened.set(digest,held);
  return held;
}
