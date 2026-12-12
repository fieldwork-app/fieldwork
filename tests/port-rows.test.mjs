/** ONE ROW PER KIND (0.228, 2026-12-12): which row each connected port draws to. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {portRows} from '../build/port-names.js';

test('numbered ports of one kind share a row once two are connected', () => {
  const rows=portRows('map_output',['polygons','polygons_2','lines','context','points']);
  assert.deepEqual(Object.fromEntries(rows),{polygons:'group:polygons',polygons_2:'group:polygons',lines:'lines',context:'context',points:'points'});
});

test('a kind with one connection keeps its own handle, and ports shown as one group by their kind', () => {
  assert.deepEqual(Object.fromEntries(portRows('polygon_input',['area','area_2'])),{area:'group:area',area_2:'group:area'});
  assert.deepEqual(Object.fromEntries(portRows('sample_raster',['raster','raster_2','points'])),{raster:'group:read',raster_2:'group:read',points:'at'});
  assert.deepEqual(Object.fromEntries(portRows('measure_distance',['points','candidates'])),{points:'points',candidates:'candidates'});
});
