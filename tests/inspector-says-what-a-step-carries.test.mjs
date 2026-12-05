import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {bboxPolygon,newStudyArea,blankWorkflow} from '../build/study-area.js';
import {newAreaMeasurement} from '../build/area-measurement.js';
import {executeWorkflow} from '../build/core.js';

/* WHAT A STEP CARRIES, COUNTED (0.215). The practitioner, 2026-12-05: "for inspector panels can we make it show counts
 * of what it carries? Example 1,000 points, 20 polygons, 200 rows, etc?" Each step's output is counted by its shape, and
 * the count is the first line of its Inspector's Result. */
const r=await build({absWorkingDir:process.cwd(),entryPoints:['src/carried.ts'],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const {carried}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
const pt=(x,y)=>({type:'Feature',properties:{},geometry:{type:'Point',coordinates:[x,y]}});

test('points, lines and polygons are counted by their geometry',()=>{
  assert.equal(carried({type:'FeatureCollection',features:Array.from({length:1000},(_,i)=>pt(i/1000,0))}),'1,000 points');
  assert.equal(carried({type:'FeatureCollection',features:[pt(0,0)]}),'1 point');
  const poly={type:'Feature',properties:{},geometry:bboxPolygon(0,0,1,1)};
  assert.equal(carried({type:'FeatureCollection',features:[...Array(20).fill(poly),pt(0,0),pt(1,1)]}),'20 polygons and 2 points');
  assert.equal(carried({kind:'lines',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[[0,0],[1,1]]}}]}),'1 line');
  assert.equal(carried({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:null}]}),'1 record without a location');
});

test('a table its rows and columns, a network its junctions and streets, a raster its cells',()=>{
  assert.equal(carried({kind:'data-table',keys:['a','b','c'],rows:[],rowCount:200}),'200 rows in 3 columns');
  // A table's value column is a column too: an epidemic curve is its days and its cases.
  assert.equal(carried({kind:'data-table',keys:['day'],valueField:'cases',rows:[],rowCount:87}),'87 rows in 2 columns');
  assert.equal(carried({nodes:[{},{},{}],edges:[{},{}],source:'s'}),'3 junctions and 2 directed streets');
  assert.equal(carried({metadata:{width:10,height:5},values:new Float32Array(50),asset:{}}),'50 cells');
  assert.equal(carried({rows:[{},{}],unit:'metres'}),'2 rows');
  assert.equal(carried(undefined),undefined);assert.equal(carried(42),undefined);
});

test('a study area its units and parts, and the run keeps each step\'s count',async()=>{
  assert.equal(carried({kind:'study-area',boundary:{type:'MultiPolygon',coordinates:[bboxPolygon(0,0,1,1).coordinates,bboxPolygon(2,0,3,1).coordinates,bboxPolygon(4,0,5,1).coordinates]},
    units:[{id:'a',name:'A'},{id:'a',name:'A'},{id:'b',name:'B'}]}),'2 units in 3 parts');
  assert.equal(carried({kind:'study-area',boundary:bboxPolygon(0,0,1,1)}),'1 outline');
  const w=blankWorkflow();w.nodes=[{...newStudyArea(),id:'source',x:0,y:0},{...newAreaMeasurement(),id:'measure',x:300,y:0}];
  w.nodes[0].params.geometry=bboxPolygon(30,1.5,30.5,2);w.edges=[{id:'link',from:'source',to:'measure',port:'area'}];
  const run=await executeWorkflow(w,async()=>[{subject:'urn:fieldwork:area:source',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}]);
  assert.equal(run.carried?.source,'1 outline');assert.equal(run.carried?.measure,'1 outline');
});
