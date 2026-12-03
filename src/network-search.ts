/** THE CHEAPEST WAY OVER A STREET NETWORK, asked of the kernel (kernel/src/network.rs, 2026-12-02; gis-kernel-4 in
 *  docs/audits/kernel-coverage-audit.md). Reachable junctions, the isochrone and the walkthrough all ask it here. Through
 *  kernel-handle.ts, since the isochrone runs in a worker. */
import {kernelHere} from './kernel-handle.js';

/** THE NETWORK AS THE KERNEL READS IT: each node numbered, each arc's from, to and length. */
function onNetwork(adjacency:Map<string,{to:string;lengthM:number}[]>,originId:string){
  const index=new Map<string,number>(),ids:string[]=[];
  const number=(id:string)=>{let i=index.get(id);if(i===undefined){i=ids.length;index.set(id,i);ids.push(id);}return i;};
  number(originId);
  const from:number[]=[],to:number[]=[],lengths:number[]=[];
  for(const [id,list] of adjacency){const a=number(id);for(const e of list){from.push(a);to.push(number(e.to));lengths.push(e.lengthM);}}
  const kernel=kernelHere();
  if(!kernel.network_prepare(ids.length,from.length))throw new Error('There is not enough memory for this street network.');
  new Float64Array(kernel.memory.buffer,kernel.network_ptr(0),lengths.length).set(lengths);
  new Uint32Array(kernel.memory.buffer,kernel.network_ptr(4),from.length).set(from);
  new Uint32Array(kernel.memory.buffer,kernel.network_ptr(5),to.length).set(to);
  return {kernel,ids,index};
}

/** Cheapest cost to every node within the budget, by Dijkstra over edge lengths in the kernel (kernel/src/network.rs,
 *  since 2026-12-02; gis-kernel-4: until then a settled-set search here that found each next node by scanning every
 *  node found so far). A node is settled once, at its least cost, and the search stops at the first unsettled node past
 *  the budget, so nothing beyond it is explored. The isochrone and the walkthrough ask the same. */
export function costsWithin(
  adjacency:Map<string,{to:string;lengthM:number}[]>, originId:string, budgetM:number,
  spentM=0,
):Map<string,number>{
  const {kernel,ids}=onNetwork(adjacency,originId);
  if((kernel.network_within(0,spentM,budgetM)>>>0)===4294967295)throw new Error('The street network names a junction it does not hold.');
  const costs=new Float64Array(kernel.memory.buffer,kernel.network_ptr(1),ids.length);
  const out=new Map<string,number>();
  costs.forEach((c,i)=>{if(Number.isFinite(c))out.set(ids[i]!,c);});
  return out;
}

/** Cheapest cost from one origin to the nearest of several targets, by the kernel's search, stopping once every node
 *  not yet settled already costs more by network than the best total found.
 *
 *  `costsWithin` answers reachability -- everything within a budget -- which is what `isochrone`
 *  and `reachable_nodes` need and is the wrong shape for "how far from here to there". Experiment
 *  74 recorded that gap in the palette; experiment 123 records why the answer has three legs rather than one.
 *
 *  `spentM` is the first leg -- the walk from the origin to where it joins the network -- and `arrivalM` per target is
 *  the last leg. Both are added to the network cost, because a distance that ignores them understates every absolute
 *  claim: measured over the 1854 Soho data the two off-network legs are 21.0% of the straight-line distance to the
 *  Broad Street pump. A target that settles first is cheapest BY NETWORK cost, and its arrival leg can still make
 *  another target's total smaller; returning the first to settle was this function's first bug.
 *
 *  `budgetM` still applies, so a target further than the budget is not reached rather than being
 *  reported at a cost nobody asked for. Returns `null` when no target is reachable, which the
 *  caller must say rather than render as a large number. */
export function nearestTargetCost(
  adjacency:Map<string,{to:string;lengthM:number}[]>, originId:string,
  targets:ReadonlyMap<string,number>, budgetM=Infinity, spentM=0,
):{nodeId:string;networkM:number;arrivalM:number;totalM:number}|null{
  if(!targets.size)return null;
  const {kernel,ids,index}=onNetwork(adjacency,originId);
  const arrivals=new Float64Array(kernel.memory.buffer,kernel.network_ptr(2),ids.length).fill(NaN);
  for(const [id,arrival] of targets){const i=index.get(id);if(i!==undefined)arrivals[i]=arrival;}
  const node=kernel.network_nearest(0,spentM,budgetM);
  if(node===-2)throw new Error('The street network names a junction it does not hold.');
  if(node<0)return null;
  const nodeId=ids[node]!,networkM=kernel.network_nearest_cost(0);
  return {nodeId,networkM,arrivalM:targets.get(nodeId)!,totalM:kernel.network_nearest_cost(1)};
}

