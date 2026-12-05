import test from 'node:test';
import assert from 'node:assert/strict';
import {networkFromOverture,stretchRules,MODE_RULES,readBoxes} from '../build/overture-network.js';

/** OVERTURE'S ROADS AS A STREET NETWORK (0.215). The OpenStreetMap filters' rules, read off Overture's columns. */
const area={type:'Polygon',coordinates:[[[0,0],[0.02,0],[0.02,0.02],[0,0.02],[0,0]]]};
const road=(id,cls,coords,connectors,more={})=>({id,subtype:'road',class:cls,geometry:{type:'LineString',coordinates:coords},
  connectors:connectors.map(([c,at])=>({connector_id:c,at})),sources:[{dataset:'OpenStreetMap'}],...more});

test('a junction at each connector, one edge between consecutive connectors, its length along the line',()=>{
  // Three points along the equator, a connector at each end and one at the bend.
  const g=networkFromOverture([road('s1','residential',[[0.001,0.01],[0.006,0.01],[0.011,0.01]],[['a',0],['b',0.5],['c',1]])],area,'walking');
  assert.deepEqual(g.nodes.map(n=>n.id).sort(),['ovt-a','ovt-b','ovt-c']);
  assert.equal(g.edges.length,4,'two stretches, both ways');
  const ab=g.edges.find(e=>e.from==='ovt-a'&&e.to==='ovt-b');
  assert.ok(Math.abs(ab.lengthM-556.6)<1,`${ab.lengthM} m`);
  assert.deepEqual(g.nodes.find(n=>n.id==='ovt-b').coordinates,[0.006,0.01]);
  assert.deepEqual(g.datasets,{OpenStreetMap:1});
});

test('a connector is placed at the vertex nearest its share of the line, not between vertices',()=>{
  const g=networkFromOverture([road('s1','residential',[[0.001,0.01],[0.002,0.01],[0.009,0.01],[0.011,0.01]],[['a',0],['m',0.75],['z',1]])],area,'walking');
  assert.deepEqual(g.nodes.find(n=>n.id==='ovt-m').coordinates,[0.009,0.01]);
});

test('the classes are the OpenStreetMap filters\' own: walking keeps footways, driving keeps roads and Overture\'s unknown',()=>{
  const line=[[0.001,0.01],[0.005,0.01]],ends=[['a',0],['b',1]];
  const kept=(cls,mode)=>networkFromOverture([road('s',cls,line,ends)],area,mode).edges.length>0;
  assert.ok(kept('footway','walking'));assert.ok(!kept('footway','driving'));
  assert.ok(kept('primary','driving'));assert.ok(!kept('motorway','walking'));
  assert.ok(kept('unknown','driving'),'OSM\'s highway=road, which OSMnx keeps for driving');
  assert.ok(!kept('track','driving'));assert.ok(kept('track','walking'));
  assert.ok(kept('trunk','walking'),'OSMnx walk keeps trunk roads');assert.ok(kept('unknown','walking'));
  assert.ok(!networkFromOverture([road('s','residential',line,ends,{subtype:'rail'})],area,'walking').edges.length,'not a road');
  assert.ok(!MODE_RULES.walking.classes.some(c=>c.endsWith('_link')),'a link is a subclass in Overture');
});

test('a denial for the mode closes a stretch; a permission naming the mode opens one a general denial closed',()=>{
  const denied=[{access_type:'denied',when:{mode:['foot']}}];
  assert.equal(stretchRules(denied,'walking',0,1).open,false);
  assert.equal(stretchRules(denied,'driving',0,1).open,true);
  assert.equal(stretchRules([{access_type:'denied',when:{mode:['car']}}],'driving',0,1).open,false);
  assert.equal(stretchRules([{access_type:'denied',when:{}},{access_type:'allowed',when:{mode:['foot']}}],'walking',0,1).open,true);
  assert.equal(stretchRules([{access_type:'denied',when:{}}],'walking',0,1).open,false);
  assert.equal(stretchRules([{access_type:'allowed',when:{recognized:['as_private']}}],'walking',0,1).open,false,'private, as access=private');
  assert.equal(stretchRules([{access_type:'denied',when:{during:'Mo-Fr 07:00-19:00',mode:['motor_vehicle']}}],'driving',0,1).open,false,'conditional, as :conditional');
  assert.equal(stretchRules([{access_type:'denied',when:{mode:['hgv']}}],'driving',0,1).open,true,'a lorry\'s rule is not a car\'s');
});

test('a rule applies to the stretches it overlaps, and only those',()=>{
  const rules=[{access_type:'denied',when:{mode:['foot']},between:[0.6,1]}];
  assert.equal(stretchRules(rules,'walking',0,0.5).open,true);
  assert.equal(stretchRules(rules,'walking',0.5,1).open,false);
  const g=networkFromOverture([road('s','residential',[[0.001,0.01],[0.006,0.01],[0.011,0.01]],[['a',0],['b',0.5],['c',1]],{access_restrictions:rules})],area,'walking');
  assert.deepEqual([...new Set(g.edges.flatMap(e=>[e.from,e.to]))].sort(),['ovt-a','ovt-b']);
});

test('a one-way rule naming no mode binds a driver and not a walker; one naming foot binds a walker',()=>{
  const oneway=[{access_type:'denied',when:{heading:'backward'}}];
  assert.deepEqual(stretchRules(oneway,'driving',0,1),{open:true,forward:true,backward:false});
  assert.deepEqual(stretchRules(oneway,'walking',0,1),{open:true,forward:true,backward:true});
  assert.deepEqual(stretchRules([{access_type:'denied',when:{heading:'forward',mode:['foot']}}],'walking',0,1),{open:true,forward:false,backward:true});
  const g=networkFromOverture([road('s','residential',[[0.001,0.01],[0.005,0.01]],[['a',0],['b',1]],{access_restrictions:oneway})],area,'driving');
  assert.deepEqual(g.edges.map(e=>[e.from,e.to]),[['ovt-a','ovt-b']]);
});

test('a stretch under construction is left out',()=>{
  const g=networkFromOverture([road('s','residential',[[0.001,0.01],[0.006,0.01],[0.011,0.01]],[['a',0],['b',0.5],['c',1]],
    {road_flags:[{values:['is_under_construction'],between:[0.5,1]}]})],area,'walking');
  assert.equal(g.edges.length,2);
});

test('a stretch is kept where any point of it lies in the study area, and left out where none does',()=>{
  const g=networkFromOverture([
    road('in','residential',[[0.015,0.01],[0.03,0.01]],[['p',0],['q',1]]),
    road('out','residential',[[0.03,0.01],[0.04,0.01]],[['q',0],['r',1]])],area,'walking');
  assert.deepEqual(g.nodes.map(n=>n.id).sort(),['ovt-p','ovt-q']);
  assert.equal(g.segments,1);
});

test('the boxes read are the study area\'s extent and the margin, two either side of 180°',()=>{
  const [[w,s,e,n]]=readBoxes(area,1000);
  assert.ok(w<-0.008&&w>-0.01&&e>0.028&&n>0.028&&s<-0.008,`${[w,s,e,n]}`);
  const taveuni={type:'MultiPolygon',coordinates:[[[[179.8,-16.9],[180,-16.9],[180,-16.7],[179.8,-16.7],[179.8,-16.9]]],[[[-180,-16.9],[-179.9,-16.9],[-179.9,-16.7],[-180,-16.7],[-180,-16.9]]]]};
  assert.equal(readBoxes(taveuni,0).length,2);
});

/* GEMINI ON PR #21 (2026-12-05): two connectors placed at one vertex had no stretch between them, so the road broke
 * there: what reached the first could not go on past the second. They are one junction. */
test('two connectors placed at one vertex are one junction, and the road runs on through it',()=>{
  const line=[[0.001,0.01],[0.0035,0.01],[0.006,0.01],[0.0085,0.01],[0.011,0.01]];
  const g=networkFromOverture([road('s1','residential',line,[['a',0],['b',0.5],['c',0.52],['d',1]]),
    road('s2','residential',[[0.006,0.01],[0.006,0.015]],[['c',0],['e',1]])],area,'walking');
  const next=new Map();for(const e of g.edges){if(!next.has(e.from))next.set(e.from,[]);next.get(e.from).push(e.to);}
  const reached=new Set(['ovt-a']),queue=['ovt-a'];
  while(queue.length)for(const to of next.get(queue.shift())??[])if(!reached.has(to)){reached.add(to);queue.push(to);}
  assert.ok(reached.has('ovt-d'),`along the road past the shared vertex: ${[...reached]}`);
  assert.ok(reached.has('ovt-e'),'onto the side road at the shared vertex');
  assert.equal(g.nodes.filter(n=>n.coordinates[0]===0.006&&n.coordinates[1]===0.01).length,1,'one junction there');
  assert.ok(g.edges.every(e=>e.from!==e.to));
});
