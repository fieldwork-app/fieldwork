import test from 'node:test';
import assert from 'node:assert/strict';
import {readyToFit,FIT_PADDING,LEGACY_FIT_PADDING,legacyPaddingAsShare} from '../build/canvas-fit.js';

/** WHEN THE CANVAS MAY BE FITTED (2026-12-08, Gemini's note on PR #37). The canvas keeps a node's measured size across
 *  updates, by id, so a node does not vanish during a run. An imported workflow with a node of the same id as the
 *  outgoing one began with the outgoing node's size, and the fit, which waited only for as many measured nodes as the
 *  workflow has, could frame it on that size. */
const size=sizes=>id=>sizes[id]??null;

test('the same number of nodes is not the same nodes',()=>{
  const drawn=[{id:'cases',measured:{width:280,height:144}},{id:'old',measured:{width:280,height:144}}];
  assert.equal(readyToFit(drawn,[{id:'cases'},{id:'timely'}],size({cases:{width:280,height:144},old:{width:280,height:144}})),false);
});

test('a size carried from a node of the same id, which the node drawn does not have, is not yet its size',()=>{
  const drawn=[{id:'cases',measured:{width:280,height:144}}];
  assert.equal(readyToFit(drawn,[{id:'cases'}],size({cases:{width:280,height:243}})),false);
  assert.equal(readyToFit([{id:'cases',measured:{width:280,height:243}}],[{id:'cases'}],size({cases:{width:280,height:243}})),true);
});

test('a node not measured, or not drawn, is not ready',()=>{
  assert.equal(readyToFit([{id:'cases'}],[{id:'cases'}],size({cases:{width:280,height:243}})),false);
  assert.equal(readyToFit([{id:'cases',measured:{width:280,height:243}}],[{id:'cases'}],size({})),false);
});

// PADDING IS A PERCENTAGE SINCE REACT FLOW 13 (2026-12-16). A bare number is pixels there, so the 0.16 the canvas had
// always passed became a sixth of one pixel and framed every widget against the edge. This holds the replacement to the
// library's own conversion from the legacy unit, so the air round the widgets is the air they have always had.
test('the fit leaves the share of the viewport it always left, in the units React Flow 13 reads',()=>{
  assert.equal(typeof FIT_PADDING,'string','a bare number is pixels in React Flow 13');
  assert.match(FIT_PADDING,/^[\d.]+%$/);
  const asked=Number(FIT_PADDING.slice(0,-1))/100;
  const same=legacyPaddingAsShare(LEGACY_FIT_PADDING);
  assert.ok(Math.abs(asked-same)<0.001,`${FIT_PADDING} is not ${(same*100).toFixed(1)}%, the share 0.16 used to mean`);
  // The library's own table, which the conversion has to reproduce.
  for(const [legacy,share] of [[0.1,0.045],[0.5,0.167],[1,0.25],[2,0.333]])
    assert.ok(Math.abs(legacyPaddingAsShare(legacy)-share)<0.001,`legacy ${legacy} is ${share}`);
});
