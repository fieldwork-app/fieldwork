import test from 'node:test';
import assert from 'node:assert/strict';
import {staticBoundaryMap,staticMapFrame} from '../build/static-map.js';

/** AN AREA ACROSS 180° IS DRAWN IN ONE PIECE (gis-8, the GIS audit, 2026-12-18; the antimeridian audit: "The two
 *  sides of an area across 180° are drawn at the two edges of the world, and a fit shows the whole world"). Fiji's
 *  islands either side of 180° were drawn a few pixels wide at the two edges of a world-wide frame. */
const fiji={type:'MultiPolygon',coordinates:[
  [[[177.2,-18.3],[178.6,-18.3],[178.6,-17.2],[177.2,-17.2],[177.2,-18.3]]],
  [[[-180,-17.0],[-179.8,-17.0],[-179.8,-16.7],[-180,-16.7],[-180,-17.0]]]]};
const esc=v=>String(v);
const xsOf=d=>[...d.matchAll(/[ML]([-\d.]+),/g)].map(m=>+m[1]);

test('a study area across 180° is framed on its own extent, its two sides side by side',()=>{
  const output={nodeId:'m',label:'Fiji',boundary:fiji,rows:[]};
  const frame=staticMapFrame(output);
  assert.ok(frame.xmax-frame.xmin<4,`the frame spans ${(frame.xmax-frame.xmin).toFixed(1)}° of longitude, not the world`);
  const svg=staticBoundaryMap(output,null,esc,()=>'');
  const parts=[...svg.matchAll(/<path data-fill-role="context" d="([^"]+)"/g)].map(m=>xsOf(m[1]));
  assert.equal(parts.length,2);
  const [west,east]=parts.map(xs=>[Math.min(...xs),Math.max(...xs)]);
  assert.ok(west[1]-west[0]>200,`the larger island is drawn ${(west[1]-west[0]).toFixed(0)} px wide`);
  assert.ok(east[0]>west[1],'the island east of 180° is drawn east of the other, not at the far edge');
});

test('an area that does not cross 180° is framed as before',()=>{
  const output={nodeId:'m',label:'Box',boundary:{type:'Polygon',coordinates:[[[10,0],[12,0],[12,2],[10,2],[10,0]]]},rows:[]};
  const frame=staticMapFrame(output);
  assert.deepEqual([frame.xmin,frame.xmax],[10,12]);
});
