/** A SOURCE'S DOI IS SHOWN AS ONE ADDRESS (0.229, review of PR #50): a DOI held as "doi:10…" or as its address opened
 *  the dialog as "https://doi.org/doi:10…" or "https://doi.org/https://doi.org/10…". */
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const r=await build({absWorkingDir:process.cwd(),entryPoints:['src/source-dialog.ts'],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const {sourceDraft}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));

test('a DOI in any form a reader copies opens as its doi.org address', ()=>{
  for(const doi of ['10.1234/abc','doi:10.1234/abc','https://doi.org/10.1234/abc'])
    assert.equal(sourceDraft({citation:{doi}}).address,'https://doi.org/10.1234/abc',doi);
});
