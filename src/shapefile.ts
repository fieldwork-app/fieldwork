/** ESRI SHAPEFILES, ZIPPED, WITH THEIR .prj (gis-1, 2026-12-25).
 *
 *  The GIS audit: zipped Shapefiles remain the most common boundary, health-zone and facility deliverable from ministries
 *  of health, census bureaus and HDX, and Fieldwork had no reader. A Shapefile is several files beside each other: the
 *  shapes (`.shp`, ESRI's 1998 technical description), their attributes (`.dbf`, dBASE III), and the coordinate system
 *  (`.prj`, ESRI's well-known text). They are read here from one zip, which may hold several.
 *
 *  THE .prj IS REQUIRED. A Shapefile without one does not say what its numbers are, and reading them as longitude and
 *  latitude is a guess that puts a UTM layer in the ocean off Africa without a word. A layer is read in WGS 84
 *  longitude and latitude, or in a WGS 84 UTM zone converted on import, as a GeoPackage is; anything else is refused
 *  by the name its `.prj` gives, because that is the part the practitioner can act on.
 *
 *  THE RESULT IS A GEOJSON FEATURECOLLECTION, so each door checks it as it checks a GeoJSON file. Rings follow RFC 7946:
 *  an outline anticlockwise and its holes clockwise. A Shapefile states the reverse, and says which ring is a hole only
 *  by its winding, so each hole is given to the outline that holds it. */
import {strFromU8} from 'fflate';
import {unzipBounded,unlessTooLarge} from './zip-bounded.js';
import {metric} from './catchments.js';

type Position=[number,number];
type Geometry=
  |{type:'Point';coordinates:Position}|{type:'MultiPoint';coordinates:Position[]}
  |{type:'LineString';coordinates:Position[]}|{type:'MultiLineString';coordinates:Position[][]}
  |{type:'Polygon';coordinates:Position[][]}|{type:'MultiPolygon';coordinates:Position[][][]};
export interface ShapefileFeature {type:'Feature';id:string;properties:Record<string,string|number|boolean|null>;geometry:Geometry|null}
export interface ShapefileLayer {
  /** The layer's name: its files' shared name, with any folder in the zip. */
  name:string;
  kind:'points'|'lines'|'polygons'|'none';
  /** `EPSG:4326` or the UTM zone's code, as the `.prj` states it. */
  crs:string;
  /** How the attributes were decoded, and what said so. */
  encoding:{label:string;from:'cpg'|'dbf'|'utf-8 by default'|'windows-1252, not UTF-8'};
  collection:{type:'FeatureCollection';features:ShapefileFeature[]};
  /** Records the `.dbf` marks deleted: left out, and counted. */
  deleted:number;
}

const KINDS:Record<number,ShapefileLayer['kind']>={0:'none',1:'points',11:'points',21:'points',8:'points',18:'points',28:'points',
  3:'lines',13:'lines',23:'lines',5:'polygons',15:'polygons',25:'polygons'};

/** THE FILES IN THE ZIP, GROUPED BY NAME: `zones.shp`, `zones.dbf` and `zones.prj` are one layer. Folders are kept in the
 *  name; macOS's `__MACOSX` copies are not layers. */
function groups(files:Record<string,Uint8Array>){
  const by=new Map<string,Record<string,Uint8Array>>();
  for(const [path,bytes] of Object.entries(files)){
    if(path.startsWith('__MACOSX/')||path.endsWith('/'))continue;
    const m=/^(.*)\.(shp|shx|dbf|prj|cpg)$/i.exec(path);if(!m)continue;
    const key=m[1]!,ext=m[2]!.toLowerCase();
    const g=by.get(key.toLowerCase())??{name:new TextEncoder().encode(key)};g[ext]=bytes;by.set(key.toLowerCase(),g);
  }
  return [...by.values()].filter(g=>g.shp).map(g=>({name:new TextDecoder().decode(g.name),shp:g.shp!,dbf:g.dbf,prj:g.prj,cpg:g.cpg}));
}

/** The layers a zip holds, read whole: one call reads them all, so a door can offer the choice and read the one chosen. */
export function readShapefileZip(bytes:Uint8Array):ShapefileLayer[]{
  let files:Record<string,Uint8Array>;
  try{files=unzipBounded(bytes,f=>/\.(shp|shx|dbf|prj|cpg)$/i.test(f.name));}
  catch(e){throw unlessTooLarge(e,'This file is not a zipped Shapefile: it does not open as a zip.');}
  const found=groups(files);
  if(!found.length)throw new Error('This zip holds no Shapefile: no .shp file is in it.');
  return found.map(g=>{
    const name=g.name.split('/').pop()!;
    if(!g.dbf)throw new Error(`${name}.shp has no ${name}.dbf beside it in the zip. A Shapefile's attributes are in its .dbf, so add the one it came with.`);
    if(!g.prj)throw new Error(`${name}.shp has no ${name}.prj beside it in the zip, so what its coordinates are is not stated. This reader does not guess WGS 84; add the .prj the data came with.`);
    const crs=crsOfPrj(strFromU8(g.prj),name);
    const encoding=encodingOf(g.cpg,g.dbf);
    const shapes=readShp(g.shp,name);
    const table=readDbf(g.dbf,encoding.label,name);
    if(table.rows.length!==shapes.records.length)
      throw new Error(`${name}.dbf holds ${table.rows.length} records and ${name}.shp ${shapes.records.length} shapes; they should match one for one.`);
    const zone=crs==='EPSG:4326'?undefined:Number(crs.slice(5)),m=zone?metric(zone%100,zone>32700?'south':'north'):undefined;
    const round9=(v:number)=>Number(v.toFixed(9));
    const deg=(p:Position):Position=>{if(!m)return p;const [lon,lat]=m.inverse(p);return [round9(lon!),round9(lat!)];};
    const features:ShapefileFeature[]=[];let deleted=0;
    shapes.records.forEach((geometry,i)=>{
      const row=table.rows[i]!;
      if(row.deleted){deleted++;return;}
      features.push({type:'Feature',id:String(i+1),properties:row.values,geometry:geometry&&mapGeometry(geometry,deg)});
    });
    return {name:g.name,kind:KINDS[shapes.type]!,crs,encoding,collection:{type:'FeatureCollection',features},deleted};
  });
}

function mapGeometry(g:Geometry,f:(p:Position)=>Position):Geometry{
  switch(g.type){
    case 'Point':return {type:g.type,coordinates:f(g.coordinates)};
    case 'MultiPoint':case 'LineString':return {type:g.type,coordinates:g.coordinates.map(f)} as Geometry;
    case 'MultiLineString':case 'Polygon':return {type:g.type,coordinates:g.coordinates.map(r=>r.map(f))} as Geometry;
    case 'MultiPolygon':return {type:g.type,coordinates:g.coordinates.map(p=>p.map(r=>r.map(f)))};
  }
}

/** THE SHAPES. A 100-byte header, then records, each a big-endian number and length and a little-endian body. Z and M
 *  values are read past, since every door is two-dimensional. A MultiPatch, a 3D surface, is refused. */
export function readShp(bytes:Uint8Array,name='This layer'):{type:number;records:(Geometry|null)[]}{
  if(bytes.length<100)throw new Error(`${name}.shp is shorter than a Shapefile's 100-byte header.`);
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getInt32(0,false)!==9994)throw new Error(`${name}.shp is not a Shapefile: it does not begin with the file code 9994.`);
  const type=v.getInt32(32,true);
  if(!(type in KINDS))throw new Error(`${name}.shp holds shapes of type ${type}${type===31?', MultiPatch, a 3D surface':''}, which this reader does not read.`);
  const end=Math.min(bytes.length,v.getInt32(24,false)*2);
  const records:(Geometry|null)[]=[];
  for(let at=100;at+8<=end;){
    const length=v.getInt32(at+4,false)*2,body=at+8;
    if(body+length>bytes.length)throw new Error(`${name}.shp is cut short in its record ${records.length+1}.`);
    records.push(shape(v,body,length,name,records.length+1));
    at=body+length;
  }
  return {type,records};
}

function shape(v:DataView,at:number,length:number,name:string,n:number):Geometry|null{
  if(length<4)throw new Error(`${name}.shp record ${n} is empty.`);
  const t=v.getInt32(at,true);
  if(t===0)return null;
  const xy=(o:number):Position=>[v.getFloat64(o,true),v.getFloat64(o+8,true)];
  const kind=KINDS[t];
  // EACH RECORD HOLDS WHAT IT STATES (PR #69's review): a record shorter than its shape, or counting more points or
  // parts than it holds, read past its end; it is refused by its number instead.
  const short=()=>new Error(`${name}.shp record ${n} is shorter than the shape it states.`);
  if(kind==='points'&&(t===1||t===11||t===21)){if(length<20)throw short();return {type:'Point',coordinates:xy(at+4)};}
  if(kind==='points'){
    if(length<40)throw short();
    const count=v.getInt32(at+36,true);
    if(count<0||40+16*count>length)throw new Error(`${name}.shp record ${n} states more points than it holds.`);
    const pts=Array.from({length:count},(_,i)=>xy(at+40+16*i));
    return pts.length===1?{type:'Point',coordinates:pts[0]!}:{type:'MultiPoint',coordinates:pts};
  }
  if(kind!=='lines'&&kind!=='polygons')throw new Error(`${name}.shp record ${n} is of shape type ${t}, which this reader does not read.`);
  if(length<44)throw short();
  const parts=v.getInt32(at+36,true),count=v.getInt32(at+40,true);
  if(parts<0||count<0||44+4*parts+16*count>length)throw new Error(`${name}.shp record ${n} states more points than it holds.`);
  const starts=Array.from({length:parts},(_,i)=>v.getInt32(at+44+4*i,true));
  if(starts.some((s,i)=>s<0||s>count||(i>0&&s<starts[i-1]!)))
    throw new Error(`${name}.shp record ${n} names its parts out of order or past its points.`);
  const base=at+44+4*parts;
  const rings=starts.map((s,i)=>Array.from({length:(starts[i+1]??count)-s},(_,k)=>xy(base+16*(s+k))));
  if(kind==='lines')return rings.length===1?{type:'LineString',coordinates:rings[0]!}:{type:'MultiLineString',coordinates:rings};
  return polygonOf(rings);
}

/** Twice the signed area: positive anticlockwise, which in a Shapefile is a hole. */
const signed=(r:Position[])=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j]![0]-r[i]![0])*(r[j]![1]+r[i]![1]);return s;};
function inside(p:Position,ring:Position[]){
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i]!,[xj,yj]=ring[j]!;
    if((yi>p[1])!==(yj>p[1])&&p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)hit=!hit;}
  return hit;
}
/** OUTLINES AND HOLES, by winding: clockwise is an outline, anticlockwise a hole. Each hole goes to the smallest outline
 *  holding its first vertex; a hole held by none is taken as an outline, as GDAL takes one. */
function polygonOf(rings:Position[][]):Geometry{
  const outers:Position[][][]=[],holes:Position[][]=[];
  for(const r of rings){if(signed(r)>0)holes.push(r);else outers.push([r]);}
  for(const h of holes){
    const holders=outers.filter(o=>inside(h[0]!,o[0]!)).sort((a,b)=>Math.abs(signed(a[0]!))-Math.abs(signed(b[0]!)));
    if(holders[0])holders[0].push(h);else outers.push([h.slice().reverse()]);
  }
  // RFC 7946's winding: outlines anticlockwise, holes clockwise -- the Shapefile's reversed.
  const polys=outers.map(p=>p.map(r=>r.slice().reverse()));
  return polys.length===1?{type:'Polygon',coordinates:polys[0]!}:{type:'MultiPolygon',coordinates:polys};
}

/** HOW THE ATTRIBUTES ARE WRITTEN. The `.cpg` says, where there is one; else the `.dbf`'s language byte, where it names
 *  Windows Latin 1 (0x03, 0x57); else UTF-8 if the bytes are UTF-8, else Windows Latin 1, which is what an older file
 *  with accented names usually is. Which was used is said, never assumed in silence. */
function encodingOf(cpg:Uint8Array|undefined,dbf:Uint8Array):ShapefileLayer['encoding']{
  if(cpg){
    const said=strFromU8(cpg).trim().toLowerCase();
    const label=/^\d+$/.test(said)?(said==='65001'?'utf-8':`windows-${said}`):said.replace(/^cp/,'windows-');
    try{new TextDecoder(label);return {label,from:'cpg'};}catch{/* unknown to this browser: fall through */}
  }
  if(dbf[29]===0x03||dbf[29]===0x57)return {label:'windows-1252',from:'dbf'};
  try{new TextDecoder('utf-8',{fatal:true}).decode(dbf);return {label:'utf-8',from:'utf-8 by default'};}
  catch{return {label:'windows-1252',from:'windows-1252, not UTF-8'};}
}

/** THE ATTRIBUTES, dBASE III: a header, 32-byte field descriptors ending at 0x0D, then fixed-width records each opening
 *  with a deletion flag. Text is trimmed at its end; a number is a number, an empty or starred one null; a logical is
 *  true, false or null; a date `YYYYMMDD` becomes `YYYY-MM-DD`. */
export function readDbf(bytes:Uint8Array,encoding='utf-8',name='This layer'):{fields:{name:string;type:string;length:number;decimals:number}[];rows:{deleted:boolean;values:Record<string,string|number|boolean|null>}[]}{
  if(bytes.length<32)throw new Error(`${name}.dbf is shorter than a dBASE header.`);
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const count=v.getUint32(4,true),header=v.getUint16(8,true),size=v.getUint16(10,true);
  const decode=new TextDecoder(encoding);
  const fields:{name:string;type:string;length:number;decimals:number;offset:number}[]=[];
  let offset=1;
  for(let at=32;at+32<=header&&bytes[at]!==0x0d;at+=32){
    const raw=bytes.subarray(at,at+11),zero=raw.indexOf(0);
    const field={name:decode.decode(zero<0?raw:raw.subarray(0,zero)).trim(),type:String.fromCharCode(bytes[at+11]!),length:bytes[at+16]!,decimals:bytes[at+17]!,offset};
    fields.push(field);offset+=field.length;
  }
  if(header+count*size>bytes.length)throw new Error(`${name}.dbf states ${count} records and holds fewer.`);
  const rows=Array.from({length:count},(_,i)=>{
    const at=header+i*size,values:Record<string,string|number|boolean|null>={};
    for(const f of fields){
      const cell=bytes.subarray(at+f.offset,at+f.offset+f.length);
      const text=decode.decode(cell).replace(/\0+$/,'').trimEnd();
      if(f.type==='N'||f.type==='F'){const t=text.trim();values[f.name]=t===''||/^\*+$/.test(t)?null:Number(t);
        if(Number.isNaN(values[f.name]))values[f.name]=t;}
      else if(f.type==='L'){const c=text.trim().toUpperCase();values[f.name]='TY'.includes(c)&&c?true:'FN'.includes(c)&&c?false:null;}
      else if(f.type==='D'){const t=text.trim();values[f.name]=/^\d{8}$/.test(t)?`${t.slice(0,4)}-${t.slice(4,6)}-${t.slice(6)}`:t||null;}
      else values[f.name]=text;
    }
    return {deleted:bytes[at]===0x2a,values};
  });
  return {fields:fields.map(({offset:_o,...f})=>f),rows};
}

/** THE COORDINATE SYSTEM, from ESRI's well-known text: WGS 84 longitude and latitude, or a WGS 84 UTM zone, checked by
 *  its parameters and not its name. Anything else is refused by the name it gives. */
export function crsOfPrj(wkt:string,name='This layer'):string{
  const tree=parseWkt(wkt.trim());
  if(!tree)throw new Error(`${name}.prj does not read as well-known text.`);
  const said=String(tree.args[0]??tree.key);
  const refuse=()=>new Error(`${name}.prj states ${said}. This reader reads WGS 84 longitude and latitude and WGS 84 UTM zones; another projection or datum needs a conversion this prototype does not implement, so convert the layer before importing.`);
  const geog=tree.key==='GEOGCS'?tree:tree.key==='PROJCS'?find(tree,'GEOGCS'):undefined;
  if(!geog)throw refuse();
  const datum=String(find(geog,'DATUM')?.args[0]??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const spheroid=find(find(geog,'DATUM')??geog,'SPHEROID');
  const wgs84=/^(DWGS1984|WGS1984|WGS84)$/.test(datum)&&Math.abs(Number(spheroid?.args[1])-6378137)<1e-6&&Math.abs(Number(spheroid?.args[2])-298.257223563)<1e-6;
  const meridian=Number(find(geog,'PRIMEM')?.args[1]??0);
  if(!wgs84||meridian!==0)throw refuse();
  if(tree.key==='GEOGCS')return 'EPSG:4326';
  const projection=String(find(tree,'PROJECTION')?.args[0]??'').toLowerCase();
  const p=new Map(tree.args.filter((a):a is Wkt=>typeof a==='object'&&a.key==='PARAMETER').map(a=>[String(a.args[0]).toLowerCase(),Number(a.args[1])]));
  const unit=tree.args.filter((a):a is Wkt=>typeof a==='object'&&a.key==='UNIT').pop();
  const near=(a:number|undefined,b:number)=>a!==undefined&&Math.abs(a-b)<1e-6;
  const cm=p.get('central_meridian'),zone=cm===undefined?NaN:(cm+183)/6;
  const south=near(p.get('false_northing'),10000000),north=near(p.get('false_northing'),0);
  if(projection!=='transverse_mercator'||!Number.isInteger(zone)||zone<1||zone>60||!near(p.get('false_easting'),500000)
    ||!near(p.get('scale_factor'),0.9996)||!near(p.get('latitude_of_origin')??0,0)||!(south||north)||!near(Number(unit?.args[1]),1))throw refuse();
  return `EPSG:${(south?32700:32600)+zone}`;
}

interface Wkt {key:string;args:(Wkt|string|number)[]}
const find=(t:Wkt|undefined,key:string)=>t?.args.find((a):a is Wkt=>typeof a==='object'&&a.key===key);
function parseWkt(s:string):Wkt|undefined{
  let i=0;
  const space=()=>{while(/\s/.test(s[i]??''))i++;};
  const node=():Wkt|string|number=>{
    space();
    if(s[i]==='"'){const end=s.indexOf('"',i+1);const t=s.slice(i+1,end);i=end+1;return t;}
    const m=/^[A-Za-z_][A-Za-z0-9_]*|^[-+0-9.eE]+/.exec(s.slice(i));if(!m)throw new Error('wkt');
    i+=m[0].length;space();
    if(/^[-+0-9.]/.test(m[0]))return Number(m[0]);
    if(s[i]!=='['&&s[i]!=='(')return m[0];
    i++;const args:(Wkt|string|number)[]=[];
    for(;;){space();if(s[i]===']'||s[i]===')'){i++;break;}args.push(node());space();if(s[i]===',')i++;}
    return {key:m[0].toUpperCase(),args};
  };
  try{const t=node();return typeof t==='object'?t:undefined;}catch{return undefined;}
}
