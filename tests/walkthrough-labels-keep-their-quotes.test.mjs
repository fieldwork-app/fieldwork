import test from 'node:test';
import assert from 'node:assert/strict';
import {joinTableWalkthrough,meanCenterWalkthrough} from '../build/spatial-walkthroughs.js';
import {previewDrawing} from '../build/spatial-walkthroughs.js';

/** A DRAWING'S LABEL IS ESCAPED WHERE IT IS WRITTEN (2026-12-21, the review of PR #65). `draw` wrote the step's text
 *  into `aria-label` as it stood, and a step whose text opens with a quotation mark closed the attribute there: the
 *  screen reader was given nothing, and a column name a practitioner typed could carry markup of its own into the page,
 *  which `table-walkthrough.ts` assigns with `innerHTML`. */
const ariaOf=svg=>/aria-label="([^"]*)"/.exec(svg)?.[1]??'';

test('a step whose words carry quotation marks still names its drawing',()=>{
  const quoted=joinTableWalkthrough('exact').steps.filter(s=>s.text.includes('"'));
  assert.ok(quoted.length>0,'the join walkthrough quotes the names it matches');
  for(const s of quoted)assert.ok(ariaOf(s.figure.svg).length>20,`a quoted step says nothing: ${JSON.stringify(s.text.slice(0,40))}`);
});

test('a column name cannot carry markup into the drawing',()=>{
  const steps=meanCenterWalkthrough('cases" onload="alert(1)').steps;
  // The name may appear in the label as words; what it may not do is close the attribute and open one of its own.
  // The drawing's opening tag carries four attributes and ends at the label, whatever the name holds.
  for(const s of steps)assert.match(/<svg[^>]*?>/.exec(s.figure.svg)[0],
    /^<svg class="walk-drawing" viewBox="0 0 360 240" role="img" aria-label="[^"]*">$/,
    'a supplied name opened an attribute of its own');
});

test('a preview names its drawing once, not twice over',()=>{
  assert.match(previewDrawing([{kind:'result',rings:[[[[0,0],[1,0],[1,1],[0,1],[0,0]]]]}],'Two & three'),/aria-label="Two &amp; three"/);
});
