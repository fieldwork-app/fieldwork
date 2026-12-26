import test from 'node:test';
import assert from 'node:assert/strict';
import {cellSaid} from '../build/raster.js';

/** gis-2 (decided 2026-12-25: every raster step reads a UTM raster). What a cell measures on the ground, as Raster input
 *  says it when it reads a file's own level and as its receipt records it: a UTM grid's cell size is already metres, so
 *  it is said as it is; a cell in degrees is measured where it lies. */
test('a 20 m cell of a UTM grid is said as 20 m, not as 20 degrees',()=>{
  assert.equal(cellSaid(20,14.6,'EPSG:32651'),'20 m');
  assert.equal(cellSaid(10,-8,'EPSG:32736'),'10 m');
  assert.equal(cellSaid(1500,0,'EPSG:32651'),'1.5 km');
});

test('a cell in degrees is measured where it lies, as before',()=>{
  assert.equal(cellSaid(0.001,0),'110 m');
  assert.equal(cellSaid(0.001,0,'EPSG:4326'),'110 m');
});
