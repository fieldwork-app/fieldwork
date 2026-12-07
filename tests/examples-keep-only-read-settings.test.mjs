import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {unreadSettings,dropUnreadSettings} from '../build/unread-settings.js';
import {validateWorkflow} from '../build/core.js';

/** NO EXAMPLE KEEPS A SETTING ITS STEP DOES NOT READ (the features audit, features-9, 2026-12-06). Ten were found: in the
 *  journals and DR Congo Ebola examples, Deduplicate records in table form kept point linkage's name field, distances
 *  and thresholds; Sierra Leone's Find health facilities, from a list, kept a source, kinds, a confidence and the country
 *  PHL, the Philippines; three examples kept "sequential" pin IDs, which is what no setting means. The practitioner:
 *  *"We have to fix the rest of these settings."* Each example checked out beside this repository is read here. */
const root=new URL('../../',import.meta.url);
const bundles=existsSync(root)?readdirSync(root).filter(d=>d.startsWith('example-'))
  .map(d=>({name:d,file:new URL(`${d}/fieldwork-project.json.gz`,root)})).filter(b=>existsSync(b.file)):[];
// A workflow is stored as itself or packaged with its attachments, under `workflow`; every one is read, and one with no
// steps found is a failure, not a pass.
const workflowsOf=bundle=>(bundle.workflows??[]).map(w=>w.document??w).map(d=>d.workflow??d);

test('the rule: what each form does not read',()=>{
  assert.deepEqual(unreadSettings({type:'deduplicate_records',params:{format:'table',nameMatch:'exact',nameField:'name',fuzzyThreshold:0.88,
    blockDistanceM:500,nearDistanceM:50,matchThreshold:2,reviewThreshold:1,blockColumns:['title']}}),
  ['nameField','blockDistanceM','nearDistanceM','matchThreshold','reviewThreshold','fuzzyThreshold']);
  assert.deepEqual(unreadSettings({type:'deduplicate_records',params:{nameMatch:'fuzzy',fuzzyThreshold:0.88,blockColumns:['x']}}),['blockColumns']);
  assert.deepEqual(unreadSettings({type:'find_health_facilities',params:{mode:'list',source:'openstreetmap-live',kinds:['hospital'],
    requireName:true,country:'PHL',minConfidence:0.7}}),['source','kinds','requireName','country','minConfidence']);
  assert.deepEqual(unreadSettings({type:'find_health_facilities',params:{source:'openstreetmap-live',country:'SLE',minConfidence:0.7}}),['minConfidence','country']);
  assert.deepEqual(unreadSettings({type:'find_health_facilities',params:{source:'hdx-hot-export',country:'PHL',minConfidence:0.7}}),['minConfidence']);
  assert.deepEqual(unreadSettings({type:'find_health_facilities',params:{source:'overture-places',minConfidence:0.6}}),[]);
  assert.deepEqual(unreadSettings({type:'point_input',params:{pinIdStrategy:'sequential'}}),['pinIdStrategy']);
  assert.deepEqual(unreadSettings({type:'point_input',params:{pinIdStrategy:'uuid'}}),[]);
  const node={type:'point_input',params:{label:'P',pinIdStrategy:'sequential'}};
  assert.deepEqual(dropUnreadSettings(node),['pinIdStrategy']);assert.deepEqual(node.params,{label:'P'});
});

test('a workflow opened keeps none of them',()=>{
  const w={schema:'fieldwork/workflow/1',name:'w',nodes:[{id:'f',type:'find_health_facilities',x:0,y:0,params:{label:'F',mode:'list',
    source:'openstreetmap-live',kinds:['hospital'],requireName:true,country:'PHL',minConfidence:0.7,data:null,retrieved:null}}],edges:[]};
  const p=validateWorkflow(w).nodes[0].params;
  for(const k of ['source','kinds','requireName','country','minConfidence'])assert.equal(p[k],undefined,k);
});

test('no published example keeps a setting its step does not read',{skip:!bundles.length&&'no example repository is checked out beside this one'},()=>{
  const found=[];
  for(const {name,file} of bundles)for(const w of workflowsOf(JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'))))
    for(const n of (assert.ok(Array.isArray(w.nodes),`${name}: a workflow with no steps read`),w.nodes)){const unread=unreadSettings(n);if(unread.length)found.push(`${name}, ${w.name}, ${n.params?.label??n.id}: ${unread.join(', ')}`);}
  assert.deepEqual(found,[]);
});
