import test from 'node:test';
import assert from 'node:assert/strict';
import {geoprivacyExample} from '../build/geoprivacy-example.js';
import {executeWorkflow} from '../build/core.js';
import {figureFor,figureKindFor} from '../build/write-up-figures.js';
import {validatePrivacyNode} from '../build/geoprivacy.js';

/** THE DONUT'S MOVES AS A FIGURE ONLY WHERE THE STEP SAYS SO (TODO item 43, 2026-12-20): the drawing shows where every
 *  point really was, so a run records the moves and writes their note only for a step with "drawMoves" on, as John
 *  Snow's example has it. Off, nothing of the moves is kept in the run and the notes carry no figure for the step. */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ready=async()=>[];
const located=geoprivacyExample().nodes.find(n=>n.id==='locations');
const points={type:'FeatureCollection',features:[[-0.1366,51.5133],[-0.1359,51.5133],[-0.1366,51.5138],[-0.1359,51.5138]]
  .map((c,i)=>({type:'Feature',id:`h${i+1}`,properties:{name:`Home ${i+1}`},geometry:{type:'Point',coordinates:c}}))};
const workflow=drawMoves=>({schema:'fieldwork/workflow/1',name:'moves',nodes:[
  {...located,id:'homes',params:{...located.params,label:'Homes',data:points}},
  {id:'move',type:'donut_geomask',x:0,y:0,params:{label:'Move',innerM:20,outerM:80,seed:7,...(drawMoves===undefined?{}:{drawMoves})}},
  {id:'show',type:'table_output',x:0,y:0,params:{label:'Moved'}}],
  edges:[{id:'a',from:'homes',to:'move',port:'points'},{id:'b',from:'move',to:'show',port:'points'}]});

test('A donut with its drawing on records its moves, writes their note and draws them as a figure',async()=>{
  const run=await executeWorkflow(workflow(true),ready);
  const moves=run.donutMoves?.move;
  assert.ok(moves,'the run keeps the moves');
  assert.equal(moves.before.length,4);
  assert.deepEqual(moves.before[0],points.features[0].geometry.coordinates);
  assert.equal(moves.innerM,20);assert.equal(moves.outerM,80);
  const note=run.machined?.move?.find(n=>n.id==='move:description');
  assert.match(note?.text??'',/^\*\*Move\.\*\* Each of the 4 points was moved between 20 and 80 m\. The drawing shows three, far apart, in full/);
  assert.equal(figureKindFor('move',run,esc),'moves');
  const figure=figureFor('move',run,esc);
  assert.match(figure,/data-figure="moves"/);
  assert.equal((figure.match(/walk-arrow-look/g)??[]).length,3,'three moves drawn in full');
  assert.match(figure,/\d{1,3}°, \d+ m/,'each labelled with its bearing and distance');
  // ONE FIGURE, NOT A FIGURE INSIDE A FIGURE (Gemini's review of PR #65, note 4): the drawing is a <figure> with its
  // own <figcaption> for the key, and the note wrapped it in a second one, so a reader's page held two nested figures
  // and the outer one had no caption at all.
  assert.equal((figure.match(/<figure/g)??[]).length,1,'the note carries one figure');
  assert.equal((figure.match(/<figcaption/g)??[]).length,1,'with one caption, the drawing\u2019s key');
});

test('Off, or unset, a donut keeps no moves in the run and has no figure',async()=>{
  for(const drawMoves of [undefined,false]){
    const run=await executeWorkflow(workflow(drawMoves),ready);
    assert.equal(run.donutMoves,undefined);
    assert.equal(figureKindFor('move',run,esc),null);
  }
});

test('The setting is a yes or a no',()=>{
  const node={id:'m',type:'donut_geomask',x:0,y:0,params:{label:'Move',innerM:20,outerM:80,seed:7,drawMoves:'yes'}};
  assert.throws(()=>validatePrivacyNode(node),/drawing of the moves/);
  validatePrivacyNode({...node,params:{...node.params,drawMoves:true}});
});

test('John Snow\u2019s example puts its drawing of the moves in the notes',()=>{
  assert.equal(geoprivacyExample().nodes.find(n=>n.id==='move').params.drawMoves,true);
});
