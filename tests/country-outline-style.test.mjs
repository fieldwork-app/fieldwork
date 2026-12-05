import test from 'node:test';
import assert from 'node:assert/strict';
import {outlineDrawing} from '../build/outline-style.js';

/* THE COUNTRY OUTLINE, AS THE MAP NEEDS IT (0.216). The practitioner, 2026-12-05: "we should probably provide options
 * for display - dashed, solid, thick, thin, color, shade. The choice selected by the user depends on basemap used, and
 * whether map is static or interactive." One drawing for both the static and the interactive map. */
test('left alone, the outline is drawn as it always was: grey, dashed, thin, no shade',()=>{
  assert.deepEqual(outlineDrawing(),{colour:'#8a9a8f',width:1.2,dash:[6,4],cap:'butt',shade:0});
});

test('each choice changes what it names',()=>{
  assert.equal(outlineDrawing({line:'solid'}).dash,null);
  const dotted=outlineDrawing({line:'dotted'});
  assert.equal(dotted.dash[0],0);assert.ok(dotted.dash[1]>0);assert.equal(dotted.cap,'round');
  assert.ok(outlineDrawing({width:'medium'}).width>1.2);
  assert.ok(outlineDrawing({width:'thick'}).width>outlineDrawing({width:'medium'}).width);
  // A thicker dashed line keeps its dashes in proportion.
  const thick=outlineDrawing({width:'thick'});assert.ok(Math.abs(thick.dash[0]/thick.width-6/1.2)<1e-9);
  assert.equal(outlineDrawing({colour:'#AA3377'}).colour,'#aa3377');
  assert.ok(outlineDrawing({shade:true}).shade>0);
});

test('a colour that is not one is not drawn',()=>{
  assert.equal(outlineDrawing({colour:'red" onload="x'}).colour,'#8a9a8f');
});
