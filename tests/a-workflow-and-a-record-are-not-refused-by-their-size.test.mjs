/** A WORKFLOW AND A RECORD ARE NOT REFUSED BY THEIR SIZE (0.228, 2026-12-12). `validateWorkflow` refused a workflow of
 *  more than 50 steps or 100 connections, whole, and a point record of more than 50 attributes, since the first commit,
 *  with no decision behind either. Pushed in item 5, 385 steps and 384 connections ran; the practitioner lifted both the
 *  same day. What a record's values may be (scalars, text to 1,000 characters, names to 100) is unchanged. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow} from '../build/core.js';

const P=(id,c)=>({type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:c}});
const fc=f=>({type:'FeatureCollection',features:f});

test('a workflow of 387 steps and 258 connections is taken whole', () => {
  const nodes=[],edges=[];
  for(let i=0;i<129;i++){
    const x=(i%20)*400,y=Math.floor(i/20)*600;
    nodes.push({id:`o${i}`,type:'point_input',x,y,params:{label:`From ${i}`,data:fc([P(`a${i}`,[30,1])])}},
      {id:`d${i}`,type:'point_input',x,y:y+200,params:{label:`To ${i}`,data:fc([P(`b${i}`,[30.1,1])])}},
      {id:`m${i}`,type:'measure_distance',x:x+200,y:y+100,params:{label:`Distance ${i}`,unit:'kilometres'}});
    edges.push({id:`e${i}a`,from:`o${i}`,to:`m${i}`,port:'points'},{id:`e${i}b`,from:`d${i}`,to:`m${i}`,port:'candidates'});
  }
  const w=validateWorkflow({schema:'fieldwork/workflow/1',name:'Many',nodes,edges});
  assert.equal(w.nodes.length,387);
  assert.equal(w.edges.length,258);
});

test('a point record of 200 attributes keeps every one', () => {
  const properties={name:'Clinic'};
  for(let i=0;i<200;i++)properties[`count_${i}`]=i;
  const w=validateWorkflow({schema:'fieldwork/workflow/1',name:'Wide',edges:[],
    nodes:[{id:'p',type:'point_input',x:0,y:0,params:{label:'Clinics',data:fc([{...P('c1',[30,1]),properties}])}}]});
  const kept=w.nodes[0].params.data.features[0].properties;
  assert.equal(Object.keys(kept).length,201);
  assert.equal(kept.count_199,199);
});

test('what a record value may be still holds', () => {
  const one=props=>({schema:'fieldwork/workflow/1',name:'W',edges:[],
    nodes:[{id:'p',type:'point_input',x:0,y:0,params:{label:'L',data:fc([{...P('c1',[30,1]),properties:{name:'c',...props}}])}}]});
  assert.throws(()=>validateWorkflow(one({note:'x'.repeat(1001)})),/text up to 1,000 characters/);
  assert.throws(()=>validateWorkflow(one({nested:{a:1}})),/scalar attributes/);
  assert.throws(()=>validateWorkflow(one({['k'.repeat(101)]:1})),/scalar attributes/);
});
