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
  assert.throws(()=>measureArea({id:'m',type:'measure_area',x:0,y:0,params:{unit:'km2'}},area,'run'),/reaches into another/);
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
  const {measurementFault}=await import('../build/study-area.js');
  const area=boundary=>({kind:'study-area',areaId:'urn:x:area',geometryId:'urn:x:geom',boundary});
  const node={id:'m',type:'measure_area',x:0,y:0,params:{unit:'km2'}};
  const crossed={type:'MultiPolygon',coordinates:[[rect(0,1,4,2)],[rect(1,0,2,3)]]};
  assert.match(measurementFault(crossed),/cross/);
  assert.throws(()=>measureArea(node,area(crossed),'run'),/cross/);
  // Municipalities sharing a border, as Rio's 92 do: measured.
  const neighbours={type:'MultiPolygon',coordinates:[[rect(0,0,1,1)],[rect(1,0,2,1)],[rect(0,1,2,2)]]};
  assert.equal(measurementFault(neighbours),null);
  assert.ok(measureArea(node,area(neighbours),'run').value.measurement);
  // 31,309 small parts apart from each other, the count of the world's polygons: checked in well under a second.
  const many={type:'MultiPolygon',coordinates:Array.from({length:31309},(_,i)=>[rect((i%200)*0.5,Math.floor(i/200)*0.5,(i%200)*0.5+0.2,Math.floor(i/200)*0.5+0.2)])};
  const t0=performance.now();assert.equal(measurementFault(many),null);
  assert.ok(performance.now()-t0<1000,`took ${Math.round(performance.now()-t0)} ms`);
});
