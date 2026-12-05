import test from 'node:test';
import assert from 'node:assert/strict';
import {osmQuery,networkFromOSM,walkAdmits,MODE_FILTERS} from '../build/street-network.js';
import {MODE_RULES} from '../build/overture-network.js';

/* WALKING IS OSMNX'S `walk` FILTER, WHICHEVER WAY THE NETWORK COMES IN (2026-12-04). The extract is read by Graphways,
 * whose walk filter is OSMnx's: every highway but motor roads and the lifecycle and indoor values, and no area, no
 * foot=no, no private service road. Overpass and Overture kept a list of fifteen that left out trunk roads, cycleways,
 * bridleways and `road`, so one widget had two walking networks. Goma's general hospital reaches the town by its trunk
 * road: over the extract its 30-minute walk crossed the town, over Overture it stopped at a stub of two junctions. */

const box={type:'Polygon',coordinates:[[[29.2,-1.69],[29.23,-1.69],[29.23,-1.67],[29.2,-1.67],[29.2,-1.69]]]};
const node=(id,x)=>({type:'node',id,lat:-1.68,lon:29.21+x*1e-4});
const way=(id,a,b,tags)=>({type:'way',id,nodes:[a,b],tags});
const walked=(tags)=>{
  // A residential street beside it, so the network is never empty, which the parser refuses.
  const g=networkFromOSM({elements:[node(1,0),node(2,1),node(3,5),node(4,6),way(10,1,2,tags),way(11,3,4,{highway:'residential'})]},2000,'walking');
  return g.edges.some(e=>e.from==='osm-1'||e.to==='osm-1');
};

test('walking keeps what OSMnx walk keeps: trunk roads, their links, cycleways, bridleways, tracks and road', ()=>{
  for(const highway of ['trunk','trunk_link','cycleway','bridleway','track','road','residential','footway','service'])
    assert.ok(walked({highway}),`${highway} is walked`);
});

test('walking leaves out what OSMnx walk leaves out', ()=>{
  for(const highway of ['motorway','motorway_link','construction','proposed','corridor','platform','abandoned','elevator'])
    assert.ok(!walked({highway}),`${highway} is not walked`);
  assert.ok(!walked({highway:'pedestrian',area:'yes'}),'an area is not a street');
  assert.ok(!walked({highway:'service',service:'private'}),'a private service road');
  assert.ok(!walked({highway:'trunk',foot:'no'}),'a road closed to walkers');
});

test('one rule decides the request and the response', ()=>{
  assert.equal(walkAdmits('trunk'),true);
  assert.equal(walkAdmits('motorway'),false);
  const q=osmQuery(box,0,'walking').query;
  assert.match(q,/\["highway"!~"\^\(motor\.\*\|/,'the request excludes, as OSMnx does, rather than listing');
  assert.match(q,/\["area"!~"yes"\]/);
  assert.match(osmQuery(box,0,'driving').query,/\["highway"~"\^\(motorway\|/,'driving is still the drive list');
  assert.equal(MODE_FILTERS.walking.onewayTag,'oneway:foot');
});

test('Overture walking is every road class walking admits: all but motorway', ()=>{
  const walking=new Set(MODE_RULES.walking.classes);
  for(const c of ['trunk','cycleway','bridleway','unknown','track','footway','primary'])assert.ok(walking.has(c),c);
  assert.ok(!walking.has('motorway'));
});
