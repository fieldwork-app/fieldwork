import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {parseCSV} from '../build/input-data.js';
import {dataTable} from '../build/data-table.js';

/** A COUNT SHADED ON AREAS IS FLAGGED (0.231 item 3, experiment 256's step 4). A count of cases shaded on areas of
 *  different sizes and populations shows where the areas are big or full of people as much as where cases are common.
 *  The map is drawn as asked, and the step says it: a data issue on the Map, never a refusal. Built as Salmonella's
 *  Länder map is: a count of the cases by Land, brought beside the Länder, summed, joined and shaded. */
/** A POLYGON LAYER A RUN COMPUTES OFFERS ITS COLUMNS TO THE RULES AFTER IT (gis-2, 2026-12-25). Found building the Manila
 *  example's ninth workflow: Sample a raster over each hospital's circle gives a polygon layer, and an Apply ruleset fed
 *  by it was told "Connect the records these rules read" with the records connected. The run recorded the columns of a
 *  GeoJSON FeatureCollection only, and a polygon layer is not one. Here the polygon layer is a table joined to areas. */
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const cases=dataTable(parseCSV('id,district,age\n1,North,4\n2,North,30\n3,South,51'),{keys:['id','district'],valueField:'age'});
const districts=dataTable(parseCSV('district,code,people\nNorth,n,1000\nSouth,s,4000'),{keys:['district','code'],valueField:'people'});
const square=(x,y)=>[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]];
const area={id:'area',type:'study_area',x:0,y:400,params:{label:'Two districts',source:'drawn',selectionMode:'polygon',
  geometry:{type:'MultiPolygon',coordinates:[square(30,0),square(31,0)]},
  boundary:{boundaryID:'TST-ADM1-1',unitID:'n s',unitName:'North, South',source:'test',licence:'CC BY 4.0',
    units:[{id:'n',name:'North'},{id:'s',name:'South'}]}}};
const workflow=(shaded)=>validateWorkflow({schema:'fieldwork/workflow/1',name:'Cases on districts',nodes:[
  {id:'cases',type:'table_input',x:0,y:0,params:{label:'Cases',keys:cases.keys,valueField:'age',data:cases}},
  {id:'count',type:'group_table',x:200,y:0,params:{label:'Cases by district',by:['district'],aggregate:'count'}},
  {id:'districts',type:'table_input',x:0,y:200,params:{label:'Districts',keys:districts.keys,valueField:'people',data:districts}},
  {id:'beside',type:'relate_table',x:400,y:100,params:{label:'Each district with its cases',on:'district',bring:'rows',bringAs:'cases',normalisation:'exact'}},
  {id:'sum',type:'group_table',x:600,y:100,params:{label:'Cases in each district',by:['district','code'],aggregate:shaded,total:'cases'}},
  area,
  {id:'join',type:'join_table_to_area',x:800,y:100,params:{label:'Cases on the districts',keyField:'district',normalisation:'exact'}},
  {id:'map',type:'map_output',x:1000,y:100,params:{label:'Cases by district',basemap:'none'}}],
  edges:[{id:'a',from:'cases',to:'count',port:'records'},{id:'b',from:'districts',to:'beside',port:'records'},
    {id:'c',from:'count',to:'beside',port:'related'},{id:'d',from:'beside',to:'sum',port:'records'},
    {id:'e',from:'sum',to:'join',port:'records'},{id:'f',from:'area',to:'join',port:'area'},{id:'g',from:'join',to:'map',port:'polygons'}]});

test('a computed polygon layer\u2019s columns are recorded by the run, named and of their kind',async()=>{
  const run=await executeWorkflow(workflow('sum'),reason);
  const columns=run.pointColumns?.join;
  assert.ok(columns,`the join's columns are recorded; recorded for ${Object.keys(run.pointColumns??{}).join(', ')||'nothing'}`);
  const kinds=Object.fromEntries(columns.map(c=>[c.attribute,c.kind]));
  assert.equal(kinds.cases,'number',JSON.stringify(columns));
});
