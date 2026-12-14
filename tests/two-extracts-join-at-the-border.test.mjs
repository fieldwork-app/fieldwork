import test from 'node:test';
import assert from 'node:assert/strict';
import {joinAndCollapse} from '../build/street-engine.js';

// The fixtures as the engine hands an extract back: [OSM id, lon, lat] per node, [from, to, length, driving seconds,
// posted metres, road class, seconds waiting at signals] per edge (seven since 0.229).
const flat=n=>{const at=new Map(n.nodes.map((x,i)=>[x.id,i]));
  return {nodes:Float64Array.from(n.nodes.flatMap(x=>[Number(x.id.slice(4)),...x.coordinates])),
    edges:Float64Array.from(n.edges.flatMap(e=>[at.get(e.from),at.get(e.to),e.lengthM,e.driveS??0,e.postedM??0,e.roadClass??-1,e.waitS??0]))};};
const back=g=>{const nodes=[];for(let i=0;i<g.nodes.length;i+=3)nodes.push({id:'osm-'+g.nodes[i],coordinates:[g.nodes[i+1],g.nodes[i+2]]});
  const edges=[];for(let i=0;i<g.edges.length;i+=7)edges.push({from:nodes[g.edges[i]].id,to:nodes[g.edges[i+1]].id,lengthM:g.edges[i+2],
    driveS:g.edges[i+3],postedM:g.edges[i+4],roadClass:g.edges[i+5],waitS:g.edges[i+6]});return {nodes,edges};};
const collapseChains=n=>back(joinAndCollapse([flat(n)]));

/* TWO EXTRACTS JOIN WHERE THEIR ROADS DO (0.215). A country's extract holds its roads and some of its neighbour's; a
 * study area across the border needs both files. Read with every node kept, the two share OpenStreetMap's node ids where
 * they overlap, so they join on them; read with chains collapsed, each file keeps the junctions its own roads make, and
 * over Juba to Ituri the two shared 503 junctions and did not connect. Chains are collapsed after joining. */
const two=(a,b,m)=>[{from:a,to:b,lengthM:m},{from:b,to:a,lengthM:m}];
const node=(id,x)=>({id:'osm-'+id,coordinates:[x,0]});
// The DRC's file: a road from a1 over the border to y. South Sudan's: the same road from x on, a junction at y.
const drc={nodes:[1,2,3,4].map(i=>node(i,i)),edges:[...two('osm-1','osm-2',10),...two('osm-2','osm-3',10),...two('osm-3','osm-4',10)],source:'DRC'};
const ssd={nodes:[3,4,5,6,7].map(i=>node(i,i)),edges:[...two('osm-3','osm-4',10),...two('osm-4','osm-5',10),...two('osm-5','osm-6',10),...two('osm-4','osm-7',5)],source:'SSD'};

test('the files join on shared nodes, a shared road once', ()=>{
  const j=back(joinAndCollapse([flat(drc),flat(ssd)]));
  assert.equal(j.edges.filter(e=>e.from==='osm-1'&&e.to==='osm-4').length,1,'3-4 is in both files and counted once');
});

test('chains between junctions collapse after joining, lengths kept', ()=>{
  const c=back(joinAndCollapse([flat(drc),flat(ssd)]));
  // Junctions: 1 and 6 and 7 (ends), 4 (three streets). 2, 3 and 5 are on chains.
  assert.deepEqual(c.nodes.map(n=>n.id).sort(),['osm-1','osm-4','osm-6','osm-7']);
  const len=(a,b)=>c.edges.find(e=>e.from===a&&e.to===b)?.lengthM;
  assert.equal(len('osm-1','osm-4'),30);assert.equal(len('osm-4','osm-1'),30);
  assert.equal(len('osm-4','osm-6'),20);assert.equal(len('osm-7','osm-4'),5);
});

test('a one-way chain stays one way, and a change of direction is a junction', ()=>{
  const n={nodes:[1,2,3,4].map(i=>node(i,i)),edges:[{from:'osm-1',to:'osm-2',lengthM:1},{from:'osm-2',to:'osm-3',lengthM:1},...two('osm-3','osm-4',1)],source:'x'};
  const c=collapseChains(n);
  assert.deepEqual(c.nodes.map(x=>x.id).sort(),['osm-1','osm-3','osm-4']);
  assert.ok(c.edges.some(e=>e.from==='osm-1'&&e.to==='osm-3'&&e.lengthM===2));
  assert.ok(!c.edges.some(e=>e.from==='osm-3'&&e.to==='osm-1'));
});

test('a ring of chain nodes keeps one junction', ()=>{
  const n={nodes:[1,2,3].map(i=>node(i,i)),edges:[...two('osm-1','osm-2',1),...two('osm-2','osm-3',1),...two('osm-3','osm-1',1)],source:'x'};
  const c=collapseChains(n);
  assert.equal(c.nodes.length,1);
  assert.equal(c.edges.reduce((t,e)=>t+e.lengthM,0),6);
});

/* TRAVEL TIME THROUGH THE JOIN (0.229, TODO item 1). A chain's driving seconds, posted metres and waits at signals are
 * summed as its length is, and it keeps its first edge's road class, as the engine's own collapse does. */
test('a collapsed chain adds up its seconds and posted metres and keeps its first road\'s class', ()=>{
  const e=(a,b,m,s,p,c,w=0)=>({from:'osm-'+a,to:'osm-'+b,lengthM:m,driveS:s,postedM:p,roadClass:c,waitS:w});
  const n={nodes:[1,2,3].map(i=>node(i,i)),edges:[e(1,2,100,6,100,2,2),e(2,1,100,4,100,2),e(2,3,300,26,0,4,2),e(3,2,300,24,0,4)],source:'x'};
  const c=collapseChains(n);
  const one=c.edges.find(x=>x.from==='osm-1'&&x.to==='osm-3');
  assert.deepEqual([one.lengthM,one.driveS,one.postedM,one.roadClass,one.waitS],[400,32,100,2,4]);
  const back=c.edges.find(x=>x.from==='osm-3'&&x.to==='osm-1');
  assert.deepEqual([back.lengthM,back.driveS,back.postedM,back.roadClass,back.waitS],[400,28,100,4,0]);
});

/* ONE SPEED RULE A SEGMENT THROUGH THE JOIN (0.229). Joined for driving, a chain node where the class, the speed or
 * whether it is posted changes stays a junction, as the engine keeps it; joined for walking, it collapses as before. */
test('joined for driving, a chain splits where the road class or the posted speed changes; for walking it does not',()=>{
  const e=(a,b,m,s,p,c)=>({from:'osm-'+a,to:'osm-'+b,lengthM:m,driveS:s,postedM:p,roadClass:c});
  const both=(a,b,m,s,p,c)=>[e(a,b,m,s,p,c),e(b,a,m,s,p,c)];
  const n={nodes:[1,2,3,4,5].map(i=>node(i,i)),edges:[...both(1,2,100,12,0,11),...both(2,3,100,100/(65/3.6),0,4),
    ...both(3,4,100,18,100,4),...both(4,5,100,18,100,4)],source:'x'};
  const ids=g=>g.nodes.map(x=>x.id).sort();
  assert.deepEqual(ids(back(joinAndCollapse([flat(n)],{driving:true}))),['osm-1','osm-2','osm-3','osm-5']);
  assert.deepEqual(ids(collapseChains(n)),['osm-1','osm-5']);
});
