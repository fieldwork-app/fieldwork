/// <reference lib="webworker" />
/** The street engine, off the main thread.
 *
 *  Reading a province out of a 416 MB extract is twenty to thirty seconds of synchronous
 *  WebAssembly. On the main thread that is twenty to thirty seconds in which the page answers
 *  nothing, and Chrome offers to kill it: *"PBF file upload works, with a transient Wait or Kill
 *  page warning from Chrome"*, 2026-10-22. The work is unchanged; only where it runs is.
 *
 *  The extract crosses as a File, a reference to it on the device, and is read here a block at a time; only the part in
 *  the box is held (0.216, src/pbf-thin.ts). The graph comes back as two flat Float64Arrays, which are transferred.
 *  Nothing is structured-cloned object by object in either direction. */
import type {NetworkTravelMode} from './catchments.js';
import {thinExtract,sizeWords} from './pbf-thin.js';
import {buildInParts,EngineStopped,type Built} from './extract-parts.js';
import {buildWith} from './engine-build.js';


export interface ExtractRequestMessage {
  engineUrl:string;
  /** The extract where it sits: a File is a reference, and only the part in the box is ever read into memory. */
  file:Blob;
  bounds:[number,number,number,number];
  /** The study area itself: [lon,lat,...] with (NaN,NaN) between rings. */
  ring?:Float64Array;
  mode:NetworkTravelMode;
  everyNode?:boolean;
  walkSpeedKph?:number;
}
export interface ExtractReplyMessage {
  phase?:string;
  error?:string;
  nodes?:Float64Array;
  edges?:Float64Array;
  junctions?:number;
  /** How many parts the network was built in: 1 when the box was built whole. */
  parts?:number;
  /** Whether the chains were collapsed by Fieldwork's join rather than by the engine. */
  joinedHere?:boolean;
}

const say=(phase:string)=>(self as unknown as Worker).postMessage({phase} as ExtractReplyMessage);

self.onmessage=async(event:MessageEvent<ExtractRequestMessage>)=>{
  const request=event.data;
  try{
    const response=await fetch(request.engineUrl);
    if(!response.ok)throw new Error('The street engine could not be read from this build.');
    const module=await WebAssembly.compile(await response.arrayBuffer());

    const {bytes}=await thinExtract(request.file,{bounds:request.bounds,onPhase:say});
    say(`Building the street network from the ${sizeWords(bytes.length)} of it in the box…`);
    let built:Built&{parts:number;joinedHere:boolean};
    try{built=await buildInParts(bytes,request.bounds,!!request.everyNode,(b,every)=>buildWith(module,{...request,driving:request.mode==='driving'},b,every),say,{driving:request.mode==='driving'});}
    catch(error){
      if(error instanceof EngineStopped)throw new Error(`${error.message} Nothing was changed. A smaller study area, `
        +'or the other travel mode, may get through.');
      throw error;
    }
    if(built.junctions===0)throw new Error('The extract holds no streets of this kind inside the study area. '
      +'Check the area, the travel mode, and that the extract covers this part of the world.');
    const {nodes,edges,junctions,parts,joinedHere}=built;
    (self as unknown as Worker).postMessage({nodes,edges,junctions,parts,joinedHere} as ExtractReplyMessage,
      [nodes.buffer,edges.buffer]);
  }catch(error){
    (self as unknown as Worker).postMessage({error:error instanceof Error?error.message:String(error)} as ExtractReplyMessage);
  }
};
