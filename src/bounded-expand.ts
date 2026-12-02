/** EXPANDED UP TO A LIMIT, never whole and measured afterwards (the independent review of 2026-12-02, parser-1). A gzip file
 *  is bounded on what it becomes, since a street graph compresses about 25 to 1; but bounded after the whole of it was
 *  expanded, 1 MB of gzip became 1 GB and 3.1 GB of memory before the check refused it. Read a piece at a time, the
 *  expansion stops at the limit. */
import {MAX_BUNDLE_BYTES} from './evidence.js';

export const expandsPast=(limit:number)=>`This file expands to more than the ${limit/1e6} MB that may be read back in.`;

/** The stream's bytes, refused as soon as they pass `limit`. */
export async function readBounded(stream:ReadableStream<Uint8Array>,limit:number,message=expandsPast(limit)):Promise<Uint8Array<ArrayBuffer>>{
  const reader=stream.getReader(),parts:Uint8Array[]=[];let total=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    total+=value.length;
    if(total>limit){await reader.cancel().catch(()=>{});throw new Error(message);}
    parts.push(value);
  }
  const out=new Uint8Array(total);let at=0;
  for(const part of parts){out.set(part,at);at+=part.length;}
  return out;
}

export const gunzipBounded=(bytes:Blob|Uint8Array,limit:number,message?:string)=>
  readBounded((bytes instanceof Blob?bytes:new Blob([bytes as BlobPart])).stream().pipeThrough(new DecompressionStream('gzip')),limit,message);

/** Gzip announces itself: 1f 8b. A file that does not is read as the plain JSON it used to be, so every export ever
 *  taken still imports. */
export async function readMaybeGzipped(file:Blob):Promise<string>{
  const head=new Uint8Array(await file.slice(0,2).arrayBuffer());
  if(head[0]!==0x1f||head[1]!==0x8b)return file.text();
  return new TextDecoder().decode(await gunzipBounded(file,MAX_BUNDLE_BYTES));
}
