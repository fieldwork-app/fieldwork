/** A ZIP READ WITHIN WHAT MAY BE READ BACK IN (the independent review of 2026-12-02, parser-2). The archive's central directory
 *  says how large each file expands to, and fflate allocates exactly that, so the sum of what it says is the most it
 *  can take: an archive claiming more than the 500 MB a project may hold is refused before anything is expanded. A
 *  196 KB workbook had held 2 GB. A stored entry is copied as its stored length, so each entry is charged the larger of
 *  the two sizes. */
import {unzipSync,type UnzipFileInfo} from 'fflate';
import {MAX_BUNDLE_BYTES} from './evidence.js';

/** Refused for its size: a caller that turns a damaged zip into its own words lets this one through. */
export class ZipExpandsPast extends Error {}

export function unzipBounded(bytes:Uint8Array,keep:(file:UnzipFileInfo)=>boolean=()=>true,limit=MAX_BUNDLE_BYTES):Record<string,Uint8Array>{
  let total=0;
  return unzipSync(bytes,{filter:file=>{
    if(!keep(file))return false;
    // A stored entry is copied as its stored length whatever size it claims (Copilot on PR #17, 2026-12-03), and an
    // inflated one is allocated as the size it claims: each entry is charged the larger, so neither a forged size nor
    // several entries pointing at one stored payload hold more than was counted.
    total+=Math.max(file.size,file.originalSize);
    if(total>limit)throw new ZipExpandsPast(`This file expands to more than the ${limit/1e6} MB that may be read back in.`);
    return true;}});
}
/** The words a caller gives a file that does not open as a zip, unless it was refused for its size. */
export const unlessTooLarge=(error:unknown,words:string)=>error instanceof ZipExpandsPast?error:new Error(words);
