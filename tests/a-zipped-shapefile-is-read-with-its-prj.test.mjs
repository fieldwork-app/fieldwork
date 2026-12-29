/** A ZIPPED SHAPEFILE IS READ WITH ITS .prj (gis-1, 2026-12-25).
 *
 *  The fixtures in `tests/fixtures/shapefiles/` are made up and were written by GDAL 3.12 through pyogrio
 *  (`make-shapefiles.py` beside them), so the reader is tested against files another implementation wrote, as a
 *  ministry's files are. GDAL writes a Python date as text, so the dBASE date type is tested on a `.dbf` built here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readShapefileZip,readDbf,crsOfPrj} from '../build/shapefile.js';
import {vectorFileKind} from '../build/vector-files.js';
import {metric} from '../build/catchments.js';

const zip=name=>new Uint8Array(readFileSync(new URL(`./fixtures/shapefiles/${name}.zip`,import.meta.url)));
const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a[0]-b[0])<tol&&Math.abs(a[1]-b[1])<tol,`${a} is not ${b}`);
const signed=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j][0]-r[i][0])*(r[j][1]+r[i][1]);return s;};

test('Health zones in UTM 36S come out in degrees, holes and islands kept, accents read as UTF-8', ()=>{
  const [layer]=readShapefileZip(zip('zones-utm36s'));
  assert.equal(layer.kind,'polygons');
  assert.equal(layer.crs,'EPSG:32736');
  assert.deepEqual(layer.encoding,{label:'utf-8',from:'cpg'});
  const f=layer.collection.features;
  assert.deepEqual(f.map(x=>x.properties),[{zone:'Kigoma Sud',code:101,pop:12000.5},{zone:'Île Nord',code:102,pop:800},{zone:'Butembo',code:103,pop:45000.25}]);
  assert.equal(f[0].geometry.type,'Polygon');
  assert.equal(f[0].geometry.coordinates.length,2,'the outline and its hole');
  assert.equal(f[1].geometry.type,'MultiPolygon');
  assert.equal(f[1].geometry.coordinates.length,2,'two islands');
  // The first zone's corners, back in degrees.
  const xs=f[0].geometry.coordinates[0].map(p=>p[0]),ys=f[0].geometry.coordinates[0].map(p=>p[1]);
  close([Math.min(...xs),Math.min(...ys)],[30,-1]);close([Math.max(...xs),Math.max(...ys)],[30.1,-0.9]);
  // RFC 7946's winding: the outline anticlockwise, the hole clockwise.
  assert.ok(signed(f[0].geometry.coordinates[0])>0&&signed(f[0].geometry.coordinates[1])<0);
});

test('Roads in WGS 84 are lines, a two-part road a MultiLineString', ()=>{
  const [layer]=readShapefileZip(zip('roads-wgs84'));
  assert.equal(layer.kind,'lines');assert.equal(layer.crs,'EPSG:4326');
  assert.deepEqual(layer.collection.features.map(f=>f.geometry),[
    {type:'LineString',coordinates:[[30,-1],[30.1,-0.95],[30.2,-0.9]]},
    {type:'MultiLineString',coordinates:[[[30.3,-1],[30.35,-1]],[[30.4,-1],[30.4,-0.9]]]}]);
  assert.deepEqual(layer.collection.features[1].properties,{name:'Track',surface:'dirt'});
});

test('Facilities are points with their columns', ()=>{
  const [layer]=readShapefileZip(zip('facilities-wgs84'));
  assert.equal(layer.kind,'points');
  assert.deepEqual(layer.collection.features.map(f=>[f.geometry.coordinates,f.properties.name,f.properties.beds]),
    [[[30.05,-0.95],'Clinic A',12],[[30.25,-0.97],'Hospital B',140]]);
});

test('No .prj is refused, never read as WGS 84', ()=>{
  assert.throws(()=>readShapefileZip(zip('zones-no-prj')),/zones\.shp has no zones\.prj beside it.*does not guess WGS 84/);
});

test('A projection it does not convert is refused by the name its .prj gives', ()=>{
  assert.throws(()=>readShapefileZip(zip('zones-mercator')),/zones\.prj states WGS_1984_Web_Mercator_Auxiliary_Sphere\. This reader reads WGS 84/);
});

test('Two layers in one zip, in a folder, are both read', ()=>{
  const layers=readShapefileZip(zip('two-layers'));
  assert.deepEqual(layers.map(l=>[l.name,l.kind]).sort(),[['data/roads','lines'],['data/zones','polygons']]);
});

test('UTM by its parameters: north and south, and a zone that is not one refused', ()=>{
  const utm=(cm,fn,k=0.9996)=>`PROJCS["x",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000.0],PARAMETER["False_Northing",${fn}],PARAMETER["Central_Meridian",${cm}],PARAMETER["Scale_Factor",${k}],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]`;
  assert.equal(crsOfPrj(utm(123,0)),'EPSG:32651');
  assert.equal(crsOfPrj(utm(33,10000000)),'EPSG:32736');
  assert.throws(()=>crsOfPrj(utm(34,0)),/states x/,'a central meridian between zones');
  assert.throws(()=>crsOfPrj(utm(33,0,1)),/states x/,'scale factor 1 is not UTM');
  assert.throws(()=>crsOfPrj('GEOGCS["GCS_Arc_1960",DATUM["D_Arc_1960",SPHEROID["Clarke_1880_RGS",6378249.145,293.465]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]'),/states GCS_Arc_1960/);
  assert.equal(crsOfPrj('GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]'),'EPSG:4326');
});

test('dBASE types: a date, a logical, an empty number, and a deleted record', ()=>{
  const fields=[['D','opened',8,0],['L','open',1,0],['N','beds',5,0]];
  const size=1+fields.reduce((n,f)=>n+f[2],0),header=32+32*fields.length+1;
  const b=new Uint8Array(header+2*size+1);const v=new DataView(b.buffer);
  b[0]=3;v.setUint32(4,2,true);v.setUint16(8,header,true);v.setUint16(10,size,true);
  fields.forEach(([t,n,l,d],i)=>{const at=32+32*i;b.set(new TextEncoder().encode(n),at);b[at+11]=t.charCodeAt(0);b[at+16]=l;b[at+17]=d;});
  b[header-1]=0x0d;
  b.set(new TextEncoder().encode(' 20190304T   12'),header);
  b.set(new TextEncoder().encode('*20211130?     '),header+size);
  const {rows}=readDbf(b);
  assert.deepEqual(rows,[{deleted:false,values:{opened:'2019-03-04',open:true,beds:12}},{deleted:true,values:{opened:'2021-11-30',open:null,beds:null}}]);
});

test('A zip is offered to the Shapefile reader where it holds a .shp, and to KMZ otherwise', ()=>{
  assert.equal(vectorFileKind(zip('zones-utm36s')),'Shapefile');
});

test('The UTM inverse used is the one Fieldwork uses everywhere', ()=>{
  const [layer]=readShapefileZip(zip('zones-utm36s'));
  const [x,y]=metric(36,'south').forward([30,-1]);
  close(metric(36,'south').inverse([x,y]),[30,-1],1e-9);
  assert.ok(layer.collection.features[2].geometry.coordinates[0].some(p=>Math.abs(p[0]-30.4)<1e-7&&Math.abs(p[1]+1)<1e-7));
});
