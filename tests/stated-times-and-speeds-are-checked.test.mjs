/** A STATED TIME AND A SPEED SET ARE NUMBERS THAT MEAN WHAT THEY SAY (0.229, review of PR #50). A workflow read from a
 *  file can carry any value: a low above the central gave minutes_low above minutes, a speed of 0 divided by nothing, a
 *  speed set of Infinity gave 0 seconds, one of 0 fell back to the engine's while the receipt said "residential 0 (set
 *  here)", and a speed set to text went into the dialog's page unescaped. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const spatial=await bundle('src/run-spatial.ts');
const speeds=await bundle('src/road-speeds.ts');

test('a stated time out of order, at 0, or infinite is said, and one in order is not',()=>{
  const p=s=>spatial.statedTimeProblem({by:'speed',source:'',...s});
  assert.equal(p({central:80,low:70,high:95}),undefined);
  assert.equal(p({central:80}),undefined);
  assert.match(p({central:80,low:95,high:70}),/out of order/);
  assert.match(p({central:80,low:0,high:95}),/low speed stated, 0, is not a speed above 0/);
  assert.match(p({central:Infinity}),/State the central speed/);
  assert.match(p({central:0}),/State the central speed/);
});

test('a speed set that is not a speed is named, so the step says it before it runs',()=>{
  assert.deepEqual(speeds.notSpeeds({residential:30,primary:65}),[]);
  assert.deepEqual(speeds.notSpeeds({residential:0,primary:Infinity,trunk:-5,other:'x'}),
    ['residential 0','primary Infinity','trunk -5','any other road "x"']);
  assert.ok(!speeds.isSpeed(Number.NaN)&&!speeds.isSpeed('40')&&speeds.isSpeed(40));
});

test('a speed set that is text is never written into the dialog',async()=>{
  globalThis.document??={};
  const ui=await bundle('src/distance-ui.ts');
  const html=ui.roadSpeedFields({residential:'"><img src=x onerror=alert(1)>'});
  assert.doesNotMatch(html,/onerror/);
  assert.match(html,/data-road-speed="residential" type="number" min="1" step="any" value="30"/);
});
