import test from 'node:test';
import assert from 'node:assert/strict';
import {readyToFit} from '../build/canvas-fit.js';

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
