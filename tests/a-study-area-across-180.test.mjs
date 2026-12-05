import test from 'node:test';
import assert from 'node:assert/strict';
import {geometryExtent,crossesAntimeridian,extentBoxes,extentCentre,unwrapped} from '../build/study-area.js';
import {zoneFor,spanOf} from '../build/buffer-point.js';
import {osmQuery,countQuery} from '../build/street-network.js';
import {planTiles} from '../build/network-tiles.js';
import {syntheticPoints} from '../build/input-data.js';

/** A STUDY AREA ACROSS 180° (TODO, left from 2026-12-01: "what a study area that crosses the antimeridian does to the
 *  steps reading its extent (a box from −180 to 180)"). A published outline crossing 180° is split there into parts,
 *  as New Zealand's Chatham Islands (−176.9°) are from its main islands (to 178.6°), and Fiji's Taveuni is in two. */
const box=(w,s,e,n)=>[[[w,s],[e,s],[e,n],[w,n],[w,s]]];
// Taveuni, about: 179.85° to 180°, and −180° to −179.85°, 16.7° to 17.0° south.
const taveuni={type:'MultiPolygon',coordinates:[box(179.85,-17,180,-16.7),box(-180,-17,-179.85,-16.7)]};
// New Zealand, about: the main islands and the Chathams.
const nz={type:'MultiPolygon',coordinates:[box(166.4,-47.3,178.6,-34.4),box(-176.9,-44.4,-176.1,-43.6)]};
const congo={type:'MultiPolygon',coordinates:[box(12,-13,31,5),box(12.2,-6,12.4,-5.8)]};

test('the extent crosses 180° where the parts lie either side of it, and is the box it always was otherwise',()=>{
  assert.deepEqual(geometryExtent(taveuni),[179.85,-17,-179.85,-16.7]);
  assert.deepEqual(geometryExtent(nz),[166.4,-47.3,-176.1,-34.4]);
  assert.deepEqual(geometryExtent(congo),[12,-13,31,5]);
  assert.equal(crossesAntimeridian(nz),true);assert.equal(crossesAntimeridian(congo),false);
  assert.deepEqual(extentBoxes(taveuni),[[179.85,-17,180,-16.7],[-180,-17,-179.85,-16.7]]);
  assert.deepEqual(extentCentre(taveuni).map(v=>+v.toFixed(6)),[180,-16.85]);
  assert.equal(unwrapped(geometryExtent(nz),-176.9),183.1);assert.equal(unwrapped(geometryExtent(nz),170),170);
});

test('buffers across 180° are dissolved in the UTM zone they lie in, and their span is theirs',()=>{
  // Was the zone at 0°, the middle of −180 and 180: zone 31, the Gulf of Guinea's.
  assert.deepEqual(zoneFor([taveuni]),{zone:60,hemisphere:'south'});
  assert.ok(spanOf([taveuni])<1,`span ${spanOf([taveuni])}°`);
});

test('the street network is asked for the two boxes either side of 180°, not the world',()=>{
  const q=osmQuery(taveuni,0,'walking').query;
  assert.match(q,/\(-17\.0000000,179\.8500000,-16\.7000000,180\.0000000\)/);
  assert.match(q,/\(-17\.0000000,-180\.0000000,-16\.7000000,-179\.8500000\)/);
  assert.doesNotMatch(q,/-180\.0000000,-16\.7000000,180\.0000000/);
  const c=countQuery(taveuni,0,'walking').query;
  assert.match(c,/179\.8500000/);assert.match(c,/-179\.8500000/);assert.match(c,/out count;$/);
});

test('tiles for a network across 180° lie over the area, either side, not over the world',()=>{
  const plan=planTiles(taveuni,40000,10000,0);
  assert.ok(plan.tiles.length<=8,`${plan.tiles.length} tiles`);
  for(const t of plan.tiles){const xs=t.coordinates[0].map(p=>p[0]);assert.ok(Math.min(...xs)>=179.85||Math.max(...xs)<=-179.85,JSON.stringify(xs));}
});

test('synthetic points for an area across 180° are made inside it',()=>{
  const points=syntheticPoints(taveuni,{inside:20,outside:0,seed:7});
  assert.equal(points.features.length,20);
  for(const f of points.features){const [x]=f.geometry.coordinates;assert.ok(x>=179.85||x<=-179.85,String(x));}
});

test('the UTM zone suggested for a workflow across 180° is the one it lies in',async()=>{
  const {suggestUTM}=await import('../build/utm.js');
  const workflow={schema:'fieldwork/workflow/1',name:'Taveuni',nodes:[{id:'a',type:'study_area',x:0,y:0,params:{geometry:taveuni}}],edges:[]};
  const zone=suggestUTM(workflow).choice.zone;
  assert.ok(zone===60||zone===1,`zone ${zone}`);
});

test('a metric projection near 180° takes a place just across it, and Voronoi cells are made for an island across it',async()=>{
  const {metric,voronoi}=await import('../build/catchments.js');
  const m=metric(60,'south');
  const [x]=m.forward([-179.9,-16.8]);
  assert.ok(x>800000&&x<1000000,`easting ${x}`);
  const sites={type:'FeatureCollection',features:[[179.93,-16.85],[-179.93,-16.85]].map((c,i)=>({type:'Feature',properties:{id:`s${i}`},geometry:{type:'Point',coordinates:c}}))};
  const cells=voronoi(sites,taveuni,60,'south');
  assert.equal(cells.features.length,2);
});
