/** A STEP THAT RAN MUST NOT SAY "NOT RUN", for the three geometry steps moved onto the standard Inspector in 0.234
 *  item 10 (Gemini's review of PR #64, 2026-12-18).
 *
 *  Their Inspector `Result` read `result.outputs.find(o => o.nodeId === id)`, and `outputs` holds terminal output
 *  steps alone -- Map, Table, Chart, Network -- never an intermediate geometry step. So `Point grid`, `Filled gaps`
 *  and `Combined area` reported "Not run yet, or changed since the last run." for ever, including immediately after a
 *  run that placed their points and polygons. `src/core.ts` carries the mechanism built for exactly this in 2026-11-22
 *  ("a step's Result must not say 'not run' of a step that ran"), and `summarizeStep` had no case for any of the three.
 *
 *  Two of the counts were also wrong in the markup that read them, which is why this checks the numbers and not only
 *  that something is returned:
 *
 *    * `combinedArea` returns ONE MultiPolygon feature, so a count of features is always 1 however many areas were
 *      combined. The separate pieces are that geometry's coordinates.
 *    * `fillInteriorGaps` put `gapsFilled` in its notes and its receipt and nowhere a caller could read, so the
 *      preview's `value.summary?.gapsFilled` was always undefined and it said "0 gaps" whatever it filled.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeStep} from '../build/core.js';

const node=(type,params={})=>({id:'n',type,x:0,y:0,params});
const square=(x,y,s)=>[[x,y],[x+s,y],[x+s,y+s],[x,y+s],[x,y]];

test('Point grid summarises the points it placed', () => {
  const value={features:[{id:'1'},{id:'2'},{id:'3'}],sites:[],method:'grid',notes:[]};
  assert.deepEqual(summarizeStep(node('point_grid'),value),{features:3});
});

test('Point grid that placed nothing says nothing placed, not "not run"', () => {
  assert.deepEqual(summarizeStep(node('point_grid'),{features:[]}),{features:0});
});

test('Fill interior gaps summarises the polygons and the gaps it dropped', () => {
  const value={features:[{id:'a'},{id:'b'}],gapsFilled:3,method:'filled',notes:[]};
  assert.deepEqual(summarizeStep(node('fill_interior_gaps'),value),{features:2,gapsFilled:3});
});

test('Fill interior gaps that found no gap reports none rather than omitting the count', () => {
  assert.deepEqual(summarizeStep(node('fill_interior_gaps'),{features:[{id:'a'}]}),{features:1,gapsFilled:0});
});

test('Combined area counts the separate pieces, not the one MultiPolygon feature', () => {
  // What combinedArea actually returns: a single feature whose geometry holds every piece.
  const value={features:[{id:'c',geometry:{type:'MultiPolygon',
    coordinates:[[square(0,0,1)],[square(10,10,1)],[square(20,20,1)]]}}],sites:[]};
  assert.deepEqual(summarizeStep(node('summarize_combined_area'),value),{pieces:3},
    'a count of features would be 1 here, which is what the Inspector used to show');
});

test('Combined area on the study-area path reads its boundary', () => {
  const value={boundary:{type:'MultiPolygon',coordinates:[[square(0,0,1)],[square(5,5,1)]]},label:'Two districts'};
  assert.deepEqual(summarizeStep(node('summarize_combined_area',{yields:'area'}),value),{pieces:2});
});

test('Combined area with a single Polygon geometry is one piece', () => {
  const value={features:[{id:'c',geometry:{type:'Polygon',coordinates:[square(0,0,1)]}}],sites:[]};
  assert.deepEqual(summarizeStep(node('summarize_combined_area'),value),{pieces:1});
});

test('Combined area with nothing made summarises nothing, so the Result still says not run', () => {
  assert.equal(summarizeStep(node('summarize_combined_area'),undefined),undefined);
});
