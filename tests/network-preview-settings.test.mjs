import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* SHAPE AS A NETWORK'S PREVIEW (Gemini on PR #21, 2026-12-05). The preview laid the network out on every change in
 * Configure…, 2.2 s at 4,000 members in Node, and was given the draft as it stood, so a name chosen under membership
 * showed as a column after switching to links, which Apply then dropped. */
const r=await build({absWorkingDir:process.cwd(),entryPoints:['src/network-ui.ts'],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const ui=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));

test('the preview and the step keep only the chosen shape\'s columns',()=>{
  const draft={shape:'links',gives:'nodes',from:'a',to:'b',name:'author',member:'m',group:'g',noIdentifier:'name'};
  for(const kept of [ui.keptNetworkSettings(draft),ui.previewNetworkSettings(draft)]){
    assert.equal(kept.name,undefined);assert.equal(kept.member,undefined);assert.equal(kept.from,'a');}
});

test('the preview is not laid out; the step keeps its layout and seed',()=>{
  const draft={shape:'membership',gives:'nodes',member:'m',group:'g',seed:7};
  assert.equal(ui.previewNetworkSettings(draft).layout,'none');
  assert.equal(ui.keptNetworkSettings(draft).layout,undefined);assert.equal(ui.keptNetworkSettings(draft).seed,7);
});
