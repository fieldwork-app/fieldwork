import test from 'node:test';
import assert from 'node:assert/strict';
import {geoprivacyExample} from '../build/geoprivacy-example.js';
import {executeWorkflow,outputOf} from '../build/core.js';
import {pointChart} from '../build/chart-points.js';
import {spatialK,moveDonut} from '../build/geoprivacy.js';
import {everyPair} from '../build/distance-matrix.js';

/** A DISPLACEMENT MATRIX (TODO item 21's plan, 2026-12-20; the practitioner: "Can a donut geomask of a data set be
 *  presented visually as a displacement matrix?"): Measure distance from the originals to EVERY moved point is one row a
 *  pair, in the layers' order, and Chart draws it as a heat map with rows and columns in that order, so each moved
 *  point's own original is on the diagonal. Its counts agree with the donut's own spatial k. */
const homes=[[-0.1366,51.5133],[-0.1359,51.5133],[-0.1366,51.5138],[-0.1359,51.5138],[-0.1362,51.5130]];
const located=geoprivacyExample().nodes.find(n=>n.id==='locations');
const points={type:'FeatureCollection',features:homes.map((c,i)=>({type:'Feature',id:`h${i+1}`,properties:{name:`Home ${i+1}`},geometry:{type:'Point',coordinates:c}}))};
const workflow={schema:'fieldwork/workflow/1',name:'matrix',nodes:[
  {...located,id:'homes',params:{...located.params,label:'Homes',data:points}},
  {id:'move',type:'donut_geomask',x:0,y:0,params:{label:'Move',innerM:20,outerM:80,seed:7,radialDraw:'area'}},
  {id:'matrix',type:'measure_distance',x:0,y:0,params:{label:'Every pair',unit:'metres',every:true}}],
  edges:[{id:'a',from:'homes',to:'move',port:'points'},{id:'b',from:'homes',to:'matrix',port:'points'},{id:'c',from:'move',to:'matrix',port:'candidates'}]};
const ready=async()=>[];
const moved=moveDonut(points,workflow.nodes[1].params);
const {table}=everyPair(points,moved,'metres');

test('Measure distance to every candidate is a table, one row a pair, in the layers\u2019 order',async()=>{
  assert.equal(outputOf(workflow.nodes[2]),'table');
  assert.equal(outputOf({...workflow.nodes[2],params:{unit:'metres'}}),'distances','the nearest, as before');
  assert.equal(table.rows.length,25);
  assert.deepEqual(table.keys,['point','candidate']);
  assert.equal(table.valueField,'metres');
  assert.deepEqual(table.rows.slice(0,5).map(r=>r.key.candidate),['Moved location 1','Moved location 2','Moved location 3','Moved location 4','Moved location 5']);
  for(let i=0;i<5;i++){const own=table.rows[i*5+i].value;assert.ok(own>=20-0.01&&own<=80+0.01,`Home ${i+1}: ${own}`);}
  const nearer=[0,1,2,3,4].map(j=>{const own=table.rows[j*5+j].value;return [0,1,2,3,4].filter(i=>i!==j&&table.rows[i*5+j].value<own).length;});
  const k=spatialK(points,moved);
  assert.equal(k.ownNearest,nearer.filter(c=>c===0).length,'the matrix and the kernel agree');
  // A run reaches it: the table output is drawn, and nothing is left unfinished.
  const run=await executeWorkflow({...workflow,nodes:[...workflow.nodes,{id:'show',type:'table_output',x:0,y:0,params:{label:'Matrix'}}],
    edges:[...workflow.edges,{id:'d',from:'matrix',to:'show',port:'table'}]},ready);
  assert.deepEqual(run.unfinished??[],[]);
  assert.ok(run.outputs.some(o=>o.nodeId==='show'));
});

test('Chart\u2019s heat map keeps a matrix in the table\u2019s order when asked, and by median otherwise',()=>{
  const p=pointChart(table,'heatmap',{rows:'point',along:'candidate',listed:true}).points;
  assert.deepEqual(p.order,['Home 1','Home 2','Home 3','Home 4','Home 5']);
  assert.deepEqual(p.xOrder,['Moved location 1','Moved location 2','Moved location 3','Moved location 4','Moved location 5']);
  assert.equal(pointChart(table,'heatmap',{rows:'point',along:'candidate'}).points.xOrder,undefined);
});
