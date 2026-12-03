import test from 'node:test';
import assert from 'node:assert/strict';
import {readPlan,planView,withPart,markedComplete,unmarked,shellsFromLines,shellsToLines} from '../build/plan.js';

/** THE PLAN (experiment 202, the planning note; the practitioner's four answers, 2026-11-18): one part per outline slot
 *  shared by the targets; targets added or dropped after planning begins; the objectives note is the objectives part;
 *  marked complete with a version of each part, and unmarked keeping them. */
const objectives={kind:'authored',id:'o',section:'Introduction',fn:'objective',text:'Objectives',items:[{id:'a',text:'Where did it spread?'}]};
const version=async(part,at)=>({at,content:{text:part.text},digest:'x'});

test('every slot but the references is a part, the objectives held by the objectives note',()=>{
  const view=planView(['publication'],undefined,[objectives],{},0);
  assert.ok(view.parts.length>5);
  assert.ok(!view.parts.some(p=>p.role==='references'));
  const o=view.parts.find(p=>p.objectives);
  assert.equal(o.role,'objectives');assert.equal(o.text,'Where did it spread?');
  assert.equal(view.written,1);assert.equal(view.of,view.parts.length);
});

test('a part written is counted, and clearing it returns it to its template',()=>{
  let plan=withPart(undefined,'background','Why Hagelloch, and why now.');
  assert.equal(planView(['publication'],plan,[],{},0).written,1);
  plan=withPart(plan,'background','  ');
  assert.equal(plan.parts.length,0);
});

test('a dropped target keeps its written parts, unplaced, and an added one brings its parts empty',()=>{
  const plan=withPart(undefined,'background','Why Hagelloch.');
  const view=planView(['surveillance-mmwr'],plan,[],{},0);
  if(view.parts.some(p=>p.role==='background'))assert.equal(view.unplaced.length,0);
  else assert.deepEqual(view.unplaced.map(p=>p.role),['background']);
  const both=planView(['publication','surveillance-mmwr'],plan,[],{},0);
  assert.equal(both.unplaced.length,0);
  assert.ok(both.parts.length>=planView(['publication'],plan,[],{},0).parts.length);
});

test('marking complete versions every part; a change after it is said; undoing keeps the versions',async()=>{
  let plan=withPart(withPart(undefined,'background','B'),'conclusion','C');
  plan=await markedComplete(plan,'2026-11-18T12:00:00.000Z',version);
  assert.equal(plan.complete.at,'2026-11-18T12:00:00.000Z');
  assert.ok(plan.parts.every(p=>p.versions.length===1));
  assert.deepEqual(planView(['publication'],plan,[],{},0).changedSince,[]);
  plan=withPart(plan,'conclusion','C, rewritten');
  assert.deepEqual(planView(['publication'],plan,[],{},0).changedSince,['conclusion']);
  plan=unmarked(plan);
  assert.equal(plan.complete,undefined);
  assert.equal(plan.parts.find(p=>p.role==='background').versions.length,1);
});

test('read back tolerantly: a part with no role or no words is dropped, a role twice keeps the first',()=>{
  const plan=readPlan({parts:[{role:'background',text:'A'},{role:'background',text:'B'},{role:'',text:'x'},{role:'conclusion',text:''},7],
    complete:{at:'not a date'}});
  assert.deepEqual(plan,{parts:[{role:'background',text:'A'}]});
  assert.equal(readPlan({parts:[]}),undefined);
  assert.equal(readPlan('plan'),undefined);
});

test('shells are read one a line by kind, and made when a note filling the part names a component of that kind',()=>{
  const shells=shellsFromLines('map: cases by village\nChart: cases by week\na line with no kind');
  assert.deepEqual(shells.map(s=>s.kind),['map','chart','table']);
  assert.equal(shellsToLines(shells),'map: cases by village\nchart: cases by week\ntable: a line with no kind');
  const plan=withPart(undefined,'situation','What happened, week by week.',shells.slice(0,2));
  const map={kind:'machined',id:'m:description',nodeId:'m',section:'Results',text:'A map.',widget:{type:'map_output',title:'Map',version:'1'}};
  const result={kind:'authored',id:'r',section:'Results',text:'Cases rose in the north.',components:['m:description']};
  const kind={componentKind:n=>n.widget?.type==='map_output'?'map':undefined};
  const part=planView(['publication'],plan,[map,result],{},0,kind).parts.find(p=>p.role==='situation');
  assert.deepEqual(part.shells.map(s=>[s.kind,s.made]),[['map',true],['chart',false]]);
  const unnamed=planView(['publication'],plan,[map,{...result,components:[]}],{},0,kind).parts.find(p=>p.role==='situation');
  assert.equal(unnamed.shells[0].made,false);
});

test('a part that notes fill and no plan names is counted as written, not planned',()=>{
  const finding={kind:'authored',id:'f',section:'Discussion',fn:'finding',text:'The school carried it.'};
  assert.equal(planView(['publication'],undefined,[finding],{},0).unplanned,1);
  assert.equal(planView(['publication'],withPart(undefined,'principalFinding','What we found.'),[finding],{},0).unplanned,0);
});

/** A PART IS KEPT WHOLE (0.213, the silent cuts): a part was cut at 4,000 characters, in the text box, when written and
 *  when read, with nothing said. */
test('a plan part longer than 4,000 characters is kept whole, written and read',()=>{
  const words='w'.repeat(12_000);
  assert.equal(withPart(undefined,'Methods',words).parts[0].text,words);
  assert.equal(readPlan({parts:[{role:'Methods',text:words}]}).parts[0].text,words);
});
