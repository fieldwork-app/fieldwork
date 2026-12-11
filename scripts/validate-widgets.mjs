import {readFile, access} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve, relative, isAbsolute} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {Parser} from 'n3';
import {emittedTerms,emitsFor} from './ontology-coupling.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const semver=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const check=(condition,message)=>{if(!condition)throw new Error(message);};
/** A RELEASE ON MAIN IS NOT EDITED (widgets/README.md: "Once committed as a release, retain its file unchanged";
 *  Copilot's review of PR #16 found chart_output 0.27.0 rewritten with 0.28.0's ramp, its digest recomputed to match, which
 *  the digest check cannot see). `released` gives a path's bytes as main has them, or null where main has none. A release
 *  still on its batch branch may be amended; one merged may not. */
export function releaseEditedSinceMain(path,bytes,released){
  const before=released(path);
  return before!==null&&!Buffer.from(before).equals(Buffer.from(bytes));
}
/** MAIN'S RELEASES, READ ONCE: one `git ls-tree` gives each released file's blob id, and a file is compared by its own
 *  blob id, so no file is read from git one at a time (a git process per release made each validation take minutes). */
let mainBlobs;
const blobId=bytes=>{const b=Buffer.from(bytes);return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');};
function mainReleaseBlobs(){
  if(mainBlobs!==undefined)return mainBlobs;
  try{
    const out=execFileSync('git',['ls-tree','-r','origin/main','--','widgets/releases'],{cwd:root,stdio:['ignore','pipe','ignore'],encoding:'utf8'});
    mainBlobs=new Map(out.trim().split('\n').filter(Boolean).map(line=>{const [meta,path]=line.split('\t');return [path,meta.split(' ')[2]];}));
  }catch{
    // NO origin/main (a shallow CI checkout): said once, never a pass claimed for it.
    console.log('  releases against main: origin/main not available here, not checked');mainBlobs=null;
  }
  return mainBlobs;
}
/** AN AMENDMENT IS A DECISION, NOT A LOOPHOLE (2026-12-11). widgets/release-amendments.json lists each release the
 *  practitioner decided to reword after it reached main, with the digest of the words decided; a file passes only with
 *  exactly those bytes, so a second edit is caught as any edit is. */
let amendmentsRead;
function releaseAmendments(){
  if(amendmentsRead===undefined){
    const file=JSON.parse(readFileSync(localPath('widgets/release-amendments.json'),'utf8'));
    check(file.schema==='fieldwork/release-amendments/1'&&Array.isArray(file.amendments),'Invalid release amendments');
    amendmentsRead=new Map(file.amendments.map(a=>[a.path,a]));
  }
  return amendmentsRead;
}
/** A CHANGE HAS A DEFINED KIND (0.227, item 1): widgets/release-change-kinds.json. A release on main keeps the word it
 *  was written with, so long as the legacy list names it; a release not yet on main uses a defined kind. */
const changeKinds=JSON.parse(readFileSync(localPath('widgets/release-change-kinds.json'),'utf8'));
export function changeKindProblems(release,onMain){
  return (release.changes??[]).flatMap(change=>{
    const kind=typeof change==='object'?change.kind:undefined;
    if(Object.hasOwn(changeKinds.kinds,kind))return [];
    // A release on main written before kinds were asked for (a bare string, or no kind) keeps its word too.
    if(onMain&&(kind===undefined||Object.hasOwn(changeKinds.legacy,kind)))return [];
    return [`change kind "${kind}" is not one of ${Object.keys(changeKinds.kinds).join(', ')}`+(onMain?' or the legacy list':'')];
  });
}
/** Whether a release file differs from the one main holds at its path; false where main has none, or where it is an
 *  amendment with the digest recorded. */
export function releasedOnMain(path,bytes,amendments=releaseAmendments()){
  const blobs=mainReleaseBlobs(),before=blobs?.get(path);
  if(before===undefined||before===blobId(bytes))return false;
  // An amendment covers the file only while main holds the blob it was made against (Gemini's review of PR #43).
  const amendment=amendments.get(path);
  return amendment?.mainBlob!==before||amendment?.sha256!==createHash('sha256').update(bytes).digest('hex');
}
function localPath(path){
  check(typeof path==='string' && path.length>0,'Missing local path');
  const absolute=resolve(root,path), rel=relative(root,absolute);
  check(!isAbsolute(path)&&!rel.startsWith('..')&&!isAbsolute(rel),'Path outside repository');
  return absolute;
}
export async function sourceDefinitions(){
  // Bundle current TypeScript in memory, not a potentially stale build/core.js.
  const result=await build({absWorkingDir:root,entryPoints:['src/core.ts'],bundle:true,write:false,platform:'node',format:'esm'});
  const module=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
  return {definitions:module.TYPES,nodeInputs:module.nodeInputs,renamed:module.RENAMED_NODE_TYPES};
}
export async function validateRegistry({catalog,read=path=>readFile(localPath(path),'utf8'),definitions,nodeInputs,renamed,appDependencies,defaultRenderer,editedSinceMain=releasedOnMain}={}){
  appDependencies??=JSON.parse(readFileSync(localPath('package.json'),'utf8')).dependencies??{};
  defaultRenderer??='vega-lite';
  catalog??=JSON.parse(await read('widgets/registry.json'));
  if(!definitions)({definitions,nodeInputs,renamed}=await sourceDefinitions());
  check(catalog.schema==='fieldwork/widget-registry/1'&&Array.isArray(catalog.widgets),'Invalid registry schema');
  const ids=new Set(),types=new Set();let releaseCount=0;
  for(const entry of catalog.widgets){
    check(typeof entry.nodeType==='string'&&Object.hasOwn(definitions,entry.nodeType),'Unknown widget type');
    check(entry.id===`urn:fieldwork:widget:${entry.nodeType}`,'Invalid stable widget identity');
    check(!ids.has(entry.id)&&!types.has(entry.nodeType),'Duplicate widget identity');ids.add(entry.id);types.add(entry.nodeType);
    check(semver.test(entry.currentVersion),'Invalid current version');
    check(Array.isArray(entry.releases)&&entry.releases.length>0,'Missing releases');
    const versions=new Set();let current;
    for(const ref of entry.releases){
      check(semver.test(ref.version)&&!versions.has(ref.version),'Invalid or duplicate release version');versions.add(ref.version);
      check(ref.path===`widgets/releases/${entry.nodeType}/${ref.version}.json`,'Unexpected release path');
      const bytes=await read(ref.path);
      check(createHash('sha256').update(bytes).digest('hex')===ref.sha256,`Release digest mismatch: ${ref.path}`);
      check(!editedSinceMain(ref.path,bytes),`Released on main and edited since: ${ref.path}; add a new version instead`);
      const release=JSON.parse(bytes);releaseCount++;
      // A renamed widget's historical releases carry the identifier they were published under.
      // Release files are immutable, so the entry declares what it used to be called instead, and
      // the old name is recorded in the registry rather than erased from it.
      const names=[entry.nodeType,...(entry.previousNodeTypes??[])];
      check(release.schema==='fieldwork/widget-release/1'&&names.includes(release.nodeType)
        &&release.id===`urn:fieldwork:widget:${release.nodeType}`&&release.version===ref.version,
        `Release identity mismatch: ${ref.path} declares ${release.nodeType} / ${release.id}, and `
        +`this widget is ${names.join(' or ')}`);
      // Only the current version may still carry an old name if nothing migrates it; a declared
      // rename that the application does not perform would leave saved workflows unopenable while
      // the registry claimed otherwise.
      if(ref.version===entry.currentVersion)
        check(release.nodeType===entry.nodeType,
          `The current release of ${entry.nodeType} still declares ${release.nodeType}`);
      check(typeof release.title==='string'&&release.title.length>0&&/^\d{4}-\d{2}-\d{2}$/.test(release.released),'Missing release metadata');
      check(['implemented','proposed','retired'].includes(release.implementationStatus),'Invalid implementation status');
      check(['shared','example-specific'].includes(release.standardization),'Invalid standardization status');
      check(release.configuration?.planClass==='http://www.w3.org/ns/prov#Plan','Missing plan mapping');
      // Read against the name the release was published under, not the widget's current name: a
      // release file is immutable, so after a rename its binding legitimately names the old type.
      check(release.configuration.typescriptType===`ParamsByType['${release.nodeType}']`,
        `Invalid parameter binding in ${ref.path}: ${release.configuration.typescriptType}`);
      check(release.configuration.validationStatus==='application-only'&&Array.isArray(release.configuration.shaclShapes)&&release.configuration.shaclShapes.length===0,'This registry version supports application validation only');
      check(['partial','gap'].includes(release.ontology?.status)&&Array.isArray(release.ontology.mappings),'Invalid ontology mapping status');
      // `emits` records the fw: terms this widget's module asserts, so a change to them
      // forces a release and therefore a drift signal for any composition pinning the old
      // one. Required for releases published after the coupling was mechanised; earlier
      // release files are immutable and cannot be backfilled.
      if(release.ontology.emits!==undefined){
        check(Array.isArray(release.ontology.emits.classes)&&Array.isArray(release.ontology.emits.properties),
          'Invalid ontology emits declaration');
        // Compared against the source only for the CURRENT release. A release file is immutable
        // and records what the widget emitted when it was published; a superseded one legitimately
        // disagrees with source that has moved on, and that disagreement is the drift signal a
        // composition pinning it should see -- not a gate failure.
        //
        // This read every listed release until 2026-10-17, which meant the check could only ever
        // hold while a widget had exactly ONE release carrying `emits`. The first widget to cut a
        // second one after the coupling was mechanised would fail on its own history, and
        // `reachable_nodes` 0.5.0 was the first to try. Nothing had noticed because no widget had
        // cut a second emits-bearing release in the three days since.
        if(ref.version===entry.currentVersion){
          // A widget that reads by more than one module (Sample a raster, experiment 205: a raster at points, a raster over
          // areas, satellite files) names each in `implementation.emitting`, and declares the union of what they assert.
          const modules=(release.implementation?.emitting??[release.implementation?.definition]).map(m=>m?.replace(/^src\//,''));
          const definition=modules.join(' + '),emitted=await emittedTerms();
          const union=kind=>[...new Set(modules.flatMap(m=>emitsFor(emitted,m)[kind]))].sort();
          const expected={classes:union('classes'),properties:union('properties')};
          for(const kind of ['classes','properties'])
            check(release.ontology.emits[kind].join(',')===expected[kind].join(','),
              `Declared ${kind} do not match what ${definition} asserts: declared `
              +`[${release.ontology.emits[kind].join(', ')}], asserts [${expected[kind].join(', ')}]`);
        }
      } else check(release.released<='2026-10-10',
        // The message used to read "declares ontology.emits", which states the opposite of the
        // condition: the check fires when `emits` is ABSENT. Found 2026-10-13 while adding a
        // release, where it sent the author looking for a field to remove.
        `A release published after 2026-10-10 must declare ontology.emits, and ${release.version} `
        +`(released ${release.released}) does not. It records the fw: terms the widget's module `
        +`asserts, so a change to them forces a release and a drift signal for any composition `
        +`pinning the old one.`);
      check((release.ontology.status==='gap')===(release.ontology.mappings.length===0),'Ontology status contradicts mappings');
      for(const mapping of release.ontology.mappings){
        check(['entity','activity','configuration'].includes(mapping.role),'Invalid mapping role');
        const quads=new Parser().parse(await read(mapping.file));
        check(quads.some(q=>q.subject.value===mapping.iri&&q.predicate.value==='http://www.w3.org/1999/02/22-rdf-syntax-ns#type'&&q.object.value==='http://www.w3.org/2002/07/owl#Class'),`Undeclared ontology class: ${mapping.iri}`);
      }
      // A widget that renders through a library pins which one. Without this the release digest can
    // stay identical while the engine that draws every figure changes underneath it, which is the
    // same defect as a composition pinning no version.
    // THE CURRENT RELEASE ONLY (0.220, the first renderer update): a release file is immutable, so checked against today's
    // package.json every earlier release failed, and no renderer could ever be updated. Each earlier release keeps the
    // versions it was drawn with; the current one must name the versions drawing now.
    if(release.renderers&&ref.version===entry.currentVersion){
      const pinned=release.renderers['vega-lite']?.libraries??{};
      check(Object.keys(pinned).length>0,`${ref.path} declares renderers with no pinned libraries`);
      for(const [library,version] of Object.entries(pinned))
        check(appDependencies[library]===version,
          `${ref.path} pins ${library}@${version}, and package.json has `
          +`${appDependencies[library]??'no such dependency'}. Bumping a renderer forces a new release.`);
      check(release.renderers.defaultRenderer===defaultRenderer,
        `${ref.path} declares ${release.renderers.defaultRenderer} as the default renderer, and the `
        +`application resolves ${defaultRenderer}.`);
    }
    check(release.compatibility?.workflowSchema==='fieldwork/workflow/1'&&release.compatibility.versionPersistence==='not-yet-persisted','Unsupported workflow compatibility claim');
      check(Array.isArray(release.compatibility.migrationFrom),'Missing migration declarations');
      for(const migration of release.compatibility.migrationFrom){
        const heat=entry.nodeType==='point_input'&&['places','centers'].includes(migration.nodeType)&&migration.implementation==='src/core.ts#validateWorkflow';
        const facilities=entry.nodeType==='facilities'&&migration.nodeType==='facilities'&&migration.implementation==='src/old-naledi.ts#migrateFacilitySources';
        const output=['map_output','table_output','chart_output'].includes(entry.nodeType)&&migration.nodeType==='output'&&migration.implementation==='src/output-contract.ts#migrateOutputNodes';
        const facilitySources=entry.nodeType==='find_health_facilities'&&migration.nodeType==='healthsites_discovery'&&migration.implementation==='src/health-facilities.ts#migrateHealthsitesNodes';
        // Three widgets that differed only in which rules they ran, collapsed into one that hosts
        // a declared ruleset. The adapter pins each one's ruleset at the version that produced its
        // results, because a rule change changes results.
        const rulesets=entry.nodeType==='apply_ruleset'
          &&['policy','access_policy','xpert'].includes(migration.nodeType)
          &&migration.implementation==='src/core.ts#validateWorkflow';
        // A rename is an adapter too, and a declared one: the entry names the old identifier in
        // previousNodeTypes, validateWorkflow rewrites it, and the cross-check above refuses a
        // declaration the application does not perform. Listing each rename here by hand would be
        // a fourth place to keep in step.
        const rename=(entry.previousNodeTypes??[]).includes(migration.nodeType)
          &&migration.implementation==='src/core.ts#validateWorkflow';
        check((heat||facilities||output||facilitySources||rulesets||rename)&&migration.adapterVersion==='1',
          `Unknown migration adapter: ${entry.nodeType} claims to migrate ${migration.nodeType} `
          +`via ${migration.implementation}`);
      }
      check(Array.isArray(release.changes)&&release.changes.length>0&&release.changes.every(c=>typeof c.description==='string'&&c.description.length>0),'Missing change history');
      const kindProblems=changeKindProblems(release,mainReleaseBlobs()?.has(ref.path)??true);
      check(!kindProblems.length,`${ref.path}: ${kindProblems.join('; ')}`);
      check(release.evidence?.status==='not-individually-certified','Unsupported certification claim');
      // Historical releases may reference removed source paths. Check current paths only.
      if(ref.version===entry.currentVersion)current=release;
    }
    check(current,'Current version has no release');
    // Skipped when a caller supplies its own definitions without the rename map, which is what the
    // registry tests do to avoid bundling: the agreement between the registry and
    // RENAMED_NODE_TYPES is asserted directly in tests/widget-renames.test.mjs, and the command
    // line always passes both, so the gate still enforces it.
    for(const previous of renamed?entry.previousNodeTypes??[]:[])
      check(renamed[previous]===entry.nodeType,
        `widgets/registry.json says ${entry.nodeType} was once \`${previous}\`, but `
        +`RENAMED_NODE_TYPES in src/types.ts does not map it there. A declared rename the `
        +`application does not perform leaves saved workflows unopenable while the registry `
        +`claims otherwise.`);
    const def=definitions[entry.nodeType];
    check(current.title===def.title,'Widget title drift');
    check(JSON.stringify(current.ports.inputs)===JSON.stringify(def.inputs.map(([name,type])=>({name,type})))&&current.ports.output===def.output,`Port contract drift: ${entry.nodeType}`);
    // A map's ports stopped depending on a mode on 2026-10-15, so the registry stops declaring
    // four mode-keyed port sets and declares one contract instead. The checks below used to
    // REQUIRE the mode model -- "Missing raster input mode" -- which is how a model the project
    // had ruled against stayed enforced by its own gate.
    if(entry.nodeType==='map_output'){
      for(const stale of ['rasterInput','networkInput','polygonInput','reasoningInput'])
        check(!current.ports[stale],`map_output still declares ${stale}: a map has layers, not modes`);
      if(nodeInputs)for(const inputMode of ['network','raster','polygons','decisions','spatial',undefined]){
        const types=nodeInputs({type:'map_output',params:{inputMode,pointInputCount:1}}).map(([,t])=>t);
        // `coverage-check` left this list on 2026-10-21 with the widget that produced one: a
        // port nothing can fill is not a port a map owes anybody.
        // No decisions port since 2026-11-11: nothing produces decisions (docs/audits/old-naledi-audit.md).
        for(const needed of ['area','points','polygons','raster','network'])
          check(types.includes(needed),`map_output must offer a ${needed} port whatever inputMode says`);
      }
    }
    // THE THIRD TIME. This block REQUIRED the mode model -- "Missing polygon input mode" -- a
    // fortnight after the project ruled against it, which is exactly what the two comments above
    // record for map_output and table_output. It said a chart of a table "has to be told which
    // key varies and whether to aggregate"; a table declares both itself in `keys` and
    // `valueField`, and one bar per row aggregates nothing. chart_output stopped choosing its
    // ports by a mode on 2026-10-28, so its gate stops demanding that it does.
    if(entry.nodeType==='chart_output'){
      for(const stale of ['polygonInput','reasoningInput','tableInput'])
        check(!current.ports[stale],`chart_output still declares ${stale}: a chart has ports, not modes`);
      if(nodeInputs)for(const inputMode of ['polygons','decisions','series',undefined]){
        const types=nodeInputs({type:'chart_output',params:{inputMode}}).map(([,t])=>t);
        for(const needed of ['table','polygons'])
          check(types.includes(needed),`chart_output must offer a ${needed} port whatever inputMode says`);
      }
    }
    // `coverage_check` was here until it was retired on 2026-10-21. A retired widget expands
    // nothing, because nothing adds one. `deduplicate_records` joined the same day: it compares
    // ACROSS sources, so its floor is two layers rather than one.
    const dynamic=['map_output','table_output','deduplicate_records'].includes(entry.nodeType);
    check(dynamic===Boolean(current.ports.dynamicInputs),'Dynamic port contract drift');
    // The same shape as map_output above, and for the same reason. These checks REQUIRED the
    // mode model until 2026-10-27 -- "Missing reasoning input mode" -- which is how a model the
    // project ruled against on 2026-10-14 stayed enforced by its own gate for a second widget
    // twelve days after it was removed from the first.
    if(entry.nodeType==='table_output'){
      for(const stale of ['polygonInput','reasoningInput','tableInput'])
        check(!current.ports[stale],`table_output still declares ${stale}: a table has ports, not modes`);
      if(nodeInputs)for(const inputMode of ['table','polygons','decisions','spatial',undefined]){
        const types=nodeInputs({type:'table_output',params:{inputMode,pointInputCount:1}}).map(([,t])=>t);
        for(const needed of ['points','table','polygons'])
          check(types.includes(needed),`table_output must offer a ${needed} port whatever inputMode says`);
      }
    }
    if(dynamic){
      const d=current.ports.dynamicInputs;
      const floor=entry.nodeType==='deduplicate_records'?2:1;
      check(d.kind==='point-layers'&&d.minimum===floor&&d.maximum===8,'Dynamic port limits drift');
      // Counted by port NAME, not by type. A map gained an always-present `context` port on
      // 2026-10-15 which is points-typed and is not one of the point-layer slots, so counting by
      // type reported one slot too many. The slots are what pointInputCount creates: points,
      // points_2, and so on.
      if(nodeInputs)for(const count of [floor,8])check(nodeInputs({type:entry.nodeType,params:{pointInputCount:count}})
        .filter(([name])=>name==='points'||/^points_\d+$/.test(name)).length===count,'Dynamic port expansion drift');
    }
    for(const path of [current.configuration.typescriptFile,...current.implementation.files,current.implementation.definition.split('#')[0]])await access(localPath(path));
    // One replacement, or several. The field held a single IRI, which assumed a retired widget
    // maps onto exactly one successor. `output` broke that on 2026-10-12: it is replaceable by
    // map_output, table_output or chart_output, and which one is chosen per node from the view
    // that node saved. Naming only one would have been false, and naming none would have read as
    // "not replaceable" -- the state that makes a saved workflow refuse to open.
    const replacement=current.compatibility.replacementCandidate;
    const candidates=replacement===null?[]:Array.isArray(replacement)?replacement:[replacement];
    check(replacement===null||candidates.length>0,'An empty replacement list is not the same as no replacement: use null');
    // A candidate is resolved through renames as well as current names. `places` and `centers` were
    // retired on 2026-10-12 naming `observations` as their replacement, and `observations` was
    // renamed to `point_input` on 2026-10-13 -- so the IRI in those immutable release files is an
    // archived name, and refusing it would force a choice between editing published releases and
    // never renaming a widget anything retired points at.
    const resolves=candidate=>catalog.widgets.some(w=>{
      if(w.id===entry.id)return false;
      if(w.id===candidate)return true;
      return (w.previousNodeTypes??[]).some(previous=>`urn:fieldwork:widget:${previous}`===candidate);
    });
    for(const candidate of candidates)
      check(resolves(candidate),`Unknown replacement candidate: ${candidate}. If it is a widget that `
        +`was renamed, the entry that replaced it must declare the old name in previousNodeTypes.`);
  }
  check(Object.keys(definitions).every(type=>types.has(type)),'Unregistered implementation widget');
  return {widgets:ids.size,releases:releaseCount};
}

// --- Parity evidence -----------------------------------------------------------------
// Shape and registry agreement only; verifying a recorded result against the Validation Lab's
// own file needs that repository, so it lives in validate-parity.mjs and stays out of the gate.
export function checkParity(parity,registryDoc){
  const problems=[],notes=[];
  if(parity.schema!=='fieldwork/parity-evidence/1')problems.push(`unknown parity schema ${parity.schema}`);
  if(!/^[0-9a-f]{40}$/.test(parity.lab?.commit??''))problems.push('parity lab commit is not a full 40-character SHA');
  const outcomes=Object.keys(parity.outcomes??{});
  if(!outcomes.length)problems.push('no parity outcomes declared');
  const seen=new Set();
  for(const e of parity.entries??[]){
    const where=`${e.widget??'an entry'} ${e.coversRelease??''}`.trim();
    const widget=registryDoc.widgets.find(w=>w.id===e.widget);
    if(!widget){problems.push(`${where}: unknown widget`);continue;}
    if(!widget.releases.some(r=>r.version===e.coversRelease))
      problems.push(`${where}: names a release the registry does not list`);
    for(const field of ['check','result','sha256','criterion','outcome','measured','ranAt'])
      if(!e[field])problems.push(`${where}: missing ${field}`);
    if(!/^[a-f0-9]{64}$/.test(e.sha256??''))problems.push(`${where}: result digest is not a SHA-256`);
    if(e.outcome&&!outcomes.includes(e.outcome))problems.push(`${where}: undeclared outcome ${e.outcome}`);
    if(!e.external?.length)problems.push(`${where}: names no external implementation`);
    const key=`${e.widget}@${e.coversRelease}:${e.check}`;
    if(seen.has(key))problems.push(`${where}: duplicate entry for check ${e.check}`);
    seen.add(key);
    // A result about an older release is evidence about that release, not about what runs now.
    if(e.coversRelease!==widget.currentVersion)
      notes.push(`${e.widget}: parity covers ${e.coversRelease}, but ${widget.currentVersion} is current — not re-established`);
    if(e.outcome!=='agrees')notes.push(`${e.widget} ${e.coversRelease}: ${e.outcome} — ${e.measured}`);
  }
  const covered=new Set((parity.entries??[]).map(e=>e.widget));
  notes.push(`parity recorded for ${covered.size} of ${registryDoc.widgets.length} widgets`);
  return {problems,notes};
}


// --- Vendored pack declarations -------------------------------------------------------------
// The host carries copies of a pack's vocabulary and shapes so it can validate against them.
// Vendoring is not forking: a copy that drifts from the digest the catalog pins is a failure.
export function checkVendored(catalog,read){
  const problems=[],checked=[];
  const vendored={'ontology/sea-level.ttl':'ontology/packs/sea-level.ttl',
                  'ontology/shapes/sea-level.ttl':'ontology/shapes/pack-sea-level.ttl'};
  for(const pack of catalog.packs??[]){
    for(const [packPath,hostPath] of Object.entries(vendored)){
      const pinned=pack.files?.[packPath];
      if(!pinned)continue;
      const text=read(hostPath);
      if(text===null){problems.push(`${hostPath} is vendored from ${pack.id} but missing`);continue;}
      const digest=createHash('sha256').update(text).digest('hex');
      if(digest!==pinned)problems.push(`${hostPath} digest ${digest.slice(0,12)} does not match the pinned ${pinned.slice(0,12)} for ${packPath}`);
      else checked.push(hostPath);
    }
  }
  return {problems,checked};
}


// --- Standard versus domain widgets ---------------------------------------------------------
// Two kinds of widget, and the line between them is derived rather than declared: a widget whose
// vocabulary is entirely the host's is a standard component that ships with the application and
// applies to any domain; a widget that maps to a pack's namespace belongs to that pack's domain.
// Deriving it means nobody can forget to label one, and merging a domain widget into the standard
// set — which is how the sea-level work landed — fails here instead of passing silently.
const STANDARD_VOCABULARIES=['urn:fieldwork:','http://www.opengis.net/ont/geosparql#',
  'http://www.w3.org/ns/prov#','http://qudt.org/schema/qudt/','http://purl.org/dc/terms/',
  'http://www.w3.org/ns/dcat#','http://www.w3.org/2004/02/skos/core#'];

export function classifyWidgets(releases,catalog){
  const problems=[],widgets=[];
  const packs=(catalog.packs??[]).map(pack=>({id:pack.id,name:pack.name,namespace:pack.namespace}));
  for(const [nodeType,release] of Object.entries(releases)){
    const iris=(release.ontology?.mappings??[]).map(mapping=>mapping.iri);
    const foreign=iris.filter(iri=>!STANDARD_VOCABULARIES.some(prefix=>iri.startsWith(prefix)));
    const owners=[...new Set(foreign.map(iri=>packs.find(pack=>iri.startsWith(pack.namespace))?.id??`unknown:${iri}`))];
    for(const owner of owners)if(owner.startsWith('unknown:'))
      problems.push(`${nodeType} maps to ${owner.slice(8)}, which is neither a host vocabulary nor a namespace of any catalogued pack`);
    if(owners.length>1)problems.push(`${nodeType} maps to more than one domain: ${owners.join(', ')}. A widget belongs to one domain or to none.`);
    const pack=owners.length===1&&!owners[0].startsWith('unknown:')?owners[0]:null;
    // A retired widget is archived, not merely unaddable: it leaves the palette, the counts and
    // the coverage ledger. `implementationStatus` has been a valid field since this format was
    // written and no file read it, so a declared retirement had no effect anywhere.
    const retired=release.implementationStatus==='retired';
    widgets.push({nodeType,classification:foreign.length?'domain':'standard',...(pack?{pack}:{}),...(retired?{retired:true}:{})});
  }
  const live=widgets.filter(w=>!w.retired);
  const domain=live.filter(w=>w.classification==='domain');
  return {problems,widgets:widgets.sort((a,b)=>a.nodeType.localeCompare(b.nodeType)),
    retiredCount:widgets.length-live.length,
    standardCount:live.length-domain.length,domainCount:domain.length,
    byPack:Object.fromEntries(packs.map(pack=>[pack.id,domain.filter(w=>w.pack===pack.id).map(w=>w.nodeType)]))};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const result=await validateRegistry();
    console.log(`Widget registry valid: ${result.widgets} widgets, ${result.releases} releases. No runtime version dispatch is implied.`);
    const registryDoc=JSON.parse(await readFile(localPath('widgets/registry.json'),'utf8'));
    const parityDoc=JSON.parse(await readFile(localPath('widgets/parity.json'),'utf8'));
    const parity=checkParity(parityDoc,registryDoc);
    const catalogDoc=JSON.parse(await readFile(localPath('widgets/packs.json'),'utf8'));
    const vendored=checkVendored(catalogDoc,path=>{try{return readFileSync(localPath(path),'utf8');}catch{return null;}});
    const releases=Object.fromEntries(registryDoc.widgets.map(w=>[w.nodeType,
      JSON.parse(readFileSync(localPath(w.releases.find(r=>r.version===w.currentVersion).path),'utf8'))]));
    const kinds=classifyWidgets(releases,catalogDoc);
    console.log(`  widgets: ${kinds.standardCount} standard (ship with the application, any domain), ${kinds.domainCount} domain`);
    for(const [pack,types] of Object.entries(kinds.byPack))if(types.length)console.log(`  domain: ${pack} → ${types.join(', ')}`);
    if(kinds.problems.length){for(const problem of kinds.problems)console.error(`CLASSIFICATION PROBLEM: ${problem}`);process.exitCode=1;}
    const generated=JSON.parse(readFileSync(localPath('widgets/classification.json'),'utf8'));
    if(JSON.stringify(generated.widgets)!==JSON.stringify(kinds.widgets))
      {console.error('CLASSIFICATION PROBLEM: widgets/classification.json is stale; rebuild to regenerate it');process.exitCode=1;}
    for(const file of vendored.checked)console.log(`  vendored: ${file} matches the digest the catalog pins`);
    if(vendored.problems.length){for(const problem of vendored.problems)console.error(`VENDOR PROBLEM: ${problem}`);process.exitCode=1;}
    for(const note of parity.notes)console.log(`  parity: ${note}`);
    if(parity.problems.length){for(const problem of parity.problems)console.error(`PARITY PROBLEM: ${problem}`);process.exitCode=1;}
  }
  catch(error){console.error(error.message);process.exitCode=1;}
}
