import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';

/** AN OUTLINE TAKEN AS PUBLISHED IS NOT HELD TO A DRAWN OUTLINE'S CHECKS (the practitioner, 2026-12-01, choosing it).
 *  Study area refused 23 of geoBoundaries' 233 simplified countries: five crossing the antimeridian, Antarctica past
 *  −85°, and seventeen failing checks written for a shape a person draws (an interior ring outside its boundary, a part
 *  inside another, edges that cross). A published outline is kept as published; its structure and its coordinates are
 *  still checked. One changed after it was taken is a drawn outline again. */
const repo=new URL('../../boundaries/',import.meta.url).pathname;
globalThis.fetch=async url=>{const path=String(url).split(/boundaries\/[0-9a-f]{40}\//)[1],c=String(url).match(/boundaries\/([0-9a-f]{40})\//)[1];
  return new Response(execFileSync('git',['-C',repo,'show',`${c}:${path}`],{maxBuffer:1<<30}),{status:200});};
const {validatePublishedGeometry,validateAreaParams,boundaryFingerprint,validateDrawnGeometry}=await import('../build/study-area.js');

test('every one of the world\'s 233 countries is admitted as published',{skip:!existsSync(repo)},async()=>{
  const {heldWorld}=await import('../build/boundaries-held.js');
  const {readUnits,publishedRings}=await import('../build/boundary-source.js');
  const {level,shapes}=await heldWorld(()=>{});
  const refused=[];
  for(const u of readUnits(level,JSON.parse(shapes))){const r=publishedRings(u.geometry);
    try{validatePublishedGeometry({type:'MultiPolygon',coordinates:r.parts});}catch(e){refused.push(`${u.code}: ${e.message}`);}}
  assert.deepEqual(refused,[]);
});

const square=(x,y,s=1)=>[[x,y],[x+s,y],[x+s,y+s],[x,y+s],[x,y]];
test('a published outline still has to be polygons of closed rings, on the globe',()=>{
  assert.throws(()=>validatePublishedGeometry({type:'Point',coordinates:[0,0]}),/polygon/);
  assert.throws(()=>validatePublishedGeometry({type:'Polygon',coordinates:[[[0,0],[1,0],[1,1]]]}),/at least 3/);
  assert.throws(()=>validatePublishedGeometry({type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,2]]]}),/Close/);
  assert.throws(()=>validatePublishedGeometry({type:'Polygon',coordinates:[square(179.5,0,1)]}),/longitude −180 to 180/);
  assert.throws(()=>validatePublishedGeometry({type:'Polygon',coordinates:[square(0,89.5,1)]}),/latitude −90 to 90/);
  // Across the antimeridian, as the Aleutians are published: two parts, one each side.
  assert.ok(validatePublishedGeometry({type:'MultiPolygon',coordinates:[[square(179,50)],[square(-180,50)]]}));
});

test('a study area keeps a published outline as published, and holds one changed since to the drawn checks',()=>{
  // One part inside another: refused when drawn, kept when published.
  const geometry={type:'MultiPolygon',coordinates:[[square(0,0,4)],[square(1,1,1)]]};
  assert.throws(()=>validateDrawnGeometry(geometry),/One part of the area lies inside another/);
  const params={source:'drawn',label:'A country',selectionMode:'polygon',geometry,
    boundary:{boundaryID:'X-ADM0-1',unitID:'x',unitName:'X',publishedHash:boundaryFingerprint(geometry)}};
  assert.doesNotThrow(()=>validateAreaParams(params));
  const changed={...params,geometry:{type:'MultiPolygon',coordinates:[[square(0,0,4)],[square(1,1,1.5)]]}};
  assert.throws(()=>validateAreaParams(changed),/One part of the area lies inside another/);
});

/** A PUBLISHED OUTLINE IS NOT MEASURED WHERE ITS PARTS OVERLAP (Copilot's second review of PR #15). One part inside
 *  another, not in its hole, is the same ground twice: kept as published for showing and joining, but Measure area adding
 *  the parts would record 17 for an outline that covers 16. It says so instead. */
test('Measure area does not count twice the ground of a part published inside another',async()=>{
  const {measureArea}=await import('../build/area-measurement.js');
  const geometry={type:'MultiPolygon',coordinates:[[square(0,0,4)],[square(1,1,1)]]};
  const area={kind:'study-area',areaId:'urn:x:area',geometryId:'urn:x:geom',boundary:geometry};
  assert.throws(()=>measureArea({id:'m',type:'measure_area',x:0,y:0,params:{unit:'km2'}},area,'run'),/share ground/);
  // Separate parts are measured as before.
  const apart={...area,boundary:{type:'MultiPolygon',coordinates:[[square(0,0,1)],[square(5,5,1)]]}};
  assert.ok(measureArea({id:'m',type:'measure_area',x:0,y:0,params:{unit:'km2'}},apart,'run').value.measurement);
});

/** COPILOT'S THIRD REVIEW OF PR #15: parts whose edges cross overlap too, and are refused; neighbours that only share a
 *  border are measured; the check pairs only parts whose boxes meet, so the world's 31,309 parts do not stall a run; and
 *  Calculate area's preview says what the run says. */
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];
test('Measure area refuses crossed parts, measures neighbours, and checks many parts quickly',async()=>{
  const {measureArea}=await import('../build/area-measurement.js');
  const {measurementFault}=await import('../build/area-overlap.js');
  const area=boundary=>({kind:'study-area',areaId:'urn:x:area',geometryId:'urn:x:geom',boundary});
  const node={id:'m',type:'measure_area',x:0,y:0,params:{unit:'km2'}};
  const crossed={type:'MultiPolygon',coordinates:[[rect(0,1,4,2)],[rect(1,0,2,3)]]};
  assert.match(measurementFault(crossed),/share ground/);
  assert.throws(()=>measureArea(node,area(crossed),'run'),/share ground/);
  // Municipalities sharing a border, as Rio's 92 do: measured.
  const neighbours={type:'MultiPolygon',coordinates:[[rect(0,0,1,1)],[rect(1,0,2,1)],[rect(0,1,2,2)]]};
  assert.equal(measurementFault(neighbours),null);
  assert.ok(measureArea(node,area(neighbours),'run').value.measurement);
  // 31,309 small parts apart from each other, the count of the world's polygons: checked in well under a second.
  const many={type:'MultiPolygon',coordinates:Array.from({length:31309},(_,i)=>[rect((i%200)*0.5,Math.floor(i/200)*0.5,(i%200)*0.5+0.2,Math.floor(i/200)*0.5+0.2)])};
  const t0=performance.now();assert.equal(measurementFault(many),null);
  // Alone it takes about 220 ms (2026-12-06); on GitHub's runner, with four checks at once, it took 1,043, 1,032 and
  // 1,318 ms in three Verify runs, each stopping Verify before WebKit. The ceiling is 3 s, as for the many-islands check
  // below: clear of the runner's load, and far from a check pairing every part with every other, which stalled a run.
  // The practitioner, 2026-12-06: "Yes".
  assert.ok(performance.now()-t0<3000,`took ${Math.round(performance.now()-t0)} ms`);
});

/** COPILOT'S FOURTH REVIEW OF PR #15: overlaps with no proper crossing, and a hole outside its part. Settled by points: a vertex
 *  or edge midpoint strictly inside the other part, a proper crossing, or one outline lying wholly on the other's. */
test('Measure area refuses overlapping, identical and outside-hole outlines, and still measures neighbours',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  const multi=(...parts)=>({type:'MultiPolygon',coordinates:parts});
  // Overlapping along shared lines, with no proper crossing.
  assert.match(measurementFault(multi([rect(0,0,2,2)],[rect(1,0,3,2)]))??'',/count/);
  // Identical parts.
  assert.match(measurementFault(multi([rect(0,0,2,2)],[rect(0,0,2,2)]))??'',/count/);
  // A hole outside its part, in a Polygon and in a MultiPolygon.
  assert.match(measurementFault({type:'Polygon',coordinates:[rect(0,0,4,4),rect(5,0,6,1)]})??'',/hole/);
  assert.match(measurementFault(multi([rect(0,0,4,4),rect(5,0,6,1)],[rect(10,10,11,11)]))??'',/hole/);
  // Still measured: neighbours sharing a border, a part in another's hole, a hole inside its part.
  assert.equal(measurementFault(multi([rect(0,0,1,1)],[rect(1,0,2,1)],[rect(0,1,2,2)])),null);
  assert.equal(measurementFault(multi([rect(0,0,4,4),rect(1,1,3,3)],[rect(1.5,1.5,2.5,2.5)])),null);
  assert.equal(measurementFault({type:'Polygon',coordinates:[rect(0,0,4,4),rect(1,1,2,2)]}),null);
});

/** MANY ISLANDS UNDER ONE MAINLAND'S BOX, as Canada's 8,145 parts lie under its mainland of 85,182 vertices: a check that
 *  compared each island with the whole mainland took 338 seconds for Canada (2026-12-01). A ring of 80,000 vertices and
 *  2,800 islands in the corners of its box, outside it, checked in well under a second, and still none of them refused;
 *  one island moved onto the ring is. */
test('Measure area checks a large part with many islands under its box quickly',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  const ring=Array.from({length:80000},(_,i)=>{const a=2*Math.PI*i/80000;return [10*Math.cos(a),10*Math.sin(a)];});ring.push(ring[0]);
  const islands=[];
  for(let i=0;i<120&&islands.length<2800;i++)for(let j=0;j<120&&islands.length<2800;j++){const x=-10+i/6,y=-10+j/6;
    if(Math.hypot(Math.abs(x)<Math.abs(x+0.1)?x:x+0.1,Math.abs(y)<Math.abs(y+0.1)?y:y+0.1)>10.05)islands.push([rect(x,y,x+0.1,y+0.1)]);}
  assert.equal(islands.length,2800);
  const t0=performance.now();
  assert.equal(measurementFault({type:'MultiPolygon',coordinates:[[ring],...islands]}),null);
  // The check this guards took 338 s for Canada. Alone it takes about 885 ms (2026-12-05); with every unit test running
  // at once in the gate it took 1,031 and 1,033 ms in two runs, so the ceiling is 3 s: far from 338 s, clear of the load.
  assert.ok(performance.now()-t0<3000,`took ${Math.round(performance.now()-t0)} ms`);
  assert.match(measurementFault({type:'MultiPolygon',coordinates:[[ring],...islands,[rect(9.9,-0.05,10.1,0.05)]]})??'',/share ground/);
});

/** COPILOT'S FIFTH REVIEW OF PR #15: two holes of one part that share ground would be subtracted twice, an area recorded
 *  too small; and a part exactly filling another's hole shares no ground, so it is measured. */
test('Measure area refuses overlapping or nested holes, and measures a part that exactly fills a hole',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  const multi=(...parts)=>({type:'MultiPolygon',coordinates:parts});
  // Overlapping holes, and a hole inside another hole.
  assert.match(measurementFault({type:'Polygon',coordinates:[rect(0,0,10,10),rect(1,1,5,5),rect(3,1,7,5)]})??'',/hole/);
  assert.match(measurementFault({type:'Polygon',coordinates:[rect(0,0,10,10),rect(1,1,6,6),rect(2,2,3,3)]})??'',/hole/);
  assert.match(measurementFault({type:'Polygon',coordinates:[rect(0,0,10,10),rect(1,1,3,3),rect(1,1,3,3)]})??'',/hole/);
  // Holes apart, or touching along an edge: measured.
  assert.equal(measurementFault({type:'Polygon',coordinates:[rect(0,0,10,10),rect(1,1,3,3),rect(3,1,5,3),rect(6,6,8,8)]}),null);
  // A part exactly filling another's hole: measured; the same part as the shell itself is still the same ground twice.
  assert.equal(measurementFault(multi([rect(0,0,4,4),rect(1,1,3,3)],[rect(1,1,3,3)])),null);
  assert.equal(measurementFault(multi([rect(1,1,3,3)],[rect(0,0,4,4),rect(1,1,3,3)])),null);
  assert.match(measurementFault(multi([rect(0,0,4,4),rect(1,1,3,3)],[rect(0,0,4,4)]))??'',/share ground/);
});

/** COPILOT'S SIXTH REVIEW OF PR #15: a ring that crosses itself, its two lobes unequal, leaves an area that is neither
 *  lobe's; and a hole crossing a concave shell between the points probed takes away ground outside the part. */
test('Measure area refuses a self-crossing ring and a hole crossing a concave shell',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  assert.match(measurementFault({type:'Polygon',coordinates:[[[0,0],[4,4],[0,4],[2,0],[0,0]]]})??'',/crosses itself/);
  assert.match(measurementFault({type:'Polygon',coordinates:[rect(0,0,10,10),[[2,2],[8,2],[8,8],[5,1],[2,8],[2,2]]]})??'',/crosses itself/);
  const notched=[[0,0],[10,0],[10,10],[3,10],[3,4],[2,4],[2,10],[0,10],[0,0]];
  assert.match(measurementFault({type:'Polygon',coordinates:[notched,rect(1,5,9,6)]})??'',/hole/);
  // Still measured: a ring touching itself at one vertex, and a hole touching its shell.
  assert.equal(measurementFault({type:'Polygon',coordinates:[[[0,0],[2,0],[1,1],[2,2],[0,2],[1,1],[0,0]]]}),null);
  assert.equal(measurementFault({type:'Polygon',coordinates:[rect(0,0,4,4),[[0,1],[2,1],[2,2],[0,1]]]}),null);
  assert.equal(measurementFault({type:'Polygon',coordinates:[notched,rect(4,5,9,6)]}),null);
});

/** COPILOT'S REVIEW OF PR #16: a ring crossing itself through one of its own vertices. Copilot's ring crosses at (2,2);
 *  written as a vertex on one crossing edge or on both, it was admitted, and its lobes' areas cancel. A ring touching
 *  itself at a vertex, or at a point on one of its edges, without crossing, is still measured. */
test('a ring crossing itself through a vertex is refused; touching itself is not',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  const poly=ring=>({type:'Polygon',coordinates:[ring]});
  assert.match(measurementFault(poly([[0,0],[6,6],[0,6],[3,0],[0,0]]))??'',/crosses itself/);
  assert.match(measurementFault(poly([[0,0],[2,2],[6,6],[0,6],[3,0],[0,0]]))??'',/crosses itself/,'the crossing a vertex on one edge');
  assert.match(measurementFault(poly([[0,0],[2,2],[6,6],[0,6],[2,2],[3,0],[0,0]]))??'',/crosses itself/,'the crossing a vertex on both');
  assert.equal(measurementFault(poly([[0,0],[2,0],[1,1],[2,2],[0,2],[1,1],[0,0]])),null,'touching itself at a vertex');
  assert.equal(measurementFault(poly([[0,0],[4,0],[4,4],[2,0.0001],[2,0],[0,4],[0,0]])),null,'touching itself at a point of an edge, without crossing');
});

/** COPILOT'S THIRD REVIEW OF PR #16: a point written twice in a row, and a hole crossing its shell where the crossings
 *  are the shell's own vertices. */
test('a repeated point does not hide a crossing, nor do shell vertices hide a hole crossing its shell',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  assert.match(measurementFault({type:'Polygon',coordinates:[[[0,0],[2,2],[2,2],[6,6],[0,6],[3,0],[0,0]]]})??'',/crosses itself/);
  const notched=[[0,0],[10,0],[10,10],[3,10],[3,6],[3,5],[3,4],[2,4],[2,5],[2,6],[2,10],[0,10],[0,0]];
  assert.match(measurementFault({type:'Polygon',coordinates:[notched,rect(1,5,9,6)]})??'',/hole/);
  assert.equal(measurementFault({type:'Polygon',coordinates:[notched,rect(4,5,9,6)]}),null,'a hole clear of the notch');
});

/** A SHELL WITH MANY HOLES, as Greenland's mainland: comparing each hole with the whole shell took 14 s for Greenland
 *  (2026-12-02). A ring of 40,000 vertices with 2,000 small holes inside, checked in well under two seconds. */
test('a large shell with many holes is checked quickly',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  const shell=Array.from({length:40000},(_,i)=>{const a=2*Math.PI*i/40000;return [100*Math.cos(a),100*Math.sin(a)];});shell.push(shell[0]);
  const holes=Array.from({length:2000},(_,k)=>{const x=-40+(k%50)*1.6,y=-40+Math.floor(k/50)*1.6;return rect(x,y,x+0.5,y+0.5);});
  const t0=performance.now();
  assert.equal(measurementFault({type:'Polygon',coordinates:[shell,...holes]}),null);
  assert.ok(performance.now()-t0<2000,`took ${Math.round(performance.now()-t0)} ms`);
});
test('a ring tracing the same square twice is refused; one touching itself at a point is not (Copilot, PR #16)',async()=>{
  const {measurementFault}=await import('../build/area-overlap.js');
  const twice={type:'Polygon',coordinates:[[[0,0],[4,0],[4,4],[0,4],[0,0],[4,0],[4,4],[0,4],[0,0]]]};
  assert.match(measurementFault(twice)??'',/runs back along itself/);
  // A bow of two squares meeting at one corner, written as one ring: a touch at a point, measured.
  const touch={type:'Polygon',coordinates:[[[0,0],[2,0],[2,2],[4,2],[4,4],[2,4],[2,2],[0,2],[0,0]]]};
  assert.equal(measurementFault(touch),null);
});
