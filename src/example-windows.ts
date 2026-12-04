/** A RASTER WINDOW A WORKED EXAMPLE CARRIES, fetched the first time a workflow needs it (the practitioner, 2026-12-03:
 *  "include the windows in the example", then, asked when, "When a workflow first needs them"). An example repository
 *  keeps each window it uses as `windows/<window digest>.tif.gz`, pinned in the catalog like its other files; the digest
 *  names the window, so a workflow finds it without knowing which example it came from. Fetched, checked against the
 *  pinned digest, expanded no further than the window's own size, checked as the window kept, and kept on this device,
 *  so the next run is offline. Experiment 209. */
import {curatedExamples,verifiedFile,type CatalogExample} from './example-catalog.js';
import {gunzipBounded} from './bounded-expand.js';
import {verifyProjectFile} from './project-files.js';
import {keepBytes} from './evidence-storage.js';
import type {RasterAsset} from './raster.js';

const pathOf=(sha256:string)=>`windows/${sha256}.tif.gz`;

/** The example that carries this window, and the window's file in it. */
export function exampleCarrying(sha256:string):{example:CatalogExample;path:string;bytes:number}|undefined{
  const path=pathOf(sha256);
  for(const example of curatedExamples()){const file=example.files.find(f=>f.path===path);if(file)return {example,path,bytes:file.bytes};}
  return undefined;
}

/** The window's bytes from the example that carries it, kept on this device; undefined where no example carries it. */
export async function fetchExampleWindow(asset:RasterAsset):Promise<Uint8Array<ArrayBuffer>|undefined>{
  const at=exampleCarrying(asset.sha256);
  if(!at)return undefined;
  const packed=await verifiedFile(at.example,at.path);
  const bytes=await gunzipBounded(packed,asset.bytes,
    `${at.path} in ${at.example.title} expands past the ${asset.bytes.toLocaleString('en')} bytes of the window it is pinned as. Nothing was kept.`);
  await verifyProjectFile({...asset,asset},bytes);
  await keepBytes(new Map([[asset.sha256,bytes]]));
  return bytes;
}
