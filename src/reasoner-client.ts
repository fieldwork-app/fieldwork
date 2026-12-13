/** THE REASONER, ASKED FROM THE PAGE: one worker, kept between calls so EYE loads once, and each reply routed to the call
 *  that asked by its id (the independent review of 2026-12-02, worker-9: one `onmessage`, reassigned by every call, let
 *  a second call take the first's reply). A reply that cannot be read fails the calls waiting rather than leaving them
 *  waiting (worker-8). */
import type {ReasonerQuad,ReasoningRequest,ReasoningResponse} from './worker-types.js';

// NO TIMEOUT (0.228, 2026-12-12): REASONING_TIMEOUT_MS (45 s) stopped the reasoner and asked for a smaller dataset; it
// came in with the review's fixes of 2026-12-04, with no decision behind it, and the practitioner removed it. The
// person running stops a long call, with `stop()`, offered while the reasoner is busy.
type Pending={resolve:(quads:ReasonerQuad[])=>void;reject:(error:Error)=>void};
export interface Reasoning{(input:string):Promise<ReasonerQuad[]>;stop():void}

/** `onBusy` is told when the first call starts waiting and when the last is answered or stopped. */
export function reasoner(make:()=>Worker,onBusy:(busy:boolean)=>void=()=>{}):Reasoning{
  let worker:Worker|null=null,seq=0;
  const pending=new Map<number,Pending>();
  const settle=(id:number)=>{pending.delete(id);if(!pending.size)onBusy(false);};
  // A stopped worker answers nobody: every call still waiting is told why.
  const stop=(error:Error)=>{worker?.terminate();worker=null;const was=pending.size;
    for(const p of pending.values())p.reject(error);pending.clear();if(was)onBusy(false);};
  const start=()=>{
    const w=make();
    w.onmessage=({data}:MessageEvent<ReasoningResponse>)=>{
      const p=pending.get(data.id);if(!p)return;
      settle(data.id);
      if('error' in data)p.reject(new Error(data.error));else p.resolve(data.quads);
    };
    // WHAT WENT WRONG, NOT A FILE (2026-11-28): an ErrorEvent with a message is the reasoner stopping mid-run; without
    // one, its script did not arrive.
    w.onerror=e=>stop(new Error(e.message?`The reasoner stopped with an error: ${e.message}`:'The reasoner did not load. Reload the page and run the workflow again.'));
    w.onmessageerror=()=>stop(new Error('The reasoner\'s answer could not be read. Run the workflow again.'));
    return w;
  };
  const ask=((input:string)=>new Promise<ReasonerQuad[]>((resolve,reject)=>{
    if(!worker)worker=start();
    const id=++seq;
    pending.set(id,{resolve,reject});if(pending.size===1)onBusy(true);
    worker.postMessage({id,input} satisfies ReasoningRequest);
  })) as Reasoning;
  ask.stop=()=>stop(new Error('Stopped before the reasoner answered. Run the workflow again to start it over.'));
  return ask;
}
