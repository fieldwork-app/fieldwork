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

/** THE TABLE LIMIT (the practitioner, 2026-12-20: "If 250k is tested we can use it"): every point to every candidate is a
 *  table, so it holds at most MAX_TABLE_ROWS rows, measured again on 0.235 (experiment 175). It refuses before measuring,
 *  saying the count, as every other way a table is made does; at the limit it runs. */
test('Every point to every candidate refuses past the table limit, before measuring, and runs at it',async()=>{
  const {MAX_TABLE_ROWS}=await import('../build/data-table.js');
  const layer=n=>({type:'FeatureCollection',features:Array.from({length:n},(_,i)=>({type:'Feature',id:`p${i}`,properties:{},
    geometry:{type:'Point',coordinates:[-0.15+(i%40)*0.0004,51.5+Math.floor(i/40)*0.0003]}}))});
  assert.equal(MAX_TABLE_ROWS,250_000);
  assert.throws(()=>everyPair(layer(501),layer(500),'metres'),/501 points by 500 candidates is 250,500 pairs; a table holds at most 250,000 rows/);
  assert.equal(everyPair(layer(500),layer(500),'metres').table.rowCount,250_000);
});

/** REPEATED AND MISSING NAMES (Gemini's review of PR #65, note 2, 2026-12-21). The rows are keyed by `point` and
 *  `candidate` and declared as the table's primary key, so two features sharing a name -- two facilities both called
 *  "Health Post" -- or carrying neither a name nor an id made the same key twice, and Chart refused the matrix the
 *  table exists to draw. A repeated name is numbered after its first bearer; a nameless feature is its position. */
const at=(lon,lat,properties,id)=>({type:'Feature',...(id===undefined?{}:{id}),properties,geometry:{type:'Point',coordinates:[lon,lat]}});
test('two points of the same name, and points with no name at all, each key their own row', () => {
  const same={type:'FeatureCollection',features:[
    at(-0.1366,51.5133,{name:'Health Post'},'a'),
    at(-0.1359,51.5133,{name:'Health Post'},'b'),
    at(-0.1366,51.5138,{},undefined),
    at(-0.1359,51.5138,{},undefined)]};
  const {table:t}=everyPair(same,same,'metres');
  assert.equal(t.rows.length,16);
  const keys=t.rows.map(r=>`${r.key.point}|${r.key.candidate}`);
  assert.equal(new Set(keys).size,16,'every (point, candidate) key is its own');
  assert.deepEqual([...new Set(t.rows.map(r=>r.key.point))],
    ['Health Post','Health Post (2)','Point 3','Point 4']);
  // AND CHART DRAWS IT: the refusal this note reported came from here.
  const p=pointChart(t,'heatmap',{rows:'point',along:'candidate',listed:true}).points;
  assert.deepEqual(p.order,['Health Post','Health Post (2)','Point 3','Point 4']);
  assert.deepEqual(p.xOrder,['Health Post','Health Post (2)','Point 3','Point 4']);
});

/** AND A LAYER THAT ALREADY CARRIES THE NUMBERED FORM (Gemini's review of PR #65, 2026-12-22). Counting how often a raw
 *  name has been seen says nothing about what was emitted, so "Clinic", "Clinic", "Clinic (2)" numbered the second
 *  Clinic into the name the third already had: the same key twice, which is the refusal the labels exist to prevent. */
test('a name that is already the numbered form of another does not collide with it', () => {
  const layer={type:'FeatureCollection',features:[
    at(-0.1366,51.5133,{name:'Clinic'},'a'),
    at(-0.1359,51.5133,{name:'Clinic'},'b'),
    at(-0.1366,51.5138,{name:'Clinic (2)'},'c'),
    at(-0.1359,51.5138,{name:'Clinic (3)'},'d')]};
  const {table:t}=everyPair(layer,layer,'metres');
  assert.equal(t.rows.length,16);
  assert.equal(new Set(t.rows.map(r=>`${r.key.point}|${r.key.candidate}`)).size,16,'every key is its own');
  const labels=[...new Set(t.rows.map(r=>r.key.point))];
  assert.equal(new Set(labels).size,4,'four features, four labels');
  // The first bearer keeps its name, the one already called "Clinic (2)" keeps that, and the repeat climbs past both.
  assert.deepEqual(labels,['Clinic','Clinic (4)','Clinic (2)','Clinic (3)']);
});
