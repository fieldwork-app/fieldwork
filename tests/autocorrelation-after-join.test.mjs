import test from 'node:test';
import assert from 'node:assert/strict';

/** SPATIAL AUTOCORRELATION BELOW A JOIN (found replaying the Brazil dengue manual, 2026-12-09). The dialog offers the
 *  columns of the layer the last run handed the step. A polygon layer made by a step was kept as a table only where it
 *  fed a table port, and Spatial autocorrelation's port takes polygons: below Join a table to the study area the column
 *  picker stayed empty however often the workflow was run, and the step could not be set up. */
const {tablesOfRun}=await import('../build/core.js');

const layer={type:'FeatureCollection',valueColumn:'LST_Day_1km',features:[
  {id:'1',name:'Angra dos Reis',value:28.1,geometry:{type:'Polygon',coordinates:[]}},
  {id:'2',name:'Aperibé',value:31.4,geometry:{type:'Polygon',coordinates:[]}}]};
const workflow={nodes:[
  {id:'join',type:'join_table_to_area',params:{}},
  {id:'test',type:'spatial_autocorrelation',params:{}}],
  edges:[{id:'e',from:'join',to:'test',port:'polygons'}]};

test('a joined layer feeding Spatial autocorrelation is kept as a table, so its dialog can offer the column',()=>{
  const tables=tablesOfRun(workflow,new Map([['join',layer]]));
  assert.ok(tables.join,'the join\'s layer is kept as a table');
  assert.equal(tables.join.valueField,'LST_Day_1km');
  assert.deepEqual(tables.join.rows.map(r=>r.value),[28.1,31.4]);
});
