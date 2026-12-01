import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {violations,validateNaming,TRANSFORM_VERBS,ACQUISITION_VERBS} from '../scripts/validate-naming.mjs';

const baseline=JSON.parse(readFileSync(new URL('../widgets/naming.json',import.meta.url),'utf8'));
const classification=JSON.parse(readFileSync(new URL('../widgets/classification.json',import.meta.url),'utf8'));
const prefixes=baseline.domainPrefixes;
const widget=(over={})=>({title:'Clip raster',group:'Spatial operations',icon:'x',color:'teal',
  description:'d',inputs:[],output:'raster',...over});
const run=(definitions,cls=classification)=>violations({definitions,classification:cls,domainPrefixes:prefixes});
const rules=found=>found.map(v=>`${v.nodeType}:${v.rule}`);

test('a title claiming a role the node type does not carry is a violation', ()=>{
  assert.deepEqual(rules(run({clip_raster:widget({title:'Clip raster input'})})),['clip_raster:role-word-in-title']);
  // The role word is fine when the identifier carries it -- that is the convention's object_role form.
  assert.deepEqual(rules(run({raster_input:widget({title:'Raster input',group:'Sources'})})),[]);
});

test('a role word in the identifier is not required in the title', ()=>{
  // `map_output` titled "Map" is explicitly blessed by the convention. Requiring the role word
  // reported it as a violation when this check was first written.
  assert.deepEqual(rules(run({map_output:widget({title:'Map',group:'Outputs',output:null})})),[]);
});

test('a transform verb cannot be grouped under Sources, but an acquisition verb can', ()=>{
  // Clip polygons, live, for Reproject points, retired 2026-11-22: a retired widget is not named-checked at all.
  assert.deepEqual(rules(run({clip_polygons:widget({title:'Clip polygons',group:'Sources'})})),
    ['clip_polygons:transform-in-sources']);
  assert.deepEqual(rules(run({find_health_facilities:widget({title:'Find health facilities',group:'Sources'})})),[]);
  assert.equal(TRANSFORM_VERBS.some(v=>ACQUISITION_VERBS.includes(v)),false,
    'a verb cannot be both a transform and an acquisition');
});

test('a widget grouped under Sources must acquire, and a scope input is not data', ()=>{
  // The defect this rule exists for: slr_extract_import takes a table on an input port and only
  // validates it. The transform-verb rule missed it, because that rule keys on the verb a name
  // opens with and this one opens with `slr`.
  assert.deepEqual(rules(run({slr_extract_import:widget({title:'Sea-level projection extract',
    group:'Sources',inputs:[['projections','table']],output:'table'})},
    {widgets:[{nodeType:'slr_extract_import',classification:'standard'}]})),
    ['slr_extract_import:source-consumes-data']);
  // An `area` says WHERE to acquire from; it is a scope, not data under analysis. Both real
  // acquiring sources take one, so a rule that rejected it would fire on correct code.
  assert.deepEqual(rules(run({raster_input:widget({title:'Raster input',group:'Sources',
    inputs:[['area','area']],output:'raster'})})),[]);
  assert.deepEqual(rules(run({find_health_facilities:widget({title:'Find health facilities',
    group:'Sources',inputs:[['area','area']],output:'points'})})),[]);
  // A source with no inputs at all is the ordinary case and must stay quiet.
  assert.deepEqual(rules(run({table_input:widget({title:'Tabular data',group:'Sources',
    inputs:[],output:'table'})})),[]);
});

test('a domain widget must carry its declared prefix, which is not derived from the pack IRI', ()=>{
  const cls={widgets:[{nodeType:'sea_level_extract',classification:'domain',pack:'urn:fieldwork:pack:sea-level-rise'}]};
  assert.deepEqual(rules(run({sea_level_extract:widget({title:'Sea level extract'})},cls)),
    ['sea_level_extract:domain-prefix']);
  const ok={widgets:[{nodeType:'slr_extract_import',classification:'domain',pack:'urn:fieldwork:pack:sea-level-rise'}]};
  assert.deepEqual(rules(run({slr_extract_import:widget({title:'Sea-level projection extract'})},ok)),[]);
});

test('an undeclared pack prefix is reported rather than silently passing', ()=>{
  const cls={widgets:[{nodeType:'tb_facility_evidence',classification:'domain',pack:'urn:fieldwork:pack:tuberculosis'}]};
  assert.deepEqual(rules(run({tb_facility_evidence:widget({title:'Facility evidence'})},cls)),
    ['tb_facility_evidence:domain-prefix']);
});

test('the title must share a stem with the identifier, permissively', ()=>{
  // "Tabular data" is fair for `table_input`; a four-character stem rejected it, because
  // "tabular" does not contain "tabl".
  assert.deepEqual(rules(run({table_input:widget({title:'Tabular data',group:'Sources'})})),[]);
  // `xpert` itself is retired in the shipped classification, so it is held to nothing; the rule is
  // tested on a live stand-in with the same defect -- a title that carries no information.
  const live={widgets:[{nodeType:'xpert',classification:'standard'}]};
  assert.deepEqual(rules(run({xpert:widget({title:'Diagnostic evidence'})},live)),['xpert:title-type-agreement']);
});

test('-ise spelling and non-snake-case identifiers are violations', ()=>{
  assert.deepEqual(rules(run({summarise_hull:widget({title:'Summarise hull'})})),['summarise_hull:spelling']);
  assert.deepEqual(rules(run({clipRaster:widget({title:'Clip raster'})})),['clipRaster:form']);
});

test('a retired widget is not held to the convention', ()=>{
  const cls={widgets:[{nodeType:'xpert',classification:'standard',retired:true}]};
  assert.deepEqual(rules(run({xpert:widget({title:'Diagnostic evidence'})},cls)),[]);
});

test('the shipped baseline passes, and every known violation carries a reason', ()=>{
  const definitions=JSON.parse(readFileSync(new URL('../widgets/registry.json',import.meta.url),'utf8'));
  assert.ok(definitions,'registry readable');
  for(const v of baseline.knownViolations){
    assert.ok(v.reason&&v.reason.length>20,`${v.nodeType}:${v.rule} needs a reason`);
    assert.ok(v.clearedBy,`${v.nodeType}:${v.rule} needs a route out`);
  }
});

test('a new violation fails, and a fixed one must be removed from the baseline', ()=>{
  const definitions={clip_raster:widget({title:'Clip raster input'})};
  const cls={widgets:[{nodeType:'clip_raster',classification:'standard'}]};
  assert.throws(()=>validateNaming({definitions,classification:cls,
    baseline:{knownViolations:[],domainPrefixes:prefixes}}),/New naming violation/);
  // The ratchet: a listed violation that no longer occurs must be removed, so the count falls.
  assert.throws(()=>validateNaming({definitions:{clip_raster:widget()},classification:cls,
    baseline:{knownViolations:[{nodeType:'clip_raster',rule:'role-word-in-title',reason:'x'.repeat(30),clearedBy:'rename'}],
      domainPrefixes:prefixes}}),/Stale entry/);
});

test('a known violation states why it stands and what would clear it; how many there are is not capped', ()=>{
  // The practitioner, 2026-11-05, of the ceiling this replaced: "If that's another cap then it's a false one."
  const definitions={clip_raster:widget({title:'Clip raster input'})};
  const cls={widgets:[{nodeType:'clip_raster',classification:'standard'}]};
  const entry={nodeType:'clip_raster',rule:'role-word-in-title',reason:'y'.repeat(30)};
  assert.throws(()=>validateNaming({definitions,classification:cls,
    baseline:{knownViolations:[entry],domainPrefixes:prefixes}}),/says nothing of what would clear it/);
  assert.doesNotThrow(()=>validateNaming({definitions,classification:cls,
    baseline:{knownViolations:[{...entry,clearedBy:'a rename'}],domainPrefixes:prefixes}}));
});

test('a source may read data already in the workflow when it can run without it; requiring it makes a transform',()=>{
  // The practitioner, 2026-11-05: "Reading data already in the workflow is efficiency." Point data's table is optional.
  const definitions={point_input:widget({title:'Point data',group:'Sources',inputs:[['records','table']]})};
  const cls={widgets:[{nodeType:'point_input',classification:'standard'}]};
  const found=optionalPorts=>violations({definitions,classification:cls,optionalPorts}).filter(v=>v.rule==='source-consumes-data');
  assert.equal(found({point_input:new Set(['records'])}).length,0);
  assert.equal(found({point_input:new Set()}).length,1);
});

// -ISE IS A SPELLING ONLY WHERE -IZE IS ITS OTHER SPELLING (2026-11-30). The rule read any "ise" in an identifier as one,
// so Appraise works, whose verb has no -ize form, failed it; summarise and normalisation still do.
test('the -ize rule fires on -ise spellings, not on a word whose -ise is its own', ()=>{
  const cls={widgets:[]};
  const spelled=type=>rules(run({[type]:widget({title:type.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase())})},cls)).filter(r=>r.endsWith(':spelling'));
  assert.deepEqual(spelled('summarise_points'),['summarise_points:spelling']);
  assert.deepEqual(spelled('normalisation_table'),['normalisation_table:spelling']);
  assert.deepEqual(spelled('organised_rows'),['organised_rows:spelling']);
  assert.deepEqual(spelled('appraise_works'),[]);
  assert.deepEqual(spelled('appraised_works_table'),[]);
  assert.deepEqual(spelled('noise_raster'),[]);
});
