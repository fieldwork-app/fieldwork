import {test} from 'node:test';
import assert from 'node:assert/strict';
import {donutDrawing} from '../build/spatial-walkthroughs.js';

/** A FEW DONUTS IN FULL, THE REST AS CONTEXT (the practitioner, 2026-12-22, of the geoprivacy notebook NB01: "highlight a
 *  few donuts and render the rest as subdued. That enables the viewer to see what a donut looks like without necessarily
 *  having to read the values rendered"). NB01 draws the points outside its few donuts see-through; Fieldwork drew only
 *  their arrows faint, and their dots at full strength, so in Snow's 250 addresses the context dots stacked along the
 *  streets as strongly as the three moves drawn in full. */
test('a donut drawing keeps the moves it draws in full at full strength and draws every other point faint',()=>{
  const before=Array.from({length:10},(_,i)=>[-0.137+i*0.0004,51.513+(i%3)*0.0003]);
  const after=before.map(([x,y],i)=>[x+0.0006*Math.cos(i),y+0.0006*Math.sin(i)]);
  const svg=donutDrawing(before,after,{innerM:50,outerM:125});
  const dots=[...svg.matchAll(/<circle class="([^"]*walk-point[^"]*)"/g)].map(m=>m[1]);
  assert.equal(dots.length,20,'every point drawn, where it was and where it was moved');
  const faint=dots.filter(c=>c.includes('walk-faint'));
  assert.equal(faint.length,14,'the seven not drawn in full are context: both their dots faint');
  assert.equal(dots.length-faint.length,6,'the three drawn in full keep both their dots at full strength');
});
