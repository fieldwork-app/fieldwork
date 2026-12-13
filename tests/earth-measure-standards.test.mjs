import test from 'node:test';
import assert from 'node:assert/strict';
import {networkCoverage} from '../build/network-preview.js';
import {rasterOverhang} from '../build/raster.js';

/** THE EARTH-MEASURE STANDARDS AUDIT (docs/audits/earth-measure-standards.md, 2026-12-04): two measures gis-kernel-6
 *  missed. Expected values computed apart from Fieldwork, from WGS84's radii of curvature (NGA.STND.0036), in Python. */

test('earth-1: a street network\'s total length is its own streets\' lengths, not a sphere\'s between their ends',()=>{
  // Two junctions about 1 km apart, joined by a street that bends: 1,234.5 m long, present both ways for walking.
  const network={source:'fixture',nodes:[{id:'a',coordinates:[10,60]},{id:'b',coordinates:[10.018,60]}],
    edges:[{from:'a',to:'b',lengthM:1234.5},{from:'b',to:'a',lengthM:1234.5}]};
  assert.equal(networkCoverage(network).totalMetres,1234.5);
});

test('earth-2: how far a study area reaches past a raster is measured on WGS84',()=>{
  const metadata={width:10,height:5,origin:[10,60.5],resolution:[0.1,-0.1],bounds:[10,60,11,60.5]};
  const boundary={type:'Polygon',coordinates:[[[9.5,60],[11,60],[11,60.75],[9.5,60.75],[9.5,60]]]};
  const by=Object.fromEntries(rasterOverhang(metadata,boundary).map(e=>[e.edge,e.km]));
  assert.ok(Math.abs(by.west-27.58364816773281)<1e-6,`west ${by.west}`);
  assert.ok(Math.abs(by.north-27.854659182578995)<1e-6,`north ${by.north}`);
});

/** earth-7 (the practitioner, 2026-12-04: WGS84 for street lengths). The street engine measures each street on a sphere
 *  of 6,371,000 m; its length is scaled by the WGS84 geodesic over that sphere's haversine between the street's ends, so
 *  a bend the engine measured is kept. Expected values from pyproj's Geod (GeographicLib), in Python. */
import {networkFromBuffers} from '../build/street-engine.js';
test('earth-7: a street\'s length from the engine is on WGS84, its bends kept; a loop keeps the engine\'s length',()=>{
  const nodes=new Float64Array([1,10,60, 2,11,60, 3,-0.137,51.513, 4,-0.133,51.514, 5,120.97,14.58, 6,120.99,14.6]);
  const edges=new Float64Array([0,1,55596.934071140866,0,0,-1,0, 2,3,298.2992968720198*1.2,0,0,-1,0, 4,5,3094.773672644376,0,0,-1,0, 4,4,25,0,0,-1,0]);
  const n=networkFromBuffers(nodes,edges,{mode:'walk',boundary:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]}},1,6);
  const close=(a,b,what)=>assert.ok(Math.abs(a-b)<1e-6,`${what}: ${a} against ${b}`);
  close(n.edges[0].lengthM,55799.47039326038,'60°N, a straight street');
  close(n.edges[1].lengthM,299.1396714090349*1.2,'Soho, a street 1.2 times its ends\' distance');
  close(n.edges[2].lengthM,3088.8770693138513,'Manila');
  assert.equal(n.edges[3].lengthM,25,'a loop');
  assert.ok(n.edges.every(e=>e.driveS===undefined&&e.postedM===undefined&&e.roadClass===undefined),'walking keeps no driving time');
});

/** TRAVEL TIME ON THE ROAD LEGS (0.229, TODO item 1). A network built for driving keeps the engine's driving seconds,
 *  the metres timed at a posted speed and the road class, the seconds and metres scaled to WGS84 as the length is, so a
 *  route's time and its kilometres come from the same segments. */
test('a driving network keeps each segment\'s seconds, its posted metres and its road class, on WGS84 as its length',()=>{
  const nodes=new Float64Array([1,10,60, 2,11,60, 3,120.97,14.58, 4,120.99,14.6]);
  const sphere=55596.934071140866,seconds=sphere/(90/3.6);
  const edges=new Float64Array([0,1,sphere,seconds,sphere/2,2,0, 2,3,3094.773672644376,Infinity,0,-1,0]);
  const n=networkFromBuffers(nodes,edges,{mode:'driving',boundary:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]}},1,4);
  const scale=55799.47039326038/sphere;
  assert.ok(Math.abs(n.edges[0].driveS-seconds*scale)<1e-6,`seconds ${n.edges[0].driveS}`);
  assert.ok(Math.abs(n.edges[0].postedM-n.edges[0].lengthM/2)<1e-6,'half of it at a posted speed');
  assert.equal(n.edges[0].roadClass,'trunk');
  assert.equal(n.edges[1].driveS,undefined,'a road with no driving speed has no time, not an infinite one');
  assert.equal(n.edges[1].roadClass,undefined);
});

/** A SIGNAL'S WAIT IS NOT A DISTANCE (0.229, found by the lab's check 69 against OSMnx, 2026-12-13). A segment's
 *  seconds were scaled from the engine's sphere to WGS84 whole, so the 2 s at a traffic signal became 2.002 s on one
 *  segment and 1.989 s on another. Only the driving part scales with the length; the wait is the engine's own, as
 *  Graphways scales a segment it shortens (simplify.rs). */
test('a traffic signal\'s 2 s stays 2 s when a segment\'s seconds are scaled to WGS84',()=>{
  const nodes=new Float64Array([1,10,60, 2,11,60]);
  const sphere=55596.934071140866,free=sphere/(30/3.6);
  const edges=new Float64Array([0,1,sphere,free+2,0,11,2, 1,0,sphere,free,0,11,0]);
  const n=networkFromBuffers(nodes,edges,{mode:'driving',boundary:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]}},1,2);
  const scale=55799.47039326038/sphere;
  assert.ok(Math.abs(n.edges[0].driveS-(free*scale+2))<1e-6,`with the signal ${n.edges[0].driveS}`);
  assert.ok(Math.abs(n.edges[0].driveS-n.edges[1].driveS-2)<1e-9,'the wait is 2 s, not 2 s scaled');
});

/** earth-7, the download: an Overpass answer's segments were haversines on a 6,371,008.8 m sphere. Each segment is one
 *  straight run between two points a way was drawn with, so it is measured as the geodesic itself. */
import {networkFromOSM} from '../build/street-network.js';
test('earth-7: a downloaded street\'s segments are WGS84 geodesics',()=>{
  const raw={elements:[{type:'node',id:1,lon:10,lat:60},{type:'node',id:2,lon:11,lat:60},{type:'node',id:3,lon:120.97,lat:14.58},
    {type:'node',id:4,lon:120.99,lat:14.6},{type:'way',id:9,nodes:[1,2],tags:{highway:'residential'}},
    {type:'way',id:10,nodes:[3,4],tags:{highway:'footway'}}]};
  const n=networkFromOSM(raw);
  const length=(a,b)=>n.edges.find(e=>e.from===a&&e.to===b).lengthM;
  assert.ok(Math.abs(length('osm-1','osm-2')-55799.47039326038)<1e-6,`60°N ${length('osm-1','osm-2')}`);
  assert.ok(Math.abs(length('osm-3','osm-4')-3088.8770693138513)<1e-6,`Manila ${length('osm-3','osm-4')}`);
});
