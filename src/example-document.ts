/** A WORKED EXAMPLE'S PUBLISHED DOCUMENT, AS KEPT FOR RESET (0.228, item 5).
 *
 *  Kept as the bytes whose digest the catalog pins, gzipped or not as published: writing them is one copy of memory, where
 *  the parsed document was millions of objects to copy, 1,077 ms for the DRC street networks example and a second copy of
 *  its 110 MB network on the device. Read back only when Reset example needs it. A device that kept the parsed document
 *  before 0.228 still resets from it. */
import {readMaybeGzipped} from './bounded-expand.js';

export async function readKeptDocument(kept:unknown):Promise<unknown>{
  if(kept instanceof Uint8Array)return JSON.parse(await readMaybeGzipped(new Blob([kept as BlobPart])));
  return kept;
}
