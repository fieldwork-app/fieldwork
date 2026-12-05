import type {Network} from './catchments.js';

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
 *  Linear in the size of the graph; kept per network, so a redraw does not count again. Not yet checked against OSMnx
 *  in the validation lab. */
export interface NetworkMeasures {streets:number;streetLengthKm:number;junctions3:number;deadEnds:number;parts:number;largestPartShare:number}

const kept=new WeakMap<Network,NetworkMeasures>();

/** THE LARGEST CONNECTED PART, AS OSMNX KEEPS IT (0.216; the practitioner, 2026-12-05: "Follow OSMNx"). OSMnx builds a
 *  graph with `retain_all=False`, keeping only its largest weakly connected component, the one with the most nodes, and
 *  its `nearest_nodes` searches that graph. Here the network keeps every part, so it can be drawn as read, and a site is
 *  attached to the nearest junction of this part: the same junction OSMnx would give. The network is read as
 *  undirected, as a weak component is. Of two parts with as many junctions, the one holding the first junction listed.
 *  `junctionsWith` is the size of a junction's own part, for saying what a site passed over. Kept per network. */
export interface LargestPart {nodes:readonly Network['nodes'][number][];junctionsWith(id:string):number;holds(id:string):boolean}
const largestKept=new WeakMap<Network,LargestPart>();

export function largestPart(network:Network):LargestPart{
  const held=largestKept.get(network);if(held)return held;
  const {index,find}=unionStreets(network);
  const size=new Map<number,number>();
  for(let i=0;i<network.nodes.length;i++){const r=find(i);size.set(r,(size.get(r)??0)+1);}
  // The first root reaching the greatest size, walking the junctions in list order.
  let largest=-1,most=0;
  for(let i=0;i<network.nodes.length;i++){const r=find(i),n=size.get(r)!;if(n>most){most=n;largest=r;}}
  const root=(id:string)=>{const i=index.get(id);return i===undefined?-1:find(i);};
  const part:LargestPart={nodes:network.nodes.filter((_,i)=>find(i)===largest),
    junctionsWith:id=>size.get(root(id))??0,holds:id=>largest>=0&&root(id)===largest};
  largestKept.set(network,part);
  return part;
}

/** The streets, each undirected edge once, joined into parts. */
function unionStreets(network:Network){
  const index=new Map<string,number>();network.nodes.forEach((n,i)=>index.set(n.id,i));
  const n=network.nodes.length,count=new Uint32Array(n),parent=Int32Array.from({length:n},(_,i)=>i);
  const find=(x:number):number=>{while(parent[x]!==x){parent[x]=parent[parent[x]!]!;x=parent[x]!;}return x;};
  const streets=new Map<string,{a:number;b:number;lengthM:number}>();
  for(const e of network.edges){
    const a=index.get(e.from),b=index.get(e.to);if(a===undefined||b===undefined)continue;
    const [u,v]=a<=b?[a,b]:[b,a],key=`${u} ${v} ${e.lengthM.toFixed(3)}`;
    if(streets.has(key))continue;
    streets.set(key,{a:u,b:v,lengthM:e.lengthM});
    count[u]!++;count[v]!++;
    const ru=find(u),rv=find(v);if(ru!==rv)parent[ru]=rv;
  }
  return {index,find,streets,count,n};
}

export function networkMeasures(network:Network):NetworkMeasures{
  const held=kept.get(network);if(held)return held;
  const {find,streets,count,n}=unionStreets(network);
  let length=0;const partLength=new Map<number,number>();
  for(const s of streets.values()){length+=s.lengthM;const r=find(s.a);partLength.set(r,(partLength.get(r)??0)+s.lengthM);}
  let junctions3=0,deadEnds=0;const roots=new Set<number>();
  for(let i=0;i<n;i++){if(count[i]!>=3)junctions3++;else if(count[i]===1)deadEnds++;if(count[i])roots.add(find(i));}
  const largest=Math.max(0,...partLength.values());
  const measures={streets:streets.size,streetLengthKm:length/1000,junctions3,deadEnds,parts:roots.size,largestPartShare:length>0?largest/length:0};
  kept.set(network,measures);
  return measures;
}

/** The sentence the Result gives. The length is in the preview's caption beside it, so it is not said twice. */
export function measuresSentence(m:NetworkMeasures):string{
  return `${m.junctions3.toLocaleString('en')} junctions where three or more streets meet and ${m.deadEnds.toLocaleString('en')} dead `
    +`ends; ${(m.largestPartShare*100).toFixed(1)}% of the street length in its largest connected part, of ${m.parts.toLocaleString('en')}.`;
}
