/** One build by the street engine, as the worker runs it (0.216): moved out of src/street-engine-worker.ts so the unit
 *  tests run this code and not a copy of it. */
import {EngineStopped,type Built} from './extract-parts.js';

interface Engine {
  memory:WebAssembly.Memory;
  alloc(length:number):number;
  set_bbox(west:number,south:number,east:number,north:number):void;
  set_polygon(pointer:number,values:number):void;
  set_two_pass(on:number):void;
  set_retain_all(on:number):void;
  set_walk_speed_kph(kph:number):void;
  install_panic_hook():void;
  graph_from_pbf(pointer:number,length:number,drive:number):number;
  export_nodes():number; node_values():number;
  export_edges():number; edge_values():number;
  drop_graph():void; drop_buffers():void;
  panic_ptr():number; panic_len():number;
}

export interface BuildRequest {bounds:readonly [number,number,number,number];ring?:Float64Array;driving:boolean;walkSpeedKph?:number}
const address=(value:number):number=>value>>>0;

/** ONE BUILD, in an engine of its own. An engine that ran out of memory is left behind rather than reused: what it held
 *  when it stopped is not known. Compiled once, instantiated per build (0.216). */
export async function buildWith(module:WebAssembly.Module,request:BuildRequest,bytes:Uint8Array,everyNode:boolean):Promise<Built>{
  const instance=await WebAssembly.instantiate(module,{});
  const engine=instance.exports as unknown as Engine;
  engine.install_panic_hook();
  const stopped=(error:unknown)=>{
    const message=(()=>{try{
      return new TextDecoder().decode(new Uint8Array(engine.memory.buffer,
        address(engine.panic_ptr()),address(engine.panic_len())));
    }catch{return '';}})();
    return new EngineStopped(`The street engine stopped while reading this extract${
      message?`: ${message.split('\n').pop()}`:error instanceof Error&&error.message?`: ${error.message}`:''}.`);
  };
  let junctions=0;
  try{
    const pointer=address(engine.alloc(bytes.length));
    new Uint8Array(engine.memory.buffer,pointer,bytes.length).set(bytes);
    const [west,south,east,north]=request.bounds;
    engine.set_bbox(west,south,east,north);
    // THE AREA, not the box around it. The box is kept because it rejects most of a country in two
    // comparisons; the ring decides the rest.
    if(request.ring?.length){
      const ringPointer=address(engine.alloc(request.ring.length*8));
      new Float64Array(engine.memory.buffer,ringPointer,request.ring.length).set(request.ring);
      engine.set_polygon(ringPointer,request.ring.length);
    }else engine.set_polygon(0,0);
    engine.set_two_pass(1);
    engine.set_retain_all(everyNode?1:0);
    if(request.walkSpeedKph)engine.set_walk_speed_kph(request.walkSpeedKph);
    junctions=engine.graph_from_pbf(pointer,bytes.length,request.driving?1:0);
  }catch(error){throw stopped(error);}
  if(junctions<0)throw new Error('That file could not be read as an OpenStreetMap extract (.osm.pbf), so nothing was changed.');
  if(junctions===0)return {nodes:new Float64Array(0),edges:new Float64Array(0),junctions:0};
  try{
    // EXPORTED FIRST, THEN READ: exporting can grow the engine's memory, which detaches a view onto it taken before.
    // Read in the other order, every part of a box built in parts failed, and was taken for the engine running out.
    const nodeAt=address(engine.export_nodes()),nodeCount=address(engine.node_values());
    const nodes=new Float64Array(engine.memory.buffer,nodeAt,nodeCount).slice();
    const edgeAt=address(engine.export_edges()),edgeCount=address(engine.edge_values());
    const edges=new Float64Array(engine.memory.buffer,edgeAt,edgeCount).slice();
    engine.drop_graph();engine.drop_buffers();
    return {nodes,edges,junctions};
  }catch(error){throw stopped(error);}
}

