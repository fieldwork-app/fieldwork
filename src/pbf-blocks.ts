/** WHAT BOTH .osm.pbf READERS SHARE (2026-12-08). `pbf-thin.ts` (streets) and `osm-areas.ts` (areas) each kept a copy of
 *  the block inflater and the rule for a number cut off mid-way, and the copies drifted: the areas reader inflated a
 *  block up to whatever it declared, past the format's 32 MiB, and read a cut-off number on past the end. Found by
 *  Gemini's duplicate-code review (docs/audits/code-review-2026-12-08.md, duplication-1); one copy now. The limits are
 *  the format's own (wiki.openstreetmap.org/wiki/PBF_Format): a block under 32 MiB. */

/** A block's largest uncompressed size, by the format. */
export const FORMAT_MAX_BLOCK=32*1024*1024;
/** What a reader says when a number ends inside the field that holds it (review of PR #22). */
export const CUT_OFF='This .osm.pbf is damaged: a number in it ends inside the field that holds it, so it is not read on.';

/** zlib, through the platform rather than a bundled copy -- the same device `encrypted-package.ts` uses for gzip. A PBF
 *  blob is zlib-wrapped, which is `DecompressionStream('deflate')`; `'deflate-raw'` would reject the two-byte header.
 *  NO FURTHER THAN THE BLOCK SAYS (parser-5, the independent review of 2026-12-02): refused before anything is set aside where the
 *  declaration is past the format's limit, and stopped where the data inflates past what it declared. */
export async function inflate(bytes:Uint8Array,declared:number|null):Promise<Uint8Array>{
  if(declared!==null&&declared>FORMAT_MAX_BLOCK)throw new Error(`A data block of this .osm.pbf declares `
    +`${declared.toLocaleString('en')} bytes uncompressed, more than the format's 32 MiB. The file is damaged, or not what `
    +'it says it is, so it is not read.');
  const most=declared??FORMAT_MAX_BLOCK;
  const reader=new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const out=new Uint8Array(most);let total=0;
  for(;;){
    const {done,value}=await reader.read();if(done)break;
    if(total+value.length>most){await reader.cancel();
      throw new Error(declared!==null
        ?`A data block of this .osm.pbf declares ${declared.toLocaleString('en')} bytes uncompressed and inflates to more. `
          +'The file is damaged, or not what it says it is, so it is not read.'
        :`A data block of this .osm.pbf declares no uncompressed size and inflates past the format's ${FORMAT_MAX_BLOCK/1024/1024} MiB `
          +'for one block. The file is damaged, or not what it says it is, so it is not read.');}
    out.set(value,total);total+=value.length;
  }
  return out.subarray(0,total);
}
