/** A BOX BUILT IN PARTS (0.216). The street engine holds the graph it builds in 4 GB, and walking over the border
 *  provinces' box (Haut-Uélé, Ituri, Western and Central Equatoria) needs more: 6.6 million road nodes, where about 5.9
 *  million fit (measured 2026-12-05, docs/audits/efficiency-and-effectiveness-gains.md). The practitioner, 2026-12-05:
 *  "For splitting the box, yes for 0.216".
 *
 *  The box is built whole first, so an area that fits is built as it always was. Only when the engine stops is it
 *  built again with every node kept, which takes less of the engine's memory than collapsing its chains does, and its
 *  chains are collapsed here; if that stops too, the box is halved along its longer side and each half built so, and
 *  a half that stops is halved again. No size is chosen for a part: the engine's own memory decides, as it did for the
 *  whole. Each part holds every road with a node in it, whole, so a road crossing from one part into the next is in both, and the parts are joined where they
 *  share OpenStreetMap nodes, as two countries' extracts are joined at a border (src/flat-join.ts). */
import {thinExtract,type Bounds} from './pbf-thin.js';
import {joinAndCollapse,type FlatGraph} from './flat-join.js';

/** The engine ran out while building: what a part can get past and a malformed file cannot. */
export class EngineStopped extends Error {}

export type Built=FlatGraph&{junctions:number};
/** One build by the engine, of the part of the extract in `bytes`, over the whole box. Throws EngineStopped when the
 *  engine runs out; any other error is the file's, and ends the read. */
export type Build=(bytes:Uint8Array,everyNode:boolean)=>Promise<Built>;

/** Halved along the longer side, measured on the ground rather than in degrees. */
export function halves([w,s,e,n]:Bounds):[Bounds,Bounds]{
  const wide=(e-w)*Math.cos((s+n)/2*Math.PI/180)>=n-s;
  if(wide){const m=(w+e)/2;return [[w,s,m,n],[m,s,e,n]];}
  const m=(s+n)/2;return [[w,s,e,m],[w,m,e,n]];
}

export async function buildInParts(whole:Uint8Array,bounds:Bounds,everyNode:boolean,build:Build,
  onPhase:(message:string)=>void=()=>{},{driving=false}:{driving?:boolean}={}):Promise<Built&{parts:number;joinedHere:boolean}>{
  try{return {...await build(whole,everyNode),parts:1,joinedHere:false};}
  catch(error){if(!(error instanceof EngineStopped))throw error;}
  const graphs:Built[]=[];
  // `built`: this part has already been tried with every node kept and stopped, so it is cut without trying it again.
  // That is the whole box when every node was asked for from the start (review of PR #22).
  const queue:{core:Bounds;above:number;built?:boolean}[]=[{core:bounds,above:Infinity,built:everyNode}];
  let tried=0;
  while(queue.length){
    const {core,above,built}=queue.shift()!;
    const part=await thinExtract(new Blob([whole as BlobPart]),{bounds,core});
    if(!part.read.ways||!part.read.extent)continue;
    // A part no smaller than the one it was cut from would be cut for ever: every node in it on one spot.
    if(part.read.nodes>=above)throw new EngineStopped('The street network is too large for the street engine even in parts.');
    if(!built){
      tried++;
      onPhase(tried===1&&!everyNode?'Too large to build at once: building it again with every node kept…'
        :`Too large to build at once: building it in parts, part ${tried}, ${part.read.nodes.toLocaleString('en')} road nodes…`);
      try{const g=await build(part.bytes,true);if(g.junctions>0)graphs.push(g);continue;}
      catch(error){if(!(error instanceof EngineStopped))throw error;}
    }
    // CUT WHERE ITS ROADS ARE (review of PR #22): the extent of the kept nodes inside the part, not the part's box, so a
    // part whose roads lie in one corner is not cut into a half holding them all and a half holding none.
    const [w,s_,e,n]=part.read.extent;
    if(w===e&&s_===n)throw new EngineStopped('The street network is too large for the street engine even in parts.');
    const [a,b]=halves(part.read.extent);queue.unshift({core:a,above:part.read.nodes},{core:b,above:part.read.nodes});
  }
  onPhase(graphs.length>1?`Joining ${graphs.length} parts where their roads meet…`:everyNode?'Joining…':'Collapsing the chains between junctions…');
  // joinedHere: the chains were collapsed by src/flat-join.ts, not by the engine, even when one part held the whole box:
  // over the border provinces the engine built walking with every node kept where it could not collapse it. With every
  // node asked for, nothing is collapsed here, so nothing is said to be.
  return {...joinAndCollapse(graphs,{collapse:!everyNode,driving}),parts:graphs.length,joinedHere:!everyNode};
}
