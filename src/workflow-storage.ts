/** WHAT A WORKFLOW OCCUPIES ON THIS DEVICE, AND WHAT DELETING IT WOULD FREE (0.234 item 9).
 *
 *  The practitioner, 2026-12-17, on a screenful of unfiled chart-example workflows: *"This is a long list of space
 *  occupying workflows that could be deleted. I wish there was a select all option or check boxes to batch delete"*,
 *  then *"We can add bytes occupied to each row"*, then, of which bytes: *"The bytes reading then should be total
 *  storage?"*
 *
 *  A WORKFLOW DOES NOT OWN MOST OF ITS BYTES. Its dehydrated entry in `localStorage` is small; the heavy parts --
 *  rasters, street networks, large searches, imported tables -- are in the payload store by content digest, and a
 *  digest is shared by every workflow that references it. So three different numbers are all defensible, and they
 *  answer different questions:
 *
 *  - `workflowOccupies`: the entry plus every payload it references. What the ROW reads, because it is stable -- it
 *    does not change when an unrelated workflow is deleted.
 *  - `occupiedAcross`: the same over a list, counting each payload once. A sum of the rows would double-count every
 *    shared payload and could exceed what the device holds, which is why the total is computed here and not added up.
 *  - `freedByDeleting`: the entries, plus only those payloads no surviving workflow references. What the CONFIRMATION
 *    reads, because a row holding a shared 200 MB raster frees nothing, and that is worth saying once, where it is
 *    actionable, rather than as a 0 in a column headed with the bytes occupied.
 *
 *  Kept apart from `app.ts` so it can be tested without a browser: every function here is pure, taking the stored
 *  workflows and a way to ask the payload store how big a digest is. */

/** EVERY PAYLOAD A WORKFLOW REFERENCES. A reference is any step parameter whose name ends in `Ref` and whose value is
 *  a string: `dataRef`, `sourceRef`, `areaRef`, `searchRef`, `dictionaryRef`, `appraisalRef` today (`app.ts`'s
 *  `PAYLOAD_PARAMS`), and a seventh on the day it is written. Read by suffix rather than from a list because the list
 *  is what went wrong: the data store's unreferenced-payload line read `dataRef` alone, so a table's data dictionary
 *  was offered for removal while the workflow holding it still pointed at it. */
export function payloadRefsOf(w:unknown):Set<string>{
  const refs=new Set<string>();
  for(const node of ((w as {nodes?:unknown[]}|undefined)?.nodes??[])){
    const params=(node as {params?:Record<string,unknown>}|undefined)?.params;
    for(const [key,value] of Object.entries(params??{}))
      if(key.endsWith('Ref')&&typeof value==='string')refs.add(value);
  }
  return refs;
}

/** The bytes of a workflow's own entry: what `localStorage` holds for it, as it is written. */
const entryBytes=(w:unknown):number=>JSON.stringify(w??null).length;

/** WHAT THIS WORKFLOW OCCUPIES: its entry plus every payload it references. */
export function workflowOccupies(w:unknown,bytesOf:(digest:string)=>number):number{
  let total=entryBytes(w);
  for(const ref of payloadRefsOf(w))total+=bytesOf(ref);
  return total;
}

/** WHAT A LIST OF WORKFLOWS OCCUPIES, each payload counted once however many of them reference it. */
export function occupiedAcross(workflows:readonly unknown[],bytesOf:(digest:string)=>number):number{
  const refs=new Set<string>();
  let total=0;
  for(const w of workflows){total+=entryBytes(w);for(const ref of payloadRefsOf(w))refs.add(ref);}
  for(const ref of refs)total+=bytesOf(ref);
  return total;
}

/** WHAT DELETING THESE WORKFLOWS WOULD FREE: their entries, plus only those payloads that no workflow left behind
 *  references. `others` are live workflows that are not in the saved store -- the open canvas -- which count as
 *  surviving, because they do. */
export function freedByDeleting(keys:readonly string[],saved:Record<string,unknown>,
    others:readonly unknown[],bytesOf:(digest:string)=>number):number{
  const going=new Set(keys);
  const surviving=new Set<string>();
  for(const [key,w] of Object.entries(saved))if(!going.has(key))for(const ref of payloadRefsOf(w))surviving.add(ref);
  for(const w of others)for(const ref of payloadRefsOf(w))surviving.add(ref);
  let total=0;
  const freed=new Set<string>();
  for(const key of going){
    if(!(key in saved))continue;
    total+=entryBytes(saved[key]);
    for(const ref of payloadRefsOf(saved[key]))if(!surviving.has(ref))freed.add(ref);
  }
  for(const ref of freed)total+=bytesOf(ref);
  return total;
}

/** THE PAYLOADS NO WORKFLOW REFERENCES, of the digests the store holds. */
export function unreferencedDigests(workflows:readonly unknown[],held:readonly string[]):string[]{
  const referenced=new Set<string>();
  for(const w of workflows)for(const ref of payloadRefsOf(w))referenced.add(ref);
  return held.filter(digest=>!referenced.has(digest));
}
