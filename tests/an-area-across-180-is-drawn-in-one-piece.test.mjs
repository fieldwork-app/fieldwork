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

// THE BUNDLED COASTLINE UNDER A FRAME ACROSS 180° (review of PR #68, 2026-12-23). The coastline is drawn through the
// frame's projection, as the app draws it. Two defects: land east of 180° was drawn but not counted, so the figure said
// it had no ground under the land it showed; and a ring the frame's turn falls inside, Eurasia's under a Bering Strait
// area, was carried a turn on vertex by vertex, so its outline tore across the whole figure.
import {naturalEarthMarkup} from '../build/natural-earth.js';
const ring=(w,s,e,n)=>[[[w,s],[e,s],[e,n],[w,n],[w,s]]];
const groundOf=boundary=>{
  const frame=staticMapFrame({nodeId:'m',label:'area',boundary,rows:[]});
  return {frame,...naturalEarthMarkup(frame.bounds,frame.ground??frame.project)};
};

// Tonga to Samoa, 179°E to 171°W: at 1:110m one land shape sits west of 180° and one east of it. (The review's own
// frame, 179.9°E to 171°W at 13° to 15°S, holds no land vertex at this scale, so its "no ground" was right; the outline
// it drew there is a continent's ring whose box overlaps the frame, clipped.)
test('land east of 180° under a frame across it is counted as drawn',()=>{
  const {markup,drawn}=groundOf({type:'MultiPolygon',coordinates:[ring(179,-22,180,-13),ring(-180,-22,-171,-13)]});
  assert.ok(markup.length>0,'no coastline drawn at all');
  assert.equal(drawn,2,'the shape east of 180° is drawn and not counted');
});

test('a coastline the frame\'s turn falls inside is drawn whole, not torn across the figure',()=>{
  const {frame,markup}=groundOf({type:'MultiPolygon',coordinates:[ring(172,51,180,67),ring(-180,51,-165,67)]});
  const width=frame.project([frame.xmax,frame.ymin])[0]-frame.project([frame.xmin,frame.ymin])[0];
  let widest=0;
  for(const [,d] of markup.matchAll(/ d="([^"]+)"/g))
    for(const sub of d.split('M').slice(1)){
      const xs=[...('M'+sub).matchAll(/[ML](-?[\d.]+),/g)].map(m=>+m[1]);
      for(let i=1;i<xs.length;i++)widest=Math.max(widest,Math.abs(xs[i]-xs[i-1]));
    }
  assert.ok(widest<width,`an edge of the coastline jumps ${widest.toFixed(0)} px across a figure ${width.toFixed(0)} px wide`);
});
