import test from 'node:test';
import assert from 'node:assert/strict';
import {costsWithin,nearestTargetCost} from '../build/network-search.js';

// THE KERNEL'S SEARCH AGAINST THE ONE IT REPLACED (2026-12-02, gis-kernel-4 in docs/audits/kernel-coverage-audit.md). The
// reference is the settled-set Dijkstra Fieldwork ran until that date, written out here: the next node is the cheapest
// not yet settled, found by scanning. Random networks of up to 400 junctions, one-way streets among them, budgets that
// cut through them, and a first leg already spent.
const reference=(adjacency,origin,budget,spent)=>{
  const costs=new Map([[origin,spent]]),settled=new Set();
  for(;;){let current,best=Infinity;for(const [id,c] of costs)if(!settled.has(id)&&c<best){current=id;best=c;}
    if(!current||best>budget)break;settled.add(current);
    for(const e of adjacency.get(current)||[]){const c=best+e.lengthM;if(c<(costs.get(e.to)??Infinity))costs.set(e.to,c);}}
  return new Map([...costs].filter(([,c])=>c<=budget));
};
let seed=20261202;const u=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32;
const network=n=>{const adjacency=new Map();const add=(a,b,l)=>{const list=adjacency.get(a)||[];list.push({to:b,lengthM:l});adjacency.set(a,list);};
  for(let i=0;i<n*2;i++){const a=`j${Math.floor(u()*n)}`,b=`j${Math.floor(u()*n)}`,l=Math.round(5+u()*300);add(a,b,l);if(u()<0.85)add(b,a,l);}
  return adjacency;};

test('every junction within the budget at the cost the old search gave, and none beyond it',()=>{
  let compared=0;
  for(const n of [5,40,400])for(let k=0;k<20;k++){
    const adjacency=network(n),origin=[...adjacency.keys()][0],budget=u()<0.2?Infinity:200+u()*2000,spent=u()<0.5?0:u()*150;
    const want=reference(adjacency,origin,budget,spent),got=costsWithin(adjacency,origin,budget,spent);
    assert.deepEqual([...got.keys()].sort(),[...want.keys()].sort(),`n ${n}, case ${k}: the same junctions`);
    for(const [id,c] of want){assert.ok(Math.abs(got.get(id)-c)<=1e-9*Math.max(1,c),`${id}: ${got.get(id)} against ${c}`);compared++;}
  }
  assert.ok(compared>2000,`${compared} junctions compared`);
  assert.deepEqual([...costsWithin(new Map(),'alone',100,150)],[],'a first leg past the budget reaches nothing');
  assert.deepEqual([...costsWithin(new Map(),'alone',100,20)],[['alone',20]],'a junction with no street is reached where it stands');
});

test('the nearest target by total, its last leg counted, as the old search found it',()=>{
  for(let k=0;k<40;k++){
    const adjacency=network(60),origin=[...adjacency.keys()][0],ids=[...new Set([...adjacency.keys()])];
    const targets=new Map(ids.filter(()=>u()<0.15).map(id=>[id,Math.round(u()*400)]));
    const budget=u()<0.3?Infinity:500+u()*2000;
    const all=reference(adjacency,origin,budget,0);
    let want=null;for(const [id,arrival] of targets){const c=all.get(id);if(c===undefined)continue;const t=c+arrival;
      if(t<=budget&&(!want||t<want.totalM))want={nodeId:id,networkM:c,arrivalM:arrival,totalM:t};}
    const got=nearestTargetCost(adjacency,origin,targets,budget);
    if(!want){assert.equal(got,null,`case ${k}`);continue;}
    assert.ok(got,`case ${k}: a target is reached`);
    assert.ok(Math.abs(got.totalM-want.totalM)<1e-9,`case ${k}: total ${got.totalM} against ${want.totalM}`);
  }
});
