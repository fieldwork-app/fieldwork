import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pointRelation,GEOSPARQL_PREDICATE} from '../build/spatial-predicates.js';

const square={type:'Polygon',coordinates:[[[0,0],[0,2],[2,2],[2,0],[0,0]]]};

test('a point relation is one of three, and an absent geometry is none of them',()=>{
  assert.equal(pointRelation([1,1],square),'Inside');
  assert.equal(pointRelation([0,1],square),'Boundary');
  assert.equal(pointRelation([5,5],square),'Outside');
  // Not a relation but the value this project returns for a record with no geometry. Argued
  // separately to be a category error: a missing geometry is not a spatial relation.
  assert.equal(pointRelation(null,square),'MissingLocation');
});

/** The vocabulary mapping lives in one place.
 *
 *  SpatialRelation is this project's vocabulary and OGC Simple Features named those relations
 *  first, so one fact travels in two vocabularies and a dictionary sits between them. That
 *  dictionary was written twice — in spatial-coverage.ts and map-output.ts — which is the
 *  measurable cost of a parallel name. This test is what keeps it written once.
 *
 *  MissingLocation has no standard predicate and must not acquire one: DE-9IM has no term for an
 *  absent geometry, which is independent evidence that a missing geometry is not a relation.
 */
test('the GeoSPARQL predicate for each relation is declared once and excludes the absent case',()=>{
  assert.deepEqual(GEOSPARQL_PREDICATE,{Inside:'sfWithin',Boundary:'sfTouches',Outside:'sfDisjoint'});
  assert.ok(Object.isFrozen(GEOSPARQL_PREDICATE));
  assert.equal(GEOSPARQL_PREDICATE.MissingLocation,undefined,
    'DE-9IM has no predicate for an absent geometry, and inventing one would make missingness a relation');
  // Every relation pointRelation can return is either mapped or deliberately absent.
  for(const relation of ['Inside','Boundary','Outside'])
    assert.ok(GEOSPARQL_PREDICATE[relation],`${relation} must carry its standard name`);
});

// THE KERNEL'S ANSWER IS TURF'S (2026-12-02, gis-kernel-3 in docs/audits/kernel-coverage-audit.md). Where a point stands
// to an area is computed by kernel/src/relation.rs, the method turf used (point-in-polygon-hao with Shewchuk's exact
// orientation). turf is kept as this test's reference. Points on vertices, on edges, a hair either side of an edge, and
// at random, over outlines with holes and parts.
import {booleanPointInPolygon} from '@turf/boolean-point-in-polygon';
test('the kernel places every point as turf does, on the line and a hair either side of it',async()=>{
  const {pointRelation}=await import('../build/spatial-predicates.js');
  const turf=(p,b)=>!booleanPointInPolygon(p,b)?'Outside':booleanPointInPolygon(p,b,{ignoreBoundary:true})?'Inside':'Boundary';
  let seed=20261202;const u=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32;
  const blob=(cx,cy,r,n)=>{const ring=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,k=r*(0.5+0.5*u());ring.push([cx+k*Math.cos(a),cy+k*Math.sin(a)]);}ring.push(ring[0]);return ring;};
  const counts={Inside:0,Boundary:0,Outside:0};let asked=0;
  for(let k=0;k<30;k++){
    const outer=blob(120.6,14.4,0.4,8+Math.floor(u()*40)),hole=blob(120.6,14.4,0.08,7).reverse();
    const b=k%3===0?{type:'MultiPolygon',coordinates:[[outer,hole],[blob(121.4,14.9,0.1,9)]]}:{type:'Polygon',coordinates:k%2?[outer,hole]:[outer]};
    const rings=b.type==='Polygon'?b.coordinates:b.coordinates.flat();
    const points=[];
    for(const ring of rings)for(let i=1;i<ring.length;i++){const [a,c]=[ring[i-1],ring[i]];
      points.push(a,[(a[0]+c[0])/2,(a[1]+c[1])/2],[a[0]+(c[0]-a[0])*0.3,a[1]+(c[1]-a[1])*0.3]);
      const t=0.5,mx=a[0]+(c[0]-a[0])*t,my=a[1]+(c[1]-a[1])*t;points.push([mx+1e-12,my],[mx-1e-12,my],[mx,my+1e-12]);}
    for(let i=0;i<200;i++)points.push([120+u()*1.6,13.9+u()*1.2]);
    // Axis-aligned edges, where a horizontal line through a vertex is the hard case.
    points.push([120.6,14.4],[121.4,14.9]);
    for(const p of points){const want=turf(p,b),got=pointRelation(p,b);asked++;counts[got]++;
      assert.equal(got,want,`outline ${k}, point ${p}: kernel ${got}, turf ${want}`);}
  }
  const square={type:'Polygon',coordinates:[[[0,0],[4,0],[4,4],[0,4],[0,0]]]};
  for(const p of [[0,2],[2,0],[4,4],[2,2],[4.0000000001,2],[-1,0],[5,0]])assert.equal(pointRelation(p,square),turf(p,square),`square ${p}`);
  assert.ok(counts.Boundary>100&&counts.Inside>100&&counts.Outside>100,JSON.stringify(counts));
  assert.ok(asked>5000);
});
