import test from 'node:test';
import assert from 'node:assert/strict';
import {networkMeasures,largestPart} from '../build/network-measures.js';

/** THE KERNEL AGAINST THE TYPESCRIPT IT REPLACED (experiment 252, 2026-12-10). The parts and OSMnx's counts were worked
 *  out in src/network-measures.ts until this date; that code is kept here, unchanged, as the reference, and the kernel
 *  must give the same answers on random networks with loops, duplicates, both directions and junctions alone. Agreeing
 *  with it means the two implementations match, not that either matches OSMnx. */
function unionStreets(network){
  const index=new Map();network.nodes.forEach((n,i)=>index.set(n.id,i));
  const n=network.nodes.length,count=new Uint32Array(n),parent=Int32Array.from({length:n},(_,i)=>i);
  const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;};
  const streets=new Map();
  for(const e of network.edges){
    const a=index.get(e.from),b=index.get(e.to);if(a===undefined||b===undefined)continue;
    const [u,v]=a<=b?[a,b]:[b,a],key=`${u} ${v} ${e.lengthM.toFixed(3)}`;
    if(streets.has(key))continue;
    streets.set(key,{a:u,b:v,lengthM:e.lengthM});
    count[u]++;count[v]++;
    const ru=find(u),rv=find(v);if(ru!==rv)parent[ru]=rv;
  }
  return {index,find,streets,count,n};
}
function referenceLargest(network){
  const {index,find}=unionStreets(network);
  const size=new Map();
  for(let i=0;i<network.nodes.length;i++){const r=find(i);size.set(r,(size.get(r)??0)+1);}
  let largest=-1,most=0;
  for(let i=0;i<network.nodes.length;i++){const r=find(i),n=size.get(r);if(n>most){most=n;largest=r;}}
  const root=id=>{const i=index.get(id);return i===undefined?-1:find(i);};
  return {nodes:network.nodes.filter((_,i)=>find(i)===largest),junctionsWith:id=>size.get(root(id))??0,holds:id=>largest>=0&&root(id)===largest};
}
function referenceMeasures(network){
  const {find,streets,count,n}=unionStreets(network);
  let length=0;const partLength=new Map();
  for(const s of streets.values()){length+=s.lengthM;const r=find(s.a);partLength.set(r,(partLength.get(r)??0)+s.lengthM);}
  let junctions3=0,deadEnds=0;const roots=new Set();
  for(let i=0;i<n;i++){if(count[i]>=3)junctions3++;else if(count[i]===1)deadEnds++;if(count[i])roots.add(find(i));}
  // THE LARGEST PART IS THE ONE WITH THE MOST JUNCTIONS, the first listed of two as large, and its length that part's (the
  // practitioner, 2026-12-11). Before, the longest part's length was taken, which could be another part's.
  const size=new Map();for(let i=0;i<n;i++){const r=find(i);size.set(r,(size.get(r)??0)+1);}
  let most=0,root=-1;for(let i=0;i<n;i++){const s=size.get(find(i));if(s>most){most=s;root=find(i);}}
  const largest=partLength.get(root)??0;
  return {streets:streets.size,streetLengthKm:length/1000,junctions3,deadEnds,parts:roots.size,largestPartShare:length>0?largest/length:0};
}
// SplitMix-like, so a failure can be run again from its seed.
const generator=seed=>()=>{seed=(seed+0x9e3779b9)|0;let t=Math.imul(seed^seed>>>16,0x21f0aaad);t=Math.imul(t^t>>>15,0x735a2d97);return ((t^t>>>15)>>>0)/4294967296;};
function randomNetwork(seed){
  const r=generator(seed),n=1+Math.floor(r()*40),ids=Array.from({length:n},(_,i)=>`j${i}`);
  // Junctions listed in a shuffled order, so the first listed is not always the lowest numbered.
  for(let i=n-1;i>0;i--){const k=Math.floor(r()*(i+1));[ids[i],ids[k]]=[ids[k],ids[i]];}
  const edges=[],m=Math.floor(r()*n*1.5);
  for(let k=0;k<m;k++){
    const a=ids[Math.floor(r()*n)],b=r()<0.05?a:ids[Math.floor(r()*n)],len=Math.round(1+r()*500*1000)/1000;
    edges.push({from:a,to:b,lengthM:len});
    if(r()<0.4)edges.push({from:b,to:a,lengthM:len});         // the other direction of a two-way street
    if(r()<0.1)edges.push({from:a,to:b,lengthM:len+1});       // a second street between the same two
    if(r()<0.05)edges.push({from:a,to:b,lengthM:len});        // the same street listed twice
  }
  return {nodes:ids.map(id=>({id,coordinates:[0,0]})),edges,source:'test'};
}

test('the kernel counts as the TypeScript did, on 400 random networks',()=>{
  for(let seed=1;seed<=400;seed++){
    const net=randomNetwork(seed),got=networkMeasures(net),want=referenceMeasures(net);
    for(const k of ['streets','junctions3','deadEnds','parts'])assert.equal(got[k],want[k],`seed ${seed}: ${k}`);
    for(const k of ['streetLengthKm','largestPartShare'])assert.ok(Math.abs(got[k]-want[k])<=1e-9*Math.max(1,want[k]),`seed ${seed}: ${k} ${got[k]} against ${want[k]}`);
    const lp=largestPart(net),ref=referenceLargest(net);
    assert.deepEqual(lp.nodes.map(n=>n.id),ref.nodes.map(n=>n.id),`seed ${seed}: the largest part`);
    for(const {id} of net.nodes){
      assert.equal(lp.holds(id),ref.holds(id),`seed ${seed}: ${id} in the largest part`);
      assert.equal(lp.junctionsWith(id),ref.junctionsWith(id),`seed ${seed}: ${id}'s part size`);
    }
  }
});
