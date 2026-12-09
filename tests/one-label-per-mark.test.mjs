/** ONE LABEL PER MARK (2026-12-08). Found on a team planner's world map: two places, Africa CDC and US CDC, given a label
 *  column on the Map were named twice a few pixels apart, so each read smudged. A map names up to five marks after their
 *  records (2026-11-18), and a label column names them again. Where a layer has a label column, that is its name. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fewMarkNames,markLabel} from '../build/point-layers.js';

const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const project=c=>[100+c[0],100-c[1]];
const rows=[{id:'a',name:'Africa CDC',sourceNodeId:'places',coordinates:[38.7,9.0],attributes:{label:'Africa CDC'}},
  {id:'b',name:'US CDC',sourceNodeId:'places',coordinates:[-84.3,33.7],attributes:{label:'US CDC'}},
  {id:'c',name:'Clinic',sourceNodeId:'clinics',coordinates:[10,10]}];

test('a few marks are named after their records where no label column is chosen',()=>{
  assert.equal((fewMarkNames(rows,project,esc).match(/data-mark-name/g)||[]).length,3);
});

test('a layer with a label column is named by it alone',()=>{
  const labelField={places:'label'};
  const names=fewMarkNames(rows,project,esc,labelField);
  assert.equal((names.match(/data-mark-name/g)||[]).length,1,'only the layer with no label column');
  assert.match(names,/Clinic/);
  assert.doesNotMatch(names,/CDC/);
  // and the label column still draws its own
  assert.match(markLabel(rows[0],labelField.places,0,0,4,esc),/Africa CDC/);
});

test('more than five marks are not named',()=>{
  const many=Array.from({length:6},(_,i)=>({id:String(i),name:`P${i}`,coordinates:[i,i]}));
  assert.equal(fewMarkNames(many,project,esc),'');
});
