import {openLocalDatabase,LocalDatabaseUnavailable} from './local-database.js';
import {withoutRemoteRows} from './remote-table.js';
import type {Workflow} from './types.js';
import type {EvidenceBundle,EvidenceFile,EvidenceReference} from './evidence.js';
import {decodeFile,encodeFile,pdfDigest,MAX_PDF_BYTES,MAX_WORKFLOW_FILE_ATTACHMENT_CHARS} from './evidence.js';
import {projectFiles,verifyProjectFile,fileByteLimit} from './project-files.js';
import type {ProjectFile} from './project-files.js';
import {isRecord} from './guards.js';
import {assertProjectManifest,syncProjectManifest} from './project-manifest.js';

const DATABASE='fieldwork-evidence-v1',STORE='pdfs';
function openDatabase():Promise<IDBDatabase> {
  return openLocalDatabase(DATABASE,STORE).catch(error=>{
    throw new Error(error instanceof LocalDatabaseUnavailable&&error.why==='blocked'
      ?'Close other Fieldwork tabs and retry local PDF storage.'
      :'Local PDF storage is unavailable. Your reference has not been saved.');
  });
}
// Stored as bytes, not as a Blob. Measured 2026-10-09: WebKit aborts any transaction that puts a
// Blob or File into an object store — `UnknownError: Error preparing Blob/File data to be stored in
// object store` — while a Uint8Array stores normally. Storing Blobs made every attached PDF and
// every retained raster window fail in Safari, which is 11 of the 13 WebKit test failures and, more
// to the point, the feature simply not working for Safari users. The media type is not stored
// alongside, because every caller wants the bytes and reconstructs what it needs.
export async function storePDFs(files:Map<string,Uint8Array<ArrayBuffer>>,refs?:Map<string,ProjectFile>):Promise<void> {
  if(!files.size)return;
  for(const [hash,bytes] of files){const ref=refs?.get(hash);if(ref)await verifyProjectFile(ref,bytes);else if(await pdfDigest(bytes)!==hash)throw new Error('PDF checksum mismatch.');}
  await keepBytes(files);
}
/** Bytes by digest, already checked by the caller. Imported basemap tiles are the other user. */
/** IN PARTS PAST 64 MiB. Measured 2026-11-12 in Chromium: IndexedDB refuses one value larger than 133,169,152 bytes
 *  ("The serialized keys and/or value are too large"), which refused a 67-million-cell window long before memory or
 *  time did. A larger file is kept as parts under `<digest>:part:<i>` and a record naming how many, in one transaction. */
const STORED_PART_BYTES=64*1024*1024;
export async function keepBytes(files:Map<string,Uint8Array<ArrayBuffer>>):Promise<void> {
  const db=await openDatabase();
  try{await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite');
    tx.oncomplete=()=>resolve();
    // The abort reason is reported rather than guessed at. The previous message asserted a full
    // disk and discarded tx.error, which is how a browser refusing the value at all was mistaken
    // for a quota problem for as long as it was.
    tx.onabort=()=>reject(new Error(`Could not save the file locally: ${tx.error?`${tx.error.name}: ${tx.error.message}`:'the browser aborted the transaction without stating a reason'}. Your reference remains unsaved.`));
    tx.onerror=()=>{};
    for(const [hash,bytes] of files){
      const store=tx.objectStore(STORE);
      if(bytes.length<=STORED_PART_BYTES){store.put(bytes,hash);continue;}
      const parts=Math.ceil(bytes.length/STORED_PART_BYTES);
      for(let i=0;i<parts;i++)store.put(bytes.slice(i*STORED_PART_BYTES,(i+1)*STORED_PART_BYTES),`${hash}:part:${i}`);
      store.put({parts,bytes:bytes.length},hash);
    }
  });}finally{db.close();}
}
/** Reads stored bytes. Accepts a Blob as well, because a database written by a version that
 *  stored Blobs is still on the devices of everyone who used one, and their attachments must keep
 *  opening. Nothing writes a Blob any more. */
const stored=(what:string,error:DOMException|null)=>new Error(`Could not read ${what} from this browser's storage`
  +`${error?.name?` (the browser said: ${error.name}${error.message?`, ${error.message}`:''})`:''}. Read the window again in Raster input, or reattach the original.`);
/** THE FILES THESE WORKFLOWS NEED THAT THIS DEVICE DOES NOT HOLD (2026-12-03): an example opened without its raster
 *  windows had said it opens offline. Counted by key, so a window of a gigabyte is not read to learn that it is here. */
export async function filesNotOnDevice(workflows:readonly Workflow[]):Promise<ProjectFile[]>{
  const needed=new Map<string,ProjectFile>();
  for(const workflow of workflows)for(const [sha,file] of projectFiles(workflow))needed.set(sha,file);
  if(!needed.size)return [];
  const db=await openDatabase();
  try{
    const missing:ProjectFile[]=[];
    for(const [sha,file] of needed){
      const count=await new Promise<number>((resolve,reject)=>{const request=db.transaction(STORE,'readonly').objectStore(STORE).count(sha);
        request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
      if(!count)missing.push(file);
    }
    return missing;
  }finally{db.close();}
}
export async function readPDF(hash:string):Promise<Uint8Array<ArrayBuffer>|null> {
  const db=await openDatabase();
  try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readonly'),store=tx.objectStore(STORE),request=store.get(hash);
    request.onsuccess=()=>{
      const value=request.result as unknown;
      if(value===undefined)resolve(null);
      else if(isRecord(value)&&Number.isSafeInteger(value.parts)&&Number.isSafeInteger(value.bytes)){
        // A WHOLE TOO LARGE FOR THIS TAB IS SAID, NOT THROWN INTO THE CALLBACK (2026-11-20): allocating DR Congo's 2.1 GB
        // window failed inside this handler, where nobody heard, and the read never ended.
        let whole:Uint8Array<ArrayBuffer>;
        try{whole=new Uint8Array(value.bytes as number);}
        catch{reject(new Error(`It is ${((value.bytes as number)/1e9).toFixed(1)} GB, more than this tab can hold at once.`));return;}
        const parts=value.parts as number;let offset=0;
        // ONE PART AT A TIME (2026-11-17): asked for all at once, every part arrived before the first was copied, so a window
        // was in memory twice. Each part is asked for when the last has been copied, inside the same transaction.
        const next=(i:number)=>{const part=store.get(`${hash}:part:${i}`);part.onerror=()=>reject(stored(`part ${i+1} of ${parts}`,part.error));part.onsuccess=()=>{
          if(!(part.result instanceof Uint8Array)){reject(new Error('A stored file is missing a part. Reattach the original.'));return;}
          if(offset+part.result.length>whole.length){resolve(null);return;}
          whole.set(part.result,offset);offset+=part.result.length;if(i+1<parts)next(i+1);else resolve(offset===whole.length?whole:null);};};
        next(0);
      }
      else if(value instanceof Uint8Array)resolve(value as Uint8Array<ArrayBuffer>);
      else if(value instanceof ArrayBuffer)resolve(new Uint8Array(value));
      else if(value instanceof Blob)value.arrayBuffer().then(buffer=>resolve(new Uint8Array(buffer)),()=>reject(new Error('Could not read the locally stored file. Reattach the original.')));
      else reject(new Error('Invalid stored file. Reattach the original.'));
    };
    request.onerror=()=>reject(stored('it',request.error));
    // A FAILED READ IS SAID, NOT WAITED ON FOR EVER (2026-11-17). The practitioner's run in Edge on Windows stopped at
    // Raster input, "Computing steps: 1 of 3", and never moved: a part that failed, or a transaction the browser ended,
    // answered nobody, so the run waited without end and without a word.
    tx.onabort=()=>reject(stored('it',tx.error));
  });}finally{db.close();}
}
export async function verifiedPDF(ref:Extract<EvidenceReference,{kind:'pdf'}>):Promise<Uint8Array<ArrayBuffer>> {
  const bytes=await readPDF(ref.sha256);
  if(!bytes)throw new Error(`PDF unavailable on this device: ${ref.filename}. Edit the reference and attach the file, or import a bundle containing it.`);
  if(bytes.length!==ref.bytes)throw new Error(`Stored PDF size mismatch: ${ref.filename}. Reattach the original.`);
  if(await pdfDigest(bytes)!==ref.sha256)throw new Error(`Stored PDF checksum mismatch: ${ref.filename}. Reattach the original.`);
  return bytes;
}
export async function attachPDF(file:File):Promise<Pick<Extract<EvidenceReference,{kind:'pdf'}>,'kind'|'filename'|'sha256'|'bytes'|'mediaType'>> {
  if(file.size>MAX_PDF_BYTES)throw new Error('PDFs must be at most 5 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer()),sha256=await pdfDigest(bytes);
  await storePDFs(new Map([[sha256,bytes]]));
  return {kind:'pdf',filename:file.name,sha256,bytes:bytes.length,mediaType:'application/pdf'};
}
export async function exportEvidenceFiles(workflow:Workflow):Promise<EvidenceFile[]> {
  assertProjectManifest(workflow);
  // A WORKFLOW FILE IS ONE JSON TEXT, its files in base64. Said before encoding, rather than the tab crashing once a
  // country's raster has been written out (2026-11-12).
  const refs=[...projectFiles(workflow,true).values()],encoded=refs.reduce((sum,ref)=>sum+Math.ceil(ref.bytes/3)*4,0);
  if(encoded>MAX_WORKFLOW_FILE_ATTACHMENT_CHARS)throw new Error(`This workflow's files come to ${(encoded/1e6).toFixed(0)} MB in a workflow file, more than the `
    +`${MAX_WORKFLOW_FILE_ATTACHMENT_CHARS/1e6} MB one can carry. Back it up with “This workflow with its PDFs and raster windows”, which carries them as they are.`);
  const result:EvidenceFile[]=[];
  for(const ref of refs)result.push({sha256:ref.sha256,bytes:ref.bytes,...(ref.mediaType==='image/tiff'?{mediaType:ref.mediaType}:{}),dataBase64:encodeFile(await verifiedProjectFile(ref))});
  return result;
}
export async function workflowDocument(workflow:Workflow):Promise<Workflow|EvidenceBundle> {
  assertProjectManifest(workflow);const snapshot=withoutRemoteRows(structuredClone(workflow));syncProjectManifest(snapshot);const attachments=await exportEvidenceFiles(snapshot);
  return attachments.length?{schema:'fieldwork/bundle/1',workflow:snapshot,attachments}:snapshot;
}
export async function importWorkflowDocument(raw:unknown,validate:(raw:unknown)=>Workflow):Promise<Workflow> {
  if(!isRecord(raw)||raw.schema!=='fieldwork/bundle/1'){
    const workflow=validate(raw);
    // A reference-only document is complete only if its PDF bytes exist locally.
    for(const ref of projectFiles(workflow,true).values())await verifiedProjectFile(ref);
    return workflow;
  }
  // A WINDOW THAT CAN BE READ AGAIN may be in the bundle, as every one was before 0.111.0, or not; every other file must be.
  const workflow=validate(raw.workflow),expected=projectFiles(workflow),carried=projectFiles(workflow,true);
  if(!Array.isArray(raw.attachments)||raw.attachments.length>expected.size
    ||[...carried.keys()].some(sha=>!(raw.attachments as {sha256?:unknown}[]).some(item=>isRecord(item)&&item.sha256===sha)))
    throw new Error('The workflow bundle must include exactly its referenced PDFs.');
  const files=new Map<string,Uint8Array<ArrayBuffer>>();
  for(const item of raw.attachments){
    if(!isRecord(item)||typeof item.sha256!=='string'||files.has(item.sha256))throw new Error('Invalid or duplicate PDF in bundle.');
    const reference=expected.get(item.sha256);
    if(!reference||item.bytes!==reference.bytes)throw new Error('Bundle PDF metadata does not match the reference.');
    const bytes=decodeFile(item.dataBase64,fileByteLimit(reference.mediaType));
    if((item.mediaType||'application/pdf')!==reference.mediaType||bytes.length!==reference.bytes)throw new Error('Bundle PDF checksum or size mismatch. The workflow has not been imported.');
    await verifyProjectFile(reference,bytes);files.set(item.sha256,bytes);
  }
  // Validate every file before one atomic write; never partially import a bundle.
  await storePDFs(files,expected);
  return workflow;
}

export async function verifiedProjectFile(ref:ProjectFile):Promise<Uint8Array<ArrayBuffer>>{const bytes=await readPDF(ref.sha256);if(!bytes)throw new Error((ref.mediaType==='application/pdf'?'PDF':'Raster')+' unavailable on this device: '+ref.filename+'. Import a complete package or reattach the source.');await verifyProjectFile(ref,bytes);return bytes;}
