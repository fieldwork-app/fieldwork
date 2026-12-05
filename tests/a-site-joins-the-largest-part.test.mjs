import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* A SITE JOINS THE STREETS ON THE NETWORK'S LARGEST PART, AS OSMNX'S nearest_nodes DOES ON THE GRAPH IT KEEPS (0.216;
 * the practitioner, 2026-12-05: "Follow OSMNx"). Goma's general hospital, on foot for 30 minutes over Microsoft's road
 * detections: the nearest junction, 8 m away, was in a piece of two, and the catchment was a speck. From 2026-12-04 the
 * site was named On a detached part and still started there. Now every step that attaches a point to the streets
 * starts it on the largest part, the one with the most junctions, and says what it passed over. */
const SRC=process.env.FIELDWORK_SRC??'src';
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[`${SRC}/${entry}`],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const cm=await bundle('catchments.ts');

const at=(x,y)=>[29.2+x/111320,-1.68+y/110574];
// A street of ten junctions 60 m south of the site, and a stub of two 5 m from it.
const street=Array.from({length:10},(_,i)=>({id:'s'+i,coordinates:at(-90+i*20,-60)}));
const stub=[{id:'t0',coordinates:at(0,-5)},{id:'t1',coordinates:at(10,-5)}];
const both=(a,b,lengthM)=>[{from:a,to:b,lengthM},{from:b,to:a,lengthM}];
const network={source:'two pieces',travelMode:'walking',nodes:[...stub,...street],
  edges:[...street.slice(1).flatMap((n,i)=>both(street[i].id,n.id,20)),...both('t0','t1',10)]};
const hospital={type:'Feature',id:'hgr',properties:{name:'General hospital'},geometry:{type:'Point',coordinates:at(0,0)}};
const sites={type:'FeatureCollection',features:[hospital]};
const params={label:'walk',zone:35,hemisphere:'south',minutes:10,speedMPerMin:75,bufferM:5,maxSnapM:100,direction:'outbound'};

test('Isochrone starts a site beside a stub on the largest part, and says what it passed over',()=>{
  const r=cm.isochrone(sites,network,params);
  assert.equal(r.snaps[0].nodeId,'s4','the nearest junction of the street, 60 m off, not the stub 5 m off');
  assert.equal(r.passedOver.length,1);
  const [p]=r.passedOver;
  assert.equal(p.siteId,'hgr');assert.equal(p.junctions,2);
  assert.ok(Math.abs(p.nearestM-5)<0.5&&Math.abs(p.joinedM-60.8)<1,JSON.stringify(p));
  assert.match(r.notes[0],/General hospital \(61 m, past one at 5 m on a part of 2 junctions\)/);
  assert.deepEqual(cm.passedOverSites(r),r.passedOver);
  assert.equal(r.detached,undefined,'no site starts on a detached part');
});

test('with thresholds, what was passed over comes from the widest band',()=>{
  const r=cm.isochrone(sites,network,{...params,minutes:30,thresholds:[10,20,30]});
  assert.equal(r.passedOver.length,1);
});

test('a site whose nearest junction is on the largest part passes over nothing',()=>{
  const near={...sites,features:[{...hospital,geometry:{type:'Point',coordinates:at(0,-58)}}]};
  assert.equal(cm.isochrone(near,network,params).passedOver,undefined);
});

test('the largest part is the one with the most junctions, as OSMnx keeps it, not the longest',()=>{
  // Three junctions joined by 10 m streets, and two joined by 5 km: OSMnx keeps the three.
  const n={source:'x',nodes:[{id:'a',coordinates:at(0,0)},{id:'b',coordinates:at(5000,0)},
    {id:'c',coordinates:at(0,100)},{id:'d',coordinates:at(10,100)},{id:'e',coordinates:at(20,100)}],
    edges:[...both('a','b',5000),...both('c','d',10),...both('d','e',10)]};
  const j=cm.joinStreets(n,new Map(n.nodes.map(x=>[x.id,x.coordinates])),at(0,0));
  assert.ok(['c','d','e'].includes(j.node.id),j.node.id);
  assert.equal(j.passedOver.junctions,2);
});

test('Snap to street network, Reachable junctions and Measure distance join the same part',async()=>{
  const {snapToNetwork}=await bundle('network-snap.ts');
  const snapped=snapToNetwork(sites,network,{id:'s',type:'snap_to_network',x:0,y:0,params:{label:'snap',zone:35,hemisphere:'south',maxSnapM:100}},'r','p');
  assert.equal(snapped.value.features[0].properties.networkNodeId,'s4');
  assert.equal(snapped.value.passedOver.length,1);
  assert.match(snapped.receipt.facts,/fw:passedOverSiteCount 1/);
  const {reachableNodes}=await bundle('reachable-nodes.ts');
  const reached=reachableNodes(sites,network,{id:'n',type:'reachable_nodes',x:0,y:0,params:{label:'reach',minutes:10,speedMPerMin:75,
    direction:'outbound',travelMode:'walking',zone:35,hemisphere:'south',maxSnapM:100}},'r','p');
  assert.ok(reached.value.features.some(f=>f.properties.networkNodeId==='s0'||f.id?.includes?.('s0')||JSON.stringify(f).includes('"s0"')),'reaches along the street');
  assert.equal(reached.value.passedOver.length,1);
  const {nearestAlongStreets}=await bundle('street-routes.ts');
  const ward={type:'FeatureCollection',features:[{type:'Feature',id:'w',properties:{name:'Ward'},geometry:{type:'Point',coordinates:at(80,-60)}}]};
  const routed=nearestAlongStreets(sites,ward,network,{unit:'metres'});
  assert.equal(typeof routed.rows[0].distance,'number','the hospital reaches the ward along the street, not stuck on the stub');
  assert.deepEqual(routed.passedOver,{points:1,candidates:0});
});
