/** EACH WORKFLOW'S LAST RUN, KEPT ON THIS DEVICE (0.213; the practitioner's choice of 2026-12-03, "Keep last results").
 *
 *  Reloading the open-access example ran it again: about sixteen seconds of computing and a tab Chrome called unresponsive,
 *  to show results the page had already shown. A run is now kept, by workflow, in its own device database, and shown again
 *  when the same workflow is opened on the same build. It is run again only when something changed or Run is pressed.
 *
 *  WHAT "THE SAME WORKFLOW" MEANS. Every step's settings and every connection, with data named by digest -- the form the
 *  workspace store keeps, so two loads of an unchanged workflow agree and any edit disagrees. A data file is named by the
 *  digest of what it holds, so new data under an old name cannot match.
 *
 *  WHAT "THE SAME BUILD" MEANS. A run is the code's answer as much as the data's; a kept run from another build is dropped
 *  and the workflow runs, as the write-up drops notes machined by another build.
 *
 *  Why this is not `localStorage`, which `write-up.ts` gave as the reason runs were never kept: a run holds geometry,
 *  tables and rasters, and the device database holds what the browser allows (storage-is-settled). Writing is best
 *  effort -- a refusal costs a re-run on the next reload, never the run that just finished. */
import {openLocalDatabase} from './local-database.js';
import {dehydrateWorkflow,hydrateWorkflow,payloadsOf} from './project.js';
import type {Workflow} from './types.js';
import type {WorkflowRun} from './results.js';

const DB='fieldwork-runs',STORE='runs';

export interface KeptRun {fingerprint:string; build:string|undefined; at:string; run:WorkflowRun; workflow:Workflow}
/** What is stored under the workflow's key: the run with its large parts replaced by markers, each part a record of its own. */
interface Manifest {fingerprint:string; build:string|undefined; at:string; workflow:Workflow; skeleton:unknown; parts:number}

/** THE WORKFLOW A RUN IS KEPT WITH IS ITS REFERENCES, NOT ITS DATA (2026-12-10). It was the whole workflow, so whether a
 *  kept run still applied was decided by reading it all back: the DRC street-networks example's 119 MB network, 1.6 s,
 *  and a run kept wrote it again. A run is shown only when the fingerprint matches, and then the data under each
 *  reference is the open workflow's own, so it is filled from there: the settings, labels and connections are the
 *  run's own copy, and the large data is shared with the open workflow, by the same digests. */
const withDataOf=(stored:Workflow,open:Workflow):Workflow=>
  hydrateWorkflow(stored,Object.fromEntries(open.nodes.flatMap(n=>payloadsOf(n.params as unknown as Record<string,unknown>)))) as Workflow;

/** A workflow as it is compared: data by reference, so the comparison never reads a payload, and where a step sits on
 *  the canvas left out, since moving one changes no result. */
export const runFingerprint=(w:Workflow):string=>{
  const held=dehydrateWorkflow(w,()=>true);
  return JSON.stringify({...held,nodes:held.nodes.map(({x:_x,y:_y,...node})=>node)});
};

/** A RUN IS KEPT IN PARTS, because Chromium refuses one stored value over 133,169,152 bytes, and the open-access example's
 *  run serialized to 409,148,035 (measured 2026-12-03: the map's polygons, the source tables, the literature). Each value
 *  two levels inside the run -- an output's polygons, a step's table, a table's columns -- is a record of its own, and an
 *  object two places share is stored once and shared again when read back. A single part past the ceiling is refused
 *  as before, and that workflow runs again on reload. */
const PART='\u0000part';
const plain=(v:unknown):v is Record<string,unknown>|unknown[]=>
  Array.isArray(v)||(v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype);
export function splitRun(whole:WorkflowRun):{skeleton:unknown;parts:unknown[]}{
  // THE CONTOUR PREVIEW'S RASTER IS NOT KEPT (Gemini's review of PR #51, 2026-12-14): it shares its cells with a Map's
  // raster, and kept as a part of its own those cells were written twice. After a reload the preview asks for a run.
  const {contourRasters:_preview,...run}=whole as WorkflowRun&{contourRasters?:unknown};
  const parts:unknown[]=[],seen=new Map<object,number>();
  const place=(v:unknown):unknown=>{
    if(v===null||typeof v!=='object')return v;
    let at=seen.get(v);
    if(at===undefined){at=parts.length;parts.push(v);seen.set(v,at);}
    return {[PART]:at};
  };
  const walk=(v:unknown,depth:number):unknown=>{
    if(!plain(v))return depth>=3?place(v):v;
    if(depth>=3)return place(v);
    return Array.isArray(v)?v.map(item=>walk(item,depth+1))
      :Object.fromEntries(Object.entries(v).map(([k,item])=>[k,walk(item,depth+1)]));
  };
  return {skeleton:walk(run,0),parts};
}
export function joinRun(skeleton:unknown,parts:readonly unknown[]):WorkflowRun{
  const walk=(v:unknown):unknown=>{
    if(!plain(v))return v;
    if(!Array.isArray(v)&&Object.hasOwn(v,PART))return parts[(v as Record<string,number>)[PART]];
    return Array.isArray(v)?v.map(walk):Object.fromEntries(Object.entries(v).map(([k,item])=>[k,walk(item)]));
  };
  return walk(skeleton) as WorkflowRun;
}
const partKey=(key:string,i:number)=>`${key}\u0000${i}`;
const partsOf=(key:string)=>IDBKeyRange.bound(`${key}\u0000`,`${key}\u0001`,false,true);

let opened:Promise<IDBDatabase|null>|null=null;
const database=()=>opened??=openLocalDatabase(DB,STORE).catch(()=>null);

const request=<T>(req:IDBRequest<T>):Promise<T>=>new Promise((resolve,reject)=>{
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
const committed=(tx:IDBTransaction):Promise<void>=>new Promise((resolve,reject)=>{
  tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
  tx.onabort=()=>reject(tx.error??new Error('The write was rolled back.'));});

/** Keep a run for its workflow, replacing the one before, matched later by `fingerprint` (of the workflow as a reload
 *  reads it). False when the device refused it; the one before is gone either way, since it no longer describes it. */
export async function keepRun(key:string,ran:Workflow,run:WorkflowRun,build:string|undefined,fingerprint=runFingerprint(ran),at=new Date().toISOString()):Promise<boolean>{
  const db=await database();
  if(!db)return false;
  const {skeleton,parts}=splitRun(run);
  try{
    const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
    store.delete(key);store.delete(partsOf(key));
    parts.forEach((part,i)=>store.put(part,partKey(key,i)));
    store.put({fingerprint,build,at,workflow:dehydrateWorkflow(ran,()=>true),skeleton,parts:parts.length} satisfies Manifest,key);
    await committed(tx);
    return true;
  }catch{
    try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(key);tx.objectStore(STORE).delete(partsOf(key));await committed(tx);}
    catch{/* nothing kept to clear */}
    return false;
  }
}

/** The kept run for this workflow, when it was made from exactly these settings on this build. */
export async function keptRun(key:string,w:Workflow,build:string|undefined):Promise<KeptRun|undefined>{
  const db=await database();
  if(!db)return undefined;
  try{
    const manifest=await request(db.transaction(STORE,'readonly').objectStore(STORE).get(key)) as Manifest|undefined;
    if(!manifest||manifest.build!==build||manifest.fingerprint!==runFingerprint(w))return undefined;
    const tx=db.transaction(STORE,'readonly'),store=tx.objectStore(STORE);
    const [parts,keys]=await Promise.all([request(store.getAll(partsOf(key))),request(store.getAllKeys(partsOf(key)))]);
    if(keys.length!==manifest.parts)return undefined;
    // Read in key order, which is text order: part 10 before part 2. Put back by number.
    const byIndex:unknown[]=[];
    keys.forEach((k,i)=>{byIndex[Number(String(k).split('\u0000')[1])]=parts[i];});
    const {fingerprint,at}=manifest;
    return {fingerprint,build,at,workflow:withDataOf(manifest.workflow,w),run:joinRun(manifest.skeleton,byIndex)};
  }catch{return undefined;}
}

/** Let go of the runs of workflows this device no longer holds. */
export async function forgetRunsExcept(keys:ReadonlySet<string>):Promise<void>{
  const db=await database();
  if(!db)return;
  try{
    const held=await request(db.transaction(STORE,'readonly').objectStore(STORE).getAllKeys());
    const gone=held.filter(k=>typeof k==='string'&&!keys.has(k.split('\u0000')[0]));
    if(!gone.length)return;
    const tx=db.transaction(STORE,'readwrite');
    for(const k of gone)tx.objectStore(STORE).delete(k);
    await committed(tx);
  }catch{/* kept until the next write tries again */}
}
