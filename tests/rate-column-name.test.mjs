/** RATE NAMES ITS ROWS BY THE COLUMN GROUPED BY (the practitioner, 2026-12-08, accepting the suggestion): grouped by
 *  month, the column is `month`, not `group`; banded by age, `age band`; not grouped, `all`. A workflow saved before,
 *  whose next step reads `group`, reads the new name when it is opened. Made-up counts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {computeRate,rateTable,rateChart} from '../build/rate.js';
import {validateWorkflow} from '../build/core.js';

const records=[
  {id:'a',properties:{month:'2026-01',age:3,cases:4,people:100}},
  {id:'b',properties:{month:'2026-01',age:7,cases:2,people:50}},
  {id:'c',properties:{month:'2026-02',age:12,cases:6,people:150}}];
const options=extra=>({numeratorField:'cases',denominatorField:'people',denominatorUnit:'people',rateKind:'proportion',
  multiplier:100,minimumDenominator:1,numeratorPeriod:'January to February 2026',denominatorVintage:'2026',...extra});

test('grouped by month, the rate table\'s column is month',()=>{
  const table=rateTable(computeRate(records,options({groupBy:'month'})));
  assert.deepEqual(table.keys,['month']);
  assert.deepEqual(table.rows.map(r=>r.key.month),['2026-01','2026-02']);
  assert.equal(rateChart(computeRate(records,options({groupBy:'month'}))).categoryTitle,'month');
});

test('banded by age, the column is age band; not grouped, all',()=>{
  assert.deepEqual(rateTable(computeRate(records,options({groupBy:'age',bandWidth:5}))).keys,['age band']);
  assert.deepEqual(rateTable(computeRate(records,options({}))).keys,['all']);
});

test('with its interval, the column beside statistic is still month',()=>{
  assert.deepEqual(rateTable(computeRate(records,options({groupBy:'month',interval:true}))).keys,['month','statistic']);
});

test('a saved workflow whose next step reads group reads month when it is opened',()=>{
  const workflow={schema:'fieldwork/workflow/1',name:'Rates by month',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Cases',keys:['month'],valueField:'cases',
      data:{kind:'data-table',keys:['month'],valueField:'cases',rows:[],rowCount:0,missingValueCount:0}}},
    {id:'r',type:'rate',x:0,y:0,params:{label:'Rate',source:'table',numeratorField:'cases',denominatorField:'people',
      groupBy:'month',denominatorUnit:'people',rateKind:'proportion',multiplier:100,minimumDenominator:1,
      numeratorPeriod:'January to February 2026',denominatorVintage:'2026'}},
    {id:'j',type:'relate_table',x:0,y:0,params:{label:'Relate',leftOn:'month',rightOn:'group'}}],
    edges:[{id:'e1',from:'t',to:'r',port:'records'},{id:'e2',from:'t',to:'j',port:'records'},{id:'e3',from:'r',to:'j',port:'related'}]};
  const opened=validateWorkflow(JSON.parse(JSON.stringify(workflow)));
  assert.equal(opened.nodes.find(n=>n.id==='j').params.rightOn,'month');
  assert.equal(opened.nodes.find(n=>n.id==='j').params.leftOn,'month');
});

test('a saved join onto the study area, and a step beside a design, read month too',()=>{
  // Found 2026-12-08 by the lab's fixture builders: Snow's and Rio's choropleths join Rate's table to the study area,
  // a step with two inputs, and their key stayed `group`, so the join stopped on "The table has no column".
  const workflow={schema:'fieldwork/workflow/1',name:'Rates by month',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Cases',keys:['month'],valueField:'cases',
      data:{kind:'data-table',keys:['month'],valueField:'cases',rows:[],rowCount:0,missingValueCount:0}}},
    {id:'r',type:'rate',x:0,y:0,params:{label:'Rate',source:'table',numeratorField:'cases',denominatorField:'people',
      groupBy:'month',denominatorUnit:'people',rateKind:'proportion',multiplier:100,minimumDenominator:1,
      numeratorPeriod:'January to February 2026',denominatorVintage:'2026'}},
    {id:'a',type:'study_area',x:0,y:0,params:{source:'drawn',label:'Area',selectionMode:'polygon',geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,1],[0,0]]]}}},
    {id:'j',type:'join_table_to_area',x:0,y:0,params:{label:'Join',keyField:'group',normalisation:'exact'}}],
    edges:[{id:'e1',from:'t',to:'r',port:'records'},{id:'e2',from:'r',to:'j',port:'records'},{id:'e3',from:'a',to:'j',port:'area'}]};
  const opened=validateWorkflow(JSON.parse(JSON.stringify(workflow)));
  assert.equal(opened.nodes.find(n=>n.id==='j').params.keyField,'month');
});

test('a column named in a list of objects is renamed; a label or a value that reads group is not (Gemini, PR #38)',async()=>{
  const {migrateRateKeyName}=await import('../build/rate.js');
  const workflow={nodes:[
    {id:'r',type:'rate',params:{groupBy:'month'}},
    {id:'k',type:'apply_ruleset',params:{label:'group',authored:{title:'By group',fields:[{attribute:'group',predicate:'urn:x',kind:'term',label:'group'}]}}},
    {id:'s',type:'select_rows',params:{label:'Rows',keyColumn:'group',values:['group']}}],
    edges:[{from:'r',to:'k',port:'records'},{from:'r',to:'s',port:'records'}]};
  migrateRateKeyName(workflow);
  const k=workflow.nodes[1].params,s=workflow.nodes[2].params;
  assert.equal(k.authored.fields[0].attribute,'month');
  assert.equal(k.authored.fields[0].label,'group');
  assert.equal(k.label,'group');
  assert.equal(s.keyColumn,'month');
  assert.deepEqual(s.values,['group']);
});
