/** SAVE THE NETWORK TO THIS DEVICE (0.216). The practitioner, 2026-12-05, reading Overture roads over the border
 *  provinces: "is it possible to save the extract to computer to save time and reuse the extract everytime?" A network
 *  read once is written to a file, which "A GraphML or JSON file" reads back with its sources and licence, in any
 *  workflow, without reading the source again.
 *
 *  The file says what it is and the ceiling the network was accepted under first, so a reader can take both from its
 *  head before reading the rest: a network admitted when it was read is admitted when it is read back. */
import {graphLimits,NETWORK_NODE_LIMIT,BYTES_PER_NODE,type Network} from './catchments.js';

export const NETWORK_FILE_SCHEMA='fieldwork/network/1';

export function networkFileText(network:Network):string{
  const body=JSON.stringify({source:network.source,
    ...(network.provenance?{provenance:network.provenance}:{}),nodes:network.nodes,edges:network.edges}).slice(1);
  // THE CEILING ADMITS THE FILE (review of PR #22): reading a file back checks its bytes against BYTES_PER_NODE times
  // the ceiling, so a network with long ids or drawn streets is saved under one its own size fits.
  let limits=network.limits??graphLimits(Math.max(NETWORK_NODE_LIMIT,network.nodes.length));
  for(;;){
    const text=`{"schema":${JSON.stringify(NETWORK_FILE_SCHEMA)},"limits":${JSON.stringify(limits)},${body}`;
    const needed=Math.ceil(new TextEncoder().encode(text).length/BYTES_PER_NODE);
    if(limits.maxNodes>=needed)return text;
    limits=graphLimits(needed);
  }
}

/** The ceiling a saved network was accepted under, from the head of the file; undefined for any other file. */
export function savedCeiling(head:string):number|undefined{
  const match=/^\{"schema":"fieldwork\/network\/1","limits":\{"maxNodes":(\d+)/.exec(head);
  return match?Number(match[1]):undefined;
}

/** A name that says which network: the step, the travel mode, the day it was saved. */
export function networkFileName(label:string,network:Network):string{
  const mode=typeof network.provenance?.travelMode==='string'?network.provenance.travelMode:'';
  const slug=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return [slug(label)||'street-network',mode,new Date().toISOString().slice(0,10)].filter(Boolean).join('-')+'.json';
}

export function saveNetworkFile(label:string,network:Network):void{
  const url=URL.createObjectURL(new Blob([networkFileText(network)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=networkFileName(label,network);link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
