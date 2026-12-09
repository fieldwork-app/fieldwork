/** Polygon layer reads boundaries from a GeoPackage (2026-12-08).
 *
 *  Before this, Polygon layer read GeoJSON only, and `wkb.ts` -- which decodes every WKB geometry -- was used by
 *  nothing in the application. The GeoPackages here are made up: two districts and an island, built with sql.js the way
 *  `input-fixtures.mjs` builds Point data's, so a failure names the field that is misread.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {geoPackagePolygonLayers,geoPackagePolygonCollection,geoPackageWkb,isSQLite} from '../build/geopackage-polygons.js';
import {readPolygonFeatures} from '../build/polygon-layer.js';
import {metric} from '../build/catchments.js';
import {geoPackage,blob,DISTRICT_B,ISLANDS} from './polygon-geopackage-fixture.mjs';

test('Polygon and multipolygon layers are listed, and a point layer is not', ()=>{
  assert.deepEqual(geoPackagePolygonLayers(geoPackage()).map(l=>l.table_name),['districts']);
});

test('Every feature comes out as GeoJSON with its columns as properties, and Polygon layer accepts it', ()=>{
  const collection=geoPackagePolygonCollection(geoPackage(),'districts');
  assert.deepEqual(collection.features.map(f=>f.id),['1','2','3']);
  assert.deepEqual(collection.features[0].properties,{fid:1,district:'Alpha',population:1200});
  assert.deepEqual(collection.features[1].geometry,{type:'Polygon',coordinates:DISTRICT_B});
  assert.deepEqual(collection.features[2].geometry,{type:'MultiPolygon',coordinates:ISLANDS});
  const features=readPolygonFeatures(collection,{nameField:'district'});
  assert.deepEqual(features.map(f=>f.name),['Alpha','Beta','Islands']);
});

test('Big-endian WKB behind an envelope reads the same', ()=>{
  const plain=geoPackagePolygonCollection(geoPackage(),'districts');
  const other=geoPackagePolygonCollection(geoPackage({bigEndian:true,envelope:true}),'districts');
  assert.deepEqual(other.features.map(f=>f.geometry),plain.features.map(f=>f.geometry));
});

test('A layer in a WGS84 UTM zone is converted to degrees', ()=>{
  const zone=metric(36,'south');
  const collection=geoPackagePolygonCollection(geoPackage({srs:32736,project:zone.forward}),'districts');
  const [x,y]=collection.features[0].geometry.coordinates[0][2];
  assert.ok(Math.abs(x-30.1)<1e-7&&Math.abs(y+0.9)<1e-7,`read ${x}, ${y}`);
  assert.equal(readPolygonFeatures(collection,{}).length,3);
});

test('A projection it cannot read is refused by its code, naming polygon layers', ()=>{
  assert.throws(()=>geoPackagePolygonLayers(geoPackage({srs:3857})),/polygon layers are in EPSG:3857/);
});

test('A file with no 2D polygon layer is refused, and says what it looks for', ()=>{
  assert.throws(()=>geoPackagePolygonLayers(geoPackage({z:1,withPoints:true})),/No supported 2D POLYGON or MULTIPOLYGON layers/);
});

test('An empty geometry is no geometry, which Polygon layer then refuses by feature number', ()=>{
  assert.equal(geoPackageWkb(blob(4326,new Uint8Array(0),{empty:true}),4326),null);
  assert.equal(geoPackageWkb(null,4326),null);
  assert.throws(()=>geoPackageWkb(blob(4326,new Uint8Array(0)),3857),/header or CRS/);
});

test('A GeoPackage is known by its bytes, not its name', ()=>{
  assert.equal(isSQLite(geoPackage().export()),true);
  assert.equal(isSQLite(new TextEncoder().encode('{"type":"FeatureCollection"}')),false);
});
