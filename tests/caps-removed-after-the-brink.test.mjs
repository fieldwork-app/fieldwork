import test from 'node:test';
import assert from 'node:assert/strict';
import {metric} from '../build/catchments.js';
import {snapToNetwork} from '../build/network-snap.js';
import {reachableNodes} from '../build/reachable-nodes.js';
import {validEdits} from '../build/cell-edits.js';

/** THREE CAPS REMOVED, AFTER THE BRINK WAS LOOKED FOR (0.213; the practitioner, 2026-12-03, "as you recommend").
 *  Snap to network refused past 100 sites, Reachable junctions past 10 origins, Data quality a log past 2,000 versions.
 *  None was a brink: 100,000 sites snap in 0.5 s, 10,000 origins ran in a Chromium tab in 41 s, a million versions replay
 *  in 139 ms ([the limits audit](../docs/audits/limits-outside-the-ledger.md)). Past each old number, the step now runs. */
const m=metric(30,'north'),o=m.forward([-0.2,51.45]),step=80,side=40;
const nodes=[],edges=[];
for(let r=0;r<side;r++)for(let c=0;c<side;c++){nodes.push({id:`n${r}_${c}`,coordinates:m.inverse([o[0]+c*step,o[1]+r*step])});
  if(c)edges.push({from:`n${r}_${c-1}`,to:`n${r}_${c}`,lengthM:step});if(r)edges.push({from:`n${r-1}_${c}`,to:`n${r}_${c}`,lengthM:step});}
const network={nodes,edges,source:'synthetic grid',limits:{maxNodes:2_000_000,maxEdges:5_000_000}};
const points=n=>({type:'FeatureCollection',features:Array.from({length:n},(_,i)=>({type:'Feature',id:`s${i}`,properties:{name:`S${i}`},
  geometry:{type:'Point',coordinates:m.inverse([o[0]+(i%side)*step+10,o[1]+Math.floor(i/side)%side*step+10])}}))});

test('Snap to network takes 101 sites',()=>{
  const out=snapToNetwork(points(101),network,{id:'s',type:'snap_to_network',x:0,y:0,params:{label:'Snap',zone:30,hemisphere:'north',maxSnapM:100}},'r','p');
  assert.equal(out.value.features.length,101);
});
test('Reachable junctions takes 11 origins',()=>{
  const out=reachableNodes(points(11),network,{id:'r',type:'reachable_nodes',x:0,y:0,params:{label:'Reach',minutes:2,speedMPerMin:75,direction:'outbound',travelMode:'walking',zone:30,hemisphere:'north',maxSnapM:100}},'r','p');
  assert.ok(out.value.features.length>11);
});
test('Data quality reads a log of 2,001 versions',()=>{
  const edits=Array.from({length:2001},(_,i)=>({version:i+1,record:`r${i}`,column:'c',from:null,to:'x',at:'2026-12-03T00:00:00Z'}));
  assert.equal(validEdits(edits),true);
});
