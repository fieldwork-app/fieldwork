import {isochrone} from './catchments.js';
import type {Network} from './catchments.js';
import type {PointCollection,ParamsByType} from './types.js';
const scope=self as unknown as DedicatedWorkerGlobalScope;
// LOADED, SAID BEFORE ANYTHING IS COPIED (the independent review, worker-4): the executor's start check ended at the first
// word, which came only once the network had been copied here, 4.4 s at a million junctions.
scope.postMessage({loaded:true});
scope.onmessage=({data}:MessageEvent<{sites:PointCollection;network:Network;params:ParamsByType['isochrone']}>)=>{
  // Posted before any work, so the executor can tell a worker that never loaded from one that is
  // busy. A timer would be useless here: the computation is synchronous, so setInterval inside this
  // worker cannot fire until the work is already over.
  scope.postMessage({alive:true});
  try{
    scope.postMessage({value:isochrone(data.sites,data.network,data.params,
      (done,total)=>scope.postMessage({alive:true,done,total}))});
  }catch(error){scope.postMessage({error:error instanceof Error?error.message:'Isochrone computation failed.'});}
};
