/** THE SAME FILE READS AT EVERY DOOR (gis-1, 2026-12-25).
 *
 *  The GIS audit found Fieldwork's vector inputs reading different formats: Study area took GeoJSON only, though
 *  `geopackage-polygons.ts` read polygon GeoPackages for Polygon layer; Line layer took no GeoPackage, though `wkb.ts`
 *  decodes every line geometry; Polygon layer took no KML, which is how an outbreak perimeter drawn in Google Earth
 *  arrives. The readers here are shared, so a format read at one door is read the same way at the others.
 *
 *  A FILE IS KNOWN BY ITS BYTES, not its name: an SQLite header is a GeoPackage, a zip is a KMZ, text that opens with
 *  `<` is KML, and anything else is offered to the GeoJSON reader, whose own refusal names what it found.
 *
 *  KML STATES LONGITUDE AND LATITUDE ON WGS84 (OGC KML 2.2, `kml:coordinates`), so nothing is converted. A polygon's
 *  `outerBoundaryIs` is its outline and each `innerBoundaryIs` a hole. A placemark's `name`, `description` and its
 *  `ExtendedData` (both `Data` and `SimpleData`) become properties, since that is where a ministry's KML keeps the
 *  district code. */
import type {Database} from 'sql.js';
import {strFromU8,unzipSync} from 'fflate';
import {readShapefileZip,type ShapefileLayer} from './shapefile.js';
import {unzipBounded,unlessTooLarge} from './zip-bounded.js';
import {geoPackageLayersOf,type GeoPackageLayer} from './input-data.js';
import {readLinesGpx,readLinesKml,readLinesKmz,readLinesGeoJson} from './line-layer.js';
import type {LineLayer} from './types.js';
import {geoPackageCollection,geoPackagePolygonLayers,geoPackagePolygonCollection,isSQLite} from './geopackage-polygons.js';

export type VectorFileKind='GeoJSON'|'GeoPackage'|'KML'|'KMZ'|'Shapefile';

/** What a file is, from its first bytes. */
export function vectorFileKind(bytes:Uint8Array):VectorFileKind{
  if(isSQLite(bytes))return 'GeoPackage';
  if(bytes[0]===0x50&&bytes[1]===0x4b&&bytes[2]===3&&bytes[3]===4)return zipHoldsShp(bytes)?'Shapefile':'KMZ';
  return new TextDecoder().decode(bytes.subarray(0,1024)).replace(/^\uFEFF/,'').trimStart().startsWith('<')?'KML':'GeoJSON';
}

/** Whether a zip's directory names a `.shp`: read from the names alone, nothing expanded. */
function zipHoldsShp(bytes:Uint8Array):boolean{
  let found=false;
  try{unzipSync(bytes,{filter:f=>{if(/\.shp$/i.test(f.name)&&!f.name.startsWith('__MACOSX/'))found=true;return false;}});}catch{return false;}
  return found;
}
/** A SHAPEFILE ZIP'S LAYERS OF ONE KIND, and the one asked for or else the first. A zip with none of the kind says what
 *  kinds it does hold. */
export function shapefileLayerOf(bytes:Uint8Array,kind:ShapefileLayer['kind'],noun:string,layer?:string):{layer:ShapefileLayer;layers:string[]}{
  const all=readShapefileZip(bytes),of=all.filter(l=>l.kind===kind);
  if(!of.length)throw new Error(`This zip holds no Shapefile of ${noun}: ${all.map(l=>`${l.name} holds ${l.kind==='none'?'no shapes':l.kind}`).join('; ')}.`);
  return {layer:of.find(l=>l.name===layer)??of[0]!,layers:of.map(l=>l.name)};
}

export const LINE_LAYER_TYPES=['LINESTRING','MULTILINESTRING'] as const;
/** The line layers a source can read: 2D, in EPSG:4326 or a WGS84 UTM zone. */
export const geoPackageLineLayers=(db:Database):GeoPackageLayer[]=>geoPackageLayersOf(db,LINE_LAYER_TYPES,'line');
/** Every feature of one line layer, as GeoJSON in CRS84, its columns as properties. */
export const geoPackageLineCollection=(db:Database,layer:string)=>geoPackageCollection(db,layer,geoPackageLineLayers(db),'line');

type Position=[number,number];
interface KmlFeature {type:'Feature';id:string;properties:Record<string,string>;
  geometry:{type:'Polygon';coordinates:Position[][]}|{type:'MultiPolygon';coordinates:Position[][][]}|{type:'Point';coordinates:Position}|{type:'LineString';coordinates:Position[]}|null}

const child=(el:Element,name:string)=>[...el.children].find(c=>c.localName===name);
const text=(el:Element|undefined|null)=>el?.textContent?.trim()??'';
const ringOf=(el:Element|undefined):Position[]=>text(el?.getElementsByTagNameNS('*','coordinates')[0])
  .split(/\s+/).filter(Boolean).map(c=>c.split(',').slice(0,2).map(Number) as Position);

/** The polygons of a KML file, one feature to a placemark. A placemark with no polygon is handed on as the pin or path
 *  it is, so the reader that takes the collection says what it skipped or refused by its kind, never losing it unsaid. */
export function readPolygonsKml(xml:string):{type:'FeatureCollection';features:KmlFeature[]}{
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.getElementsByTagName('parsererror').length||doc.documentElement.localName!=='kml')
    throw new Error('This file is not KML: its first element is not <kml>.');
  const features=[...doc.getElementsByTagNameNS('*','Placemark')].map((p,i):KmlFeature=>{
    const properties:Record<string,string>={};
    const name=text(child(p,'name')),description=text(child(p,'description'));
    if(name)properties.name=name;
    if(description)properties.description=description;
    for(const d of p.getElementsByTagNameNS('*','Data')){const k=d.getAttribute('name');if(k)properties[k]=text(child(d,'value'));}
    for(const d of p.getElementsByTagNameNS('*','SimpleData')){const k=d.getAttribute('name');if(k)properties[k]=text(d);}
    const polygons=[...p.getElementsByTagNameNS('*','Polygon')].map(poly=>[
      ringOf(child(poly,'outerBoundaryIs')),
      ...[...poly.children].filter(c=>c.localName==='innerBoundaryIs').map(ringOf)]);
    const id=p.getAttribute('id')||`placemark-${i+1}`;
    const other=():KmlFeature['geometry']=>{
      const line=p.getElementsByTagNameNS('*','LineString')[0],point=p.getElementsByTagNameNS('*','Point')[0];
      return line?{type:'LineString',coordinates:ringOf(line)}:point?{type:'Point',coordinates:ringOf(point)[0]??[NaN,NaN]}:null;};
    return {type:'Feature',id,properties,geometry:!polygons.length?other()
      :polygons.length===1?{type:'Polygon',coordinates:polygons[0]!}:{type:'MultiPolygon',coordinates:polygons}};
  });
  return {type:'FeatureCollection',features};
}

/** The KML inside a KMZ: `doc.kml` where it is there, as Google Earth writes it, else the first `.kml` in the archive. */
export function kmlOfKmz(bytes:Uint8Array):string{
  let files:Record<string,Uint8Array>;
  try{files=unzipBounded(bytes,f=>f.name.toLowerCase().endsWith('.kml'));}catch(e){throw unlessTooLarge(e,'This file is not KMZ: it does not open as a zip.');}
  const name=Object.keys(files).find(n=>n.toLowerCase()==='doc.kml')??Object.keys(files)[0];
  if(!name)throw new Error('This zip holds no KML file.');
  return strFromU8(files[name]!);
}

/** A FILE OF POLYGONS, WHATEVER ITS FORMAT, as one GeoJSON FeatureCollection for the reader that checks it: Study area's
 *  `unitsFromFile` or Polygon layer's `readPolygonFeatures`. A GeoPackage is read through the polygon layer asked for, or
 *  else its first; `layers` names them all so the door can offer the choice. */
export async function polygonCollectionOf(bytes:Uint8Array,layer?:string):Promise<{kind:VectorFileKind;collection:unknown;layers:string[];layer?:string}>{
  const kind=vectorFileKind(bytes);
  if(kind==='KML')return {kind,collection:readPolygonsKml(new TextDecoder().decode(bytes)),layers:[]};
  if(kind==='KMZ')return {kind,collection:readPolygonsKml(kmlOfKmz(bytes)),layers:[]};
  if(kind==='Shapefile'){const {layer:read,layers}=shapefileLayerOf(bytes,'polygons','polygons',layer);
    return {kind,collection:read.collection,layers,layer:read.name};}
  if(kind==='GeoJSON'){
    try{return {kind,collection:JSON.parse(new TextDecoder().decode(bytes)),layers:[]};}
    catch{throw new Error('This file is not GeoJSON, a GeoPackage, KML, KMZ or a zipped Shapefile: it does not parse as JSON.');}}
  const {loadSQLite}=await import('./input-data.js');
  const SQL=await loadSQLite(),db=new SQL.Database(bytes);
  try{
    const layers=geoPackagePolygonLayers(db).map(l=>l.table_name);
    const chosen=layer&&layers.includes(layer)?layer:layers[0]!;
    return {kind,collection:geoPackagePolygonCollection(db,chosen),layers,layer:chosen};
  }finally{db.close();}
}

/** A file of lines, read by its extension; a GeoPackage by its bytes too (2026-12-25, gis-1), through the line layer
 *  asked for or else its first. `found` hears every line layer the GeoPackage holds, so the dialog can offer the choice. */
export async function readLineFile(file:File,layer?:string,found?:(layers:string[])=>void):Promise<LineLayer>{
  const name=file.name.toLowerCase();
  if(name.endsWith('.zip')){
    const {layer:read,layers}=shapefileLayerOf(new Uint8Array(await file.arrayBuffer()),'lines','lines',layer);found?.(layers);
    return {...readLinesGeoJson(read.collection),source:`Shapefile ${read.name}`};
  }
  const bytes=name.endsWith('.gpkg')||name.endsWith('.sqlite')?new Uint8Array(await file.arrayBuffer()):undefined;
  if(bytes){
    if(!isSQLite(bytes))throw new Error('This file is not a GeoPackage: it does not open as SQLite.');
    const {loadSQLite}=await import('./input-data.js');
    const SQL=await loadSQLite(),db=new SQL.Database(bytes);
    try{
      const layers=geoPackageLineLayers(db).map(l=>l.table_name);found?.(layers);
      const chosen=layer&&layers.includes(layer)?layer:layers[0]!;
      return {...readLinesGeoJson(geoPackageLineCollection(db,chosen)),source:`GeoPackage layer "${chosen}"`};
    }finally{db.close();}
  }
  if(name.endsWith('.gpx'))return readLinesGpx(await file.text());
  if(name.endsWith('.kml'))return readLinesKml(await file.text());
  if(name.endsWith('.kmz'))return readLinesKmz(new Uint8Array(await file.arrayBuffer()));
  if(name.endsWith('.geojson')||name.endsWith('.json')){
    let raw:unknown;try{raw=JSON.parse(await file.text());}catch{throw new Error('This file is not JSON: it does not parse.');}
    return readLinesGeoJson(raw);}
  throw new Error('Choose a GPX, KML, KMZ, GeoJSON, GeoPackage or zipped Shapefile.');
}
