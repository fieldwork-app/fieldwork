import test from 'node:test';
import assert from 'node:assert/strict';
import {templateFrom} from '../build/workflow-template.js';

// The practitioner, 2026-10-21, with North Kivu built and Ituri to build: "can the workflow be
// imported as a template to be filled up?" The method, not the material -- and the sources kept,
// which they asked for by name.
const workflow={schema:'fieldwork/workflow/1',id:'w',name:'Health Facilities North Kivu',
  projectId:'p1',workflowKey:'p1/w1',exampleId:'blank',
  nodes:[
    {id:'scope',type:'study_area',x:0,y:0,params:{label:'My study area',source:'drawn',
      selectionMode:'polygon',geometry:{type:'Polygon',coordinates:[[[0,0],[0,1],[1,1],[0,0]]]},
      boundary:{boundaryID:'COD-ADM1-63176286',unitID:'COD-ADM1-1',unitName:'Nord-Kivu'},
      revisions:[{at:'2026-10-20'}]}},
    {id:'osm',type:'find_health_facilities',x:0,y:0,params:{label:'OSM Health Facilities',
      source:'openstreetmap',radiusKm:5,
      data:{type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{},geometry:null}]},
      retrieved:{source:'openstreetmap-live',kept:431}}},
    {id:'clip',type:'clip_points_to_area',x:0,y:0,params:{label:'Points inside the area',
      keepBoundary:true,showExcluded:true}},
    {id:'dedup',type:'deduplicate_records',x:0,y:0,params:{label:'Deduplicated records',
      nameField:'name',nameMatch:'fuzzy',fuzzyThreshold:0.88,blockDistanceM:500,nearDistanceM:50,
      matchThreshold:2,reviewThreshold:1,
      decisions:[{key:'osm:a|hdx:b',decision:'match',reason:'Same compound',signature:'sig'}]}},
  ],edges:[{id:'e1',from:'scope',to:'clip',port:'area'},{id:'e2',from:'osm',to:'clip',port:'points'}]};

test('the shape of the investigation survives, with its own identity',()=>{
  const {workflow:t}=templateFrom(workflow,{name:'Health Facilities Ituri',projectId:'p1',workflowKey:'p1/w2'});
  assert.deepEqual(t.nodes.map(n=>n.type),['study_area','find_health_facilities','clip_points_to_area','deduplicate_records']);
  assert.deepEqual(t.edges,workflow.edges,'every wire comes across');
  // Its own identity, so saving it cannot write over the workflow it was taken from.
  assert.equal(t.workflowKey,'p1/w2');
  assert.equal(t.name,'Health Facilities Ituri');
  assert.equal(t.exampleId,undefined);
  assert.equal(workflow.workflowKey,'p1/w1','and the original is untouched');
});

test('settings are kept, including the sources the practitioner asked to keep',()=>{
  const {workflow:t}=templateFrom(workflow,{name:'Ituri',workflowKey:'p1/w2'});
  const node=id=>t.nodes.find(n=>n.id===id).params;
  assert.equal(node('osm').source,'openstreetmap','ask the same source again');
  assert.equal(node('osm').radiusKm,5);
  assert.equal(node('clip').keepBoundary,true);
  assert.equal(node('dedup').fuzzyThreshold,0.88);
  assert.equal(node('dedup').blockDistanceM,500);
  assert.equal(node('dedup').matchThreshold,2);
  assert.equal(node('scope').selectionMode,'polygon','how you draw is a setting');
});

test('material is cleared: a geometry, records, and judgements about those records',()=>{
  const {workflow:t,cleared}=templateFrom(workflow,{name:'Ituri',workflowKey:'p1/w2'});
  const node=id=>t.nodes.find(n=>n.id===id).params;
  // null, not absent: "no area chosen yet" is what a drawn study area spells as null, and the
  // validator requires the key to be there.
  assert.equal(node('scope').geometry,null,'another province is another outline');
  assert.equal(node('scope').boundary,undefined);
  assert.deepEqual(node('scope').revisions,[]);
  // The collection goes WITH its retrieval record: Find health facilities refuses to hold records
  // with no account of where they came from, and an empty collection is still a collection.
  assert.equal(node('osm').data,undefined,'the records are what will be fetched again');
  assert.equal(node('osm').retrieved,undefined);
  assert.deepEqual(node('dedup').decisions,[],'a judgement was about those records, not these');
  // And it says what it cleared rather than leaving it to be noticed.
  assert.deepEqual(cleared.map(c=>c.nodeId).sort(),['dedup','osm','scope']);
  assert.ok(cleared.find(c=>c.nodeId==='scope').keys.includes('geometry'));
});

test('a parameter that was already empty is not reported as cleared',()=>{
  const bare=structuredClone(workflow);
  bare.nodes=[{id:'dedup',type:'deduplicate_records',x:0,y:0,
    params:{label:'Deduplicated records',nameField:'name',decisions:[]}}];
  bare.edges=[];
  const {cleared}=templateFrom(bare,{name:'Ituri',workflowKey:'p1/w2'});
  assert.deepEqual(cleared,[],'saying it cleared something it did not would overstate the template');
});

// EVERY TEMPLATE MUST BE A WORKFLOW. Reported 2026-10-21: "The Health Facilities North Kivu ·
// template workflow won't load so can't be deleted." Clearing by deleting the key left a street
// network without `data.nodes`, a drawn study area without the `geometry` the validator requires,
// and Summarize points to polygon without its `boundary` SETTING -- and nothing validated the
// result, so it was saved and could then never be opened.
test('a template of every worked example is a workflow the application will open',async()=>{
  const {EXAMPLE_TEMPLATES}=await import('../build/example-templates.js');
  const {validateWorkflow}=await import('../build/core.js');
  for(const [key,build] of Object.entries(EXAMPLE_TEMPLATES)){
    const source=validateWorkflow(build());
    const {workflow:made}=templateFrom(source,{name:`${key} · template`,projectId:'p1',workflowKey:'p1/w9'});
    assert.doesNotThrow(()=>validateWorkflow(structuredClone(made)),`${key} produced a template the validator refuses`);
    assert.equal(made.nodes.length,source.nodes.length,`${key} lost nodes`);
  }
});

test('a setting that shares a name with material is kept', ()=>{
  const source={schema:'fieldwork/workflow/1',id:'w',name:'n',nodes:[
    {id:'s',type:'summarize_points_to_polygon',x:0,y:0,params:{label:'Summarize',boundary:'include',valueField:''}}],edges:[]};
  const {workflow:made}=templateFrom(source,{name:'t',workflowKey:'p1/w2'});
  assert.equal(made.nodes[0].params.boundary,'include');
});

test('cleared material keeps the shape its readers expect',()=>{
  const source={schema:'fieldwork/workflow/1',id:'w',name:'n',nodes:[
    {id:'net',type:'network_input',x:0,y:0,params:{label:'Street network',data:{nodes:[{id:1}],edges:[{a:1}]},maxNodes:9000}},
    {id:'area',type:'study_area',x:0,y:0,params:{label:'Area',source:'drawn',selectionMode:'polygon',
      geometry:{type:'Polygon',coordinates:[[[0,0],[0,1],[1,1],[0,0]]]}}}],edges:[]};
  const {workflow:made}=templateFrom(source,{name:'t',workflowKey:'p1/w3'});
  assert.deepEqual(made.nodes[0].params.data,{nodes:[],edges:[]});
  assert.equal(made.nodes[0].params.maxNodes,9000);
  assert.equal(made.nodes[1].params.geometry,null);
});

// A RASTER'S KEPT WINDOW GOES WHOLE (2026-11-19). The practitioner, making a template of the population example's Botswana
// workflow to try it on DR Congo: "could not be made: Invalid retained raster asset or metadata". Emptying the window's one
// list, its position, kept a raster with no place on the ground. Every workflow of every example checked out beside this
// repository that holds a raster is made into a template here, and the template must be one the application opens.
test('a template of every example workflow holding a raster can be made and opened, with no raster in it',async()=>{
  const {existsSync,readFileSync,readdirSync}=await import('node:fs');
  const {gunzipSync}=await import('node:zlib');
  const {validateWorkflow}=await import('../build/core.js');
  const {hydrateWorkflow}=await import('../build/project.js');
  const root=new URL('../../',import.meta.url);
  const bundles=readdirSync(root).filter(d=>d.startsWith('example-')).map(d=>new URL(`${d}/fieldwork-project.json.gz`,root)).filter(existsSync);
  let checked=0;
  for(const bundle of bundles){
    // A BUNDLE'S WORKFLOWS ARE READ AS IMPORT READS THEM (2026-12-10): an export since the payload store keeps tables
    // and areas once, under payloads, and each node holds a reference, so a workflow is whole only once hydrated.
    const {workflows,payloads={}}=JSON.parse(gunzipSync(readFileSync(bundle)).toString('utf8'));
    for(const entry of workflows){
      const source=hydrateWorkflow(entry.document??entry,payloads,true);
      if(!source.nodes?.some(n=>n.params?.asset))continue;
      const {workflow:made,cleared}=templateFrom(validateWorkflow(structuredClone(source)),{name:`${source.name} · template`,workflowKey:'p/template'});
      const opened=validateWorkflow(structuredClone(made));
      assert.ok(opened.nodes.every(n=>!n.params.asset),`${source.name}: no raster travels`);
      assert.ok(cleared.some(c=>c.keys.includes('asset')),`${source.name}: the raster is named as cleared`);
      checked++;
    }
  }
  // CI checks out some example repositories and not others: the floor holds only where the population example is here.
  if(!existsSync(new URL('example-population-models-census/fieldwork-project.json.gz',root)))return;
  assert.ok(checked>=2,`at least the population example's two workflows, found ${checked}`);
});

// A FIGURE'S SUBTITLE IS THE ORIGINAL'S FINDING (2026-11-20): cleared in a copy, said as cleared; its title stays.
test('a chart\'s and a map\'s subtitles are cleared in a copy, their titles kept',()=>{
  const w={schema:'fieldwork/workflow/1',name:'Botswana',workflowKey:'p/1',nodes:[
    {id:'chart',type:'chart_output',x:0,y:0,params:{label:'Shares',chartTitle:'Each {unit}’s share of {country}’s people',
      subtitle:'WorldPop and GRID3 spread census counts by district, so their shares follow the census.'}},
    {id:'map',type:'map_output',x:0,y:0,params:{label:'Map',mapTitle:'Districts',mapSubtitle:'Botswana, 2022.'}}],edges:[]};
  const {workflow:copy,cleared}=templateFrom(w,{name:'DR Congo',workflowKey:'p/2'});
  const chart=copy.nodes.find(n=>n.id==='chart').params,map=copy.nodes.find(n=>n.id==='map').params;
  assert.equal(chart.subtitle,undefined);assert.equal(map.mapSubtitle,undefined);
  assert.equal(chart.chartTitle,'Each {unit}’s share of {country}’s people');assert.equal(map.mapTitle,'Districts');
  assert.deepEqual(cleared.map(c=>c.keys),[['subtitle'],['mapSubtitle']]);
  assert.equal(w.nodes[0].params.subtitle.startsWith('WorldPop'),true,'the original is untouched');
});
test('a study area\'s countries and what its units are called are cleared in a copy, with its outline',()=>{
  const w={schema:'fieldwork/workflow/1',name:'Botswana',workflowKey:'p/1',nodes:[
    {id:'area',type:'study_area',x:0,y:0,params:{source:'drawn',label:'Botswana',selectionMode:'polygon',geometry:null,countries:['BWA'],unitName:'districts'}}],edges:[]};
  const {workflow:copy,cleared}=templateFrom(w,{name:'DR Congo',workflowKey:'p/2'});
  assert.equal(copy.nodes[0].params.countries,undefined);assert.equal(copy.nodes[0].params.unitName,undefined);
  assert.deepEqual(cleared[0].keys,['countries','unitName']);
});
