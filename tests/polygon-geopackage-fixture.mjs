/** Made-up GeoPackages of polygons, for Polygon layer's GeoPackage reader (2026-12-08): three districts, one of them
 *  two islands, a point layer beside them, and with `parishes` a second polygon layer. Built with sql.js, as
 *  `input-fixtures.mjs` builds Point data's. */
import initSqlJs from 'sql.js';

const SQL=await initSqlJs();
const square=(x,y,d)=>[[x,y],[x+d,y],[x+d,y+d],[x,y+d],[x,y]];
export const DISTRICT_A=[square(30,-1,.1)];
export const DISTRICT_B=[square(30.2,-1,.1),square(30.22,-.98,.02)];
export const ROAD=[[30,-1],[30.1,-0.95],[30.2,-0.9]];
export const TRACK=[[[30.3,-1],[30.35,-1]],[[30.4,-1],[30.4,-0.9]]];
export const ISLANDS=[[square(30.4,-1,.05)],[square(30.5,-1,.05)]];

/** WKB of a polygon or multipolygon, in the byte order asked. */
export function wkb(type,coordinates,little=true){
  const parts=[];
  const u8=n=>parts.push(Uint8Array.of(n));
  const u32=n=>{const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,n,little);parts.push(b);};
  const f64=n=>{const b=new Uint8Array(8);new DataView(b.buffer).setFloat64(0,n,little);parts.push(b);};
  const polygon=rings=>{u8(little?1:0);u32(3);u32(rings.length);for(const r of rings){u32(r.length);for(const [x,y] of r){f64(x);f64(y);}}};
  const line=points=>{u8(little?1:0);u32(2);u32(points.length);for(const [x,y] of points){f64(x);f64(y);}};
  if(type==='Polygon')polygon(coordinates);
  else if(type==='LineString')line(coordinates);
  else if(type==='MultiLineString'){u8(little?1:0);u32(5);u32(coordinates.length);coordinates.forEach(line);}
  else{u8(little?1:0);u32(6);u32(coordinates.length);coordinates.forEach(polygon);}
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length;}
  return out;
}
/** A GeoPackage geometry blob: the GP header, an envelope where asked, then the WKB. */
export function blob(srs,body,{envelope=false,empty=false}={}){
  const head=new Uint8Array(8+(envelope?32:0)),v=new DataView(head.buffer);
  head.set([71,80,0,1|(envelope?2:0)|(empty?16:0)]);v.setInt32(4,srs,true);
  const out=new Uint8Array(head.length+body.length);out.set(head);out.set(body,head.length);return out;
}
export function geoPackage({srs=4326,project=c=>c,bigEndian=false,envelope=false,z=0,withPoints=true,parishes=false,roads=false}={}){
  const db=new SQL.Database();
  db.run(`CREATE TABLE gpkg_spatial_ref_sys (srs_name TEXT,srs_id INTEGER PRIMARY KEY,organization TEXT,organization_coordsys_id INTEGER,definition TEXT,description TEXT);
    CREATE TABLE gpkg_contents(table_name TEXT PRIMARY KEY,data_type TEXT,identifier TEXT,srs_id INTEGER);
    CREATE TABLE gpkg_geometry_columns(table_name TEXT,column_name TEXT,geometry_type_name TEXT,srs_id INTEGER,z INTEGER,m INTEGER);
    CREATE TABLE districts(fid INTEGER PRIMARY KEY,district TEXT,population INTEGER,shape BLOB);
    CREATE TABLE sites(fid INTEGER PRIMARY KEY,name TEXT,geom BLOB);`);
  db.run('INSERT INTO gpkg_spatial_ref_sys VALUES (?,?,?,?,?,?)',['test',srs,'EPSG',srs,'undefined','synthetic']);
  db.run('INSERT INTO gpkg_contents VALUES (?,?,?,?)',['districts','features','Districts',srs]);
  db.run('INSERT INTO gpkg_geometry_columns VALUES (?,?,?,?,?,?)',['districts','shape','MULTIPOLYGON',srs,z,0]);
  if(withPoints){
    db.run('INSERT INTO gpkg_contents VALUES (?,?,?,?)',['sites','features','Sites',srs]);
    db.run('INSERT INTO gpkg_geometry_columns VALUES (?,?,?,?,?,?)',['sites','geom','POINT',srs,0,0]);
  }
  const p=rings=>rings.map(r=>r.map(project));
  db.run('INSERT INTO districts VALUES (?,?,?,?)',[1,'Alpha',1200,blob(srs,wkb('Polygon',p(DISTRICT_A),!bigEndian),{envelope})]);
  db.run('INSERT INTO districts VALUES (?,?,?,?)',[2,'Beta',800,blob(srs,wkb('Polygon',p(DISTRICT_B),!bigEndian),{envelope})]);
  db.run('INSERT INTO districts VALUES (?,?,?,?)',[3,'Islands',90,blob(srs,wkb('MultiPolygon',ISLANDS.map(p),!bigEndian),{envelope})]);
  if(parishes){
    db.run('CREATE TABLE parishes(fid INTEGER PRIMARY KEY,parish TEXT,shape BLOB)');
    db.run('INSERT INTO gpkg_contents VALUES (?,?,?,?)',['parishes','features','Parishes',srs]);
    db.run('INSERT INTO gpkg_geometry_columns VALUES (?,?,?,?,?,?)',['parishes','shape','POLYGON',srs,0,0]);
    db.run('INSERT INTO parishes VALUES (?,?,?)',[1,'North',blob(srs,wkb('Polygon',p([square(30,-1,.05)]),!bigEndian))]);
    db.run('INSERT INTO parishes VALUES (?,?,?)',[2,'South',blob(srs,wkb('Polygon',p([square(30,-1.1,.05)]),!bigEndian))]);
  }
  // ROADS, a line layer (2026-12-25, gis-1): one road and one of two stretches, for Line layer's GeoPackage reader.
  if(roads){
    db.run('CREATE TABLE roads(fid INTEGER PRIMARY KEY,name TEXT,surface TEXT,shape BLOB)');
    db.run('INSERT INTO gpkg_contents VALUES (?,?,?,?)',['roads','features','Roads',srs]);
    db.run('INSERT INTO gpkg_geometry_columns VALUES (?,?,?,?,?,?)',['roads','shape','MULTILINESTRING',srs,0,0]);
    db.run('INSERT INTO roads VALUES (?,?,?,?)',[1,'Main road','paved',blob(srs,wkb('LineString',ROAD.map(project),!bigEndian))]);
    db.run('INSERT INTO roads VALUES (?,?,?,?)',[2,'Track','dirt',blob(srs,wkb('MultiLineString',TRACK.map(l=>l.map(project)),!bigEndian))]);
  }
  return new SQL.Database(db.export());
}

