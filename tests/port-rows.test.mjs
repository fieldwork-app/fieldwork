/** A WIDGET'S INPUTS SHOWN IN A FEW ROWS, HOWEVER MANY AND OF HOWEVER MANY KINDS (0.228, 2026-12-12). The practitioner:
 *  *"The cap for number of input ports regardless of type should be small and the more inputs there are of any type the
 *  more aggregated they are so the number of inputs as shown on the UI remains small regardless of numbers and types."*
 *  Four rows, the most a widget with fixed inputs has: up to four connections, one row each; more, one row per kind; more
 *  than four kinds, the first three kinds and one row for the rest. Which handle each connected port draws to. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {portRows,PORT_ROW_BUDGET} from '../build/port-names.js';

const rows=(type,ports)=>Object.fromEntries(portRows(type,ports));
const count=(type,ports)=>new Set(portRows(type,ports).values()).size;

test('four connections or fewer are a row each', () => {
  assert.equal(PORT_ROW_BUDGET,4);
  assert.deepEqual(rows('map_output',['area','points','points_2']),{area:'area',points:'points',points_2:'points_2'});
  assert.deepEqual(rows('measure_distance',['points','candidates']),{points:'points',candidates:'candidates'});
  assert.deepEqual(rows('sample_raster',['raster','points']),{raster:'read',points:'at'});
});

test('more than four are a row per kind, a kind of one keeping its own', () => {
  assert.deepEqual(rows('map_output',['polygons','polygons_2','lines','context','points']),
    {polygons:'group:polygons',polygons_2:'group:polygons',lines:'lines',context:'context',points:'points'});
  assert.deepEqual(rows('polygon_input',['area','area_2','area_3','area_4','area_5','area_6']),
    Object.fromEntries(['area','area_2','area_3','area_4','area_5','area_6'].map(p=>[p,'group:area'])));
  assert.equal(count('query_tables',Array.from({length:40},(_,i)=>i?`records_${i+1}`:'records')),1);
});

test('more than four kinds are the first three and one row for the rest, never more than four rows', () => {
  const all=['area','points','polygons','context','raster','ground','network','lines','lines_2','polygons_2'];
  const r=rows('map_output',all);
  assert.equal(r.area,'area');assert.equal(r.points,'points');
  assert.equal(r.polygons,'group:polygons');assert.equal(r.polygons_2,'group:polygons');
  for(const p of ['context','raster','ground','network','lines','lines_2'])assert.equal(r[p],'group:more',p);
  assert.equal(count('map_output',all),4);
  // However many: a thousand layers of eight kinds are still four rows.
  const many=[...all,...Array.from({length:1000},(_,i)=>`lines_${i+3}`)];
  assert.equal(count('map_output',many),4);
});
