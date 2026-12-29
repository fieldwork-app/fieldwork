import {isochrone} from './catchments.js';
import type {Network,Polygons} from './catchments.js';
import type {PointCollection,ParamsByType} from './types.js';
// NO BUDGET FOR THE WHOLE RUN (removed 2026-12-29, 0.238 item 13; the practitioner: "Yes"). It was 45 s, chosen, and
// with the corridor widened in the kernel it stopped a run near 500 sites (0.09 s a site in Chromium, 40,000 junctions,
// 15 minutes). A long isochrone now says how many sites it has done, and Stop ends it.
/** How long to wait for the worker's first message before concluding it never started. A worker
 *  that fails to load -- a missing build file, a syntax error in a chunk -- does not reliably fire
 *  `onerror`, and before this it showed up as a 45-second wait.
 *
 *  This is deliberately only a BOOT check. A worker reclaimed for memory part-way through also goes
 *  quiet, and a watchdog that kept running would have to tell that silence apart from a long
 *  synchronous computation, which from outside looks identical. An earlier draft of this file ran
 *  the watchdog throughout and would have killed a healthy ten-second isochrone after four
 *  seconds. Telling the two apart needs the search broken into steps: the blocker
 *  `isochrone-does-not-scale`. */
export const BOOT_MS=4_000;  // from creation to the worker's word that it loaded, before anything is copied to it
/** One disposable Worker per operation; failure never returns partial polygons. */
export function computeIsochrone(sites:PointCollection,network:Network,params:ParamsByType['isochrone'],
    signal?:AbortSignal,onProgress?:(done:number,total:number)=>void):Promise<Polygons>{
  // Inline where there is no Worker, a failure still a rejection (the independent review, worker-11).
  if(typeof Worker==='undefined')return new Promise(resolve=>resolve(isochrone(sites,network,params,onProgress)));
  return new Promise((resolve,reject)=>{
    // STOPPED WHEN NO LONGER WANTED (worker-6, 2026-12-04): the dialog's Preview asks again on every change of a setting,
    // and an answer for settings since changed is one nobody will read; its worker, and its copy of the network, go.
    if(signal?.aborted){reject(new DOMException('No longer wanted.','AbortError'));return;}
    const worker=new Worker('./build/catchment-worker.js');
    const size=`${network.nodes.length} junctions and ${network.edges.length} segments`;
    const finish=()=>{clearTimeout(boot);worker.terminate();};
    const boot=setTimeout(()=>{finish();reject(new Error(
      'The isochrone worker did not start, so nothing was computed. Reload the page; if it '
      +'persists, the offline cache may be incomplete.'));},BOOT_MS);
    worker.onmessage=({data}:MessageEvent<{value?:Polygons;error?:string;alive?:boolean;loaded?:boolean;done?:number;total?:number}>)=>{
      // The worker says it has loaded before the network is copied to it, so the copy is not counted as starting (worker-4).
      if(data.loaded||data.alive){clearTimeout(boot);if(data.done!==undefined&&data.total!==undefined)onProgress?.(data.done,data.total);return;}
      finish();
      if(data.error||!data.value)reject(new Error(data.error||'Missing catchment result.'));
      else resolve(data.value);
    };
    worker.onerror=()=>{finish();reject(new Error(`The isochrone worker failed on a network of ${size}.`));};
    worker.onmessageerror=()=>{finish();reject(new Error('The isochrone\'s answer could not be read. Run it again.'));};
    signal?.addEventListener('abort',()=>{finish();reject(new DOMException('No longer wanted.','AbortError'));},{once:true});
    worker.postMessage({sites,network,params});
  });
}
