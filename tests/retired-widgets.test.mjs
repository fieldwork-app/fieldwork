/** REACHABLE CORRIDOR AND TRAVEL TIME BAND, RETIRED 2026-12-11 into Network isochrone
 *  (docs/audits/reachable-corridor-retired.md). Neither can be rewritten as one other step, so a saved workflow holding
 *  either refuses to open and names the step, rather than failing further in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow,TYPES} from '../build/core.js';

const holding=(node)=>({schema:'fieldwork/workflow/1',name:'Saved before 0.227',nodes:[node],edges:[]});

test('a saved workflow holding Reachable corridor refuses to open, naming it',()=>{
  assert.throws(()=>validateWorkflow(holding({id:'c',type:'reachable_corridor',x:0,y:0,
    params:{label:'Reachable corridor',bufferM:25,zone:30,hemisphere:'north'}})),
  /Reachable corridor, which was retired and cannot be replaced/);
});

test('a saved workflow holding Travel time band refuses to open, naming it',()=>{
  assert.throws(()=>validateWorkflow(holding({id:'b',type:'travel_time_band',x:0,y:0,
    params:{label:'Travel time band',minutes:5}})),
  /Travel time band, which was retired and cannot be replaced/);
});

test('both are described as retired, pointing to Network isochrone',()=>{
  assert.match(TYPES.reachable_corridor.description,/^Retired — Network isochrone/);
  assert.match(TYPES.travel_time_band.description,/^Retired — Network isochrone/);
});
