import type {Network} from './catchments.js';
import {kernelHere} from './kernel-handle.js';

/** A STREET NETWORK'S OWN MEASURES, AS OSMNX DEFINES THEM (docs/research/street-network-analytics-2026-12-03.md; the
 *  practitioner, 2026-12-03: "We can use OSMNx as a guide to analytics").
 *
 *  A street is an undirected edge: the two directions of a two-way street are one street, and two streets joining the
 *  same junctions by different lengths are two. A junction's street count is the streets meeting it, a loop counting
 *  twice (OSMnx's `count_streets_per_node`).
 *
 *  - `streetLengthKm`: OSMnx's `street_length_total`, in km.
 *  - `junctions3`: OSMnx's `intersection_count(G, min_streets=3)`, junctions where three or more streets meet. Not the
 *    default of two, because sources differ in whether they keep a junction where two streets meet end to end: the
 *    extract collapses them, Overture keeps one at every connector. Three is the same count whichever is done.
 *  - `deadEnds`: junctions with one street.
 *  - `largestPartShare`: the share of the street length in the largest connected part, the network read as undirected.
 *
 *  Counted in the kernel (experiment 252), kept per network, so a redraw does not count again. Not yet checked against
 *  OSMnx in the validation lab. */
export interface NetworkMeasures {streets:number;streetLengthKm:number;junctions3:number;deadEnds:number;parts:number;largestPartShare:number}

/** THE LARGEST CONNECTED PART, AS OSMNX KEEPS IT (0.216; the practitioner, 2026-12-05: "Follow OSMNx"). OSMnx builds a
 *  graph with `retain_all=False`, keeping only its largest weakly connected component, the one with the most nodes, and
 *  its `nearest_nodes` searches that graph. Here the network keeps every part, so it can be drawn as read, and a site is
 *  attached to the nearest junction of this part: the same junction OSMnx would give. The network is read as
 *  undirected, as a weak component is. Of two parts with as many junctions, the one holding the first junction listed.
 *  `junctionsWith` is the size of a junction's own part, for saying what a site passed over. */
export interface LargestPart {nodes:readonly Network['nodes'][number][];junctionsWith(id:string):number;holds(id:string):boolean}

/** WHAT A NETWORK IS, by its content key (experiment 252, 2026-12-10). A network's data carries the key it is stored
 *  under (`dataRef`), and an edit that changes the data drops it, so the work below is done once per key and not again
 *  on the next run, which works on a fresh copy of the same network. A network without a key is kept per object. */
const keys=new WeakMap<Network,string>();
export function knowNetworkKey(network:Network,key:string|undefined){if(key)keys.set(network,key);}
export const networkKeyOf=(network:Network):string|undefined=>keys.get(network);
/** Work kept for the one network last asked about by key: holding more would hold every large network seen. */
export function keptByNetwork<T>(slot:string,network:Network,make:()=>T):T{
  const key=keys.get(network);
  const byObject=objectKept.get(network)?.get(slot);if(byObject!==undefined)return byObject as T;
  if(key&&lastKey?.key===key&&lastKey.slots.has(slot))return lastKey.slots.get(slot) as T;
  const made=make();
  if(key){if(lastKey?.key!==key)lastKey={key,slots:new Map()};lastKey.slots.set(slot,made);}
  // KEPT PER OBJECT TOO, keyed or not (PR #42 review): a run that turns from one network to another and back, as the DRC
  // example's three street sources do, finds its work on the object it still holds. Weakly held, it goes with the run.
  let m=objectKept.get(network);if(!m)objectKept.set(network,m=new Map());m.set(slot,made);
  return made;
}
let lastKey:{key:string;slots:Map<string,unknown>}|null=null;
/** How many times each piece of work was done, for the test that holds it to once per network. */
export const networkWork={checked:0,parts:0,prepared:0};
const objectKept=new WeakMap<Network,Map<string,unknown>>();

interface StreetParts {measures:NetworkMeasures;largest:LargestPart}
/** THE PARTS AND THE COUNTS, from the kernel (kernel/src/street_parts.rs, experiment 252). Until 2026-12-10 worked out
 *  here, each street keyed by text: 431 ms of the DRC example's run. */
function streetParts(network:Network):StreetParts{
  return keptByNetwork('parts',network,()=>{
    networkWork.parts++;
    const kernel=kernelHere(),n=network.nodes.length,index=new Map<string,number>();
    network.nodes.forEach((node,i)=>index.set(node.id,i));
    const e=network.edges.filter(x=>index.has(x.from)&&index.has(x.to));
    if(!kernel.street_parts_prepare(n,e.length))throw new Error('There is not enough memory for this street network.');
    const lengths=new Float64Array(kernel.memory.buffer,kernel.street_parts_ptr(0),e.length);
    const from=new Uint32Array(kernel.memory.buffer,kernel.street_parts_ptr(4),e.length);
    const to=new Uint32Array(kernel.memory.buffer,kernel.street_parts_ptr(5),e.length);
    e.forEach((x,k)=>{lengths[k]=x.lengthM;from[k]=index.get(x.from)!;to[k]=index.get(x.to)!;});
    if(!kernel.street_parts_measure())throw new Error('The street network names a junction it does not hold.');
    const m=Float64Array.from(new Float64Array(kernel.memory.buffer,kernel.street_parts_ptr(3),8));
    const size=Uint32Array.from(new Uint32Array(kernel.memory.buffer,kernel.street_parts_ptr(7),n));
    const inLargest=Uint8Array.from(new Uint8Array(kernel.memory.buffer,kernel.street_parts_ptr(9),n));
    const length=m[1]!;
    const measures:NetworkMeasures={streets:m[0]!,streetLengthKm:length/1000,junctions3:m[2]!,deadEnds:m[3]!,parts:m[4]!,
      largestPartShare:length>0?m[5]!/length:0};
    const largest:LargestPart={nodes:network.nodes.filter((_,i)=>inLargest[i]===1),
      junctionsWith:id=>{const i=index.get(id);return i===undefined?0:size[i]!;},
      holds:id=>{const i=index.get(id);return i!==undefined&&inLargest[i]===1;}};
    return {measures,largest};
  });
}
export const largestPart=(network:Network):LargestPart=>streetParts(network).largest;
export const networkMeasures=(network:Network):NetworkMeasures=>streetParts(network).measures;

/** The sentence the Result gives. The length is in the preview's caption beside it, so it is not said twice. */
export function measuresSentence(m:NetworkMeasures):string{
  return `${m.junctions3.toLocaleString('en')} junctions where three or more streets meet and ${m.deadEnds.toLocaleString('en')} dead `
    +`ends; ${(m.largestPartShare*100).toFixed(1)}% of the street length in its largest connected part, of ${m.parts.toLocaleString('en')}.`;
}
