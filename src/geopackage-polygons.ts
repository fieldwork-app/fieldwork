/** BOUNDARIES FROM A GEOPACKAGE, for Polygon layer (2026-12-08).
 *
 *  A GeoPackage of administrative boundaries is the most ordinary GIS deliverable there is, and until this date Polygon
 *  layer read GeoJSON only. `wkb.ts` decoded every WKB geometry and nothing in the application used it; Point data's
 *  GeoPackage reader lists point layers only.
 *
 *  THE RESULT IS A GEOJSON FEATURECOLLECTION, so `readPolygonFeatures` checks it exactly as it checks a GeoJSON file:
 *  closed rings, at least four positions, degrees, the naming property. One set of checks, whichever format came in.
 */
import type {Database,SqlValue} from 'sql.js';
import {decodeWkb,type WkbGeometry} from './wkb.js';
import {geoPackageLayersOf,quote,records,type GeoPackageLayer} from './input-data.js';
import {utmFromEPSGCode} from './metric-crs.js';
import {metric} from './catchments.js';

export const POLYGON_LAYER_TYPES=['POLYGON','MULTIPOLYGON'] as const;

/** The polygon layers a source can read: 2D, in EPSG:4326 or a WGS84 UTM zone. Anything else is refused by its code. */
export const geoPackagePolygonLayers=(db:Database):GeoPackageLayer[]=>geoPackageLayersOf(db,POLYGON_LAYER_TYPES,'polygon');

/** The WKB inside a GeoPackage geometry blob, past its header and envelope, or null for an empty geometry.
 *
 *  The header is magic `GP`, version 0, a flags byte, the srs_id, then an envelope whose size the flags state. An
 *  extended geometry (flag bit 5) or reserved bits are refused, as Point data's reader refuses them. */
export function geoPackageWkb(bytes:unknown,srsId:number):Uint8Array|null{
  if(bytes===null)return null;
  if(!(bytes instanceof Uint8Array)||bytes.length<8)throw new Error('Invalid GeoPackage geometry.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),flags=bytes[3]!,little=!!(flags&1),envelope=(flags>>1)&7;
  if(bytes[0]!==71||bytes[1]!==80||bytes[2]!==0||(flags&224)||envelope>4||view.getInt32(4,little)!==srsId)
    throw new Error('Unsupported GeoPackage geometry header or CRS.');
  if(flags&16)return null;
  const offset=8+[0,32,48,48,64][envelope]!;
  if(bytes.length<offset+5)throw new Error('Truncated GeoPackage geometry.');
  return bytes.subarray(offset);
}

const round9=(value:number)=>Number(value.toFixed(9));

/** Every feature of one polygon layer, as GeoJSON in CRS84.
 *
 *  A UTM layer is converted vertex by vertex with the same projection Point data uses; a vertex outside the zone is
 *  refused there, not guessed at. A point or line in a polygon layer is handed on as it is, so `readPolygonFeatures`
 *  refuses it by its feature number. Every other column becomes a property; a binary column is refused, as in Point
 *  data, because no property can hold it. */
export function geoPackagePolygonCollection(db:Database,layer:string){
  return geoPackageCollection(db,layer,geoPackagePolygonLayers(db),'polygon');
}
/** ONE LAYER'S FEATURES, WHATEVER THEIR KIND (2026-12-25, gis-1: Line layer reads GeoPackage line tables too). `layers`
 *  are the ones a reader may open, as `geoPackageLayersOf` listed them; every coordinate, at any depth, is taken out of
 *  a UTM zone the same way. */
export function geoPackageCollection(db:Database,layer:string,layers:readonly GeoPackageLayer[],noun:string){
  const valid=layers.find(l=>l.table_name===layer);
  if(!valid)throw new Error(`"${layer}" is not a ${noun} layer this reader can open.`);
  const columns=records(db,`PRAGMA table_info(${quote(layer)})`);
  const key=columns.find(c=>c.pk===1)?.name;
  const order=typeof key==='string'?` ORDER BY ${quote(key)}`:'';
  const rows=records(db,`SELECT * FROM ${quote(layer)}${order}`);
  const utm=utmFromEPSGCode(valid.epsg),m=utm?metric(utm.zone,utm.hemisphere):undefined;
  const point=(p:[number,number]):[number,number]=>{const [lon,lat]=m!.inverse(p);return [round9(lon!),round9(lat!)];};
  const deg=(c:unknown):unknown=>typeof (c as unknown[])[0]==='number'?point(c as [number,number]):(c as unknown[]).map(deg);
  const geometryOf=(g:WkbGeometry)=>m&&'coordinates' in g?{...g,coordinates:deg(g.coordinates)} as WkbGeometry:g;
  return {type:'FeatureCollection' as const,features:rows.map((row,index)=>{
    const wkb=geoPackageWkb(row[valid.column_name] as SqlValue,valid.srs_id);
    const properties=Object.fromEntries(Object.entries(row).filter(([k])=>k!==valid.column_name));
    const binary=Object.entries(properties).find(([,v])=>v instanceof Uint8Array);
    if(binary)throw new Error(`Column "${binary[0]}" holds binary data, which no feature property can carry.`);
    const id=typeof key==='string'&&row[key]!==null?String(row[key]):`feature-${index+1}`;
    return {type:'Feature' as const,id,properties,geometry:wkb?geometryOf(decodeWkb(wkb)):null};
  })};
}

/** Whether these bytes are an SQLite database, which is what a GeoPackage is. Read from the bytes, not the name. */
export const isSQLite=(bytes:Uint8Array):boolean=>
  new TextDecoder().decode(bytes.subarray(0,16))==='SQLite format 3\u0000';
