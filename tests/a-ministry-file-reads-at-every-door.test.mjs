/** THE SAME FILE READS AT EVERY DOOR (gis-1, 2026-12-25).
 *
 *  The GIS audit found the four vector inputs reading different formats: Study area took GeoJSON only, though
 *  `geopackage-polygons.ts` reads polygon GeoPackages; Line layer took no GeoPackage, though `wkb.ts` decodes LineString
 *  and MultiLineString; Polygon layer took no KML. A road layer in a national GIS pack arrives as a `.gpkg` line table,
 *  and an outbreak perimeter drawn in Google Earth as a polygon `.kml`. These are the parts node can run; the KML
 *  readers use the browser's DOMParser and are tested in `a-ministry-file-reads-at-every-door.browser.mjs`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {geoPackageLineLayers,geoPackageLineCollection,vectorFileKind} from '../build/vector-files.js';
import {readLinesGeoJson} from '../build/line-layer.js';
import {metric} from '../build/catchments.js';
import {zipSync,strToU8} from 'fflate';
import {geoPackage,ROAD,TRACK} from './polygon-geopackage-fixture.mjs';

test('A GeoPackage lists its line layers, and not its polygon or point layers', ()=>{
  assert.deepEqual(geoPackageLineLayers(geoPackage({roads:true})).map(l=>l.table_name),['roads']);
});

test('A file with no line layer is refused, and says what it looks for', ()=>{
  assert.throws(()=>geoPackageLineLayers(geoPackage()),/No supported 2D LINESTRING or MULTILINESTRING layers/);
});

test('Every road comes out as GeoJSON with its columns, and Line layer reads it as lines', ()=>{
  const collection=geoPackageLineCollection(geoPackage({roads:true}),'roads');
  assert.deepEqual(collection.features.map(f=>f.geometry),[{type:'LineString',coordinates:ROAD},{type:'MultiLineString',coordinates:TRACK}]);
  assert.deepEqual(collection.features[1].properties,{fid:2,name:'Track',surface:'dirt'});
  const layer=readLinesGeoJson(collection);
  assert.deepEqual(layer.features.map(f=>f.properties.name),['Main road','Track']);
  assert.equal(layer.features[0].properties.surface,'paved');
  assert.deepEqual(layer.notLines,{points:0,areas:0});
});

test('A line layer in a WGS84 UTM zone is converted to degrees', ()=>{
  const zone=metric(36,'south');
  const collection=geoPackageLineCollection(geoPackage({roads:true,srs:32736,project:zone.forward}),'roads');
  const [x,y]=collection.features[0].geometry.coordinates[1];
  assert.ok(Math.abs(x-30.1)<1e-7&&Math.abs(y+0.95)<1e-7,`read ${x}, ${y}`);
  const [tx,ty]=collection.features[1].geometry.coordinates[1][1];
  assert.ok(Math.abs(tx-30.4)<1e-7&&Math.abs(ty+0.9)<1e-7,`read ${tx}, ${ty}`);
});

test('A layer that is not a line layer is not read as one', ()=>{
  assert.throws(()=>geoPackageLineCollection(geoPackage({roads:true}),'districts'),/"districts" is not a line layer/);
});

test('What a file is, read from its bytes and not its name', ()=>{
  const text=s=>new TextEncoder().encode(s);
  assert.equal(vectorFileKind(geoPackage().export()),'GeoPackage');
  assert.equal(vectorFileKind(zipSync({'doc.kml':strToU8('<kml/>')})),'KMZ');
  assert.equal(vectorFileKind(text('\uFEFF  <?xml version="1.0"?><kml/>')),'KML');
  assert.equal(vectorFileKind(text('{"type":"FeatureCollection","features":[]}')),'GeoJSON');
});
