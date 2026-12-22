import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BUILT_IN_AUTHOR,BUILT_IN_PROJECTS,WORKFLOW_LABELS,projectOfWorkflow,projectById,multiWorkflowProjects,newProject,validateProject,siblingInputs,SHAREABLE_INPUT_TYPES,payloadDigest,dehydrateWorkflow,hydrateWorkflow} from '../build/project.js';

// The picker was a FOURTH copy of the example vocabulary -- the `exampleId` union, the deep-link
// allowlist, the options in index.html and the project registry -- and this test existed to keep
// the third from drifting from the fourth. Since 2026-10-20 the picker is built from the registry
// in renderProjectOptions, so there is no copy left to compare: the markup holds two empty
// selects. What remains comparable is the label map, which is still written by hand.
test('every workflow in a project has a label, and every label belongs to a project',()=>{
  for(const project of BUILT_IN_PROJECTS)
    for(const key of project.workflows)
      assert.ok(WORKFLOW_LABELS[key],`${project.id} lists ${key}, which has no label`);
  for(const key of Object.keys(WORKFLOW_LABELS)){
    if(key==='blank')continue; // a new empty canvas belongs to no investigation until one is created
    assert.ok(projectOfWorkflow(key),`${key} has a label and belongs to no project`);
  }
});

test('the picker is built rather than written, so the markup carries no example list',()=>{
  const indexHtml=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(!indexHtml.includes('id="example-select"'),'the single picker is gone');
  assert.match(indexHtml,/<select id="project-select"[^>]*><\/select>/);
  assert.match(indexHtml,/<select id="workflow-select"[^>]*><\/select>/);
  for(const key of Object.keys(WORKFLOW_LABELS))
    assert.ok(!indexHtml.includes(`value="${key}"`),`index.html still names the workflow ${key}`);
});

test('no workflow is in two projects at once',()=>{
  const seen=new Map();
  for(const project of BUILT_IN_PROJECTS)for(const key of project.workflows){
    assert.equal(seen.get(key),undefined,`${key} is in both ${seen.get(key)} and ${project.id}`);
    seen.set(key,project.id);
  }
});

// The finding behind experiment 122: the single-workflow model was already wrong twice over.
test('two built-in projects hold more than one workflow',()=>{
  const many=multiWorkflowProjects();
  // Two since 2026-11-11: Old Naledi retired (docs/audits/old-naledi-audit.md).
  assert.deepEqual(many.map(p=>p.id).sort(),['cholera-london-1854','hagelloch-1861']);
  // Who infected whom, beside the curve and the map (experiment 200, 2026-11-09), was there a cluster (2026-11-10), and
  // the 1824 sheet placed by hand (experiment 201, 2026-11-10).
  assert.deepEqual(projectById('hagelloch-1861').workflows,['hagelloch','hagelloch-chains','hagelloch-cluster','hagelloch-sheet','hagelloch-people']);
  // One question to each workflow from 2026-11-12 (experiment 210), geoprivacy last until it leaves for its own example.
  assert.deepEqual(projectById('cholera-london-1854').workflows,['snow-deaths','snow-curve','snow-voronoi','snow-isochrone','snow-extent','snow-geoprivacy']);
  // All the Snow workflows ask about one outbreak, which is what makes them one project.
  assert.ok(projectById('cholera-london-1854').workflows.every(k=>k.startsWith('snow-')));
});

test('a created project gets a readable id, and a colliding name is numbered rather than refused',()=>{
  const first=newProject('1854 Cholera Outbreak in London','One outbreak.');
  assert.equal(first.id,'1854-cholera-outbreak-in-london');
  assert.deepEqual(first.workflows,[]);
  const second=newProject('Hagelloch 1861','Same name as a built-in.',BUILT_IN_PROJECTS);
  assert.equal(second.id,'hagelloch-1861-2');
  assert.equal(newProject('   ','').id,'project');
  assert.equal(newProject('   ','').name,'Untitled project');
});

test('a stored project is read defensively and duplicate workflows collapse',()=>{
  const sound={schema:'fieldwork/project/1',id:'p',name:'P',subject:'s',workflows:['p/w1','p/w1','p/w2']};
  assert.deepEqual(validateProject(sound).workflows,['p/w1','p/w2']);
  // A project written before 2026-10-23 says schema 1 and carries no timestamps: it is READ, and
  // what it does not know about itself is left unknown rather than invented. "fieldwork/project/2"
  // sat in this list as an unknown future schema until it became the current one.
  const carried=validateProject(sound);
  assert.equal(carried.schema,'fieldwork/project/2','an older project is migrated, not refused');
  assert.equal(carried.changedAt,undefined,'and claims no moment nobody recorded');
  assert.equal(carried.exportedAt,undefined);
  const timed=validateProject({...sound,schema:'fieldwork/project/2',
    changedAt:'2026-10-23T09:00:00.000Z',exportedAt:'2026-10-23T10:00:00.000Z'});
  assert.equal(timed.exportedAt,'2026-10-23T10:00:00.000Z','a recorded export survives the round trip');
  assert.equal(validateProject({...sound,schema:'fieldwork/project/2',exportedAt:'not a date'}).exportedAt,
    undefined,'and a moment that is not one is dropped rather than carried');
  for(const bad of [null,{},{schema:'fieldwork/project/3',id:'p',name:'P',subject:'',workflows:[]},
    {schema:'fieldwork/project/1',id:'',name:'P',subject:'',workflows:[]},
    {schema:'fieldwork/project/1',id:'p',name:'P',subject:'',workflows:[1]}])
    assert.throws(()=>validateProject(bad),/Project could not be read/);
  // Fifty-one workflows were refused here until 2026-12-19, by a cap of 50 nobody had decided (TODO item 13): the charts
  // example's project vanished on every read. A project of any length is read now; tests/project-conversion.test.mjs.
});

// The practitioner's sequence, 2026-10-19, with the qualifier they sharpened: input widgets from
// other workflows FROM THE SAME PROJECT, and nothing at all when there is no other workflow.
test('sibling inputs come from the same project only, and there are none until a second workflow exists',()=>{
  const project={schema:'fieldwork/project/1',id:'soho',name:'Soho',subject:'',workflows:['soho/w1','soho/w2']};
  const other={schema:'fieldwork/project/1',id:'other',name:'Other',subject:'',workflows:['other/w1']};
  const saved={
    'soho/w1':{name:'Pump catchments',nodes:[
      {id:'deaths',type:'point_input',params:{label:'250 death locations',data:{type:'FeatureCollection',features:Array(250).fill({})}}},
      {id:'table',type:'table_input',params:{label:'Snow 1855 Table 1',data:{rows:Array(5).fill({})}}},
      {id:'area',type:'study_area',params:{label:'Soho reporting rectangle',geometry:{type:'Polygon',coordinates:[]}}},
      {id:'map',type:'map_output',params:{label:'Map'}}]},
    'soho/w2':{name:'Network reach',nodes:[{id:'net',type:'network_input',params:{label:'Soho OSM network',data:{nodes:Array(738).fill({}),edges:[]}}}]},
    'other/w1':{name:'Somewhere else',nodes:[{id:'p',type:'point_input',params:{label:'Not in this project',data:{type:'FeatureCollection',features:[]}}}]},
  };
  const projects=[project,other];

  // The first workflow of a project sees its sibling's shareable inputs -- and only those.
  const forW1=siblingInputs('soho/w1',projects,saved);
  assert.deepEqual(forW1.map(i=>i.label),['Soho OSM network']);
  assert.equal(forW1[0].records,738);
  assert.equal(forW1[0].workflowName,'Network reach');

  // Looking from w2: w1's point and table inputs, but NOT its study area and NOT its map output.
  const forW2=siblingInputs('soho/w2',projects,saved);
  assert.deepEqual(forW2.map(i=>i.type).sort(),['point_input','table_input']);
  assert.ok(!forW2.some(i=>i.type==='study_area'),'a drawn study area is a per-question decision, not a shared input');
  assert.equal(forW2.find(i=>i.type==='point_input').records,250);

  // Nothing from another project, however identical its widgets.
  assert.ok(!forW2.some(i=>i.workflowKey.startsWith('other/')),'another project is not a sibling');

  // The three states that yield nothing, all ordinary.
  assert.deepEqual(siblingInputs('other/w1',projects,saved),[],'the only workflow in a project has no sibling');
  assert.deepEqual(siblingInputs('unfiled/w1',projects,saved),[],'a workflow in no project has no sibling');
  assert.deepEqual(siblingInputs('soho/w1',[{...project,workflows:['soho/w1','soho/w3']}],saved),[],
    'a sibling that is listed but not saved contributes nothing');
});

test('a malformed sibling workflow is skipped rather than throwing',()=>{
  // The current workflow must itself be a member: "other workflows from the same project"
  // presupposes a project, so a non-member sees nothing however many siblings are stored.
  const project={schema:'fieldwork/project/1',id:'p',name:'P',subject:'',workflows:['p/w0','p/w1','p/w2','p/w3','p/w4']};
  const saved={'p/w1':{nodes:[{id:'a',type:'point_input',params:{data:{type:'FeatureCollection',features:[]}}}]},
    'p/w2':null,'p/w3':{nodes:'not an array'},'p/w4':{nodes:[null,'nope',{type:'point_input'}]}};
  assert.deepEqual(siblingInputs('p/w9',[project],saved),[],'a non-member sees nothing');
  const found=siblingInputs('p/w0',[project],saved);
  assert.equal(found.length,2);
  assert.equal(found[0].label,'point_input','a node with no label falls back to its type');
  assert.equal(found[0].records,0);
  assert.equal(found[1].records,null,'a node with no data reports no record count rather than zero');
});

// Phase two: one payload held once, referenced by the workflows that use it. The reference exists
// on disk and nowhere else -- a workflow in memory always carries its data, because
// validateWorkflow runs validateGeoJSON on every point input.
test('a referenced payload is dropped on the way out and put back on the way in',()=>{
  const payload={type:'FeatureCollection',features:[{id:'a'},{id:'b'}]};
  const workflow={schema:'fieldwork/workflow/1',name:'W',nodes:[
    {id:'shared',type:'point_input',params:{label:'Deaths',data:payload,dataRef:'abc123'}},
    {id:'own',type:'point_input',params:{label:'Pumps',data:{type:'FeatureCollection',features:[{id:'p'}]}}},
    {id:'area',type:'study_area',params:{label:'Soho',geometry:{type:'Polygon',coordinates:[]}}}],edges:[]};

  // The store has to SAY it holds the payload. Dehydrating against a store that does not is how
  // an imported project lost its data on the first save: the reference was written and the bytes
  // were not, and the next load refused the workflow.
  const held=digest=>digest==='abc123';
  assert.ok(dehydrateWorkflow(workflow).nodes[0].params.data,'nothing is stripped without a store to vouch for it');
  const stored=dehydrateWorkflow(workflow,held);
  assert.equal(stored.nodes[0].params.data,undefined,'a referenced payload the store holds is not written');
  assert.equal(stored.nodes[0].params.dataRef,'abc123','the reference is');
  assert.equal(stored.nodes[0].params.label,'Deaths','its own label survives — the geoprivacy case');
  assert.ok(stored.nodes[1].params.data,'an unreferenced payload is written inline');
  assert.ok(stored.nodes[2].params.geometry,'a drawn study area is untouched');
  assert.ok(workflow.nodes[0].params.data,'the workflow in memory keeps its payload');

  const back=hydrateWorkflow(stored,{abc123:payload});
  assert.deepEqual(back.nodes[0].params.data,payload);
  assert.equal(back.nodes[0].params.dataRef,'abc123');
});

test('a missing shared payload is refused rather than hydrated to nothing',()=>{
  const stored={schema:'fieldwork/workflow/1',name:'W',nodes:[
    {id:'shared',type:'point_input',params:{label:'Deaths',dataRef:'deadbeefcafe0000'}}],edges:[]};
  assert.throws(()=>hydrateWorkflow(stored,{}),/Shared input data is missing/,
    'an input that silently became zero records would run and give a clean, wrong answer');
  assert.throws(()=>hydrateWorkflow(stored,{}),/shared/i);
});

test('hydration can clone, so editing one workflow cannot reach the stored payload',()=>{
  const payload={type:'FeatureCollection',features:[{id:'a'}]};
  const datasets={d1:payload};
  const stored={schema:'fieldwork/workflow/1',name:'W',nodes:[{id:'n',type:'point_input',params:{label:'L',dataRef:'d1'}}],edges:[]};
  const shared=hydrateWorkflow(stored,datasets);
  assert.equal(shared.nodes[0].params.data,payload,'a read-only copy shares the reference');
  const owned=hydrateWorkflow(stored,datasets,true);
  assert.notEqual(owned.nodes[0].params.data,payload,'the edited copy does not');
  assert.deepEqual(owned.nodes[0].params.data,payload);
  owned.nodes[0].params.data.features.push({id:'b'});
  assert.equal(payload.features.length,1,'the dataset store is unchanged');
});

test('a payload digest is stable across structured clones and differs with content',async()=>{
  const payload={type:'FeatureCollection',features:[{id:'a',properties:{DEATHS:3}}]};
  const a=await payloadDigest(payload);
  const b=await payloadDigest(structuredClone(payload));
  assert.equal(a,b,'several workflows holding clones of one imported file agree');
  assert.equal(a.length,64);
  const c=await payloadDigest({...payload,features:[{id:'a',properties:{DEATHS:4}}]});
  assert.notEqual(a,c);
});

test('a study area\'s outline and history leave the saved workflow under areaRef, and come back',async()=>{
  // Uganda at ADM0 is 1.4 MB, past what localStorage held beside anything else (2026-11-05). The outline goes to the
  // payload store as a table's rows do, keyed by content, and a missing payload refuses rather than emptying the area.
  const {areaPayloadKey,payloadsOf}=await import('../build/project.js');
  const geometry={type:'Polygon',coordinates:[[[30,0],[31,0],[31,1],[30,1],[30,0]]]};
  const revisions=[{geometry:{type:'Polygon',coordinates:[[[30,0],[30.5,0],[30.5,0.5],[30,0.5],[30,0]]]},at:'2026-11-05T00:00:00Z'}];
  const key=areaPayloadKey({geometry,revisions});
  assert.match(key,/^area-5-[0-9a-f]{16}$/);
  assert.notEqual(areaPayloadKey({geometry:{...geometry,coordinates:[[[30,0],[32,0],[32,1],[30,1],[30,0]]]},revisions}),key,'an edited outline gets a new key');
  const workflow={nodes:[{id:'a',type:'study_area',params:{source:'drawn',label:'Uganda',selectionMode:'polygon',geometry,revisions,areaRef:key}}]};
  assert.deepEqual(payloadsOf(workflow.nodes[0].params).map(([k])=>k),[key]);
  assert.ok(dehydrateWorkflow(workflow).nodes[0].params.geometry,'nothing is stripped without a store to vouch for it');
  const stored=dehydrateWorkflow(workflow,digest=>digest===key);
  assert.equal(stored.nodes[0].params.geometry,undefined);assert.equal(stored.nodes[0].params.revisions,undefined);
  assert.equal(stored.nodes[0].params.label,'Uganda');
  const back=hydrateWorkflow(stored,{[key]:{geometry,revisions}});
  assert.deepEqual(back.nodes[0].params.geometry,geometry);assert.deepEqual(back.nodes[0].params.revisions,revisions);
  assert.throws(()=>hydrateWorkflow(stored,{}),/Shared input data is missing for a/);
});

test('a catalog search\'s items leave the saved workflow under searchRef, and come back',async()=>{
  // Sixteen years of MODIS over Rio de Janeiro is 2,891 items and 5.9 MB, more than localStorage holds (experiment 182).
  const {searchPayloadKey,payloadsOf}=await import('../build/project.js');
  const search={catalog:'https://pc',collection:'modis-11A2-061',items:[{id:'a',files:[]},{id:'b',files:[]}],returned:2};
  const key=searchPayloadKey(search);
  assert.match(key,/^search-2-[0-9a-f]{16}$/);
  const workflow={nodes:[{id:'s',type:'search_satellite_catalog',params:{label:'Search',from:'2010-01-01',until:'2025-12-31',search,searchRef:key}}]};
  assert.deepEqual(payloadsOf(workflow.nodes[0].params).map(([k])=>k),[key]);
  const stored=dehydrateWorkflow(workflow,digest=>digest===key);
  assert.equal(stored.nodes[0].params.search,undefined);assert.equal(stored.nodes[0].params.from,'2010-01-01');
  assert.deepEqual(hydrateWorkflow(stored,{[key]:search}).nodes[0].params.search,search);
  assert.throws(()=>hydrateWorkflow(stored,{}),/Shared input data is missing for s/);
});

test('a workflow\'s number is its place in its project, 1 to N, not a count across projects',()=>{
  for(const project of BUILT_IN_PROJECTS)project.workflows.forEach((key,i)=>{
    assert.match(WORKFLOW_LABELS[key],new RegExp(`^${i+1} · `),`${key} is workflow ${i+1} of ${project.id}`);});
});

test('A PROJECT KEEPS WHAT IS WRITTEN BY ROLE, THE FORMAT AND ITS FIGURES\' PLACES, and nothing else (experiment 202, 2026-11-15)',async()=>{
  const {validateProject}=await import('../build/project.js');
  const raw={schema:'fieldwork/project/2',id:'p',name:'P',subject:'S',workflows:[],publication:{
    title:'A title','kind':'sitrep-who','role:highlights':'Three new cases.','role:period':'Weeks 1 to 4',
    'layout:sitrep-who:map:description':'half|beside','layout:publication:t:description':'third|right',
    'kind2':'x','role:noSuchRole':'no such role','layout:sitrep-who:m':'huge|everywhere','layout:poster:m':'full|line',
    'kind ':'sitrep-who','sitrep:highlights':'a key of the withdrawn kind'}};
  const kept=validateProject(raw).publication;
  assert.deepEqual(Object.keys(kept).sort(),['kind','layout:publication:t:description','layout:sitrep-who:map:description',
    'role:highlights','role:period','title']);
  assert.equal(validateProject({...raw,publication:{kind:'poster'}}).publication,undefined,'an unknown kind is dropped');
});

/** NAMED BY LOGIN ON THEIR OWN WORK (2026-12-21, asked which name should appear: "Use my login"). Both built-in
 *  projects name the same author the same way; the 1854 cholera project named nobody, because authorship had only ever
 *  arrived through a notes file and it has none. A display name is deliberately absent: every surface prints
 *  `name||login`, so an absent name is how the login reaches the author line. */
test('every built-in project names its author, by login and with no display name', ()=>{
  for(const project of BUILT_IN_PROJECTS){
    assert.ok(project.authors?.length,`${project.id} names an author`);
    assert.deepEqual(project.authors.map(a=>a.login),['hermantolentino'],`${project.id} by login`);
    for(const author of project.authors){
      assert.equal(author.name,undefined,`${project.id}: no display name, so the login is printed`);
      assert.equal(author.basis,'declared',`${project.id}: declared, since nothing attested it`);
    }
  }
  // The same login the notes file carries, so the two sources cannot drift apart.
  assert.equal(BUILT_IN_AUTHOR.login,projectById('hagelloch-1861').notes[0].author);
});

test('Hagelloch carries its author\'s notes on the 1861 response, each read as any project\'s notes are', ()=>{
  const p=projectById('hagelloch-1861');
  // 8 since 2026-12-15: the Methods note saying the infector column is a putative source.
  assert.equal(p.notes.length,8);
  assert.deepEqual(p.authors.map(a=>a.login),['hermantolentino']);
  for(const n of p.notes){
    assert.equal(n.kind,'authored');assert.equal(n.author,'hermantolentino');
    assert.ok(n.works?.length,`${n.id} cites a work`);
  }
  assert.deepEqual([...new Set(p.notes.map(n=>n.section))],['Introduction','Methods','Results','Discussion']);
  assert.equal(projectById('cholera-london-1854').notes,undefined);
});

test('a study area\'s units go with its outline under areaRef, and come back',async()=>{
  // The world's countries name 31,309 polygons, 2.2 MB of units, kept inline twice: opened, the open-access example left
  // 1 MB of local storage free (2026-12-01). The units go to the payload store with the outline they name.
  const {areaPayloadKey,payloadsOf}=await import('../build/project.js');
  const geometry={type:'MultiPolygon',coordinates:[[[[30,0],[31,0],[31,1],[30,1],[30,0]]],[[[32,0],[33,0],[33,1],[32,1],[32,0]]]]};
  const units=[{id:'k',name:'Kenya',code:'KEN'},{id:'k',name:'Kenya',code:'KEN'}];
  const boundary={boundaryID:'ALL/ADM0',unitID:'k',unitName:'Kenya',units,publishedHash:'x'};
  const key=areaPayloadKey({geometry,revisions:[],boundary});
  assert.notEqual(key,areaPayloadKey({geometry,revisions:[],boundary:{...boundary,units:[units[0]]}}),'the units are part of what is kept');
  const workflow={nodes:[{id:'a',type:'study_area',params:{source:'drawn',label:'World',selectionMode:'polygon',geometry,boundary,areaRef:key}}]};
  assert.deepEqual(payloadsOf(workflow.nodes[0].params)[0][1].units,units);
  const stored=dehydrateWorkflow(workflow,digest=>digest===key);
  assert.equal(stored.nodes[0].params.boundary.units,undefined,'the units leave the workspace store');
  assert.equal(stored.nodes[0].params.boundary.unitName,'Kenya','the rest of the boundary stays');
  const back=hydrateWorkflow(stored,{[key]:payloadsOf(workflow.nodes[0].params)[0][1]});
  assert.deepEqual(back.nodes[0].params.boundary.units,units);
});
