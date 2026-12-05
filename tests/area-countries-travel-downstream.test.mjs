import test from 'node:test';
import assert from 'node:assert/strict';
import {bboxPolygon,newStudyArea,blankWorkflow} from '../build/study-area.js';
import {newAreaMeasurement} from '../build/area-measurement.js';
import {executeWorkflow} from '../build/core.js';

/* A STUDY AREA'S COUNTRIES, CARRIED DOWNSTREAM (0.215). The practitioner, 2026-12-05: "When study area spans more than
 * one country are the country IDs passed on downstream?" The study area stated them; what it gave the steps after it
 * held its outline and its units, each with the index of a level that was not passed on, and no country at all. */
test('the area a step receives states its countries, and each unit its own',async()=>{
  const w=blankWorkflow();
  w.nodes=[{...newStudyArea(),id:'source',x:0,y:0},{...newAreaMeasurement(),id:'measure',x:300,y:0}];
  const a=w.nodes[0].params;
  a.geometry={type:'MultiPolygon',coordinates:[bboxPolygon(31,4,31.5,4.5).coordinates,bboxPolygon(30,1.5,30.5,2).coordinates]};
  a.boundary={boundaryID:'SSD-ADM1-1',unitID:'SSD-CE COD-IT',unitName:'Central Equatoria, Ituri',source:'a; b',licence:'x; y',
    licenceSource:'',yearRepresented:'2020',canonical:'States',retrievedFrom:'',retrievedAt:'',vertices:10,
    units:[{id:'SSD-CE',name:'Central Equatoria',level:0},{id:'COD-IT',name:'Ituri',level:1}],
    levels:[{boundaryID:'SSD-ADM1-1',source:'a',licence:'x',licenceSource:'',yearRepresented:'2020',canonical:'States',retrievedFrom:'',retrievedAt:''},
      {boundaryID:'COD-ADM1-2',source:'b',licence:'y',licenceSource:'',yearRepresented:'2020',canonical:'Provinces',retrievedFrom:'',retrievedAt:''}]};
  w.edges=[{id:'link',from:'source',to:'measure',port:'area'}];
  const ready=async()=>[{subject:'urn:fieldwork:area:source',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];
  const {outputs}=await executeWorkflow(w,ready);
  const area=outputs[0];
  assert.deepEqual(area.countries,['SSD','COD']);
  assert.deepEqual(area.units.map(u=>[u.name,u.country]),[['Central Equatoria','SSD'],['Ituri','COD']]);
});

test('an area of one country states it; a drawn area states what it was given, or nothing',async()=>{
  const w=blankWorkflow();w.nodes=[{...newStudyArea(),id:'source',x:0,y:0},{...newAreaMeasurement(),id:'measure',x:300,y:0}];
  w.nodes[0].params.geometry=bboxPolygon(30,1.5,30.5,2);
  w.edges=[{id:'link',from:'source',to:'measure',port:'area'}];
  const ready=async()=>[{subject:'urn:fieldwork:area:source',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];
  assert.equal((await executeWorkflow(w,ready)).outputs[0].countries,undefined);
  w.nodes[0].params.countries=['COD'];
  assert.deepEqual((await executeWorkflow(w,ready)).outputs[0].countries,['COD']);
});
