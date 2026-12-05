/** THE REASONER, ASKED FROM THE PAGE: one worker, kept between calls so EYE loads once, and each reply routed to the call
 *  that asked by its id (the independent review of 2026-12-02, worker-9: one `onmessage`, reassigned by every call, let
 *  a second call take the first's reply). A reply that cannot be read fails the calls waiting rather than leaving them
 *  waiting (worker-8). */
import type {ReasonerQuad,ReasoningRequest,ReasoningResponse} from './worker-types.js';

export const REASONING_TIMEOUT_MS=45_000;
type Pending={resolve:(quads:ReasonerQuad[])=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>};

export function reasoner(make:()=>Worker):(input:string)=>Promise<ReasonerQuad[]>{
  let worker:Worker|null=null,seq=0;
  const pending=new Map<number,Pending>();
  // A stopped worker answers nobody: every call still waiting is told why.
  const stop=(error:Error)=>{worker?.terminate();worker=null;
    for(const p of pending.values()){clearTimeout(p.timer);p.reject(error);}pending.clear();};
  const start=()=>{
    const w=make();
    w.onmessage=({data}:MessageEvent<ReasoningResponse>)=>{
      const p=pending.get(data.id);if(!p)return;
      pending.delete(data.id);clearTimeout(p.timer);
      if('error' in data)p.reject(new Error(data.error));else p.resolve(data.quads);
    };
    // WHAT WENT WRONG, NOT A FILE (2026-11-28): an ErrorEvent with a message is the reasoner stopping mid-run; without
    // one, its script did not arrive.
    w.onerror=e=>stop(new Error(e.message?`The reasoner stopped with an error: ${e.message}`:'The reasoner did not load. Reload the page and run the workflow again.'));
    w.onmessageerror=()=>stop(new Error('The reasoner\'s answer could not be read. Run the workflow again.'));
    return w;
  };
  return input=>new Promise<ReasonerQuad[]>((resolve,reject)=>{
    if(!worker)worker=start();
    const id=++seq;
    const timer=setTimeout(()=>stop(new Error(`Reasoning exceeded ${REASONING_TIMEOUT_MS/1000} seconds. Reduce the dataset and try again.`)),REASONING_TIMEOUT_MS);
    pending.set(id,{resolve,reject,timer});
    worker.postMessage({id,input} satisfies ReasoningRequest);
  });
}
