import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateArea,AREA_UNITS} from '../build/area-computation.js';
import {bboxPolygon,newStudyArea,blankWorkflow,studyAreaN3} from '../build/study-area.js';
import {newAreaMeasurement,measureArea} from '../build/area-measurement.js';
import {clipPointsToArea,clipPointsReceipt} from '../build/clip-points.js';
import {clipExercise} from './fixtures/workflows.mjs';
import {executeWorkflow,executionPlan,validateWorkflow} from '../build/core.js';
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,`${actual} differs from ${expected}`);
// THE AREA ON THE WGS84 ELLIPSOID, each edge straight in longitude and latitude as GeoJSON draws it (gis-3, 2026-12-25;
// edges geodesics from gis-kernel-6, 2026-12-02, on a sphere of 6,371,008.8 m before). The expected values are pyproj
// 3.8.0's Geod area of each shape with its edges cut every 1e-4° (shapely.segmentize), run on 2026-12-25, not Fieldwork's
// own output. GeographicLib's geodesic figures were 12308778361.469452, 6154854786.7214308 and 3077164136.6545801.
test('the area on the ellipsoid follows the straight edges, and respects polygon shape',()=>{
  const box=bboxPolygon(0,0,1,1),expected=12308463893.978497;
  close(calculateArea(box).squareMetres,expected);
  close(calculateArea({type:'Polygon',coordinates:[box.coordinates[0].toReversed()]}).squareMetres,expected);
  close(calculateArea({type:'Polygon',coordinates:[[[0,0],[1,0],[0,1],[0,0]]]}).squareMetres,6154383992.73602);
  close(calculateArea(bboxPolygon(.25,.25,.75,.75)).squareMetres,3077144481.5867257);
  const inner=bboxPolygon(.25,.25,.75,.75);
  close(calculateArea({type:'Polygon',coordinates:[box.coordinates[0],inner.coordinates[0]]}).squareMetres,expected-calculateArea(inner).squareMetres);
  close(calculateArea({type:'MultiPolygon',coordinates:[box.coordinates,bboxPolygon(2,0,3,1).coordinates]}).squareMetres,2*expected);
});
test('metric and international imperial conversions retain one canonical value',()=>{
  const box=bboxPolygon(25.89,-24.7,25.91,-24.68),m2=calculateArea(box,'m2').value;
  close(calculateArea(box,'km2').value,m2/1e6);close(calculateArea(box,'ha').value,m2/1e4);
  close(calculateArea(box,'ft2').value,calculateArea(box,'acre').value*43560);
  close(calculateArea(box,'acre').value,calculateArea(box,'mi2').value*640);
  for(const unit of Object.keys(AREA_UNITS))assert.equal(calculateArea(box,unit).squareMetres,m2);
  assert.throws(()=>calculateArea(box,'degrees'),/supported/);
  assert.throws(()=>calculateArea({type:'Point',coordinates:[0,0]}),/polygon/);
});
test('area computation requires a boundary, shares its identity, and never uses a recursive connector',async()=>{
  const w=blankWorkflow();w.nodes=[{...newStudyArea(),id:'source',x:0,y:0},{...newAreaMeasurement(),id:'measure',x:300,y:0}];
  w.nodes[0].params.geometry=bboxPolygon(25.89,-24.7,25.91,-24.68);
  assert.throws(()=>executionPlan(w),/area input connected/);
  w.edges=[{id:'link',from:'source',to:'measure',port:'area'}];
  let calls=0;
  const run=()=>executeWorkflow(w,async()=>{calls++;return [{subject:'urn:fieldwork:area:source',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];});
  const first=await run();assert.equal(calls,1);assert.equal(first.outputs.length,1);
  assert.equal(first.outputs[0].kind,'study-area');assert.equal(first.outputs[0].areaId,'urn:fieldwork:area:source');
  const {measurement,geometryId}=first.outputs[0];assert.equal(geometryId,'urn:fieldwork:geometry:source');
  const receipt=first.receipts.find(r=>r.kind==='computation');assert.equal(receipt.conclusions.length,0);
  assert.ok(receipt.facts.includes(`geo:hasMetricArea "${measurement.squareMetres}"^^xsd:double`));
  assert.ok(!studyAreaN3(w.nodes[0]).facts.includes('hasMetricArea'));
  w.nodes[1].params.unit='acre';assert.equal((await run()).outputs[0].measurement.squareMetres,measurement.squareMetres);
  w.nodes[0].params.geometry=bboxPolygon(25.89,-24.7,25.9,-24.68);
  // Half as wide, half the area to 1e-8: the box's north and south edges are geodesics, which bow towards the pole, so
  // the two halves differ in the ninth figure.
  const half=(await run()).outputs[0].measurement.squareMetres;
  assert.ok(Math.abs(half-measurement.squareMetres/2)<=1e-8*half,`${half} against ${measurement.squareMetres/2}`);
  w.edges[0].from='measure';assert.throws(()=>validateWorkflow(w),/Incompatible/);
});

test('area enrichment preserves source attributes and can feed downstream spatial operations',()=>{
  const w=clipExercise(),geometry=w.nodes[0].params.geometry;
  const source={kind:'study-area',areaId:'urn:fieldwork:area:scope',geometryId:'urn:fieldwork:geometry:scope',boundary:geometry,label:'My area',ready:true,metadata:{owner:'Example'}};
  const before=structuredClone(source),node={...newAreaMeasurement(),id:'measure',x:200,y:0};
  const enriched=measureArea(node,source,'test').value;
  assert.deepEqual(source,before);assert.equal(source.measurement,undefined);
  assert.deepEqual(enriched.boundary,geometry);assert.deepEqual(enriched.metadata,source.metadata);
  assert.equal(enriched.label,source.label);assert.equal(enriched.ready,true);
  assert.equal(enriched.geometryId,source.geometryId);assert.equal(enriched.areaId,source.areaId);
  const points={...w.nodes[1].params.data,sourceNodeId:'observations'};
  // The downstream operation was the coverage check until it was retired on 2026-10-21; the clip
  // asks the same spatial question, so the property under test is unchanged: enriching an area
  // with its measurement must not move a single point across the boundary.
  const plain=clipPointsToArea(points,source.boundary,true),measured=clipPointsToArea(points,enriched.boundary,true);
  assert.deepEqual(measured.collection.features.map(f=>f.id),plain.collection.features.map(f=>f.id));
  assert.equal(measured.inside,plain.inside);assert.equal(measured.outside,plain.outside);
  assert.match(clipPointsReceipt(w.nodes[2],measured,'measured','measure','observations',enriched.areaFacts).facts,/geo:hasMetricArea/);
  w.nodes.push(node);w.edges.find(e=>e.port==='area').from='measure';w.edges.push({id:'measure-link',from:'scope',to:'measure',port:'area'});
  // THE ORDER MOVED ON 2026-11-24, and both orders are correct. Keep points inside the area gained a polygon-layer
// mask, so neither mask is REQUIRED on its own and the plan no longer walks the area chain first on the clip's
// behalf; it reaches `measure` through the edges instead. Every dependency still holds -- scope before measure,
// measure and observations both before clip -- which is what this line is really asserting.
assert.deepEqual(executionPlan(w).map(n=>n.id),['scope','observations','measure','clip','map']);
  enriched.metadata.owner='Changed';enriched.boundary.coordinates[0][0][0]=0;assert.deepEqual(source,before);
  w.nodes.push({...newAreaMeasurement(),id:'second',x:500,y:0});w.edges.push({id:'second-link',from:'measure',to:'second',port:'area'});
  assert.doesNotThrow(()=>validateWorkflow(w));
  w.edges.find(e=>e.id==='measure-link').from='second';assert.throws(()=>validateWorkflow(w),/cycles/);
});
