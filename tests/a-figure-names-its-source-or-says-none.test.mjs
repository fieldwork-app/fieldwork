import test from 'node:test';
import assert from 'node:assert/strict';
import {chartSourceNote} from '../build/chart-vega.js';
import {mapPresentation} from '../build/map-communication.js';

/** A FIGURE'S SOURCE LINE IS ITS SOURCE, OR SAYS THERE IS NONE (0.231 item 6; the practitioner, 2026-12-14: "name source when
 *  written, otherwise say \"no source\""). A chart's default named the step before it, "Source: Tabular data.", and a
 *  map's its inputs' labels, "Sources: Registry hospitals, AR6 projection sites": the names of steps, not sources. */
const workflow={schema:'fieldwork/workflow/1',name:'W',nodes:[
  {id:'t',type:'point_input',x:0,y:0,params:{label:'Registry hospitals',data:{type:'FeatureCollection',features:[]}}},
  {id:'m',type:'map_output',x:300,y:0,params:{label:'Map'}}],edges:[{id:'e',from:'t',to:'m',port:'points'}]};
const output={nodeId:'m',type:'map_output',features:[],method:''};

test('a chart with no source written says No source, not the step before it',()=>{
  assert.equal(chartSourceNote({},'t','Tabular data'),'No source.');
  assert.equal(chartSourceNote({sourceNote:'Source: Snow 1855.'},'t','Tabular data'),'Source: Snow 1855.');
});
test('a map with no source written says No source, not its inputs’ labels',()=>{
  const said=mapPresentation(workflow.nodes[1],output,workflow).sourceNote;
  assert.match(said,/^No source\b/);
  assert.doesNotMatch(said,/Registry hospitals/);
  const written={...workflow.nodes[1],params:{...workflow.nodes[1].params,mapSourceNote:'Department of Health registry, September 2026'}};
  assert.match(mapPresentation(written,output,workflow).sourceNote,/^Department of Health registry/);
});
