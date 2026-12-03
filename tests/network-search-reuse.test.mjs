import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestNetworkNode} from '../build/catchments.js';
import {costsWithin,nearestTargetCost} from '../build/network-search.js';

/** THE NEAREST JUNCTION AND THE SEARCH, MADE FASTER WITHOUT CHANGING AN ANSWER (0.213, the brink trials): the nearest by
 *  grid cell gives what the full scan gave, ties to the junction listed first; a network searched from many origins is
 *  loaded once, and gives what loading it for each search gave. */
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const scan=(nodes,projected,origin)=>nodes.reduce((a,b)=>
  Math.hypot(...projected.get(a.id).map((v,i)=>v-origin[i]))<=Math.hypot(...projected.get(b.id).map((v,i)=>v-origin[i]))?a:b);

test('the nearest junction by grid is the full scan\'s, ties to the first listed, inside and outside the network',()=>{
  for(const layout of ['grid','scattered','clustered']){
    const nodes=[],projected=new Map();
    for(let i=0;i<3000;i++){
      const p=layout==='grid'?[(i%50)*80,Math.floor(i/50)*80]:layout==='scattered'?[rnd()*4000,rnd()*4000]
        :[(i%3)*5000+rnd()*30,rnd()*30];
      nodes.push({id:`n${i}`});projected.set(`n${i}`,p);
    }
    // The same place twice: a tie the scan settles by list order.
    projected.set('n2999',[...projected.get('n10')]);
    const origins=[...Array.from({length:1500},()=>[rnd()*6000-1000,rnd()*6000-1000]),
      [40,0],[40,40],[0,40],[-5000,-5000],[1e6,3],[...projected.get('n10')]];
    for(const origin of origins)
      assert.equal(nearestNetworkNode(nodes,projected,origin).node.id,scan(nodes,projected,origin).id,`${layout} at ${origin}`);
  }
});

const gridNetwork=(side,step,prefix='n')=>{const adjacency=new Map();
  const add=(a,b)=>{adjacency.set(a,[...(adjacency.get(a)??[]),{to:b,lengthM:step}]);adjacency.set(b,[...(adjacency.get(b)??[]),{to:a,lengthM:step}]);};
  for(let r=0;r<side;r++)for(let c=0;c<side;c++){if(c)add(`${prefix}${r}_${c-1}`,`${prefix}${r}_${c}`);if(r)add(`${prefix}${r-1}_${c}`,`${prefix}${r}_${c}`);}
  return adjacency;};
const copy=adjacency=>new Map([...adjacency].map(([k,v])=>[k,v.map(e=>({...e}))]));

test('a network searched from many origins gives what loading it for each search gave',()=>{
  const a=gridNetwork(40,80),b=gridNetwork(25,50,'m');
  const origins=['n0_0','n12_30','n39_39','n20_5'];
  for(const origin of origins){
    // Searched on the kept network, after another network was searched in between.
    costsWithin(b,'m3_3',400);
    const kept=costsWithin(a,origin,900,15);
    // Searched on a copy, which is loaded afresh.
    const fresh=costsWithin(copy(a),origin,900,15);
    assert.deepEqual([...kept].sort(),[...fresh].sort(),origin);
  }
  const targets=new Map([['n5_5',10],['n30_30',0]]);
  assert.deepEqual(nearestTargetCost(a,'n12_30',targets),nearestTargetCost(copy(a),'n12_30',targets));
  assert.deepEqual(nearestTargetCost(a,'n1_1',targets),nearestTargetCost(copy(a),'n1_1',targets));
});

/** A NETWORK WITH NO EXTENT: one junction, or every junction in one place, makes the cells tiny, and a site a kilometre
 *  off was a billion rings away; the search walked them and never ended. It starts at the grid now. */
test('a network of one junction, or of junctions in one place, answers at once for a site near or far',{timeout:5000},()=>{
  for(const count of [1,4]){
    const nodes=Array.from({length:count},(_,i)=>({id:`n${i}`})),projected=new Map(nodes.map(n=>[n.id,[500000,5700000]]));
    for(const origin of [[500000,5700000],[501000,5700000],[400000,5600000],[1e7,-1e7]])
      assert.equal(nearestNetworkNode(nodes,projected,origin).node.id,'n0');
  }
});
