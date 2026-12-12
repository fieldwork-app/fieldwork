import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validateRegistry,sourceDefinitions} from '../scripts/validate-widgets.mjs';

const source=await sourceDefinitions();
const original=JSON.parse(await readFile('widgets/registry.json','utf8'));
test('every implemented widget has a versioned ontology-aware registry entry',async()=>{
  assert.deepEqual(await validateRegistry({...source}),{widgets:Object.keys(source.definitions).length,releases:original.widgets.reduce((count,w)=>count+w.releases.length,0)});
});
test('registry rejects missing widgets, duplicate releases, digest tampering and port drift',async()=>{
  let catalog=structuredClone(original);catalog.widgets.pop();
  await assert.rejects(validateRegistry({...source,catalog}),/Unregistered/);
  catalog=structuredClone(original);catalog.widgets[0].releases.push(catalog.widgets[0].releases[0]);
  await assert.rejects(validateRegistry({...source,catalog}),/duplicate release/);
  catalog=structuredClone(original);catalog.widgets[0].releases[0].sha256='0'.repeat(64);
  await assert.rejects(validateRegistry({...source,catalog}),/digest mismatch/);
  const definitions=structuredClone(source.definitions);definitions.places.output='area';
  await assert.rejects(validateRegistry({definitions,catalog:original}),/Port contract drift/);
});
test('registry rejects undeclared semantic mappings even with a matching release digest',async()=>{
  const catalog=structuredClone(original), entry=catalog.widgets.find(w=>w.nodeType==='study_area'),ref=entry.releases[0];
  const release=JSON.parse(await readFile(ref.path,'utf8'));release.ontology.mappings[0].iri='urn:fieldwork:Nonexistent';
  const changed=JSON.stringify(release);ref.sha256=createHash('sha256').update(changed).digest('hex');
  await assert.rejects(validateRegistry({...source,catalog,editedSinceMain:()=>false,read:path=>path===ref.path?changed:readFile(path,'utf8')}),/Undeclared ontology class/);
});

test('registry rejects an unimplemented migration adapter',async()=>{
  const catalog=structuredClone(original),entry=catalog.widgets.find(w=>w.nodeType==='point_input');
  const ref=entry.releases.find(r=>r.version===entry.currentVersion);
  const release=JSON.parse(await readFile(ref.path,'utf8'));
  release.compatibility.migrationFrom=[{nodeType:'facilities',adapterVersion:'1',implementation:'src/core.ts#validateWorkflow'}];
  const changed=JSON.stringify(release);ref.sha256=createHash('sha256').update(changed).digest('hex');
  await assert.rejects(validateRegistry({...source,catalog,editedSinceMain:()=>false,read:path=>path===ref.path?changed:readFile(path,'utf8')}),/Unknown migration adapter/);
});

test('a release merged to main is never edited; one still on its branch may be (Copilot, PR #16)',async()=>{
  const {releaseEditedSinceMain}=await import('../scripts/validate-widgets.mjs');
  const main={'widgets/releases/chart_output/0.27.0.json':Buffer.from('{"changes":["shade"]}')};
  const released=p=>main[p]??null;
  assert.equal(releaseEditedSinceMain('widgets/releases/chart_output/0.27.0.json',Buffer.from('{"changes":["shade","ramp"]}'),released),true);
  assert.equal(releaseEditedSinceMain('widgets/releases/chart_output/0.27.0.json',Buffer.from('{"changes":["shade"]}'),released),false);
  assert.equal(releaseEditedSinceMain('widgets/releases/chart_output/0.28.0.json',Buffer.from('anything'),released),false);
});
test('an amendment the practitioner decided passes only with the digest it recorded (2026-12-11)',async()=>{
  const {releasedOnMain}=await import('../scripts/validate-widgets.mjs');
  const {createHash}=await import('node:crypto');
  const {execFileSync}=await import('node:child_process');
  let onMain;try{onMain=execFileSync('git',['ls-tree','-r','--name-only','origin/main','--','widgets/releases'],{encoding:'utf8'}).trim().split('\n')[0];}catch{return;}
  const amended=Buffer.concat([execFileSync('git',['show',`origin/main:${onMain}`]),Buffer.from(' ')]);
  const mainBlob=execFileSync('git',['rev-parse',`origin/main:${onMain}`],{encoding:'utf8'}).trim();
  const amendments=new Map([[onMain,{mainBlob,sha256:createHash('sha256').update(amended).digest('hex')}]]);
  assert.equal(releasedOnMain(onMain,amended,amendments),false);
  assert.equal(releasedOnMain(onMain,Buffer.concat([amended,Buffer.from(' ')]),amendments),true);
});
test('an amendment covers the release only while main still holds the blob it was made against',async()=>{
  // Gemini's review of PR #43 (2026-12-11): mainBlob was recorded and never read, so an amendment went on covering a
  // file main had since changed.
  const {releasedOnMain}=await import('../scripts/validate-widgets.mjs');
  const {createHash}=await import('node:crypto');
  const {execFileSync}=await import('node:child_process');
  let onMain;try{onMain=execFileSync('git',['ls-tree','-r','--name-only','origin/main','--','widgets/releases'],{encoding:'utf8'}).trim().split('\n')[0];}catch{return;}
  const amended=Buffer.concat([execFileSync('git',['show',`origin/main:${onMain}`]),Buffer.from(' ')]);
  const stale=new Map([[onMain,{mainBlob:'0'.repeat(40),sha256:createHash('sha256').update(amended).digest('hex')}]]);
  assert.equal(releasedOnMain(onMain,amended,stale),true);
});
test('the blob id compared against main is git\'s own',async()=>{
  const {releasedOnMain}=await import('../scripts/validate-widgets.mjs');
  // Every release as committed at HEAD agrees with main or is new to this branch; a byte added to one on main is caught.
  const {execFileSync}=await import('node:child_process');
  let onMain;try{onMain=execFileSync('git',['ls-tree','-r','--name-only','origin/main','--','widgets/releases'],{encoding:'utf8'}).trim().split('\n')[0];}catch{return;}
  const bytes=execFileSync('git',['show',`origin/main:${onMain}`]);
  assert.equal(releasedOnMain(onMain,bytes),false);
  assert.equal(releasedOnMain(onMain,Buffer.concat([bytes,Buffer.from(' ')])),true);
});
