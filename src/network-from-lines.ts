import type {LineLayer} from './types.js';
import type {Network} from './catchments.js';
import {geodesicMetres} from './earth.js';

/** A NETWORK FROM A LINE LAYER (experiment 243, 0.217). A river, a ferry crossing or a track drawn from what someone
 *  knows is a line, not a street, so it needs no travel mode. Each vertex is a junction and each segment a link, both
 *  ways. Lines join only where their vertices coincide, as published reaches do at their ends: no distance is chosen
 *  for lines to meet (experiment 243 asks who would choose one), so two lines that only come near stay apart. */
export function networkFromLines(layer:LineLayer,label:string):Network{
  const ids=new Map<string,string>(),nodes:Network['nodes']=[],edges:Network['edges']=[];
  const idOf=(c:[number,number])=>{const key=`${c[0]},${c[1]}`;let id=ids.get(key);
    if(!id){id=`v${ids.size+1}`;ids.set(key,id);nodes.push({id,coordinates:[c[0],c[1]]});}return id;};
  let lines=0;
  for(const feature of layer.features){
    const parts=feature.geometry.type==='LineString'?[feature.geometry.coordinates]:feature.geometry.coordinates;
    for(const part of parts){if(part.length<2)continue;lines++;
      for(let i=1;i<part.length;i++){const a=part[i-1]!,b=part[i]!,from=idOf(a),to=idOf(b);if(from===to)continue;
        const lengthM=geodesicMetres(a,b);
        edges.push({from,to,lengthM,geometry:[a,b]},{from:to,to:from,lengthM,geometry:[b,a]});}}}
  const features=layer.features.length;
  return {nodes,edges,source:`Built from the line layer "${label}": ${features.toLocaleString('en')} line${features===1?'':'s'}`
    +(lines!==features?` in ${lines.toLocaleString('en')} parts`:'')
    +`, ${nodes.length.toLocaleString('en')} junctions, joined where their vertices coincide.`};
}
