// Exports validation fixtures for the accompanying Validation Lab.
// Data crosses one way only: Fieldwork exports, the lab reads and recomputes from
// declaredParameters alone. See docs/experiments/41-validation-lab.md.
//
// Usage: node scripts/export-validation-fixture.mjs <fixtureId> <outputDir>
//        fixtureId: reproject-utm35s-001 | project-forward-utm30n-001 | clip-all-touched-001
//                   | deduplicate-facilities-001
//                   | measure-area-001 | mean-center-001
//                   | reachability-soho-001
//                   | relate-snow-001 | two-by-two-snow-002 | nssp-syndromes-001 | relate-spelling-sl-001 | boundary-repair-001 | group-snow-001 | group-shares-snow-001 | area-join-snow-001
//                   | select-range-london-001
//                   | regression-salmonella-001 | regression-nyc-001 (needs NYC_PKG)
//                   | sample-satellite-s5p-001 | lag-response-brazil-001 | regression-strata-brazil-001
//                   | lag-models-brazil-001 | sea-level-heights-manila-001 | chains-hagelloch-001 | tree-hagelloch-001 | links-hagelloch-001 | scan-hagelloch-001 | detect-unusual-counts-001 | qr-links-001 | qr-mark-001 | georef-001 | mers-korea-001 | mers-epi-001
//                   | population-districts-001 (needs POP_FILES)
//                   | two-by-two-tests-001 | two-by-two-strata-001 | two-by-two-endometrial-001 | chains-mers-001 | rate-rio-001 | rate-standardized-001 | two-by-two-paf-screening-001 | case-series-completeness-001 | regression-hac-synthetic-001 | network-hagelloch-001 | network-literature-001
//                   | pool-estimates-001 | pool-binomial-normal-001 | spatial-autocorrelation-001 | spatial-autocorrelation-q-001 | regression-linear-001 | regression-counts-001 | query-tables-001
//                   | contours-001 (reads Copernicus DEM from Planetary Computer)
//                   | raster-tiles-001 | road-times-001
//                   | diagnostic-accuracy-001 | sample-size-001 | descriptive-hagelloch-001 | descriptive-snow-001 | descriptive-percentiles-001 | date-forms-001 | week-ids-001 | web-mercator-001
//                   | survey-design-goma-001, rate-survey-goma-001, two-by-two-survey-goma-001, regression-survey-goma-001 (read the Goma survey workbook: GOMA_XLSX, default ~/Downloads/Fieldwork/msf-goma-ocv-2022/)
//                   | call-mutations-001, genetic-distance-001 (need FIELDWORK_HIV_POL_FASTA) | phylo-tree-001
//                   | matched-sets-001 | conditional-logistic-001 | matched-sets-002 | conditional-logistic-002 (read example-1976-los-angeles-endometrial beside this repository)
//                   | appraised-works-shares-001 | donut-geomask-001 | two-by-two-impact-001 | cell-shares-001 | utm-001 | shapefile-001
//                   | time-to-event-001 (reads example-2015-mers-korea beside this repository)
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {declaredComputation} from './computation-digest.mjs';
import {reprojectToCRS84,projectFromCRS84} from '../build/reproject.js';
import {clipRaster,encodeRaster} from '../build/raster.js';
import {calculateArea,AREA_METHOD} from '../build/area-computation.js';
import {areaTotals,crossedCells} from '../build/raster-areas.js';
import {computeMeanCenter} from '../build/mean-center.js';
import {snapToNetwork} from '../build/network-snap.js';
import {reachableNodes} from '../build/reachable-nodes.js';
import {johnSnowExample,snowCurveExample,snowDeathsExample} from '../build/john-snow.js';
import {convexHull} from '../build/convex-hull.js';
import {fillInteriorGaps} from '../build/fill-interior-gaps.js';
import {combinedArea} from '../build/combined-area.js';
import {timeToEvent,timeToEventTable} from '../build/time-to-event.js';
import {clipPointsToPolygons} from '../build/clip-points.js';
import {voronoi,clipPolygons,summarizePolygons,isochrone,metric} from '../build/catchments.js';
import {collectPolygonLayers} from '../build/polygon-layers.js';
import {bufferPoint,BUFFER_POINT_STEPS} from '../build/buffer-point.js';
import {aggregateHex,moveDonut,displacementBand,nearerOriginals,spatialK} from '../build/geoprivacy.js';
import {parseFasta} from '../build/sequence-set.js';
import {HXB2_POL_GENES,buildReferenceIndex,alignQueryToReference,callMutationsFromAlignment,reverseComplement} from '../build/pairwise-align-and-call.js';
import {buildHxb2SdrmMask,projectAlignmentsToWindow,computeGeneticDistances} from '../build/genetic-distance.js';
import {parseNewick,parseAuspiceJson,phyloTipTable} from '../build/phylo-tree.js';
import {caseSeriesFromTable} from '../build/case-series.js';
import {relateTable,relateShape,gapSignature} from '../build/relate-table.js';
import {groupTable} from '../build/group-table.js';
import {selectRange,selectRows} from '../build/select-rows.js';
import {appendTables} from '../build/append-rows.js';
import {tableChart} from '../build/chart-output.js';
import {chartVegaSpec} from '../build/chart-vega.js';
import {fitRegression,specFrom,rowsOf,regressionTable,fitEachExposure,regressionsTable} from '../build/regression.js';
import {relateAtShifts} from '../build/relate-table.js';
import {computeRateTwoByTwo} from '../build/two-by-two-rates.js';
import {tablePoints} from '../build/table-points.js';
import {groupTable as totalWithin} from '../build/group-table.js';
import {rateTwoByTwoSentence,computeTwoByTwo} from '../build/two-by-two.js';
import {DESIGN_LICENCES,includedMeasures,boxedMeasures,readUnderDesign} from '../build/study-design.js';
import {surveySampleSize,twoGroupSampleSize} from '../build/sample-size.js';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {hydrateWorkflow as hydrated} from '../build/project.js';
import {hagellochPeopleExample} from '../build/hagelloch-example.js';
import {inspectRaster,readRasterWindow,rasterWindow} from '../build/raster.js';
import {sampleRaster} from '../build/sample-raster.js';
import {nearestPlaces,distancesAsTable,pointsAsTable} from '../build/core.js';
import {transmissionTree} from '../build/transmission-tree.js';
import {mapOutput} from '../build/map-output.js';
import {spaceTimeScan,spaceTimeReplay} from '../build/space-time-scan.js';
import {qrMatrix,qrDrawn} from '../build/qr.js';
import {fitPlacement} from '../build/georeference.js';
import {catalogLinks,builtInLinks} from '../build/example-links.js';
import {authoredSubjects} from '../build/authored-application.js';
import {evaluateAuthored,evaluatedTable} from '../build/rule-evaluation.js';
import {repairBoundary,REPAIR_RULE} from '../build/boundary-repair.js';
import {validateDrawnGeometry} from '../build/study-area.js';
import {parseCSV} from '../build/input-data.js';
import {unzipSync} from 'fflate';
import {readStata} from '../build/stata.js';
import {joinTableToAreas} from '../build/area-join.js';
import {computeRate,fromTable,rateTable as rateTableOf} from '../build/rate.js';
import {gunzipSync} from 'node:zlib';
import {deduplicatePoints,jaroWinkler,normaliseName} from '../build/deduplicate-points.js';
import {runInThisContext} from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolveRuleset} from '../build/rulesets.js';
import {readAtPoints,OFF_SWATH_FACTOR,OFF_SWATH_FLOOR} from '../build/satellite-read.js';
import {sampleTable,readerFor} from '../build/satellite-sample.js';
import {FILL} from '../build/satellite-pixels.js';
import h5wasm from 'h5wasm/node';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// ANOTHER REPOSITORY'S GIT, without this one's: a git hook (pre-push) exports GIT_DIR and its kin, and a `git -C` into an
// example's checkout then reads this repository instead (the MERS fixtures failed only under the hook, 0.169.0).
const OWN_REPO_ENV=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX|COMMON_DIR|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|NAMESPACE)$/.test(k)));

// The reasoner in node, the same engine and version the browser worker runs. `vendor/eye-21.1.24.js`
// is a webpack bundle assigning to `var eyereasoner`, so `runInThisContext` puts it in scope --
// the technique the ruleset exporter established on 2026-10-12 (removed 2026-11-26: the three rulesets it exported
// went with Old Naledi, and check 23 keeps their record). A fixture that
// recorded a classification without running the reasoner would be recording an assumption.
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye-21.1.24.js'});
const reasonFixture=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
const registry=JSON.parse(await readFile(new URL('../widgets/registry.json',import.meta.url),'utf8'));
const widgetOf=nodeType=>registry.widgets.find(w=>w.nodeType===nodeType);
const sha256=data=>createHash('sha256').update(data).digest('hex');

/** A TABLE AN EXAMPLE FETCHES FROM ITS OWN REPOSITORY, read from the checkout beside this one (item 31, 2026-12-20):
 *  no builder reaches the network at gate time. The spec names a raw.githubusercontent.com address at a commit and the
 *  file's SHA-256. The bytes come from that commit if the checkout has it, or else from the commit it is at -- CI clones
 *  each example at its catalogue pin, one commit deep -- and either is used only if its digest is the spec's. */
const pinnedRemoteFile=spec=>{
  const m=/^https:\/\/raw\.githubusercontent\.com\/[^/]+\/([^/]+)\/([0-9a-f]{40})\/(.+)$/.exec(spec.url);
  if(!m||spec.entry||spec.archiveSha256)throw new Error(`${spec.url} is not a file at a commit of an example repository, so it cannot be read without the network.`);
  const [,repo,commit,path]=m,dir=new URL(`../../${repo}/`,import.meta.url).pathname;
  if(!existsSync(dir))throw new Error(`${repo} is not on this machine beside this repository.`);
  for(const at of [commit,'HEAD']){
    let bytes;
    try{bytes=execFileSync('git',['-C',dir,'show',`${at}:${decodeURIComponent(path)}`],{maxBuffer:1<<30,env:OWN_REPO_ENV,stdio:['ignore','pipe','ignore']});}catch{continue;}
    if(sha256(bytes)===spec.sha256)return new File([bytes],path.split('/').pop());
  }
  throw new Error(`No copy of ${path} in ${repo} beside this repository has the digest the table was read with (${spec.sha256.slice(0,12)}…).`);
};
const MAX_ROWS_SALMONELLA=20000,MAX_ROWS_NYC=20000;

/** JSON with every object's keys sorted and no whitespace.
 *
 *  The fixture's integrity is taken over this rather than over the file's bytes, because
 *  byte identity does not survive the transport the lab actually uses: JupyterLite serves a
 *  `.json` as parsed JSON and the kernel reads a re-serialised form — 2,724 bytes on disk
 *  arrived as 1,926 — so a digest of the file could never match. Measured 2026-10-11, when
 *  six of seven notebooks were found to fail in the browser for this reason and for the
 *  sidecar it depended on.
 *
 *  Python's `json.dumps(obj, sort_keys=True, separators=(',', ':'), ensure_ascii=False)`
 *  produces the same string, which is what the lab recomputes. Arrays keep their order:
 *  only object keys are sorted. */
// TWO THINGS JSON.stringify DOES THAT PYTHON DOES NOT, refused rather than written: a typed array becomes an object
// keyed by index, and an object's integer-like keys ("0", "10", "2") are always enumerated in numeric order, whatever
// order they are inserted in, so they cannot be sorted as Python sorts them. Either would give a fixture whose
// integrity the lab cannot reproduce (found 2026-11-26, check 02). A fixture states such values as a list.
const canonical=value=>JSON.stringify(value,(key,inner)=>{
  if(ArrayBuffer.isView(inner))throw new Error(`A typed array at "${key}": write it as a list (Array.from) so the lab reads what Fieldwork wrote.`);
  if(!inner||typeof inner!=='object'||Array.isArray(inner))return inner;
  const keys=Object.keys(inner),numeric=keys.find(k=>/^(0|[1-9]\d*)$/.test(k));
  if(numeric!==undefined)throw new Error(`An integer-like key "${numeric}" under "${key}": JavaScript orders such keys numerically and Python sorts them as text, so the integrity could not be reproduced. Write the values as a list.`);
  return Object.fromEntries(keys.sort().map(k=>[k,inner[k]]));
});
const canonicalDigest=value=>sha256(Buffer.from(canonical(value),'utf8'));
/** MATCHED SETS MADE UP FOR LAB CHECK 92 (item 28): 240 sets of one case and 1 to 4 controls, from a fixed linear
 *  congruential sequence, with exposure more likely in cases, a numeric age and a three-valued site for each person; then one set of
 *  each kind the steps leave out: two cases, no case, no control, a missing value, a value not named. */
// THE 1:4 ENDOMETRIAL SETS (item 28): bdendo at the commit widgets/examples.json pins, the columns the example's second
// workflow and lab check 92 read, every value as the file writes it.
function endometrialSets(){
  const pin=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
    .find(e=>e.id==='urn:fieldwork:example:los-angeles-endometrial-1976');
  const dir=new URL('../../example-1976-los-angeles-endometrial/',import.meta.url);
  if(!existsSync(dir))throw new Error('example-1976-los-angeles-endometrial is not on this machine beside this repository.');
  const text=execFileSync('git',['-C',dir.pathname,'show',`${pin.commit}:data/bdendo.csv`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString();
  const csv=parseCSV(text,1e6,1e9),at=Object.fromEntries(csv.headers.map((h,i)=>[h,i]));
  const rows=csv.rows.map(r=>Object.fromEntries(['set','d','est','gall'].map(c=>[c,(r[at[c]]??'').trim()])));
  return {rows,source:`example-1976-los-angeles-endometrial at ${pin.commit}, data/bdendo.csv: Epi 2.66's bdendo (GPL-2), from Breslow and Day, IARC Scientific Publications No. 32 (1980), Appendix III.`};
}

function matchedSetRows(){
  let seed=20261225;const next=()=>(seed=(Math.imul(seed,1103515245)+12345)>>>0)/4294967296;
  const rows=[],sites=['north','river','town'];
  for(let s=1;s<=240;s++){const controls=1+Math.floor(next()*4);
    // SITE VARIES WITHIN A SET: one the same across a set is absorbed by the matching, and the model refuses it as collinear.
    const person=(isCase)=>({set:`m${s}`,case:isCase?'1':'0',e:next()<(isCase?0.45:0.25)?'yes':'no',age:String(30+Math.floor(next()*40)),site:sites[Math.floor(next()*3)]});
    rows.push(person(true));for(let j=0;j<controls;j++)rows.push(person(false));}
  rows.push({set:'two-cases',case:'1',e:'yes',age:'41',site:'town'},{set:'two-cases',case:'1',e:'no',age:'42',site:'town'},{set:'two-cases',case:'0',e:'no',age:'43',site:'town'});
  rows.push({set:'no-case',case:'0',e:'yes',age:'44',site:'river'},{set:'no-case',case:'0',e:'no',age:'45',site:'river'});
  rows.push({set:'no-control',case:'1',e:'yes',age:'46',site:'north'});
  rows.push({set:'missing',case:'1',e:'',age:'47',site:'north'},{set:'missing',case:'0',e:'no',age:'48',site:'north'});
  rows.push({set:'unnamed',case:'1',e:'maybe',age:'49',site:'town'},{set:'unnamed',case:'0',e:'no',age:'50',site:'town'});
  return {rows};
}

const base=(id,nodeType,label,implementation)=>({
  schema:'fieldwork/validation-fixture/1',fixtureId:id,exportedAt:new Date().toISOString(),
  application:{name:'Fieldwork',version},
  operation:{widget:widgetOf(nodeType).id,release:widgetOf(nodeType).currentVersion,label,implementation}
});


/** The Soho corridors the isochrone produces, per band, unfilled: the layer the two summarising widgets below receive
 *  in the John Snow example. Corridors retain their interior holes, so this is the only layer in the project that
 *  exercises a hole. Drawn by Network isochrone since 2026-12-11, when Reachable corridor and Travel time band, which
 *  drew it as separate steps, retired into it with the same corridor code (docs/audits/reachable-corridor-retired.md). */
const sohoCorridors=minutesList=>{
  const example=johnSnowExample('snow-isochrone');
  const network=example.nodes.find(n=>n.type==='network_input').params.data;
  const pumps=example.nodes.find(n=>n.id==='pumps').params.data;
  const zone=30,hemisphere='north',speedMPerMin=75,bufferM=25,direction='outbound';
  return {zone,hemisphere,bufferM,speedMPerMin,direction,
    layers:minutesList.map(minutes=>isochrone(pumps,network,{label:`Within ${minutes} minutes`,zone,hemisphere,minutes,
      speedMPerMin,bufferM,maxSnapM:100,direction,fillHoles:false}))};
};

/** The John Snow Voronoi chain as the example runs it: nearest-pump cells, clipped to the
 *  reporting rectangle, then the death locations counted inside them. Two widgets are checked
 *  from this one chain, and both receive exactly what a practitioner opening the example sees. */
const sohoVoronoiChain=()=>{
  const example=johnSnowExample('snow-voronoi');
  const node=id=>example.nodes.find(n=>n.id===id);
  const pumps=node('pumps').params.data,deaths=node('locations').params.data;
  const boundary=node('study').params.geometry;
  const zone=30,hemisphere='north';
  const cells=voronoi(pumps,boundary,zone,hemisphere);
  const clipped=clipPolygons(cells,boundary);
  const summarised=summarizePolygons(clipped,deaths,node('summary').params);
  return {pumps,deaths,boundary,zone,hemisphere,cells,clipped,summarised,
    summaryParams:node('summary').params};
};

/** SNOW'S TWO TABLES, out of the worked example rather than retyped here.
 *
 *  The subject of checks 28 and 29 is the step a reader of the South London example actually
 *  runs, so the input has to be that example's own data: Table VIII (32 sub-districts x two
 *  measures, 64 long rows) as the left table, and Table XII (one row per sub-district, carrying
 *  the company that supplied it) as the right. The alternative -- transcribing the figures into
 *  this script -- would make the fixture a check on this file instead of on the example.
 *
 *  Read from the sibling checkout at the repository boundary, which is a LICENCE boundary: the
 *  example cannot be merged into Fieldwork, so a fixture built from it is built from a clone.
 *  Absent clone, absent fixture, said plainly rather than silently substituted.
 */
/** A PROJECT BUNDLE READ AS IMPORT READS IT (2026-12-28): since 0.229 a table travels under payloads, named by
 *  dataRef, and South London's export at 865d303 is the first of its pins to carry them. Each workflow is put back
 *  whole, in the shape the bundle held it, so a builder that reads `document.nodes` finds its tables. */
const readBundle=path=>{
  // AT THE PINNED COMMIT (PR #69's review): the checkout beside this repository may be ahead of or behind the pin in
  // widgets/examples.json, and a fixture is the pin's, as every other example builder here reads it.
  const dir=new URL('./',path),name=dir.pathname.replace(/\/$/,'').split('/').pop();
  const pin=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
    .find(e=>e.repository?.replace(/\/$/,'').endsWith(`/${name}`));
  if(!pin?.commit)throw new Error(`${name} is not pinned in widgets/examples.json.`);
  const bundle=JSON.parse(gunzipSync(execFileSync('git',['-C',dir.pathname,'show',`${pin.commit}:fieldwork-project.json.gz`],
    {maxBuffer:1<<30,env:OWN_REPO_ENV})));
  for(const w of bundle.workflows??[]){
    if(w.document?.workflow)w.document={...w.document,workflow:hydrated(w.document.workflow,bundle.payloads??{},true)};
    else if(w.document)w.document=hydrated(w.document,bundle.payloads??{},true);
  }
  return bundle;
};
const southLondonTables=()=>{
  const path=new URL('../../example-1855-cholera-south-london/fieldwork-project.json.gz',import.meta.url);
  let bundle;
  try{bundle=readBundle(path);}
  catch{throw new Error('example-1855-cholera-south-london is not checked out beside this repository, '
    +'and these fixtures are built from its tables rather than from figures retyped here. '
    +'Clone it at ../example-1855-cholera-south-london and run this again.');}
  // FOUND BY NAME, BECAUSE A KEY IS MINTED AND A NAME IS CHOSEN.
  //
  // These three fixtures resolved `south-london/contingency` and `south-london/choropleth` until
  // 2026-10-31, when all three stopped building: the pinned bundle's keys had become
  // `snow-s-south-london-water-supply-study-1854-4/w1` through `/w8`. Nothing was renamed. The
  // eighth workflow was built BY HAND from the palette, per the standing rule that a worked
  // example must be reproducible that way, and the rebuilt bundle therefore carries the keys the
  // APPLICATION mints rather than the ones an earlier scripted bundle carried.
  //
  // `mintWorkflowKey` (app.ts) is the only thing that makes a workflow key and it makes exactly
  // `${projectId}/w${n}`. So a semantic key is not something a practitioner can produce, and a
  // fixture that resolves one is pinned to a bundle no hand-built example can reproduce. Worse,
  // the project id carries a dedupe counter -- the `-4` above -- so the key changes again the next
  // time the project is rebuilt, and a lookup by key would break on a rebuild that renamed
  // nothing.
  //
  // The name is what the practitioner wrote and what the catalog shows. It can be edited, which a
  // key cannot, so this fails loudly and lists what the checkout holds rather than resolving to
  // the wrong workflow.
  const byName=name=>{
    const found=bundle.workflows.filter(w=>w.document?.name===name);
    // Read as the application reads it: validateWorkflow migrates what a release renamed, such as Rate's
    // `group` (Rate 0.8.0, 2026-12-08), which a pinned bundle still carries.
    if(found.length===1)return {...found[0],document:validateWorkflow(found[0].document)};
    throw new Error(`That checkout carries ${found.length===0?'no':found.length} workflow`
      +`${found.length===1?'':'s'} named "${name}". It holds: `
      +bundle.workflows.map(w=>`"${w.document?.name}"`).join(', ')
      +'. These fixtures find a workflow by the name a practitioner gave it, because a workflow '
      +'KEY is minted as `${projectId}/w${n}` and carries no meaning across a rebuild.');
  };
  const workflow=byName('Were deaths more common with one water supply than the other?');
  const node=id=>workflow.document.nodes.find(n=>n.id===id).params.data;
  const choropleth=byName('Where were deaths per 1,000 people highest?');
  const cnode=id=>choropleth.document.nodes.find(n=>n.id===id);
  return {left:node('table-viii'),right:node('table-xii'),
    // The choropleth chain: Table VIII, the rate declared over it, and the study area's named
    // parts. The join matches on NAMES, so no geometry is needed and none travels -- which also
    // keeps a BSD-2-Clause boundary file out of a fixture that would otherwise redistribute it.
    // The choropleth has its OWN Table VIII node: 224 rows over seven measures, keyed `count`,
    // where the contingency workflow's carries 64 rows over two, keyed `people`. Same label, same
    // published table, different transcription for a different question -- so the rate has to be
    // computed over this one, not over the other.
    rateTable:cnode('table-viii').params.data,
    rateParams:cnode('mortality').params,
    joinParams:cnode('shaded').params,
    units:cnode('sub-districts').params.boundary.units,
    boundaryProvenance:(({boundaryID,source,licence,licenceSource,canonical,yearRepresented})=>
      ({boundaryID,source,licence,licenceSource,canonical,yearRepresented}))(
      cnode('sub-districts').params.boundary),
    commit:bundle.exportedAt,project:bundle.project.id};
};

/** THE SAME 32 SUBJECTS, SPELLED BY A SECOND SOURCE.
 *
 *  Snow's two tables agree with each other letter for letter, because both transcribe one book --
 *  which is why check 28 recorded that it could not reach the case a practitioner actually meets:
 *  *"St. George, Camberwell" against "St George Camberwell" is the case a practitioner will
 *  actually meet, and neither this fixture nor this check reaches it.*
 *
 *  The published sub-district boundaries are that second source, and they spell nine of the 32
 *  without their comma. Names and the supplying company only -- NO geometry, the same restraint
 *  `southLondonTables` states for the units it carries, so a BSD-2-Clause boundary file is not
 *  redistributed through a fixture. The provenance travels with the names. */
const southLondonBoundaryTable=()=>{
  const path=new URL('../../example-1855-cholera-south-london/geo/sub-districts-csds.geojson',import.meta.url);
  let collection;
  try{collection=JSON.parse(readFileSync(path,'utf8'));}
  catch{throw new Error('example-1855-cholera-south-london is not checked out beside this repository, '
    +'and the boundary spellings these cases turn on are read from its published boundary file.');}
  const rows=collection.features
    .filter(feature=>typeof feature.properties?.subdist==='string')
    .map(feature=>({key:{sub_district:feature.properties.subdist,
      supplier:String(feature.properties.supplier)},value:Number(feature.properties.pop1851)}));
  return {kind:'data-table',keys:['sub_district','supplier'],valueField:'people',
    rows,rowCount:rows.length,missingValueCount:0};
};


// GeoTIFF.js reads a Blob through the browser's FileReader; emulate only that, as tests/raster.test.mjs does.
globalThis.FileReader??=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onload({target:this});},error=>{this.error=error;this.onerror(error);});}};
const numberOr=v=>v===undefined||v===null||v===''?null:Number(v);
const encodeGrid=grid=>Buffer.from(encodeRaster(grid));
/** THE HIV-1 POL SEQUENCES TWO GENOMIC FIXTURES ALIGN AGAINST, read once. GenBank's records are public domain and
 *  Steegen et al. 2016 is CC BY 4.0. This said 433 kB of sequence was not something this repository carries, and
 *  looked outside it; **that changed on 2026-12-16**, because four spike test suites read the same sequences by
 *  absolute path on one author's machine and so failed with ENOENT in CI every night. The 464 kB is committed under
 *  `tests/fixtures/steegen-2016-hiv-pol`, with its accessions and digests, and is read from there — one copy, which
 *  is the point of moving it in rather than two paths that can disagree. `FIELDWORK_HIV_POL_FASTA` still overrides
 *  it, and a missing copy still names the two builders that need it while the rest of the dry run goes on.
 *  Phylogenetic tree's fixture needs nothing from here and builds everywhere. */
const HIV_POL_FASTA=(process.env.FIELDWORK_HIV_POL_FASTA
  ??new URL('../tests/fixtures/steegen-2016-hiv-pol',import.meta.url).pathname).replace(/\/$/,'');
let hivPolRead=null;
const hivPol=async()=>{
  if(hivPolRead)return hivPolRead;
  let hxb2Text,polText;
  try{
    hxb2Text=await readFile(`${HIV_POL_FASTA}/hxb2-K03455.1.fasta`,'utf8');
    polText=await readFile(`${HIV_POL_FASTA}/steegen-2016-277-pol.fasta`,'utf8');
  }catch{
    throw new Error(`The HIV-1 pol sequences are not on this machine at ${HIV_POL_FASTA}. `
      +'Set FIELDWORK_HIV_POL_FASTA to a local copy of hxb2-K03455.1.fasta and steegen-2016-277-pol.fasta.');
  }
  const hxb2Full=parseFasta(hxb2Text).sequences[0].sequence;
  hivPolRead={hxb2Full,index:buildReferenceIndex(hxb2Full),
    byId:new Map(parseFasta(polText).sequences.map(sequence=>[sequence.id,sequence]))};
  return hivPolRead;
};
const builders={
  'donut-geomask-001'(){
    // THE DONUT'S SEEDED DRAW, AND EACH MOVED POINT'S SPATIAL k (lab check 81; TODO items 2 and 21, 2026-12-20), on
    // Snow's 250 death locations -- the only widget in the ledger whose output is deliberately wrong, so what the lab
    // checks is a procedure: every figure is reproducible from the declared parameters alone. The generator is a 32-bit
    // linear congruential one with Numerical Recipes' constants, drawn bearing first and distance second, once per point
    // in input order, and each point is carried that far along the WGS84 geodesic (kernel/src/donut.rs).
    //
    // Cases, because one would not reach the conditions that matter:
    //   50-500 m at seed 7, the band the geoprivacy literature uses and the kernel's own test, under both draws;
    //   the same band at another seed, so the lab can confirm the seed drives the draw rather than decorating it;
    //   0-100 m under both draws, where the inner radius is zero and a move can be of almost no length;
    //   50-125 m at seed 42 under both draws, the band whose k the donut's release record states for these deaths.
    //
    // The radial distribution is measured, not judged: even over the distance (unset, what every masked export before
    // 0.7.0 used, areal density falling as 1/r) or even over the ring's area (Hampton and others 2010, Int J Health Geogr
    // 9:56). k counts the originals strictly nearer a moved point than its own, plus one: a teaching measure of points,
    // not of the people living around them.
    const deaths=johnSnowExample('snow-voronoi').nodes.find(n=>n.id==='locations').params.data;
    // The last case leaves the draw unset, as every workflow saved before 0.7.0 does (Gemini's review of PR #23), so the
    // lab can see that unset is even over the distance; and each moved point carries its properties as the widget writes
    // them, so the lab can see that none points back to the original it came from.
    const cases=[[50,500,7,'distance'],[50,500,7,'area'],[50,500,20261218,'distance'],[0,100,7,'distance'],[0,100,7,'area'],
      [50,125,42,'distance'],[50,125,42,'area'],[50,500,7,undefined]].map(([innerM,outerM,seed,radialDraw])=>{
        const params={label:'Move points in a donut',innerM,outerM,seed,...(radialDraw?{radialDraw}:{})};
        const moved=moveDonut(deaths,params);
        return {name:`${innerM}-${outerM} m, seed ${seed}, ${radialDraw===undefined?'the draw unset':`even over the ${radialDraw==='area'?'ring\u2019s area':'distance'}`}`,
          options:{innerM,outerM,seed,...(radialDraw?{radialDraw}:{})},
          moved:moved.features.map(f=>({id:String(f.id),properties:f.properties,coordinates:f.geometry.coordinates})),
          displacement:displacementBand(deaths,moved),
          nearerOriginals:nearerOriginals(deaths,moved),
          spatialK:spatialK(deaths,moved)};
      });
    return {fixture:{
      ...base('donut-geomask-001','donut_geomask','Move points in a donut: the seeded draw, and each moved point\u2019s spatial k','src/geoprivacy.ts#moveDonut; src/geoprivacy.ts#spatialK; kernel/src/donut.rs'),
      declaredParameters:{
        computationCRS:'OGC:CRS84',ellipsoid:'WGS84',
        generator:'A 32-bit linear congruential generator, state <- (1664525 state + 1013904223) mod 2^32, started at the seed, each draw the new state divided by 2^32. Numerical Recipes\u2019 constants.',
        drawRule:'For each point in input order, two draws: the first is a bearing, 360 degrees times the draw, clockwise from north; the second, u, gives the distance in metres: inner + (outer - inner) u even over the distance, or sqrt(inner^2 + u (outer^2 - inner^2)) even over the ring\u2019s area. The bearings are the same under both.',
        moveRule:'The point is carried that bearing and that distance along the WGS84 geodesic, by the direct geodesic problem.',
        radialDistribution:'Even over the distance: distance uniform on [inner, outer], so areal density over the ring falls as 1/r. Even over the ring\u2019s area: P(distance <= r) = (r^2 - inner^2) / (outer^2 - inner^2).',
        orderRule:'One moved point per input point, in input order. The moved layer carries no field pointing back to the point it came from.',
        unsetDrawRule:'A step with no radialDraw draws even over the distance, so a workflow saved before 0.7.0 moves its points where it always did.',
        displacementRule:'The band reported is the least, median and greatest geodesic distance from each original point to its own moved point, in metres, the median being the lower of the two middle values at an even count. Only the step that moved the points can pair them.',
        spatialKRule:'For each moved point, nearerOriginals is the count of original points strictly nearer it, along the WGS84 geodesic, than its own original; its spatial k is that count plus one. ownNearest is the count of moved points with k = 1; median is the lower middle k at an even count.',
        semantics:'A demonstration of geomasking, not a privacy guarantee, and the widget says so. The seed is published with the output, so the draw is reproducible by anyone holding it; a masked dataset released with its seed is not masked.'
      },
      input:{points:deaths.features.map(f=>({id:String(f.id),properties:f.properties??{},
        coordinates:f.geometry?f.geometry.coordinates:null}))},
      output:{cases},
      note:'For each case, redraw the generator in Python, take bearing then distance per point in input order, move each point with pyproj\u2019s WGS84 geodesic, and compare coordinates. Then recompute every geodesic distance, check it lies in the band, recompute the reported displacement band, test the radial distribution against both models, and recount every moved point\u2019s nearer originals by brute force. Check that the case with the draw unset moves the points where the distance draw at the same seed does, and that no moved point\u2019s id or properties carry its original\u2019s id or any of its original\u2019s property values.'
    },files:{}};
  },
  'hex-soho-001'(){
    // The 250 death locations grouped into H3 cells, which is what the geoprivacy example does.
    // Two things are checked and only one is arithmetic: the cell each point lands in, which is
    // h3's own indexing, and the sparse-cell rule, which is Fieldwork's.
    //
    // Two resolutions, because the example's own setting does not exercise the rule it depends
    // on. At resolution 9 all 250 deaths fall into five cells, every one of them above the
    // minimum, so nothing is dropped and the sparse rule is never reached. Resolution 11 splits
    // them far enough to produce single-point cells, which is the case that makes points vanish
    // from the output -- and the case worth checking.
    const deaths=johnSnowExample('snow-voronoi').nodes.find(n=>n.id==='locations').params.data;
    const minOccupancy=2;
    const cases=[9,11].map(resolution=>{
      const hexed=aggregateHex(deaths,{label:'H3 cell aggregation',resolution,minOccupancy});
      return {options:{resolution,minOccupancy},
        cells:hexed.features.map(f=>({h3:f.id,count:f.count,
          boundary:f.geometry.coordinates[0],centre:hexed.sites.find(s=>s.id===f.id).geometry.coordinates})),
        cellsKept:hexed.features.length,
        summary:hexed.summary,
        note:hexed.notes[0]};
    });
    return {fixture:{
      ...base('hex-soho-001','aggregate_points_to_h3_cell','Aggregate points in hexagons','src/geoprivacy.ts#aggregateHex'),
      declaredParameters:{
        computationCRS:'OGC:CRS84',minOccupancy,resolutions:[9,11],
        indexRule:'Each located point is indexed to the H3 cell containing it at the stated resolution, by latitude and longitude. The cell boundary returned is h3\u2019s own boundary for that cell.',
        sparseRule:`A cell holding fewer than ${minOccupancy} points is omitted from the output entirely rather than returned with a small count, so its points are not represented at all. The number of omitted cells is reported.`,
        orderRule:'Kept cells are ordered by their H3 index as a string.',
        semantics:'Occupancy is not an anonymity guarantee. A minimum of two means no cell in the output holds exactly one point; it does not mean an individual cannot be identified from a cell plus anything else a reader knows.'
      },
      input:{points:deaths.features.map(f=>({id:String(f.id),
        coordinates:f.geometry?f.geometry.coordinates:null}))},
      output:{cases},
      note:'For each case, index every point to its H3 cell with h3-py, count per cell, apply the minimum-occupancy rule, and compare the cells kept, their counts, boundaries and centres, and how many points the rule dropped.'
    },files:{}};
  },
  'case-series-soho-001'(){
    // Snow 1855 Table 1: deaths by date, 43 daily rows, which the epidemic curve in the John
    // Snow example renders. The widget bins a weighted table by period, and the three periods
    // are checked because they are three different calendar rules -- a day key, a month key,
    // and the Monday of the ISO week -- and the week is the one most likely to be wrong.
    const table=snowCurveExample().nodes.find(n=>n.id==='dates').params.data;
    const dateField='date',dateKind='death';
    const byPeriod=Object.fromEntries(['day','week','month'].map(period=>{
      const series=caseSeriesFromTable(table,{dateField,dateKind,period});
      return [period,{bins:series.bins.map(b=>({key:b.key,count:b.count})),total:series.total,
        datedRecords:series.datedRecords,undatedRecords:series.undatedRecords}];
    }));
    return {fixture:{
      ...base('case-series-soho-001','case_series','Cases by period','src/case-series.ts#caseSeries'),
      declaredParameters:{
        dateField,dateKind,weightField:table.valueField,
        periods:['day','week','month'],
        dateRule:'A date is read only as ISO yyyy-mm-dd and is checked against the calendar, so 2024-02-30 is undated rather than rolled forward. Anything unparseable is counted as an undated record and reported, never guessed.',
        keyRule:'A day is keyed yyyy-mm-dd, a month yyyy-mm, and a week by the Monday of its ISO week as yyyy-mm-dd, so the key\u2019s order is the period\u2019s order.',
        weightRule:'Each row contributes its value in the weight field, not 1. A weight that is not a number of at least zero is refused rather than treated as zero.',
        fillRule:'Every period between the first and the last is present, including those with no cases. An epidemic curve with gaps omitted misreads as continuous.',
        semantics:`The declared kind of date is part of the result: a curve by date of ${dateKind} is not a curve by date of onset, and the widget carries the kind so a chart cannot relabel it.`
      },
      input:{rows:table.rows.map(r=>({date:r.key[dateField],deaths:r.value}))},
      output:byPeriod,
      note:'Bin the same rows by day, week and month with pandas, weighting by the deaths column, filling empty periods, and compare every bin key and count, the totals, and the dated and undated record counts.'
    },files:{}};
  },
  'deduplicate-facilities-001'(){
    // Cross-source record linkage, which no worked example exercises: this widget is on the
    // weakest evidence rung and has never been recomputed by anything outside this repository.
    //
    // THE RECORDS ARE CONSTRUCTED, not downloaded, and that is the right choice here even though
    // the release says the thresholds want real OSM and Overture data. A parity check asks whether
    // the algorithm computes what it says it computes, and that needs every branch to fire at
    // least once -- a match on both comparisons, a match on each one alone, a pair neither
    // reaches, a pair blocking never offers, a name that is missing, a record with no location,
    // a same-source pair, and the cluster rule refusing a second record from one source. Real
    // downloaded records exercise whichever of those they happen to contain, and the question of
    // what the thresholds SHOULD be is a different question that needs labelled ground truth
    // nobody has. That question is named in the note and left open rather than answered badly.
    //
    // NO PAIR SITS NEAR A DISTANCE THRESHOLD. The widget measured on a sphere until 2026-12-02 and an independent
    // implementation on the ellipsoid, up to about 0.56% apart (experiment 101); it measures on the ellipsoid now, and
    // the margin is kept. Every distance below is at least 10 m clear
    // of 50 m and of 500 m, so that disagreement cannot flip a classification and the
    // classifications can be compared exactly while the metres are compared within a tolerance.
    const origin=[120.9842,14.5995];
    // Metres east and north of the base, converted at this latitude only. The exporter is not
    // claiming these are exact: it prints the measured distance for every pair it builds.
    const at=(east,north)=>[origin[0]+east/(111320*Math.cos(origin[1]*Math.PI/180)),origin[1]+north/110574];
    const feature=(id,name,coordinates)=>({type:'Feature',id,
      properties:name===null?{kind:'clinic'}:{name,kind:'clinic'},
      geometry:coordinates?{type:'Point',coordinates}:null});
    const layers=[
      {sourceNodeId:'osm',label:'OpenStreetMap',features:[
        feature('osm-1','Ospital ng Maynila Medical Center',at(0,0)),
        // Same source as osm-1 and 20 m from it: a layer's duplicates of itself are never
        // compared, and the counts have to show that rather than leave it assumed.
        feature('osm-2','Ospital ng Maynila Medical Center Annex',at(20,0)),
        feature('osm-3',"St. Mary's Clinic",at(400,0)),
        feature('osm-4','Mercury Drug Clinic',at(0,900)),
        // No name at all: a missing value contributes zero, which is not the same as disagreeing.
        feature('osm-5',null,at(400,900)),
        // Beyond the blocking distance from everything in the other layer.
        feature('osm-6','Barangay Health Station 12',at(2000,2000)),
        // No location: never a candidate, carried through untouched, still counted as input.
        feature('osm-7','Pasay City Clinic',null)]},
      {sourceNodeId:'overture',label:'Overture Places',features:[
        // Name abbreviated, 18 m away: both comparisons agree.
        feature('ovt-1','Ospital ng Maynila Med Ctr',at(18,0)),
        // The same place again from the same source, also within the near distance. One of the
        // two merges and the other is refused: a cluster holds at most one record per source.
        feature('ovt-2','Ospital ng Maynila Medical Center',at(0,30)),
        // Punctuation only: agrees on name after normalisation, and on distance.
        feature('ovt-3','St Marys Clinic',at(400,22)),
        // The same name 300 m away: the name agrees, the distance does not.
        feature('ovt-4',"St. Mary's Clinic",at(400,-300)),
        // A different place 15 m from osm-4: the distance agrees, the name does not.
        feature('ovt-5','Rizal Memorial Coliseum',at(0,915)),
        // Neither comparison agrees, and blocking still offered the pair.
        feature('ovt-6','Manila Doctors Hospital',at(0,1250)),
        // 12 m from the unnamed osm-5: nothing to compare the name against.
        feature('ovt-7','Health Center',at(412,900))]}];
    const params={nameField:'name',nameMatch:'fuzzy',fuzzyThreshold:0.88,
      blockDistanceM:500,nearDistanceM:50,matchThreshold:2,reviewThreshold:1};
    const result=deduplicatePoints(layers,params);
    // Published Jaro-Winkler values, carried so the notebook can check the string comparison
    // directly rather than only through the pipeline. `martha`/`marhta` is 0.961 and
    // `dwayne`/`duane` is 0.840 in the literature; the prefix adjustment has three parameters
    // and any of them can be wrong while the pipeline still looks plausible.
    const namePairs=[['martha','marhta'],['dwayne','duane'],['dixon','dicksonx'],
      ['jones','johnson'],['abcvwxyz','cabvwxyz'],['',''],['a','a']];
    return {fixture:{
      ...base('deduplicate-facilities-001','deduplicate_records','Deduplicate point records',
        'src/deduplicate-points.ts#deduplicatePoints'),
      declaredParameters:{...params,
        distanceRule:'The geodesic on the WGS84 ellipsoid, in metres (since 2026-12-02; a haversine on a 6371.0088 km sphere before). Every pair here is at least 10 m clear of both distance thresholds.',
        blockingRule:'Only pairs within blockDistanceM are compared. Every other pair is counted as blocked and never compared.',
        sourceRule:'Cross-source only. Two records from the same layer are neither compared nor counted as blocked.',
        normalisationRule:'NFKC, trimmed, lower case. Fuzzy comparison also replaces every run of characters that are neither letters nor numbers with one space, so punctuation and spacing stop being a disagreement.',
        nameRule:'Fuzzy: Jaro similarity with the Winkler prefix adjustment -- prefix at most 4 characters, scaling 0.1, applied only when the Jaro similarity exceeds 0.7 -- and the name agrees when that value is at least fuzzyThreshold. A name missing on either side is not comparable: similarity is absent, and the comparison contributes zero rather than agreeing or disagreeing.',
        scoreRule:'Two binary contributions, not a blended score: the name agreement and the near agreement each contribute 1 or 0. A similarity of 0.87 against a threshold of 0.88 contributes nothing rather than 0.87.',
        classRule:'At or above matchThreshold the pair is a match; at or above reviewThreshold it waits for a person; below that it is not a match. Three classes, not merge-or-not.',
        clusterRule:'Matched pairs are accepted in order of score descending, then distance ascending, then key. A cluster holds at most one record from each source: an edge that would add a second is refused and the pair stays reported as a match that did not merge. A pair in the review band merges only when a person decides, and no decision is supplied here.',
        outputRule:'One record per cluster, the first of the cluster kept, carrying mergedFrom when it stands for more than one. Records with no usable location were never candidates and are carried through untouched.'},
      input:{layers:layers.map(l=>({sourceNodeId:l.sourceNodeId,label:l.label,
        features:l.features.map(f=>({id:f.id,name:f.properties.name??null,
          coordinates:f.geometry?f.geometry.coordinates:null}))})),
        namePairs:namePairs.map(([a,b])=>({a,b}))},
      output:{
        counts:{inputCount:result.inputCount,compared:result.compared,blocked:result.blocked,
          matched:result.matched,awaiting:result.awaiting,merged:result.merged,
          outputRecords:result.collection.features.length},
        candidates:result.candidates.map(c=>({key:c.key,
          a:{sourceNodeId:c.a.sourceNodeId,id:c.a.id,name:c.a.name},
          b:{sourceNodeId:c.b.sourceNodeId,id:c.b.id,name:c.b.name},
          metres:c.metres,nameSimilarity:c.nameSimilarity,nameAgrees:c.nameAgrees,
          nearAgrees:c.nearAgrees,score:c.score,classification:c.classification})),
        records:result.collection.features.map(f=>({id:f.id,
          name:(f.properties).name??null,
          mergedFrom:(f.properties).mergedFrom??null})),
        normalisedNames:layers.flatMap(l=>l.features.filter(f=>f.properties.name!==undefined)
          .map(f=>({id:f.id,exact:normaliseName(f.properties.name,'exact'),
            fuzzy:normaliseName(f.properties.name,'fuzzy')}))),
        nameSimilarities:namePairs.map(([a,b])=>({a,b,similarity:jaroWinkler(a,b)}))},
      note:"Recompute the linkage from the two layers and the declared parameters with an independent Jaro-Winkler (jellyfish) and an independent distance (a WGS84 geodesic), and compare: every published name similarity, the normalised form of every name, the two agreements and the class of every pair, the blocked and compared counts, the refusal by the cluster rule of a second record from one source, and the output record set with its mergedFrom. What this cannot establish is what the thresholds should be: that needs records whose true identity is known, and these are constructed."
    },files:{}};
  },
  'snap-soho-001'(){
    // The pumps snapped to the Soho street network, which is the first step of the isochrone
    // chain. A snap is a nearest-neighbour search and a distance, both exact: there is no
    // tolerance to argue about and a disagreement would be a disagreement about the projection
    // or about which node is nearest.
    //
    // The network travels in full because a nearest node cannot be recomputed from a summary.
    // Node coordinates are what the search uses; edges travel so a reader can see the graph the
    // later steps traverse, and are unused here.
    // Eight pumps rather than the isochrone example's one: a nearest-node search over a single
    // site exercises almost nothing, and the Voronoi example carries the full set from the same
    // source. The network comes from the isochrone example, which is the only one that has one.
    const example=johnSnowExample('snow-isochrone');
    const network=example.nodes.find(n=>n.type==='network_input').params.data;
    const pumps=johnSnowExample('snow-voronoi').nodes.find(n=>n.id==='pumps').params.data;
    const zone=30,hemisphere='north',maxSnapM=150;
    const snapped=snapToNetwork(pumps,network,{id:'snap',type:'snap_to_network',x:0,y:0,
      params:{label:'Snap to street network',zone,hemisphere,maxSnapM}},'fixture','pumps');
    const facts=snapped.receipt.facts,number=name=>Number(new RegExp(`fw:${name} (-?[0-9.]+)`).exec(facts)[1]);
    return {fixture:{
      ...base('snap-soho-001','snap_to_network','Snap sites to the network','src/network-snap.ts#snapToNetwork'),
      declaredParameters:{
        zone,hemisphere,metricCRS:'EPSG:32630',maxSnapM,
        rule:'For each site, the network node at the smallest Euclidean distance in the metric CRS, on the largest connected part. A site further than maxSnapM from every node is joined anyway and marked with offNetworkMetres.',
        semantics:'Since 0.4.0 (2026-12-12) the site stays where it is and carries the junction it joins and the distance to it. Routing starts from the junction, and the distance is reported because a pump 40 m from its junction starts every route 40 m from the street.',
        tieNote:'Two nodes exactly equidistant would make the choice arbitrary. Whether that occurs in this fixture is part of the check.'
      },
      input:{
        sites:pumps.features.map(f=>({id:String(f.id),name:f.properties.name,
          coordinates:f.geometry.coordinates})),
        network:{source:network.source,
          nodes:network.nodes.map(n=>({id:n.id,coordinates:n.coordinates})),
          edges:network.edges.map(e=>({from:e.from,to:e.to,lengthM:e.lengthM}))}},
      output:{
        snapped:snapped.value.features.map(f=>({id:String(f.id),
          networkNodeId:f.properties.networkNodeId,
          snapDistanceM:f.properties.snapDistanceM,
          coordinates:f.geometry.coordinates})),
        siteCount:number('siteCount'),
        snappedNodeCount:number('snappedNodeCount'),
        greatestSnapDistanceMetres:number('greatestSnapDistanceMetres')},
      note:'Project the sites and the network nodes, find each site\u2019s nearest node, and compare the node chosen, the distance to it, and the returned position, which is the site\u2019s own.'
    },files:{}};
  },
  // 'band-soho-001' exported Travel time band's fixture until it retired on 2026-12-11
  // (docs/audits/reachable-corridor-retired.md). The lab's check stays as its record.
  'buffer-point-soho-001'(){
    // 32 segments per quadrant, because this widget's edge decides membership.
    //
    // The first widget in the lab that CANNOT agree exactly with a reference, and the fixture
    // says so. What can be checked exactly is the approximation: a circle buffered with `steps`
    // segments per quadrant is a polygon of 4 x steps vertices inscribed in it, whose area is
    // (n / 2pi) sin(2pi / n) of the circle's -- theory, not a second implementation.
    const example=johnSnowExample('snow-isochrone');
    const pumps=example.nodes.find(n=>n.id==='pumps').params.data;
    const pointId=String(pumps.features[0].id),radiusM=500;
    const point=bufferPoint(pumps,{id:'scope',type:'buffer_point',x:0,y:0,
      params:{label:'Geometry buffer',pointId,distanceM:radiusM}},'fixture');
    const fraction=Number(/fw:circleAreaFraction "([0-9.]+)"/.exec(point.receipt.facts)[1]);
    return {fixture:{
      ...base('buffer-point-soho-001','buffer_point','Geometry buffer','src/buffer-point.ts#bufferPoint'),
      declaredParameters:{
        computationCRS:'OGC:CRS84',
        construction:`${BUFFER_POINT_STEPS*4} points, each the radius along the geodesic on the WGS84 ellipsoid from the point (since 2026-12-02; Turf's buffer on a sphere before)`,
        stepsPerQuadrant:BUFFER_POINT_STEPS,
        radiusMetres:radiusM,
        circleRule:`A circle is approximated by a polygon of 4 x steps vertices inscribed in it. The area of such a polygon is (n / 2\u03c0) sin(2\u03c0 / n) of the circle\u2019s, which is ${(128/(2*Math.PI)*Math.sin(2*Math.PI/128)).toFixed(5)} at ${BUFFER_POINT_STEPS*4} vertices.`,
        fractionRule:'circleAreaFraction is the polygon\u2019s area divided by \u03c0r\u00b2, so it measures the approximation and not the projection.',
        semantics:'A buffered scope is a decision, not a surveyed boundary: the radius is an assumption of the question and the edge decides membership.'
      },
      input:{point:{id:pointId,name:pumps.features[0].properties.name,
        coordinates:pumps.features[0].geometry.coordinates}},
      output:{boundary:point.value.boundary,
        vertexCount:point.value.boundary.coordinates[0].length-1,
        circleAreaFraction:fraction},
      note:'Check the vertex count against 4 x steps, the reported circle-area fraction against the closed form for an inscribed polygon, and every vertex against the stated radius.'
    },files:{}};
  },
  'voronoi-soho-001'(){
    // The eight pumps' nearest-pump cells, which is the first step of the John Snow example
    // and the one step of its chain that had no check. Fieldwork computes them by clipping a
    // rectangle with one half-plane per other site, in projected metres; the reference uses
    // GEOS. Two unrelated algorithms for the same partition.
    //
    // The envelope travels as a rule rather than as coordinates, so the check recomputes it:
    // the projected bounds of the reporting area, expanded by 100 m on each side. Handing over
    // the envelope would have left that derivation untested.
    const {pumps,boundary,zone,hemisphere,cells}=sohoVoronoiChain();
    return {fixture:{
      ...base('voronoi-soho-001','voronoi','Voronoi catchments','src/catchments.ts#voronoi'),
      declaredParameters:{
        zone,hemisphere,metricCRS:'EPSG:32630',
        envelopeRule:'Project the reporting area\u2019s bounding box corners into the metric CRS, then take the minimum and maximum easting and northing of those four points and expand by 100 m on every side.',
        algorithm:'Start from the envelope rectangle and clip it with one half-plane per other site: the set of points at least as close to this site as to that one. Euclidean distance in projected metres.',
        semantics:'A cell is the ground nearer this pump than any other, by straight-line distance in the projection. It is a model of proximity, not of which pump anybody used, and it ignores streets, walls and the river entirely.',
        envelopeNote:'Cells are finite because the envelope is. They extend past the reporting area and are clipped separately by clip_polygons.'
      },
      input:{
        boundary,
        sites:pumps.features.map(f=>({id:String(f.id),name:f.properties.name,
          coordinates:f.geometry.coordinates}))},
      output:{cells:cells.features.map(f=>({id:f.id,siteId:f.siteId,geometry:f.geometry}))},
      note:'Recompute the envelope from the boundary, partition it by nearest site, and compare each cell with the one Fieldwork reports for the same site.'
    },files:{}};
  },
  'stack-polygons-soho-001'(){
    // Three bands' corridors drawn on one Map, which collects its polygon layers in one order -- largest extent first, so a
    // smaller band draws on top -- by a deliberately crude rule: the sum of every ring's absolute shoelace area in SQUARE
    // DEGREES, holes added rather than subtracted, with no projection. It decides draw order and nothing else. Collect
    // polygon layers did this until it retired into Map on 2026-11-13; the function moved unchanged, the fixture's id kept.
    const {layers}=sohoCorridors([2,5,10]);
    const collected=collectPolygonLayers(layers,['2 minutes','5 minutes','10 minutes']);
    return {fixture:{
      ...base('stack-polygons-soho-001','map_output','A Map\u2019s polygon layers, collected for drawing','src/polygon-layers.ts#collectPolygonLayers'),
      declaredParameters:{
        computationCRS:'OGC:CRS84',
        rule:'Concatenate the layers, then sort the polygons by extent, largest first. Nothing is merged, clipped or reprojected, and no polygon is dropped.',
        extentRule:'Extent is the sum over every ring of a polygon -- outer and interior alike -- of the absolute shoelace area of that ring, in square degrees. Holes are added, not subtracted.',
        semantics:'Extent is a sort key, not an area. It is unprojected and it counts holes positively, so it must never be read as a measurement of ground.',
        identityRule:'Two polygons sharing an identifier are made distinct by their layer\u2019s position; none here do.'
      },
      input:{layers:layers.map((layer,index)=>({layer:index+1,
        polygons:layer.features.map(f=>({id:f.id,minutes:f.minutes??null,geometry:f.geometry}))}))},
      output:{
        order:collected.features.map(f=>f.id),
        polygons:collected.features.map(f=>({id:f.id,minutes:f.minutes??null})),
        layerCount:layers.length,
        polygonCount:collected.features.length,
        bandedPolygonCount:collected.features.filter(f=>f.minutes!==undefined).length},
      note:'Concatenate the layers, compute each polygon\u2019s extent by the declared rule, sort descending, and compare the resulting order of identifiers exactly.'
    },files:{}};
  },
  'clip-polygons-soho-001'(){
    // The Voronoi cells clipped to the reporting rectangle, which is what the John Snow
    // example does between computing catchments and counting deaths in them. Cells are
    // computed in a finite envelope and extend past the rectangle, so the clip is doing real
    // work: an unclipped cell would claim ground the report does not cover.
    const {pumps,boundary,cells,clipped}=sohoVoronoiChain();
    return {fixture:{
      ...base('clip-polygons-soho-001','clip_polygons','Clip polygons','src/catchments.ts#clipPolygons'),
      declaredParameters:{
        computationCRS:'OGC:CRS84',
        rule:'Intersect every polygon with the boundary in CRS84 coordinate space. A polygon whose intersection is empty is omitted from the output rather than returned empty.',
        semantics:'Clipping changes what a polygon claims. A cell clipped to a reporting rectangle is the part of that catchment the report covers, not the catchment.',
        note:'Intersection is computed on longitude and latitude directly, not in a metric projection. For a 1.4 km rectangle at 51.5 degrees north the difference is not visible; for a continental boundary it would be.'
      },
      input:{
        boundary,
        polygons:cells.features.map(f=>({id:f.id,siteId:f.siteId,geometry:f.geometry}))},
      output:{
        polygons:clipped.features.map(f=>({id:f.id,siteId:f.siteId,geometry:f.geometry})),
        polygonCountIn:cells.features.length,
        polygonCountOut:clipped.features.length},
      note:'Intersect each input polygon with the boundary and compare the resulting geometry, polygon for polygon, and the count that survived.'
    },files:{}};
  },
  'summarize-polygons-soho-001'(){
    // 250 death locations counted into the clipped pump catchments, carrying a DEATHS value
    // per location -- the example's real question, which is how many deaths fall nearest each
    // pump. The boundary policy is "include", so a location exactly on a cell edge counts for
    // both cells it touches, and the fixture reports the multiple-membership count because
    // that is what makes the per-cell totals unsafe to add.
    const {deaths,clipped,summarised,summaryParams}=sohoVoronoiChain();
    return {fixture:{
      ...base('summarize-polygons-soho-001','summarize_points_to_polygon','Summarize points in polygons','src/catchments.ts#summarizePolygons'),
      declaredParameters:{
        computationCRS:'OGC:CRS84',
        boundary:summaryParams.boundary,
        valueField:summaryParams.valueField,
        rule:'A location belongs to a polygon when it is strictly inside it, or on its boundary when the boundary policy is include. Every membership is retained: a location inside two polygons counts for both.',
        semantics:'Per-polygon counts and totals must not be added to a grand total, because overlapping memberships are counted more than once. The number of multiple memberships is reported for that reason.',
        valueRule:'The numeric total per polygon sums the named field over the locations in it. A location whose field is absent or non-numeric is counted in missingValueCount and contributes nothing.'
      },
      input:{
        polygons:clipped.features.map(f=>({id:f.id,siteId:f.siteId,geometry:f.geometry})),
        points:deaths.features.map(f=>({id:String(f.id),coordinates:f.geometry?f.geometry.coordinates:null,
          value:f.properties[summaryParams.valueField]??null}))},
      output:{
        perPolygon:summarised.features.map(f=>({id:f.id,count:f.count,total:f.total,
          missingValues:f.missingValues})),
        summary:summarised.summary},
      note:'Decide each location\u2019s membership of each polygon under the declared boundary policy, then compare the per-polygon counts and totals and the summary of matched, unmatched, unlocated and multiply-assigned locations.'
    },files:{}};
  },
  'fill-gaps-soho-001'(){
    // The five and ten minute corridors, which are the one layer in this project that carries
    // interior holes: ground no street reaches, enclosed by streets that are reachable.
    // Filling them asserts the opposite of what the traversal computed, so the figure that
    // matters is how much area the fill adds.
    //
    // Two bands rather than one, so the fixture exercises the rule that separate parts stay
    // separate. The example has a single pump -- Broad Street -- so one band is one polygon,
    // and a one-part fixture could not tell filling from joining up.
    const {zone,hemisphere,bufferM,layers}=sohoCorridors([5,10]);
    const corridors={...layers[0],features:layers.flatMap(l=>l.features)};
    const filled=fillInteriorGaps(corridors,{id:'fill',type:'fill_interior_gaps',x:0,y:0,
      params:{label:'Filled gaps'}},'fixture','corridor');
    const facts=filled.receipt.facts,number=name=>Number(new RegExp(`fw:${name} (-?[0-9.]+)`).exec(facts)[1]);
    return {fixture:{
      ...base('fill-gaps-soho-001','fill_interior_gaps','Fill interior gaps','src/fill-interior-gaps.ts#fillInteriorGaps'),
      declaredParameters:{
        zone,hemisphere,metricCRS:'EPSG:32630',corridorHalfWidthMetres:bufferM,
        rule:'For every polygon part, keep the outer ring and discard every interior ring. Separate parts stay separate: this fills enclosed space and does not join things up.',
        areaRule:'Shoelace areas of the projected rings. Before is the outer ring less its holes; after is the outer ring alone.',
        semantics:'The added ground was never computed as covered. Whatever the gaps meant upstream, filling asserts the opposite of it.',
        method:filled.receipt.method
      },
      input:{polygons:corridors.features.map(f=>({id:f.id,geometry:f.geometry}))},
      output:{
        polygons:filled.value.features.map(f=>({id:f.id,geometry:f.geometry})),
        polygonCount:number('polygonCount'),
        gapsFilled:number('gapsFilled'),
        areaBeforeSquareMetres:number('areaBeforeSquareMetres'),
        areaAfterSquareMetres:number('areaAfterSquareMetres'),
        areaAddedSquareMetres:number('areaAddedSquareMetres')},
      note:'Project each input polygon to the declared CRS, drop its interior rings, and compare the ring count, the areas before and after, and the area the fill added.'
    },files:{}};
  },
  'combined-area-soho-001'(){
    // Three nested bands' corridors, collected into one layer and then combined. Nested is
    // the point: a shorter band's corridor lies inside a longer one's, so parts overlap
    // heavily and the combined area is far smaller than their sum. The parts area is taken
    // net of holes, because a single hole-bearing corridor otherwise reads as overlapping
    // itself.
    const {zone,hemisphere,bufferM,layers}=sohoCorridors([2,5,10]);
    const stacked={...layers[0],features:layers.flatMap(l=>l.features)};
    const combined=combinedArea(stacked,{id:'combine',type:'summarize_combined_area',x:0,y:0,
      params:{label:'Combined area',zone,hemisphere}},'fixture','stack');
    const facts=combined.receipt.facts,number=name=>Number(new RegExp(`fw:${name} (-?[0-9.]+)`).exec(facts)[1]);
    return {fixture:{
      ...base('combined-area-soho-001','summarize_combined_area','Combined area','src/combined-area.ts#combinedArea'),
      declaredParameters:{
        zone,hemisphere,metricCRS:'EPSG:32630',corridorHalfWidthMetres:bufferM,
        rule:'Union every ring of every part in the declared CRS, then measure the result. Ground covered twice is counted once.',
        partsAreaRule:'Sum of each part net of its holes, so a hole-bearing part does not read as overlapping itself.',
        semantics:'The combined area is how much distinct ground the parts cover. It is not the sum of the parts, and the difference is the overlap.',
        method:combined.receipt.method
      },
      input:{polygons:stacked.features.map(f=>({id:f.id,minutes:f.minutes??null,geometry:f.geometry}))},
      output:{
        geometry:combined.value.features[0].geometry,
        partCount:number('partCount'),
        combinedPieceCount:number('combinedPieceCount'),
        partsAreaSquareMetres:number('partsAreaSquareMetres'),
        combinedAreaSquareMetres:number('combinedAreaSquareMetres')},
      note:'Project every part to the declared CRS, union them, and compare the combined area, the piece count, and the summed area of the parts net of holes.'
    },files:{}};
  },
  'hull-soho-001'(){
    // The 1854 cholera deaths, which is the layer a practitioner would hull: 250 located points
    // in Soho. A hull is exact -- no tolerance, no approximation, no projection of
    // a curve -- so any disagreement with shapely is a real disagreement, which makes this
    // the cheapest honest check of the set.
    //
    // Points travel in full because a hull cannot be recomputed from a summary, and the
    // projected metres do not travel: the reference projects them itself with pyproj, so
    // the check tests the projection and the hull together rather than taking ours on trust.
    const deaths=johnSnowExample('snow-voronoi').nodes.find(n=>n.id==='locations').params.data;
    const zone=30,hemisphere='north';
    const hull=convexHull(deaths,{id:'hull',type:'summarize_hull',x:0,y:0,
      params:{label:'Area the points cover',zone,hemisphere}},'fixture','locations');
    const facts=hull.receipt.facts,number=name=>Number(new RegExp(`fw:${name} ([0-9.]+)`).exec(facts)[1]);
    return {fixture:{
      ...base('hull-soho-001','summarize_hull','Convex hull','src/convex-hull.ts#convexHull'),
      declaredParameters:{
        zone,hemisphere,metricCRS:'EPSG:32630',
        algorithm:'Monotone chain, O(n log n), computed on projected metres and returned as longitude and latitude.',
        collinearRule:'Points lying on a hull edge are dropped, so the ring carries corners only. A ring is closed, counter-clockwise.',
        areaRule:'Shoelace area of the closed projected ring, in square metres. Not a geodesic area: it is the area of the ring in EPSG:32630.',
        spanRule:'The greatest distance between any two hull vertices, in projected metres.',
        method:hull.receipt.method,
        semantics:'A hull is an outline of what was observed, not a service area or a boundary anyone agreed to. It is convex, so a distribution that is not -- cases along a river -- is filled in, and the hull asserts area where nothing was observed.'
      },
      input:{points:deaths.features.map(f=>({id:String(f.id),coordinates:f.geometry?f.geometry.coordinates:null}))},
      output:{
        ring:hull.value.features[0].geometry.coordinates[0],
        recordCount:number('recordCount'),
        hullVertexCount:number('hullVertexCount'),
        hullAreaSquareMetres:number('hullAreaSquareMetres'),
        hullSpanMetres:number('hullSpanMetres')},
      note:'Project the points to the declared CRS, take their convex hull, and compare the ring, its vertex count, its shoelace area and its widest span. The ring is returned in longitude and latitude; compare it in projected metres or allow for the round trip.'
    },files:{}};
  },
  // 'extent-soho-001' exported the extent rule's fixture until it retired with extent-review on 2026-11-11
  // (docs/audits/old-naledi-audit.md). The lab's check stays as its record.
  // 'corridor-soho-001' exported Reachable corridor's fixture until it retired on 2026-12-11
  // (docs/audits/reachable-corridor-retired.md). The lab's check stays as its record.
  'reachability-soho-001'(){
    // The Soho network the John Snow example ships, at its own parameters. The network
    // travels in the fixture because the reference has to traverse it: a reachable set
    // cannot be recomputed from a summary. Node coordinates are included but unused by
    // the traversal, which runs on the stated edge lengths alone.
    const example=johnSnowExample('snow-isochrone');
    const network=example.nodes.find(n=>n.type==='network_input').params.data;
    const pumps=example.nodes.find(n=>n.id==='pumps').params.data;
    const minutes=5,speedMPerMin=75,direction='outbound',travelMode='walking';
    const snapped=snapToNetwork(pumps,network,{id:'snap',type:'snap_to_network',x:0,y:0,
      params:{label:'Snap to street network',zone:30,hemisphere:'north',maxSnapM:100}},'fixture','pumps');
    const originNodeId=snapped.value.features[0].properties.networkNodeId;
    const reached=reachableNodes(snapped.value,network,{id:'reach',type:'reachable_nodes',x:0,y:0,
      params:{label:'Reachable junctions',minutes,speedMPerMin,direction,travelMode}},'fixture','snap');
    return {fixture:{
      ...base('reachability-soho-001','reachable_nodes','Reachable junctions','src/reachable-nodes.ts#reachableNodes'),
      declaredParameters:{
        originNodeId,minutes,speedMPerMin,travelMode,direction,
        budgetMetres:minutes*speedMPerMin,
        // THE WALK ONTO THE NETWORK IS CHARGED (reachable_nodes 0.4.0, 2026-10-14), declared here so the lab can
        // recompute it rather than read it: the straight-line distance in metricCRS from the site to its junction,
        // rounded to the centimetre, spent before any street is walked. Until 2026-11-26 the fixture declared only
        // minutes x speed, and check 07 recomputed the traversal as if the walk were free.
        metricCRS:'EPSG:32630',accessWalk:'charged',accessWalkRounding:0.01,
        costAttribute:'lengthM',
        edgeLengthSource:network.source,
        method:reached.receipt.method,
        semantics:'Cheapest-path traversal from the origin node over the stated edge lengths. The walk from the site to the origin node, the straight-line distance in metricCRS rounded to the centimetre, is spent first: a node is kept where the walk plus its path cost is at most the budget, and each node carries that total as travelMetres and the budget less it as remainingM. The budget is the minutes multiplied by the speed. Street lengths are taken as supplied, and no other geometry is measured. Edges are directed, and an inbound traversal would reverse them.'
      },
      input:{
        network:{source:network.source,
          nodes:network.nodes.map(n=>({id:n.id,coordinates:n.coordinates})),
          edges:network.edges.map(e=>({from:e.from,to:e.to,lengthM:e.lengthM}))},
        snappedFrom:{siteId:String(pumps.features[0].id),
          name:pumps.features[0].properties.name,
          coordinates:pumps.features[0].geometry.coordinates,
          snapDistanceM:snapped.value.features[0].properties.snapDistanceM}
      },
      output:{reached:reached.value.features.map(f=>({
        networkNodeId:f.properties.networkNodeId,travelMetres:f.properties.travelMetres,
        remainingM:f.properties.remainingM}))}
    },files:{}};
  },
  'mean-center-001'(){
    // A Gaborone-area cluster with one outlier, so an unweighted mean is visibly pulled:
    // the point of the check is the projection and the average, not a robust statistic.
    const zone=35,hemisphere='south';
    const coordinates=[[25.8700,-24.6600],[25.8900,-24.6700],[25.9100,-24.6400],[25.8800,-24.6300],
                       [25.9000,-24.6500],[26.1500,-24.4000]];
    const points={type:'FeatureCollection',features:coordinates.map(([lon,lat],i)=>({
      type:'Feature',id:`c${i+1}`,properties:{name:`Clinic ${i+1}`},geometry:{type:'Point',coordinates:[lon,lat]}}))};
    const result=computeMeanCenter(points,{label:'Mean center',zone,hemisphere});
    return {fixture:{
      ...base('mean-center-001','mean_center','Mean center','src/mean-center.ts#computeMeanCenter'),
      declaredParameters:{
        zone,hemisphere,computationCRS:result.crs,sourceCRS:'OGC:CRS84',
        method:result.method,
        semantics:'Every point is projected to the stated WGS84 UTM CRS, easting and northing are averaged without weights, and the mean is converted back to CRS84. No point is excluded and no outlier is down-weighted.'
      },
      selfReported:{count:result.count},
      input:{points:coordinates.map(([longitude,latitude],i)=>({id:`c${i+1}`,longitude,latitude}))},
      output:{coordinates:result.coordinates,projected:result.projected,crs:result.crs,count:result.count},
      note:'Project the input points to the declared CRS, average the coordinates without weights, and invert. Compare both the projected mean in metres and the returned CRS84 position as a ground separation.'
    },files:{}};
  },
  async 'utm-001'(){
    // A RASTER IN WGS84 UTM READ IN ITS OWN GRID (gis-2, decided 2026-12-25): points and outlines taken into it by the
    // kernel's projection, cells sampled, totalled and clipped there. Two made-up grids whose cells each say where they are,
    // row * 1000 + column: 20 m cells in zone 51 north by Manila, as Sentinel-2's band 11 is, and 30 m cells in zone 34
    // south by Cape Town. Points and areas given in longitude and latitude, as every layer holds them.
    const {pointsInGrid,boundaryInGrid,EDGE_TOLERANCE_M}=await import('../build/raster-crs.js');
    const {sampleRasters}=await import('../build/sample-raster.js');
    const grids=[{name:'manila-51n',crs:'EPSG:32651',origin:[280000,1621000],cell:20,width:60,height:50},
      {name:'cape-town-34s',crs:'EPSG:32734',origin:[260000,6246000],cell:30,width:40,height:45}];
    const cellsOf=g=>{const v=new Float32Array(g.width*g.height);for(let r=0;r<g.height;r++)for(let c=0;c<g.width;c++)v[r*g.width+c]=r*1000+c;return v;};
    // EACH GRID AS A GEOTIFF IS READ: written in its zone and read back by Raster input's own reader.
    const {writeGeoTiff}=await import('../build/raster.js');
    const gridOf=async g=>{const values=cellsOf(g),blob=new Blob([writeGeoTiff(values,g.width,g.height,g.origin,[g.cell,-g.cell],'utm-001',g.crs)]);
      const metadata=await inspectRaster(blob);return {metadata,values:(await readRasterWindow(blob,metadata,[0,0,g.width,g.height])).values};};
    // THE PROJECTION ITSELF, at places that test it: by Manila, on the equator, at a zone's edge and 3.5 degrees past
    // its central meridian on the far side (Sentinel-2 tiles reach past their zone), in the south, and at 80 degrees north.
    const forward=[['EPSG:32651',120.98,14.6],['EPSG:32651',123,14.6],['EPSG:32651',117.5,14.6],['EPSG:32651',126.5,14.6],
      ['EPSG:32636',33,0],['EPSG:32636',35.999,0.0001],['EPSG:32636',30.5,-0.0001],['EPSG:32734',18.42,-33.9],
      ['EPSG:32734',21,-80],['EPSG:32633',15,80],['EPSG:32633',9,79.99],['EPSG:32760',179.99,-45]];
    const inverse=[['EPSG:32651',199980,1700040],['EPSG:32651',309780,1590240],['EPSG:32651',500000,1614000],
      ['EPSG:32636',500000,0],['EPSG:32636',166021.443,0],['EPSG:32734',833978.556,6000000],['EPSG:32734',500000,10000000-1]];
    const projection={forward:forward.map(([crs,lon,lat])=>({crs,lonLat:[lon,lat],xy:pointsInGrid([[lon,lat]],{crs})[0]})),
      inverse:inverse.map(([crs,x,y])=>({crs,xy:[x,y],lonLat:pointsInGrid([[x,y]],{crs},true)[0]}))};
    // POINTS, on a lattice of longitude and latitude over each grid and past its edges, at steps no cell edge repeats.
    const lattice=(g,n)=>{const [w,s]=pointsInGrid([[g.origin[0]-2*g.cell,g.origin[1]-(g.height+2)*g.cell]],{crs:g.crs},true)[0],
      [e,nn]=pointsInGrid([[g.origin[0]+(g.width+2)*g.cell,g.origin[1]+2*g.cell]],{crs:g.crs},true)[0];
      const out=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++)out.push([w+(e-w)*(i+0.37)/n,s+(nn-s)*(j+0.61)/n]);return out;};
    const ring=(...p)=>[...p,p[0]];
    // THE AREAS, placed by easting and northing within each grid and given in longitude and latitude to five decimals, as
    // a drawn area would be: a quadrilateral, one with a long straight edge reaching 25 km past the grid's east side (it
    // bows in UTM), one with a hole, and a triangle in the south.
    const at=(g,x,y)=>pointsInGrid([[g.origin[0]+x,g.origin[1]-y]],{crs:g.crs},true)[0].map(v=>Math.round(v*1e5)/1e5);
    const [m51,c34]=grids;
    const areasOf={'manila-51n':[
      {id:'quadrilateral',geometry:{type:'Polygon',coordinates:[ring(at(m51,133,121),at(m51,811,77),at(m51,905,693),at(m51,201,847))]}},
      {id:'long-edge',geometry:{type:'Polygon',coordinates:[ring(at(m51,317,402),at(m51,25300,402),at(m51,25300,566),at(m51,317,566))]}},
      {id:'with-hole',geometry:{type:'Polygon',coordinates:[ring(at(m51,61,59),at(m51,1137,59),at(m51,1137,941),at(m51,61,941)),
        ring(at(m51,403,317),at(m51,403,683),at(m51,777,683),at(m51,777,317))]}}],
      'cape-town-34s':[{id:'triangle',geometry:{type:'Polygon',coordinates:[ring(at(c34,97,113),at(c34,1103,401),at(c34,389,1271))]}}]};
    const params={label:'Totals',attribute:'total',valueUnit:'',over:'areas'};
    const cases=[];
    for(const g of grids){
      const grid=await gridOf(g),points=lattice(g,9);
      const layer={type:'FeatureCollection',features:points.map((p,i)=>({type:'Feature',id:`p${i}`,properties:{},geometry:{type:'Point',coordinates:p}}))};
      const sampled=sampleRasters(layer,[grid],{attribute:'v'}).value.features.map(f=>f.properties.v??null);
      const areas=[];
      for(const a of areasOf[g.name]){
        const inGrid=boundaryInGrid(a.geometry,grid.metadata);
        const centre=(await areaTotals([{id:a.id,name:a.id,geometry:a.geometry}],grid,params)).value.features[0].properties;
        const clipped=clipRaster(grid,a.geometry,{method:'all-touched',marginPixels:0});
        const m=clipped.metadata,column=Math.round((m.origin[0]-g.origin[0])/g.cell),row=Math.round((g.origin[1]-m.origin[1])/g.cell);
        const kept=[];for(let r=0;r<m.height;r++)for(let c=0;c<m.width;c++)if(Number.isFinite(clipped.values[r*m.width+c]))kept.push([row+r,column+c]);
        areas.push({id:a.id,geometry:a.geometry,inGrid:inGrid.coordinates,centre:{total:centre.total,cells:centre.cells,
          cellsOutside:centre.cells_outside_raster},allTouched:{window:[row,column,m.height,m.width],kept}});
      }
      cases.push({name:g.name,grid:{crs:g.crs,origin:g.origin,resolution:[g.cell,-g.cell],width:g.width,height:g.height},
        points,sampled,areas});
    }
    return {fixture:{
      ...base('utm-001','raster_input','Raster input: a raster in WGS84 UTM read in its own grid','src/raster-crs.ts#pointsInGrid; src/raster-crs.ts#boundaryInGrid; kernel/src/utm.rs; src/sample-raster.ts#sampleRasters; src/raster-areas.ts#areaTotals; src/raster.ts#clipRaster'),
      declaredParameters:{
        projection:'WGS84 UTM, EPSG:32601-32660 north and 32701-32760 south: transverse Mercator on the WGS84 ellipsoid, scale 0.9996 on the central meridian, false easting 500,000 m, false northing 0 north and 10,000,000 m south.',
        cell:'Row r, column c of a grid is the square from origin x + c x cell to origin x + (c + 1) x cell in easting, and from origin y - r x cell down to origin y - (r + 1) x cell in northing. Its value is r * 1000 + c.',
        point:'A point is sampled in the cell its easting and northing fall in, once projected; a point outside every cell has no value (null).',
        edges:`An outline's edges are straight in longitude and latitude, as GeoJSON draws them. Taken into the grid, each edge is cut until every piece lies within ${EDGE_TOLERANCE_M} m of the projected edge, across it; inGrid is the outline so cut, in the grid.`,
        centre:'Cell-centre rule (Sample a raster over areas): a cell counts where its centre lies inside the outline in the grid; total is the sum of their values; cellsOutside counts the cells beyond the grid, on its lattice carried on, whose centres lie inside the outline: they are in no total.',
        allTouched:'All-touched rule (Clip raster): a cell is kept where the outline in the grid touches it at all; kept lists [row, column] of the source grid; window is [row, column, height, width] of the clipped grid.'},
      source:'Synthetic: each cell\u2019s value is its own row and column.',
      input:{projection:{forward:forward.map(([crs,lon,lat])=>({crs,lonLat:[lon,lat]})),inverse:inverse.map(([crs,x,y])=>({crs,xy:[x,y]}))},
        cases:cases.map(c=>({name:c.name,grid:c.grid,points:c.points,areas:c.areas.map(a=>({id:a.id,geometry:a.geometry}))}))},
      output:{projection,cases:cases.map(c=>({name:c.name,sampled:c.sampled,areas:c.areas.map(a=>({id:a.id,inGrid:a.inGrid,centre:a.centre,allTouched:a.allTouched}))}))},
      note:'Project each point and each outline with an independent implementation of the projection, and recompute each sample, total and kept cell from the declared rules.'
    },files:{}};
  },
  'point-tag-001'(){
    // EACH CASE TAGGED WITH ITS POLYGON (gis-5, 2026-12-26): made-up zones, in degrees, on coordinates that are exact in
    // binary, so a point on an edge is on it in every implementation. A has a hole; B shares A's east edge; C overlaps B
    // (B comes first); D is two parts, one with no flood_stratum. Points on a lattice of 1/8 degree fall on edges,
    // corners and the hole's rim; a second lattice off it falls between them; two have no location.
    const sq=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];
    const polygons=[
      {id:'A',name:'Alpha',properties:{name:'Alpha',zone_code:'HZ-01',population:12000,flood_stratum:'low'},
        geometry:{type:'Polygon',coordinates:[sq(0,0,1,1),sq(0.25,0.25,0.5,0.5).reverse()]}},
      {id:'B',name:'Beta',properties:{name:'Beta',zone_code:'HZ-02',population:8500,flood_stratum:'high'},
        geometry:{type:'Polygon',coordinates:[sq(1,0,2,1)]}},
      {id:'C',name:'Gamma',properties:{name:'Gamma',zone_code:'HZ-03',population:4300,flood_stratum:'high'},
        geometry:{type:'Polygon',coordinates:[sq(1.5,0.5,2.5,1.5)]}},
      {id:'D',name:'Delta',properties:{name:'Delta',zone_code:'HZ-04',population:2100},
        geometry:{type:'MultiPolygon',coordinates:[[sq(3,0,3.5,0.5)],[sq(3.75,0,4,0.25)]]}}];
    const points=[];
    for(let i=-2;i<=34;i++)for(let j=-2;j<=14;j++)points.push([i/8,j/8]);
    for(let i=0;i<23;i++)for(let j=0;j<9;j++)points.push([-0.2+i*0.2+0.0371,-0.2+j*0.2+0.0613]);
    const features=points.map((p,i)=>({type:'Feature',id:`p${i}`,properties:{case_id:`p${i}`},geometry:{type:'Point',coordinates:p}}));
    features.push({type:'Feature',id:'nowhere-1',properties:{case_id:'nowhere-1'},geometry:null});
    features.push({type:'Feature',id:'nowhere-2',properties:{case_id:'nowhere-2'},geometry:{type:'Point',coordinates:[]}});
    const layer={type:'FeatureCollection',features};
    const carry=['zone_code','population','flood_stratum'];
    const settings=[{name:'boundary-kept-outside-kept',keepBoundary:true,keepOutside:true},
      {name:'strict',keepBoundary:false,keepOutside:false},
      {name:'strict-outside-kept',keepBoundary:false,keepOutside:true}];
    const cases=settings.map(c=>{
      const r=clipPointsToPolygons(layer,{features:polygons},c.keepBoundary,'zone',{carry,keepOutside:c.keepOutside});
      return {name:c.name,keepBoundary:c.keepBoundary,keepOutside:c.keepOutside,
        counts:{inside:r.inside,boundary:r.boundary,outside:r.outside,missing:r.missing},
        kept:r.collection.features.map(f=>({id:f.properties.case_id,zone:f.properties.zone,
          ...Object.fromEntries(carry.map(k=>[k,f.properties[k]]))}))};
    });
    return {fixture:{
      ...base('point-tag-001','clip_points_to_area','Keep points inside the area: each point tagged with its polygon','src/clip-points.ts#clipPointsToPolygons; src/spatial-predicates.ts#pointRelation; kernel/src/relation.rs'),
      declaredParameters:{
        relation:'A point is Inside a polygon when it is in its interior (DE-9IM within), on its Boundary when it lies on any ring, a hole\u2019s included, and Outside otherwise. Coordinates are compared exactly.',
        holder:'The polygon named is the first, in layer order, that holds the point Inside; failing that, the first on whose boundary it lies.',
        keepBoundary:'When false, a point held only on a boundary is not kept as tagged.',
        keepOutside:'When true, every point not kept as tagged is kept with zone and the carried columns null; when false it is set aside.',
        carry:'Each carried column takes the holding polygon\u2019s value, or null where the polygon has none.',
        missing:'A point with no geometry or fewer than two coordinates is counted missing, never inside, on a boundary or outside.'},
      source:'Synthetic.',
      input:{attribute:'zone',carry,polygons,points:features,settings},
      output:{cases},
      note:'Recompute each point\u2019s holder from the declared rules with an independent implementation of the predicates, and compare the tags, the carried values and the counts.'
    },files:{}};
  },
  'dissolve-001'(){
    // POLYGONS COMBINED BY A COLUMN (gis-5, 2026-12-26): made-up health areas placed in metres in UTM 36N near Kampala
    // and given in longitude and latitude. North: two overlapping, one touching them, one 3 km away. South: one with a
    // hole and one inside that hole, apart from its rim. One with no district. Populations as numbers, as text, empty
    // and not a number.
    const m=metric(36,'north'),o=m.forward([32.58,0.35]);
    const at=(x,y)=>m.inverse([o[0]+x,o[1]+y]);
    const rect=(x,y,w,h)=>[at(x,y),at(x+w,y),at(x+w,y+h),at(x,y+h),at(x,y)];
    const area=(id,district,population,rings)=>({id,name:id,siteId:id,properties:{name:id,district,population},
      geometry:{type:'Polygon',coordinates:rings}});
    const features=[
      area('N1','North',1200,[rect(0,0,1000,800)]),
      area('N2','North','350',[rect(600,400,900,900)]),
      area('N3','North',null,[rect(1500,0,400,500)]),
      area('N4','North',90,[rect(4500,0,300,300)]),
      area('S1','South',2000,[rect(0,-3000,1500,1500),rect(400,-2600,600,600).reverse()]),
      area('S2','South','n/a',[rect(550,-2450,200,200)]),
      area('X1',null,40,[rect(-3000,0,500,500)])];
    const params={label:'Districts',zone:36,hemisphere:'north',groupBy:'district',sum:['population']};
    const node={id:'d',type:'summarize_combined_area',x:0,y:0,params};
    const {value,receipt}=combinedArea({features,sites:[],method:'fixture',crs:'EPSG:4326',notes:[]},node,'fixture','areas');
    return {fixture:{
      ...base('dissolve-001','summarize_combined_area','Combined area: polygons combined by a column','src/combined-area.ts#combinedArea; src/polygon-union.ts#unionPolygons; kernel/src/union.rs; src/catchments.ts#metric'),
      declaredParameters:{
        projection:'Each polygon is projected to WGS84 UTM zone 36N (EPSG:32636) and combined there; the result is projected back.',
        group:'One polygon per value of groupBy, in the order values first appear; a polygon with no value (null, absent or blank) joins one group whose value is null.',
        union:'Each group\u2019s polygon is the union of its members\u2019 polygons: overlapping and touching ones become one piece, separate ones stay separate pieces.',
        parts:'parts is how many polygons the group holds.',
        sum:'Each summed column adds the members\u2019 values read as numbers: a number, or text that is one. An empty value adds nothing; other text is left out.',
        area:'areaSquareMetres is the net planar area of the group\u2019s union in EPSG:32636, holes subtracted, to 2 decimals.'},
      source:'Synthetic.',
      input:{params,polygons:features},
      output:{features:value.features.map(f=>({name:f.name,properties:f.properties,areaSquareMetres:f.areaSquareMetres,
        pieces:f.geometry.coordinates.length,geometry:f.geometry})),notes:value.notes,facts:receipt.facts},
      note:'Project each polygon with an independent implementation, union each group, and compare the pieces, the areas, the shapes and the sums.'
    },files:{}};
  },
  async 'time-to-event-001'(){
    // TIME TO EVENT (data-1, experiment 265, 2026-12-26). The MERS Korea line list at its pinned commit, onset to death
    // by sex, those alive followed to 16 June 2015; and a made-up cohort for the edges: three groups, an event and a
    // censoring on one day, events on day 0, a group whose curve reaches 0, a subject with no group, a date with a time
    // of day, and each reason a subject is left out.
    const {execFileSync}=await import('node:child_process');
    const {parseCSV}=await import('../build/input-data.js');
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:mers-korea-2015');
    const dir=new URL('../../example-2015-mers-korea/',import.meta.url);
    if(!existsSync(dir))throw new Error('example-2015-mers-korea is not on this machine beside this repository.');
    const path='data/mers_korea_2015_linelist.csv';
    const csv=parseCSV(execFileSync('git',['-C',dir.pathname,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString(),1e6,1e9);
    const at=Object.fromEntries(csv.headers.map((h,i)=>[h,i])),mersKeys=['id','sex','dt_onset','outcome','dt_death'];
    const table=(keys,records)=>({kind:'data-table',keys,valueField:'n',rowCount:records.length,missingValueCount:0,
      rows:records.map(r=>({key:Object.fromEntries(keys.map(k=>[k,r[k]??''])),value:1}))});
    const mers=table(mersKeys,csv.rows.map(r=>Object.fromEntries(mersKeys.map(c=>[c,(r[at[c]]??'').trim()]))));
    const d=n=>new Date(Date.UTC(2024,0,1+n)).toISOString().slice(0,10);
    const made=[
      ...[[0,'dead'],[0,'dead'],[3,'dead'],[3,'alive'],[3,'alive'],[7,'dead'],[10,'alive'],[12,'dead']].map(([n,o])=>({arm:'A',end:d(n),outcome:o})),
      ...[[2,'alive'],[5,'dead'],[5,'dead'],[8,'dead'],[8,'alive'],[15,'dead']].map(([n,o])=>({arm:'B',end:d(n),outcome:o})),
      ...[[1,'dead'],[4,'dead'],[6,'dead']].map(([n,o])=>({arm:'C',end:d(n),outcome:o})),
      {arm:'',end:d(9),outcome:'dead'},{arm:'A',end:`${d(6)}T18:30:00`,outcome:'Dead'},{arm:'B',end:'',outcome:'alive'},
      {arm:'A',start:'',end:d(4),outcome:'dead'},{arm:'B',start:'1 Jan',end:d(4),outcome:'dead'},{arm:'C',end:'',outcome:'dead'},
      {arm:'A',end:'soon',outcome:'alive'},{arm:'B',start:d(5),end:d(2),outcome:'dead'}].map((r,i)=>({id:`p${i+1}`,start:'start' in r?r.start:d(0),...r}));
    const madeKeys=['id','arm','start','end','outcome'];
    const cases=[
      {name:'MERS Korea: onset to death by sex',source:`example-2015-mers-korea at ${pin.commit}, ${path}`,table:mers,
        options:{startField:'dt_onset',endField:'dt_death',eventField:'outcome',eventValues:['Dead'],followUpEnds:'2015-06-16',groupBy:'sex',riskAtDays:[14,28]}},
      {name:'made-up: three arms, ties and every reason left out',source:'written here',table:table(madeKeys,made),
        options:{startField:'start',endField:'end',eventField:'outcome',eventValues:['dead','Dead'],followUpEnds:'2024-01-21',groupBy:'arm',riskAtDays:[0,3,5,30]}},
      {name:'made-up: no groups, no follow-up date',source:'written here',table:table(madeKeys,made),
        options:{startField:'start',endField:'end',eventField:'outcome',eventValues:['dead'],riskAtDays:[7]}},
      // EXACTLY ONE HALF ON DAY 3 (10/12 · 9/10 · 7/9 · 6/7), held as 0.5000000000000001 (0.1.1, 2026-12-26).
      {name:'made-up: a curve at exactly one half',source:'written here',table:table(['id','start','end','outcome'],
        [[1,1],[0,1],[8,0],[4,1],[2,1],[5,1],[3,1],[8,1],[11,0],[7,0],[0,1],[2,1]].map(([n,e],i)=>({id:`h${i+1}`,start:d(0),end:d(n),outcome:e?'dead':'alive'}))),
        options:{startField:'start',endField:'end',eventField:'outcome',eventValues:['dead'],riskAtDays:[3]}}];
    const out=cases.map(c=>{const r=timeToEvent(c.table,c.options);
      return {name:c.name,leftOut:r.leftOut,subjects:r.subjects,logRank:r.logRank??null,
        groups:r.groups.map(g=>({name:g.name,subjects:g.subjects,events:g.events,personDays:g.personDays,median:g.median,curve:g.curve,risks:g.risks})),
        tableRows:timeToEventTable(r).rows.length};});
    return {fixture:{
      ...base('time-to-event-001','time_to_event','Time to event: Kaplan–Meier, its interval and the log-rank test','src/time-to-event.ts#timeToEvent; kernel/src/survival.rs'),
      declaredParameters:{
        time:'Each subject’s time is whole days from startField to endField, dates read as YYYY-MM-DD with any time of day after it ignored. A subject without the event and with no end is followed to followUpEnds.',
        event:'The event happened where eventField, trimmed, is one of eventValues exactly.',
        leftOut:'Checked in this order, the first that holds: no start (empty); start not a date; end not a date (an end given and not a date); event without an end date; no end and no follow-up date; ends before it starts. Each is counted, not timed.',
        groups:'One curve per value of groupBy, trimmed; an empty value is the group "No <groupBy>". Groups in numeric-aware alphabetical order. Without groupBy, one group "all".',
        curve:'Kaplan–Meier: one row per day on which an event or a censoring happened, with the number at risk at the start of the day, events, censorings and survival after the day. On a day with both, events are counted first, so the censored are at risk.',
        interval:'95% exponential Greenwood interval (log(−log)), z = 1.959963984540054: survival^exp(±z·sqrt(V)), V = Σ d/(n(n−d)) / (ln S)². Null where survival is 0 or 1. The lower limit takes +z.',
        median:'The first day survival is 0.5 or below, within 1e-12, so a survival of exactly 1/2 held a little above it counts; null where it never is.',
        risks:'For each of riskAtDays: one minus survival on the last row at or before the day (0 before any row), its limits one minus the upper and lower limits; null with a reason where the day is after the group’s last row.',
        personDays:'The sum of the group’s subjects’ days.',
        logRank:'Between groups, where there are two or more: the k−1 statistic (O−E)ᵀV⁻¹(O−E) over every event day, the hypergeometric variance, with its chi-square p on k−1 degrees of freedom.'},
      source:'The MERS Korea line list at the example’s pinned commit, and two made-up cases written here.',
      input:{cases:cases.map(c=>({name:c.name,source:c.source,options:c.options,keys:c.table.keys,records:c.table.rows.map(r=>r.key)}))},
      output:{cases:out},
      note:'Time each subject from the declared rules, fit lifelines’ KaplanMeierFitter and multivariate_logrank_test per case, and compare the counts, curves, limits, medians, risks and the test.'
    },files:{}};
  },
  async 'shapefile-001'(){
    // ZIPPED SHAPEFILES (gis-1, 2026-12-25): six made-up zips written by GDAL (tests/fixtures/shapefiles/), read by the
    // reader every vector door shares. Each travels as an asset, so the lab reads the same bytes.
    const {readShapefileZip}=await import('../build/shapefile.js');
    const names=['zones-utm36s','roads-wgs84','facilities-wgs84','two-layers','zones-no-prj','zones-mercator'];
    const files={},cases=[];
    for(const n of names){
      const bytes=new Uint8Array(await readFile(new URL(`../tests/fixtures/shapefiles/${n}.zip`,import.meta.url)));
      files[`shapefile-001-${n}.zip`]=bytes;
      try{cases.push({name:n,asset:`shapefile-001-${n}.zip`,layers:readShapefileZip(bytes).map(l=>({name:l.name,kind:l.kind,crs:l.crs,encoding:l.encoding,deleted:l.deleted,features:l.collection.features}))});}
      catch(e){cases.push({name:n,asset:`shapefile-001-${n}.zip`,refused:e.message});}
    }
    return {fixture:{
      ...base('shapefile-001','polygon_input','Shared vector reader: a zipped Shapefile read with its .prj','src/shapefile.ts#readShapefileZip; src/shapefile.ts#crsOfPrj; src/catchments.ts#metric'),
      declaredParameters:{
        layers:'A zip holds one layer for each .shp, named by its path less the extension; its .dbf and .prj must be beside it.',
        crs:'The .prj is required. WGS 84 longitude and latitude is EPSG:4326; a transverse Mercator on WGS 84 with false easting 500,000 m, scale 0.9996, latitude of origin 0, a central meridian of a zone and false northing 0 or 10,000,000 m is that WGS 84 UTM zone, converted to longitude and latitude and rounded to 9 decimals. Anything else is refused.',
        rings:'Clockwise rings are outlines and anticlockwise rings holes, as the Shapefile states; each hole belongs to the smallest outline holding its first vertex. Written out per RFC 7946: outlines anticlockwise, holes clockwise.',
        attributes:'Text trimmed at its end; numbers as numbers; decoded as the .cpg says.'},
      source:'Synthetic: written by GDAL 3.12 through pyogrio, tests/fixtures/shapefiles/make-shapefiles.py.',
      input:{cases:cases.map(c=>({name:c.name,asset:c.asset}))},
      output:{cases:cases.map(({asset:_a,...c})=>c)},
      note:'Read each zip with GDAL, project its coordinates to longitude and latitude with an independent projection, and compare the layers, attributes, rings and refusals.'
    },files};
  },
  async 'cell-shares-001'(){
    // EACH CELL BY THE SHARE AN AREA COVERS (gis-4, 2026-12-25): a made-up 0.25-degree grid of 16 by 14 cells and seven
    // areas, each a case the share rule must get right: an irregular outline over many cells, one too small to hold a
    // cell centre, a hole, two parts, one reaching past the grid's east edge, one over cells with no data, and an outer
    // ring wound the other way.
    const width=16,height=14,origin=[28.75,-1],resolution=[0.25,-0.25],noData=-9999;
    const values=Array.from({length:width*height},(_,i)=>{const r=Math.floor(i/width),c=i%width;
      return (r===6&&(c===4||c===5))||(r===7&&c===4)?noData:((r*31+c*17)%23)*1.5+0.25;});
    const grid={metadata:{origin,resolution,width,height,noData,crs:'EPSG:4326'},values};
    const ring=(...p)=>[...p,p[0]];
    const areas=[
      {id:'pentagon',geometry:{type:'Polygon',coordinates:[ring([29.13,-1.41],[30.37,-1.22],[30.91,-2.37],[29.88,-3.06],[29.02,-2.44])]}},
      {id:'small-no-centre',geometry:{type:'Polygon',coordinates:[ring([30.01,-2.02],[30.11,-2.02],[30.11,-2.12],[30.01,-2.12])]}},
      {id:'with-hole',geometry:{type:'Polygon',coordinates:[ring([31.04,-1.13],[32.21,-1.13],[32.21,-2.29],[31.04,-2.29]),
        ring([31.4,-1.5],[31.4,-1.9],[31.8,-1.9],[31.8,-1.5])]}},
      {id:'two-parts',geometry:{type:'MultiPolygon',coordinates:[[ring([29.3,-3.6],[29.9,-3.5],[29.7,-4.1])],
        [ring([30.2,-3.7],[30.6,-3.7],[30.6,-4.3],[30.2,-4.3])]]}},
      {id:'beyond-east',geometry:{type:'Polygon',coordinates:[ring([32.41,-2.6],[33.17,-2.71],[33.05,-3.39],[32.52,-3.3])]}},
      {id:'over-no-data',geometry:{type:'Polygon',coordinates:[ring([29.62,-2.33],[30.27,-2.41],[30.13,-3.04],[29.71,-2.97])]}},
      {id:'clockwise',geometry:{type:'Polygon',coordinates:[[[31.12,-3.13],[31.12,-3.88],[31.77,-3.95],[31.84,-3.21],[31.12,-3.13]]]}},
    ];
    const params={label:'Shares',attribute:'total',valueUnit:'',over:'areas',cellWeight:'covered',cellStatistics:true};
    const {value}=await areaTotals(areas.map(a=>({id:a.id,name:a.id,geometry:a.geometry})),grid,params);
    const cells=areas.flatMap(a=>crossedCells(a.geometry,origin,resolution).map(c=>({area:a.id,row:c.row,col:c.col,share:c.share})));
    return {fixture:{
      ...base('cell-shares-001','sample_raster','Sample a raster at points or over areas','src/raster-coverage.ts#coveredTotals; kernel/src/coverage.rs'),
      declaredParameters:{
        grid:{origin,resolution,width,height,noData},
        rule:'share of the cell the area covers, in longitude and latitude; cells no edge crosses by their centre',
        cell:'Row r, column c is the square from origin + c x resolution[0] to origin + (c + 1) x resolution[0] in longitude, and the same in latitude with resolution[1].',
        share:'The area of the cell inside the polygon over the cell\u2019s area, both in longitude and latitude; holes taken away, parts added.',
        figures:'total: sum of share x value over cells with a value inside the window. cells: cells with a share above zero and a value. cellsCovered: the sum of their shares. mean: total / cellsCovered. sd: sqrt(sum(share x value^2) / cellsCovered - mean^2). min, max: of cells with a share above zero and a value. No data is the stated value; a cell beyond the window is outside.',
      },
      input:{values,areas},
      output:{areas:value.features.map(f=>{const p=f.properties;
        return {id:f.id,total:p.total,cells:p.cells,cellsCovered:p.cells_covered,cellsNoData:p.cells_no_data,cellsOutside:p.cells_outside_raster,
          mean:p.cell_mean,sd:p.cell_sd,min:p.cell_min,max:p.cell_max};}),cells},
      note:'For each area, intersect every cell of its bounding box with the polygon, take each share, and recompute the figures by the declared rule. Fieldwork lists only the cells its outline crosses; a cell wholly inside has share 1.'
    },files:{}};
  },
  'measure-area-001'(){
    // Four boundaries at different latitudes and sizes (chosen when the widget measured on a sphere, to show its gap
    // from the ellipsoid grow; since 2026-12-02 it measures on the ellipsoid): an equatorial box, a Gaborone-sized box at -24.6, a high-latitude
    // box, and a large mid-latitude box. The last case carries a hole, because a ring
    // subtraction is where a reimplementation is most likely to differ.
    const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
    const cases=[
      {id:'equatorial-1deg',unit:'km2',geometry:box(0,0,1,1)},
      {id:'gaborone-box',unit:'km2',geometry:box(25.7829,-24.7082,25.9821,-24.5438)},
      {id:'high-latitude-box',unit:'km2',geometry:box(10,60,11,61)},
      {id:'triangle-mid-latitude',unit:'ha',geometry:{type:'Polygon',coordinates:[[[25,-24],[26,-24],[25.5,-23],[25,-24]]]}},
      {id:'box-with-hole',unit:'km2',geometry:{type:'Polygon',coordinates:[
        [[25,-24],[26,-24],[26,-23],[25,-23],[25,-24]],
        [[25.4,-23.6],[25.6,-23.6],[25.6,-23.4],[25.4,-23.4],[25.4,-23.6]]]}},
    ].map(c=>{const measurement=calculateArea(c.geometry,c.unit);
      return {...c,output:{squareMetres:measurement.squareMetres,value:measurement.value,unit:measurement.unit}};});
    return {fixture:{
      ...base('measure-area-001','measure_area','Calculate area','src/area-computation.ts#calculateArea'),
      declaredParameters:{
        method:AREA_METHOD,
        model:'wgs84-ellipsoid',
        ellipsoid:{a:6378137,f:'1/298.257223563'},
        geometryCRS:'OGC:CRS84',
        axisOrder:'longitude-latitude',
        ringRule:'Exterior ring area minus the area of each interior ring.',
        semantics:'Area of a polygon on the WGS84 ellipsoid, its edges straight in longitude and latitude as GeoJSON defines them (since 2026-12-25, gis-3; geodesics from 2026-12-02; a sphere of 6,371,008.8 m before).'
      },
      selfReported:{cases:cases.length},
      input:{cases:cases.map(({id,unit,geometry})=>({id,unit,geometry}))},
      output:cases.map(({id,output})=>({id,...output})),
      note:'Recompute each case from its geometry and the declared method: a geodesic polygon area on the WGS84 ellipsoid.'
    },files:{}};
  },
  'reproject-utm35s-001'(){
    // A spread across zone 35 south: near and far from the central meridian, and from
    // near-equatorial to mid-latitude, all inside the widget's validity guard.
    const zone=35,hemisphere='south';
    const projected=[[200000,9000000],[500000,9000000],[800000,9000000],[260000,7280000],[500000,7280000],[740000,7280000],[300000,6000000],[500000,6000000],[700000,6000000]];
    const collection={type:'FeatureCollection',features:projected.map(([e,n],i)=>({type:'Feature',id:`p${i+1}`,properties:{name:`Point ${i+1}`},geometry:{type:'Point',coordinates:[e,n]}}))};
    const {collection:converted,provenance}=reprojectToCRS84(collection,zone,hemisphere);
    return {fixture:{
      ...base('reproject-utm35s-001','reproject','Reproject input','src/reproject.ts#reprojectToCRS84'),
      declaredParameters:{sourceCRS:provenance.sourceCRS,definition:provenance.definition,axisOrder:provenance.axisOrder,units:provenance.units,
        targetCRS:provenance.targetCRS,targetAxisOrder:provenance.targetAxisOrder,datumShift:provenance.datumShift,zone,hemisphere,
        operation:provenance.operation,library:provenance.library},
      selfReported:{transformed:provenance.transformed,withoutCoordinates:provenance.withoutCoordinates,maxRoundTripM:provenance.maxRoundTripM,coordinateDecimals:9},
      input:collection.features.map(f=>({id:f.id,easting:f.geometry.coordinates[0],northing:f.geometry.coordinates[1]})),
      output:converted.features.map(f=>({id:f.id,longitude:f.geometry.coordinates[0],latitude:f.geometry.coordinates[1]})),
      note:'Recompute the output from declaredParameters and the input only. Fieldwork’s own intermediate values are deliberately absent.'
    },files:{}};
  },
  'project-forward-utm30n-001'(){
    // The FORWARD direction, CRS84 -> UTM, which reproject 0.2.0 performs and which no check
    // covered: the lab's check 01 recomputes the inverse that 0.1.0 did. A round trip through
    // both directions is not parity, because both come from the same proj4 build.
    //
    // Spread deliberately across zone 30 north: on the central meridian (-3), at both edges of
    // the six-degree band where the scale factor is largest, and from near-equatorial to high
    // latitude, where a metre of northing is a very different number of degrees. All inside the
    // widget's validity guard, so what is compared is the projection and not the refusal.
    const zone=30,hemisphere='north';
    const geographic=[[-3,0.5],[-3,51.5],[-3,70],[-5.9,0.5],[-5.9,51.5],[-5.9,70],[-0.1,0.5],[-0.1,51.5],[-0.1,70]];
    const collection={type:'FeatureCollection',features:geographic.map(([lon,lat],i)=>({type:'Feature',id:`p${i+1}`,properties:{name:`Point ${i+1}`},geometry:{type:'Point',coordinates:[lon,lat]}}))};
    const {collection:projected,provenance}=projectFromCRS84(collection,zone,hemisphere);
    return {fixture:{
      ...base('project-forward-utm30n-001','reproject','Reproject points','src/reproject.ts#projectFromCRS84'),
      declaredParameters:{sourceCRS:provenance.sourceCRS,definition:provenance.definition,axisOrder:provenance.axisOrder,units:provenance.units,
        targetCRS:provenance.targetCRS,targetAxisOrder:provenance.targetAxisOrder,targetUnits:provenance.targetUnits,datumShift:provenance.datumShift,zone,hemisphere,
        operation:provenance.operation,library:provenance.library},
      selfReported:{transformed:provenance.transformed,withoutCoordinates:provenance.withoutCoordinates,maxRoundTripM:provenance.maxRoundTripM,coordinateDecimals:3},
      input:collection.features.map(f=>({id:f.id,longitude:f.geometry.coordinates[0],latitude:f.geometry.coordinates[1]})),
      output:projected.features.map(f=>({id:f.id,easting:f.geometry.coordinates[0],northing:f.geometry.coordinates[1]})),
      note:'Recompute the output from declaredParameters and the input only. Fieldwork\u2019s own intermediate values are deliberately absent. Coordinates are stored to three decimals, so agreement is expected at the millimetre rather than exactly.'
    },files:{}};
  },
  'relate-snow-001'(){
    // RELATE brings a CATEGORY across, so there is no arithmetic to check. What is worth an
    // independent eye is the MATCHING -- and from 0.3.0 two things besides: what the practitioner
    // DECLARED about rows that did not match, and what the join did to each numeric variable.
    //
    // Rebuilt 2026-10-28, because 0.3.0 changed the subject in three ways and this export broke
    // outright on the second of them: keys are compared with punctuation folded by default, a gap
    // REFUSES until the practitioner declares what to do with it, and the retained share of each
    // variable is now part of the result. The old fixture declared "no case folding, no
    // punctuation folding", which is no longer true of the widget.
    const {left,right,boundaryProvenance}=southLondonTables();
    const boundaries=southLondonBoundaryTable();
    const on='sub_district';
    const rowsOf=table=>table.rows.map(row=>({key:row.key,value:row.value}));
    const shapeOf=result=>({overlap:result.overlap,shares:result.shares,
      normalisation:result.normalisation});
    const declare=(l,r,request,decision,extra={})=>({...request,unmatched:{decision,...extra,
      signature:gapSignature(relateShape(l,r,request).overlap.gaps,request.normalisation??'fuzzy')}});
    const refusalOf=(l,r,request)=>{try{relateTable(l,r,request);return null;}catch(e){return e.message;}};

    // Snow's own two tables. 32 of 32 under either comparison, because both transcribe one book --
    // which is the control for the pair of cases further down.
    const snow={on,bring:'water_supply'};
    const folded=relateTable(left,right,{...snow,normalisation:'fuzzy'});
    const strict=relateTable(left,right,{...snow,normalisation:'exact'});

    // A key the right table does not carry, three ways: refused, dropped, kept. The three are the
    // whole of what 0.3.0 added, and the point is that the second and third give DIFFERENT totals
    // from the same input -- which is why the first exists.
    const withheld='St. Saviour, Southwark';
    const short={...right,rows:right.rows.filter(r=>r.key.sub_district!==withheld),
      rowCount:right.rows.filter(r=>r.key.sub_district!==withheld).length};
    const undeclared=refusalOf(left,short,snow);
    const dropped=relateTable(left,short,declare(left,short,snow,'drop',
      {reason:'withheld from the right table to make the case'}));
    const keptLabel='Supply not recorded';
    const kept=relateTable(left,short,declare(left,short,snow,'keep',{label:keptLabel,
      reason:'withheld from the right table to make the case'}));

    // An ambiguous key. CONSTRUCTED, and said so: no sub-district in Table XII carries two
    // companies, which is exactly why the case has to be built.
    const first=right.rows[0];
    const ambiguousRows=[...right.rows,{key:{...first.key,water_supply:'Lambeth Company only'},value:1}];
    const ambiguous={...right,rows:ambiguousRows,rowCount:ambiguousRows.length};
    const ambiguousRefusal=refusalOf(left,ambiguous,snow);

    // THE CASE CHECK 28 RECORDED THAT IT COULD NOT REACH, now reachable from published data.
    // The boundary file spells nine of the 32 sub-districts without their comma, so the same two
    // tables match 23 of 32 compared exactly and 32 of 32 compared folded. One knob, nine rows.
    const bring={on,bring:'supplier'};
    const boundaryStrictRequest={...bring,normalisation:'exact'};
    const boundaryStrict=relateTable(left,boundaries,
      declare(left,boundaries,boundaryStrictRequest,'drop',
        {reason:'the boundary file spells these without their comma'}));
    const boundaryFolded=relateTable(left,boundaries,{...bring,normalisation:'fuzzy'});

    return {fixture:{
      ...base('relate-snow-001','relate_table','Relate a table','src/relate-table.ts#relateTable'),
      source:"John Snow, On the Mode of Communication of Cholera, 2nd ed., 1855: Table VIII (population and deaths by sub-district) as the left table and Table XII (the company supplying each sub-district) as the right. The third table is the published sub-district boundary's own spelling of the same 32 names with the company it records, names and category only and no geometry. All read from the example-1855-cholera-south-london checkout, not retyped.",
      declaredParameters:{on,measureKey:'measure',
        semantics:'Each left row takes the single value its key has in the right table\'s bring column, which becomes an additional KEY column. The row count is unchanged -- nothing is added and nothing is multiplied. A right table holding two different bring values for one key is REFUSED outright; it is not resolved to the first, the last, or any of them. From 0.3.0 a left key the right table has no row for is also REFUSED until the practitioner declares what to do with it: `drop` excludes those rows, `keep` retains them under a category the practitioner names, and the two give different totals.',
        matching:'Compared after NFKC normalisation, trimming and lowercasing. `exact` stops there. `fuzzy`, the DEFAULT from 0.3.0, additionally replaces every run of characters that are neither letters nor digits with a single space and trims again. Reimplement this from the rule rather than importing it: the folding is the thing under check.',
        shares:'Each numeric variable\'s total over every offered row and over the rows that matched, and the fraction retained. The variable is the value of the measure key column where the table has one. An inner join multiplies a rate of one variable over another by exactly the ratio of their retained fractions, which is the identity worth recomputing.',
        equivalentTo:'A pandas left merge on `on` after applying the declared folding to both key columns, restricted to one brought column -- then dropping the unmatched rows for `drop`, or filling them with the declared label for `keep`. EXCEPT for the ambiguous case, where a merge multiplies rows and this refuses, and for an undeclared gap, where a merge proceeds and this refuses.'},
      boundaryProvenance,
      input:{left:{keys:left.keys,valueField:left.valueField,rowCount:left.rows.length,rows:rowsOf(left)},
        right:{keys:right.keys,valueField:right.valueField,rowCount:right.rows.length,rows:rowsOf(right)},
        boundaries:{keys:boundaries.keys,valueField:boundaries.valueField,
          rowCount:boundaries.rows.length,rows:rowsOf(boundaries)}},
      output:{cases:[
        {note:'The relate the example runs, folded: Table XII\'s company onto all 64 rows of Table VIII',
          rightTable:'right',rightInput:'right',request:{...snow,normalisation:'fuzzy'},
          table:{keys:folded.table.keys,rowCount:folded.table.rowCount,
            missingValueCount:folded.table.missingValueCount,rows:rowsOf(folded.table)},
          related:folded.related,dropped:folded.dropped,kept:folded.kept,
          gaps:folded.gaps,values:folded.values,...shapeOf(folded),refused:null},
        {note:'The same, compared exactly. The control: Snow\'s two tables agree letter for letter, so folding changes nothing here and the difference further down is not an artefact of the knob',
          rightTable:'right',rightInput:'right',request:{...snow,normalisation:'exact'},
          table:{keys:strict.table.keys,rowCount:strict.table.rowCount,
            missingValueCount:strict.table.missingValueCount,rows:rowsOf(strict.table)},
          related:strict.related,dropped:strict.dropped,kept:strict.kept,
          gaps:strict.gaps,values:strict.values,...shapeOf(strict),refused:null},
        {note:`A key the right table does not carry, UNDECLARED: ${withheld} withheld and nothing said about it. Refused, where a merge would proceed`,
          rightTable:'right, with every row for that sub-district removed',
          rightInput:'right',request:snow,withheldKey:withheld,
          table:null,related:null,dropped:null,kept:null,gaps:null,values:null,
          refused:undeclared},
        {note:`The same gap, declared \u201cdrop\u201d: the rows are excluded and the key named`,
          rightTable:'right, with every row for that sub-district removed',
          rightInput:'right',request:{...snow,unmatched:{decision:'drop'}},withheldKey:withheld,
          table:{keys:dropped.table.keys,rowCount:dropped.table.rowCount,
            missingValueCount:dropped.table.missingValueCount,rows:rowsOf(dropped.table)},
          related:dropped.related,dropped:dropped.dropped,kept:dropped.kept,
          gaps:dropped.gaps,values:dropped.values,...shapeOf(dropped),refused:null},
        {note:`The same gap, declared \u201ckeep\u201d under \u201c${keptLabel}\u201d: every row stays and the totals are the whole left table\u2019s`,
          rightTable:'right, with every row for that sub-district removed',
          rightInput:'right',request:{...snow,unmatched:{decision:'keep',label:keptLabel}},withheldKey:withheld,
          table:{keys:kept.table.keys,rowCount:kept.table.rowCount,
            missingValueCount:kept.table.missingValueCount,rows:rowsOf(kept.table)},
          related:kept.related,dropped:kept.dropped,kept:kept.kept,
          gaps:kept.gaps,values:kept.values,...shapeOf(kept),refused:null},
        {note:'An ambiguous key, constructed: one sub-district given a second, different company',
          rightTable:'right, with one row duplicated under a different company',
          rightInput:'right',request:snow,
          constructed:'No sub-district in Table XII carries two companies. The row is added here because the case cannot be drawn from the data.',
          ambiguousKey:first.key.sub_district,
          ambiguousValues:[first.key.water_supply,'Lambeth Company only'],
          table:null,related:null,dropped:null,kept:null,gaps:null,values:null,
          refused:ambiguousRefusal},
        {note:'The published boundary\'s own spelling, compared EXACTLY: nine of the 32 sub-districts are written without their comma, so nine do not match and their rows are excluded at a declared choice',
          rightTable:'boundaries',rightInput:'boundaries',
          request:{...boundaryStrictRequest,unmatched:{decision:'drop',reason:'the boundary file spells these without their comma'}},
          table:{keys:boundaryStrict.table.keys,rowCount:boundaryStrict.table.rowCount,
            missingValueCount:boundaryStrict.table.missingValueCount,rows:rowsOf(boundaryStrict.table)},
          related:boundaryStrict.related,dropped:boundaryStrict.dropped,kept:boundaryStrict.kept,
          gaps:boundaryStrict.gaps,values:boundaryStrict.values,...shapeOf(boundaryStrict),refused:null},
        {note:'The same two tables, compared FOLDED: every one of the 32 matches, and nothing is excluded. The pair is the finding -- one knob, nine rows, and two different retained shares',
          rightTable:'boundaries',rightInput:'boundaries',request:{...bring,normalisation:'fuzzy'},
          table:{keys:boundaryFolded.table.keys,rowCount:boundaryFolded.table.rowCount,
            missingValueCount:boundaryFolded.table.missingValueCount,rows:rowsOf(boundaryFolded.table)},
          related:boundaryFolded.related,dropped:boundaryFolded.dropped,kept:boundaryFolded.kept,
          gaps:boundaryFolded.gaps,values:boundaryFolded.values,...shapeOf(boundaryFolded),refused:null}]},
      note:'Recompute each case from `input`, `declaredParameters` and the case\'s own `request` with an independent merge, applying the declared folding yourself. Three cases have no table: two expect a refusal, and what a merge does there instead is the finding. The last two cases share their input and differ only in the comparison.'
    },files:{}};
  },

  'group-shares-snow-001'(){
    // SHARES WITHIN GROUPS (experiment 191): each company's share of the population and of the deaths, within each
    // measure; a count's share of the whole table; and one cell emptied, whose stratum's shares are then unknown.
    const {left,right}=southLondonTables();
    const related=relateTable(left,right,{on:'sub_district',bring:'water_supply'}).table;
    const requests=[
      {note:'Each company\'s share of the population and of the deaths: sum by water supply and measure, share within measure',
        request:{by:['water_supply','measure'],share:{within:['measure']}},emptied:null},
      {note:'Rows counted by water supply, each a share of the whole table',
        request:{by:['water_supply'],aggregate:'count',share:{within:[]}},emptied:null},
    ];
    const target=related.rows.find(row=>row.key.water_supply==='Southwark and Vauxhall Company only'&&row.key.measure==='population_1851');
    const holed={...related,rows:related.rows.map(row=>row===target?{...row,value:null}:row),missingValueCount:related.missingValueCount+1};
    const rowsOf=table=>table.rows.map(row=>({key:row.key,value:row.value}));
    const cases=[...requests.map(({note,request,emptied})=>({note,request,emptied,table:groupTable(related,request).table})),
      {note:'One population cell emptied: its group sums to nothing known, so every population share is unknown; the death shares are unchanged',
        request:requests[0].request,emptied:{key:target.key,wasValue:target.value},table:groupTable(holed,requests[0].request).table}];
    return {fixture:{
      ...base('group-shares-snow-001','group_table','Total within groups, with each group\'s share','src/group-table.ts#withShares'),
      source:"John Snow, On the Mode of Communication of Cholera, 2nd ed., 1855: Table VIII related to Table XII's declared water supply, as in group-snow-001.",
      declaredParameters:{statisticKey:'statistic',
        semantics:'Rows agreeing on every column in `by` become one group, totalled (sum) or counted (count). With `share`, each group also gets its share of the total of the groups agreeing on the `within` columns, as a percentage; with no `within` column, of every group. A sum over any empty cell is null; a share whose group or stratum total is null is null; a stratum totalling zero has null shares. The result gains a key column `statistic` naming each number: the value field\'s name for the total, `% within <columns joined by " and ">` or `% of all` for the share. The input\'s own `measure` column (population or deaths) is a kept column like any other.',
        rounding:'The share is value / stratum total * 1000, rounded half up to an integer (JavaScript Math.round: halves go toward positive infinity), then divided by 10: a percentage to one decimal place.'},
      input:{table:{keys:related.keys,valueField:related.valueField,rowCount:related.rows.length,
        missingValueCount:related.missingValueCount,rows:rowsOf(related)}},
      output:{cases:cases.map(c=>({note:c.note,request:c.request,emptied:c.emptied,
        table:{keys:c.table.keys,valueField:c.table.valueField,rowCount:c.table.rowCount,missingValueCount:c.table.missingValueCount,rows:rowsOf(c.table)}}))},
      note:'Recompute each case from `input`, `declaredParameters` and the case\'s `request`. Case 3 empties the row named in `emptied`.'
    },files:{}};
  },

  'relate-spelling-sl-001'(){
    // RELATE ALLOWING FOR SPELLING (experiment 193): Sierra Leone's cases by residential district, as the line list
    // writes them ("Bo District"), related to OCHA COD-AB's districts as the population table writes them ("Bo",
    // "Fabala" for Falaba). The teaching file's district column and the derived population table, both in the example.
    const dir=new URL('../../example-2019-sierra-leone-measles/data/',import.meta.url);
    let casesText,popText;
    try{casesText=readFileSync(new URL('measles-sierra-leone-semisynthetic.csv',dir),'utf8');popText=readFileSync(new URL('district-population.csv',dir),'utf8');}
    catch{throw new Error('example-2019-sierra-leone-measles, with data/district-population.csv, is not on this machine beside this repository.');}
    const cases=parseCSV(casesText,250_000,40_000_000),pop=parseCSV(popText,1000,1_000_000);
    const at=(t,name)=>{const i=t.headers.map(h=>h.trim()).indexOf(name);if(i<0)throw new Error(`No "${name}" column.`);return i;};
    const d=at(cases,'Residential District'),counts=new Map();
    for(const r of cases.rows){const v=(r[d]??'').trim();counts.set(v,(counts.get(v)??0)+1);}
    const left={kind:'data-table',keys:['Residential District'],valueField:'cases',
      rows:[...counts].map(([k,n])=>({key:{'Residential District':k},value:n})),rowCount:counts.size,missingValueCount:0};
    const pd=at(pop,'district'),pc=at(pop,'adm2_pcode'),pw=at(pop,'worldpop_2021');
    const right={kind:'data-table',keys:['district','adm2_pcode'],valueField:'worldpop_2021',
      rows:pop.rows.filter(r=>(r[pd]??'').trim()).map(r=>({key:{district:r[pd].trim(),adm2_pcode:r[pc].trim()},value:Number(r[pw])})),
      rowCount:0,missingValueCount:0};
    right.rowCount=right.rows.length;
    const requests=[
      {note:'District dropped, spelling allowed to 0.88 (the default): the boundary\'s district brought across, the blank kept under a named category',
        request:{on:'Residential District',rightOn:'district',bring:'district',spelling:{dropWords:['District'],threshold:0.88,decisions:{}}}},
      {note:'The same at 0.96: Falaba\'s spelling, 0.956, is below it and not found',
        request:{on:'Residential District',rightOn:'district',bring:'district',spelling:{dropWords:['District'],threshold:0.96,decisions:{}}}},
      {note:'The same at 0.88 without dropping District: names that matched exactly after dropping it are compared with it',
        request:{on:'Residential District',rightOn:'district',bring:'district',spelling:{dropWords:[],threshold:0.88,decisions:{}}}},
    ];
    const rowsOf=table=>table.rows.map(row=>({key:row.key,value:row.value}));
    const out=requests.map(({note,request})=>{
      const shape=relateShape(left,right,request);
      const decided={...request,unmatched:{decision:'keep',label:'Not matched',signature:shape.signature}};
      const table=relateTable(left,right,shape.overlap.gaps.length?decided:request).table;
      return {note,request,unmatchedLabel:shape.overlap.gaps.length?'Not matched':null,
        matches:shape.matches.map(({name,compared,match})=>({name,compared,outcome:match.outcome,value:match.value??null,
          score:match.score??null,candidates:match.candidates})),
        table:{keys:table.keys,valueField:table.valueField,rowCount:table.rowCount,rows:rowsOf(table)}};
    });
    return {fixture:{
      ...base('relate-spelling-sl-001','relate_table','Relate a column from another table, allowing for spelling','src/spelling-match.ts#linkNames'),
      source:'Fieldwork example 2019 Sierra Leone measles: the semisynthetic teaching file\'s Residential District, counted; and data/district-population.csv, OCHA COD-AB admin-2 district names (CC BY-IGO) with WorldPop 2021 totals (CC BY 4.0).',
      declaredParameters:{
        folding:'A name is NFKC-normalised, trimmed and lower-cased; every run of characters that are not a Unicode letter or number becomes one space; the ends are trimmed. Words named in dropWords, folded the same way, are then removed where a whole space-separated word equals one.',
        matching:'Each distinct non-blank name of the first table\'s column is matched once against the distinct non-blank names of the second table\'s column. Equal folded names: exact, unless two or more second-table names fold equal (ambiguous). Otherwise every second-table name is scored by Jaro-Winkler on the folded forms; those at or above the threshold are candidates; candidates within 0.02 of the best are close; one close is a spelling match, two or more ambiguous, none none.',
        jaroWinkler:'Jaro with a match window of floor(max(len)/2)-1, transpositions counted as mismatched matched pairs and halved; the Winkler boost of a common prefix up to 4 characters, scaling 0.1, applied only when Jaro exceeds 0.7.',
        relate:'Each first-table row is related to the second-table row whose district equals its match, bringing that district. A row with no match (blank, none or ambiguous) is unmatched; where any is, the case keeps them under unmatchedLabel. The result gains "Residential District match" saying how each row matched.'},
      input:{left:{keys:left.keys,valueField:left.valueField,rows:rowsOf(left)},right:{keys:right.keys,valueField:right.valueField,rows:rowsOf(right)}},
      output:{cases:out},
      note:'Recompute each case from `input`, `declaredParameters` and the case\'s `request`.'
    },files:{}};
  },

  'boundary-repair-001'(){
    // THE BOUNDARY REPAIR (experiment 194), on every unit of three published levels: OCHA COD-AB's 16 districts of
    // Sierra Leone, where it was found, and a geoBoundaries level that loaded before it existed, Rio de Janeiro's 92
    // municipalities, to see whether it runs on a source that did not need it. Nigeria's 774 LGAs were left out: 29 MB.
    const read=(repo,file)=>{try{return JSON.parse(readFileSync(new URL(`../../${repo}/${file}`,import.meta.url),'utf8'));}
      catch{throw new Error(`${repo}/${file} is not on this machine beside this repository.`);}};
    const sources=[
      {id:'sl-cod-ab',repo:'example-2019-sierra-leone-measles',file:'data/districts-cod-ab.geojson',name:'adm2_name',
        source:'OCHA COD-AB, Sierra Leone admin 2, via the Fieldwork example (CC BY-IGO)'},
      {id:'rj-geoboundaries',repo:'example-2024-brazil-dengue',file:'geo/rj-municipalities.geojson',name:'shapeName',
        source:'geoBoundaries, Brazil admin 2 for Rio de Janeiro state, from IBGE, via the Fieldwork example (CC BY 3.0 IGO)'},
    ];
    const count=g=>(g.type==='Polygon'?g.coordinates:g.coordinates.flat()).reduce((n,r)=>n+r.length,0);
    const levels=sources.map(src=>{
      const fc=read(src.repo,src.file);
      const units=fc.features.map((f,index)=>{
        let before=null,after=null;
        try{validateDrawnGeometry(f.geometry);before='passes';}catch(e){before=String(e.message||e);}
        const {geometry,repairs}=repairBoundary(f.geometry);
        try{validateDrawnGeometry(geometry);after='passes';}catch(e){after=String(e.message||e);}
        return {index,name:String(f.properties?.[src.name]??''),publishedVertices:count(f.geometry),
          repairedVertices:count(geometry),repairs,checkBefore:before,checkAfter:after};
      });
      return {id:src.id,source:src.source,features:fc.features.map(f=>({name:String(f.properties?.[src.name]??''),geometry:f.geometry})),units};
    });
    return {fixture:{
      ...base('boundary-repair-001','study_area','Study area: the boundary repair','src/boundary-repair.ts#repairBoundary'),
      source:sources.map(s=>s.source).join('; '),
      declaredParameters:{
        rule:REPAIR_RULE,
        order:'Ring by ring, in the order published. First every vertex equal in both coordinates to the vertex before it in the published ring is removed. Then, on the ring without its closing vertex, read cyclically: the first i where c lies on segment ab or a lies on segment bc, for a, b, c the vertices at i, i+1, i+2, removes b; repeated from the start until none is found or 3 vertices are left. The ring is closed again with its first vertex.',
        onSegment:'p lies on segment ab where |(b-a) x (p-a)| < 1e-12 and each coordinate of p is within the bounding box of a and b widened by 1e-12, in degrees.',
        recorded:'Each removal as {kind: repeated|spike, at: [x, y]}, in the order made.'},
      input:{levels:levels.map(({id,source,features})=>({id,source,features}))},
      output:{levels:levels.map(({id,units})=>({id,units}))},
      note:'Recompute each unit\'s removals from `input` and `declaredParameters`. checkBefore and checkAfter are Fieldwork\'s own study area check, recorded and not for the lab to reproduce.'
    },files:{}};
  },

  'group-snow-001'(){
    // GROUP sums, and the sum is checkable by anyone. The case worth an independent eye is the
    // one where the two implementations are MEANT to differ: pandas sums over a missing value as
    // though it were zero, and this returns nothing known. A stratum whose population nobody
    // recorded must come out unknown rather than come out smaller.
    const {left,right}=southLondonTables();
    const related=relateTable(left,right,{on:'sub_district',bring:'water_supply'}).table;
    const request={by:['water_supply','measure']};

    // 1. The six totals the contingency table is made of.
    const totalled=groupTable(related,request);

    // 2. One cell emptied, in the largest group, so the difference between nothing-known and a
    //    smaller number is as large as this data can make it. The emptied row is named so the lab
    //    can empty the same one.
    const target=related.rows.find(row=>
      row.key.water_supply==='Southwark and Vauxhall Company only'&&row.key.measure==='population_1851');
    const holed={...related,rows:related.rows.map(row=>row===target?{...row,value:null}:row),
      missingValueCount:related.missingValueCount+1};
    const withHole=groupTable(holed,request);
    // What the other behaviour would have given, recorded so the check can state the size of the
    // disagreement rather than only its existence. Not what Fieldwork returns.
    const summedOver=related.rows.filter(row=>
      row.key.water_supply===target.key.water_supply&&row.key.measure===target.key.measure)
      .reduce((n,row)=>n+(row===target?0:row.value),0);

    const rowsOf=table=>table.rows.map(row=>({key:row.key,value:row.value}));
    return {fixture:{
      ...base('group-snow-001','group_table','Total a table within groups','src/group-table.ts#groupTable'),
      source:"John Snow, On the Mode of Communication of Cholera, 2nd ed., 1855: Table VIII related to Table XII's declared water supply. The input here is the OUTPUT of relate_table over that pair, which is what the example feeds this step.",
      declaredParameters:{by:request.by,operation:'sum',
        semantics:'Rows agreeing on every column in `by` become one row whose value is their total. The columns to KEEP are named; every other key column is dropped. Sum and nothing else -- no mean, no count -- because this step cannot tell a count from a rate and summing rates gives a number with no referent. A group holding ANY empty cell totals to null and is reported by name: not to the sum of the cells that were present.',
        equivalentTo:'A pandas groupby(by).sum() over the value column, EXCEPT for the empty cell: pandas sums over NaN as though it were zero by default, and `min_count=1` is the option that reproduces this behaviour. That difference is case 2.'},
      input:{relatedFrom:'relate-snow-001 case 1',
        table:{keys:related.keys,valueField:related.valueField,rowCount:related.rows.length,
          missingValueCount:related.missingValueCount,rows:rowsOf(related)}},
      output:{cases:[
        {note:'The six totals of the Snow contingency table: three companies against two measures',
          emptied:null,
          table:{keys:totalled.table.keys,rowCount:totalled.table.rowCount,
            missingValueCount:totalled.table.missingValueCount,rows:rowsOf(totalled.table)},
          groups:totalled.groups,collapsedFrom:totalled.collapsedFrom,
          dropped:totalled.dropped,gaps:totalled.gaps},
        {note:'One cell emptied: that group totals to nothing known, and the other five are unchanged',
          emptied:{key:target.key,wasValue:target.value},
          sumIgnoringTheEmptyCell:summedOver,
          whyItIsNotThat:'That number is what a default sum returns and it is wrong here by exactly the population of one sub-district, which nobody recorded in this case. A total too small by an unknown amount reads as a finding.',
          table:{keys:withHole.table.keys,rowCount:withHole.table.rowCount,
            missingValueCount:withHole.table.missingValueCount,rows:rowsOf(withHole.table)},
          groups:withHole.groups,collapsedFrom:withHole.collapsedFrom,
          dropped:withHole.dropped,gaps:withHole.gaps}]},
      note:'Recompute both cases from `input` and `declaredParameters`. Case 2 empties the row named in `emptied` and is the case where the two implementations are meant to disagree under pandas\' default.'
    },files:{}};
  },

  'regression-strata-brazil-001'(){
    // SEVERAL STRATA COLUMNS (experiment 182): weeks compared within a municipality, year and month. Two municipalities
    // of the published 2010-2025 extract, the twelve doubled weeks left out, cases on the dataset's weekly air
    // temperature and rainfall. The lab fits the same model with one indicator per combination, as statsmodels has no
    // absorbed strata, and with an overdispersion scale from the Pearson statistic.
    const csv=new URL('../../example-2024-brazil-dengue/data/dengue-rj-2010-2025.csv',import.meta.url);
    let text;
    try{text=readFileSync(csv,'utf8');}
    catch{throw new Error('example-2024-brazil-dengue is not on this machine beside this repository, so this fixture cannot be rebuilt here.');}
    const t=parseCSV(text,250_000,40_000_000);const h=t.headers.map(x=>x.trim());
    // Two municipalities: one indicator per stratum makes a dense design, and six (1,104 strata) exhausted the browser
    // kernel's memory in statsmodels. Two keep three strata columns over sixteen years.
    const PLACES=['Angra dos Reis','Petrópolis'];
    const EDGES=['2010-12-26','2011-12-25','2012-12-30','2013-12-29','2015-01-04','2016-12-25','2018-12-30','2019-12-29','2020-12-27','2021-12-26','2022-12-25','2024-12-29'];
    const COLUMNS=['municipio','anio','mes','data_iniSE','casos','tempmed','precip_total_semana'];
    const rows=t.rows.map(v=>Object.fromEntries(h.map((x,i)=>[x,v[i]??''])))
      .filter(r=>PLACES.includes(r.municipio)&&!EDGES.includes(r.data_iniSE))
      .map(r=>Object.fromEntries(COLUMNS.map(c=>[c,r[c]])));
    const params={family:'poisson',outcome:'casos',exposure:{column:'tempmed',as:'numeric'},
      adjust:[{column:'precip_total_semana',as:'numeric'}],strata:['municipio','anio','mes'],errors:'overdispersed'};
    const fitted=strata=>{const r=fitRegression(rows,specFrom({...params,strata}));
      return {strata:r.strata,rows:r.rows,dispersion:r.dispersion,residualDf:r.residualDf,adjustedFor:r.adjustedFor,
        estimates:r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,ratio:e.ratio,lower:e.lower,upper:e.upper}))};};
    return {fixture:{
      ...base('regression-strata-brazil-001','regression','Regression','src/regression.ts#fitRegression'),
      source:'Sánchez-Marqués and Sánchez, DATASET_MULTIMODAL_V8, Zenodo doi:10.5281/zenodo.22029053, CC BY 4.0, as extracted to example-2024-brazil-dengue/data/dengue-rj-2010-2025.csv. tempmed is InfoDengue\'s weekly mean air temperature; precip_total_semana is CHIRPS at one grid cell.',
      declaredParameters:{params,places:PLACES,leftOutWeeks:EDGES,
        semantics:'Poisson regression of casos on tempmed, adjusted for precip_total_semana, with one stratum per combination of municipio, anio and mes absorbed by the conditional Poisson likelihood; a stratum with no events is dropped. A row missing a model column is left out. Overdispersed: model-based standard errors multiplied by the square root of the Pearson chi-square over the residual degrees of freedom, those being rows used minus columns minus strata used.',
        equivalentTo:"statsmodels: sm.GLM(casos, [tempmed, precip_total_semana, indicators of municipio x anio x mes], family=Poisson()).fit(scale='X2'), over rows with every column present and strata with at least one case."},
      input:{csvSha256:sha256(readFileSync(csv)),columns:COLUMNS,rowCount:rows.length,rows},
      output:{cases:[{note:'Three strata columns together',strataColumns:['municipio','anio','mes'],...fitted(['municipio','anio','mes'])}]},
      note:'Recompute from input.rows: drop rows missing any model column, drop strata with no cases, fit with one indicator per stratum, scale by the Pearson statistic.'
    },files:{}};
  },
  async 'sea-level-heights-manila-001'(){
    // THE SEA-LEVEL EXAMPLE'S THIRD WORKFLOW (experiment 198), step by step through the functions the canvas runs: the
    // registry's hospitals, the window Raster input keeps of each grid, Sample raster (bilinear for the
    // two smooth surfaces, the containing cell for the ground), Measure distance to the nearest AR6 site, the workflow's
    // own rules, Relate to the selected projection, and the published ruleset compare-level-to-elevation 1.0.0. The three
    // windows travel as assets, so the lab samples the same bytes the canvas sampled. EGM2008 is a 24 x 24 node cut of
    // PROJ's grid (tests/fixtures/egm08-manila-cut.tif); the canvas reads the same nodes from cdn.proj.org.
    const repo='../example-2026-sea-level-rise-philippines';
    const at=file=>new URL(`../${repo}/${file}`,import.meta.url);
    let project;
    try{project=JSON.parse(gunzipSync(readFileSync(at('fieldwork-project.json.gz'))).toString());}
    catch{throw new Error('example-2026-sea-level-rise-philippines is not on this machine beside this repository.');}
    // READ AS IMPORT READS IT (2026-12-10): the workflow is the document itself since the payload store, its tables and
    // areas under payloads by reference; an older bundle held it under document.workflow.
    const {hydrateWorkflow}=await import('../build/project.js');
    const document=project.workflows[2].document;
    const flow=hydrateWorkflow(document.workflow??document,project.payloads??{},true);
    const node=type=>flow.nodes.find(n=>n.type===type);
    const area=node('study_area').params.geometry;
    // FACILITIES (0.228, 2026-12-12): the registry's hospitals in the study area, as the workflow's Point layer holds them
    // (the DOH National Health Facility Registry, read through PhilFacilities); until then Find health facilities on the
    // HOT export. Which Point layer is which is read from the workflow's connections, not the columns (the registry's
    // file also names each hospital's gauge in a site_id): the AR6 sites are the points the geoid is sampled at, the
    // facilities the points the ground is sampled at.
    const fedBy=attribute=>{const to=flow.nodes.find(n=>n.type==='sample_raster'&&n.params.attribute===attribute)?.id;
      const from=flow.edges.find(e=>e.to===to&&e.port==='points')?.from;return flow.nodes.find(n=>n.id===from)?.params.data;};
    const sites=fedBy('egm2008_m'),facilities=fedBy('ground_m');
    if(!sites||!facilities)throw new Error('The workflow holds no Point layer of AR6 sites beside its facilities.');
    // WHAT RASTER INPUT KEEPS: the window around the study area, no padding.
    const kept=async bytes=>{const blob=new Blob([bytes]),m=await inspectRaster(blob);return readRasterWindow(blob,m,rasterWindow(m,area,0));};
    const egmBytes=readFileSync(new URL('../tests/fixtures/egm08-manila-cut.tif',import.meta.url));
    const dtuBytes=readFileSync(at('data/dtu25mss-manila.tif')),dtmBytes=readFileSync(at('data/deltadtm-manila.tif'));
    const [egm,dtu,dtm]=[await kept(egmBytes),await kept(dtuBytes),await kept(dtmBytes)];
    const sample=(points,grid,type)=>{const n=flow.nodes.filter(x=>x.type==='sample_raster').find(x=>x.params.attribute===type);
      return sampleRaster(points,{...grid},n.params).value;};
    const sitesSampled=sample(sample(sites,egm,'egm2008_m'),dtu,'mss_m');
    const facilitiesSampled=sample(facilities,dtm,'ground_m');
    const nearest=nearestPlaces(facilitiesSampled,sitesSampled,node('measure_distance').params.unit,node('measure_distance').params.candidateFilter);
    const table=distancesAsTable(nearest);
    // THE WORKFLOW'S OWN RULES: the sea above the geoid at the site, the ground above that sea, less the 1993-2012 to
    // 1995-2014 shift.
    const mine=flow.nodes.find(n=>n.type==='apply_ruleset'&&n.params.authored);
    // THE SHIFT as the workflow's own rule states it, the constant taken from above_1993_2012_m to give elevation_m
    // (29.35 mm since 2026-12-10, from the gauge's own record), so the declared arithmetic is the canvas's.
    const shift=JSON.stringify(mine.params.authored.rules).match(/elevation_m[^]*?minus[^0-9]*([0-9.]+)/)?.[1];
    if(!shift)throw new Error('The workflow states no shift to the AR6 baseline.');
    const heights=evaluatedTable(table,evaluateAuthored(authoredSubjects(table),mine.params.authored.fields,mine.params.authored.rules,{},mine.params.authored.order,mine.params.authored.otherwise??[]));
    // THE PROJECTION SELECTED by the four Select rows steps, from the published CSV: one row per site.
    const [header,...lines]=readFileSync(at('data/ar6-projections-philippine-gauges.csv'),'utf8').trim().split(/\r?\n/).map(l=>l.split(','));
    const col=name=>header.indexOf(name);
    const chosen=Object.fromEntries(flow.nodes.filter(n=>n.type==='select_rows').map(n=>[n.params.keyColumn,n.params.values[0]]));
    const keys=['site_id','scenario','basis','family','year','quantile'];
    const rows=lines.filter(l=>Object.entries(chosen).every(([k,v])=>l[col(k)]===v)).map(l=>({key:Object.fromEntries(keys.map(k=>[k,l[col(k)]])),value:Number(l[col('value_mm')])}));
    const projections={kind:'data-table',keys,valueField:'value_mm',unit:'millimetre',rows,rowCount:rows.length,missingValueCount:0};
    const relate=flow.nodes.find(n=>n.type==='relate_table').params;
    const related=relateTable(heights,projections,relate).table;
    // THE PUBLISHED COMPARISON, evaluated directly as the canvas does it.
    const published=resolveRuleset('urn:fieldwork:ruleset:compare-level-to-elevation','1.0.0');
    const fields=published.inputContract.fieldFrom.map(b=>({...b,unit:published.inputContract.expects.find(e=>e.predicate===b.predicate)?.unit}));
    const compared=evaluatedTable(related,evaluateAuthored(authoredSubjects(related),fields,published.authored.rules,{},undefined,published.authored.otherwise??[]));
    const index=Object.fromEntries(compared.keys.map((k,i)=>[k,i]));
    const pick=(row,k)=>row.key[k];
    const out=compared.rows.map(row=>{
      const f=facilities.features.find(x=>String(x.id??x.properties?.id)===pick(row,'point_id'))??facilitiesSampled.features.find(x=>String(x.id)===pick(row,'point_id'));
      return {id:pick(row,'point_id'),position:f?.geometry?.coordinates??null,nearestSite:pick(row,'nearest_site_id'),
        groundM:numberOr(pick(row,'point_ground_m')),siteEgm2008M:numberOr(pick(row,'nearest_egm2008_m')),siteMssM:numberOr(pick(row,'nearest_mss_m')),
        seaAboveGeoidM:numberOr(pick(row,'sea_above_geoid_m')),elevationM:numberOr(pick(row,'elevation_m')),
        valueMm:numberOr(pick(row,'value_mm')),marginMm:numberOr(pick(row,'margin_mm')),level:pick(row,'level')??null};
    });
    void index;
    const siteRows=sitesSampled.features.map(f=>({id:String(f.id??f.properties?.site_id),site_id:f.properties?.site_id,position:f.geometry.coordinates,
      egm2008M:f.properties?.egm2008_m??null,mssM:f.properties?.mss_m??null}));
    return {fixture:{
      ...base('sea-level-heights-manila-001','sample_raster','Sample raster, rules and the published comparison: Manila facilities against projected sea level','src/sample-raster.ts#sampleRaster; src/rule-evaluation.ts#evaluateAuthored'),
      source:'Hospitals in the DOH National Health Facility Registry, read through PhilFacilities (philapi.tech), in the example\'s data/non-commercial; DeltaDTM v1.1 (doi:10.4121/21997565, CC BY 4.0); DTU25MSS (doi:10.11583/DTU.29412275, CC BY 4.0); EGM2008 from PROJ (cdn.proj.org, public domain); IPCC AR6 projections (doi:10.5281/zenodo.5914709, CC BY 4.0); via the example example-2026-sea-level-rise-philippines',
      declaredParameters:{
        studyArea:area,
        windows:'Each grid kept as Raster input keeps it: the cells meeting the study area\'s bounding box, no padding. A grid published at nodes (EGM2008, DTU25MSS) is read as the cells around its nodes, half a cell out.',
        sampling:{egm2008_m:'bilinear between the four nearest node values, at the AR6 sites',mss_m:'bilinear between the four nearest node values, at the AR6 sites',
          ground_m:'the value of the DeltaDTM cell containing the facility; 30 is DeltaDTM\'s ceiling, kept as a value'},
        nearest:'Each facility\'s nearest AR6 site by great-circle distance.',
        heights:{sea_above_geoid_m:'mss_m - egm2008_m at the nearest site',above_1993_2012_m:'ground_m - sea_above_geoid_m',elevation_m:`above_1993_2012_m - ${shift}`},
        projection:{select:chosen,column:'value_mm'},
        comparison:{elevation_mm:'elevation_m * 1000',margin_mm:'elevation_mm - value_mm',level:'Reaches where margin_mm <= 0, StaysBelow where margin_mm > 0, Unknown otherwise'}},
      input:{facilityCount:facilities.features.length,sites:siteRows},
      output:{facilities:out,reaches:out.filter(r=>r.level==='Reaches').length},
    },files:{'egm2008-window.tif':encodeGrid(egm),'dtu25mss-window.tif':encodeGrid(dtu),'deltadtm-window.tif':encodeGrid(dtm)}};
  },
  async 'population-districts-001'(){
    // THREE POPULATION MODELS OVER THE CENSUS DISTRICTS (experiment 209), for Rwanda and Botswana: each raster's window kept
    // as Raster input keeps it, around the districts together, and totalled over each district by the function Sample a
    // raster runs over areas. The rasters are not redistributed (each is tens of megabytes): the fixture carries each
    // file's name, address, size and digest, and the lab reads the same files from where they were downloaded (POP_FILES).
    const files=process.env.POP_FILES,{existsSync}=await import('node:fs');
    if(!files||!existsSync(files))throw new Error('Set POP_FILES to the folder of the downloads: the folder of population rasters is not on this machine beside this repository.');
    const {areaTotals}=await import('../build/raster-areas.js');
    const repo=new URL('../../example-population-models-census/',import.meta.url).pathname;
    const provenance=JSON.parse(readFileSync(repo+'provenance.json','utf8'));
    const digestOf=path=>sha256(readFileSync(path));
    const GHS_URL='https://jrc-ghsl.s3.amazonaws.com/ghs-pop/r2023a/4326/3asec/2025/GHS_POP_E2025_GLOBE_R2023A_4326_3ss_V1_0.tif';
    const COUNTRIES={
      RWA:{boundaries:'dl-rwa-adm2/geoBoundaries-RWA-ADM2.geojson',census:'rwanda_census_2022_districts.csv',censusKey:'name',
        rasters:{WorldPop:'dl-worldpop-rwa/rwa_pop_2025_CN_100m_R2025A_v1.tif',GRID3:'dl-grid3-rwa/rwa_SSApopulation_ 2025_v1_0_gridded.tif','GHS-POP':'dl-ghs/ghs_pop_2025_rwa_window.tif'}},
      BWA:{boundaries:'dl-bwa-adm2/geoBoundaries-BWA-ADM2.geojson',census:'botswana_census_2022_districts.csv',censusKey:'name',
        rasters:{WorldPop:'worldpop-dl/bwa_pop_2025_CN_100m_R2025A_v1.tif',GRID3:'dl-grid3-bwa/bwa_SSApopulation_ 2025_v1_0_gridded.tif','GHS-POP':'dl-ghs/ghs_pop_2025_bwa_window.tif'}},
    };
    const declared={},countries={};
    for(const [code,c] of Object.entries(COUNTRIES)){
      const boundaryPath=`${files}/${c.boundaries}`,gj=JSON.parse(readFileSync(boundaryPath,'utf8'));
      const features=gj.features.map((f,i)=>({id:f.properties.shapeID??String(i),name:f.properties.shapeName,geometry:f.geometry}));
      // The study area is the districts together: its box is the window Raster input keeps.
      const area={type:'MultiPolygon',coordinates:features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)};
      const boundary=provenance.boundaries.find(b=>b.country===code);
      declared[code]={boundaries:{path:c.boundaries,url:boundary.url,bytes:boundary.bytes,sha256:digestOf(boundaryPath),licence:boundary.licence,nameField:'shapeName'},rasters:{}};
      const rows=Object.fromEntries(features.map(f=>[f.name,{}]));
      for(const [source,rel] of Object.entries(c.rasters)){
        const path=`${files}/${rel}`,bytes=readFileSync(path),blob=new Blob([bytes]),m=await inspectRaster(blob);
        const grid=await readRasterWindow(blob,m,rasterWindow(m,area,0));
        const pinned=provenance.rasters.find(r=>r.country===code&&r.url.split('/').pop().replace('%20',' ')===rel.split('/').pop());
        declared[code].rasters[source]={path:rel,bytes:bytes.length,sha256:sha256(bytes),
          url:pinned?.url??GHS_URL,...(pinned?{}:{cut:'The cells of the global file around the districts\' box, one cell out, read with rasterio from the address above and written unchanged (deflate).'}),
          window:rasterWindow(m,area,0)};
        const {value}=areaTotals(features,grid,{attribute:'population',valueUnit:'people',over:'areas',source:'raster'});
        for(const f of value.features)rows[f.name][source]={total:f.properties.population,cells:f.properties.cells,noData:f.properties.cells_no_data,outside:f.properties.cells_outside_raster};
      }
      const censusText=readFileSync(`${repo}data/${c.census}`,'utf8').trim().split(/\r?\n/).map(l=>l.split(','));
      const [head,...lines]=censusText;
      for(const l of lines)rows[l[head.indexOf(c.censusKey)]].census=Number(l[head.indexOf('population')]);
      const sources=['census',...Object.keys(c.rasters)];
      const totals=Object.fromEntries(sources.map(k=>[k,Object.values(rows).reduce((n,r)=>n+(k==='census'?r.census:r[k].total??0),0)]));
      countries[code]={districts:Object.entries(rows).map(([name,r])=>({name,...r,
        shares:Object.fromEntries(sources.map(k=>[k,(k==='census'?r.census:r[k].total??0)/totals[k]]))})),totals};
    }
    return {fixture:{
      ...base('population-districts-001','sample_raster','Sample a raster over areas: three population models totalled over Rwanda\'s and Botswana\'s census districts','src/raster-areas.ts#areaTotals; src/raster.ts#readRasterWindow'),
      source:'WorldPop Global2 R2025A (CC BY 4.0); GRID3 SSA 2025 v1.0 (CC BY 4.0); GHS-POP R2023A E2025 3 arc-seconds (European Commission JRC, CC BY 4.0); geoBoundaries ADM2 (Rwanda gbOpen CC BY 4.0, Botswana gbHumanitarian CC BY 3.0 IGO); the 2022 censuses as transcribed in example-population-models-census. The rasters are read from where they were downloaded, by digest.',
      declaredParameters:{
        window:'Each raster\'s cells meeting the box of all the districts together, no padding, as Raster input keeps them.',
        cellRule:'A cell belongs to a district when its centre is inside or on the district; counted whole, not area-weighted. No data adds nothing and is counted apart.',
        share:'A district\'s total over the sum of every district\'s total from the same source.',
        countries:declared},
      input:{},
      output:{countries},
    },files:{}};
  },
  async 'mers-korea-001'(){
    // A WHOLE EXAMPLE, END TO END (experiment 208): both MERS workflows as the example repository pins them, run here,
    // and every count and computed value they produce. The source states no licence, so the fixture carries no row of
    // it: only the commit, each file's path and digest, and Fieldwork's results. The check reads the files at the commit.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:mers-korea-2015');
    const repo=new URL('../../example-2015-mers-korea/',import.meta.url).pathname;
    const {existsSync}=await import('node:fs');
    // CI checks out some examples and not this one: said in the words the dry run names and skips.
    if(!existsSync(repo))throw new Error('example-2015-mers-korea is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const at=path=>execFileSync('git',['-C',repo,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV});
    const doc=JSON.parse(gunzipSync(at('fieldwork-project.json.gz')));
    const {validateWorkflow}=await import('../build/core.js');
    // The two workflows lab check 49 recomputes. The third, Where were the cases in hospital? (2026-11-12), maps the
    // hospitals over a study area, which needs the reasoner, and the hospitals carry no count the check reads.
    // READ AS IMPORT READS IT (2026-12-22): since 0.229 a table travels under payloads, named by dataRef.
    const {hydrateWorkflow}=await import('../build/project.js');
    const ran=[];for(const x of doc.workflows.slice(0,2)){const w=hydrateWorkflow(x.document.workflow??x.document,doc.payloads??{},true);ran.push({w,run:await executeWorkflow(validateWorkflow(w),async()=>[])});}
    const [timely,links]=ran;
    const nodeOf=(r,type,label)=>r.w.nodes.find(n=>n.type===type&&(!label||n.params.label===label));
    const rows=(r,node)=>r.run.tables[node.id].rows;
    const counts=(r,node,column)=>Object.fromEntries(rows(r,node).map(x=>[x.key[column],x.value]));
    const rules=nodeOf(timely,'apply_ruleset'),tree=links.run.outputs.find(o=>o.kind==='transmission-tree').tree;
    const relate=nodeOf(links,'relate_table'),relation=links.run.relations?.[relate.id];
    const issues=[];
    for(const {w,run} of ran)for(const r of run.receipts)
      // Written in full IRIs by some steps and with the fw: prefix by others; both are read.
      for(const line of (r.facts??'').split('\n').filter(l=>/(?:fieldwork:issueKind>|fw:issueKind) /.test(l))){
        const field=re=>line.match(re)?.[1],column=field(/issueColumn>? ("(?:[^"\\]|\\.)*")/),count=field(/affectedRecordCount>? (\d+)/);
        issues.push({workflow:w.name,step:w.nodes.find(n=>n.id===r.nodeId)?.params.label,
          kind:field(/issueKind>? (?:<urn:fieldwork:|fw:)(\w+)/),column:column?JSON.parse(column):null,
          ...(count!==undefined?{count:Number(count),of:Number(field(/consideredRecordCount>? (\d+)/))}:{})});}
    const files=['data/mers_korea_2015_linelist.csv','data/mers_korea_2015_contacts.csv'].map(path=>({path,sha256:sha256(at(path)),
      url:`${pin.rawBase}/${pin.commit}/${path}`}));
    return {fixture:{
      ...base('mers-korea-001','apply_ruleset','A whole example: MERS-CoV, South Korea, 2015, both workflows','example-2015-mers-korea at its pinned commit'),
      source:`example-2015-mers-korea at ${pin.commit}: the line list and contacts of mers_korea_2015 in the R package outbreaks (Cauchemez et al.). No licence stated, so not redistributed: read from the repository at this commit and checked by digest.`,
      declaredParameters:{
        timeliness:{ruleset:`${rules.params.ruleset.id} ${rules.params.ruleset.version}`,bindings:rules.params.bindings,targets:rules.params.parameters,
          days:'whole days from the earlier date to the later; negative where the later date comes first',
          verdict:'Met where the days are at most the target, Not met where more, No verdict where either date is missing',
          response:'No response date is bound, so every case has No verdict for response'},
        groups:{detected:'cases counted by detected_within_target',notified:'cases counted by notified_within_target',
          sources:'contact links counted by from',settings:'contact links counted by exposure'},
        relate:{on:relate.params.on,rightOn:relate.params.rightOn,bring:relate.params.bring,several:relate.params.several,
          unmatched:relate.params.unmatched?.label,normalisation:relate.params.normalisation},
        tree:{columns:tree.columns,chain:'A case naming no infector, or one the table does not hold, starts a chain; a case with several sources sits under the first listed.'},
      },
      input:{files,note:'No rows: the check reads each file at the commit and verifies its digest first.'},
      output:{
        cases:rows(timely,nodeOf(timely,'table_output','Each case’s intervals and verdicts')).map(x=>({id:x.key.id,
          days_to_detect:x.key.days_to_detect===''?null:Number(x.key.days_to_detect),days_to_notify:x.key.days_to_notify===''?null:Number(x.key.days_to_notify),
          detected_within_target:x.key.detected_within_target,notified_within_target:x.key.notified_within_target,responded_within_target:x.key.responded_within_target})),
        detected:counts(timely,nodeOf(timely,'group_table','Detected within 7 days of onset'),'detected_within_target'),
        notified:counts(timely,nodeOf(timely,'group_table','Reported within 1 day of diagnosis'),'notified_within_target'),
        sources:counts(links,nodeOf(links,'group_table','Cases each source infected'),'from'),
        settings:counts(links,nodeOf(links,'group_table','Where exposure happened'),'exposure'),
        related:{rows:rows(links,relate).map(x=>({id:x.key.id,from:x.key.from})),summary:relation??null},
        tree:{counts:tree.counts,chains:tree.chains},
        dataIssues:issues,
      },
    },files:{}};
  },
  async 'mers-epi-001'(){
    // THE MERS EXAMPLE'S EPIDEMIOLOGY (2026-11-14; the practitioner: "For MERS if there are any more epi computations
    // that can be included let's do that"): its workflows 6 to 8 as the example repository pins them, run here. As
    // mers-korea-001, the fixture carries no row of the data: only the commit, each file's digest, and Fieldwork's results.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:mers-korea-2015');
    const repo=new URL('../../example-2015-mers-korea/',import.meta.url).pathname;
    const {existsSync}=await import('node:fs');
    if(!existsSync(repo))throw new Error('example-2015-mers-korea is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const at=path=>execFileSync('git',['-C',repo,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV});
    const doc=JSON.parse(gunzipSync(at('fieldwork-project.json.gz')));
    const {validateWorkflow}=await import('../build/core.js');
    const {hydrateWorkflow}=await import('../build/project.js');
    const named=name=>{const x=doc.workflows.find(x=>(x.document.workflow??x.document).name===name);if(!x)throw new Error(`The example has no workflow "${name}".`);return hydrateWorkflow(x.document.workflow??x.document,doc.payloads??{},true);};
    const runOf=async name=>{const w=named(name);return {w,run:await executeWorkflow(validateWorkflow(w),async()=>[])};};
    const [deadly,long,spread]=[await runOf('How deadly was it, and for whom?'),
      await runOf('How long from exposure to onset, and from onset to death?'),await runOf('Who spread it, and how fast?')];
    const step=(r,type,label)=>{const n=r.w.nodes.find(n=>n.type===type&&n.params.label===label);if(!n)throw new Error(`No ${type} "${label}".`);return n;};
    const rowsOfStep=(r,n)=>r.run.tables[n.id].rows.map(x=>({...x.key,value:x.value}));
    const groupOf=(r,label)=>{const n=step(r,'group_table',label);return {params:{by:n.params.by,aggregate:n.params.aggregate??'sum',
      ...(n.params.total?{total:n.params.total}:{}),...(n.params.excludeMissing?{excludeMissing:true}:{}),...(n.params.share?{share:n.params.share}:{})},
      valueField:r.run.tables[n.id].valueField,rows:rowsOfStep(r,n)};};
    const rules=step(long,'apply_ruleset','Days from exposure to onset, and onset to death');
    const tbt=deadly.run.outputs.find(o=>o.twoByTwo)?.twoByTwo;
    const files=['data/mers_korea_2015_linelist.csv','data/mers_korea_2015_contacts.csv'].map(path=>({path,sha256:sha256(at(path)),
      url:`${pin.rawBase}/${pin.commit}/${path}`}));
    return {fixture:{
      ...base('mers-epi-001','group_table','The MERS example\'s epidemiology: deaths by age class and sex, days from exposure to onset, secondary cases and the serial interval','example-2015-mers-korea at its pinned commit'),
      source:`example-2015-mers-korea at ${pin.commit}: the line list and contacts of mers_korea_2015 in the R package outbreaks (Cauchemez et al.). No licence stated, so not redistributed: read from the repository at this commit and checked by digest.`,
      declaredParameters:{
        imports:{lineList:{value:'age',keys:['id','age_class','sex','outcome']},dates:{value:'age',keys:['id','dt_onset','dt_end_exp','outcome','dt_death']},
          links:{value:'diff_dt_onset',keys:['from','to','exposure']}},
        computed:{columns:rules.params.authored?.rules?.flatMap(r=>r.then.map(t=>t.column)).filter(Boolean)??['incubation_days','onset_to_death_days'],
          days:'whole days, the later date minus the earlier; empty where either date is empty'},
        median:'the middle value of those present, or the mean of the middle two',
        share:'the group\'s count / its stratum\'s total * 1000, rounded half up, / 10',
        twoByTwo:tbt?.request,
      },
      input:{files,note:'No rows: the check reads each file at the commit and verifies its digest first.'},
      output:{
        byAgeClass:groupOf(deadly,'Died or survived, by age class'),
        bySex:groupOf(deadly,'Died or survived, by sex'),
        twoByTwo:{cells:tbt.cells,estimates:tbt.estimates.map(e=>({name:e.name,method:e.method,level:e.level,value:e.value,lower:e.lower,upper:e.upper}))},
        computedDays:rowsOfStep(long,rules).map(x=>({id:x.id,incubation_days:x.incubation_days,onset_to_death_days:x.onset_to_death_days})),
        medianIncubation:groupOf(long,'Median days from exposure to onset, by outcome'),
        byIncubation:groupOf(long,'Cases by days from exposure to onset'),
        perSource:groupOf(spread,'Secondary cases per source'),
        serialInterval:groupOf(spread,'Median days between onsets, by setting'),
      },
    },files:{}};
  },
  async 'tree-hagelloch-001'(){
    // THE TRANSMISSION TREE (experiment 200, step 5), as Chart computes it: each case's chain, generation and row.
    const cases=JSON.parse(await readFile(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));
    const t=pointsAsTable(cases);
    const columns={id:'case_ID',parent:'infector',date:'date_of_prodrome'};
    const tree=transmissionTree(t,columns);
    return {fixture:{
      ...base('tree-hagelloch-001','chart_output','Chart, transmission tree: who infected whom, Hagelloch 1861','src/transmission-tree.ts#transmissionTree'),
      source:'Measles in Hagelloch, 1861 (Pfeilsticker 1863; Oesterle 1992), as measles_hagelloch_1861 in the R package outbreaks 1.9.0; the copy built into Fieldwork as examples/hagelloch-1861',
      declaredParameters:{columns,
        chain:'A case naming no infector, or one the table does not hold, starts a chain; every other case belongs to its infector\'s chain.',
        generation:'1 for a case that starts a chain; one more than its infector\'s otherwise.',
        order:'Rows follow the chains: chains by their first case\'s date, then row order; within a chain depth first, each case\'s children by date, then row order.'},
      input:{cases:t.rows.map(r=>({case_ID:r.key.case_ID,infector:r.key.infector??'',date_of_prodrome:r.key.date_of_prodrome??''}))},
      output:{counts:tree.counts,chains:tree.chains,
        cases:tree.cases.map(c=>({case_ID:c.id,chain:c.chain,generation:c.generation+1,row:c.row}))},
    },files:{}};
  },
  async 'georef-001'(){
    // PLACING A MAP IMAGE FROM MATCHED POINTS (experiment 201): South London's four recorded points, and a turned set,
    // each fitted affine through Fieldwork's own code, with the coefficients and the residuals it reports.
    const g=JSON.parse(await readFile(new URL('../../example-1855-cholera-south-london/geo/map2-georeference.json',import.meta.url),'utf8'));
    const london=g.controlPoints.map(c=>({id:c.feature,pixel:[c.pixel.x,c.pixel.y],lonlat:[c.wgs84.lon,c.wgs84.lat]}));
    const t=20*Math.PI/180,k=1e-5,at=(x,y)=>[9.0605+k*(Math.cos(t)*x+Math.sin(t)*y),48.5431+k*0.66*(Math.sin(t)*x-Math.cos(t)*y)];
    const turned=[['Church',40,30],['Mill',360,40],['Bridge',350,270],['Well',60,260],['Crossroads',200,150]]
      .map(([id,x,y],i)=>{const [lon,lat]=at(x,y);return {id,pixel:[x,y],lonlat:[lon+(i===4?0.0008:0),lat]};});
    const sets=[['south-london-map2',london],['turned-with-one-bad-pair',turned]];
    return {fixture:{
      ...base('georef-001','map_image_input','Map image placed by matched points, affine, least squares','src/georeference.ts#fitPlacement'),
      source:'South London: example-1855-cholera-south-london geo/map2-georeference.json, four control points recorded by hand. Turned: a synthetic set, 20 degrees, one pair 60 m off on purpose.',
      declaredParameters:{model:'affine',pixel:'continuous, (0,0) at the top-left corner of the image',
        coefficients:'lon = a x + b y + c, lat = d x + e y + f, least squares in degrees',
        residuals:'metres east and north, where the fit puts the point minus where it is, 111320 cos(lat) and 110570 m a degree'},
      input:{sets:sets.map(([name,points])=>({name,points}))},
      output:{sets:sets.map(([name,points])=>{const f=fitPlacement(points,'affine');return {name,coefficients:f.coefficients,
        residuals:f.residuals,rmsM:f.rmsM};})},
    },files:{}};
  },
  async 'qr-links-001'(){
    // THE QR CODES IN A WORKED EXAMPLE'S WRITE-UP (experiment 203): every address Fieldwork would print for the catalog's
    // examples and its built-in ones, and the code it draws for each, as rows of 1 (dark) and 0.
    const catalog=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples;
    const builtIn=[{id:'hagelloch-1861',name:'Measles in Hagelloch, 1861',workflows:['hagelloch']},
      {id:'cholera-london-1854',name:'1854 Cholera Outbreak in London',workflows:['snow-voronoi']}];
    const links=[...catalog.map(catalogLinks),...builtIn.map(p=>builtInLinks(p,p.workflows[0])).filter(Boolean)];
    const addresses=[...new Set(links.flatMap(l=>[l.app,l.files]))];
    return {fixture:{
      // NOT A WIDGET: the write-up's own block. The operation names the module and the application's version.
      schema:'fieldwork/validation-fixture/1',fixtureId:'qr-links-001',exportedAt:new Date().toISOString(),
      application:{name:'Fieldwork',version},
      operation:{component:'example-links',release:version,label:'The QR codes a worked example\'s write-up prints',implementation:'src/qr.ts#qrMatrix'},
      source:'widgets/examples.json, the catalog of worked examples, and the built-in examples of src/project.ts',
      declaredParameters:{encoder:'qrcode-generator 2.0.4 (MIT)',errorCorrection:'M',mode:'Byte',version:'the smallest that holds the address',quietZone:4},
      input:{addresses},
      output:{codes:addresses.map(text=>({text,rows:qrMatrix(text).map(r=>r.map(d=>d?'1':'0').join(''))}))},
    },files:{}};
  },
  async 'qr-mark-001'(){
    // THE CODES WITH FIELDWORK'S MARK IN THE MIDDLE (2026-11-14): drawn at error correction H with the middle cleared. The
    // rows are the modules as drawn, the cleared ones light; `mark` is where the mark sits, so the check can also decode
    // them with that patch dark, as a camera may read a dark green mark.
    const catalog=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples;
    const builtIn=[{id:'hagelloch-1861',name:'Measles in Hagelloch, 1861',workflows:['hagelloch']},
      {id:'cholera-london-1854',name:'1854 Cholera Outbreak in London',workflows:['snow-voronoi']}];
    const links=[...catalog.map(catalogLinks),...builtIn.map(p=>builtInLinks(p,p.workflows[0])).filter(Boolean)];
    const addresses=[...new Set(links.flatMap(l=>[l.app,l.files]))];
    return {fixture:{
      schema:'fieldwork/validation-fixture/1',fixtureId:'qr-mark-001',exportedAt:new Date().toISOString(),
      application:{name:'Fieldwork',version},
      operation:{component:'example-links',release:version,label:'The QR codes a worked example\'s write-up prints, with Fieldwork\'s mark',implementation:'src/qr.ts#qrDrawn'},
      source:'widgets/examples.json, the catalog of worked examples, and the built-in examples of src/project.ts',
      declaredParameters:{encoder:'qrcode-generator 2.0.4 (MIT)',errorCorrection:'H',mode:'Byte',version:'the smallest that holds the address',quietZone:4,
        mark:'an odd number of modules near a fifth of the side, centred, with one module cleared around it'},
      input:{addresses},
      output:{codes:addresses.map(text=>{const d=qrDrawn(text,true);return {text,rows:d.rows.map(r=>r.map(x=>x?'1':'0').join('')),mark:d.mark};})},
    },files:{}};
  },
  async 'detect-unusual-counts-001'(){
    // DETECT UNUSUAL COUNTS (experiment 228), its methods run through Fieldwork's own `detect` on four series: the 40
    // made-up days, the syndromic example's gastrointestinal days, three seasonal years, and a sparse series.
    const {detect,DETECT_DEFAULTS}=await import('../build/aberration.js');
    // The 40 made-up days are read from the unit test's fixture; only their counts cross to the lab.
    const fortyDays=JSON.parse(await readFile(new URL('../tests/fixtures/aberration-r-surveillance.json',import.meta.url),'utf8'));
    const day=(start,i)=>new Date(Date.parse(start)+i*864e5).toISOString().slice(0,10);
    // The syndromic example at the commit Fieldwork pins, beside this repository: each visit's date and generated syndrome.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
      .find(e=>e.repository.endsWith('example-2026-syndromic-surveillance'));
    const at=path=>{try{return readFileSync(new URL(`../../example-2026-syndromic-surveillance/${path}`,import.meta.url));}
      catch{throw new Error(`example-2026-syndromic-surveillance/${path} is not on this machine beside this repository.`);}};
    const csv=path=>at(path).toString('utf8').trim().split('\n').slice(1).map(line=>line.split(','));
    const syndrome=new Map(csv('data/truth.csv').map(([id,s])=>[id,s]));
    const gi=new Map();for(const [id,date] of csv('data/visits.csv'))if(syndrome.get(id)==='gastrointestinal')gi.set(date,(gi.get(date)??0)+1);
    const giDays=Array.from({length:175},(_,i)=>day('2026-01-05',i));
    // MADE UP, from a stated generator so the lab can see how: a linear congruential stream and Knuth's Poisson draw.
    const stream=seed=>{let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/2**32;};};
    const poisson=(u,mean)=>{const L=Math.exp(-mean);let k=0,p=1;do{k++;p*=u();}while(p>L);return k-1;};
    const u1=stream(20261121);
    const seasonal=Array.from({length:156},(_,w)=>poisson(u1,20+15*Math.cos(2*Math.PI*(w-2)/52)));
    const u2=stream(53);
    const sparse=Array.from({length:120},(_,d)=>poisson(u2,d>=80&&d<86?3:0.15));
    const runs=(counts,list)=>list.map(([settings,label])=>{
      try{return {...(label?{label}:{}),settings,rows:detect(counts,settings).map(({index,...row})=>(void index,row))};}
      catch(error){return {...(label?{label}:{}),settings,refused:error.message};}
    });
    const methods=['ears-c1','ears-c2','ears-c3','cusum','ewma'].map(method=>[{method}]);
    const series=[
      {id:'made-up-40',description:'40 made-up days, five of excess (days 25 to 29): the series Fieldwork\'s unit test holds to R.',
        periods:Array.from({length:40},(_,i)=>day('2026-10-01',i)),counts:fortyDays.series,runs:runs(fortyDays.series,methods)},
      {id:'syndromic-gi-2026',description:'Gastrointestinal visits per day in the syndromic worked example, by the syndrome each visit was generated as; a seeded outbreak 13 to 22 April.',
        source:{repository:pin.repository,commit:pin.commit,files:['data/visits.csv','data/truth.csv'].map(path=>({path,sha256:sha256(at(path))}))},
        periods:giDays,counts:giDays.map(d=>gi.get(d)??0),
        runs:runs(giDays.map(d=>gi.get(d)??0),[...methods,
          [{method:'cusum',baselinePeriods:28,reset:true},'as the example runs it'],[{method:'ewma',baselinePeriods:28},'the first four weeks as baseline']])},
      {id:'seasonal-weekly',description:'Three made-up years of weekly counts, Poisson about 20 + 15 cos(2 pi (week - 2)/52): a winter peak each year.',
        generator:'Linear congruential stream (1664525, 1013904223, mod 2^32), seed 20261121; Knuth\'s Poisson draw.',
        periods:Array.from({length:156},(_,w)=>`week ${w+1}`),counts:seasonal,
        runs:runs(seasonal,[[{method:'ears-c1'}],[{method:'ears-c2'}],[{method:'ears-c3'}],
          [{method:'cusum',baselinePeriods:52},'the first year as baseline'],[{method:'ewma',baselinePeriods:52},'the first year as baseline']])},
      {id:'sparse-daily',description:'A made-up rare condition, about 0.15 a day, with six days at 3 (days 81 to 86).',
        generator:'The same stream, seed 53.',
        periods:Array.from({length:120},(_,i)=>day('2026-01-01',i)),counts:sparse,
        runs:runs(sparse,[...methods,[{method:'cusum',baselinePeriods:28},'four weeks of baseline'],[{method:'ewma',baselinePeriods:28},'four weeks of baseline']])},
    ];
    return {fixture:{
      ...base('detect-unusual-counts-001','detect_unusual_counts','Detect unusual counts: EARS C1, C2, C3, CUSUM and EWMA on four series','src/aberration.ts#detect'),
      declaredParameters:{defaults:DETECT_DEFAULTS,
        ears:'C1: the mean and sample standard deviation (n - 1) of the 7 periods before; C2 and C3: of the 7 ending 3 before. Threshold mean + z(1 - alpha) x max(sd, least sd); statistic (x - mean)/sd; a period signals above the threshold. A baseline that does not vary: no statistic, threshold its mean, a count above it signals.',
        c3:'Over the period and the 2 before, the sum of max(0, C2 statistic - 1), the current period counted (Hutwagner 2003); signals above z(1 - 0.025). Threshold: the count that brings C3 to z, 0 when the 2 before already pass z. No value where any of the three has no statistic.',
        cusum:'m the mean of the first baselinePeriods; S = max(0, S + (x - m)/sqrt(m) - k) from the first period after; signals where S >= h; threshold the least whole count reaching h from the S before; with reset, S starts again at 0 after a signal. Refused where m is 0.',
        ewma:'m and sigma (n - 1) of the first baselinePeriods; Z from m, Z = lambda x + (1 - lambda) Z; limit m + L sigma sqrt(lambda/(2 - lambda) (1 - (1 - lambda)^(2i))), i from 1 at the first period watched; signals above the limit. Refused where sigma is 0.',
        normalQuantile:'Wichura\'s AS 241 (Applied Statistics, 1988), in the Rust kernel (kernel/src/surveillance.rs) since 2026-12-02; before, an approximation refined against erfc, good to about 1e-7.'},
      series,
    },files:{}};
  },
  async 'scan-hagelloch-001'(){
    // THE SPACE-TIME SCAN (experiment 200, Detect), as Fieldwork computes it on Hagelloch's shipped workflow: by day of
    // prodrome, SaTScan's default limits, 999 shuffles, seed 20261110.
    const cases=JSON.parse(await readFile(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));
    const settings={dateField:'date_of_prodrome',unit:'day',maxCaseShare:0.5,maxTimeShare:0.5,replications:999,seed:20261110,report:10};
    const r=spaceTimeScan(cases,settings);
    return {fixture:{
      ...base('scan-hagelloch-001','space_time_scan','Space-time scan: Hagelloch 1861 by day of prodrome','src/space-time-scan.ts#spaceTimeScan'),
      source:'Measles in Hagelloch, 1861 (Pfeilsticker 1863; Oesterle 1992), as measles_hagelloch_1861 in the R package outbreaks 1.9.0; the copy built into Fieldwork as examples/hagelloch-1861, with this project\'s georeference',
      declaredParameters:{...settings,
        model:'Retrospective space-time permutation (Kulldorff and others, 2005), scanning for high.',
        circles:'Around each place, places joined in order of distance, places at the same distance together, while the circle holds at most maxCaseShare of all cases. Each distinct set of places once.',
        tieKm:1e-4,
        distanceRule:'The geodesic on the WGS84 ellipsoid between places, in km (since 2026-12-02; a haversine on a 6371.0088 km sphere before).',
        runs:'Consecutive days, at most floor(maxTimeShare x days in the study period) long.',
        expected:'The circle\'s cases over the period times the run\'s cases everywhere, over all cases.',
        score:'c ln(c/e) + (n-c) ln((n-c)/(n-e)) where c > e, else 0.',
        secondary:'In order of score, each circle\'s best run, kept only where it shares no place with one kept before.',
        pValue:'(1 + shuffles whose highest score anywhere is at least this one) / (1 + shuffles); dates shuffled across the fixed cases.'},
      input:{cases:cases.features.map(f=>({id:String(f.id),date:f.properties.date_of_prodrome??'',
        lon:f.geometry?.coordinates?.[0]??null,lat:f.geometry?.coordinates?.[1]??null}))},
      replay:{model:'Prospective: each day, the scan on the cases with a date up to that day, the study period from the first case, scoring only runs ending that day; at least 4 cases at 2 places over 2 days, or the day is skipped.'},
      output:{replay:(()=>{const p=spaceTimeReplay(cases,settings);return {firstAt:p.firstAt,days:p.days.map(d=>({day:d.day,cases:d.cases,skipped:!!d.skipped,
          ...(d.cluster?{cluster:{start:d.cluster.start,end:d.cluster.end,places:d.cluster.places,observed:d.cluster.observed,expected:d.cluster.expected,llr:d.cluster.llr,pValue:d.cluster.pValue}}:{})}))};})(),
        totals:r.totals,excluded:r.excluded,period:r.period,longestRunUnits:r.longestRunUnits,
        clusters:r.clusters.map(c=>({rank:c.rank,start:c.start,end:c.end,places:c.places,radiusKm:c.radiusKm,caseIds:c.caseIds,
          observed:c.observed,expected:c.expected,llr:c.llr,pValue:c.pValue,exceedances:c.exceedances}))},
    },files:{}};
  },
  async 'links-hagelloch-001'(){
    // LINES BETWEEN RECORDS ON MAP (experiment 200, step 4), as Map computes them: a line to the record named in
    // infector, found by case_ID, and every record counted under one outcome.
    const cases=JSON.parse(await readFile(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));
    const area={boundary:{type:'Polygon',coordinates:[[[9.0097,48.5401],[9.0140,48.5401],[9.0140,48.5429],[9.0097,48.5429],[9.0097,48.5401]]]},
      areaId:'urn:fieldwork:area:hagelloch',geometryId:'urn:fieldwork:area:hagelloch:geometry',label:'Hagelloch, 1861'};
    const setting={column:'infector',matches:'case_ID'};
    const {value}=mapOutput({id:'links-map',type:'map_output',params:{label:'Who infected whom, on the map',linkField:{cases:setting}}},
      {area,points:{sourceNodeId:'cases',label:'Cases',...cases}},'fixture');
    const idOf=new Map(value.rows.map(r=>[r.id,String(r.attributes.case_ID)]));
    const {column,matches,...counts}=value.linkCounts.cases;
    return {fixture:{
      ...base('links-hagelloch-001','map_output','Map, lines between records: who infected whom, Hagelloch 1861','src/map-links.ts#mapLinks'),
      source:'Measles in Hagelloch, 1861 (Pfeilsticker 1863; Oesterle 1992), as measles_hagelloch_1861 in the R package outbreaks 1.9.0; the copy built into Fieldwork as examples/hagelloch-1861, with this project\'s georeference',
      declaredParameters:{setting,
        line:'From the record whose case_ID the infector column names, to the record naming it.',
        outcomes:'Each record is one of: drawn; at the same place as the record it names; naming nothing; naming a case_ID the layer does not hold; naming itself; naming a case_ID more than one record holds; with an end that has no location.'},
      input:{cases:cases.features.map(f=>({case_ID:f.properties.case_ID,infector:f.properties.infector??'',
        lon:f.geometry?.coordinates?.[0]??null,lat:f.geometry?.coordinates?.[1]??null}))},
      output:{counts,links:value.links.map(l=>({from:idOf.get(l.from),to:idOf.get(l.to)}))},
    },files:{}};
  },
  async 'chains-hagelloch-001'(){
    // WHO INFECTED WHOM, HAGELLOCH 1861 (experiment 200, steps 1 to 3), through Fieldwork's own functions as the canvas
    // runs them: the cases related to themselves on infector for the infector's prodrome date, the serial interval as one
    // date minus the other, and the cases counted by infector and related back on case_ID, the unmatched kept as 0.
    const cases=JSON.parse(await readFile(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));
    const t=pointsAsTable(cases);
    const selfRequest={on:'infector',rightOn:'case_ID',bring:'date_of_prodrome',bringAs:'infector_prodrome',normalisation:'exact'};
    const rel=relateTable(t,t,{...selfRequest,unmatched:{decision:'keep',label:'no infector recorded',signature:relateShape(t,t,selfRequest).signature}}).table;
    const fields=[{attribute:'date_of_prodrome',predicate:'fwa:prodrome',kind:'date'},{attribute:'infector_prodrome',predicate:'fwa:infectorProdrome',kind:'date'}];
    const rules=[{any:[{all:[]}],then:[{predicate:'fwa:serial',column:'serial_interval_days',
      compute:{left:{field:'fwa:prodrome'},operator:'minus',right:{field:'fwa:infectorProdrome'}}}]}];
    const serial=evaluatedTable(rel,evaluateAuthored(authoredSubjects(rel),fields,rules));
    const counts=groupTable(t,{by:['infector'],aggregate:'count'}).table;
    const countRequest={on:'case_ID',rightOn:'infector',bring:'rows',bringAs:'secondary_cases',normalisation:'exact'};
    const secondary=relateTable(t,counts,{...countRequest,unmatched:{decision:'keep',label:'0',signature:relateShape(t,counts,countRequest).signature}}).table;
    const secondaryOf=new Map(secondary.rows.map(r=>[r.key.case_ID,Number(r.key.secondary_cases)]));
    const out=serial.rows.map(r=>({case_ID:r.key.case_ID,
      serialIntervalDays:r.key.serial_interval_days===''||r.key.serial_interval_days===undefined?null:Number(r.key.serial_interval_days),
      secondaryCases:secondaryOf.get(r.key.case_ID)??null}));
    return {fixture:{
      ...base('chains-hagelloch-001','relate_table','Relate, rules and a count: serial intervals and secondary cases, Hagelloch 1861','src/relate-table.ts#relateTable; src/rule-evaluation.ts#evaluateAuthored; src/group-table.ts#groupTable'),
      source:'Measles in Hagelloch, 1861 (Pfeilsticker 1863; Oesterle 1992), as measles_hagelloch_1861 in the R package outbreaks 1.9.0; the copy built into Fieldwork as examples/hagelloch-1861',
      declaredParameters:{
        serialInterval:'For each case whose infector is a case_ID: date_of_prodrome minus the infector\'s date_of_prodrome, in whole days. A case with no infector recorded has none.',
        secondaryCases:'For each case: the number of cases whose infector is its case_ID. A case nobody names is 0, declared by the practitioner.'},
      input:{cases:t.rows.map(r=>({case_ID:r.key.case_ID,infector:r.key.infector??'',date_of_prodrome:r.key.date_of_prodrome??''}))},
      output:{cases:out},
    },files:{}};
  },
  'lag-models-brazil-001'(){
    // ONE REGRESSION, ONE MODEL PER LAG (experiment 185). check 37's two municipalities and weeks, the temperature and the
    // rain each brought at four shifts by one Relate, and one Regression fitting a model per temperature column, each
    // adjusted for the rain at its own shift and fitted on its own rows. The lab builds the lagged columns itself with a
    // pandas merge on the shifted date, and fits each lag with statsmodels on that lag's complete rows.
    const csv=new URL('../../example-2024-brazil-dengue/data/dengue-rj-2010-2025.csv',import.meta.url);
    let text;
    try{text=readFileSync(csv,'utf8');}
    catch{throw new Error('example-2024-brazil-dengue is not on this machine beside this repository, so this fixture cannot be rebuilt here.');}
    const t=parseCSV(text,250_000,40_000_000);const h=t.headers.map(x=>x.trim());
    const PLACES=['Angra dos Reis','Petrópolis'];
    const EDGES=['2010-12-26','2011-12-25','2012-12-30','2013-12-29','2015-01-04','2016-12-25','2018-12-30','2019-12-29','2020-12-27','2021-12-26','2022-12-25','2024-12-29'];
    const COLUMNS=['municipio','anio','mes','data_iniSE','casos','tempmed','precip_total_semana'];
    const rows=t.rows.map(v=>Object.fromEntries(h.map((x,i)=>[x,v[i]??''])))
      .filter(r=>PLACES.includes(r.municipio)&&!EDGES.includes(r.data_iniSE))
      .map(r=>Object.fromEntries(COLUMNS.map(c=>[c,r[c]])));
    const SHIFTS=[0,-14,-28,14];
    const table=(keys,value)=>({kind:'data-table',keys,valueField:value,rowCount:rows.length,missingValueCount:0,
      rows:rows.map(r=>({key:Object.fromEntries(keys.map(k=>[k,r[k]])),value:r[value]===''?null:Number(r[value])}))});
    const cases=table(['municipio','anio','mes','data_iniSE'],'casos');
    const within={date:'data_iniSE',start:'data_iniSE',end:'data_iniSE'};
    const temps=relateAtShifts(cases,table(['municipio','data_iniSE'],'tempmed'),{on:'municipio',bring:'tempmed',within},SHIFTS);
    const both=relateAtShifts(temps.table,table(['municipio','data_iniSE'],'precip_total_semana'),
      {on:'municipio',bring:'precip_total_semana',within},SHIFTS);
    const exposures=temps.columns.map(c=>c.column),rains=both.columns.map(c=>c.column);
    const params={family:'poisson',outcome:'casos',exposure:{column:exposures[0],as:'numeric'},exposureColumns:exposures,
      adjust:[{column:rains[0],as:'numeric',perModel:rains}],strata:['municipio','anio','mes'],errors:'overdispersed'};
    const models=fitEachExposure(rowsOf(both.table),params,both.table.columnShifts);
    const out=regressionsTable(models);
    return {fixture:{
      ...base('lag-models-brazil-001','regression','Regression','src/regression.ts#fitEachExposure'),
      alsoExercises:[{widget:'urn:fieldwork:widget:relate_table',release:widgetOf('relate_table').currentVersion,
        implementation:'src/relate-table.ts#relateAtShifts'}],
      source:'Sánchez-Marqués and Sánchez, DATASET_MULTIMODAL_V8, Zenodo doi:10.5281/zenodo.22029053, CC BY 4.0, as extracted to example-2024-brazil-dengue/data/dengue-rj-2010-2025.csv. tempmed is InfoDengue\'s weekly mean air temperature; precip_total_semana is CHIRPS at one grid cell.',
      declaredParameters:{shifts:SHIFTS,relate:{on:'municipio',within,bring:['tempmed','precip_total_semana']},params,
        places:PLACES,leftOutWeeks:EDGES,
        semantics:'For each shift d in days, each week takes the tempmed and the precip_total_semana of the same municipality\'s week whose data_iniSE is its own data_iniSE plus d, or nothing when there is none. One Poisson model per shift: casos on tempmed at d, adjusted for precip_total_semana at the same d, one stratum per municipio x anio x mes, a stratum with no events dropped, fitted on the rows with every one of that model\'s columns present. Overdispersed: the Pearson chi-square over the residual degrees of freedom.',
        equivalentTo:"pandas: left.merge(right with data_iniSE moved back by d days, on municipio and data_iniSE, how='left'); statsmodels: sm.GLM(casos, [tempmed_d, precip_d, stratum indicators], family=Poisson()).fit(scale='X2') per d, over that d's complete rows."},
      input:{csvSha256:sha256(readFileSync(csv)),columns:COLUMNS,rowCount:rows.length,rows},
      output:{tableKeys:out.keys,
        models:models.map((m,k)=>({column:m.column,shiftDays:m.shiftDays,rain:rains[k],rows:m.result.rows,strata:m.result.strata,
          dispersion:m.result.dispersion,estimates:m.result.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se}))}))},
      note:'Recompute from input.rows: the lagged columns by a merge on the shifted date, then each shift\'s model on its own complete rows. A model fitted on the rows complete for every shift would be a different analysis.'
    },files:{}};
  },
  'lag-response-brazil-001'(){
    // FIVE REGRESSIONS STACKED AND DRAWN (experiment 181). The estimates are the five Brazil lag models as played back
    // live in experiment 180, with one month term each so the selection has something to drop. The lab rebuilds the
    // stack with pandas.concat and the points with a pivot, and checks the scale and the line from the declaration.
    const LIVE=[[0,0.993,0.983,1.004],[2,0.979,0.969,0.989],[4,0.963,0.954,0.973],[6,1.007,0.997,1.017],[8,1.063,1.053,1.073]];
    const tables=LIVE.map(([,ratio,lower,upper])=>regressionTable({family:'poisson',measure:'rate ratio',level:95,
      estimates:[{term:'LST_Day_1km',column:'LST_Day_1km',ratio,lower,upper,p:0.01},
        {term:'mes[2]',column:'mes',level:'2',ratio:1.5,lower:1.4,upper:1.6,p:0.001}]}));
    const appendParams={nameSource:true,sourceColumn:'lag',labels:LIVE.map(([lag])=>String(lag)),labelsAreNumbers:{unit:'weeks before'}};
    const stacked=appendTables(tables,appendParams).table;
    const kept=selectRows(stacked,'term',['LST_Day_1km']).table;
    const chartParams={label:'Rate ratio per °C at each lag'};
    const chart=tableChart(kept,'lag');
    const spec=chartVegaSpec(chart,chartParams);
    const point=spec.layer.at(-1),line=spec.layer.length===3?spec.layer[0]:null;
    return {fixture:{
      ...base('lag-response-brazil-001','chart_output','Chart','src/chart-output.ts#tableChart; src/chart-vega.ts#chartVegaSpec'),
      alsoExercises:[{widget:widgetOf('append_rows').id,release:widgetOf('append_rows').currentVersion,implementation:'src/append-rows.ts#appendTables'},
        {widget:widgetOf('select_rows').id,release:widgetOf('select_rows').currentVersion,implementation:'src/select-rows.ts#selectRows'}],
      source:'The five Brazil lag models of Fieldwork experiment 180, as Regression reported them in the live playback of 2026-11-06, each with one month term added.',
      declaredParameters:{append:appendParams,select:{keyColumn:'term',values:['LST_Day_1km']},chart:{keyColumn:'lag',...chartParams},
        semantics:'Stack the tables in port order, each row labelled with its table\'s label in `lag`, declared a number in weeks. Keep the exposure term. At each lag draw the row whose statistic is the interval\'s estimate as a point, from its lower to its upper as a whisker. A ratio is drawn on a log scale whose domain holds every limit and 1, with a line at 1.',
        equivalentTo:"pandas: pd.concat(frames, keys=labels, names=['lag']).reset_index(level='lag'); lag as a number; df[df.term == 'LST_Day_1km'].pivot(index='lag', columns='statistic', values='value')"},
      input:{interval:tables[0].interval,
        tables:tables.map(t=>({keys:t.keys,valueField:t.valueField,rows:t.rows.map(r=>({key:r.key,value:r.value}))}))},
      output:{stacked:{keys:stacked.keys,numericKeys:stacked.numericKeys,rowCount:stacked.rowCount,
          rows:stacked.rows.map(r=>({key:r.key,value:r.value}))},
        points:point.data.values.map(v=>({at:v.at,estimate:v.estimate,lower:v.lower,upper:v.upper})),
        xType:point.encoding.x.type,yScale:point.encoding.y.scale.type,yDomain:point.encoding.y.scale.domain,
        referenceLine:line?line.data.values[0].one:null},
      note:'Rebuild the stack from `input.tables` and the labels, keep the exposure term, pivot the statistics, and compare each point and the scale.'
    },files:{}};
  },
  'select-range-london-001'(){
    // A RANGE IS "BETWEEN", and pandas has one: `Series.between(left, right, inclusive='both')`. The
    // table is London's daily deaths 2002 to 2006 as the Stata reader reads it, so the dates are the
    // dates `%td` declares. Ozone is a key here so a range of NUMBERS is checked too, where 9 must
    // come before 10 -- the case a text comparison gets wrong.
    const dta=new URL('../../example-2002-london-ozone/data/londondataset2002_2006.dta',import.meta.url);
    const read=readStata(readFileSync(dta));
    const at=name=>read.headers.indexOf(name);
    const table={kind:'data-table',keys:['date','ozone'],valueField:'numdeaths',
      rows:read.rows.map(row=>({key:{date:row[at('date')],ozone:row[at('ozone')]},value:Number(row[at('numdeaths')])})),
      rowCount:read.rows.length,missingValueCount:0};
    // 4. One ozone cell emptied, inside the range: a row with no value is outside every range.
    const target=table.rows.find(row=>Number(row.key.ozone)>=60&&Number(row.key.ozone)<=90);
    const holed={...table,rows:table.rows.map(row=>row===target?{...row,key:{...row.key,ozone:''}}:row)};
    const requests=[
      {note:'The August 2003 heatwave: a range of dates, both ends kept',keyColumn:'date',from:'2003-08-01',to:'2003-08-15',emptied:null},
      {note:'Ozone from 60 to 90: a range of numbers, compared as numbers',keyColumn:'ozone',from:'60',to:'90',emptied:null},
      {note:'An open end: every day from Christmas 2006',keyColumn:'date',from:'2006-12-25',to:'',emptied:null},
      {note:'Ozone from 60 to 90 with one in-range cell emptied: that row is dropped',keyColumn:'ozone',from:'60',to:'90',
        emptied:{date:target.key.date,wasOzone:target.key.ozone}}];
    const cases=requests.map(request=>{
      const result=selectRange(request.emptied?holed:table,request.keyColumn,request.from,request.to);
      return {...request,kept:result.kept,dropped:result.dropped,dates:result.table.rows.map(row=>row.key.date)};
    });
    return {fixture:{
      ...base('select-range-london-001','select_rows','Select rows by value','src/select-rows.ts#selectRange'),
      source:'Armstrong, Gasparrini and Tobias, London daily ozone, temperature and deaths 2002 to 2006, as published in londondataset2002_2006.dta; read by src/stata.ts.',
      declaredParameters:{semantics:'Keep the rows whose key column lies from `from` to `to`, both included. An empty end is open. Dates (ISO, year-month-day) compare as dates, numbers as numbers. A row with no value in the column is outside every range. Rows keep the table\'s order.',
        equivalentTo:"pandas: df[df[column].between(from, to, inclusive='both')] with the column parsed as dates or numbers; an open end is a one-sided comparison. NaN is outside, as here."},
      input:{dtaSha256:sha256(readFileSync(dta)),
        table:{keys:table.keys,valueField:table.valueField,rowCount:table.rowCount,
          rows:table.rows.map(row=>({key:row.key,value:row.value}))}},
      output:{cases},
      note:'Recompute each case from `input` and its own from, to and keyColumn. Case 4 empties the ozone of the row named in `emptied` first.'
    },files:{}};
  },

  'points-from-xy-001'(){
    // POINT DATA FROM A TABLE (experiment 178), against geopandas.points_from_xy. Two cases: NYC's ozone monitors, the
    // authors' site-day file totalled by site and position as the worked example does it, holding positions only (the
    // readings stay with their custodian); and a table of the rows a run must diagnose rather than refuse.
    const pkg=process.env.NYC_PKG;
    if(!pkg)throw new Error('Set NYC_PKG to a local copy of the NYC package: the monitors are read from it.');
    const zip=unzipSync(readFileSync(pkg));
    const name=Object.keys(zip).find(n=>n.endsWith('Data/Core/Derived/o3_site_day_raw_rebuild.csv'));
    const csv=parseCSV(new TextDecoder().decode(zip[name]),100_000,50_000_000);
    const at=h=>csv.headers.indexOf(h);
    const daily={kind:'data-table',keys:['date','site','Latitude','Longitude'],valueField:'value',rowCount:csv.rows.length,
      missingValueCount:0,rows:csv.rows.map(r=>({key:{date:r[at('date')],site:r[at('site')],Latitude:r[at('Latitude')],
        Longitude:r[at('Longitude')]},value:Number(r[at('value')])}))};
    const grouped=totalWithin(daily,{by:['site','Latitude','Longitude']}).table;
    const positionsOnly={kind:'data-table',keys:grouped.keys,valueField:'',rowCount:grouped.rowCount,missingValueCount:0,
      rows:grouped.rows.map(r=>({key:r.key,value:null}))};
    const edge={kind:'data-table',keys:['id','lon','lat'],valueField:'',rowCount:9,missingValueCount:0,
      rows:[['ok','-73.902','40.816'],['empty','',' 40.8'],['text','west','40.8'],['lat-high','-73.9','90.0001'],
        ['lon-low','-180.5','40'],['edge','-180','90'],['edge-2','180','-90'],['same','-73.902','40.816'],['spaced',' -73.5 ','40.5']]
        .map(([id,lon,lat])=>({key:{id,lon,lat},value:null}))};
    const run=(note,table,mapping)=>{const r=tablePoints(table,mapping);
      return {note,mapping,input:{keys:table.keys,rows:table.rows.map(row=>row.key)},
        output:{features:r.points.features.map(f=>({id:f.id,coordinates:f.geometry?.coordinates??null})),
          unplaced:r.unplaced,positions:r.positions,sharedPosition:r.sharedPosition}};};
    return {fixture:{
      ...base('points-from-xy-001','point_input','Point data','src/table-points.ts#tablePoints'),
      source:"NYC ozone monitor positions from Lian et al.'s Zenodo package (doi:10.5281/zenodo.22757330), o3_site_day_raw_rebuild.csv, custodian US EPA AQS; positions only. The second case is constructed.",
      declaredParameters:{semantics:'One point per row: x from the column named as x (the longitude), y from the column named as y (the latitude), CRS84. Values are trimmed text read as numbers. A row is not placed, and keeps no geometry, when either is empty, either is not a finite number, |x| > 180 or |y| > 90. Placed rows are counted by distinct position.',
        equivalentTo:"geopandas.points_from_xy(pd.to_numeric(df[x]), pd.to_numeric(df[y]), crs='EPSG:4326'), with the declared rule deciding which rows are placed"},
      output:{cases:[run('NYC ozone monitors, totalled by site and position',positionsOnly,{x:'Longitude',y:'Latitude',id:'site'}),
        run('Rows a run must diagnose rather than refuse',edge,{x:'lon',y:'lat',id:'id'})]},
      note:'Recompute each case from its input and mapping.'
    },files:{}};
  },

  async 'nssp-syndromes-001'(){
    // NSSP'S FOUR SYNDROME DEFINITIONS, as the syndromic example runs them (2026-11-26): its workflow "Which NSSP
    // syndromes does each visit match?" at the commit Fieldwork pins, run here through Apply ruleset. The visits are made
    // up and CC BY 4.0, so the fixture carries them: each visit's complaint and diagnosis codes, and Fieldwork's yes or
    // no for each definition under each ruleset. The definitions travel as NSSP's pages publish them, so the lab reads the
    // ESSENCE query itself and not Fieldwork's transcription of it.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
      .find(e=>e.repository.endsWith('example-2026-syndromic-surveillance'));
    const repo=new URL('../../example-2026-syndromic-surveillance/',import.meta.url).pathname;
    const {existsSync}=await import('node:fs');
    if(!existsSync(repo))throw new Error('example-2026-syndromic-surveillance is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const at=path=>execFileSync('git',['-C',repo,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV});
    const doc=JSON.parse(gunzipSync(at('fieldwork-project.json.gz')));
    const found=doc.workflows.map(x=>x.document).find(d=>d.name==='Which NSSP syndromes does each visit match?');
    if(!found)throw new Error('The syndromic example at its pin has no workflow "Which NSSP syndromes does each visit match?".');
    // THE TABLES UNDER payloads BY dataRef, as Fieldwork exports a project since the example was pinned at ec9bc1c.
    const {hydrateWorkflow}=await import('../build/project.js');
    const w=hydrateWorkflow(found,doc.payloads??{},true);
    const {validateWorkflow}=await import('../build/core.js');
    const run=await executeWorkflow(validateWorkflow(structuredClone(w)),async()=>[]);
    const steps=w.nodes.filter(n=>n.type==='apply_ruleset');
    const reads=(n,p)=>n.params.authored.fields.some(f=>f.predicate===p);
    const published=steps.find(n=>reads(n,'fwa:discharge_diagnosis_icd10')),translated=steps.find(n=>reads(n,'fwa:discharge_diagnosis_icd11'));
    const NAMES=['ili','broad_respiratory','norovirus','measles'];
    const byVisit=node=>{const m=new Map();for(const r of run.tables[node.id].rows)if(!m.has(r.key.visit_id))m.set(r.key.visit_id,r.key);return m;};
    const a=byVisit(published),b=byVisit(translated);
    const visits=[...a.values()].map(k=>({id:k.visit_id,cc:k.chief_complaint,icd10:k.discharge_diagnosis_icd10??'',
      icd11:k.discharge_diagnosis_icd11??'',snomed:k.discharge_diagnosis_snomed??'',
      fieldworkIcd10:Object.fromEntries(NAMES.map(n=>[n,k[n]])),fieldworkIcd11:Object.fromEntries(NAMES.map(n=>[n,b.get(k.visit_id)[n]]))}));
    const syntax=Object.fromEntries([['ili','ili-ccdd-v1'],['broad_respiratory','cdc-broad-acute-respiratory-dd-v1'],
      ['norovirus','norovirus-v1'],['measles','cdc-measles-ccdd-v1']].map(([n,f])=>[n,at(`data/nssp/${f}.syntax.txt`).toString('utf8')]));
    const t=parseCSV(at('data/nssp/icd11-translation.csv').toString('utf8'),1000,1_000_000);
    const icd11Translation=t.rows.map(r=>Object.fromEntries(t.headers.map((h,i)=>[h,r[i]])));
    return {fixture:{
      ...base('nssp-syndromes-001','apply_ruleset','NSSP’s four syndrome definitions, as the syndromic example applies them','example-2026-syndromic-surveillance at its pinned commit'),
      source:`example-2026-syndromic-surveillance at ${pin.commit}: made-up visits (CC BY 4.0); NSSP's definitions as the NSSP Knowledge Repository publishes them, credited; SNOMED CT identifiers from the Global Patient Set (CC BY-ND 4.0); ICD-11 codes (WHO, CC BY-ND 3.0 IGO).`,
      declaredParameters:{syntax,icd11Translation,
        readAs:'ESSENCE: a term anywhere, ignoring capitals; ANDNOT binds to the term before it; AND before OR; [..] one character from a set',
        fields:{ili:'chief complaint and diagnosis codes as one field',measles:'the same',broad_respiratory:'diagnosis codes',
          norovirus:'its three sections: chief complaint; complaint and codes; codes'}},
      input:{visits},
      output:{counts:Object.fromEntries(['fieldworkIcd10','fieldworkIcd11'].map(v=>[v,Object.fromEntries(NAMES.map(n=>[n,visits.filter(x=>x[v][n]==='yes').length]))]))}
    },files:{}};
  },
  async 'two-by-two-snow-002'(){
    // THE TWO-BY-TWO ON PEOPLE, from the workflow that runs it (2026-11-26, Validation Lab audit). Check 30's first
    // fixture, two-by-two-snow-001, was made at 0.12.0 by a chain that is gone (Derive value is retired), with no
    // integrity and under label fields Fieldwork has since renamed, so nothing could make it again. This one runs the
    // South London people workflow and hands the table its `estimates` step reads to the same function with that
    // step's own settings: a change to the workflow changes the fixture. The houses comparison is the rate layout
    // now, and check 27 has it.
    const path=new URL('../../example-1855-cholera-south-london/fieldwork-project.json.gz',import.meta.url);
    const bundle=readBundle(path);
    const name='Were deaths more common with one water supply than the other?';
    const found=bundle.workflows.filter(w=>w.document?.name===name);
    if(found.length!==1)throw new Error(`The South London checkout carries ${found.length} workflows named "${name}".`);
    const workflow=found[0].document,step=workflow.nodes.find(n=>n.id==='estimates');
    const from=workflow.edges.find(e=>e.to==='estimates'&&e.port==='records')?.from;
    if(!step||step.type!=='two_by_two'||!from)throw new Error('The people workflow no longer has its two-by-two step `estimates` fed by a table.');
    const table=(await executeWorkflow(structuredClone(workflow),{reason:async()=>({conclusions:[]})})).tables[from];
    const {label:_label,...request}=step.params;
    const r=computeTwoByTwo(table,request);
    return {fixture:{
      ...base('two-by-two-snow-002','two_by_two','Two-by-two table','src/two-by-two.ts#computeTwoByTwo'),
      declaredParameters:{...request,
        semantics:'Cells from the table: exposed and unexposed are the two values of the exposure column compared, cases and non-cases the two values of the outcome column named. The risk ratio has a Katz log interval, the odds ratio a Wald interval on the log scale, and the risk difference an unpooled Wald interval, each at the declared level. Each estimate carries a conventional label and where the label was read: `results-panel` is a deduction from another program\'s published results, `original-program` a reading of that program itself.'},
      source:'John Snow, On the Mode of Communication of Cholera, 2nd ed., 1855: Tables VIII and XII, for people, as the South London example\'s people workflow derives them.',
      input:{table:{columns:table.columns??null,keys:table.keys??null,rows:table.rows}},
      output:{cells:r.cells,exposedTotal:r.exposedTotal,unexposedTotal:r.unexposedTotal,
        riskExposed:r.riskExposed,riskUnexposed:r.riskUnexposed,strataLeftOut:r.strataLeftOut,
        estimates:r.estimates.map(({name,value,lower,upper,level,method,conventionalLabel,conventionalLabelSource,unavailable})=>
          ({name,value,lower,upper,level,method,conventionalLabel,conventionalLabelSource,unavailable}))}
    },files:{}};
  },
  'diagnostic-accuracy-001'(){
    // A TEST AGAINST ITS REFERENCE (Study design 0.9.0, Two-by-two 0.10.0; 2026-12-15). Tables chosen for their edges:
    // a denominator either side of 300, where the interval changes method; a zero cell each way; everyone with the
    // condition. Each read under a declared diagnostic accuracy design, enrolled as they came,
    // as the step reads it.
    const table=(a,b,c,d)=>({kind:'data-table',keys:['test','truth'],valueField:'n',rowCount:4,missingValueCount:0,
      rows:[['positive','present',a],['positive','absent',b],['negative','present',c],['negative','absent',d]].map(([test,truth,value])=>({key:{test,truth},value}))});
    const request={exposureColumn:'test',exposed:'positive',unexposed:'negative',outcomeColumn:'truth',caseValue:'present',nonCaseValue:'absent',level:95};
    const params={design:'diagnostic-accuracy',answers:{DA1:{option:'DA1.1'}}};
    const included=includedMeasures(params),licence=DESIGN_LICENCES['diagnostic-accuracy'];
    const declared={kind:'study-design',design:'diagnostic-accuracy',period:'',unitOfAnalysis:'person',licence,sentence:'',included,
      withheld:boxedMeasures('diagnostic-accuracy',params.answers).filter(n=>!included.includes(n)),answers:params.answers};
    const cases=[['moderate',90,30,10,870],['small',8,2,1,9],['denominators at 299 and 300',250,30,49,270],
      ['a zero false negative',40,5,0,55],['a zero false positive',40,0,5,55],['everyone has the condition',30,0,10,0],
      ['large',4500,300,500,94700],
      // EVERY OBSERVATION IN THE NUMERATOR, AT 300 (PR #60 review, 2026-12-16): all four measures are 300/300, where the
      // kernel keeps the reference program's convention of 100% to 100% rather than Wilson's 0.987357 to 1. Below 300 the
      // exact interval does the same, so the convention only shows at or above it.
      ['a perfect test at 300 each way',300,0,0,300]];
    // NOBODY TESTING NEGATIVE IS NOT A CASE HERE: the two-by-two refuses a table with an empty group, as for every design.
    const tables=cases.map(([name,a,b,c,d])=>{const r=readUnderDesign(computeTwoByTwo(table(a,b,c,d),request),declared);
      return {name,cells:r.cells,estimates:r.estimates.map(({name,value,lower,upper,method,level,unavailable})=>({name,value,lower,upper,method,level,unavailable}))};});
    return {fixture:{
      ...base('diagnostic-accuracy-001','two_by_two','Two-by-two table: a test against its reference standard','src/diagnostic-accuracy.ts#diagnosticEstimates; src/study-design.ts#readUnderDesign'),
      declaredParameters:{semantics:'Rows the test, positive then negative; columns the reference standard, present then absent. Sensitivity a/(a+c), specificity d/(b+d), positive predictive value a/(a+b), negative predictive value d/(c+d). Each 95% interval exact (Clopper-Pearson) below a denominator of 300, the Wilson score from 300 - except where the measure\'s numerator is its whole denominator, which from 300 is reported as 100% to 100% by the reference program\'s convention and named as that, not as Wilson\'s. A denominator of 0 gives no value.',
        level:95,exactBelow:300},
      source:'Tables written here, chosen for their edges.',
      input:{tables:cases.map(([name,a,b,c,d])=>({name,a,b,c,d}))},
      output:{tables}},files:{}};
  },
  async 'descriptive-hagelloch-001'(){
    // WHO FELL ILL, DESCRIBED (Descriptive statistics 0.2.0 in Hagelloch's "Who fell ill?", 2026-12-16): age, a column of
    // numbers, and complications, of categories, by gender (11 children blank) and by school class, as the workflow's two
    // steps compute them over the 188 children.
    const workflow=hagellochPeopleExample();
    const run=await executeWorkflow(validateWorkflow(structuredClone(workflow)),async()=>[]);
    const cases=JSON.parse(await readFile(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));
    const steps=['describe-gender','describe-class'].map(id=>{const node=workflow.nodes.find(n=>n.id===id);
      const table=run.outputs.find(o=>o.nodeId===`${id}-table`);
      return {id,settings:{columns:node.params.columns,by:node.params.by},
        table:{keys:table.keys,rows:table.rows.map(r=>({key:r.key,value:r.value}))}};});
    return {fixture:{
      ...base('descriptive-hagelloch-001','descriptive_statistics','Descriptive statistics: who fell ill, Hagelloch 1861','src/descriptive-statistics.ts#describeTable'),
      declaredParameters:{semantics:'For a column of numbers, in each group and in All: n, not recorded, mean, the sample standard deviation (n - 1), median, mode, values tied as mode, lower and upper quartiles by Hyndman and Fan type 7 (R quantile type 7, numpy linear), minimum and maximum. The mode is the SMALLEST of the values that occur most often, and "values tied as mode" is how many values occur that often, 1 where the mode is unique; where no value occurs more than once, or there is no value at all, neither has a value. For a column of categories: n and percent of the group for each value. A blank by value is its own group, not recorded; All is every record.'},
      source:'examples/hagelloch-1861/cases.json, outbreaks 1.9.0 measles_hagelloch_1861, as Fieldwork bundles it.',
      input:{records:cases.features.map(f=>({age:f.properties.age,gender:f.properties.gender,class:f.properties.class,complications:f.properties.complications})),
        steps:steps.map(s=>({id:s.id,settings:s.settings}))},
      output:{steps:steps.map(s=>({id:s.id,table:s.table}))}},files:{}};
  },
  async 'survey-design-goma-001'(){
    // DESCRIPTIVE STATISTICS UNDER A SURVEY'S DESIGN (stat-1, Descriptive statistics 0.4.0; lab check 89). Epicentre's oral
    // cholera vaccine coverage survey, Goma, August 2022 (doi:10.5281/zenodo.12651252, CC BY 4.0): 3,258 people in 189
    // clusters (grappe) of 8 strata (strate). The file has each stratum's population and no weight: each person's weight
    // is their stratum's population over the people kept in it. ONLY the columns named below are read and carried;
    // geopoint, household positions, never reaches the fixture, and the builder refuses to write one that holds it.
    // Three cases: the whole survey by sex; stratum S1 cut to its first cluster, so a stratum has one, by age group; and
    // that cut with weights and ages blanked on a few records, so records are left out and a column's recorded values
    // are a domain of their own.
    const {describeTable}=await import('../build/descriptive-statistics.js');
    const {readXlsx}=await import('../build/xlsx.js');
    const {homedir}=await import('node:os');
    const path=process.env.GOMA_XLSX||`${homedir()}/Downloads/Fieldwork/msf-goma-ocv-2022/ECVGoma2022_clean_data_final.xlsx`;
    let bytes;
    try{bytes=readFileSync(path);}catch{throw new Error(`The Goma survey workbook is not at ${path}. Set GOMA_XLSX to a local copy of it.`);}
    const md5=createHash('md5').update(bytes).digest('hex');
    if(md5!=='1412548a6e555c5fe6726cec2b7879a7')throw new Error(`The Goma workbook's md5 is ${md5}, not Zenodo's 1412548a6e555c5fe6726cec2b7879a7.`);
    const [sheet]=readXlsx(new Uint8Array(bytes));
    const col=name=>{const i=sheet.headers.indexOf(name);if(i<0)throw new Error(`The Goma workbook has no ${name} column.`);return i;};
    const KEPT=['strate','grappe','population','sexe','agegroups','anydose','doses','age'];
    const at=Object.fromEntries(KEPT.map(c=>[c,col(c)]));
    const people=sheet.rows.map((r,i)=>Object.fromEntries([['id',String(i+1)],...KEPT.map(c=>[c,r[at[c]]===undefined||r[at[c]]===null?'':String(r[at[c]]).trim()])]));
    // EACH PERSON'S WEIGHT: the stratum's population over the people kept in it.
    const weighted=list=>{const n=new Map();for(const p of list)n.set(p.strate,(n.get(p.strate)??0)+1);
      return list.map(({population,...p})=>({...p,weight:Number(population)/n.get(p.strate)}));};
    const full=weighted(people);
    const firstS1=people.find(p=>p.strate==='S1').grappe;
    const cut=weighted(people.filter(p=>p.strate!=='S1'||p.grappe===firstS1));
    // GAPS, at fixed records: every 97th record's weight blanked, every 41st record's age.
    const gapped=cut.map((p,i)=>({...p,...(i%97===5?{weight:''}:{}),...(i%41===3?{age:''}:{})}));
    const scales={weight:{role:'weight'},strate:{role:'stratum'},grappe:{role:'cluster'},sexe:{scale:'nominal'},agegroups:{scale:'nominal'},
      anydose:{scale:'nominal'},doses:{scale:'nominal'},id:{scale:'nominal'}};
    const keys=['id','strate','grappe','weight','sexe','agegroups','anydose','doses'];
    const SURVEY=new Set(['n','not recorded','survey mean','survey percent','survey standard error','survey lower 95% limit','survey upper 95% limit','survey degrees of freedom','design effect']);
    const step=(name,records,settings)=>{
      const t={kind:'data-table',keys,valueField:'age',primaryKey:['id'],rowCount:records.length,
        missingValueCount:records.filter(r=>r.age==='').length,
        rows:records.map(r=>({key:Object.fromEntries(keys.map(k=>[k,r[k]])),value:r.age===''?null:Number(r.age)}))};
      const out=describeTable(t,settings,scales);
      return {name,settings,records:records.map(({id,...r})=>r),design:out.design,sentence:out.sentence,
        fieldwork:out.table.rows.filter(r=>SURVEY.has(r.key.statistic)).map(r=>({column:r.key.column,value:r.key.value,
          group:settings.by?r.key[settings.by]:'All',statistic:r.key.statistic,number:r.value}))};};
    const cases=[
      step('the whole survey, by sex',full,{columns:['anydose','doses','age'],by:'sexe'}),
      step(`stratum S1 cut to one cluster (${firstS1}), by age group`,cut,{columns:['anydose','age'],by:'agegroups'}),
      step('the cut, with weights and ages blanked on a few records',gapped,{columns:['anydose','age'],by:'sexe'})];
    const text=JSON.stringify(cases);
    if(/geopoint/.test(text)||cases.some(c=>c.records.some(r=>Object.keys(r).some(k=>!['strate','grappe','weight','sexe','agegroups','anydose','doses','age'].includes(k)))))
      throw new Error('The Goma fixture would carry a column it must not: only the design, the weight and the five described columns are kept.');
    return {fixture:{
      ...base('survey-design-goma-001','descriptive_statistics','Descriptive statistics under a survey design','src/descriptive-statistics.ts#describeTable; src/survey-design.ts#surveyEstimate; kernel/src/survey.rs#estimate'),
      declaredParameters:{semantics:'Under the declared design (weight, stratum, cluster), for each column and each group: a number\'s weighted mean, a category value\'s weighted percent of the group\'s recorded values; the standard error by Taylor linearization with clusters drawn with replacement and no finite population correction; a stratum of one cluster centred on the grand mean of all cluster score totals, with no n/(n - 1); a group estimated within the whole design, its rows keeping their weights and every other usable record weighing 0; the degrees of freedom the clusters less the strata holding a record of the group with weight above 0; the 95% interval estimate +- t(df) se for a mean, and for a percent Korn and Graubard\'s, with n the group\'s records, n* = min(n, n_e (t(n - 1)/t(df))^2), n_e = p(1 - p)/se^2, or n where p is 0 or 1, Clopper-Pearson at p n* of n*, and p to p where se is 0 and p is between; the design effect the variance over sum w (y - ybar)^2 / sum w / (n - 1). A record with no usable weight, stratum or cluster is in no survey figure. Each weight is the stratum\'s population over the people kept in it.'},
      source:'Epicentre, Oral cholera vaccine coverage survey, Goma, August 2022, doi:10.5281/zenodo.12651252, CC BY 4.0, ECVGoma2022_clean_data_final.xlsx (md5 1412548a6e555c5fe6726cec2b7879a7). Only strate, grappe, population (as the weight), sexe, agegroups, anydose, doses and age are read. Licence: CC BY 4.0, Briskin and Broban, Epicentre.',
      output:{cases}},files:{}};
  },
  async 'rate-survey-goma-001'(){
    // RATE UNDER A SURVEY'S DESIGN (data-2, Rate 0.13.0; lab check 99). The Goma survey as survey-design-goma-001 reads it,
    // the same eight columns and no other, geopoint never. Each weight is the stratum's population over its people kept.
    // Three cases: one row per person, whether vaccinated (anydose) out of 1, by sex, so a proportion of 0-or-1 records
    // takes Korn and Graubard's interval; one row per cluster and sex, the vaccinated over the people, so the rate is a
    // ratio of counts with a t interval; and stratum S1 cut to its first cluster, by age group, with every 97th record's
    // weight blanked, so a stratum has one cluster and records are left out.
    const {computeRate}=await import('../build/rate.js');
    const {readXlsx}=await import('../build/xlsx.js');
    const {homedir}=await import('node:os');
    const path=process.env.GOMA_XLSX||`${homedir()}/Downloads/Fieldwork/msf-goma-ocv-2022/ECVGoma2022_clean_data_final.xlsx`;
    let bytes;
    try{bytes=readFileSync(path);}catch{throw new Error(`The Goma survey workbook is not at ${path}. Set GOMA_XLSX to a local copy of it.`);}
    const md5=createHash('md5').update(bytes).digest('hex');
    if(md5!=='1412548a6e555c5fe6726cec2b7879a7')throw new Error(`The Goma workbook's md5 is ${md5}, not Zenodo's 1412548a6e555c5fe6726cec2b7879a7.`);
    const [sheet]=readXlsx(new Uint8Array(bytes));
    const col=name=>{const i=sheet.headers.indexOf(name);if(i<0)throw new Error(`The Goma workbook has no ${name} column.`);return i;};
    const KEPT=['strate','grappe','population','sexe','agegroups','anydose'];
    const at=Object.fromEntries(KEPT.map(c=>[c,col(c)]));
    const people=sheet.rows.map(r=>Object.fromEntries(KEPT.map(c=>[c,r[at[c]]===undefined||r[at[c]]===null?'':String(r[at[c]]).trim()])));
    const weighted=list=>{const n=new Map();for(const p of list)n.set(p.strate,(n.get(p.strate)??0)+1);
      return list.map(({population,...p})=>({...p,weight:Number(population)/n.get(p.strate),person:1,anydose:Number(p.anydose)}));};
    const full=weighted(people);
    // ONE ROW PER CLUSTER AND SEX: its vaccinated and its people. Every person of a stratum weighs the same, so the
    // weighted ratio is the persons' own.
    const byCluster=new Map();
    for(const p of full){const k=JSON.stringify([p.strate,p.grappe,p.sexe]);
      const c=byCluster.get(k)??{strate:p.strate,grappe:p.grappe,sexe:p.sexe,weight:p.weight,vaccinated:0,people:0};
      c.vaccinated+=p.anydose;c.people+=1;byCluster.set(k,c);}
    const clusters=[...byCluster.values()];
    const firstS1=people.find(p=>p.strate==='S1').grappe;
    const cut=weighted(people.filter(p=>p.strate!=='S1'||p.grappe===firstS1)).map((p,i)=>i%97===5?{...p,weight:''}:p);
    const design={weight:'weight',stratum:'strate',cluster:'grappe'};
    const step=(name,records,options)=>{
      const out=computeRate(records.map((r,i)=>({id:`r${i+1}`,properties:r})),{minimumDenominator:0,numeratorPeriod:'August 2022',
        denominatorVintage:'August 2022',denominatorUnit:'people',rateKind:'proportion',interval:true,...options},undefined,design);
      return {name,options,records,
        groups:out.rows.map(r=>({group:r.label,numerator:r.numerator,denominator:r.denominator,rate:r.rate,survey:r.survey})),
        overall:out.survey.overall,leftOut:out.survey.leftOut,lonely:out.survey.lonely};};
    const cases=[
      step('one row per person, vaccinated out of 1, by sex',full.map(({agegroups,...p})=>p),
        {numeratorField:'anydose',denominatorField:'person',groupBy:'sexe',multiplier:100}),
      step('one row per cluster and sex, the vaccinated over the people',clusters,
        {numeratorField:'vaccinated',denominatorField:'people',groupBy:'sexe',multiplier:100}),
      step(`stratum S1 cut to one cluster (${firstS1}), by age group, every 97th weight blanked`,cut.map(({sexe,...p})=>p),
        {numeratorField:'anydose',denominatorField:'person',groupBy:'agegroups',multiplier:1})];
    const allowed=new Set(['strate','grappe','weight','sexe','agegroups','anydose','person','vaccinated','people']);
    if(/geopoint/.test(JSON.stringify(cases))||cases.some(c=>c.records.some(r=>Object.keys(r).some(k=>!allowed.has(k)))))
      throw new Error('The Goma fixture would carry a column it must not: only the design, the weight and the counts are kept.');
    return {fixture:{
      ...base('rate-survey-goma-001','rate','Rate under a survey design','src/rate.ts#computeRate; src/rate-survey.ts#surveyRates; src/survey-design.ts#surveyEstimate; kernel/src/survey.rs#estimate_ratio'),
      declaredParameters:{semantics:'Under the declared design (weight, stratum, cluster), for each group and over every record: the ratio R = sum w y / sum w x of the weighted numerator to the weighted denominator, times the multiplier; its standard error by Taylor linearization of z = w (y - R x) / sum w x, clusters drawn with replacement and no finite population correction; a stratum of one cluster centred on the grand mean of all cluster score totals, with no n/(n - 1); a group estimated within the whole design, its records keeping their weights and every other usable record weighing 0; the degrees of freedom the clusters less the strata holding a record of the group with weight above 0; the 95% interval R +- t(df) se, or where every record of the group counts 0 or 1 out of 1, Korn and Graubard\'s as for a percent; the design effect the variance over sum w (y - R x)^2 / sum w / (n - 1) / xbar^2, xbar = sum w x / sum w, n the group\'s records of weight above 0. A record with no usable weight, stratum or cluster is in no survey figure. Each weight is the stratum\'s population over the people kept in it.'},
      source:'Epicentre, Oral cholera vaccine coverage survey, Goma, August 2022, doi:10.5281/zenodo.12651252, CC BY 4.0, ECVGoma2022_clean_data_final.xlsx (md5 1412548a6e555c5fe6726cec2b7879a7). Only strate, grappe, population (as the weight), sexe, agegroups and anydose are read. Licence: CC BY 4.0, Briskin and Broban, Epicentre.',
      output:{cases}},files:{}};
  },
  async 'two-by-two-survey-goma-001'(){
    // TWO-BY-TWO UNDER A SURVEY'S DESIGN (data-2, Two-by-two 0.13.0; lab check 100). The Goma survey as
    // rate-survey-goma-001 reads it, the same columns and no other, geopoint never: vaccinated (anydose) by sex, one row
    // per person. Two cases: the whole survey; and stratum S1 cut to its first cluster, the two commonest age groups
    // compared, every 97th record's weight blanked, so a stratum has one cluster and records are left out.
    const {computeTwoByTwo}=await import('../build/two-by-two.js');
    const {readUndeclared}=await import('../build/study-design.js');
    const {twoByTwoSurvey}=await import('../build/two-by-two-survey.js');
    const {readXlsx}=await import('../build/xlsx.js');
    const {homedir}=await import('node:os');
    const path=process.env.GOMA_XLSX||`${homedir()}/Downloads/Fieldwork/msf-goma-ocv-2022/ECVGoma2022_clean_data_final.xlsx`;
    let bytes;
    try{bytes=readFileSync(path);}catch{throw new Error(`The Goma survey workbook is not at ${path}. Set GOMA_XLSX to a local copy of it.`);}
    const md5=createHash('md5').update(bytes).digest('hex');
    if(md5!=='1412548a6e555c5fe6726cec2b7879a7')throw new Error(`The Goma workbook's md5 is ${md5}, not Zenodo's 1412548a6e555c5fe6726cec2b7879a7.`);
    const [sheet]=readXlsx(new Uint8Array(bytes));
    const col=name=>{const i=sheet.headers.indexOf(name);if(i<0)throw new Error(`The Goma workbook has no ${name} column.`);return i;};
    const KEPT=['strate','grappe','population','sexe','agegroups','anydose'];
    const at=Object.fromEntries(KEPT.map(c=>[c,col(c)]));
    const people=sheet.rows.map(r=>Object.fromEntries(KEPT.map(c=>[c,r[at[c]]===undefined||r[at[c]]===null?'':String(r[at[c]]).trim()])));
    const weighted=list=>{const n=new Map();for(const p of list)n.set(p.strate,(n.get(p.strate)??0)+1);
      return list.map(({population,...p})=>({...p,weight:String(Number(population)/n.get(p.strate)),
        vaccinated:p.anydose==='1'?'yes':p.anydose==='0'?'no':p.anydose}));};
    const design={weight:'weight',stratum:'strate',cluster:'grappe'};
    const commonest=(list,c)=>{const n=new Map();for(const p of list)if(p[c])n.set(p[c],(n.get(p[c])??0)+1);
      return [...n].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,2).map(([v])=>v).sort();};
    const step=(name,records,exposureColumn)=>{
      const keys=['strate','grappe','weight',exposureColumn,'vaccinated'];
      const kept=records.map(r=>Object.fromEntries(keys.map(k=>[k,r[k]])));
      const [exposed,unexposed]=commonest(kept,exposureColumn);
      const table={kind:'data-table',keys,valueField:'rows',rows:kept.map(r=>({key:r,value:1})),rowCount:kept.length,missingValueCount:0};
      const request={exposureColumn,exposed,unexposed,outcomeColumn:'vaccinated',caseValue:'yes',nonCaseValue:'no',level:95,rowsAreSubjects:true};
      const result=readUndeclared(computeTwoByTwo(table,request));
      const survey=twoByTwoSurvey(table,request,result,design);
      return {name,request,records:kept,cells:result.cells,
        unweighted:result.estimates.filter(e=>['risk ratio','odds ratio','risk difference'].includes(e.name)).map(({name,value,lower,upper,method})=>({name,value,lower,upper,method})),
        survey:{exposed:survey.exposed,unexposed:survey.unexposed,degreesOfFreedom:survey.degreesOfFreedom,leftOut:survey.leftOut,lonely:survey.lonely,
          estimates:survey.estimates.map(({name,value,lower,upper,method,unavailable})=>({name,value,lower,upper,method,unavailable}))}};};
    const firstS1=people.find(p=>p.strate==='S1').grappe;
    const cut=weighted(people.filter(p=>p.strate!=='S1'||p.grappe===firstS1)).map((p,i)=>i%97===5?{...p,weight:''}:p);
    const cases=[step('one row per person, vaccinated by sex',weighted(people),'sexe'),
      step(`stratum S1 cut to one cluster (${firstS1}), the two commonest age groups, every 97th weight blanked`,cut,'agegroups')];
    const allowed=new Set(['strate','grappe','weight','sexe','agegroups','vaccinated']);
    if(/geopoint/.test(JSON.stringify(cases))||cases.some(c=>c.records.some(r=>Object.keys(r).some(k=>!allowed.has(k)))))
      throw new Error('The Goma fixture would carry a column it must not: only the design, the weight and the two columns compared are kept.');
    return {fixture:{
      ...base('two-by-two-survey-goma-001','two_by_two','Two-by-two under a survey design','src/two-by-two-survey.ts#twoByTwoSurvey; src/survey-design.ts#surveyContrast; kernel/src/survey.rs#contrast'),
      declaredParameters:{semantics:'Under the declared design (weight, stratum, cluster), one row per person: each group\'s risk p_g = sum over the group of w y / W_g, W_g its weights, y 1 for vaccinated and 0 for not; a row with another value in either column is in neither group but keeps its place in the design. Scores s_g = w (y - p_g) / W_g on the group\'s rows, 0 elsewhere. The risk difference p1 - p0 with the scores s1 - s0; the log risk ratio with s1/p1 - s0/p0; the log odds ratio with s1/(p1(1-p1)) - s0/(p0(1-p0)). Each variance by Taylor linearization: per stratum, n_h/(n_h - 1) times the sum of squared deviations of cluster score totals from their stratum mean, clusters drawn with replacement, no finite population correction; a stratum of one cluster centred on the grand mean of all cluster totals, with no n/(n - 1). Degrees of freedom the clusters less the strata holding a record of either group with weight above 0. Intervals estimate +- t(df) se, the ratios exp(log +- t se). Each group\'s risk alone has Korn and Graubard\'s interval. A record with no usable weight, stratum or cluster is in no survey figure. Each weight is the stratum\'s population over the people kept in it.'},
      source:'Epicentre, Oral cholera vaccine coverage survey, Goma, August 2022, doi:10.5281/zenodo.12651252, CC BY 4.0, ECVGoma2022_clean_data_final.xlsx (md5 1412548a6e555c5fe6726cec2b7879a7). Only strate, grappe, population (as the weight), sexe, agegroups and anydose are read. Licence: CC BY 4.0, Briskin and Broban, Epicentre.',
      output:{cases}},files:{}};
  },
  async 'regression-survey-goma-001'(){
    // REGRESSION UNDER A SURVEY'S DESIGN (data-2, Regression 0.19.0; lab check 101). The Goma survey as
    // two-by-two-survey-goma-001 reads it, the same columns and no other, geopoint never: whether vaccinated (anydose,
    // 1 or 0) on sex and age group, one row per person. Three cases, one per family: a logistic model on sex and age
    // group, the whole survey; a Poisson model on sex, and a linear one on age group, with stratum S1 cut to its first
    // cluster and every 97th record's weight blanked, so a stratum has one cluster and records are left out.
    const {fitRegression}=await import('../build/regression.js');
    const {readXlsx}=await import('../build/xlsx.js');
    const {homedir}=await import('node:os');
    const path=process.env.GOMA_XLSX||`${homedir()}/Downloads/Fieldwork/msf-goma-ocv-2022/ECVGoma2022_clean_data_final.xlsx`;
    let bytes;
    try{bytes=readFileSync(path);}catch{throw new Error(`The Goma survey workbook is not at ${path}. Set GOMA_XLSX to a local copy of it.`);}
    const md5=createHash('md5').update(bytes).digest('hex');
    if(md5!=='1412548a6e555c5fe6726cec2b7879a7')throw new Error(`The Goma workbook's md5 is ${md5}, not Zenodo's 1412548a6e555c5fe6726cec2b7879a7.`);
    const [sheet]=readXlsx(new Uint8Array(bytes));
    const col=name=>{const i=sheet.headers.indexOf(name);if(i<0)throw new Error(`The Goma workbook has no ${name} column.`);return i;};
    const KEPT=['strate','grappe','population','sexe','agegroups','anydose'];
    const at=Object.fromEntries(KEPT.map(c=>[c,col(c)]));
    const people=sheet.rows.map(r=>Object.fromEntries(KEPT.map(c=>[c,r[at[c]]===undefined||r[at[c]]===null?'':String(r[at[c]]).trim()])));
    const weighted=list=>{const n=new Map();for(const p of list)n.set(p.strate,(n.get(p.strate)??0)+1);
      return list.map(({population,...p})=>({...p,weight:String(Number(population)/n.get(p.strate))}));};
    const survey={weight:'weight',stratum:'strate',cluster:'grappe'};
    const step=(name,records,spec)=>{
      const r=fitRegression(records,{...spec,survey});
      return {name,spec,records,
        fieldwork:{estimates:r.estimates.map(({term,column,level,coefficient,se,lower,upper,p,unavailable})=>({term,column,level,coefficient,se,lower,upper,p,unavailable})),
          errors:r.errors,rows:r.rows,survey:r.survey,surveyNotEstimated:r.surveyNotEstimated}};};
    const firstS1=people.find(p=>p.strate==='S1').grappe;
    const cut=weighted(people.filter(p=>p.strate!=='S1'||p.grappe===firstS1)).map((p,i)=>i%97===5?{...p,weight:''}:p);
    const cases=[
      step('logistic, vaccinated on sex and age group, the whole survey',weighted(people),
        {family:'logistic',outcome:'anydose',cases:['1'],controls:['0'],exposure:{column:'sexe',as:'categorical',reference:'M'},
          adjust:[{column:'agegroups',as:'categorical',reference:'[15,120)'}]}),
      step(`Poisson, vaccinated on sex, stratum S1 cut to one cluster (${firstS1}), every 97th weight blanked`,cut,
        {family:'poisson',outcome:'anydose',exposure:{column:'sexe',as:'categorical',reference:'M'}}),
      step(`linear, vaccinated on age group, stratum S1 cut to one cluster (${firstS1}), every 97th weight blanked`,cut,
        {family:'linear',outcome:'anydose',exposure:{column:'agegroups',as:'categorical',reference:'[15,120)'}})];
    const allowed=new Set(['strate','grappe','weight','sexe','agegroups','anydose']);
    if(/geopoint/.test(JSON.stringify(cases))||cases.some(c=>c.records.some(r=>Object.keys(r).some(k=>!allowed.has(k)))))
      throw new Error('The Goma fixture would carry a column it must not: only the design, the weight and the three columns modelled are kept.');
    return {fixture:{
      ...base('regression-survey-goma-001','regression','Regression under a survey design','src/regression.ts#fitRegression; kernel/src/glm_survey.rs#glm_fit_survey'),
      declaredParameters:{semantics:'Under the declared design (weight, stratum, cluster), one row per person: a record with no usable weight, stratum or cluster, or with no value in a column modelled, is in neither the fit nor the design. The coefficients maximise the weighted pseudo-likelihood (IRLS with the sampling weights as prior weights; logit, log and identity links). Their covariance is the sandwich A^-1 M A^-1: A = sum w v(mu) x x\', M per stratum n_h/(n_h - 1) times the sum of (t_hc - tbar_h)(t_hc - tbar_h)\' over its clusters, t_hc the cluster\'s total of the scores w (y - mu) x; clusters drawn with replacement, no finite population correction; a stratum of one cluster centred on the grand mean of every cluster\'s total, with no n/(n - 1). A linear model\'s scores are w (y - mu) x and A = sum w x x\', with no scale. Intervals and p on t with df = (clusters - strata) - (k - 1), k the coefficients with the intercept: R svyglm\'s convention. A ratio\'s interval is exp(b +- t se). A categorical column is coded one 0/1 column per level beside its reference. Each weight is the stratum\'s population over the people kept in it.'},
      source:'Epicentre, Oral cholera vaccine coverage survey, Goma, August 2022, doi:10.5281/zenodo.12651252, CC BY 4.0, ECVGoma2022_clean_data_final.xlsx (md5 1412548a6e555c5fe6726cec2b7879a7). Only strate, grappe, population (as the weight), sexe, agegroups and anydose are read. Licence: CC BY 4.0, Briskin and Broban, Epicentre.',
      output:{cases}},files:{}};
  },
  async 'date-forms-001'(){
    // DATES IN THEIR COLUMN'S DECLARED FORM (fepi-1, Tabular data 0.33.0, Point data from 0.237; lab check 90). Every day
    // from 2020-01-01 to 2026-12-31 written in each form a column can declare -- day/month/year and month/day/year with
    // each separator, a month by each of its names in English, French, Spanish and Portuguese, an Excel serial number
    // with and without a time of day -- every DHIS2 week id of the three kinds from 2015 to 2030, and cells written to
    // fail: a day that never was, a two-digit year, a time that is not hh:mm, a month in another language, Excel's 29
    // February 1900. Each with what readDateIn reads.
    const {readDateIn,MONTH_NAMES}=await import('../build/date-forms.js');
    const said=r=>'iso' in r?r.iso:'blank' in r?null:{unreadable:r.unreadable};
    const cells=[];const add=(raw,form)=>cells.push([raw,form,said(readDateIn(raw,form))]);
    const pad=n=>String(n).padStart(2,'0'),SEP=['/','.','-'],NAMED_SEP=['-',' ','/','.'];
    const first=Date.UTC(2020,0,1),last=Date.UTC(2026,11,31);
    for(let t=first,i=0;t<=last;t+=86_400_000,i++){
      const d=new Date(t),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,day=d.getUTCDate(),sep=SEP[i%3];
      const short=i%2?String(day):pad(day),shortM=i%2?String(m):pad(m);
      add(`${short}${sep}${shortM}${sep}${y}`,'day/month/year');
      add(`${shortM}${sep}${short}${sep}${y}`,'month/day/year');
      const names=MONTH_NAMES[m-1],name=names[i%names.length],ns=NAMED_SEP[i%4];
      // Written as people write them: capitalised, upper case or lower, with the accents the language uses.
      const accented={fevrier:'février',fevr:'févr',aout:'août',decembre:'décembre',marco:'março'}[name]??name;
      const cased=[accented,accented[0].toUpperCase()+accented.slice(1),accented.toUpperCase()][i%3];
      add(`${day}${ns}${cased}${i%5===0&&name.length<=4?'.':''}${ns}${y}`,'day month-name year');
      const serial=(t-Date.UTC(1899,11,30))/86_400_000;
      add(i%4?String(serial):String(serial+0.75),'excel-serial');
      if(i%7===0)add(`${y}-${pad(m)}-${pad(day)}`,['day/month/year','month/day/year','day month-name year','excel-serial','dhis2-week'][i%5]);
    }
    for(let serial=1;serial<=400;serial++)add(String(serial),'excel-serial');
    for(let y=2015;y<=2030;y++)for(const kind of ['','Sun','Sat'])for(let w=1;w<=53;w++)add(`${y}${kind}W${w}`,'dhis2-week');
    for(const [raw,form] of [['31/02/2026','day/month/year'],['29/02/2025','day/month/year'],['29/02/2024','day/month/year'],['13/25/2026','month/day/year'],
      ['03/04/26','day/month/year'],['3/4/2026 25:00','day/month/year'],['3/4/2026 14:05','day/month/year'],['3/4/2026 9:05:30','day/month/year'],['3-4/2026','day/month/year'],
      ['18-Mrz-2026','day month-name year'],['18 Juni 2026','day month-name year'],['18 mars 26','day month-name year'],['31 février 2026','day month-name year'],
      ['60','excel-serial'],['0','excel-serial'],['-3','excel-serial'],['46099.99999','excel-serial'],['abc','excel-serial'],
      ['2021W53','dhis2-week'],['2026W0','dhis2-week'],['2026MonW3','dhis2-week'],['2026-02-30','day/month/year'],['2026-13-01','month/day/year'],['2026-01-01T25:99','excel-serial'],['2026-03-18 14:05:60','dhis2-week'],['2024-02-29T23:59','day month-name year'],['2024-02-29 23:59:59','day/month/year'],['',"day/month/year"],['   ','excel-serial']])add(raw,form);
    return {fixture:{
      ...base('date-forms-001','table_input','Tabular data and Point data: a column\'s dates in its declared form','src/date-forms.ts#readDateIn; src/date-forms.ts#MONTH_NAMES'),
      declaredParameters:{semantics:'Each cell read in the form its column declares, never guessed, to year-month-day (YYYY-MM-DD, with THH:MM where a time of day is given). A cell already written year-month-day is read as it is in every form, where it is a day and its time of day is hh:mm; otherwise it is refused. day/month/year and month/day/year: one or two digits for the day and the month, a four-digit year, one separator used twice, of / . or -; a time of day after a space, 24-hour hh:mm or hh:mm:ss, kept to the minute. day month-name year: a month by any of its names in monthNames, in any case, accents optional, a trailing dot allowed, separated by - space / or .; a four-digit year. A two-digit year is refused. A day that does not exist is refused. excel-serial: Excel\'s 1900 date system, serial 1 is 1900-01-01, serial 60 is 29 February 1900, which Excel counts and the calendar does not, and is refused; from 61 the days run from 1899-12-30; a fraction is the time of day to the nearest minute; below 1 is refused. dhis2-week: YYYYWn (weeks from Monday), YYYYSunWn (from Sunday), YYYYSatWn (from Saturday), week 1 the first week holding four or more days of the year, read as the week\'s first day; a week the year does not have is refused. A blank cell is blank (null).',
        monthNames:MONTH_NAMES},
      source:'Cells written here: every day from 2020 to 2026 in each form, Excel serials 1 to 400, every DHIS2 week id from 2015 to 2030, and cells written to fail.',
      output:{cells}},files:{}};
  },
  async 'week-ids-001'(){
    // DHIS2'S PERIOD ID FOR EACH DAY'S WEEK (fepi-1, Cases by period 0.18.0; lab check 91): every day from 2015-01-01 to
    // 2030-12-31, its week's first day and its id, for weeks from Monday (2024W12), Sunday (2024SunW12) and Saturday
    // (2024SatW12), as the week key column of Cases by period writes them.
    const {weekId,periodKey}=await import('../build/case-series.js');
    const days=[],weeks={week:[],'week-sunday':[],'week-saturday':[]},starts={week:[],'week-sunday':[],'week-saturday':[]};
    for(let t=Date.UTC(2015,0,1);t<=Date.UTC(2030,11,31);t+=86_400_000){
      const day=new Date(t).toISOString().slice(0,10);days.push(day);
      for(const period of Object.keys(weeks)){const [yy,mm,dd]=day.split('-').map(Number),start=periodKey({year:yy,month:mm,day:dd},period);starts[period].push(start);weeks[period].push(weekId(start,period));}
    }
    return {fixture:{
      ...base('week-ids-001','case_series','Cases by period: each week\'s first day and DHIS2 period id','src/case-series.ts#weekId; src/case-series.ts#periodKey'),
      declaredParameters:{semantics:'A week from Monday (week), Sunday (week-sunday) or Saturday (week-saturday) holds the day and the six after its first day. Its id is the year of its fourth day, then W, SunW or SatW, then its number in that year counted from 1, week 1 being the first week holding four or more days of the year (DHIS2 WeeklyAbstractPeriodType: WeekFields.of(firstDay, 4)), with no leading zero.'},
      source:'Every day from 2015 to 2030, written here.',
      output:{days,starts,weeks}},files:{}};
  },
  async 'descriptive-percentiles-001'(){
    // PERCENTILES BEYOND THE QUARTILES (fepi-4, Descriptive statistics 0.3.0; lab check 87): an onset-to-report lag read
    // by its 90th and 95th percentiles. The syndromic example's visits at the commit Fieldwork pins, each visit's days
    // from the visit to its discharge diagnosis reaching the feed (blank where none arrived), by facility; and columns
    // written here for the edges: one value, two, a blank, negative and decimal values, ties, a group with no value
    // recorded, and percentiles of 2.5,
    // 50 (the median again), 99.9, and asked out of order with a repeat. And the percentiles refused, with the reason.
    const {describeTable,percentilesOf}=await import('../build/descriptive-statistics.js');
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
      .find(e=>e.id==='urn:fieldwork:example:syndromic-surveillance-2026');
    const repo=new URL('../../example-2026-syndromic-surveillance/',import.meta.url).pathname;
    if(!existsSync(repo))throw new Error('example-2026-syndromic-surveillance is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const [head,...lines]=execFileSync('git',['-C',repo,'show',`${pin.commit}:data/visits.csv`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString().trim().split(/\r?\n/);
    const at=Object.fromEntries(head.split(',').map((c,i)=>[c,i]));
    // Comma-free columns only are read here: visit_id, date, facility and diagnosis_received hold none.
    const visits=lines.map(l=>{const c=l.split(','),date=c[at.date],got=c[c.length-1];
      return {visit_id:c[at.visit_id],facility:c[at.facility],date,received:got,lag:got?(Date.parse(got)-Date.parse(date))/86400000:null};});
    const table=(keys,valueField,rows)=>({kind:'data-table',keys,valueField,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length,rows});
    const step=(name,records,settings,source)=>{
      const t=table(['id','group'],'value',records.map((r,i)=>({key:{id:String(i+1),group:r.group},value:r.value})));
      const out=describeTable(t,settings);
      return {name,source,settings,records,fieldwork:out.table.rows.filter(r=>r.key.kind==='numbers').map(r=>({group:r.key.group,statistic:r.key.statistic,value:r.value}))};};
    const written=groups=>Object.entries(groups).flatMap(([group,values])=>values.map(value=>({group,value})));
    const cases=[
      step('syndromic: days from visit to diagnosis, by facility',visits.map(v=>({group:v.facility,value:v.lag,date:v.date,received:v.received})),
        {columns:['value'],by:'group',percentiles:[90,95]},`example-2026-syndromic-surveillance at ${pin.commit}, data/visits.csv`),
      step('edges: one value, two, a blank, negative, decimal and tied values, and a group with none recorded',written({one:[4],two:[1,8],blank:[3,null,9,1],
        negative:[-2,-7,0,5,-1],decimal:[0.25,1.5,1.5,2.75,10.125,0.5],tied:[2,2,2,2,3,3,7],empty:[null,null]}),
        {columns:['value'],by:'group',percentiles:[99.9,2.5,50,95,95]},'written here')];
    const refused=[0,100,-5,101,Number.NaN].map(p=>{try{percentilesOf([p]);return {asked:String(p),refused:null};}catch(error){return {asked:String(p),refused:error.message};}});
    return {fixture:{
      ...base('descriptive-percentiles-001','descriptive_statistics','Descriptive statistics: percentiles beyond the quartiles','src/descriptive-statistics.ts#describeTable; src/descriptive-statistics.ts#quantile7; src/descriptive-statistics.ts#percentilesOf'),
      declaredParameters:{semantics:'For a column of numbers, in each group and in All, with the statistics checked by checks 72 and 73: each percentile asked, Hyndman and Fan type 7 (R quantile type 7, numpy linear), interpolated between the order statistics at (n - 1)p over the recorded values; null where there are none. The percentiles are put in order and a repeat kept once, each named "<p>th percentile" (1st, 2nd, 3rd, 11th to 13th as English writes them); a percentile is above 0 and below 100, and one outside is refused with the reason. A blank is not recorded and not a value.'},
      source:'The syndromic example at its pinned commit, and values written here.',
      output:{cases,refused}},files:{}};
  },
  async 'descriptive-snow-001'(){
    // DEATHS AT EACH ADDRESS, OVERALL AND BY THE NEAREST PUMP ON FOOT (Descriptive statistics 0.2.0 and Measure distance
    // along the streets, in Snow's "Where were the deaths?", 2026-12-16). The addresses, the pumps and the street network
    // as the workflow reads them; each address's nearest pump and its three legs; the two tables the steps make.
    const workflow=snowDeathsExample();
    const ready=async()=>[{subject:'urn:fieldwork:area:study',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];
    const run=await executeWorkflow(validateWorkflow(structuredClone(workflow)),ready);
    const node=id=>workflow.nodes.find(n=>n.id===id);
    const nearest=run.tables['nearest-on-foot'];
    const steps=['describe-deaths','describe-by-pump'].map(id=>{const table=run.outputs.find(o=>o.nodeId===`${id}-table`);
      return {id,settings:{columns:node(id).params.columns,by:node(id).params.by??null},
        table:{keys:table.keys,rows:table.rows.map(r=>({key:r.key,value:r.value}))}};});
    const network=node('network').params.data;
    return {fixture:{
      ...base('descriptive-snow-001','descriptive_statistics','Descriptive statistics: deaths at each address, by the nearest pump on foot, Soho 1854','src/descriptive-statistics.ts#describeTable; src/street-routes.ts'),
      declaredParameters:{semantics:'Nearest pump on foot: D1 the WGS84 geodesic from an address to its nearest junction, D3 from a pump\'s nearest junction to the pump, D2 the least total of the streets\' stated lengths between the two junctions (Dijkstra, each street followed in the direction the network lists it); the nearest pump the one whose D1 + D2 + D3 is least. Distances in metres. Then, as descriptive-hagelloch-001: for a column of numbers, in each group and in All, n, not recorded, mean, the sample standard deviation (n - 1), median, the mode and the values tied as mode, quartiles by Hyndman and Fan type 7, minimum and maximum. The mode is the smallest of the values that occur most often, and "values tied as mode" is how many occur that often; where no value occurs more than once neither has a value. Overall has no by column: All only.'},
      source:'examples/john-snow/points.json (Snow 1855, digitised by Robin Wilson) and examples/john-snow/network.json (OpenStreetMap contributors, ODbL; a present-day graph), as Fieldwork bundles them.',
      input:{addresses:node('locations').params.data.features.map(f=>({name:f.properties.name,DEATHS:f.properties.DEATHS,coordinates:f.geometry.coordinates})),
        pumps:node('pumps').params.data.features.map(f=>({name:f.properties.name,coordinates:f.geometry.coordinates})),
        network:{nodes:network.nodes,edges:network.edges.map(e=>({from:e.from,to:e.to,lengthM:e.lengthM}))},
        steps:steps.map(s=>({id:s.id,settings:s.settings}))},
      output:{nearest:nearest.rows.map(r=>({name:r.key.point_name,pump:r.key.nearest_name,d1:Number(r.key.d1),d2:Number(r.key.d2),d3:Number(r.key.d3),distance:r.value})),
        steps:steps.map(s=>({id:s.id,table:s.table}))}},files:{}};
  },
  async 'web-mercator-001'(){
    // RASTER INPUT READS WEB MERCATOR (0.20.0, 2026-12-16). Mercator grids whose cells each say where they are, row * 1000
    // + column, over Manila, Oslo, Cape Town, across the equator, at CHMv2's own cell of 1.19 m, and two tiles meeting on a
    // lattice centre; each read whole.
    const {writeArrayBuffer}=await import('geotiff');
    const R=6378137,xOf=lon=>lon*Math.PI/180*R,yOf=lat=>R*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
    // TWO TILES MEETING ON A LATTICE CENTRE (PR #60 review, 2026-12-16): the seam is put exactly on the centre of a lattice
    // row near 14.6° N, so the tile above it ends there and the tile below it starts there. The row belongs to the tile
    // below, whose first row it is; the tile above has no row under that centre at all. Read the two and the rows must be
    // the whole file's, each once.
    const cellDegrees=30/R*180/Math.PI,seamRow=Math.round(14.6/cellDegrees-0.5),ySeam=yOf((seamRow+0.5)*cellDegrees);
    const cases=[['manila',120.98,14.62,30,40,60],['oslo',10.7,59.95,30,40,60],['cape-town',18.42,-33.9,30,40,60],
      ['across-the-equator',36.8,0.004,30,30,30],['chmv2-cell',120.98,14.62,1.194328566955879,50,80],
      ['a tile above a seam',120.98,0,30,4,20,ySeam+20*30],['a tile below a seam',120.98,0,30,4,20,ySeam]];
    const input=[],output=[];
    for(const [name,lon,lat,cell,width,height,y] of cases){
      const origin=[xOf(lon),y??yOf(lat)],cells=new Float32Array(width*height);
      for(let r=0;r<height;r++)for(let c=0;c<width;c++)cells[r*width+c]=r*1000+c;
      const blob=new Blob([writeArrayBuffer(cells,{width,height,BitsPerSample:[32],SampleFormat:[3],SamplesPerPixel:[1],PhotometricInterpretation:1,
        ModelPixelScale:[cell,cell,0],ModelTiepoint:[0,0,0,origin[0],origin[1],0],GTModelTypeGeoKey:1,ProjectedCSTypeGeoKey:3857,GTRasterTypeGeoKey:1})]);
      const metadata=await inspectRaster(blob),{values}=await readRasterWindow(blob,metadata,[0,0,metadata.width,metadata.height]);
      input.push({name,origin,resolution:[cell,-cell],width,height});
      output.push({name,grid:{origin:metadata.origin,resolution:metadata.resolution,width:metadata.width,height:metadata.height},values:[...values]});
    }
    return {fixture:{
      ...base('web-mercator-001','raster_input','Raster input: a Web Mercator GeoTIFF read onto latitude and longitude','src/web-mercator.ts#mercatorGrid; src/web-mercator.ts#readMercatorWindow'),
      declaredParameters:{semantics:'A GeoTIFF in Web Mercator (EPSG:3857, sphere of radius 6,378,137 m) is read onto a grid of latitude and longitude (EPSG:4326): cells square in degrees, as wide in longitude as the file\'s columns, the first column starting where the file does; rows counted from the equator, and those kept whose centres lie in the file\'s span of latitude, (south, north]: a centre landing exactly on a file\'s edge belongs to the file BELOW it, where it is the first row, so two tiles meeting on a lattice centre keep every row once between them. Each cell takes the value of the file\'s cell under its centre (nearest neighbour). Cell values here are row * 1000 + column of the file.'},
      source:'Synthetic: each cell\'s value is its own row and column in the Mercator file.',
      input:{cases:input},output:{cases:output}},files:{}};
  },
  'sample-size-001'(){
    // HOW MANY TO STUDY (Study design 0.9.0; 2026-12-15). The worked cases of the program the formulas were taken from,
    // and cases at the edges: unequal groups, a protective effect, high power, a small population, many clusters.
    // A TOTAL BEYOND THE POPULATION (the last case; PR #60 review, 2026-12-16): the finite correction holds n under N, but a
    // design effect and rounding each cluster up can still ask for more people than there are, and the result says so.
    const surveys=[[999999,50,5,1,1,95],[999999,50,5,1,1,99.99],[10000,50,5,2,10,95],[500,20,3,1,1,95],[50000,5,1,1.5,30,90],[200,90,10,1,1,80],
      [50,50,5,2,10,95]]
      .map(([population,expectedPercent,marginPercent,designEffect,clusters,confidencePercent])=>{const inputs={population,expectedPercent,marginPercent,designEffect,clusters,confidencePercent};
        return {inputs,result:surveySampleSize(inputs)};});
    const two=(kind,confidencePercent,powerPercent,ratio,baselinePercent,effectKind,value)=>{
      const inputs={confidencePercent,powerPercent,ratio,baselinePercent,effect:{kind:effectKind,value}};
      return {kind,inputs,result:twoGroupSampleSize(kind,inputs)};};
    const groups=[two('two-groups',95,80,1,5,'odds ratio',24),two('two-groups',95,80,2,10,'odds ratio',2),
      two('two-groups',95,90,1,20,'risk ratio',0.5),two('two-groups',99,95,3,2,'risk ratio',3),two('two-groups',90,80,0.5,30,'percent',45),
      two('case-control',95,80,1,40,'odds ratio',10),two('case-control',95,80,2,20,'odds ratio',3),
      two('case-control',95,80,4,10,'odds ratio',0.4),two('case-control',90,85,1,60,'odds ratio',1.5)];
    // ASKS THAT HAVE NO ANSWER (PR #60 review, 2026-12-16). Each was computed before and gave a number: a power at or below
    // half the alpha made za + zb zero or negative, so Kelsey asked for no one at all; a case-control study was told it
    // could detect a risk ratio, which its own design cannot estimate; and a risk ratio over a baseline above 1/RR gives a
    // second proportion past 100%. Each is refused by name, with the message it gives.
    const refusedAsks=[['a power at half the alpha','two-groups',{confidencePercent:80,powerPercent:10,ratio:1,baselinePercent:20,effect:{kind:'odds ratio',value:2}}],
      ['a power below half the alpha','two-groups',{confidencePercent:90,powerPercent:4,ratio:1,baselinePercent:20,effect:{kind:'odds ratio',value:2}}],
      ['a case-control study asked for a risk ratio','case-control',{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:40,effect:{kind:'risk ratio',value:2}}],
      ['a risk ratio past 100%','two-groups',{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:40,effect:{kind:'risk ratio',value:3}}]]
      .map(([name,kind,inputs])=>{let refusal=null;
        try{twoGroupSampleSize(kind,inputs);}catch(error){refusal=error.message;}
        return {name,kind,inputs,refusal};});
    return {fixture:{
      ...base('sample-size-001','study_design','Study design: how many to study','src/sample-size.ts#surveySampleSize, twoGroupSampleSize'),
      declaredParameters:{semantics:'Survey: n0 = z^2 p(100-p)/e^2 with p and e in percent and z = qnorm(1-(1-c)/2); n = n0/(1+n0/N); per cluster ceil(deff n / clusters), rounded up once, at the end; total per cluster times clusters. Two groups: p1 from the effect (odds ratio: p0 OR/(1+p0(OR-1)); risk ratio: p0 RR; percent: as typed), r of the second group for each of the first, pbar = (p1 + r p0)/(1+r); Kelsey n1 = (za+zb)^2 pbar qbar (r+1)/(r d^2); Fleiss n1 = [za sqrt((r+1) pbar qbar) + zb sqrt(r p1 q1 + p0 q0)]^2/(r d^2); with continuity correction n1/4 (1+sqrt(1+2(r+1)/(n1 r |d|)))^2; za two-sided, zb = qnorm(power); first group ceil(n1), second ceil(r n1). A survey whose total exceeds the population is reported with beyondPopulation true: the finite correction holds n under N, but a design effect and rounding each cluster up can ask for more people than there are. Three asks are refused rather than answered: a power at or below (100 - c)/2, where za + zb is not positive; a case-control study asked for a risk ratio, which its design cannot estimate; and a risk ratio whose p1 = p0 RR is not a proportion.'},
      source:'Cases written here; the first of each kind is the worked case of the program the formulas were taken from.',
      input:{surveys:surveys.map(s=>s.inputs),groups:groups.map(g=>({kind:g.kind,inputs:g.inputs})),
        refusedAsks:refusedAsks.map(({name,kind,inputs})=>({name,kind,inputs}))},
      output:{surveys:surveys.map(s=>s.result),groups:groups.map(g=>g.result),
        refusedAsks:refusedAsks.map(({name,refusal})=>({name,refusal}))}},files:{}};
  },
  async 'two-by-two-tests-001'(){
    // TWO-BY-TWO'S TESTS AND ITS CONDITIONAL MLE (experiment 237, step 1; 2026-12-01). Snow's people as the South London
    // workflow derives them, and small tables chosen for their edges: symmetric, ties in the two-sided ordering, a zero
    // cell each way, small expected counts, no case at all. Each table is computed as the step computes it.
    const path=new URL('../../example-1855-cholera-south-london/fieldwork-project.json.gz',import.meta.url);
    const bundle=readBundle(path);
    const workflow=bundle.workflows.find(w=>w.document?.name==='Were deaths more common with one water supply than the other?').document;
    const step=workflow.nodes.find(n=>n.id==='estimates'),from=workflow.edges.find(e=>e.to==='estimates'&&e.port==='records').from;
    const people=(await executeWorkflow(structuredClone(workflow),{reason:async()=>({conclusions:[]})})).tables[from];
    const {label:_label,...snowRequest}=step.params;
    const small=(a,b,c,d)=>({kind:'data-table',keys:['exposure','outcome'],valueField:'subjects',rowCount:4,missingValueCount:0,
      rows:[['exposed','case',a],['exposed','non-case',b],['unexposed','case',c],['unexposed','non-case',d]].map(([exposure,outcome,value])=>({key:{exposure,outcome},value}))});
    const smallRequest={exposureColumn:'exposure',exposed:'exposed',unexposed:'unexposed',outcomeColumn:'outcome',caseValue:'case',nonCaseValue:'non-case',level:95};
    const cases=[['Snow, people',people,snowRequest],
      ...[['symmetric',3,1,1,3],['ties in the ordering',2,3,3,2],['a zero in a',0,10,2,8],['a zero in b',3,0,1,3],
        ['small expected counts',1,9,5,5],['moderate',21,27,27,25],['larger',120,80,90,110],['no case',0,10,0,12]]
        .map(([name,a,b,c,d])=>[name,small(a,b,c,d),smallRequest])];
    const tables=cases.map(([name,table,request])=>{const r=computeTwoByTwo(table,request);
      return {name,level:request.level,cells:r.cells,expected:r.expected,
        tests:r.tests.map(({name,statistic,oneTailed,twoTailed,method,conventionalLabel,conventionalLabelSource,unavailable})=>
          ({name,statistic,oneTailed,twoTailed,method,conventionalLabel,conventionalLabelSource,unavailable})),
        conditional:r.estimates.filter(e=>e.name==='odds ratio, conditional MLE').map(({value,lower,upper,method,unavailable})=>({value,lower,upper,method,unavailable}))};});
    return {fixture:{
      ...base('two-by-two-tests-001','two_by_two','Two-by-two table: its tests and its conditional MLE','src/two-by-two.ts#computeTwoByTwo, twoByTwoTests'),
      declaredParameters:{semantics:'For each table: Pearson\'s, the Mantel-Haenszel and Yates\' chi-squares with the p of a chi-square on one degree of freedom; Fisher\'s exact test one- and two-tailed, one-tailed the smaller tail; the mid-P exact test one-tailed, the smaller tail with half the observed table\'s probability; the conditional maximum-likelihood odds ratio with its Fisher and mid-P exact intervals at the stated level. No test has a value where no subject is a case or none is not.'},
      source:'John Snow, On the Mode of Communication of Cholera, 2nd ed., 1855, Tables VIII and XII as the South London people workflow derives them; and eight small tables written here.',
      input:{tables:cases.map(([name,table])=>({name,rows:table.rows}))},
      output:{tables}},files:{}};
  },
  async 'two-by-two-strata-001'(){
    // TWO-BY-TWO'S STRATA AND MATCHED PAIRS (experiment 237, steps 2 and 3; lab check 58). Three worked examples' own
    // line lists at their pinned commits, read with Fieldwork's CSV reader and stratified as the dialog would: Oswego's
    // illness by vanilla ice cream within sex; MERS's deaths by sex within age class; Salmonella's melon within sex, its
    // panel controls matched on sex and age group. And two built tables: three strata of counts, and a line list of
    // matched pairs with one set of two controls. Each computed as the step computes it.
    const {execFileSync}=await import('node:child_process');
    const {parseCSV}=await import('../build/input-data.js');
    const pins=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples;
    const lineList=(id,dir,path,columns)=>{const pin=pins.find(e=>e.id===id);
      if(!existsSync(new URL(`../../${dir}/`,import.meta.url)))throw new Error(`${dir} is not on this machine beside this repository.`);
      const text=execFileSync('git',['-C',new URL(`../../${dir}/`,import.meta.url).pathname,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString();
      const csv=parseCSV(text,1e6,1e9),at=Object.fromEntries(csv.headers.map((h,i)=>[h,i]));
      const rows=csv.rows.map(r=>({key:Object.fromEntries(columns.map(c=>[c,(r[at[c]]??'').trim()])),value:1}));
      return {table:{kind:'data-table',keys:columns,valueField:'n',rowCount:rows.length,missingValueCount:0,rows},source:`${dir} at ${pin.commit}, ${path}`};};
    const counts=[['young',10,90,5,95],['old',30,70,12,88],['mid',8,40,4,50]].flatMap(([age,a,b,c,d])=>
      [['y','ill',a],['y','well',b],['n','ill',c],['n','well',d]].map(([e,o,value])=>({key:{age,e,o},value})));
    const pairs=[];let k=0;const pair=(ce,ke)=>{k++;pairs.push({key:{set:`s${k}`,e:ce?'y':'n',o:'case'},value:1},{key:{set:`s${k}`,e:ke?'y':'n',o:'control'},value:1});};
    for(let i=0;i<10;i++)pair(1,1);for(let i=0;i<15;i++)pair(1,0);for(let i=0;i<5;i++)pair(0,1);for(let i=0;i<20;i++)pair(0,0);
    pairs.push({key:{set:'x1',e:'y',o:'case'},value:1},{key:{set:'x1',e:'n',o:'control'},value:1},{key:{set:'x1',e:'n',o:'control'},value:1});
    const oswego=lineList('urn:fieldwork:example:oswego-1940','example-1940-oswego-church-supper','data/oswego-line-list.csv',['Sex','Ill','Ice cream (vanilla)']);
    const mers=lineList('urn:fieldwork:example:mers-korea-2015','example-2015-mers-korea','data/mers_korea_2015_linelist.csv',['age_class','sex','outcome']);
    const salmonella=lineList('urn:fieldwork:example:salmonella-germany-2021','example-2021-salmonella-germany','data/Complete_dataset_Luczynska_et_al_2022.csv',['sex','fall','melone2']);
    const cases=[
      ['three strata of counts','strata',{kind:'data-table',keys:['age','e','o'],valueField:'n',rowCount:counts.length,missingValueCount:0,rows:counts},
        {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,stratumColumn:'age'},'written here'],
      ['a stratum where everyone is a case','strata',{kind:'data-table',keys:['s','e','o'],valueField:'n',rowCount:8,missingValueCount:0,
        rows:[['p',10,90,5,95],['q',100,0,10,0]].flatMap(([s,a,b,c,d])=>[['y','ill',a],['y','well',b],['n','ill',c],['n','well',d]].map(([e,o,value])=>({key:{s,e,o},value})))},
        {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,stratumColumn:'s'},'Copilot\'s review of PR #16'],
      ['Oswego: ill by vanilla ice cream, within sex','strata',oswego.table,
        {exposureColumn:'Ice cream (vanilla)',exposed:'Y',unexposed:'N',outcomeColumn:'Ill',caseValue:'Y',nonCaseValue:'N',level:95,rowsAreSubjects:true,stratumColumn:'Sex'},oswego.source],
      ['MERS: died by sex, within age class','strata',mers.table,
        {exposureColumn:'sex',exposed:'M',unexposed:'F',outcomeColumn:'outcome',caseValue:'Dead',nonCaseValue:'Alive',level:95,rowsAreSubjects:true,stratumColumn:'age_class'},mers.source],
      ['Salmonella: melon among cases and classical controls, within sex','strata',salmonella.table,
        {exposureColumn:'melone2',exposed:'1',unexposed:'0',outcomeColumn:'fall',caseValue:'1',nonCaseValue:'0',level:95,rowsAreSubjects:true,stratumColumn:'sex'},salmonella.source],
      ['matched pairs, one set of two controls','pairs',{kind:'data-table',keys:['set','e','o'],valueField:'n',rowCount:pairs.length,missingValueCount:0,rows:pairs},
        {exposureColumn:'e',exposed:'y',unexposed:'n',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:95,rowsAreSubjects:true,matchColumn:'set'},'written here']];
    const output=cases.map(([name,kind,table,request,source])=>{const r=computeTwoByTwo(table,request);
      const extra=r.estimates.filter(e=>/Mantel-Haenszel|matched pairs/.test(e.name)).map(({name,value,lower,upper,method})=>({name,value,lower,upper,method}));
      const tests=r.tests.filter(t=>/across strata|McNemar|matched pairs/.test(t.name)).map(({name,statistic,twoTailed,method})=>({name,statistic,twoTailed,method}));
      return {name,kind,source,declared:request,fieldwork:{estimates:extra,tests,
        ...(r.strata?{strata:r.strata.strata.map(x=>({value:x.value,cells:[x.cells.exposedCases,x.cells.exposedNonCases,x.cells.unexposedCases,x.cells.unexposedNonCases]}))}:{}),
        ...(r.matched?{pairs:r.matched.pairs}:{})}};});
    return {fixture:{
      ...base('two-by-two-strata-001','two_by_two','Two-by-two table: strata and matched pairs','src/two-by-two.ts#computeTwoByTwo; src/two-by-two-strata.ts; src/two-by-two-matched.ts'),
      declaredParameters:{semantics:'Strata: each value of the stratum column a table of its own; across them the Mantel-Haenszel odds ratio with the Robins-Breslow-Greenland interval, the Mantel-Haenszel risk ratio with the Greenland-Robins interval, the Mantel-Haenszel chi-square uncorrected and corrected, Breslow-Day with and without Tarone\'s correction. Matched sets: sets of one case and one control are pairs; the matched odds ratio is case-only over control-only pairs, with its exact interval at 95%; McNemar uncorrected and corrected; the exact and mid-P two-sided p values.'},
      source:'Oswego, MERS-CoV and Salmonella worked examples at their pinned commits, and two tables written here.',
      input:Object.fromEntries(cases.map(([name,,table])=>[name,table.rows])),
      output:{cases:output}},files:{}};
  },
  async 'two-by-two-impact-001'(){
    // WHAT A CONTRAST MEANS FOR THE CASES, AND THE TREND OVER SCORED LEVELS (fepi-2, Two-by-two 0.11.0; lab check 82).
    // Oswego's foods under a declared cohort design, each with its share of cases exposed and its fractions;
    // the endometrial study's oestrogen use under a declared case-control design, the fractions read from the odds
    // ratio; a protective table written here. Then the trend: the endometrial study's two published dose variables,
    // dur and cest, Sierra Leone's measles doses against the laboratory result, and the kernel's own reference rows.
    // Each computed as the step computes it.
    const {execFileSync}=await import('node:child_process');
    const {parseCSV}=await import('../build/input-data.js');
    const {impactOf,trendOf}=await import('../build/two-by-two-impact.js');
    const {computeExposures}=await import('../build/exposure-table.js');
    const pins=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples;
    const lineList=(id,dir,path,columns)=>{const pin=pins.find(e=>e.id===id);
      if(!existsSync(new URL(`../../${dir}/`,import.meta.url)))throw new Error(`${dir} is not on this machine beside this repository.`);
      const text=execFileSync('git',['-C',new URL(`../../${dir}/`,import.meta.url).pathname,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString();
      const csv=parseCSV(text,1e6,1e9),at=Object.fromEntries(csv.headers.map((h,i)=>[h,i]));
      const rows=csv.rows.map(r=>({key:Object.fromEntries(columns.map(c=>[c,(r[at[c]]??'').trim()])),value:1}));
      return {table:{kind:'data-table',keys:columns,valueField:'n',rowCount:rows.length,missingValueCount:0,rows},source:`${dir} at ${pin.commit}, ${path}`};};
    const declared=design=>({design,licence:DESIGN_LICENCES[design],included:DESIGN_LICENCES[design].estimates,withheld:[]});
    const FOODS=['Baked ham','Spinach','Mashed potato','Cabbage salad','Jello','Rolls','Brown bread','Milk','Coffee','Water','Cakes','Ice cream (vanilla)','Ice cream (chocolate)','Fruit salad'];
    const oswego=lineList('urn:fieldwork:example:oswego-1940','example-1940-oswego-church-supper','data/oswego-line-list.csv',['Ill',...FOODS]);
    const endo=lineList('urn:fieldwork:example:los-angeles-endometrial-1976','example-1976-los-angeles-endometrial','data/bdendo11.csv',['d','est','dur','cest']);
    const measles=lineList('urn:fieldwork:example:sierra-leone-measles','example-2019-sierra-leone-measles','data/measles-sierra-leone-semisynthetic.csv',['MEA Routine measles doses','LRS Specimen test 01 - result']);
    const lead=r=>{const e=r.estimates.find(x=>(x.name==='risk ratio'||x.name==='odds ratio')&&x.value!==null);return e?{name:e.reportedAs??e.name,value:e.value,lower:e.lower,upper:e.upper}:null;};
    // NO DESIGN DECLARED (PR #24's review): the table as computed, read under nothing, so only the share of cases exposed.
    const impactCase=(name,table,request,design,source)=>{const computed=computeTwoByTwo(table,request);
      const r=design?readUnderDesign(computed,declared(design)):computed;const i=impactOf(r);
      return {name,kind:'impact',source,design,declared:request,
        fieldwork:{cells:[r.cells.exposedCases,r.cells.exposedNonCases,r.cells.unexposedCases,r.cells.unexposedNonCases],ratio:lead(r),
          casesExposed:i.casesExposed,measures:i.measures.map(({name,value,lower,upper})=>({name,value,lower,upper})),
          ...(i.unavailable?{unavailable:i.unavailable}:{})}};};
    const oswegoRequest={exposed:'Y',unexposed:'N',outcomeColumn:'Ill',caseValue:'Y',nonCaseValue:'N',level:95,rowsAreSubjects:true};
    const screen=computeExposures(oswego.table,{...oswegoRequest,exposureColumn:FOODS[0]},FOODS,r=>readUnderDesign(r,declared('cohort')));
    const protective=[['Y','ill',5],['Y','well',95],['N','ill',25],['N','well',75]].map(([e,o,value])=>({key:{e,o},value}));
    // A PROTECTIVE CASE-CONTROL TABLE (PR #24's review): the prevented fraction read from an odds ratio below 1.
    const protectiveControls=[['Y','case',20],['Y','control',60],['N','case',80],['N','control',40]].map(([e,o,value])=>({key:{e,o},value}));
    const cases=[
      ...screen.rows.filter(row=>row.result).map(row=>impactCase(`Oswego: ${row.column}`,oswego.table,{...oswegoRequest,exposureColumn:row.column},'cohort',oswego.source)),
      impactCase('Endometrial: oestrogen use, unmatched',endo.table,{exposureColumn:'est',exposed:'Yes',unexposed:'No',outcomeColumn:'d',caseValue:'1',nonCaseValue:'0',level:95,rowsAreSubjects:true},'case-control',endo.source),
      impactCase('a protective exposure',{kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,rows:protective},
        {exposureColumn:'e',exposed:'Y',unexposed:'N',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95},'cohort','written here'),
      impactCase('a protective exposure, case-control',{kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,rows:protectiveControls},
        {exposureColumn:'e',exposed:'Y',unexposed:'N',outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:95},'case-control','written here'),
      impactCase('Oswego: Ice cream (vanilla), no design declared',oswego.table,{...oswegoRequest,exposureColumn:'Ice cream (vanilla)'},null,oswego.source)];
    const trendCase=(name,table,request,scores,source)=>{const t=trendOf(table,request,scores);
      return {name,kind:'trend',source,declared:{...request,trendScores:scores},
        fieldwork:{levels:t.levels.map(({value,score,cases,nonCases,oddsRatio})=>({value,score,cases,nonCases,oddsRatio})),chiSquare:t.chiSquare,p:t.p}};};
    const scored=n=>Array.from({length:n},(_,k)=>({value:String(k),score:k}));
    const reference=[['0',10,90],['1',20,80],['2',30,70],['3',40,60]].flatMap(([s,a,b])=>[{key:{s,o:'ill'},value:a},{key:{s,o:'well'},value:b}]);
    // SCORES UNEVENLY SPACED AND WRITTEN OUT OF ORDER, AND A LEVEL WITH NO CASES (PR #24's review): the weighting beyond
    // 0..k-1, the sort, and an odds ratio of 0 against the lowest level.
    const uneven=[['0',10,90],['1',0,50],['2',30,70],['3',45,55]].flatMap(([s,a,b])=>[{key:{s,o:'ill'},value:a},{key:{s,o:'well'},value:b}]);
    const unevenScores=[{value:'3',score:10},{value:'0',score:0},{value:'2',score:4},{value:'1',score:1.5}];
    const endoTrend=column=>({exposureColumn:column,exposed:'1',unexposed:'0',outcomeColumn:'d',caseValue:'1',nonCaseValue:'0',level:95,rowsAreSubjects:true});
    cases.push(
      trendCase('Endometrial: duration of use, dur 0 to 4',endo.table,endoTrend('dur'),scored(5),endo.source),
      trendCase('Endometrial: dose, cest 0 to 3',endo.table,endoTrend('cest'),scored(4),endo.source),
      trendCase('Sierra Leone: routine measles doses 0 to 4, against the laboratory result',measles.table,
        {exposureColumn:'MEA Routine measles doses',exposed:'4',unexposed:'0',outcomeColumn:'LRS Specimen test 01 - result',caseValue:'Positive',nonCaseValue:'Negative',level:95,rowsAreSubjects:true},scored(5),measles.source),
      trendCase('the kernel\'s reference rows',{kind:'data-table',keys:['s','o'],valueField:'n',rowCount:8,missingValueCount:0,rows:reference},
        {exposureColumn:'s',exposed:'3',unexposed:'0',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95},scored(4),'kernel/src/lib.rs, chi_square_for_trend_matches_independent_reference_values'),
      trendCase('scores unevenly spaced, out of order, one level with no cases',{kind:'data-table',keys:['s','o'],valueField:'n',rowCount:8,missingValueCount:0,rows:uneven},
        {exposureColumn:'s',exposed:'3',unexposed:'0',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95},unevenScores,'written here'));
    return {fixture:{
      ...base('two-by-two-impact-001','two_by_two','Two-by-two table: impact measures and the chi-square for trend','src/two-by-two-impact.ts#impactOf; src/two-by-two-impact.ts#trendOf; kernel/src/lib.rs#trend_chi_square'),
      declaredParameters:{semantics:'Impact: a/(a+c) the share of cases exposed; under a declared design, with R the risk ratio a cohort reports or the odds ratio a case-control study reports, (R-1)/R the attributable fraction among the exposed with the ratio\'s bounds carried through, and a/(a+c)(R-1)/R the population attributable fraction (Miettinen 1974) where R > 1; 1-R the prevented fraction among the exposed, its bounds 1-U and 1-L, where R < 1. Trend: levels sorted by score; each level\'s odds ratio against the lowest-scored; the extended Mantel-Haenszel chi-square for linear trend (Mantel 1963), variance with N - 1, and its p on one degree of freedom. A row with an empty value in either column is in no level.'},
      source:'Oswego, Los Angeles endometrial and Sierra Leone measles worked examples at their pinned commits, a table written here, and the kernel\'s reference rows.',
      input:{oswego:oswego.table.rows,endometrial:endo.table.rows,measles:measles.table.rows,'a protective exposure':protective,
        'a protective exposure, case-control':protectiveControls,'the kernel\'s reference rows':reference,
        'scores unevenly spaced, out of order, one level with no cases':uneven},
      output:{cases}},files:{}};
  },
  async 'two-by-two-paf-screening-001'(){
    // THE POPULATION FRACTION'S INTERVAL AND FARRINGTON'S SCREENING METHOD (fepi-3, Two-by-two 0.11.0; lab check 85),
    // built after check 82's fixture and so not covered by it. Oswego's foods under a declared cohort design and the
    // endometrial study's oestrogen use under case-control, at each interval level; tables written here for the edges: a
    // cohort with no exposed non-case, a larger case-control table, an unexposed case of 0 under each design. Then the
    // screening method on tables written here, the coverage typed as a practitioner types it, reaching every rule: no
    // vaccinated case, no unvaccinated case, no cases, a coverage of 0, 100 and outside them, each level, no design
    // declared, and a diagnostic-accuracy design, under which it is not computed. Each computed as the step computes it.
    const {execFileSync}=await import('node:child_process');
    const {parseCSV}=await import('../build/input-data.js');
    const {impactOf}=await import('../build/two-by-two-impact.js');
    const pins=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples;
    const lineList=(id,dir,path,columns)=>{const pin=pins.find(e=>e.id===id);
      if(!existsSync(new URL(`../../${dir}/`,import.meta.url)))throw new Error(`${dir} is not on this machine beside this repository.`);
      const text=execFileSync('git',['-C',new URL(`../../${dir}/`,import.meta.url).pathname,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString();
      const csv=parseCSV(text,1e6,1e9),at=Object.fromEntries(csv.headers.map((h,i)=>[h,i]));
      const rows=csv.rows.map(r=>({key:Object.fromEntries(columns.map(c=>[c,(r[at[c]]??'').trim()])),value:1}));
      return {table:{kind:'data-table',keys:columns,valueField:'n',rowCount:rows.length,missingValueCount:0,rows},source:`${dir} at ${pin.commit}, ${path}`};};
    const declared=design=>({design,licence:DESIGN_LICENCES[design],included:DESIGN_LICENCES[design].estimates,withheld:[]});
    const FOODS=['Baked ham','Spinach','Mashed potato','Cabbage salad','Jello','Rolls','Brown bread','Milk','Coffee','Water','Cakes','Ice cream (vanilla)','Ice cream (chocolate)','Fruit salad'];
    const oswego={...lineList('urn:fieldwork:example:oswego-1940','example-1940-oswego-church-supper','data/oswego-line-list.csv',['Ill',...FOODS]),input:'oswego'};
    const endo={...lineList('urn:fieldwork:example:los-angeles-endometrial-1976','example-1976-los-angeles-endometrial','data/bdendo11.csv',['d','est','dur','cest']),input:'endometrial'};
    const written=cells=>{const rows=[['Y','case',cells[0]],['Y','non-case',cells[1]],['N','case',cells[2]],['N','non-case',cells[3]]].map(([e,o,value])=>({key:{e,o},value}));
      return {table:{kind:'data-table',keys:['e','o'],valueField:'n',rowCount:4,missingValueCount:0,rows},source:'written here',input:cells};};
    const writtenRequest={exposureColumn:'e',exposed:'Y',unexposed:'N',outcomeColumn:'o',caseValue:'case',nonCaseValue:'non-case'};
    const lead=r=>{const e=r.estimates.find(x=>(x.name==='risk ratio'||x.name==='odds ratio')&&x.value!==null);return e?{name:e.name,value:e.value}:null;};
    const one=(name,data,request,design)=>{const computed=computeTwoByTwo(data.table,request);
      const r=design?readUnderDesign(computed,declared(design)):computed,i=impactOf(r);
      return {name,source:data.source,input:data.input,design,declared:request,
        fieldwork:{cells:[r.cells.exposedCases,r.cells.exposedNonCases,r.cells.unexposedCases,r.cells.unexposedNonCases],ratio:lead(r),
          measures:i.measures.map(({name,value,lower,upper,intervalUnavailable})=>({name,value,lower,upper,...(intervalUnavailable?{intervalUnavailable}:{})})),
          ...(i.unavailable?{unavailable:i.unavailable}:{}),...(i.screeningUnavailable?{screeningUnavailable:i.screeningUnavailable}:{})}};};
    const oswegoRequest=(food,level)=>({exposureColumn:food,exposed:'Y',unexposed:'N',outcomeColumn:'Ill',caseValue:'Y',nonCaseValue:'N',level,rowsAreSubjects:true});
    const endoRequest=level=>({exposureColumn:'est',exposed:'Yes',unexposed:'No',outcomeColumn:'d',caseValue:'1',nonCaseValue:'0',level,rowsAreSubjects:true});
    const cases=[
      ...FOODS.map(food=>one(`Oswego: ${food}, cohort, 95%`,oswego,oswegoRequest(food,95),'cohort')),
      ...[90,99].map(level=>one(`Oswego: Ice cream (vanilla), cohort, ${level}%`,oswego,oswegoRequest('Ice cream (vanilla)',level),'cohort')),
      ...[90,95,99].map(level=>one(`Endometrial: oestrogen use, case-control, ${level}%`,endo,endoRequest(level),'case-control')),
      one('no exposed non-case, cohort',written([10,0,5,45]),{...writtenRequest,level:95},'cohort'),
      one('a larger case-control table',written([300,100,200,400]),{...writtenRequest,level:95},'case-control'),
      one('no unexposed case, cohort',written([12,8,0,30]),{...writtenRequest,level:95},'cohort'),
      one('no unexposed case, case-control',written([12,8,0,30]),{...writtenRequest,level:95},'case-control'),
      ...[[20,30,80,70,60,95],[20,30,80,70,60,90],[20,30,80,70,60,99],[45,10,5,40,85,95],[3,0,97,0,40,95],[0,10,40,10,50,95],
          [40,10,0,10,50,95],[0,10,0,10,50,95],[20,30,80,70,0,95],[20,30,80,70,100,95],[20,30,80,70,-5,95],[20,30,80,70,120,95]]
        .map(([a,b,c,d,coverage,level])=>one(`screening: a ${a}, c ${c}, coverage ${coverage}%, ${level}%`,written([a,b,c,d]),
          {...writtenRequest,level,populationCoverage:coverage},'cohort')),
      one('screening, no design declared',written([20,30,80,70]),{...writtenRequest,level:95,populationCoverage:60},null),
      one('screening, a diagnostic-accuracy design',written([20,30,80,70]),{...writtenRequest,level:95,populationCoverage:60},'diagnostic-accuracy')];
    return {fixture:{
      ...base('two-by-two-paf-screening-001','two_by_two','Two-by-two table: the population fraction\'s interval and the screening method','src/two-by-two-impact.ts#impactOf; src/two-by-two-impact.ts#pafInterval; src/two-by-two-impact.ts#screeningMethod'),
      declaredParameters:{intervalLevels:[90,95,99],
        semantics:'The population attributable fraction, a/(a+c)(R-1)/R where R > 1, R the risk ratio a cohort reports or the odds ratio a case-control study reports, with its interval by the delta method on ln(1 - PAF): case-control, 1 - PAF = (c/m1)/(d/m0), the unexposed shares of cases and non-cases, each binomial; cohort, 1 - PAF = (c/m1)(N/n0), the exposed and unexposed groups binomial with their sizes fixed. Bounds 1 - exp(ln(1 - PAF) +/- z SE), none where a cell divided by is 0. The screening method (Farrington 1993), where a coverage is typed and the design is not diagnostic accuracy: VE = 1 - [PCV/(1 - PCV)][(1 - PPV)/PPV], PCV = a/(a+c), PPV the coverage, Wald\'s interval on logit PCV with PPV known; 100% with no interval where no case is vaccinated; none, with the reason, where no case is unvaccinated, there are no cases, or the coverage is not above 0 and below 100.'},
      source:'Oswego and Los Angeles endometrial worked examples at their pinned commits, and tables written here.',
      input:{oswego:oswego.table.rows,endometrial:endo.table.rows},
      output:{cases}},files:{}};
  },
  async 'case-series-completeness-001'(){
    // REPORTING COMPLETENESS BY PERIOD (fepi-4, Cases by period 0.17.0; lab check 86). The syndromic example's visits at
    // the commit Fieldwork pins, by week and facility, against its register of three facilities, as its 6th workflow
    // runs them, and against no register; then tables written here to reach every rule: a count of 0 is a report, a
    // week with no record at all, a register unit that never reports, a unit the register lacks, a record with no unit,
    // blanks in the register, an undated record, weeks from Sunday, months, and a record spanning several weeks, which
    // reports for its unit in each. Computed as the step computes it: caseSeriesFromTable, then reportingCompleteness.
    const {caseSeriesFromTable}=await import('../build/case-series.js');
    const {reportingCompleteness,registerUnits}=await import('../build/reporting-completeness.js');
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples
      .find(e=>e.id==='urn:fieldwork:example:syndromic-surveillance-2026');
    const repo=new URL('../../example-2026-syndromic-surveillance/',import.meta.url).pathname;
    if(!existsSync(repo))throw new Error('example-2026-syndromic-surveillance is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const at=path=>execFileSync('git',['-C',repo,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString();
    const lines=text=>{const [head,...rest]=text.trim().split(/\r?\n/),cols=head.split(',');
      return rest.map(l=>Object.fromEntries(l.split(',').map((v,i)=>[cols[i],v])));};
    const visits=lines(at('data/visits.csv')).map(v=>({visit_id:v.visit_id,date:v.date,facility:v.facility}));
    const facilities=lines(at('data/facilities.csv'));
    const table=(keys,valueField,rows)=>({kind:'data-table',keys,valueField,rowCount:rows.length,missingValueCount:0,rows});
    const scenario=(name,records,source,options,register)=>{
      const keys=Object.keys(records[0]).filter(k=>k!=='n');
      const data=table(keys,options.rowAsCase?'n':'n',records.map(r=>({key:Object.fromEntries(keys.map(k=>[k,r[k]])),value:options.rowAsCase?1:r.n})));
      const series=caseSeriesFromTable(data,options);
      const reg=register?{column:register.column,units:registerUnits(table([register.column],'note',register.rows.map(u=>({key:{[register.column]:u},value:''}))),register.column)}:undefined;
      const c=reportingCompleteness(series.reporting.periods,{unitField:series.reporting.unitField,unitlessRecords:series.reporting.unitlessRecords,
        ...(options.target!==undefined?{target:options.target}:{}),...(reg?{register:reg}:{})});
      return {name,source,declared:{...options,...(register?{register:register.rows,registerColumn:register.column}:{})},records,
        fieldwork:{expectedFrom:c.expectedFrom,expectedUnits:c.expectedUnits,target:c.target,notInRegister:c.notInRegister,
          unitlessRecords:c.unitlessRecords,periods:c.periods}};};
    const weekly={dateField:'date',dateKind:'other',period:'week',source:'table',rowAsCase:true,caseId:'visit_id',unitField:'facility'};
    const counts=[['2026-03-04','A',3],['2026-03-04','B',0],['2026-03-04','C',2],['2026-03-12','A',1],['2026-03-12','X',4],
      ['2026-03-12','',2],['2026-03-25','B',5],['2026-03-25','C',1],['2026-03-25','D',0],['','D',1]].map(([date,unit,n])=>({date,unit,n}));
    const countsOptions=period=>({dateField:'date',dateKind:'report',period,source:'table',unitField:'unit'});
    const spans=[['s1','2026-01-05','2026-01-20','Z'],['s2','2026-01-13','','Y'],['s3','2026-02-02','2026-02-03','Y']]
      .map(([id,date,end,unit])=>({id,date,end,unit}));
    const cases=[
      scenario('syndromic visits by week, against the register',visits,`example-2026-syndromic-surveillance at ${pin.commit}`,weekly,{column:'facility',rows:facilities.map(f=>f.facility)}),
      scenario('syndromic visits by week, no register',visits,`example-2026-syndromic-surveillance at ${pin.commit}`,weekly),
      scenario('counts by week from Sunday, against a register with blanks and a unit that never reports',counts,'written here',
        {...countsOptions('week-sunday'),target:50},{column:'unit',rows:['A','B','C','D','E','',' ']}),
      scenario('counts by week from Monday, no register, target 100',counts,'written here',{...countsOptions('week'),target:100}),
      scenario('counts by month, against the register',counts,'written here',countsOptions('month'),{column:'unit',rows:['A','B','C','D']}),
      scenario('a record spanning weeks reports in each',spans,'written here',
        {dateField:'date',dateKind:'other',period:'week',source:'table',rowAsCase:true,caseId:'id',endField:'end',openUntil:'2026-01-25',unitField:'unit'},
        {column:'unit',rows:['Y','Z']})];
    return {fixture:{
      ...base('case-series-completeness-001','case_series','Cases by period: reporting completeness by period','src/case-series.ts#caseSeriesFromTable; src/reporting-completeness.ts#reportingCompleteness; src/reporting-completeness.ts#registerUnits'),
      declaredParameters:{defaultTarget:80,
        semantics:'Each record is in the period of its date (a week keyed by the Monday before, or the Sunday before for week-sunday; a month as YYYY-MM), and a record with an end in every period from its date to its end. A unit reports in a period where at least one of its records is there, a count of 0 included. Periods run from the first to the last with any record, an empty one kept. The expected units are the register\'s, its column\'s values trimmed, blanks left out, or, with no register, every unit seen in the series. Each period: expected, the expected units reporting, completeness = reporting / expected x 100 (null where none expected), the expected units silent in order, and below the target where completeness < target (80 unless stated). Units with records that the register lacks are named and counted in no period; a dated record with no unit counts as no unit\'s report; an undated record is in no period and is not counted as unitless.'},
      source:'The syndromic example at its pinned commit, and tables written here.',
      output:{cases}},files:{}};
  },
  async 'two-by-two-endometrial-001'(){
    // THE MATCHED CANCER EXAMPLE'S PAIRS (experiment 239; lab check 59): the 63 pairs of the Los Angeles endometrial
    // cancer example at its pinned commit, read with Fieldwork's CSV reader, computed as its Two-by-two step computes them.
    const {execFileSync}=await import('node:child_process');
    const {parseCSV}=await import('../build/input-data.js');
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:los-angeles-endometrial-1976');
    const dir='example-1976-los-angeles-endometrial',path='data/bdendo11.csv',columns=['set','d','est'];
    if(!existsSync(new URL(`../../${dir}/`,import.meta.url)))throw new Error(`${dir} is not on this machine beside this repository.`);
    const text=execFileSync('git',['-C',new URL(`../../${dir}/`,import.meta.url).pathname,'show',`${pin.commit}:${path}`],{maxBuffer:1<<30,env:OWN_REPO_ENV}).toString();
    const csv=parseCSV(text,1e6,1e9),at=Object.fromEntries(csv.headers.map((h,i)=>[h,i]));
    const rows=csv.rows.map(r=>({key:Object.fromEntries(columns.map(c=>[c,(r[at[c]]??'').trim()])),value:1}));
    const request={exposureColumn:'est',exposed:'Yes',unexposed:'No',outcomeColumn:'d',caseValue:'1',nonCaseValue:'0',level:95,rowsAreSubjects:true,matchColumn:'set'};
    const r=computeTwoByTwo({kind:'data-table',keys:columns,valueField:'n',rowCount:rows.length,missingValueCount:0,rows},request);
    return {fixture:{
      ...base('two-by-two-endometrial-001','two_by_two','Two-by-two table: matched pairs, the endometrial cancer example','src/two-by-two.ts#computeTwoByTwo; src/two-by-two-matched.ts'),
      declaredParameters:{request,semantics:'Sets of one case and one control are pairs; the matched odds ratio is case-only over control-only pairs, with its exact interval at 95% from the binomial distribution of the discordant pairs; McNemar uncorrected and corrected.'},
      source:`${dir} at ${pin.commit}, ${path}: the R package Epi's bdendo11, from Breslow and Day (IARC, 1980), Appendix III`,
      input:{rows},
      output:{pairs:r.matched.pairs,included:r.matched.included,sets:r.matched.sets,
        estimates:r.estimates.filter(e=>/matched pairs/.test(e.name)).map(({name,value,lower,upper,method})=>({name,value,lower,upper,method})),
        tests:r.tests.filter(t=>/McNemar|matched pairs/.test(t.name)).map(({name,statistic,twoTailed,method})=>({name,statistic,twoTailed,method}))}},files:{}};
  },
  async 'chains-mers-001'(){
    // TRANSMISSION CHAINS ON THE MERS LINE LIST (2026-12-01, lab check 56), the step's own output and its input rows, as
    // the example repository pins them.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:mers-korea-2015');
    const repo=new URL('../../example-2015-mers-korea/',import.meta.url).pathname;
    if(!existsSync(repo))throw new Error('example-2015-mers-korea is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const doc=JSON.parse(gunzipSync(execFileSync('git',['-C',repo,'show',`${pin.commit}:fieldwork-project.json.gz`],{maxBuffer:1<<30,env:OWN_REPO_ENV})));
    const {validateWorkflow}=await import('../build/core.js');
    const {transmissionChains}=await import('../build/transmission-chains.js');
    const {hydrateWorkflow}=await import('../build/project.js');
    const found=doc.workflows.map(x=>hydrateWorkflow(x.document.workflow??x.document,doc.payloads??{},true)).find(w=>w.nodes.some(n=>n.type==='transmission_chains'));
    if(!found)throw new Error('The MERS example has no Transmission chains step.');
    const node=found.nodes.find(n=>n.type==='transmission_chains'),from=found.edges.find(e=>e.to===node.id&&e.port==='records').from;
    const run=await executeWorkflow(validateWorkflow(found),async()=>[]);
    const input=run.tables[from],p=node.params;
    const result=transmissionChains(input,{id:p.id,parent:p.parent,...(p.none?{none:p.none}:{}),...(p.date?{date:p.date}:{})});
    const keep=[p.id,p.parent];
    return {fixture:{
      ...base('chains-mers-001','transmission_chains','Transmission chains on the MERS line list','src/transmission-chains.ts#transmissionChains'),
      declaredParameters:{id:p.id,parent:p.parent,none:p.none??null,
        semantics:'A case\'s source is the first recorded for it. A chain starts with each case naming no source, a source the table does not hold, or itself; a case that cannot reach such a start by following sources starts a chain of its own. Generation is links from the chain\'s first case; offspring the cases it is the placed source of; chain size the cases in its chain.'},
      source:`MERS-CoV, South Korea, 2015: the example repository at ${pin.commit}, workflow "${found.name}"`,
      input:{table:{rows:input.rows.map(r=>({key:Object.fromEntries(keep.map(k=>[k,r.key[k]??'']))}))}},
      output:{rows:result.table.rows.map(r=>({key:Object.fromEntries([...keep,'chain','generation','offspring','chain_size'].map(k=>[k,r.key[k]??'']))})),
        chainSizes:result.tree.chains.map(c=>c.size),unidentified:result.unidentified}},files:{}};
  },
  async 'network-hagelloch-001'(){
    // SHAPE AS A NETWORK ON HAGELLOCH (experiment 241, lab check 60): one table holding three shapes. Who infected whom as
    // a directed link table; the children of a household, and of a class, as members linked by the group they share,
    // each counted fully and fractionally. The step's own nodes and links for each, measured in the kernel.
    const cases=JSON.parse(await readFile(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8'));
    const t=pointsAsTable(cases);
    const {shapeAsNetwork}=await import('../build/network-shape.js');
    const settings=[
      {name:'infections',shape:'links',from:'infector',to:'case_ID',directed:true},
      {name:'households-full',shape:'membership',member:'case_ID',group:'family_ID',counting:'full'},
      {name:'households-fractional',shape:'membership',member:'case_ID',group:'family_ID',counting:'fractional'},
      {name:'classes-full',shape:'membership',member:'case_ID',group:'class',counting:'full'},
      {name:'classes-fractional',shape:'membership',member:'case_ID',group:'class',counting:'fractional'}];
    const keepNode=['id','groups','degree','in_degree','out_degree','strength','component','component_size'];
    const cases_=settings.map(({name,...declared})=>{
      const nodes=shapeAsNetwork(t,{...declared,gives:'nodes',layout:'none'}),links=shapeAsNetwork(t,{...declared,gives:'links'});
      return {name,declared,counts:nodes.counts,sentence:nodes.sentence,
        nodes:nodes.nodes.rows.map(r=>Object.fromEntries(keepNode.filter(k=>k in r.key).map(k=>[k,r.key[k]]))),
        links:links.links.rows.map(r=>({...r.key}))};
    });
    return {fixture:{
      ...base('network-hagelloch-001','shape_table_as_network','Shape as a network: infections, households and classes, Hagelloch 1861','src/network-shape.ts#shapeAsNetwork; kernel/src/graph.rs'),
      source:'Measles in Hagelloch, 1861 (Pfeilsticker 1863; Oesterle 1992), as measles_hagelloch_1861 in the R package outbreaks 1.9.0; the copy built into Fieldwork as examples/hagelloch-1861',
      declaredParameters:{semantics:'LINKS: one link per pair named in the two columns, rows naming the same pair added (1 a row), an empty end giving no link; directed keeps the order, undirected does not. MEMBERSHIP: two members are linked when they share a group; full counting adds 1 per shared group (networkx bipartite.weighted_projected_graph); fractional adds 1/(n-1) per shared group of n members (networkx bipartite.collaboration_weighted_projected_graph). A member twice in one group counts once. Nodes are compared as text after trimming. Degree: links a node is an end of (in plus out when directed); strength: their total weight; component: its weakly connected group, numbered from 1 in the order of the nodes\' first appearance.'},
      input:{cases:t.rows.map(r=>({case_ID:r.key.case_ID,infector:r.key.infector??'',family_ID:r.key.family_ID??'',class:r.key.class??''}))},
      output:{cases:cases_}},files:{}};
  },
  async 'network-literature-001'(){
    // SHAPE AS A NETWORK ON THE LITERATURE (experiment 241, lab check 61): the open-access example's co-authorship network,
    // 25,634 works, authors compared by ORCID or else by name, counted fully and fractionally; and the Ebola, bats and
    // mining recording from OpenAlex, where an author with no ORCID is compared by OpenAlex's ID before the name, and
    // institutions by ROR before OpenAlex's ID. The large network's nodes and links are given as digests of their lines
    // (1.25 million links); the small one's in full.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:open-access-epi-journals-2026');
    const repo=new URL('../../example-2026-open-access-epi-journals/',import.meta.url).pathname;
    if(!existsSync(repo))throw new Error('example-2026-open-access-epi-journals is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const search=JSON.parse(gunzipSync(execFileSync('git',['-C',repo,'show',`${pin.commit}:data/search.json.gz`],{maxBuffer:1<<30,env:OWN_REPO_ENV}))).search;
    const {shapeAsNetwork}=await import('../build/network-shape.js');
    const {readOpenAlex}=await import('../build/literature-search.js');
    const tableOf=(keys,rows)=>({kind:'data-table',keys,valueField:'n',rows:rows.map(r=>({key:r,value:null})),rowCount:rows.length,missingValueCount:rows.length});
    const sha=text=>createHash('sha256').update(text).digest('hex');
    // THE LINES DIGESTED, in an order and a form the lab can write as well: one per node, one per link, sorted as text;
    // a weight or strength to nine decimals, so two orders of adding fractions give one line.
    const nodeLine=r=>[r.id,r.groups,r.degree,Number(r.strength).toFixed(9),r.component_size].join('\t');
    const linkLine=r=>{const [a,b]=[r.source,r.target].sort();return [a,b,Number(r.weight).toFixed(9),r.groups].join('\t');};
    const digest=lines=>({lines:lines.length,sha256:sha(lines.sort().join('\n'))});
    // The input, compact: each text once, and each row three indices into them, separated by spaces, one row a line, in
    // one text, so the fixture is not a line per number.
    const strings=[],index=new Map(),at=v=>{if(!index.has(v)){index.set(v,strings.length);strings.push(v);}return index.get(v);};
    const authorRows=[],compact=[];
    for(const w of search.works)for(const a of w.authorships??[]){
      const row={work:w.key,orcid:a.orcid??'',author:a.name??''};authorRows.push(row);compact.push([at(row.work),at(row.orcid),at(row.author)]);}
    const large=tableOf(['work','orcid','author'],authorRows);
    const largeCases=['full','fractional'].map(counting=>{
      const declared={shape:'membership',member:'orcid',name:'author',group:'work',counting};
      const nodes=shapeAsNetwork(large,{...declared,gives:'nodes',layout:'none'}),links=shapeAsNetwork(large,{...declared,gives:'links'});
      return {name:`coauthors-${counting}`,declared,counts:nodes.counts,sentence:nodes.sentence,
        nodes:digest(nodes.nodes.rows.map(r=>nodeLine(r.key))),links:digest(links.links.rows.map(r=>linkLine(r.key)))};
    });
    const recorded=JSON.parse(await readFile(new URL('../tests/fixtures/literature/ebola-bats-mining-openalex.json',import.meta.url),'utf8'));
    const works=readOpenAlex(recorded.body).works;
    const small=[];
    for(const w of works)for(const a of w.authorships??[])small.push({work:w.key,orcid:a.orcid??'',openalex_author:a.openalex??'',author:a.name,
      ror:(a.institutions??[])[0]?.ror??'',openalex_institution:(a.institutions??[])[0]?.openalex??'',institution:(a.institutions??[])[0]?.name??''});
    const smallTable=tableOf(['work','orcid','openalex_author','author','ror','openalex_institution','institution'],small);
    // `component` since 2026-12-05 (the review of lab check 61): each node's connected group, so the lab compares the
    // partition and not only each group's size.
    const keepNode=['id','name','groups','compared_by','degree','strength','component','component_size'];
    const smallCases=[
      {case:'authors-second-identifier',shape:'membership',member:'orcid',thenBy:'openalex_author',name:'author',group:'work',counting:'full'},
      {case:'institutions-second-identifier',shape:'membership',member:'ror',thenBy:'openalex_institution',name:'institution',group:'work',counting:'fractional',noIdentifier:'leave-out'}]
      // `case` names the network: `name` is a setting here, the column holding each member's name.
      .map(({case:name,...declared})=>{
        const nodes=shapeAsNetwork(smallTable,{...declared,gives:'nodes',layout:'none'}),links=shapeAsNetwork(smallTable,{...declared,gives:'links'});
        return {name,declared,counts:nodes.counts,sentence:nodes.sentence,
          nodes:nodes.nodes.rows.map(r=>Object.fromEntries(keepNode.map(k=>[k,r.key[k]]))),links:links.links.rows.map(r=>({...r.key}))};
      });
    // A COLLISION, on rows made for it (2026-12-05): an identifier that reads as another author's name ("Alice", and an
    // Alice with none), and two authors sharing a name under different ORCIDs, with a third of that name and none. The
    // lab had checked the rule for such ids on rows of its own; here it compares Fieldwork's network for them.
    const collisionRows=[
      {work:'w1',orcid:'Alice',author:'Alice A.'},{work:'w1',orcid:'',author:'Alice'},{work:'w1',orcid:'',author:'Bob'},
      {work:'w2',orcid:'0000-0001-0000-0001',author:'J. Smith'},{work:'w2',orcid:'',author:'Bob'},
      {work:'w3',orcid:'0000-0002-0000-0002',author:'J. Smith'},{work:'w3',orcid:'',author:'J. Smith'},{work:'w4',orcid:'',author:'Carol'}];
    const collisionDeclared={shape:'membership',member:'orcid',name:'author',group:'work',counting:'full'};
    const collisionTable=tableOf(['work','orcid','author'],collisionRows);
    const collisionNodes=shapeAsNetwork(collisionTable,{...collisionDeclared,gives:'nodes',layout:'none'}),
      collisionLinks=shapeAsNetwork(collisionTable,{...collisionDeclared,gives:'links'});
    const collision={name:'collision',declared:collisionDeclared,counts:collisionNodes.counts,sentence:collisionNodes.sentence,
      nodes:collisionNodes.nodes.rows.map(r=>Object.fromEntries(keepNode.map(k=>[k,r.key[k]]))),links:collisionLinks.links.rows.map(r=>({...r.key}))};
    return {fixture:{
      ...base('network-literature-001','shape_table_as_network','Shape as a network: co-authorship and institutions, from the literature','src/network-shape.ts#shapeAsNetwork; kernel/src/graph.rs'),
      source:`The open-access epidemiology journals example (${pin.repository}, commit ${pin.commit}, data/search.json.gz: OpenAlex, Crossref and Europe PMC, recorded 2026-11-30); and Fieldwork's recording of OpenAlex for Ebola, bats and mining (tests/fixtures/literature/ebola-bats-mining-openalex.json, 2026-11-28)`,
      declaredParameters:{semantics:'MEMBERSHIP: two members are linked when they share a group; full counting adds 1 a shared group, fractional 1/(n-1) for a group of n. A member is compared by its identifier, else by the second identifier where one is declared, else by its name (or left out, as declared). A digest is the SHA-256 of the lines sorted as text and joined by newlines: a node line is id, groups, degree, strength to nine decimals, component size; a link line is its two ends in text order, its weight to nine decimals, its number of shared groups; separated by tabs.'},
      input:{coauthors:{columns:['work','orcid','author'],strings,rows:compact.map(r=>r.join(' ')).join('\n')},literature:small,collision:collisionRows},
      output:{large:largeCases,small:smallCases,collision}},files:{}};
  },
  async 'appraised-works-shares-001'(){
    // A WORK COUNTED WHOLE OR SHARED OUT (experiment 261, lab check 78): the `authors` and `countries` marts of
    // Appraised works table carry each work shared equally among the authors, and among the countries, it names --
    // a work with four authors gives each 0.25 -- so counting the rows gives the full count and adding the shares
    // adds back to the works. The lab recomputes both from the authorships alone. Perianes-Rodriguez 2016 calls the
    // country form the straight fractional count of the work: a work naming three countries gives each a third,
    // however many of its authors are in each.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:open-access-epi-journals-2026');
    const repo=new URL('../../example-2026-open-access-epi-journals/',import.meta.url).pathname;
    if(!existsSync(repo))throw new Error('example-2026-open-access-epi-journals is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const search=JSON.parse(gunzipSync(execFileSync('git',['-C',repo,'show',`${pin.commit}:data/search.json.gz`],{maxBuffer:1<<30,env:OWN_REPO_ENV}))).search;
    const {martTable}=await import('../build/appraise-marts.js');
    const sha=text=>createHash('sha256').update(text).digest('hex');
    const digest=lines=>({lines:lines.length,sha256:sha(lines.sort().join('\n'))});
    // THE APPRAISAL'S OWN TABLE, as the mart receives it: one row a work, every work included, and the works carried
    // beside it. The appraisal's decisions are check 63's subject and are not re-made here.
    const works=search.works;
    const appraised={kind:'data-table',keys:['work','standing'],valueField:'n',
      rows:works.map(w=>({key:{work:w.key,standing:'included'},value:null})),
      rowCount:works.length,missingValueCount:works.length,literature:{works}};
    const made=mart=>martTable({id:'mart',type:'appraised_works_table',params:{mart}},appraised,'run','src');
    const authors=made('authors'),countries=made('countries');
    // THE INPUT THE LAB RECOMPUTES FROM: one row an authorship, its work, its author as named, and the countries its
    // institutions are in, as the source stated them. Compact, as check 61's is: each text once, three indices a row.
    const strings=[],index=new Map(),at=v=>{if(!index.has(v)){index.set(v,strings.length);strings.push(v);}return index.get(v);};
    const compact=[];
    for(const w of works)for(const a of w.authorships??[])
      compact.push([at(w.key),at(a.name??''),at((a.countries??[]).join(';'))].join(' '));
    // Works naming no author at all are in no row above, and the marts count them: the lab needs them to add the
    // shares back to the right number of works.
    const withoutAuthorships=works.filter(w=>!(w.authorships??[]).length).map(w=>w.key);
    const shareLine=(row,keys)=>[...keys.map(k=>String(row.key[k]??'')),Number(row.value).toFixed(9)].join('\t');
    // EVERY COUNTRY IN FULL, both ways: the fractional total is what a published study reports as a country's output,
    // and the full total is the same works counted whole. 'Which countries lead production' is answered by comparing
    // them, so neither is digested away.
    const byCountry=new Map();
    for(const row of countries.value.rows){
      const held=byCountry.get(row.key.country)??{full:0,fractional:0};
      held.full+=1;held.fractional+=row.value;byCountry.set(row.key.country,held);}
    return {fixture:{
      ...base('appraised-works-shares-001','appraised_works_table','Appraised works table: a work counted whole or shared out, by author and by country','src/appraise-marts.ts#martTable'),
      source:`The open-access epidemiology journals example (${pin.repository}, commit ${pin.commit}, data/search.json.gz: OpenAlex, Crossref and Europe PMC, recorded 2026-11-30)`,
      declaredParameters:{semantics:'FRACTIONAL SHARES. The authors mart has one row an authorship, in the order its source lists them, each carrying 1/k where k is the number of authorships the work lists; a work listing no author has no row. The countries mart has one row a work and a distinct country of an author’s institution, each carrying 1/c where c is the number of distinct countries the work names; a work naming none has no row. Counting rows is the full count; adding shares is the fractional count, and adds back to the number of works that name at least one. A digest is the SHA-256 of the lines sorted as text and joined by newlines; a line is the row’s keys and its share to nine decimals, separated by tabs.'},
      input:{authorships:{columns:['work','author','countries'],strings,rows:compact.join('\n')},
        worksWithoutAuthorships:withoutAuthorships,workCount:works.length},
      output:{
        authors:{rowCount:authors.value.rowCount,sentence:authors.receipt.sentence,
          rows:digest(authors.value.rows.map(r=>shareLine(r,['work','author_position','author']))),
          // EACH AUTHOR'S OUTPUT, BOTH WAYS, so a second implementation compares with the table itself and not with
          // another recomputation of it: a digest over every author, and the twenty-five largest fractional totals in
          // full, which is the figure a published study reports. An author listed twice in one work is counted twice
          // in both, as the rows are.
          byAuthor:(()=>{const by=new Map();
            for(const row of authors.value.rows){const held=by.get(row.key.author)??{full:0,fractional:0};
              held.full+=1;held.fractional+=row.value;by.set(row.key.author,held);}
            const all=[...by].map(([author,{full,fractional}])=>({author,works_full:full,works_fractional:Number(fractional.toFixed(9))}));
            return {authors:all.length,
              lines:digest(all.map(a=>[a.author,a.works_full,a.works_fractional.toFixed(9)].join('\t'))),
              top:all.sort((a,b)=>b.works_fractional-a.works_fractional||(a.author<b.author?-1:a.author>b.author?1:0)).slice(0,25)};})()},
        countries:{rowCount:countries.value.rowCount,sentence:countries.receipt.sentence,
          rows:digest(countries.value.rows.map(r=>shareLine(r,['work','country']))),
          byCountry:[...byCountry].sort(([a],[b])=>a<b?-1:a>b?1:0)
            .map(([country,{full,fractional}])=>({country,works_full:full,works_fractional:Number(fractional.toFixed(9))}))}}},files:{}};
  },
  async 'pool-estimates-001'(){
    // POOL ESTIMATES ACROSS STUDIES (2026-12-08, lab check 62, experiment 245): made-up studies, written here, through
    // each estimator and interval, a group of one, a study left out, a study with all events and studies that agree.
    const {poolEstimates,POOL_LEVEL}=await import('../build/pool-estimates.js');
    const five=[['S1',12,100],['S2',3,40],['S3',0,30],['S4',25,150],['S5',8,60]].map(([study,events,total])=>({study,events,total}));
    const regions=[['A1','east',30,200],['A2','east',41,180],['A3','east',22,240],['A4','east',9,35],
      ['B1','west',5,120],['B2','west',14,90],['B3','west',60,60],['B4','west',2,75],['B5','west',11,130],
      ['C1','north',7,50],['X1','east',12,10],['X2','west',4,0]].map(([study,region,events,total])=>({study,region,events,total}));
    const agree=[['H1',20,200],['H2',21,200],['H3',19,200],['H4',20,200]].map(([study,events,total])=>({study,events,total}));
    // Added after Gemini's review of check 62 (2026-12-08): identical studies, where the unfloored Hartung-Knapp interval
    // had no width, and two studies, where t has one degree of freedom and there is no prediction interval.
    const same=[['I1',20,200],['I2',20,200],['I3',20,200],['I4',20,200]].map(([study,events,total])=>({study,events,total}));
    const two=[['T1',9,80],['T2',30,120]].map(([study,events,total])=>({study,events,total}));
    const fields={studyField:'study',eventsField:'events',totalField:'total'};
    const cases=[
      ['Five studies, one with no events: Paule-Mandel, Hartung-Knapp',five,{estimator:'paule-mandel',hartungKnapp:true}],
      ['Five studies, one with no events: Paule-Mandel, normal interval',five,{estimator:'paule-mandel',hartungKnapp:false}],
      ['Five studies, one with no events: DerSimonian-Laird, Hartung-Knapp',five,{estimator:'dersimonian-laird',hartungKnapp:true}],
      ['Five studies, one with no events: DerSimonian-Laird, normal interval',five,{estimator:'dersimonian-laird',hartungKnapp:false}],
      ['Three regions, one study each with all events, left out, and alone: Paule-Mandel, Hartung-Knapp',regions,{groupBy:'region',estimator:'paule-mandel',hartungKnapp:true}],
      ['Three regions as above: DerSimonian-Laird, normal interval',regions,{groupBy:'region',estimator:'dersimonian-laird',hartungKnapp:false}],
      ['Four studies that agree, no between-study variance: Paule-Mandel, Hartung-Knapp',agree,{estimator:'paule-mandel',hartungKnapp:true}],
      ['Four identical studies: Paule-Mandel, Hartung-Knapp',same,{estimator:'paule-mandel',hartungKnapp:true}],
      ['Two studies: Paule-Mandel, Hartung-Knapp',two,{estimator:'paule-mandel',hartungKnapp:true}],
      ['Two studies: DerSimonian-Laird, normal interval',two,{estimator:'dersimonian-laird',hartungKnapp:false}],
    ].map(([name,records,o])=>({name,records,options:{...fields,...o}}));
    const out=cases.map(c=>{const r=poolEstimates(c.records,c.options);
      return {name:c.name,excluded:r.excluded,unpooled:r.unpooled,between:r.between??null,
        groups:r.groups.map(g=>({label:g.label,proportion:g.proportion,lower:g.lower,upper:g.upper,
          predictionLower:g.predictionLower??null,predictionUpper:g.predictionUpper??null,tau2:g.tau2,q:g.q,i2:g.i2,qp:g.qp,
          studies:g.studies.map(s=>({study:s.study,proportion:s.proportion,lower:s.lower,upper:s.upper,weight:s.weight,corrected:s.corrected}))}))};});
    return {fixture:{
      ...base('pool-estimates-001','pool_estimates','Pool estimates across studies: proportions on the logit scale','src/pool-estimates.ts#poolEstimates; kernel/src/pool.rs'),
      declaredParameters:{level:POOL_LEVEL,scale:'logit',continuity:0.5,
        semantics:'Each study log(e/(n-e)) with variance 1/e+1/(n-e), 0.5 added to events and non-events where e is 0 or n. A study whose events exceed its total, or whose total is 0, left out; a group of one not pooled. Random effects: tau² by Paule-Mandel (the root of Q(tau²)=k-1) or DerSimonian-Laird; the interval by the modified Hartung-Knapp (variance times Q*/(k-1) floored at 1, t on k-1) or normal; the prediction interval t on k-2 times sqrt(tau²+se²), from three studies; I² max(0,(Q-df)/Q). Between groups: the pooled logits weighted by 1/se², Q on G-1. Each study\'s interval is its logit plus or minus z times its standard error.'},
      source:'Studies made up for this check, written in this builder.',
      input:{cases},output:{cases:out}},files:{}};
  },
  async 'pool-binomial-normal-001'(){
    // THE BINOMIAL-NORMAL MODEL (2026-12-09, lab check 65, experiment 245): the same made-up studies as check 62, and a
    // boundary where tau² is 0, pooled by maximum likelihood. The lab holds metafor's figures for each case.
    const {poolEstimates,POOL_LEVEL}=await import('../build/pool-estimates.js');
    const rows=list=>list.map(([study,events,total])=>({study,events,total}));
    const five=rows([['S1',12,100],['S2',3,40],['S3',0,30],['S4',25,150],['S5',8,60]]);
    const regions=[['A1','east',30,200],['A2','east',41,180],['A3','east',22,240],['A4','east',9,35],
      ['B1','west',5,120],['B2','west',14,90],['B3','west',60,60],['B4','west',2,75],['B5','west',11,130],
      ['C1','north',7,50],['X1','east',12,10],['X2','west',4,0]].map(([study,region,events,total])=>({study,region,events,total}));
    const boundary=rows([['Z1',0,20],['Z2',5,50],['Z3',10,80],['Z4',0,15]]);
    const same=rows([['I1',20,200],['I2',20,200],['I3',20,200],['I4',20,200]]);
    const two=rows([['T1',9,80],['T2',30,120]]);
    const fields={studyField:'study',eventsField:'events',totalField:'total',model:'binomial-normal',estimator:'paule-mandel'};
    const cases=[
      ['Five studies, one with no events: normal interval',five,{hartungKnapp:false}],
      ['Five studies, one with no events: interval on t',five,{hartungKnapp:true}],
      ['Three regions, one study with all events, two left out, one alone: normal interval',regions,{groupBy:'region',hartungKnapp:false}],
      ['Four studies, two with no events, no between-study variance: normal interval',boundary,{hartungKnapp:false}],
      ['Four identical studies: normal interval',same,{hartungKnapp:false}],
      ['Two studies: interval on t',two,{hartungKnapp:true}],
    ].map(([name,records,o])=>({name,records,options:{...fields,...o}}));
    const out=cases.map(c=>{const r=poolEstimates(c.records,c.options);
      return {name:c.name,excluded:r.excluded,unpooled:r.unpooled,
        groups:r.groups.map(g=>({label:g.label,logit:g.logit,se:g.seRandom,proportion:g.proportion,lower:g.lower,upper:g.upper,
          predictionLower:g.predictionLower??null,predictionUpper:g.predictionUpper??null,tau2:g.tau2,i2:g.i2,
          heterogeneity:g.heterogeneity,lrt:g.q,df:g.df,lrtP:g.qp}))};});
    return {fixture:{
      ...base('pool-binomial-normal-001','pool_estimates','Pool estimates across studies: the binomial-normal model','src/pool-estimates.ts#poolEstimates; kernel/src/pool.rs#binomial_normal'),
      declaredParameters:{level:POOL_LEVEL,scale:'logit',model:'binomial-normal',
        semantics:'Each study\'s events binomial with probability expit(mu + u), u normal with mean 0 and variance tau², fitted by maximum likelihood over mu and tau ≥ 0; no correction at zero. The standard error of mu from the inverse of the observed information in (mu, tau²), or in mu alone where tau² is 0. The interval mu ± c·se and the prediction interval mu ± c·sqrt(tau² + se²), c the normal quantile or, with hartungKnapp, t on k-1. I² = tau²/(tau² + s²), s² = (k-1)Σw/((Σw)²-Σw²), w = 1/v, v = 1/e+1/(n-e) with 0.5 added to events and non-events where e is 0 or n. Heterogeneity: twice the binomial log likelihood of each study its own proportion less that of one pooled proportion Σe/Σn, on k-1. Studies left out and groups of one as in pool-estimates-001.'},
      source:'Studies made up for this check, written in this builder.',
      input:{cases},output:{cases:out}},files:{}};
  },
  async 'spatial-autocorrelation-001'(){
    // SPATIAL AUTOCORRELATION (2026-12-08, lab check 63, experiment 247): made-up layers, written here. A 4 by 4 grid and an
    // island, by value and by rate; a layer with an area in two parts, an area with no value, a square meeting the grid
    // at one corner and one a hair away; a 6 by 6 grid of 1 to 36 in a fixed shuffled order; and two islands, the first nearest the second.
    const {spatialAutocorrelation,queenNeighbours}=await import('../build/spatial-autocorrelation.js');
    const square=(x,y,size=1)=>({type:'Polygon',coordinates:[[[x,y],[x+size,y],[x+size,y+size],[x,y+size],[x,y]]]});
    const feature=(id,geometry,properties)=>({id,name:id,geometry,properties});
    const Y=[1,2,2,3, 2,3,4,5, 3,5,6,7, 4,6,8,9, 2];
    const E=[3,5,4,6, 5,8,9,12, 7,10,14,15, 9,13,18,20, 4],B=[100,120,90,110, 100,130,95,105, 120,100,110,90, 100,105,115,100, 80];
    const grid=[...Array.from({length:16},(_,i)=>square(i%4,Math.floor(i/4))),square(10,1)]
      .map((g,i)=>feature(`a${i}`,g,{y:Y[i],events:E[i],people:B[i]}));
    // An area in two parts (p, either side of the grid), one with no value, one meeting the grid at a corner only, and
    // one a millionth of a unit away from the grid, which shares no vertex and so is an island.
    const V=[5,1,4,2,8,3,7,6,9];
    const shapes=[...Array.from({length:9},(_,i)=>feature(`g${i}`,square(i%3,Math.floor(i/3)),{y:V[i]})),
      feature('p',square(-1,0),{y:6}),feature('p',square(3,2),{y:6}),
      feature('blank',square(1,3),{y:null}),feature('corner',square(3,3),{y:2}),feature('gap',square(-1.000001,2-1,1-0.000001),{y:4}),
      feature('far',square(0,-1.5,0.5),{y:3})];
    // A fixed permutation of 1..36 over a 6 by 6 grid, chosen without regard to its pattern (it comes out negative).
    const P=[17,4,29,11,33,8,22,1,36,14,26,5,31,19,9,24,2,35,12,28,6,20,15,34,3,25,13,30,7,23,10,32,18,27,16,21];
    const loose=P.map((y,i)=>feature(`c${i}`,square(i%6,Math.floor(i/6)),{y}));
    // TWO ISLANDS, the first nearest the second (the review of PR #39, 2026-12-09): the second's own nearest is the
    // mainland of two. Found while the islands were still being joined, the second was taken for joined and never given
    // its own nearest, and the two islands were cut off from the mainland.
    const islands=[[0,4],[10,1],[15,7],[16,3]].map(([x,y],i)=>feature(`i${i}`,square(x,0),{y}));
    const shuffles=999,seed=20261208;
    const cases=[
      ['A 4 by 4 grid and an island, by value',grid,{measure:'value',valueField:'y'}],
      ['The same grid by rate, adjusted for each area\'s size',grid,{measure:'rate',eventsField:'events',populationField:'people'}],
      ['An area in two parts, one with no value, a corner, a gap and a far square',shapes,{measure:'value',valueField:'y'}],
      ['A 6 by 6 grid of 1 to 36 in a fixed shuffled order',loose,{measure:'value',valueField:'y'}],
      ['Two islands, the first nearest the second, and a mainland of two',islands,{measure:'value',valueField:'y'}],
      // ISLANDS LEFT OUT (Spatial autocorrelation 0.5.0; stat-9, the practitioner 2026-12-19: "Add"): the island taken out
      // before the neighbours are built, so no area is joined to it.
      ['The grid and its island, the island left out',grid,{measure:'value',valueField:'y',islands:'leave-out'}],
      ['An area in two parts, one with no value, a corner, and the gap and far square left out',shapes,{measure:'value',valueField:'y',islands:'leave-out'}],
      // A LAYER WITH NO ISLAND, islands left out (Gemini, lab PR #20): the rule changes nothing, and the reference had
      // refused it as a rule it did not know.
      ['The 6 by 6 grid, islands left out, where there are none',loose,{measure:'value',valueField:'y',islands:'leave-out'}],
    ].map(([name,features,o])=>({name,features,options:{...o,shuffles,seed}}));
    const out=cases.map(c=>{
      const r=spatialAutocorrelation({features:c.features,sites:[]},c.options);
      // The neighbours, area by area, of the areas tested: the same grouping by id the step makes.
      const left=new Set(r.excluded.map(e=>e.name)),ids=[...new Set(c.features.map(f=>f.id))].filter(id=>!left.has(id));
      const {lists}=queenNeighbours(ids.map(id=>c.features.filter(f=>f.id===id).map(f=>f.geometry.coordinates)));
      return {name:c.name,areas:r.areas,links:r.links,islands:r.islands,excluded:r.excluded,
        neighbours:Object.fromEntries(ids.map((id,i)=>[id,lists[i].map(j=>ids[j]).sort()])),
        global:r.global,local:r.local.map(({id,localI,p,quadrant})=>({id,localI,p,quadrant}))};});
    return {fixture:{
      ...base('spatial-autocorrelation-001','spatial_autocorrelation','Spatial autocorrelation: Moran\'s I and local Moran over areas','src/spatial-autocorrelation.ts#spatialAutocorrelation; kernel/src/neighbours.rs; kernel/src/moran.rs'),
      declaredParameters:{shuffles,seed,significance:0.05,neighbours:'queen',weights:'row-standardised',
        semantics:'Parts with one id are one area; an area with no value is left out. Neighbours share a vertex, coordinates compared exactly (libpysal Queen); an area sharing none is joined to its nearest by centroid, both ways (libpysal KNN k=1 and attach_islands), or, where a case\'s options.islands is leave-out (since Spatial autocorrelation 0.5.0), left out before the neighbours are built and listed in excluded, so no area is joined. Weights rows standardised. Global I = n/S0 sum z Wz / sum z^2, E[I] = -1/(n-1). The layer\'s z = (I - E[I]) / sqrt(V[I]) with V[I] under randomization (Cliff and Ord, esda VI_rand), and p two-tailed from the normal curve, as ArcGIS states them (global.variance, global.z, global.p; since Spatial autocorrelation 0.4.0). Local I_i = (n-1) z_i lag_i / sum z^2 with z standardised by the population sd; quadrant 1 HH, 2 LH, 3 LL, 4 HL. By rate, each area\'s rate standardised first as Assuncao and Reis (esda assuncao_rate). Shuffled p-values (global.pShuffled, each area\'s p): the smaller tail count plus 1 over shuffles plus 1, a shuffle tied with the observed value counted in either tail; global by permuting all values, local by conditional randomisation, drawn from mulberry32 with the seed, so a different stream from any reference.'},
      source:'Layers made up for this check, written in this builder.',
      input:{cases},output:{cases:out}},files:{}};
  },
  async 'spatial-autocorrelation-q-001'(){
    // EACH AREA'S p ADJUSTED, AND THE LABEL READ FROM q (2026-12-20, Spatial autocorrelation 0.6.0; stat-3, lab check
    // 80): a made-up 8 by 8 grid, written here, high in one corner with a fixed noise, so that adjusting changes which
    // areas are labelled. Unadjusted, Holm's and Benjamini-Hochberg's, at 999 shuffles and at 9,999: with 999, no p is
    // below 0.001, so Holm's smallest q is 64 / 1,000 and no area can be labelled.
    const {spatialAutocorrelation,CLUSTER_WORDS,NOT_DISTINGUISHABLE,SIGNIFICANCE}=await import('../build/spatial-autocorrelation.js');
    const square=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]]});
    const noise=[0.3,-1.1,0.8,-0.2,1.5,-0.7,0.1,-1.6,0.9,0.4,-0.5,1.2,-0.9,0.0,0.6,-1.3,1.1,-0.4,0.2,-0.8,1.4,-0.1,0.7,-1.5,0.5,-0.6,1.0,-1.0,0.3,-0.3,1.3,-1.2];
    const N=8,features=Array.from({length:N*N},(_,i)=>{const x=i%N,y=Math.floor(i/N);
      return {id:`s${i}`,name:`s${i}`,geometry:square(x,y),
        properties:{y:Math.round((10*Math.exp(-((x-1)**2+(y-1)**2)/6)+2*noise[(i*7)%noise.length])*100)/100}};});
    const seed=20261220;
    const cases=[['none',999],['holm',999],['holm',9999],['fdr',999],['fdr',9999]].map(([multiplicity,shuffles])=>{
      const options={measure:'value',valueField:'y',shuffles,seed,multiplicity};
      const r=spatialAutocorrelation({features,sites:[]},options);
      return {name:`${multiplicity==='none'?'Unadjusted':multiplicity==='holm'?'Holm':'Benjamini-Hochberg'}, ${shuffles.toLocaleString('en')} shuffles`,
        options,areas:r.areas,local:r.local.map(({id,localI,p,q,quadrant,cluster})=>({id,localI,p,q,quadrant,cluster}))};});
    return {fixture:{
      ...base('spatial-autocorrelation-q-001','spatial_autocorrelation','Spatial autocorrelation: each area\'s p adjusted, and the label read from q','src/spatial-autocorrelation.ts#spatialAutocorrelation; kernel/src/moran.rs; kernel/src/multiplicity.rs'),
      declaredParameters:{significance:SIGNIFICANCE,labels:[1,2,3,4].map(quadrant=>({quadrant,label:CLUSTER_WORDS[quadrant]})),unlabelled:NOT_DISTINGUISHABLE,
        semantics:'Each area\'s local p is its permutation p over the shuffles, never below 1 / (shuffles + 1). Adjusted over the areas tested: Holm\'s step-down (the running maximum of (m - k + 1) p_(k), at most 1) or Benjamini and Hochberg\'s step-up (the running minimum of m p_(k) / k from the largest, at most 1); with none, q is p. An area is labelled by its quadrant (1 High among high, 2 Low among high, 3 Low among low, 4 High among low) where q < significance, and Not distinguishable from chance otherwise.',
        equivalentTo:"statsmodels: multipletests(p, method='holm' | 'fdr_bh')[1]; esda: fdr(p, 0.05) is Benjamini and Hochberg's step-up threshold k alpha / m at the largest rank k with p_(k) < k alpha / m (alpha / m where there is none), and an area is rejected where its p is strictly below it"},
      source:'A layer made up for this check, written in this builder.',
      input:{features,seed},output:{cases}},files:{}};
  },
  async 'road-times-001'(){
    // TRAVEL TIME ALONG THE STREETS (0.229 item 1, Measure distance 0.13.0): a made-up town of 25 junctions, written here,
    // each road a probe of how a driving speed is read -- a class speed, a posted speed in each of the forms OpenStreetMap
    // allows, a one-way, a traffic signal, and the roads a driving network leaves out. The same town is written as a .osm.pbf,
    // which the street engine reads as Fieldwork does, and as OSM XML, which OSMnx reads. Fieldwork's figures are the
    // network the widgets read (every OSM node kept, so each segment is one), and three journeys measured by Measure
    // distance along the streets as shipped (junctions only).
    const {block,pbf}=await import('../tests/pbf-fixture.mjs');
    const {buildWith}=await import('../build/engine-build.js');
    const {networkFromBuffers,ROAD_CLASSES}=await import('../build/street-engine.js');
    const {nearestAlongStreets}=await import('../build/street-routes.js');
    const {ROAD_SPEEDS_KMH,OTHER_ROAD_KMH,NOT_DRIVEN}=await import('../build/road-speeds.js');
    const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
    // 5 by 5 junctions about 220 m apart near Bunia, each moved by a fixed amount so no two routes are the same length.
    const id=(r,c)=>1+r*5+c,step=0.002,lon0=30.24,lat0=1.55;
    const jitter=(r,c)=>[((r*7+c*3)%5-2)*0.00012,((r*3+c*5)%5-2)*0.00012];
    const signals={[id(0,2)]:[['highway','traffic_signals']],
      [id(1,3)]:[['highway','traffic_signals'],['traffic_signals:direction','forward']]};
    const nodes=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++){const [dx,dy]=jitter(r,c);
      nodes.push([id(r,c),+(lon0+c*step+dx).toFixed(7),+(lat0+r*step+dy).toFixed(7),signals[id(r,c)]??[]]);}
    const row=(r,a,b)=>Array.from({length:b-a+1},(_,i)=>id(r,a+i)),col=(c,a,b)=>Array.from({length:b-a+1},(_,i)=>id(a+i,c));
    const ways=[
      ['A class speed, nothing posted',[['highway','residential']],row(0,0,4)],
      ['Posted in km/h',[['highway','primary'],['maxspeed','50']],row(1,0,2)],
      ['Posted in mph',[['highway','secondary'],['maxspeed','30 mph']],row(1,2,4)],
      ['Two values with a semicolon',[['highway','tertiary'],['maxspeed','50;70']],row(2,0,2)],
      ['Two lanes with a bar',[['highway','trunk'],['maxspeed','60|80']],row(2,2,4)],
      ['An implicit limit by country',[['highway','unclassified'],['maxspeed','RU:urban']],row(3,0,2)],
      ['No limit',[['highway','primary'],['maxspeed','none']],row(3,2,4)],
      ['At walking pace',[['highway','residential'],['maxspeed','walk']],row(4,0,2)],
      ['A road of unknown class',[['highway','road']],row(4,2,4)],
      ['A class the speed table does not list',[['highway','busway']],col(0,0,2)],
      ['A driveway',[['highway','service'],['service','driveway']],col(0,2,4)],
      ['Private access',[['highway','residential'],['access','private']],col(1,0,2)],
      ['A rest area',[['highway','rest_area']],col(1,2,4)],
      ['One way, forward',[['highway','primary'],['oneway','yes']],col(2,0,2)],
      ['One way, against the drawing',[['highway','secondary'],['oneway','-1']],col(2,2,4)],
      ['One way at some hours',[['highway','residential'],['oneway','reversible']],col(3,0,2)],
      ['A roundabout',[['highway','residential'],['junction','roundabout']],col(3,2,4)],
      ['A decimal comma',[['highway','tertiary'],['maxspeed','40,5']],col(4,0,2)],
      ['A living street',[['highway','living_street']],col(4,2,4)],
      ['Posted with its unit',[['highway','motorway_link'],['maxspeed','50 km/h']],[id(0,0),id(1,1)]],
      ['No motor vehicles',[['highway','residential'],['motor_vehicle','no']],[id(1,1),id(2,2)]],
      ['A service area',[['highway','services']],[id(2,2),id(3,3)]],
      ['Posted as zero',[['highway','residential'],['maxspeed','0']],[id(3,3),id(4,4)]],
    ].map(([name,tags,refs],i)=>({id:1000+i,name,tags,refs}));
    const strings=['',...new Set([...ways.flatMap(w=>w.tags.flat()),...nodes.flatMap(n=>n[3].flat())])];
    const file=pbf([block(strings,{dense:nodes}),block(strings,{ways})]);
    const x=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
    const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<osm version="0.6" generator="Fieldwork validation fixture road-times-001">\n`
      +nodes.map(([n,lon,lat,tags])=>tags.length?`  <node id="${n}" lat="${lat}" lon="${lon}">\n${tags.map(([k,v])=>`    <tag k="${x(k)}" v="${x(v)}"/>`).join('\n')}\n  </node>`
        :`  <node id="${n}" lat="${lat}" lon="${lon}"/>`).join('\n')+'\n'
      +ways.map(w=>`  <way id="${w.id}">\n${w.refs.map(r=>`    <nd ref="${r}"/>`).join('\n')}\n${w.tags.map(([k,v])=>`    <tag k="${x(k)}" v="${x(v)}"/>`).join('\n')}\n  </way>`).join('\n')
      +'\n</osm>\n';
    const bounds=[lon0-0.001,lat0-0.001,lon0+4*step+0.001,lat0+4*step+0.001];
    const request=mode=>({boundary:{name:'A made-up town'},mode,everyNode:mode==='every'});
    const built=async every=>{const b=await buildWith(module,{bounds,driving:true},file,every);
      return networkFromBuffers(b.nodes,b.edges,{...request('driving'),everyNode:every},file.length,b.junctions);};
    const every=await built(true),shipped=await built(false);
    // WHICH WAY EACH SEGMENT IS ON, read back from its ends, so the lab can say which probe a difference is about.
    const wayOf=(a,b)=>ways.find(w=>w.refs.some((r,i)=>i&&((w.refs[i-1]===a&&r===b)||(w.refs[i-1]===b&&r===a))))?.name;
    const osm=s=>Number(s.replace('osm-',''));
    const segments=every.edges.map(e=>({from:osm(e.from),to:osm(e.to),way:wayOf(osm(e.from),osm(e.to)),lengthM:e.lengthM,
      driveS:e.driveS??null,postedM:e.postedM??0,roadClass:e.roadClass??null}));
    const at=n=>{const [,lon,lat]=nodes.find(m=>m[0]===n);return [lon,lat];};
    const point=(pid,n)=>({type:'Feature',id:pid,geometry:{type:'Point',coordinates:at(n)},properties:{name:pid}});
    const journeys=[['From the north-west corner to the south-east',id(0,0),id(4,4)],
      ['Across the signals, west to east',id(0,0),id(0,4)],['Up the one-way streets',id(4,2),id(0,3)]];
    const out=[];
    for(const [name,from,to] of journeys){
      const res=nearestAlongStreets({type:'FeatureCollection',features:[point('from',from)]},
        {type:'FeatureCollection',features:[point('to',to)]},shipped,{unit:'metres'});
      const r=res.rows[0],route=res.routes.features[0];
      out.push({name,from,to,d1:r.legs?.d1??null,d2:r.legs?.d2??null,d3:r.legs?.d3??null,d2Minutes:r.d2Minutes??null,
        d2AtPostedSpeed:r.d2AtPostedSpeed??null,reason:r.reason??null,
        // The route's corners are the engine's coordinates (float32), so each is matched to the nearest node of the town.
        path:route?route.geometry.coordinates.slice(1,-1).map(([lon,lat])=>nodes.reduce((best,m)=>{
          const d=(m[1]-lon)**2+(m[2]-lat)**2;return d<best.d?{d,n:m[0]}:best;},{d:Infinity,n:null}))
          .map(b=>b.d<1e-10?b.n:null):null});
    }
    const speeds=Object.fromEntries(ROAD_CLASSES.map((c,i)=>[c,ROAD_SPEEDS_KMH[i]]));
    return {fixture:{
      ...base('road-times-001','measure_distance','Measure distance: time along the streets, each road at its speed',
        'vendor/street-engine.wasm (Graphways bf2184f as patched: graph.rs way_speed, clean_maxspeed and signal_direction, filters.rs way_passes_road_filter); src/street-engine.ts#networkFromBuffers; src/street-routes.ts#nearestAlongStreets'),
      declaredParameters:{network:'driving',classSpeedsKmh:speeds,otherRoadKmh:OTHER_ROAD_KMH,notDriven:NOT_DRIVEN,trafficSignalS:2,
        semantics:'A driving network keeps a way unless its highway, access-free tags or service exclude it (Graphways filters.rs, Drive). '
          +'A way is timed at the speed posted on it where its maxspeed starts with a number above 0 (mph if the value says so, times 1.60934), '
          +'and otherwise at its class speed, or the other-road speed for a class not listed. A segment entering a node tagged '
          +'highway=traffic_signals gains 2 s (only along the way, or only against it, by traffic_signals:direction). '
          +'Each segment\'s length is the engine\'s haversine on a 6,371,000 m sphere, scaled to the WGS84 geodesic between its ends, '
          +'and its driving seconds are scaled by the same ratio; the 2 s at a signal are not. D2 is the shortest route by length between the junctions the points join, '
          +'and d2_minutes the sum of its segments\' seconds over 60.',
        town:'Each node: OSM id, longitude, latitude, its tags. Each way: id, the probe it is, tags, node ids.'},
      source:'A town made up for this check, written in this builder as a .osm.pbf for the street engine and as OSM XML for OSMnx.',
      input:{nodes:nodes.map(([n,lon,lat,tags])=>({id:n,lon,lat,tags:Object.fromEntries(tags)})),
        ways:ways.map(w=>({id:w.id,name:w.name,tags:Object.fromEntries(w.tags),refs:w.refs})),
        osmXml:'road-times-001.osm'},
      output:{segments,journeys:out}},files:{'road-times-001.osm':Buffer.from(xml,'utf8')}};
  },
  async 'query-tables-001'(){
    // QUERY TABLES WITH SQL (2026-12-11, lab check 67, experiment 248's D8): made-up tables, written here. Each query is
    // run by the step in SQLite (sql.js) on the rows it hands SQLite, and both are written out, so the lab can run the
    // same query in DuckDB, by other authors, on the same rows. The PORTABLE queries mean the same in both engines and
    // must agree; the DIALECT queries are the differences measured in docs/audits/sqlite-and-duckdb-sql.md, written here
    // so the check records them as findings, not failures.
    const {queryTables,SQLITE_ENGINE}=await import('../build/query-tables.js');
    const {sqlRowsOf}=await import('../build/sql-equivalent.js');
    const {createRequire}=await import('node:module');
    const SQL=await createRequire(import.meta.url)('sql.js')();
    const wide=(subject,columns,records,units={})=>{const rows=[];
      for(const r of records)for(const c of columns)rows.push({key:{...Object.fromEntries(subject.map(k=>[k,r[k]])),measure:c},value:r[c]??null});
      return {kind:'data-table',keys:[...subject,'measure'],wide:{measureKey:'measure'},valueField:'value',rows,rowCount:rows.length,
        missingValueCount:rows.filter(r=>r.value===null).length,...(Object.keys(units).length?{units}:{})};};
    const long=(keys,value,records)=>({kind:'data-table',keys,valueField:value,rows:records.map(r=>({key:Object.fromEntries(keys.map(k=>[k,r[k]])),value:r[value]??null})),
      rowCount:records.length,missingValueCount:records.filter(r=>r[value]===null||r[value]===undefined).length});
    const visits=wide(['district','week'],['cases','deaths'],[
      {district:'Alpha',week:'2026-01',cases:4,deaths:0},{district:'Alpha',week:'2026-02',cases:9,deaths:1},
      {district:'Alpha',week:'2026-03',cases:12,deaths:null},{district:'Beta',week:'2026-01',cases:2,deaths:0},
      {district:'Beta',week:'2026-02',cases:5.5,deaths:2},{district:'Gamma',week:'2026-01',cases:7,deaths:1},
      {district:'Gamma',week:'2026-02',cases:null,deaths:0},{district:'Gamma',week:'2026-03',cases:15,deaths:3}]);
    const districts=wide(['district','region'],['population'],[
      {district:'Alpha',region:'north',population:120000},{district:'Beta',region:'North',population:45500},
      {district:'Gamma',region:'south',population:80250},{district:'Delta',region:'south',population:30000}]);
    const records=long(['station','year'],'msl_mm',[
      ...[[1990,7010],[1991,7016],[1992,7031],[1993,7029],[1994,7047],[1995,7052],[1996,7068]].map(([y,v])=>({station:'Harbour',year:String(y),msl_mm:v})),
      ...[[1991,6990],[1992,6993],[1993,6999],[1994,6996],[1995,7004],[1997,7009]].map(([y,v])=>({station:'Bay',year:String(y),msl_mm:v}))]);
    const projections=wide(['station'],['with_land','without_land'],[
      {station:'Harbour',with_land:1.21,without_land:0.62},{station:'Bay',with_land:0.71,without_land:0.64}]);
    const T={Visits:visits,Districts:districts,'Gauge records':records,Projections:projections};
    const portable=[
      ['A filter and an order','Visits','SELECT district, week, cases FROM "Visits" WHERE cases >= 5 ORDER BY district, week'],
      ['Totals within groups, with HAVING','Visits','SELECT district, SUM(cases) AS cases, SUM(deaths) AS deaths, COUNT(*) AS weeks FROM "Visits" GROUP BY district HAVING SUM(cases) > 10 ORDER BY district'],
      ['Two tables joined: a rate per 100,000','Visits|Districts','SELECT v.district, SUM(v.cases) * 100000.0 / d.population AS per_100k FROM "Visits" v JOIN "Districts" d ON d.district = v.district GROUP BY v.district, d.population ORDER BY v.district'],
      ['A left join keeps a district with no visits','Districts|Visits','SELECT d.district, d.region, COUNT(v.week) AS weeks FROM "Districts" d LEFT JOIN "Visits" v ON v.district = d.district GROUP BY d.district, d.region ORDER BY d.district'],
      ['A running total and each week against its district\'s mean','Visits','WITH w AS (SELECT district, week, cases, SUM(cases) OVER (PARTITION BY district ORDER BY week) AS running, AVG(cases) OVER (PARTITION BY district) AS mean FROM "Visits") SELECT district, week, running, cases - mean AS above_mean FROM w ORDER BY district, week'],
      ['Missing values last, said so','Visits','SELECT district, week, deaths FROM "Visits" ORDER BY deaths DESC NULLS LAST, district, week'],
      ['A table joined with itself on the years both stations have','Gauge records',
        'WITH shared AS (SELECT year FROM "Gauge records" GROUP BY year HAVING COUNT(DISTINCT station) = 2), '
        +'anom AS (SELECT r.station, r.year, r.msl_mm - AVG(r.msl_mm) OVER (PARTITION BY r.station) AS anomaly FROM "Gauge records" r JOIN shared s ON s.year = r.year) '
        +'SELECT h.year, h.anomaly AS harbour, b.anomaly AS bay, h.anomaly - b.anomaly AS difference FROM anom h JOIN anom b ON b.year = h.year AND b.station = \'Bay\' WHERE h.station = \'Harbour\' ORDER BY h.year'],
      ['A least-squares slope beside a projection, from two tables','Gauge records|Projections',
        'WITH s AS (SELECT station, COUNT(*) AS n, AVG(CAST(year AS DOUBLE)) AS mx, AVG(msl_mm) AS my FROM "Gauge records" GROUP BY station), '
        +'b AS (SELECT r.station, SUM((CAST(r.year AS DOUBLE) - s.mx) * (r.msl_mm - s.my)) / SUM((CAST(r.year AS DOUBLE) - s.mx) * (CAST(r.year AS DOUBLE) - s.mx)) AS slope FROM "Gauge records" r JOIN s ON s.station = r.station GROUP BY r.station) '
        +'SELECT b.station, b.slope AS mm_per_year, (p.with_land - p.without_land) * 1000.0 / 95.0 AS land_mm_per_year FROM b JOIN "Projections" p ON p.station = b.station ORDER BY b.station'],
    ];
    const dialect=[
      ['A count over a count divides as whole numbers in SQLite','Visits','SELECT COUNT(deaths) / COUNT(*) AS share_recorded FROM "Visits" WHERE district = \'Alpha\'',
        'SQLite divides whole numbers as whole numbers; DuckDB\'s / gives a fraction. A column of numbers is declared REAL by the step, so SUM(deaths) / COUNT(*) gives a fraction in both; COUNT is a whole number in both.'],
      ['Missing values sorted first in SQLite, last in DuckDB','Visits','SELECT district, week, deaths FROM "Visits" ORDER BY deaths, district, week',
        'With no NULLS FIRST or LAST, SQLite puts NULL first and DuckDB last.'],
      ['LIKE ignores case in SQLite','Districts','SELECT district FROM "Districts" WHERE region LIKE \'north\' ORDER BY district',
        'SQLite\'s LIKE ignores case for ASCII letters; DuckDB\'s keeps it (ILIKE ignores it).'],
      ['REAL is double precision in SQLite, single in DuckDB','Gauge records','SELECT station, CAST(year AS REAL) / 3 AS third FROM "Gauge records" WHERE year = \'1991\' ORDER BY station',
        'REAL is an 8-byte float in SQLite and a 4-byte FLOAT in DuckDB, so 1991 / 3 differs from the eighth digit; DOUBLE is 8 bytes in both.'],
    ];
    const run=([name,tables,query,why],kind)=>{
      const inputs=tables.split('|').map(t=>({name:t,table:T[t]}));
      const r=queryTables(SQL,inputs,{label:name,query,tableCount:inputs.length});
      const out=sqlRowsOf(r.table);
      return {name,kind,query,tables:inputs.map(i=>i.name),...(why?{why}:{}),
        result:{columns:out.columns,numbers:out.numbers,rows:out.rows.map(row=>out.columns.map(c=>row[c]??null)),rowsOut:r.rowsOut}};};
    const handed=Object.fromEntries(Object.entries(T).map(([name,t])=>{const q=sqlRowsOf(t);
      return [name,{columns:q.columns,numbers:q.numbers,rows:q.rows.map(row=>q.columns.map(c=>row[c]??null))}];}));
    return {fixture:{
      ...base('query-tables-001','query_tables','Query tables with SQL: a SELECT over the tables connected','src/query-tables.ts#queryTables; src/sql-equivalent.ts#sqlRowsOf'),
      declaredParameters:{engine:SQLITE_ENGINE,
        semantics:'Each table is handed to SQLite as As SQL shows it: one row per record, key columns as text (an empty key \'\'), columns of numbers as numbers (an empty cell NULL), under its step\'s label; a key column is declared TEXT and a column of numbers REAL. One SELECT or WITH ... SELECT is run on a database holding copies of the inputs only. The result\'s columns: a column whose every value is a number or empty, at least one a number, is a column of numbers; any other is a key, its NULL written \'\'. Rows in the order the query returns them.'},
      source:'Tables made up for this check, written in this builder. The gauge records and projections are made up, not PSMSL\'s or AR6\'s.',
      input:{tables:handed},output:{cases:[...portable.map(c=>run(c,'portable')),...dialect.map(c=>run(c,'dialect'))]}},files:{}};
  },
  async 'raster-tiles-001'(){
    // TILES LAID SIDE BY SIDE (Raster input 0.19.0, 2026-12-12): made-up tiles of 8 by 8 cells, each written as a GeoTIFF
    // with -9999 for no data, as DeltaDTM's are; placed by Fieldwork's header reader, chosen where they reach the area,
    // and read and joined as the dialog does.
    const {writeArrayBuffer}=await import('geotiff');
    const {planTiles,readTiles,reachesArea}=await import('../build/raster-tiles.js');
    globalThis.FileReader??=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onload({target:this});},error=>{this.error=error;this.onerror(error);});}};
    const N=8,cell=1/N;
    const made=(name,west,north,{blank=[],shift=0}={})=>({name,west,north,cell,width:N,height:N,noData:-9999,
      values:Array.from({length:N*N},(_,i)=>blank.includes(i)?-9999:Math.round((west*7+north*3+(i%N)*0.25+Math.floor(i/N)*0.5+shift)*8)/8)});
    const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
    const cases=[
      {name:'Two tiles across an edge, two cells of no data in the window',padding:0,area:box(120.6,14.3,121.4,14.9),
        files:[made('N14E120',120,15,{blank:[13,14]}),made('N14E121',121,15),made('N13E120',120,14)]},
      {name:'Four tiles at a corner, with one cell of padding',padding:1,area:box(120.8,13.85,121.3,14.2),
        files:[made('N14E120',120,15),made('N14E121',121,15),made('N13E120',120,14),made('N13E121',121,14,{blank:[0]})]},
      {name:'Two files over the same ground: the later gives a cell where it has a value',padding:0,area:box(120.1,14.1,120.9,14.9),
        files:[made('first',120,15),made('second',120,15,{shift:100,blank:[0,9,18,27]})]},
      {name:'An area reaching past the files is read where they reach',padding:0,area:box(120.5,13.6,122.4,14.7),
        files:[made('N14E120',120,15),made('N14E121',121,15)]},
      // AN EDGE SHARED IS NOT REACHING (review of lab PR #19, 2026-12-12): the area ends at 121 and at 14, where two files
      // begin; neither is chosen.
      {name:'Files sharing only an edge with the area are not chosen',padding:0,area:box(120.5,14,121,14.8),
        files:[made('N14E120',120,15),made('N14E121',121,15),made('N13E120',120,14)]},
    ];
    const blobOf=f=>new Blob([writeArrayBuffer(new Float32Array(f.values),{width:f.width,height:f.height,BitsPerSample:[32],SampleFormat:[3],
      SamplesPerPixel:[1],PhotometricInterpretation:1,ModelPixelScale:[f.cell,f.cell,0],ModelTiepoint:[0,0,0,f.west,f.north,0],
      GeographicTypeGeoKey:4326,GTModelTypeGeoKey:2,GTRasterTypeGeoKey:1,GDAL_NODATA:String(f.noData)})]);
    const out=[];
    for(const c of cases){
      const opened=await Promise.all(c.files.map(async f=>{const blob=blobOf(f);return {name:f.name,blob,metadata:await inspectRaster(blob)};}));
      const chosen=opened.filter(o=>reachesArea(o.metadata,c.area,c.padding));
      const plan=planTiles(chosen,c.area,c.padding);
      const {values,counts}=await readTiles(plan,async(i,w)=>(await readRasterWindow(chosen[i].blob,chosen[i].metadata,w)).values);
      const m=plan.metadata;
      out.push({name:c.name,chosen:chosen.map(o=>o.name),window:{origin:m.origin,width:m.width,height:m.height,bounds:m.bounds},
        values:Array.from(values,v=>Number.isNaN(v)?null:v),counts:{noData:counts.noData,twice:counts.twice,differing:counts.differing}});
    }
    return {fixture:{
      ...base('raster-tiles-001','raster_input','Raster input: tiles laid side by side','src/raster-tiles.ts#planTiles; src/raster-tiles.ts#readTiles'),
      declaredParameters:{crs:'EPSG:4326',rasterType:'PixelIsArea',dataType:'float32',
        semantics:'A file is chosen where its bounds reach the study area\'s bounding box widened by padding cells: strictly overlapping, an edge shared is not reaching. The chosen files share one grid. The window is the smallest whole-cell rectangle on that grid covering the widened box, cut to the rectangle holding the chosen files. Each file\'s cells over the window are laid in it in the order the files are listed; a cell keeps the value of the last file giving one there, and a file\'s no data (-9999) never covers a value. A cell no file gives a value is no value (null).',
        files:'Each file: its west and north edges, its cell size in degrees, its width and height in cells, its no-data value, and its cells row by row from the north-west, as written into the GeoTIFF Fieldwork read.'},
      source:'Tiles made up for this check, written in this builder.',
      input:{cases},output:{cases:out}},files:{}};
  },
  async 'contours-001'(){
    // CONTOUR LINES (2026-12-09, lab check 66, experiment 250): made-up grids, one for each rule the step states, and a
    // window of Copernicus DEM GLO-90 over the Serra dos Órgãos, read from Planetary Computer as Raster input reads it.
    const {traceLevel,contourLevels,valueRange}=await import('../build/contour-lines.js');
    const {readSatelliteRaster}=await import('../build/satellite-raster.js');
    const {fromUrl}=await import('geotiff');
    const made=(name,w,h,f,levels)=>({name,width:w,height:h,origin:[0,h],resolution:[1,-1],
      values:Array.from({length:w*h},(_,i)=>f(i%w,Math.floor(i/w))),levels});
    const grids=[
      made('A hill: closed lines around its top',9,9,(c,r)=>40-3*Math.hypot(c-4,r-4),[25,30,35]),
      made('A ramp crossed between centres',6,4,c=>c*10+0.5,[5,15,25.25,40]),
      made('Values exactly at the level',5,3,c=>c*10,[10,20]),
      made('A hole: a cell with no value stops the line',6,5,(c,r)=>c===3&&r===2?null:c*10,[25]),
      made('Two saddles: the centre above, then below',4,2,(c,r)=>c<2?((c===r)?10:1):((c-2===r)?6:0),[5]),
      made('Two peaks and a pass between them',11,7,(c,r)=>Math.max(50-6*Math.hypot(c-3,r-3),50-6*Math.hypot(c-7,r-3)),[20,26.5,30,40]),
    ];
    // THE REAL WINDOW, read live: the anonymous token, the catalog search, and the files by range.
    const routes=JSON.parse(await readFile(new URL('../examples/eo/routes-fieldwork.json',import.meta.url),'utf8'));
    const reader=routes.readers['pc-cop-dem-glo-90'];
    const token=(await (await fetch(reader.token)).json()).token;
    const box=[-43.25,-22.55,-43.05,-22.40];
    const found=await (await fetch('https://planetarycomputer.microsoft.com/api/stac/v1/search',{method:'POST',
      headers:{'content-type':'application/json'},body:JSON.stringify({collections:['cop-dem-glo-90'],bbox:box,limit:20})})).json();
    const items=found.features.map(f=>({id:f.id,datetime:null,bbox:f.bbox,platform:null,files:Object.entries(f.assets).map(([key,a])=>({key,href:a.href}))}));
    const open=async url=>{const t=await fromUrl(url),im=await t.getImage(),point=im.getGeoKeys().GTRasterTypeGeoKey===2,[rx,ry]=im.getResolution(),o=im.getOrigin();
      const origin=point?[o[0]-rx/2,o[1]-ry/2]:o;
      return {getOrigin:()=>origin,getResolution:()=>[rx,ry],getWidth:()=>im.getWidth(),getHeight:()=>im.getHeight(),
        readRasters:async({window})=>[(await im.readRasters({window,interleave:false}))[0]]};};
    const area={type:'Polygon',coordinates:[[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]],[box[0],box[1]]]]};
    const dem=await readSatelliteRaster(items,reader,'surface',area,open,token);
    const range=valueRange(dem.values);
    grids.push({name:'Copernicus DEM GLO-90 over the Serra dos Órgãos, every 100 m',width:dem.width,height:dem.height,
      origin:dem.origin,resolution:dem.resolution,values:[...dem.values].map(v=>Number.isNaN(v)?null:v),
      levels:contourLevels(range.min,range.max,100,0),files:items.map(i=>i.id)});
    const out=grids.map(g=>{
      const grid={...g,values:Float64Array.from(g.values,v=>v===null?NaN:v)};
      return {name:g.name,levels:g.levels.map(level=>({level,lines:traceLevel(grid,level).map(line=>({closed:line[0]===line[line.length-1],coordinates:line}))}))};});
    return {fixture:{
      ...base('contours-001','contour_lines','Contour lines: marching squares over cell centres','src/contour-lines.ts#traceLevel'),
      declaredParameters:{semantics:'Marching squares over the cell centres, a cell at (x0 + (column + 0.5) * rx, y0 + (row + 0.5) * ry). A square of four neighbouring centres is crossed by a level where its corners lie on both sides; a corner at or above the level is above it. Each crossing is placed on the square\'s edge by linear interpolation between the two centres. A saddle (two opposite corners above) is settled by the mean of the four: at or above the level, the two corners above are joined through the middle. A square with a corner of no value (null) is not crossed. Pieces sharing an edge are joined into lines; a line that returns to its start is closed, its last position its first.',
        valuesNull:'no value'},
      source:'Six grids made up for this check, written in this builder; and a window of Copernicus DEM GLO-90 (doi:10.5270/ESA-c5d3d65), read from Planetary Computer on the day of export. Produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.',
      input:{grids},output:{grids:out}},files:{}};
  },
  async 'matched-sets-001'(){
    // ONE CASE AND SEVERAL CONTROLS (item 28, Two-by-two 0.12.0; lab check 92): made-up sets, written here, of 1:1 to 1:4,
    // with sets the step leaves out by each reason, computed as a Two-by-two step over a line list computes them.
    const {rows}=matchedSetRows();
    const keys=['set','case','e','age','site'];
    const request={exposureColumn:'e',exposed:'yes',unexposed:'no',outcomeColumn:'case',caseValue:'1',nonCaseValue:'0',level:95,rowsAreSubjects:true,matchColumn:'set'};
    const table={kind:'data-table',keys,valueField:'n',rowCount:rows.length,missingValueCount:0,
      rows:rows.map(r=>({key:Object.fromEntries(keys.map(k=>[k,String(r[k]??'')])),value:1}))};
    const r=computeTwoByTwo(table,request);
    return {fixture:{
      ...base('matched-sets-001','two_by_two','Two-by-two table: matched sets of one case and several controls','src/two-by-two.ts#computeTwoByTwo; src/two-by-two-matched.ts; kernel/src/matched_sets.rs'),
      source:'Sets made up for this check, written in this builder.',
      declaredParameters:{request,semantics:'Rows are grouped by set. A set is left out, by reason, where a value is missing, a value is not one named, it has no case, more than one case, or no control. Each set kept is one stratum: a = 1 where the case is exposed, b its exposed controls, c = 1 - a, d its unexposed controls, n = 1 + controls. The odds ratio is sum(a d / n) over sum(b c / n); its 95% interval is exp(log OR plus or minus 1.959963984540054 times the Robins-Breslow-Greenland standard error). The Mantel-Haenszel chi-square is (|sum a - sum E(a)| - k)^2 / sum Var(a), k 0 uncorrected and 0.5 corrected, with E(a) = (a + b) / n and Var(a) = (a + b)(n - a - b) controls / (n^2 (n - 1)); p from chi-square on 1 df.',
        equivalentTo:'statsmodels: StratifiedTable(tables).oddsratio_pooled, oddsratio_pooled_confint(), test_null_odds(correction=False/True)'},
      input:{columns:keys,rows},
      output:{matched:{shape:r.matched.shape,setsByControls:Object.entries(r.matched.byControls).map(([k,v])=>({controls:Number(k),sets:v})),included:r.matched.included,sets:r.matched.sets,excluded:r.matched.excluded,unmatchedRows:r.matched.unmatchedRows},
        estimates:r.estimates.filter(e=>/matched sets/.test(e.name)).map(({name,value,lower,upper,method})=>({name,value,lower,upper,method})),
        tests:r.tests.filter(t=>/matched sets/.test(t.name)).map(({name,statistic,twoTailed,method})=>({name,statistic,twoTailed,method}))}},files:{}};
  },
  async 'conditional-logistic-001'(){
    // CONDITIONAL LOGISTIC REGRESSION (item 28, Regression 0.18.0; lab check 92): the same made-up sets, fitted by a
    // logistic Regression step with Matched sets, unadjusted and adjusted, with Wald and likelihood-ratio intervals.
    const {fitRegression,specFrom}=await import('../build/regression.js');
    // WITHOUT THE SET OF A VALUE NOT NAMED: Regression reads every value of a categorical column as a level, so "maybe"
    // would be a third, separated, level. Naming the exposure's two values is Two-by-two's, not Regression's.
    const rows=matchedSetRows().rows.filter(r=>r.set!=='unnamed');
    const fitted=(note,adjust,errors)=>{const params={family:'logistic',outcome:'case',cases:['1'],controls:['0'],
        exposure:{column:'e',as:'categorical',reference:'no'},adjust,strata:'set',errors,level:95};
      const r=fitRegression(rows,specFrom(params));
      return {note,params,columns:r.columns,rows:r.rows,strata:r.strata,loglik:r.loglik,errors:r.errors,
        estimates:r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,lower:e.lower,upper:e.upper,p:e.p}))};};
    const cases=[
      fitted('case on e, within sets, Wald',[],'wald'),
      fitted('case on e, within sets, likelihood-ratio',[],'profile'),
      fitted('case on e adjusted for age (numeric) and site (categorical), within sets, Wald',[{column:'age',as:'numeric'},{column:'site',as:'categorical'}],'wald'),
      fitted('the same, likelihood-ratio',[{column:'age',as:'numeric'},{column:'site',as:'categorical'}],'profile')];
    return {fixture:{
      ...base('conditional-logistic-001','regression','Regression: conditional logistic, matched sets','src/regression.ts#fitRegression; kernel/src/glm.rs'),
      source:'Sets made up for this check, written in this builder: the rows of matched-sets-001 without its set "unnamed".',
      declaredParameters:{level:95,semantics:'Conditional logistic regression: the likelihood is, over each set with one case and at least one control, exp(x_case b) over the sum of exp(x_j b) across the set; no intercept. A set with no case, or no control, is dropped (strata.dropped); one with more than one case is left out (strata.multiCase). A row missing any column the model reads is left out first. Fitted by Newton-Raphson to convergence. Wald: b plus or minus 1.959963984540054 se, se from the inverse of the observed information. Likelihood-ratio: where the profile log-likelihood falls by chi-square(1, 0.95)/2 from its maximum. A categorical term against its first value in sorted order, or its named reference.',
        equivalentTo:"statsmodels: ConditionalLogit(y, X, groups=set).fit(method='newton'), on the sets this step keeps"},
      input:{columns:['set','case','e','age','site'],rows},output:{cases},
      note:'Recompute each case from the rows and its params. statsmodels ConditionalLogit takes every group; drop the sets the step drops and leaves out first. Its default optimiser stops short of convergence: use method newton.'
    },files:{}};
  },
  async 'matched-sets-002'(){
    // THE LOS ANGELES ENDOMETRIAL STUDY, 1:4 (item 28; lab check 92): Epi's bdendo at the example's pinned commit, 63
    // sets of one case and four controls, read as the example's second workflow reads them.
    const {rows,source}=endometrialSets();
    const keys=['set','d','est','gall'];
    const request={exposureColumn:'est',exposed:'Yes',unexposed:'No',outcomeColumn:'d',caseValue:'1',nonCaseValue:'0',level:95,rowsAreSubjects:true,matchColumn:'set'};
    const table={kind:'data-table',keys,valueField:'n',rowCount:rows.length,missingValueCount:0,
      rows:rows.map(r=>({key:Object.fromEntries(keys.map(k=>[k,r[k]])),value:1}))};
    const r=computeTwoByTwo(table,request);
    return {fixture:{
      ...base('matched-sets-002','two_by_two','Two-by-two table: the Los Angeles endometrial study, one case and four controls','src/two-by-two.ts#computeTwoByTwo; src/two-by-two-matched.ts; kernel/src/matched_sets.rs'),
      source,
      declaredParameters:{request,semantics:'As matched-sets-001: each set one stratum, the Mantel-Haenszel odds ratio over the sets with its Robins-Breslow-Greenland interval, and the Mantel-Haenszel chi-square.',
        equivalentTo:'statsmodels: StratifiedTable(tables).oddsratio_pooled, oddsratio_pooled_confint(), test_null_odds(correction=False/True)'},
      input:{columns:keys,rows},
      output:{matched:{shape:r.matched.shape,setsByControls:Object.entries(r.matched.byControls).map(([k,v])=>({controls:Number(k),sets:v})),included:r.matched.included,sets:r.matched.sets,excluded:r.matched.excluded,unmatchedRows:r.matched.unmatchedRows},
        estimates:r.estimates.filter(e=>/matched sets/.test(e.name)).map(({name,value,lower,upper,method})=>({name,value,lower,upper,method})),
        tests:r.tests.filter(t=>/matched sets/.test(t.name)).map(({name,statistic,twoTailed,method})=>({name,statistic,twoTailed,method}))}},files:{}};
  },
  async 'conditional-logistic-002'(){
    // THE SAME 315 WOMEN BY CONDITIONAL LOGISTIC REGRESSION (item 28; lab check 92): as the example's two Regression
    // steps fit them, oestrogen use unadjusted and adjusted for gall bladder disease, with Wald and likelihood-ratio
    // intervals.
    const {fitRegression,specFrom}=await import('../build/regression.js');
    const {rows,source}=endometrialSets();
    const fitted=(note,adjust,errors)=>{const params={family:'logistic',outcome:'d',cases:['1'],controls:['0'],
        exposure:{column:'est',as:'categorical',reference:'No'},adjust,strata:'set',errors,level:95};
      const r=fitRegression(rows,specFrom(params));
      return {note,params,columns:r.columns,rows:r.rows,strata:r.strata,loglik:r.loglik,errors:r.errors,
        estimates:r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,lower:e.lower,upper:e.upper,p:e.p}))};};
    const gall=[{column:'gall',as:'categorical'}];
    const cases=[
      fitted('d on est, within sets, Wald',[],'wald'),
      fitted('d on est, within sets, likelihood-ratio',[],'profile'),
      fitted('d on est adjusted for gall (categorical), within sets, Wald',gall,'wald'),
      fitted('the same, likelihood-ratio',gall,'profile')];
    return {fixture:{
      ...base('conditional-logistic-002','regression','Regression: conditional logistic, the Los Angeles endometrial study, one case and four controls','src/regression.ts#fitRegression; kernel/src/glm.rs'),
      source,
      declaredParameters:{level:95,semantics:'As conditional-logistic-001.',
        equivalentTo:"statsmodels: ConditionalLogit(y, X, groups=set).fit(method='newton'), on the sets this step keeps"},
      input:{columns:['set','d','est','gall'],rows},output:{cases},
      note:'Recompute each case from the rows and its params, as for conditional-logistic-001.'
    },files:{}};
  },
  async 'regression-linear-001'(){
    // LINEAR REGRESSION (2026-12-08, Regression 0.11.0, owed to lab check 33): made-up rows, written here. A line, a
    // numeric and a categorical term together, and a spline, each with its rows' fitted values and residuals.
    const {fitRegression,specFrom}=await import('../build/regression.js');
    // Forty rows from a fixed formula and a fixed, patternless noise; the last row has no outcome, so it is left out.
    const noise=[0.3,-1.1,0.8,-0.2,1.5,-0.7,0.1,-1.6,0.9,0.4,-0.5,1.2,-0.9,0.0,0.6,-1.3,1.1,-0.4,0.2,-0.8,
      1.4,-0.1,0.7,-1.5,0.5,-0.6,1.0,-1.0,0.3,-0.3,1.3,-1.2,0.6,-0.9,0.8,-0.2,0.1,-0.7,1.6,-0.5];
    const groups=['north','south','east'];
    const rows=noise.map((e,i)=>{const x=1+(i*7)%23,z=Math.round(10*Math.sin(i/3)*10)/10+i/4,g=groups[(i*5)%3];
      const y=2+0.6*x+(g==='south'?1.5:g==='east'?-0.8:0)+0.05*(z-5)**2+e;
      return {x:String(x),z:String(z),g,y:i===39?'':String(Math.round(y*1000)/1000)};});
    const COLUMNS=['y','x','g','z'];
    const fitted=(note,exposure,adjust)=>{const params={family:'linear',outcome:'y',exposure,adjust,errors:'wald'};
      const r=fitRegression(rows,specFrom(params));
      return {note,params,columns:r.columns,rows:r.rows,loglik:r.loglik,residualDf:r.residualDf,level:r.level,
        estimates:r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,lower:e.lower,upper:e.upper,p:e.p})),
        fitted:r.fitted};};
    const cases=[
      fitted('y on x',{column:'x',as:'numeric'},[]),
      fitted('y on x, adjusted for g as categories',{column:'x',as:'numeric'},[{column:'g',as:'categorical'}]),
      fitted('y on x, adjusted for a spline of z with 4 df',{column:'x',as:'numeric'},[{column:'z',as:'spline'}]),
      fitted('y on g as categories, reference its first value',{column:'g',as:'categorical'},[])];
    return {fixture:{
      ...base('regression-linear-001','regression','Regression: linear','src/regression.ts#fitRegression; kernel/src/glm.rs'),
      source:'Rows made up for this check, written in this builder.',
      declaredParameters:{level:95,semantics:'Linear regression (Gaussian, identity link) by IRLS, which is ordinary least squares. The residual variance is RSS/(n-p); each coefficient plus or minus t on n-p degrees of freedom times its standard error; p two-sided on the same t. Log-likelihood -n/2 (log(2 pi RSS/n) + 1). A categorical term against its first value in sorted order; a spline as a cubic B-spline basis, bs(z, df = 4). A row missing any column the model reads is left out and has no fitted value.',
        equivalentTo:"statsmodels: smf.ols('y ~ x + C(g) + bs(z, df=4)', data).fit()"},
      input:{columns:COLUMNS,rows},output:{cases},
      note:'Recompute each case from the rows and its params. Only reported terms are listed; the intercept is not. fitted is one entry per input row, null where the row was left out.'
    },files:{}};
  },
  async 'regression-counts-001'(){
    // INTERACTION, NEGATIVE BINOMIAL AND ADJUSTED P (2026-12-20, Regression 0.14.0 to 0.17.1; each owed to the lab
    // since it was built). Three kinds of case, each recomputed by the lab from the rows and its params:
    //   - one declared interaction, Poisson with an offset, logistic and linear, on the made-up rows of
    //     tests/fixtures/interaction-reference.json: every term, and the exposure's estimate within each modifier level;
    //   - negative binomial: Hagelloch's secondary cases per child by gender and alone, and Brazil 2024's weekly cases
    //     on air temperature within each municipality with a log population offset, alpha and its interval with them;
    //   - one Poisson model per exposure column, each exposure's p adjusted over the models by Holm and by
    //     Benjamini-Hochberg, given as q.
    const {fitRegression,specFrom,fitEachExposure}=await import('../build/regression.js');
    const estimates=r=>r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,lower:e.lower,upper:e.upper,p:e.p,
      ...(e.level!==undefined?{level:e.level}:{}),...(e.interaction?{interaction:e.interaction}:{}),...(e.within?{within:e.within}:{}),
      ...(e.q!==undefined?{q:e.q}:{})}));
    const model=r=>({columns:r.columns,rows:r.rows,loglik:r.loglik,level:r.level,...(r.strata?{strata:r.strata}:{}),
      ...(r.alpha?{alpha:r.alpha}:{}),estimates:estimates(r)});
    const synthetic=JSON.parse(await readFile(new URL('../tests/fixtures/interaction-reference.json',import.meta.url),'utf8')).rows
      .map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,String(v)])));
    const interaction=[
      {note:'Poisson: temp by zone, with a log population offset',params:{family:'poisson',outcome:'cases',exposure:{column:'temp',as:'numeric'},
        adjust:[{column:'zone',as:'categorical'}],offset:'logpop',errors:'wald',interaction:{modifier:'zone'}}},
      {note:'Logistic: sex by age group',params:{family:'logistic',outcome:'ill',cases:['yes'],controls:['no'],exposure:{column:'sex',as:'categorical'},
        adjust:[{column:'age',as:'categorical'}],errors:'wald',interaction:{modifier:'age'}}},
      {note:'Linear: dose by weight',params:{family:'linear',outcome:'bp',exposure:{column:'dose',as:'numeric'},
        adjust:[{column:'weight',as:'numeric'}],errors:'wald',interaction:{modifier:'weight'}}},
      // WITHIN STRATA (2026-12-27, TODO item 38's rest): the same Poisson interaction with age group absorbed.
      {note:'Poisson: temp by zone, with a log population offset, within age groups as strata',params:{family:'poisson',outcome:'cases',
        exposure:{column:'temp',as:'numeric'},adjust:[{column:'zone',as:'categorical'}],strata:['age'],offset:'logpop',errors:'wald',
        interaction:{modifier:'zone'}}},
    ].map(c=>({...c,...model(fitRegression(synthetic,specFrom(c.params)))}));
    // HAGELLOCH: each child's secondary cases, counted from the infector column as Transmission chains counts them.
    const hagelloch=JSON.parse(await readFile(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8')).features.map(f=>f.properties);
    const infected=new Map();for(const c of hagelloch)if(c.infector!==null&&c.infector!==undefined)infected.set(c.infector,(infected.get(c.infector)??0)+1);
    const children=hagelloch.map(c=>({case_ID:String(c.case_ID),infector:c.infector===null||c.infector===undefined?'':String(c.infector),
      secondary:String(infected.get(c.case_ID)??0),gender:c.gender??''}));
    // BRAZIL 2024: the example's weekly table, with the log of the population as the offset.
    const csv=new URL('../../example-2024-brazil-dengue/data/dengue-rj-2024.csv',import.meta.url);
    let text;
    try{text=readFileSync(csv,'utf8');}
    catch{throw new Error('example-2024-brazil-dengue is not on this machine beside this repository, so this fixture cannot be rebuilt here.');}
    const t=parseCSV(text,250_000,40_000_000);const h=t.headers.map(x=>x.trim());
    const brazil=t.rows.map(v=>Object.fromEntries(h.map((x,i)=>[x,v[i]??''])))
      .map(r=>({municipio:r.municipio,casos:r.casos,tempmed:r.tempmed,pop:r.pop,lpop:r.pop===''?'':String(Math.log(Number(r.pop)))}));
    const negbin=[
      {note:'Hagelloch: secondary cases per child by gender',data:'hagelloch',params:{family:'negbin',outcome:'secondary',exposure:{column:'gender',as:'categorical'},adjust:[],errors:'wald'}},
      {note:'Hagelloch: secondary cases per child, no exposure',data:'hagelloch',params:{family:'negbin',outcome:'secondary',exposure:{column:'',as:'numeric'},adjust:[],errors:'wald',noExposure:true}},
      {note:'Brazil 2024: weekly cases on air temperature, within each municipality, per head',data:'brazil',params:{family:'negbin',outcome:'casos',exposure:{column:'tempmed',as:'numeric'},
        adjust:[],strata:['municipio'],offset:'lpop',errors:'wald'}},
    ].map(c=>({...c,...model(fitRegression(c.data==='hagelloch'?children:brazil,specFrom(c.params)))}));
    const each={family:'poisson',outcome:'cases',exposure:{column:'temp',as:'numeric'},exposureColumns:['temp','dose','weight','bp'],
      adjust:[{column:'zone',as:'categorical'}],offset:'logpop',errors:'wald'};
    const multiplicity=['holm','fdr'].map(method=>({note:`One Poisson model per exposure column, adjusted by ${method==='holm'?'Holm':'Benjamini-Hochberg'}`,
      params:{...each,multiplicity:method},models:fitEachExposure(synthetic,{...each,multiplicity:method}).map(m=>({column:m.column,...model(m.result)}))}));
    return {fixture:{
      ...base('regression-counts-001','regression','Regression: interaction, negative binomial, adjusted p','src/regression.ts#fitRegression; src/regression.ts#fitEachExposure; kernel/src/glm.rs; kernel/src/negbin.rs; kernel/src/multiplicity.rs'),
      source:'Three tables. synthetic: rows made up for Fieldwork\'s tests (tests/fixtures/interaction-reference.json). hagelloch: the 188 cases of Pfeilsticker\'s 1861 measles outbreak as the outbreaks R package (1.9.0) gives them, each child\'s secondary cases counted from infector. brazil: Sánchez-Marqués and Sánchez, DATASET_MULTIMODAL_V8, Zenodo doi:10.5281/zenodo.22029053, CC BY 4.0, as extracted to example-2024-brazil-dengue/data/dengue-rj-2024.csv; tempmed is InfoDengue\'s weekly mean air temperature.',
      declaredParameters:{level:95,
        semantics:'INTERACTION: the columns are R\'s model.matrix for x * m, every main effect before x:m, a categorical term against its first value in sorted order. Within each level l of a categorical modifier, the exposure\'s estimate is b_x + b_x:m[l], with variance v_xx + v_ll + 2 v_xl from the model covariance; at the reference level it is b_x. Logistic: the outcome is 1 for cases, 0 for controls. NEGATIVE BINOMIAL (NB2): Var(y) = mu + alpha mu^2, k = 1 / alpha, alpha and the coefficients by maximum likelihood, standard errors from the observed information; strata absorbed by maximum likelihood over the stratum intercepts, a stratum with no events dropped; no exposure is the intercept alone. Wald intervals on the coefficient scale; alpha\'s on its own scale. ADJUSTED P: over the exposure term of each model, Holm\'s step-down or Benjamini-Hochberg\'s step-up, q never above 1; the intervals are not adjusted. A row missing any column the model reads is left out.',
        equivalentTo:"statsmodels: smf.glm('cases ~ temp * C(zone)', family=Poisson(), offset=logpop); smf.glm('ill01 ~ C(sex) * C(age)', family=Binomial()); smf.ols('bp ~ dose * weight'); smf.negativebinomial('y ~ x [+ C(stratum)]', offset=...).fit(method='newton'); statsmodels.stats.multitest.multipletests(p, method='holm' | 'fdr_bh')"},
      input:{tables:{synthetic:{columns:Object.keys(synthetic[0]),rows:synthetic},hagelloch:{columns:Object.keys(children[0]),rows:children},
        brazil:{csvSha256:sha256(readFileSync(csv)),columns:Object.keys(brazil[0]),rowCount:brazil.length,rows:brazil}}},
      output:{interaction,negbin,multiplicity},
      note:'Recompute each case from its table and params. interaction and multiplicity cases read synthetic; each negbin case names its table in data. Only reported terms are listed; the intercept is not, except as no exposure\'s one estimate.'
    },files:{}};
  },
  async 'rate-unresolved-001'(){
    // THE CASES WHOSE OUTCOME IS NOT YET KNOWN (fepi-3, 0.236; lab check 83). SYNTHETIC, AND SAID SO: none of the worked
    // examples carries resolved outcomes (the field epidemiology audit, section 8), so the counts are made to reach every
    // rule -- a group of several records, one beside a blank, one where the unresolved leave no room for the deaths, one
    // with no outcome known, one below the stated minimum, and known counts on both sides of 300, where the interval
    // changes from exact to Wilson. Built by the step's own function, with and without the interval. C has a counted record
    // beside the blank, so a partial blank is not read as zero; I has 350 cases but 250 known, so the switch to Wilson is
    // read from the known count, not the denominator (both from the PR 25 review).
    const {computeRate}=await import('../build/rate.js');
    const rows=[['A',10,40,10],['A',20,60,30],['B',120,600,200],['B',30,150,50],['C',5,20,4],['C',5,30,''],['D',30,50,25],
      ['E',0,10,10],['F',2,8,1],['G',45,900,0],['H',0,30,5],['I',40,350,100]];
    const records=rows.map(([district,deaths,cases,held],i)=>({id:`r${i+1}`,properties:{district,deaths,cases,'in hospital':held}}));
    const declared={numeratorField:'deaths',denominatorField:'cases',groupBy:'district',unresolvedField:'in hospital',
      denominatorUnit:'people',rateKind:'proportion',multiplier:100,minimumDenominator:10,numeratorPeriod:'2025',denominatorVintage:'2025'};
    const out=(interval,held=records)=>{const r=computeRate(held,{...declared,...(interval?{interval:true}:{})});
      return {rows:r.rows.map(({group,numerator,denominator,rate,resolved})=>({group,numerator,denominator,rate,resolved:resolved??null})),
        overall:r.overall,resolvedOverall:r.resolvedOverall??null};};
    return {fixture:{
      ...base('rate-unresolved-001','rate','Rate with a denominator: the proportion among the outcomes known, synthetic counts','src/rate.ts#computeRate'),
      declaredParameters:{...declared,intervalLevel:95,exactBelow:300,
        semantics:'Within each group, the summed numerator over the summed denominator, times the multiplier, as before. Where an unresolved count is named: the summed unresolved, blank in any record making the group\'s blank; the known count, the denominator less the unresolved; and the numerator over the known count, times the multiplier, unless the count is blank or negative, the numerator exceeds the known count, or the known count is 0. With the interval, the same 95% rule as the rate: exact (Clopper-Pearson) where the known count is below 300, Wilson score from 300. Over every group, the same from the sums, and none where any group\'s count is blank. A group below the minimum denominator has no rate and no such figure.'},
      source:'Synthetic counts made for this check: none of the worked examples carries resolved outcomes.',
      input:{records:records.map(r=>r.properties)},
      // AND WITHOUT THE BLANK, so the figure over every group is reached as well as withheld.
      output:{withoutInterval:out(false),withInterval:out(true),
        withoutBlank:{districtLeftOut:'C',...out(true,records.filter(r=>r.properties.district!=='C'))}}},files:{}};
  },
  async 'rate-standardized-001'(){
    // AGE STANDARDIZATION (fepi-3, 0.236; lab check 84). Western Cape DR-TB's records tested by age group and sex, CC0, as
    // the example's 6th workflow standardizes them directly, rifampicin resistance and MDR; and synthetic counts made to
    // reach every rule, by both methods: a missing stratum, no events, a stratum the reference lacks, a record with no
    // stratum, events that are not whole, groups the reference expects no events in, a group below the minimum denominator
    // with the interval off, and a stratum that is null. Built by the step's own function.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:western-cape-dr-tb-2018');
    const repo=new URL('../../example-2018-western-cape-dr-tb/',import.meta.url).pathname;
    if(!existsSync(repo))throw new Error('example-2018-western-cape-dr-tb is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const csv=execFileSync('git',['-C',repo,'show',`${pin.commit}:data/western-cape-demographics.csv`],{env:OWN_REPO_ENV}).toString().trim().split(/\r?\n/);
    const head=csv[0].split(',');
    const tested=csv.slice(1).map(line=>Object.fromEntries(line.split(',').map((v,i)=>[head[i],/^\d+$/.test(v)?Number(v):v])));
    const {computeRate,readReference}=await import('../build/rate.js');
    // THE REFERENCE AS A TABLE, the stratum a key and the people its value, as Total within groups leaves it.
    const referenceOf=(rows,stratum,people,events)=>{const sums=new Map();
      for(const r of rows){const t=sums.get(r[stratum])??{p:0,e:0};t.p+=r[people];if(events)t.e+=r[events];sums.set(r[stratum],t);}
      return {kind:'data-table',keys:[stratum,...(events?[events]:[])],valueField:people,rowCount:sums.size,missingValueCount:0,
        rows:[...sums].map(([k,t])=>({key:{[stratum]:k,...(events?{[events]:t.e}:{})},value:t.p}))};};
    const scenario=(name,records,declared,reference)=>{
      const r=computeRate(records.map((p,i)=>({id:`r${i+1}`,properties:p})),declared,readReference(reference,declared));
      return {name,declared,records,reference:reference.rows.map(x=>({stratum:x.key[declared.referenceStratumColumn],
          people:x.value,...(declared.referenceEventsColumn?{events:x.key[declared.referenceEventsColumn]}:{})})),
        output:{rows:r.rows.map(({group,numerator,denominator,rate,standardized})=>({group,numerator,denominator,rate,standardized:standardized??null})),
          overall:r.overall,standardizedOverall:r.standardizedOverall??null,referenceStrata:r.referenceStrata}};};
    const tb=numerator=>({numeratorField:numerator,denominatorField:'total_tested',groupBy:'sex',denominatorUnit:'people',rateKind:'proportion',
      multiplier:100,minimumDenominator:1,numeratorPeriod:'2008 to 2013',denominatorVintage:'2008 to 2013',interval:true,
      standardize:'direct',stratumField:'age_group',referenceStratumColumn:'age_group',referencePopulationColumn:'total_tested'});
    const made=(rows)=>rows.map(([area,age,deaths,people])=>({area,age,deaths,people}));
    const synthetic=made([['A','young',10,1000],['A','old',40,1000],['B','young',5,500],['B','old',90,1500],['C','old',12,400],
      ['D','young',0,300],['D','old',0,200],['E','young',3,100],['E','middle',2,100],['F','young',2.5,400],['F','old',7,300],
      ['G','young',4,200],['G','',1,50],['H','young',1,40],['H','old',2,30]]);
    const complete=keep=>synthetic.filter(r=>keep.includes(r.area));
    const reference=made([['','young',30,6000],['','old',120,4000]]);
    const syn=(standardize,events)=>({numeratorField:'deaths',denominatorField:'people',groupBy:'area',denominatorUnit:'people',rateKind:'ratio',
      multiplier:1000,minimumDenominator:0,numeratorPeriod:'2025',denominatorVintage:'2025',interval:true,standardize,stratumField:'age',
      referenceStratumColumn:'age',referencePopulationColumn:'people',...(events?{referenceEventsColumn:'deaths'}:{})});
    const none=made([['I','infant',1,50],['J','infant',0,80],['K','infant',0,20],['K','young',3,100]]);
    const withInfant=made([['','young',30,6000],['','old',120,4000],['','infant',0,1000]]);
    // A NULL STRATUM IS BLANK, as `String(value ?? '')` reads it: L's second record has none, so L gets no figure.
    const withNull=[...complete(['A','B']),{area:'L',age:'young',deaths:1,people:200},{area:'L',age:null,deaths:0,people:10}];
    return {fixture:{
      ...base('rate-standardized-001','rate','Rate with a denominator: age standardization, direct and indirect','src/rate.ts#computeRate; src/rate-standardize.ts#standardizedFigure; kernel/src/standardize.rs; kernel/src/lib.rs#regularized_gamma_q'),
      declaredParameters:{intervalLevel:95,
        semantics:'Direct: within each group, each stratum\'s rate (events over people) weighted by the reference\'s share of people in that stratum, times the multiplier, with Fay and Feuer\'s (1997) gamma interval: lower Gamma^-1(alpha/2; y^2/v, scale v/y), 0 where y is 0, upper Gamma^-1(1-alpha/2; (y+wM)^2/(v+wM^2), scale (v+wM^2)/(y+wM)), v the sum of w^2 events/people^2 and wM the largest w/people. No figure where a reference stratum has no people here, where a stratum here is not in the reference, or where a record has no stratum. Indirect: the events observed over those expected, the sum of people here times the reference\'s rate in each stratum, with the exact Poisson interval on the events observed (chi-square, 0 below where none is observed), and no interval where the events are not whole. No figure where nothing is expected, nor for the reasons above. Over every group, the same from the strata summed across groups, so a stratum one group lacks can be filled by another: none where the pooled strata miss a reference stratum or a record has none, nor where a group has events and no population. A group below the minimum denominator has no rate and so no standardized figure, but its strata still count over every group. Without the interval, no bounds. A stratum that is null is blank. The crude rate is kept in every group.'},
      source:`Western Cape DR-TB, 2008 to 2013, data/western-cape-demographics.csv at ${pin.commit} (McIntosh et al. 2018, Dryad, CC0-1.0); and synthetic counts made for this check.`,
      output:{scenarios:[
        scenario('Western Cape rifampicin resistance by sex, direct by age group',tested,tb('rif_resistant'),referenceOf(tested,'age_group','total_tested')),
        scenario('Western Cape MDR by sex, direct by age group',tested,tb('mdr'),referenceOf(tested,'age_group','total_tested')),
        scenario('synthetic, direct, every rule',synthetic,syn('direct'),referenceOf(reference,'age','people')),
        scenario('synthetic, direct, every group complete',complete(['A','B','D','F','H']),syn('direct'),referenceOf(reference,'age','people')),
        scenario('synthetic, indirect, every rule',synthetic,syn('indirect',true),referenceOf(reference,'age','people','deaths')),
        scenario('synthetic, indirect, every group complete',complete(['A','B','C','D','F','H']),syn('indirect',true),referenceOf(reference,'age','people','deaths')),
        scenario('synthetic, indirect, nothing expected',none,syn('indirect',true),referenceOf(withInfant,'age','people','deaths')),
        scenario('synthetic, direct, a group below the minimum and no interval',complete(['A','B','D','F','H']),
          {...syn('direct'),minimumDenominator:100,interval:false},referenceOf(reference,'age','people')),
        scenario('synthetic, indirect, a stratum that is null',withNull,syn('indirect',true),referenceOf(reference,'age','people','deaths'))]}},files:{}};
  },
  async 'rate-rio-001'(){
    // RATE ON RIO DE JANEIRO'S 2024 DENGUE (2026-12-01, lab check 57): the example's "Where was incidence highest?", its
    // table fetched as the example's build fetches it, and the step's records and result.
    const pin=JSON.parse(await readFile(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id==='urn:fieldwork:example:brazil-dengue-rj-2024');
    const repo=new URL('../../example-2024-brazil-dengue/',import.meta.url).pathname;
    if(!existsSync(repo))throw new Error('example-2024-brazil-dengue is not on this machine beside this repository.');
    const {execFileSync}=await import('node:child_process');
    const doc=JSON.parse(gunzipSync(execFileSync('git',['-C',repo,'show',`${pin.commit}:fieldwork-project.json.gz`],{maxBuffer:1<<30,env:OWN_REPO_ENV})));
    const w=validateWorkflow(doc.workflows.find(x=>x.document.name==='Where was incidence highest?').document);
    const {tableFromFetched}=await import('../build/data-table-ui.js');
    for(const n of w.nodes){if(n.type!=='table_input'||!n.params.remote||n.params.data?.rows?.length)continue;const q=n.params;
      const read=await tableFromFetched(pinnedRemoteFile(q.remote),{keys:q.keys,valueField:q.valueField,unit:q.unit,...(q.wide?{wide:q.wide}:{}),
        primaryKey:q.data.primaryKey,secondaryKeys:q.data.secondaryKeys});
      n.params.data={...read.data,...(q.data.source?{source:q.data.source}:{})};}
    const {computeRate,fromTable,fromWideTable}=await import('../build/rate.js');
    const node=w.nodes.find(n=>n.type==='rate'),from=w.edges.find(e=>e.to===node.id&&e.port==='records').from;
    const run=await executeWorkflow(w,async()=>w.nodes.filter(n=>n.type==='study_area').map(a=>({subject:`urn:fieldwork:area:${a.id}`,predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'})));
    const p=node.params,table=run.tables[from];
    const records=p.tableForm==='wide'?fromWideTable(table,[p.numeratorField,p.denominatorField,p.groupBy??'']):fromTable(table,p.measureKey||'measure');
    const r=computeRate(records,p);
    const fields=[p.numeratorField,p.denominatorField,...(p.groupBy?[p.groupBy]:[])];
    return {fixture:{
      ...base('rate-rio-001','rate','Rate with a denominator: dengue per 100,000, Rio de Janeiro, 2024','src/rate.ts#computeRate'),
      declaredParameters:{numeratorField:p.numeratorField,denominatorField:p.denominatorField,groupBy:p.groupBy??null,
        multiplier:p.multiplier,minimumDenominator:p.minimumDenominator,rateKind:p.rateKind,
        semantics:'Within each group, the summed numerator over the summed denominator, times the multiplier; no rate where the denominator is zero or below the minimum; the overall rate is the sums over all groups.'},
      source:`Dengue in Rio de Janeiro state, 2024: the example repository at ${pin.commit}`,
      input:{records:records.map(x=>Object.fromEntries(fields.map(f=>[f,x.properties[f]])))},
      output:{rows:r.rows.map(({group,numerator,denominator,rate})=>({group,numerator,denominator,rate})),overall:r.overall}},files:{}};
  },
  async 'two-by-two-rates-snow-001'(){
    // THE RATE RATIO, NOW THE TWO-BY-TWO'S (experiment 161, step 6). Lab check 27's four comparisons, made by the
    // two-by-two's rate layout from tables the South London workflows themselves produce: Table IX as the bundle
    // carries it, and the supply-group totals the people workflow's `by-supply` step computes from Tables VIII and
    // XII. Nothing is retyped here, so a change to either workflow changes the fixture.
    const path=new URL('../../example-1855-cholera-south-london/fieldwork-project.json.gz',import.meta.url);
    const bundle=readBundle(path);
    const named=name=>{const found=bundle.workflows.filter(w=>w.document?.name===name);
      if(found.length!==1)throw new Error(`The South London checkout carries ${found.length} workflows named "${name}".`);
      return found[0].document;};
    const reasoner={reason:async()=>({conclusions:[]})};
    const tableIX=named('How many died per house supplied by each water company?').nodes.find(n=>n.id==='table-ix').params.data;
    const people=(await executeWorkflow(structuredClone(named('Were deaths more common with one water supply than the other?')),reasoner)).tables['by-supply'];
    const SV='Southwark and Vauxhall Company only',LB='Lambeth Company only',BOTH='Lambeth Company and Southwark and Vauxhall Company';
    const houses={exposureColumn:'supplier',outcomeColumn:'measure',caseValue:'deaths',nonCaseValue:'',unitsAtRiskValue:'houses',level:95};
    const persons={exposureColumn:'water_supply',outcomeColumn:'measure',caseValue:'deaths_seven_weeks',nonCaseValue:'',
      unitsAtRiskValue:'population_1851',level:95};
    const compare=(note,table,request,exposed,unexposed,denominatorUnit)=>{
      const r=computeRateTwoByTwo(table,{...request,exposed,unexposed});
      const [rr]=r.estimates;
      const side=(label,events,unitsAtRisk)=>({name:label,label,events,unitsAtRisk,rate:events/unitsAtRisk});
      return {note,level:95,method:rr.method,denominatorUnit,
        request:{...request,exposed,unexposed},
        compared:side(exposed,r.cells.exposedEvents,r.cells.exposedUnitsAtRisk),
        reference:side(unexposed,r.cells.unexposedEvents,r.cells.unexposedUnitsAtRisk),
        ratio:rr.value,lower:rr.lower,upper:rr.upper,strataLeftOut:r.strataLeftOut,sentence:rateTwoByTwoSentence(r)};};
    const comparisons=[
      compare('Snow Table IX, per house',tableIX,houses,'Southwark and Vauxhall Company','Lambeth Company','houses'),
      compare('Table XII supply groups, per person',people,persons,SV,LB,'people'),
      compare('the intermingled area against Lambeth only',people,persons,BOTH,LB,'people'),
      compare('S&V only against the intermingled area',people,persons,SV,BOTH,'people')];
    const plain=t=>({keys:t.keys,valueField:t.valueField,rows:t.rows.map(row=>({key:row.key,value:row.value}))});
    return {fixture:{
      ...base('two-by-two-rates-snow-001','two_by_two','Two-by-two table','src/two-by-two-rates.ts#computeRateTwoByTwo'),
      source:'John Snow, On the Mode of Communication of Cholera, 2nd ed., 1855: Table IX for houses, as the South London example carries it; Tables VIII and XII totalled by declared water supply for people, by that example\'s own workflow.',
      declaredParameters:{semantics:'The two-by-two read as events and units at risk: for each group, the events are the row whose outcome-column value is caseValue and the units at risk the row whose value is unitsAtRiskValue. Rate ratio (a1/n1)/(a0/n0), with a log-normal interval exp(ln RR +/- z sqrt(1/a1 + 1/a0)), z for 95% being 1.959963984540054.',
        equivalentTo:"statsmodels.stats.rates.confint_poisson_2indep(a1, n1, a0, n0, method='wald-log')"},
      input:{tableIX:plain(tableIX),bySupply:plain(people)},
      output:{comparisons},
      note:'Recompute each comparison from its counts. The counts are also recoverable from `input` with the comparison\'s `request`.'
    },files:{}};
  },

  'regression-salmonella-001'(){
    // THE SALMONELLA CASE-CONTROL MODEL, as the worked example declares it: Galia melon in April, adjusted for age group
    // (seven groups) and sex, cases against the classical controls and, as a second case, against the panel controls.
    // CC BY 4.0, Luczynska et al. 2022, so the rows travel in the fixture; only the four columns the model reads.
    const dir=new URL('../../example-2021-salmonella-germany/data/',import.meta.url);
    const read=name=>{const text=readFileSync(new URL(name,dir),'utf8');const t=parseCSV(text,MAX_ROWS_SALMONELLA);
      const h=t.headers.map(x=>x.trim());
      return {sha256:sha256(Buffer.from(text,'utf8')),rows:t.rows.map(v=>Object.fromEntries(h.map((x,i)=>[x,v[i]==='NA'?'':(v[i]??'')])))};};
    const all=read('Complete_dataset_Luczynska_et_al_2022.csv'),panel=read('FM_HuGo_controls_Luczynska_et_al_2022.csv');
    const COLUMNS=['fall','galiamelo_apr2','age_group7','sex'];
    const keep=rows=>rows.map(r=>Object.fromEntries(COLUMNS.map(c=>[c,r[c]??''])));
    const params={family:'logistic',outcome:'fall',cases:['1'],controls:['0'],exposure:{column:'galiamelo_apr2',as:'categorical'},
      adjust:[{column:'age_group7',as:'categorical'},{column:'sex',as:'categorical'}]};
    const fitted=(rows,errors)=>{const r=fitRegression(rows,specFrom({...params,errors}));
      return {columns:r.columns,rows:r.rows,iterations:r.iterations,loglik:r.loglik,errors:r.errors,level:r.level,
        estimates:r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,ratio:e.ratio,lower:e.lower,upper:e.upper}))};};
    const classical=keep(all.rows.filter(r=>r.fall==='1'||r.fall==='0'));
    const matched=keep([...all.rows.filter(r=>r.fall==='1'),...panel.rows]);
    const cases=[
      {note:'Cases against the classical controls, likelihood-ratio intervals: the published 96 (15-2100)',rowsFrom:'classical',errors:'profile',...fitted(classical,'profile')},
      {note:'Cases against the panel controls, likelihood-ratio intervals: the published 18 (4.6-100)',rowsFrom:'panel',errors:'profile',...fitted(matched,'profile')},
      {note:'Cases against the classical controls, Wald intervals from the model',rowsFrom:'classical',errors:'wald',...fitted(classical,'wald')}];
    return {fixture:{
      ...base('regression-salmonella-001','regression','Regression','src/regression.ts#fitRegression'),
      source:'Luczynska et al. 2022, Salmonella Braenderup outbreak, Germany 2021, case-control data. Zenodo doi:10.5281/zenodo.7333295, CC BY 4.0.',
      declaredParameters:{semantics:'Logistic regression of fall (case 1, control 0; other values left out) on galiamelo_apr2, adjusted for age_group7 and sex, each entered as categories against the first value in sorted order. Fitted by maximum likelihood (IRLS). Wald: coefficient plus or minus z times the standard error from the inverse information. Likelihood-ratio (profile): each limit is where the log-likelihood, refitted with that coefficient held fixed, has fallen by z^2/2 from its maximum. z for 95% is 1.959963984540054. A row missing any of the four columns is left out.',
        equivalentTo:"statsmodels: smf.glm('y ~ C(galiamelo_apr2) + C(age_group7) + C(sex)', family=Binomial()).fit(); R: glm(..., family = binomial) with confint() for the profile limits.",
        params},
      input:{columns:COLUMNS,classical:{sha256:all.sha256,rows:classical},panel:{sha256:panel.sha256,rows:matched}},
      output:{cases},
      note:'Recompute each case from its own rows (`rowsFrom`) and `errors`. Only reported terms are listed; the intercept is not.'
    },files:{}};
  },

  async 'regression-hac-synthetic-001'(){
    // THE NYC ESTIMATOR, OFFLINE (`lab-6`, 2026-12-23; lab check 88). Check 33 fetches the New York counts from Zenodo,
    // which skips in the browser kernel and ties CI to an outside service. These rows are made here, so they travel in
    // the fixture: 2,000 days, a pollutant-like exposure and the counts both autocorrelated (AR(1) on the log rate), a
    // temperature-like spline term, a holiday-like 0/1, 200 strata of 10 consecutive days absorbed as NYC's are, one
    // stratum with no events (dropped), and three rows missing a value (left out). The same model as NYC's, by the same
    // function, with HAC errors at 14 and at 3 lags and with model-based errors.
    const {fitRegression,specFrom}=await import('../build/regression.js');
    let seed=20261223;const uniform=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+0.5)/4294967296;};
    const normal=()=>Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform());
    const poisson=mean=>{let k=0,p=Math.exp(-mean),c=p;const u=uniform();while(u>c&&k<1000){k++;p*=mean/k;c+=p;}return k;};
    const rows=[];let exposure=0,noise=0;
    for(let day=0;day<2000;day++){
      exposure=0.7*exposure+normal();noise=0.6*noise+0.25*normal();
      const temp=15+10*Math.sin(2*Math.PI*day/365.25)+2*normal(),holiday=day%37===0?1:0,stratum=`s${String(Math.floor(day/10)).padStart(3,'0')}`;
      const level=Math.log(4)+0.3*Math.sin(2*Math.PI*Math.floor(day/10)/20);
      const mean=Math.exp(level+0.08*exposure+0.002*(temp-15)**2-0.2*holiday+noise);
      const count=stratum==='s117'?0:poisson(mean);
      const date=new Date(Date.UTC(2020,0,1)+day*86400000).toISOString().slice(0,10);
      rows.push({date,count:String(count),exposure:String(exposure),temp:String(temp),holiday:String(holiday),stratum});
    }
    rows[500].exposure='';rows[1234].temp='';rows[1999].count='';
    const params={family:'poisson',outcome:'count',exposure:{column:'exposure',as:'numeric'},
      adjust:[{column:'temp',as:'spline'},{column:'holiday',as:'numeric'}],strata:'stratum',order:'date'};
    const fitted=(errors,hacLag)=>{const r=fitRegression(rows,specFrom({...params,errors,...(hacLag?{hacLag}:{})}));
      return {hacLag:hacLag??null,columns:r.columns,rows:r.rows,strata:r.strata,iterations:r.iterations,loglik:r.loglik,errors:r.errors,level:r.level,
        estimates:r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,ratio:e.ratio,lower:e.lower,upper:e.upper}))};};
    return {fixture:{
      ...base('regression-hac-synthetic-001','regression','Regression: Poisson with absorbed strata and HAC errors, synthetic rows','src/regression.ts#fitRegression; kernel/src/glm.rs'),
      source:'Synthetic daily counts made for this check, seeded 20261223, so that check 33\'s New York estimator can be checked with no fetch and in the browser kernel.',
      declaredParameters:{semantics:'Poisson regression of count on exposure, adjusted for a cubic B-spline of temp with 4 degrees of freedom (R splines::bs, interior knots at the type-7 quantiles of the used rows, boundary at their range) and holiday, with one stratum per value of `stratum` absorbed by the conditional Poisson likelihood; a stratum with no events is dropped from the fit, and its rows keep their place in the date order with a score of 0, as in the fit with one indicator per stratum, where its fitted values go to zero. Rows in date order; a row missing any model column is left out and takes no place. Model-based errors from the inverse information; HAC errors Newey-West with Bartlett weights and the stated lags over the date-ordered rows so placed, without small-sample correction.',
        equivalentTo:"statsmodels: sm.GLM(count, [exposure, bs(temp, df=4), holiday, stratum indicators], family=Poisson()).fit(cov_type='HAC', cov_kwds={'maxlags': lags, 'use_correction': False}), as check 33 fits New York, with the Newey-West sum (statsmodels.stats.sandwich_covariance.S_hac_simple) taken over the scores with the dropped stratum's rows in place at 0.",
        params},
      input:{columns:Object.keys(rows[0]),rows},
      output:{cases:[{note:'HAC errors, 14 lags, as New York',errors:'hac',...fitted('hac',14)},
        {note:'HAC errors, 3 lags',errors:'hac',...fitted('hac',3)},
        {note:'Model-based errors',errors:'wald',...fitted('wald')}]},
      note:'Recompute each case from input.rows and params, with the case\'s hacLag.'
    },files:{}};
  },
  'regression-nyc-001'(){
    // THE NYC MODEL, fetched rather than carried. The daily counts are the New York City health department's, whose
    // terms reserve all rights, so neither Fieldwork's example nor this fixture redistributes them: the fixture names
    // the authors' Zenodo package, the member and its digest, and the lab fetches it. Exported from a local copy of
    // the same package, NYC_PKG, checked against that digest.
    const path=process.env.NYC_PKG;
    if(!path)throw new Error('Set NYC_PKG to a local copy of the authors\' Zenodo package to export this fixture.');
    const url='https://zenodo.org/api/records/22757330/files/NYC_Pediatric_Asthma_Ozone_JHM_Reproducibility_v1.0.zip/content';
    const entry='NYC_Pediatric_Asthma_Ozone_JHM_Reproducibility_v1.0/Data/Core/Derived/analysis_master_raw_rebuild.csv';
    const archive=readFileSync(path),zip=unzipSync(archive),bytes=zip[entry];
    if(!bytes)throw new Error(`${entry} is not in ${path}.`);
    const t=parseCSV(new TextDecoder().decode(bytes),MAX_ROWS_NYC);const h=t.headers.map(x=>x.trim());
    const rows=t.rows.map(v=>Object.fromEntries(h.map((x,i)=>[x,v[i]==='NA'?'':(v[i]??'')]))).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
    const params={family:'poisson',outcome:'count',exposure:{column:'o3_lag02_10',as:'numeric'},
      adjust:[{column:'pm25_lag02_10',as:'numeric'},{column:'no2_lag02_10',as:'numeric'},{column:'tmean_lag03',as:'spline'},
        {column:'holiday',as:'numeric'}],strata:'stratum',hacLag:14,order:'date'};
    const fitted=errors=>{const r=fitRegression(rows,specFrom({...params,errors}));
      return {columns:r.columns,rows:r.rows,strata:r.strata,iterations:r.iterations,loglik:r.loglik,errors:r.errors,level:r.level,
        estimates:r.estimates.map(e=>({term:e.term,column:e.column,coefficient:e.coefficient,se:e.se,ratio:e.ratio,lower:e.lower,upper:e.upper}))};};
    return {fixture:{
      ...base('regression-nyc-001','regression','Regression','src/regression.ts#fitRegression'),
      source:'Lian D, et al. Data and code for: Ambient ozone and pediatric asthma emergency department visits in New York City. Zenodo doi:10.5281/zenodo.22757330. The authors\' materials CC BY 4.0; the daily counts NYC DOHMH EpiQuery, all rights reserved, so not carried here.',
      declaredParameters:{semantics:'Poisson regression of count on o3_lag02_10, adjusted for pm25_lag02_10, no2_lag02_10, a cubic B-spline of tmean_lag03 with 4 degrees of freedom (R splines::bs, interior knots at the type-7 quantiles, boundary at the range) and holiday, with one stratum per value of `stratum` absorbed by the conditional Poisson likelihood; a stratum with no events is dropped. Rows in date order; a row missing any model column is left out. Model-based errors from the inverse information; HAC errors Newey-West with Bartlett weights and 14 lags over the date-ordered rows, without small-sample correction.',
        equivalentTo:"statsmodels: smf.glm('count ~ o3_lag02_10 + pm25_lag02_10 + no2_lag02_10 + bs(tmean_lag03, df=4) + holiday + C(stratum)', family=Poisson()).fit(cov_type='HAC', cov_kwds={'maxlags': 14}); fixed effects for the strata give the conditional model's slopes. R: gnm(..., eliminate = stratum) with sandwich::NeweyWest(lag = 14, prewhite = FALSE).",
        params,authorsArchivedR:{coefficient:0.059133132965951,se:0.0127276822785079,note:'o3_lag02_10, HAC; from the authors\' archived R output in the package.'}},
      input:{remote:{url,entry,archiveSha256:sha256(archive),sha256:sha256(Buffer.from(bytes))},rowCount:rows.length,
        columns:['date','count','o3_lag02_10','pm25_lag02_10','no2_lag02_10','tmean_lag03','holiday','stratum']},
      output:{cases:[{note:'HAC errors, 14 lags: the published 1.061 (1.035-1.088) per 10 ppb',errors:'hac',...fitted('hac')},
        {note:'Model-based errors: the same coefficients, the information-matrix standard errors',errors:'wald',...fitted('wald')}]},
      note:'Fetch input.remote, check both digests, read the member as CSV with NA empty, sort by date, and recompute each case.'
    },files:{}};
  },

  'area-join-snow-001'(){
    // THE CHOROPLETH'S JOIN, run exactly as the worked example runs it: Table VIII through the
    // declared rate, then onto the study area's 33 named parts.
    //
    // What is independently checkable here is NOT the normalisation. `normaliseName` is this
    // project's own, and a check that re-implemented it would be this author's arithmetic
    // checking this author's arithmetic -- the trap check 27's record names. So the fixture
    // carries three things a separate implementation can recompute without it:
    //
    //   1. The JOIN given keys -- which part takes which value -- which is a merge.
    //   2. The RAW-STRING baseline, which needs no normalisation at all: 23 of 32 on equality.
    //   3. The pairs that only match once folded, so the check can state what the folding did
    //      rather than assume it, and refuse a folding that did something else.
    //
    // And a NEGATIVE CONTROL, constructed, because Snow's data has no near-miss pair that ought
    // to fail. Without one, 32 of 32 is also what a wrong-but-permissive rule scores.
    const {rateParams,joinParams,units,boundaryProvenance,rateTable:source}=southLondonTables();
    const rate=computeRate(fromTable(source,rateParams.measureKey||'measure'),rateParams);
    const table=rateTableOf(rate);
    const joined=joinTableToAreas(units,table,
      {keyField:joinParams.keyField,normalisation:joinParams.normalisation});
    const raw=joinTableToAreas(units,table,{keyField:joinParams.keyField,normalisation:'exact'});

    // A name differing by more than punctuation must NOT match. One boundary part is renamed to a
    // real place that is not in the table; the join has to report it rather than find a home for it.
    const renamed=units.map((unit,index)=>index===16?{id:'Camberwell Green',name:'Camberwell Green'}:unit);
    const control=joinTableToAreas(renamed,table,
      {keyField:joinParams.keyField,normalisation:joinParams.normalisation});

    const shape=result=>({
      counts:result.counts,
      declared:result.declared,
      parts:result.parts.map(p=>({index:p.index,id:p.id,name:p.name,key:p.key,
        value:p.value,matched:p.matched,shared:p.shared})),
      diagnostics:result.diagnostics});

    return {fixture:{
      ...base('area-join-snow-001','join_table_to_area','Join a table to the study area',
        'src/area-join.ts#joinTableToAreas'),
      source:"John Snow, On the Mode of Communication of Cholera, 2nd ed., 1855, Table VIII, through the rate the example declares over it. The part names are the study area's, digitised by Koch and Denike (2006) and modified by the Center for Spatial Data Science; see boundaryProvenance. Read from the example-1855-cholera-south-london checkout, not retyped.",
      boundaryProvenance,
      declaredParameters:{keyField:joinParams.keyField,normalisation:joinParams.normalisation,
        rate:{numeratorField:rateParams.numeratorField,denominatorField:rateParams.denominatorField,
          groupBy:rateParams.groupBy,multiplier:rateParams.multiplier,
          minimumDenominator:rateParams.minimumDenominator,rateKind:rateParams.rateKind,
          measureKey:rateParams.measureKey,denominatorUnit:rateParams.denominatorUnit},
        semantics:'Each part of the study area takes the value of the one table row whose key matches its name, compared for EQUALITY after a declared folding. `fuzzy` folds every run of non-alphanumeric characters to one space and lowercases; `exact` only trims and lowercases. There is no similarity, no threshold and no review band: a name differing by more than the folding is reported unmatched rather than resolved. A part no row names keeps its place with a null value, because a boundary with no data is a fact about the data and not a reason to leave a hole in the map. Two parts sharing one name both take that value. They are flagged `shared` only where they belong to different units, told apart by their id (a part with no id is a unit of its own): the parts of one unit, such as a district\'s islands, share its value and are not flagged (area join 0.3.1; declared here from 2026-11-26).',
        equivalentTo:'A pandas merge of the rate table onto the parts on a folded key, left on the parts so every part survives. The folding itself is NOT independently reimplemented here -- see notEstablished.'},
      input:{
        units:units.map((u,index)=>({index,id:u.id,name:u.name})),
        table:{keys:table.keys,valueField:table.valueField,unit:table.unit,
          rowCount:table.rows.length,
          rows:table.rows.map(r=>({key:r.key,value:r.value}))}},
      output:{cases:[
        {note:'The join the example runs, folding punctuation',normalisation:'fuzzy',
          units:'input.units',...shape(joined)},
        {note:'The same join on the raw strings, which needs no normalisation to recompute',
          normalisation:'exact',units:'input.units',...shape(raw)},
        {note:'A negative control, constructed: one part renamed to a place the table does not carry',
          normalisation:'fuzzy',
          units:'input.units with index 16 renamed from Camberwell to Camberwell Green',
          constructed:'Snow\'s table and these boundaries have no pair that differs by more than punctuation, so nothing in the data tests a name that OUGHT not to match. Without this case, 32 of 32 is also the score of a rule that matched too readily.',
          renamedIndex:16,renamedFrom:units[16].name,renamedTo:'Camberwell Green',
          ...shape(control)}]},
      note:'Recompute each case from `input` and `declaredParameters`. Case 2 is the baseline the folding is measured against; case 1 minus case 2 is what the folding bought, and case 3 is what it must still refuse.'
    },files:{}};
  },

  async 'sample-satellite-s5p-001'(){
    // SAMPLE SATELLITE FILES AT POINTS (experiment 179), against h5py and pyproj. A Sentinel-5P-shaped file made here,
    // with the paths, attributes, dtypes and chunking of the offline NO2 file, read by the same `readAtPoints` the
    // reading worker runs, and tabled by the same `sampleTable`. Synthetic, so it carries no Copernicus data and every
    // pixel's part is known: a swath that shears and widens across track as a real one does, in 3 x 2 chunks, with one
    // pixel per gap kind and qa_value 74, 75 and 76 beside each other, where the two operators differ.
    await h5wasm.ready;
    const rows=12,cols=10,chunks=[1,4,5],n=rows*cols;
    const lat=(r,c)=>40.40+0.045*r+0.004*c, lon=(r,c)=>-74.30+0.06*c*(1+0.03*c)-0.006*r;
    const FILL_VALUE=9.96921e36;
    const special={'5,4':{qa:100},'6,4':{qa:100},'4,6':{no2:FILL_VALUE,qa:255},'7,2':{qa:74},'7,3':{qa:75},'7,7':{qa:76},'3,8':{qa:255}};
    const no2=(r,c)=>special[`${r},${c}`]?.no2??3e-5+r*1e-6+c*1e-7;
    const qa=(r,c)=>special[`${r},${c}`]?.qa??(r<2?50:100);
    const grid=f=>Float32Array.from({length:n},(_,i)=>f(Math.floor(i/cols),i%cols));
    const dir=mkdtempSync(join(tmpdir(),'s5p-lab-')),path=join(dir,'sample-satellite-s5p-001.nc');
    let bytes,read;
    try{
      const out=new h5wasm.File(path,'w');
      const product=out.create_group('PRODUCT'),shape=[1,rows,cols];
      const put=(name,data,dtype,attrs)=>{const d=product.create_dataset({name,data,shape,dtype,chunks,compression:3});
        for(const [k,v] of Object.entries(attrs))d.create_attribute(k,v);};
      put('latitude',grid(lat),'<f',{units:'degrees_north'});
      put('longitude',grid(lon),'<f',{units:'degrees_east'});
      put('nitrogendioxide_tropospheric_column',grid(no2),'<f',{units:'mol m-2'});
      product.create_dataset({name:'qa_value',data:Uint8Array.from({length:n},(_,i)=>qa(Math.floor(i/cols),i%cols)),shape,dtype:'<B',chunks,compression:3})
        .create_attribute('scale_factor',new Float32Array([0.01]));
      product.create_dataset({name:'time_utc',data:Array.from({length:rows},(_,r)=>`2023-06-07T17:24:${String(r).padStart(2,'0')}.000000Z`),shape:[1,rows]});
      out.close();
      bytes=readFileSync(path);
      const centre=(r,c)=>[lon(r,c),lat(r,c)].map(v=>Math.fround(v));
      const between=(a,b,t,dx=0,dy=0)=>{const p=centre(...a),q=centre(...b);return [p[0]+(q[0]-p[0])*t+dx,p[1]+(q[1]-p[1])*t+dy];};
      // Each point says what it is there to test.
      const points=[
        ['on-centre','exactly on the centre of (5,4)',centre(5,4)],
        ['near-tie-along','just past halfway from (5,4) to (6,4), along track',between([5,4],[6,4],0.5,0,2e-5)],
        ['near-tie-across','just short of halfway from (5,4) to (5,5), across track',between([5,4],[5,5],0.4995)],
        ['chunk-edge','between columns 4 and 5, which are in different chunks',between([9,4],[9,5],0.52)],
        ['no-retrieval','on the pixel whose value is the fill',centre(4,6)],
        ['qa-74','on a pixel with qa_value 74',centre(7,2)],
        ['qa-75','on a pixel with qa_value 75: passes at or above, fails above',centre(7,3)],
        ['qa-76','on a pixel with qa_value 76',centre(7,7)],
        ['qa-fill','on a pixel whose qa_value is the fill, 255',centre(3,8)],
        ['row-0','in the first scanline, where qa_value is 50',between([0,1],[1,2],0.3)],
        ['past-edge-in','beyond the last column, within the off-swath margin (the margin is set by the nearer, along-track neighbour)',between([6,8],[6,9],1.4)],
        ['past-edge-out','beyond the last column, past the margin',between([6,8],[6,9],2.4)],
        ['far','far from the swath',[-73.0,41.5]],
      ].map(([id,why,[x,y]])=>({id,name:why,lon:x,lat:y}));
      const file=new h5wasm.File(path,'r');
      try{read=readAtPoints(file,{variable:'PRODUCT/nitrogendioxide_tropospheric_column',latitude:'PRODUCT/latitude',
        longitude:'PRODUCT/longitude',time:'PRODUCT/time_utc',quality:{variable:'PRODUCT/qa_value'}},points);}
      finally{file.close();}
      const reader=readerFor({route:{id:'pc-s5p-no2'}});
      if(!reader)throw new Error('The routes carry no reader for pc-s5p-no2.');
      const reading={itemId:'S5P_OFFL_L2__NO2____FIXTURE',href:'sample-satellite-s5p-001.nc',stream:'OFFL',orbit:29273,
        datetime:'2023-06-07T17:24:00Z',units:read.units,qaScale:read.qaScale,pixels:read.pixels,requests:null,bytes:null};
      // 8 June has no file, so every point has a "no overpass" row for it.
      const cases=['>=','>'].map(operator=>{const {table,counts}=sampleTable(points,[reading],'2023-06-07','2023-06-08',reader,operator);
        return {operator,counts:{rows:counts.rows,passing:counts.passing,belowQuality:counts.belowQuality,noRetrieval:counts.noRetrieval,
          noOverpass:counts.noOverpass},rows:table.rows.map(r=>({...r.key,value:r.value}))};});
      return {fixture:{
        ...base('sample-satellite-s5p-001','sample_satellite_files_at_points','Sample satellite files at points',
          'src/satellite-read.ts#readAtPoints, src/satellite-sample.ts#sampleTable'),
        source:'Synthetic: a Sentinel-5P-shaped NetCDF-4 file written by h5wasm in Node with the PRODUCT paths, attributes, dtypes and chunking of the offline NO2 file read on 2026-11-05. No Copernicus data.',
        declaredParameters:{file:'sample-satellite-s5p-001.nc',
          paths:{value:'PRODUCT/nitrogendioxide_tropospheric_column',latitude:'PRODUCT/latitude',longitude:'PRODUCT/longitude',
            quality:'PRODUCT/qa_value',time:'PRODUCT/time_utc'},
          from:'2023-06-07',until:'2023-06-08',fileDate:'2023-06-07',fileDatetime:reading.datetime,stream:reading.stream,orbit:reading.orbit,
          pixel:{rule:'the pixel whose centre is nearest the point, among centres with |lat| <= 90 and |lon| <= 180',
            distance:'sqrt(((lon - lon_c) * cos(lat of the point))^2 + (lat - lat_c)^2), in degrees',
            offSwath:`no pixel when that distance exceeds max(${OFF_SWATH_FACTOR} x half the distance from the centre to its nearest of the four neighbouring centres, measured the same way with cos(lat of the centre), ${OFF_SWATH_FLOOR} degrees)`},
          fill:{value:`values at or above ${FILL} are no retrieval`,quality:'a qa_value stored as 255 is no retrieval'},
          quality:{threshold:reader.quality.threshold,compare:'the stored integer against round(threshold / scale_factor)',operators:['>=','>']},
          table:'one row per point per file read, and one per point per day with no file, gap "no overpass" and nothing else filled. A point the file does not cover is "no overpass" too, with the file\'s own time, stream and orbit, so the row says which file was looked at. The value is kept only where it passed; qa_value is the stored integer times the scale factor, to 2 decimals, empty where it is the fill'},
        input:{points,file:'sample-satellite-s5p-001.nc',fileSHA256:sha256(bytes)},
        output:{tilesRead:read.tilesRead,pixels:read.pixels,qaScale:read.qaScale,units:read.units,cases},
        note:'Read the file with an independent HDF5 reader, find each point\'s pixel, read value, quality and time there, and rebuild both cases\' rows from `declaredParameters`.'
      },files:{'sample-satellite-s5p-001.nc':bytes}};
    }finally{rmSync(dir,{recursive:true,force:true});}
  },
  'clip-all-touched-001'(){
    // A small north-up CRS84 grid with a deterministic ramp, so a value disagreement is
    // traceable to a cell rather than hidden in noise.
    const width=24,height=18,origin=[25,-24],resolution=[.01,-.01];
    const metadata={width,height,bands:1,origin,resolution,
      bounds:[origin[0],origin[1]+height*resolution[1],origin[0]+width*resolution[0],origin[1]],
      crs:'EPSG:4326',rasterType:'PixelIsArea',noData:'nan',bits:64,sampleFormat:3,compression:1,
      blockWidth:width,blockHeight:1,bytesPerPixel:8,geoKeys:{},gdal:null,band:null,description:'Synthetic validation grid'};
    const values=Array.from({length:width*height},(_,i)=>Math.floor(i/width)*100+(i%width));
    const source={metadata,values};
    const tif=encodeRaster(source);
    // Deliberately awkward: vertices exactly on pixel corners, diagonal edges and a
    // concave notch, because pixel-edge alignment is where rasterization conventions differ.
    const cutline={type:'Polygon',coordinates:[[[25.03,-24.03],[25.17,-24.03],[25.17,-24.09],[25.11,-24.09],[25.11,-24.14],[25.195,-24.155],[25.06,-24.16],[25.045,-24.105],[25.03,-24.03]]]};
    const cases=[{method:'all-touched',marginPixels:0},{method:'all-touched',marginPixels:1},{method:'cell-center',marginPixels:0}].map(options=>{
      const clipped=clipRaster({...source,asset:undefined},cutline,options);
      // Clip raster marks a cell outside the cutline NaN in a typed array (it was null in a plain array until 0.111.0).
      // Every source cell here is finite, so NaN is outside. Read as a plain array: a typed array serialises as an
      // object keyed by index, which is neither the list the lab reads nor canonical across JSON implementations.
      const m=clipped.metadata,rows=[],cells=Array.from(clipped.values,v=>Number.isNaN(v)?null:v);
      for(let row=0;row<m.height;row++)rows.push(cells.slice(row*m.width,(row+1)*m.width).map(v=>v===null?'0':'1').join(''));
      return {options,window:{origin:m.origin,width:m.width,height:m.height,bounds:m.bounds},
        counts:{included:clipped.mask.inside,valid:clipped.mask.valid,excluded:clipped.mask.outside},
        includedRows:rows,includedValues:cells.filter(v=>v!==null)};
    });
    return {fixture:{
      ...base('clip-all-touched-001','clip_raster','Clip raster','src/raster-mask.ts#rasterCellPredicate'),
      declaredParameters:{crs:'EPSG:4326',rasterType:'PixelIsArea',sourceRaster:'clip-all-touched-001.tif',
        sourceGrid:{width,height,origin,resolution,bounds:metadata.bounds,noData:'nan',dataType:'float64'},
        cutline,cases:cases.map(c=>c.options),
        semantics:'A cell is included when its centre is inside or on the cutline, or when the cutline comes within marginPixels of the cell rectangle (all-touched) or of its centre (cell-center). The margin is a distance in native pixels, not metres. The operation crops to the included window and writes NoData outside the cutline.'},
      selfReported:{cells:width*height,cases:cases.length},
      input:{raster:'clip-all-touched-001.tif',rasterSHA256:sha256(tif),cutline},
      output:cases,
      note:'Rebuild the clip from the GeoTIFF, the cutline and each case’s options. Row strings are one character per cell, 1 included and 0 excluded, within that case’s cropped window.'
    },files:{'clip-all-touched-001.tif':tif}};
  },
  /** CALL MUTATIONS against HXB2 K03455.1: the synthetic pol edge cases the aligner is meant to get right -- a mixed
   *  base, a reverse-complemented query, a three-base deletion, a three-base insertion, a wholly ambiguous codon, and
   *  the same ambiguous codon under both phasing policies -- and five real isolates whose published surveillance
   *  mutations the lab compares the calls against. Check 75. */
  async 'call-mutations-001'(){
    const {hxb2Full,index,byId}=await hivPol();
    const wildPol=hxb2Full.slice(2252,3299); // PR 1..99 + RT 1..250, 1,047 nt
    const rtOff=2549-2252; // 297
    const spliceCodon=(seq,rtCodon1,replacement)=>{
      const pos=rtOff+(rtCodon1-1)*3;
      return seq.slice(0,pos)+replacement+seq.slice(pos+3);
    };
    const syntheticCases=[
      {name:'hxb2-wild-type',sequence:wildPol,policy:'strict-phased'},
      {name:'rt-k103n-mixture-aaw',sequence:spliceCodon(wildPol,103,'AAW'),policy:'strict-phased'},
      {name:'rt-k103n-reverse-complement',sequence:reverseComplement(spliceCodon(wildPol,103,'AAC')),policy:'strict-phased'},
      {name:'rt-v75-rtr-strict-phased',sequence:spliceCodon(wildPol,75,'RTR'),policy:'strict-phased'},
      {name:'rt-v75-rtr-permissive',sequence:spliceCodon(wildPol,75,'RTR'),policy:'permissive'},
      {name:'rt-d67-3bp-deletion',sequence:spliceCodon(wildPol,67,''),policy:'strict-phased'},
      {name:'rt-t69-3bp-insertion',sequence:wildPol.slice(0,rtOff+69*3)+'AGC'+wildPol.slice(rtOff+69*3),policy:'strict-phased'},
      {name:'rt-k103-nnn-ambiguous',sequence:spliceCodon(wildPol,103,'NNN'),policy:'strict-phased'}
    ];
    // Five public-domain GenBank isolates, with the mutations Steegen et al. 2016 published for them in Table 2.
    const realIds=[
      {id:'KT893006.1',publishedSdrm:{PI:[],NRTI:[],NNRTI:['L100I']}},
      {id:'KT893009.1',publishedSdrm:{PI:[],NRTI:['D67N','K65R'],NNRTI:['K103N','V106M','Y181C']}},
      {id:'KT893038.1',publishedSdrm:{PI:[],NRTI:['M184V'],NNRTI:['G190S']}},
      {id:'KT893090.1',publishedSdrm:{PI:['V32I'],NRTI:[],NNRTI:[]}},
      {id:'KT893126.1',publishedSdrm:{PI:[],NRTI:['K65R','M184V'],NNRTI:['K101E','Y181C','G190A']}}
    ];
    const call=(name,sequence,policy)=>callMutationsFromAlignment(hxb2Full,HXB2_POL_GENES.slice(0,2),
      alignQueryToReference(index,name,sequence),'',policy);
    return {fixture:{
      ...base('call-mutations-001','call_mutations','Call mutations: pairwise reference aligner and IUPAC codon translation',
        'src/sequence-set.ts; src/pairwise-align-and-call.ts#alignQueryToReference, callMutationsFromAlignment; kernel/src/sequence_align.rs'),
      declaredParameters:{
        referenceAccession:'K03455.1',referenceWindow1Based:[2253,4229],
        genes:[{name:'PR',start1:2253,end1:2549},{name:'RT',start1:2550,end1:4229}],
        semantics:'Semi-global banded Gotoh alignment against HXB2 K03455.1; strict-phased rejects codons with >= 2 ambiguous IUPAC bases yielding > 1 distinct AA; insertions use <ref><pos>ins and deletions <ref><pos>del.'
      },
      source:'Synthetic HXB2 pol edge cases plus five public-domain GenBank HIV-1 pol sequences from Steegen et al. 2016 (PLoS ONE, CC BY 4.0; INSDC KT893006.1, KT893009.1, KT893038.1, KT893090.1, KT893126.1).',
      input:{
        referencePol2253to4229:hxb2Full.slice(2252,4229),
        syntheticCases,
        realIsolates:realIds.map(r=>({accession:r.id,sequence:byId.get(r.id).sequence,publishedTable2Sdrm:r.publishedSdrm}))
      },
      output:{
        syntheticCases:syntheticCases.map(c=>{
          const result=call(c.name,c.sequence,c.policy);
          return {name:c.name,policy:c.policy,strand:result.strand,refStart1:result.refStart1,refEnd1:result.refEnd1,
            PR:result.genes.PR,RT:result.genes.RT};
        }),
        realIsolates:realIds.map(r=>{
          const result=call(r.id,byId.get(r.id).sequence,'strict-phased');
          return {accession:r.id,strand:result.strand,refStart1:result.refStart1,refEnd1:result.refEnd1,
            identityPercent:result.identityPercent,PR:result.genes.PR,RT:result.genes.RT};
        })
      }
    },files:{}};
  },
  /** GENETIC DISTANCE: Tamura-Nei 93 and a SNP count over synthetic pairs, each ambiguity mode on the same pair so the
   *  three answers can be compared, the WHO 2009 SDRM mask on and off over a pair differing at K103N and M184V alone --
   *  masked, that pair is identical -- and the six real isolates that form the three pairs within 1.5%. Check 76. */
  async 'genetic-distance-001'(){
    const {hxb2Full,index,byId}=await hivPol();
    const base200='AAAGGGCCCTTTAAAGGGCC'.repeat(10);
    const mutateAt=(seq,edits)=>{const a=seq.split('');for(const [i,ch] of edits)a[i]=ch;return a.join('');};
    const pairMut=mutateAt(base200,[[0,'G'],[20,'G'],[40,'G'],[60,'G'],[6,'T'],[26,'T'],[46,'T'],[1,'C'],[21,'C']]);
    const pairAmb=mutateAt(base200,[[0,'R'],[6,'Y'],[1,'M']]);
    const hxb2Win=hxb2Full.slice(2252,3554); // 1,302 nt
    const k103Off=(2550-2253)+(103-1)*3,m184Off=(2550-2253)+(184-1)*3;
    const hxb2DrmMut=mutateAt(hxb2Win,[[k103Off+2,'C'],[m184Off,'G']]);
    const sdrmMask=buildHxb2SdrmMask(2253,3554);
    const clusterAccs=['KT892997.1','KT893005.1','KT893046.1','KT893047.1','KT893088.1','KT893155.1'];
    const clusterMsa=projectAlignmentsToWindow(
      clusterAccs.map(id=>alignQueryToReference(index,id,byId.get(id).sequence)),2253,3554,'HIV-1 HXB2');
    const pair=(name,sequences,metric,ambiguityMode,minOverlap,masked,rest={})=>
      ({name,sequences,metric,ambiguityMode,minOverlap,masked,...rest});
    const synthetic=[{id:'s1',sequence:base200},{id:'s2',sequence:pairMut}];
    const ambiguous=[{id:'s1',sequence:base200},{id:'s2',sequence:pairAmb}];
    const drm=[{id:'wild',sequence:hxb2Win},{id:'drm',sequence:hxb2DrmMut}];
    const cases=[
      pair('unequal-base-acgt',synthetic,'tn93','skip',50,false),
      pair('unequal-base-p-distance',synthetic,'p-distance','skip',50,false),
      pair('unequal-base-snp',synthetic,'snp','skip',50,false),
      pair('ambiguity-resolve',ambiguous,'tn93','resolve',50,false),
      pair('ambiguity-average',ambiguous,'tn93','average',50,false),
      pair('ambiguity-skip',ambiguous,'tn93','skip',50,false),
      pair('drm-unmasked-k103n-m184v',drm,'snp','resolve',500,false),
      pair('drm-masked-k103n-m184v',drm,'snp','resolve',500,true),
      pair('steegen-6-cluster-isolates-masked-tn93',
        clusterMsa.sequences.map(s=>({id:s.id,sequence:s.sequence})),'tn93','resolve',500,true,{maxDistance:0.015})
    ];
    return {fixture:{
      ...base('genetic-distance-001','genetic_distance','Genetic distance: Tamura-Nei 93, SNP, p-distance, and WHO SDRM site masking',
        'src/sequence-set.ts; src/genetic-distance.ts#computeGeneticDistances, buildHxb2SdrmMask; kernel/src/genetic_distance.rs'),
      declaredParameters:{
        sdrmMaskWindow1Based:[2253,3554],sdrmMaskedCodons:43,sdrmMaskedNucleotides:129,
        semantics:'Tamura & Nei (1993) pairwise nucleotide distance with pairwise base frequencies; resolve (overlapping IUPAC = 0 diff), average (Cartesian mean), skip (ACGT only); WHO 2009 SDRM 43-codon mask over HXB2 PR+RT.'
      },
      source:'Synthetic nucleotide pairs plus 6 projected public-domain Steegen et al. 2016 HIV-1 pol sequences forming the 3 <= 1.5% TN93 pairs.',
      input:{cases,sdrmMaskIndices0Based:[...sdrmMask].map((v,i)=>v?i:-1).filter(i=>i>=0)},
      output:{cases:cases.map(c=>{
        const set=parseFasta(c.sequences.map(s=>`>${s.id}\n${s.sequence}`).join('\n')+'\n',{declaredAligned:true});
        const result=computeGeneticDistances(set,{metric:c.metric,ambiguityMode:c.ambiguityMode,minOverlap:c.minOverlap,
          ...(c.maxDistance!==undefined?{maxDistance:c.maxDistance}:{}),...(c.masked?{siteMask:sdrmMask}:{})});
        return {name:c.name,maskedSites:result.maskedSites,totalPairs:result.totalPairs,
          comparablePairs:result.comparablePairs,links:result.links};
      })}
    },files:{}};
  },
  /** PHYLOGENETIC TREE: a dated Newick with quoted labels, comments and support values, an Auspice v2 tree, a
   *  cladogram with no branch lengths, and a trifurcating root that is not rooted. Every case is written here, so this
   *  one builds wherever the gate runs. Check 77. */
  'phylo-tree-001'(){
    const newickDated="((('EBOV 01'[&country=\"Guinea\"]:0.0012,EBOV_02:0.0018)92:0.0009,"
      +"(EBOV_03:0.0021,EBOV_04:0.0025)88:0.0011)97:0.0015,"
      +"((EBOV_05:0.0030,EBOV_06:0.0034)84:0.0014,"
      +"(EBOV_07:0.0040,EBOV_08:0.0045)95:0.0016)99:0.0012);";
    const auspiceJson={meta:{title:'HIV-1 pol South Africa subset'},tree:{
      name:'NODE_0',node_attrs:{div:0,num_date:{value:2010.0}},children:[
        {name:'NODE_1',node_attrs:{div:0.008,num_date:{value:2012.0}},children:[
          {name:'KT892997.1',node_attrs:{div:0.013,num_date:{value:2013.37},province:{value:'Free State'}}},
          {name:'KT893005.1',node_attrs:{div:0.017,num_date:{value:2013.37},province:{value:'Free State'}}}]},
        {name:'NODE_2',node_attrs:{div:0.010,num_date:{value:2012.5}},children:[
          {name:'KT893046.1',node_attrs:{div:0.015,num_date:{value:2013.75},province:{value:'KwaZulu-Natal'}}},
          {name:'KT893155.1',node_attrs:{div:0.022,num_date:{value:2014.37},province:{value:'KwaZulu-Natal'}}}]}]}};
    const cladogramNewick='((A,B),(C,D));',unrootedNewick='(A:0.1,B:0.2,C:0.3);';
    const dated=parseNewick(newickDated,{branchUnit:'substitutions/site',title:'Dated EBOV subset'});
    const auspice=parseAuspiceJson(auspiceJson);
    const tips=(tree,extra)=>phyloTipTable(tree,{requireRooted:true}).rows.map(r=>({
      tip_id:r.key.tip_id,depth:Number(r.key.depth),...extra(r),root_to_tip:r.value}));
    return {fixture:{
      ...base('phylo-tree-001','tree_input','Phylogenetic tree: Newick and Auspice v2 JSON parsing and root-to-tip distances',
        'src/phylo-tree.ts#parseNewick, parseAuspiceJson, phyloTipTable'),
      declaredParameters:{
        semantics:'Root-to-tip distance equals the sum of branch lengths along the unique path from the root to each tip; trifurcating Newick roots are flagged unrooted; cladograms without branch lengths report hasBranchLengths=false.'
      },
      source:'Synthetic Newick, Auspice v2 JSON, cladogram, and unrooted tree test cases.',
      input:{newickDated,auspiceJson,cladogramNewick,unrootedNewick},
      output:{
        newickDated:{summary:dated.summary,
          tips:tips(dated,r=>({parent_support:r.key.parent_support===''?null:Number(r.key.parent_support)}))},
        auspiceJson:{summary:auspice.summary,
          tips:tips(auspice,r=>({province:r.key.province,num_date:Number(r.key.num_date)}))},
        cladogram:{summary:parseNewick(cladogramNewick).summary},
        unrooted:{summary:parseNewick(unrootedNewick).summary}
      }
    },files:{}};
  }
};

// A DRY RUN OVER EVERY BUILDER, which exists because of a failure nothing caught.
//
// relate_table 0.3.0 made an undeclared gap a refusal, and two of the three cases in the relate
// builder withhold or corrupt a key on purpose. So this script threw, the lab's input could not be
// regenerated, and nothing reported it: `check` does not run this file. The breakage was found by
// hand on 2026-10-28 while re-establishing parity, which is the wrong way to find it.
//
// Builds every fixture in memory and writes nothing. A builder that throws is the finding, and the
// message is the widget's own refusal, which is usually enough to say what changed.
//
// SKIPS RATHER THAN FAILS where the worked example is not checked out beside this repository: the
// builders read their tables from it, that is a clone that has not happened rather than a defect,
// and `validate:examples` already treats a missing sibling the same way.
/** A FIXTURE AS IT IS WRITTEN: its assets' digests declared, its integrity over the canonical form, and the JSON laid
 *  out. One function for the export and for --dry-run (2026-11-26, review of PR 4): the dry run used to call the builders
 *  and stop there, so a builder returning a typed array or an integer-keyed object -- which the canonical form refuses --
 *  passed the gate and failed only when someone exported the fixture. */
function seal(fixture,files){
  // WHAT THE CHECK MEASURES, BY ITS SOURCE (0.227, item 1): every operation naming its implementation carries the digest
  // of the files it names, so a parity entry can say whether the code it measured has changed since.
  const stamp=value=>{
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)){if(value.length&&typeof value[0]!=='object')return;value.forEach(stamp);return;}
    if(typeof value.implementation==='string'&&(value.widget||value.component)&&!value.computation){
      const computation=declaredComputation(value.implementation);
      if(computation)value.computation=computation;
    }
    for(const inner of Object.values(value))stamp(inner);
  };
  stamp(fixture.operation);stamp(fixture.operations);stamp(fixture.cases);
  // Binary assets travel with their digest declared inside the fixture. A sidecar cannot be
  // read from the lab's browser kernel at all, which is the other half of the 2026-10-11
  // finding, so nothing beside the file is written any more.
  fixture.assets=Object.fromEntries(Object.entries(files).map(([name,bytes])=>
    [name,{sha256:sha256(bytes),bytes:bytes.length}]));
  // The integrity covers the fixture with this field absent, so it can state its own digest
  // without containing it.
  fixture.integrity={algorithm:'sha256-canonical-json',
    note:'SHA-256 of this fixture with the integrity field removed, serialised with object keys sorted, no whitespace and UTF-8. Not the file\'s bytes: the lab reads fixtures through a transport that re-serialises JSON.',
    value:canonicalDigest(fixture)};
  // A POSITION ON ONE LINE. Indented, every coordinate of a boundary took four lines, and two published levels came to
  // 5.4 MB; a ring of them on one line, 1.1 MB. The integrity is over the canonical form, so the layout is free to change.
  return JSON.stringify(fixture,null,2).replace(/\[\s+(-?[\d.eE+-]+),\s+(-?[\d.eE+-]+)\s+\]/g,'[$1,$2]')
    // and a ring of them on one line too
    .replace(/\[\s+(\[-?[\d.eE+-]+,-?[\d.eE+-]+\](?:,\s+\[-?[\d.eE+-]+,-?[\d.eE+-]+\])*)\s+\]/g,(_m,ring)=>`[${ring.replace(/,\s+/g,',')}]`)+'\n';
}

/** BUILDERS THAT READ AN OUTSIDE SERVICE, by name and host (item 31, 2026-12-20). A gate check coupled to somebody
 *  else's uptime goes red with no change of ours and teaches the reader to re-run a red without reading it. These are
 *  not built in the gate; the weekly live check (.github/workflows/live-check.yml) builds them with `--dry-run --live`,
 *  and a failure there opens an issue. Every other builder is built with the network refused, so a new one that reaches
 *  out fails in the gate, naming the host, until it reads a recorded copy or is listed here. */
const LIVE_BUILDERS={'contours-001':'Copernicus DEM from planetarycomputer.microsoft.com'};

if(process.argv.includes('--dry-run')){
  const live=process.argv.includes('--live');
  // THE NETWORK REFUSED, outside --live: a builder that reaches out is named with the host it asked for.
  if(!live)globalThis.fetch=async request=>{const url=String(request?.url??request);
    throw new Error(`reaches ${new URL(url).host} at gate time (${url}). Read a recorded copy, or list the builder in LIVE_BUILDERS so the weekly live check builds it.`);};
  const missing=/is not checked out beside this repository/;
  // DATA NOBODY MAY REDISTRIBUTE: a builder that needs a local copy of a package whose terms keep it out of every
  // repository (NYC's counts) cannot build where that copy is absent. Named, per builder, rather than counted broken.
  // Goma's survey workbook likewise: its licence allows it, but its geopoint holds household positions.
  const external=/Set NYC_PKG to a local copy|Set FIELDWORK_HIV_POL_FASTA to a local copy|Set GOMA_XLSX to a local copy/;
  // AN EXAMPLE THIS MACHINE DOES NOT HOLD: CI checks out some examples and not others. Named, and the rest still built.
  const elsewhere=/is not on this machine beside this repository/;
  const broken=[],notHere=[],elsewhereLive=[];
  let skipped=null;
  // ONE BUILDER, for a test of how the gate treats it: --only=<fixture id>.
  const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
  if(only&&!builders[only]){console.error(`Validation fixtures: no builder is ${only}.`);process.exit(1);}
  for(const [fixtureId,build] of Object.entries(builders).filter(([id])=>!only||id===only)){
    if(Object.hasOwn(LIVE_BUILDERS,fixtureId)!==live){if(!live)elsewhereLive.push(fixtureId);continue;}
    // Sealed as an export seals it, and nothing written: a value the canonical form refuses fails here, in the gate.
    try{const {fixture,files}=await build();seal(fixture,files);}
    catch(error){
      const message=error instanceof Error?error.message:String(error);
      if(missing.test(message)){skipped=message;break;}
      if(external.test(message)||elsewhere.test(message)){notHere.push(fixtureId);continue;}
      broken.push({fixtureId,message});
    }
  }
  if(notHere.length)console.log(`Validation fixtures: ${notHere.join(', ')} not built here: needs a local copy of data that is not redistributed, or an example not checked out here.`);
  if(elsewhereLive.length)console.log(`Validation fixtures: ${elsewhereLive.map(id=>`${id} (${LIVE_BUILDERS[id]})`).join(', ')} ${elsewhereLive.length===1?'reads an outside service, so the weekly live check builds it':'read outside services, so the weekly live check builds them'}, not the gate.`);
  if(skipped){
    console.log('Validation fixtures: not built. '+skipped);
    process.exit(0);
  }
  const total=only?1:live?Object.keys(LIVE_BUILDERS).length:Object.keys(builders).length-elsewhereLive.length;
  const unknown=Object.keys(LIVE_BUILDERS).filter(id=>!builders[id]);
  if(unknown.length){console.error(`Validation fixtures: LIVE_BUILDERS names ${unknown.join(', ')}, which no builder is.`);process.exit(1);}
  if(broken.length){
    console.error(`Validation fixtures: ${broken.length} of ${total} builder(s) cannot build.`);
    for(const {fixtureId,message} of broken)console.error(`  \u2022 ${fixtureId}: ${message}`);
    console.error('  A builder that throws means the lab cannot regenerate its own input, so a');
    console.error('  parity check is pinned to a release the application no longer behaves like.');
    process.exit(1);
  }
  console.log(`Validation fixtures: ${total-notHere.length} of ${total} ${live?'live ':''}builders build and seal, nothing written${live?'':', the network refused'}.`);
  process.exit(0);
}

const [id,outputDir]=process.argv.slice(2);
if(!builders[id]||!outputDir)throw new Error(`Usage: node scripts/export-validation-fixture.mjs <${Object.keys(builders).join('|')}> <outputDir>\n       node scripts/export-validation-fixture.mjs --dry-run`);
const {fixture,files}=await builders[id]();
const json=seal(fixture,files);
for(const [name,bytes] of Object.entries(files))await writeFile(`${outputDir}/${name}`,bytes);
await writeFile(`${outputDir}/${id}.json`,json);
console.log(`Wrote ${id}.json${Object.keys(files).length?' and '+Object.keys(files).join(', '):''} to ${outputDir}`);
console.log(`  integrity ${fixture.integrity.value.slice(0,16)} over canonical JSON; no sidecar`);
