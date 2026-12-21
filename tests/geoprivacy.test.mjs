import test from 'node:test';
import assert from 'node:assert/strict';
import {latLngToCell} from 'h3-js';
import {geoprivacyExample} from '../build/geoprivacy-example.js';
import {moveDonut,moveDonutBounded,aggregateHex,displacementBand} from '../build/geoprivacy.js';
import {computeMeanCenter} from '../build/mean-center.js';
import {distanceKm,executeWorkflow,validateWorkflow} from '../build/core.js';
import {bearingDegrees as geodesicBearing} from '../build/earth.js';
import {auditRuntimeRun} from '../scripts/audit-runtime-n3.mjs';

const ready=async()=>[{subject:'urn:fieldwork:area:study',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true',objectType:'Literal',datatype:'http://www.w3.org/2001/XMLSchema#boolean'}];
const input=geoprivacyExample().nodes.find(n=>n.id==='locations').params.data;
const pumps=geoprivacyExample().nodes.find(n=>n.id==='pumps').params.data;

/** AS THE EXAMPLE WAS SAVED BEFORE 2026-11-30: Compare point sets, given both Mean centers, feeding the distances table. */
const savedWithCompare=()=>{
  const w=geoprivacyExample(),parts=['centre-shift','original-pump','moved-pump','distances'];
  w.nodes=w.nodes.filter(n=>!parts.includes(n.id)).concat({id:'compare',type:'compare_point_sets',x:1240,y:290,
    params:{label:'Mean-center displacement',zone:30,hemisphere:'north',centers:true}});
  w.edges=w.edges.filter(e=>!parts.includes(e.to)&&!parts.includes(e.from)).concat(
    ...[['locations','original'],['move','moved'],['pumps','pumps'],['original-center','originalCenter'],['moved-center','movedCenter']]
      .map(([from,port])=>({id:`${from}-compare-${port}`,from,to:'compare',port})),
    {id:'compare-table',from:'compare',to:'comparison-distances',port:'table'});
  return w;
};

test('Mean center is a reusable typed computation on each donut branch',()=>{
  const moved=moveDonut(input,{label:'Donut',innerM:50,outerM:125,seed:42});
  const params={label:'Mean center',zone:30,hemisphere:'north'};
  const originalCenter=computeMeanCenter(input,params),movedCenter=computeMeanCenter(moved,params);
  assert.equal(originalCenter.count,250);assert.equal(movedCenter.count,250);
  assert.throws(()=>computeMeanCenter({...input,features:[]},params),/at least one point/);
  assert.throws(()=>computeMeanCenter({...input,features:[{...input.features[0],geometry:null}]},params),/known coordinates/);
});

/** HOW FAR EACH POINT MOVED, stated by the step that moved them (2026-11-30, Compare point sets retired). */
test('the donut step states how far its points moved, least, median and most, inside the radii asked for',()=>{
  const params={label:'Donut',innerM:50,outerM:125,seed:42},moved=moveDonut(input,params),band=displacementBand(input,moved);
  const each=input.features.map((f,i)=>distanceKm(f.geometry.coordinates,moved.features[i].geometry.coordinates)*1000).sort((a,b)=>a-b);
  assert.ok(band.minimum>=49.99&&band.maximum<=125.01,JSON.stringify(band));
  for(const [k,v] of [['minimum',each[0]],['median',each[124]],['maximum',each[249]]])assert.ok(Math.abs(band[k]-v)<0.5,`${k} ${band[k]} against ${v}`);
  assert.equal(displacementBand(input,{...moved,features:moved.features.slice(1)}),undefined,'unpaired sets give no band');
});

test('donut movement is reproducible, metre-bounded, and omits source identities and attributes',()=>{
  const params={label:'Donut',innerM:50,outerM:125,seed:42};
  const first=moveDonut(input,params),second=moveDonut(input,params);
  assert.deepEqual(first,second);assert.equal(first.features.length,250);
  first.features.forEach((f,i)=>{const distance=distanceKm(f.geometry.coordinates,input.features[i].geometry.coordinates)*1000;assert.ok(distance>=49.99&&distance<125.01);assert.equal(f.id,`moved-${i+1}`);assert.deepEqual(Object.keys(f.properties),['name']);});
  assert.throws(()=>moveDonut(input,{...params,innerM:125,outerM:50}),/donut/);
  assert.throws(()=>moveDonut({...input,features:[{...input.features[0],geometry:null}]},params),/known coordinates/);
});

test('H3 aggregates every located point once and omits sparse cells',()=>{
  const params={label:'H3',resolution:9,minOccupancy:2},result=aggregateHex(input,params);
  assert.equal(result.kind,'hexbin');assert.ok(result.features.length>0);
  assert.ok(result.features.every(f=>f.count>=2&&f.geometry.type==='Polygon'));
  const counts=new Map();for(const f of input.features){const [lon,lat]=f.geometry.coordinates,id=latLngToCell(lat,lon,9);counts.set(id,(counts.get(id)||0)+1);}
  assert.deepEqual(result.features.map(f=>[f.id,f.count]).sort(),[...counts].filter(([,n])=>n>=2).sort());
  assert.equal(result.summary.matched+result.summary.unmatched,250);
  assert.throws(()=>aggregateHex(input,{...params,minOccupancy:1}),/minimum cell occupancy/);
});

test('connected example exposes private before and derived after tabs with valid runtime RDF',async()=>{
  const workflow=validateWorkflow(geoprivacyExample()),run=await executeWorkflow(workflow,ready);
  // COMPARISON MAP RETIRED INTO MAP (2026-11-20): the comparison is a Map of five point layers and a Table of distances.
  const ids=run.outputs.map(o=>o.nodeId);
  for(const id of ['before-map','before-table','after-move-map','after-move-table','comparison-map','comparison-distances','after-group-map','after-group-table'])assert.ok(ids.includes(id),id);
  const at=id=>run.outputs.find(o=>o.nodeId===id);
  assert.equal(at('after-move-map').rows.length,250);assert.equal(at('after-group-map').polygons.kind,'hexbin');
  assert.equal(at('comparison-map').rows.length,250+250+2+8);
  // COMPARE POINT SETS FROM ITS PARTS (2026-11-30): the three distances it stated on 2026-11-28, to the tenth of a metre.
  const distances=run.tables['distances'].rows.map(r=>[r.key.point_name,r.key.nearest_name,Math.round(r.value*10)/10]);
  assert.deepEqual(distances,[['Original mean center','Moved mean center',4.5],['Original mean center','Broadwick Street',19.4],
    ['Moved mean center','Broadwick Street',14.9]]);
  // WHAT THE PARTS DO NOT YET STATE IN N3 (the ontology audit of 2026-11-29, fixes scheduled for 0.210): Compare point
  // sets asserted fw:centerShift and the nearest pumps; Append rows and Measure distance state no facts.
  assert.ok(!run.receipts.some(r=>/fw:centerShift/.test(r.facts??'')),'the centre shift is in the table, not yet in N3');
  assert.match(run.receipts.find(r=>r.nodeId==='move').facts,/fw:displacementMedian \[ a qudt:QuantityValue; qudt:numericValue 8\d\./);
  assert.match(run.receipts.find(r=>r.nodeId==='original-center').facts,/fw:MeanCenterComputation/);
  assert.match(run.receipts.find(r=>r.nodeId==='moved-center').facts,/fw:MeanCenterResult/);
  assert.match(run.receipts.find(r=>r.nodeId==='move').facts,/fw:randomSeed 42/);
  assert.match(run.receipts.find(r=>r.nodeId==='group').facts,/fw:HexCellDataset/);
  assert.match(run.receipts.find(r=>r.nodeId==='group').facts,/geo:asWKT/);
  assert.ok(at('after-move-map').rows.every(r=>r.recordId.startsWith('moved-')&&!('DEATHS' in r.attributes)));
  assert.ok(at('after-group-map').rows.every(r=>!('siteId' in r.attributes)));
  const audit=await auditRuntimeRun(run);assert.equal(audit.summary.conforms,true,JSON.stringify(audit.summary));
  const broken=structuredClone(run),receipt=broken.receipts.find(r=>r.nodeId==='group');receipt.facts=receipt.facts.replace(/fw:minimumOccupancy 2; /,'');receipt.input=receipt.facts;
  const negative=await auditRuntimeRun(broken);assert.equal(negative.summary.conforms,false);assert.match(JSON.stringify(negative.summary.shacl),/minimumOccupancy/);
  const brokenMean=structuredClone(run),mean=brokenMean.receipts.find(r=>r.nodeId==='original-center');mean.facts=mean.facts.replace(/; fw:inputCount 250/,'');mean.input=mean.facts;
  const meanAudit=await auditRuntimeRun(brokenMean);assert.equal(meanAudit.summary.conforms,false);assert.match(JSON.stringify(meanAudit.summary.shacl),/inputCount/);
});

test('a saved Comparison map opens rewritten as a Map of what was compared and a Table of its distances',()=>{
  // As the example was saved before 2026-11-20: Compare point sets feeding a Comparison map.
  const saved=savedWithCompare();
  saved.nodes=saved.nodes.filter(n=>n.id!=='comparison-distances').map(n=>n.id==='comparison-map'?{...n,type:'comparison_map',params:{label:'PRIVATE · original vs moved centers'}}:n);
  saved.edges=saved.edges.filter(e=>e.to!=='comparison-map'&&e.to!=='comparison-distances').concat({id:'old',from:'compare',to:'comparison-map',port:'comparison'});
  const w=validateWorkflow(saved);
  const map=w.nodes.find(n=>n.id==='comparison-map');
  assert.equal(map.type,'map_output');assert.equal(map.sourceMigration.fromType,'comparison_map');assert.equal(map.params.pointInputCount,5);
  assert.deepEqual(w.edges.filter(e=>e.to==='comparison-map').map(e=>`${e.port}:${e.from}`).sort(),
    ['area:study','points:locations','points_2:move','points_3:original-center','points_4:moved-center','points_5:pumps']);
  const table=w.nodes.find(n=>n.type==='table_output'&&w.edges.some(e=>e.to===n.id&&e.from==='compare'));
  assert.ok(table,'a Table reads the distances, now stacked from the parts');
  assert.equal(w.nodes.find(n=>n.id==='compare').type,'append_rows');
});

/** COMPARE POINT SETS, RETIRED INTO ITS PARTS (2026-11-30; docs/audits/compare-point-sets-retirement.md). */
test('a saved Compare point sets opens as its parts, and they give the distances it gave',async()=>{
  const w=validateWorkflow(savedWithCompare());
  assert.ok(!w.nodes.some(n=>n.type==='compare_point_sets'));
  const stacked=w.nodes.find(n=>n.id==='compare');
  assert.equal(stacked.type,'append_rows');assert.equal(stacked.params.tableCount,3);
  assert.equal(stacked.sourceMigration.fromType,'compare_point_sets');
  assert.deepEqual(w.edges.filter(e=>e.to==='compare').map(e=>e.from).sort(),['compare-moved-pump','compare-original-pump','compare-shift']);
  assert.deepEqual(w.edges.filter(e=>e.to==='compare-shift').map(e=>`${e.port}:${e.from}`).sort(),['candidates:moved-center','points:original-center']);
  const run=await executeWorkflow(w,ready);
  assert.deepEqual(run.tables['compare'].rows.map(r=>Math.round(r.value*10)/10),[4.5,19.4,14.9]);
  // GIVEN NO MEAN CENTERS, it is given them, made from its two point layers.
  const bare=savedWithCompare();bare.nodes.find(n=>n.id==='compare').params.centers=false;
  bare.edges=bare.edges.filter(e=>!(e.to==='compare'&&/Center$/.test(e.port)));
  const made=validateWorkflow(bare);
  assert.deepEqual(made.nodes.filter(n=>n.type==='mean_center').map(n=>n.id).sort(),['compare-moved-center','compare-original-center','moved-center','original-center']);
  assert.deepEqual(made.edges.filter(e=>e.to==='compare-original-center').map(e=>e.from),['locations']);
});

/** IDS MADE BY A MIGRATION STAY WITHIN 80 CHARACTERS (an outside review of 0.203 to 0.210, 2026-12-02): Compare point
 *  sets' parts were named by joining two IDs, so a step with a long ID opened as a workflow validation refused. */
test('a saved Compare point sets with a long ID opens, its new IDs within 80 characters and its connections kept',async()=>{
  const long='compare-'+'x'.repeat(52),w=savedWithCompare();
  for(const n of w.nodes)if(n.id==='compare')n.id=long;
  for(const e of w.edges){if(e.to==='compare')e.to=long;if(e.from==='compare')e.from=long;}
  const opened=validateWorkflow(w);
  for(const x of [...opened.nodes,...opened.edges])assert.ok(x.id.length<=80&&/^[a-zA-Z0-9_-]+$/.test(x.id),x.id);
  const stacked=opened.nodes.find(n=>n.id===long);
  assert.equal(stacked.type,'append_rows');
  assert.equal(opened.edges.filter(e=>e.to===long).length,3,'its three distances still feed it');
  for(const e of opened.edges)assert.ok(opened.nodes.some(n=>n.id===e.from)&&opened.nodes.some(n=>n.id===e.to),`${e.id} joins two steps`);
});

/** THE RECEIPT NAMES THE EARTH THE POINTS WERE MOVED ON (2026-12-11). The move and its band have been on the WGS84
 *  ellipsoid since 2026-12-02 (gis-kernel-6); the receipt's method still ended "on the sphere". */
import {privacyReceipt} from '../build/geoprivacy.js';
test('the donut receipt says the band is measured on the WGS84 ellipsoid, not a sphere',()=>{
  const input={type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{},geometry:{type:'Point',coordinates:[-0.1366,51.5133]}}]};
  const node={id:'d',type:'donut_geomask',x:0,y:0,params:{label:'Move',innerM:50,outerM:500,seed:7}};
  const {method}=privacyReceipt(node,'r','p',1,moveDonut(input,node.params),input);
  assert.doesNotMatch(method,/sphere/);
  assert.match(method,/WGS84 ellipsoid/);
});

/** gis-7 (TODO item 21, 2026-12-20): the donut offers a distance drawn even over the ring's AREA beside the draw it has
 *  always made, even over the distance. Unset is the old draw, so a saved workflow moves its points where it always did;
 *  the area draw takes the same bearings from the same seed and only the distances differ. */
/** The initial bearing between two points on the sphere, in degrees: enough to tell two draws took the same direction. */
const bearingDegrees=([lon1,lat1],[lon2,lat2])=>{const r=Math.PI/180,f1=lat1*r,f2=lat2*r,dl=(lon2-lon1)*r;
  return (Math.atan2(Math.sin(dl)*Math.cos(f2),Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))/r+360)%360;};
test('the donut draws over the ring\u2019s area when asked, and over the distance otherwise, as before',()=>{
  const base={label:'Donut',innerM:50,outerM:500,seed:7};
  const before=moveDonut(input,base),said=moveDonut(input,{...base,radialDraw:'distance'}),area=moveDonut(input,{...base,radialDraw:'area'});
  assert.deepEqual(said,before,'distance, said or unset, is the same draw');
  const at=(c,i)=>input.features[i].geometry.coordinates;
  const far=area.features.map((f,i)=>distanceKm(at(f,i),f.geometry.coordinates)*1000);
  assert.ok(far.every(m=>m>=50-0.01&&m<=500+0.01),'inside the band');
  const half=Math.sqrt((50*50+500*500)/2),share=fs=>fs.filter((f,i)=>distanceKm(at(f,i),f.geometry.coordinates)*1000<half).length/fs.length;
  assert.ok(Math.abs(share(area.features)-0.5)<0.1,`area: ${share(area.features)} inside the area-halving radius`);
  assert.ok(share(before.features)>0.6,`distance: ${share(before.features)} inside it, the inner-ring crowding`);
  for(let i=0;i<input.features.length;i++){
    const b=bearingDegrees(at(null,i),before.features[i].geometry.coordinates),a=bearingDegrees(at(null,i),area.features[i].geometry.coordinates);
    assert.ok(Math.abs(((a-b+540)%360)-180)<0.01,`point ${i}: the same bearing under both draws`);
  }
  assert.throws(()=>moveDonut(input,{...base,radialDraw:'gaussian'}),/area/);
});
test('the donut receipt states how its distance was drawn, distance when unset',()=>{
  const one={type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{},geometry:{type:'Point',coordinates:[-0.1366,51.5133]}}]};
  const at=params=>{const node={id:'d',type:'donut_geomask',x:0,y:0,params};return privacyReceipt(node,'r','p',1,moveDonut(one,params),one).facts;};
  assert.match(at({label:'Move',innerM:50,outerM:500,seed:7}),/fw:radialDraw "distance"/);
  assert.match(at({label:'Move',innerM:50,outerM:500,seed:7,radialDraw:'area'}),/fw:radialDraw "area"/);
});
test('the donut receipt states how many moved points have their own original nearest, and the median spatial k',()=>{
  const node={id:'d',type:'donut_geomask',x:0,y:0,params:{label:'Move',innerM:50,outerM:125,seed:42}};
  const moved=moveDonut(input,node.params),{facts,method}=privacyReceipt(node,'r','p',input.features.length,moved,input);
  const own=Number(facts.match(/fw:ownOriginalNearestCount (\d+)/)?.[1]),median=Number(facts.match(/fw:spatialKMedian (\d+)/)?.[1]);
  assert.ok(own>=0&&own<=input.features.length,`own nearest ${own}`);
  assert.ok(median>=1,`median k ${median}`);
  assert.match(method,new RegExp(`Nearest original its own: ${own} of ${input.features.length} moved points; originals at least as near, median ${median}`));
});

/** KEPT WITHIN A BOUNDARY AND OUT OF WATER (TODO item 41, 2026-12-20). The practitioner: "Polygons or study areas but not
 *  to bodies of water within polygons or study areas", and a point that cannot be kept inside is "moved anyway, flagged". */
const rect=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
const inRect=([x,y],[w,s,e,n])=>x>w&&x<e&&y>s&&y<n;
const BLOCK=[-0.1395,51.5122,-0.1335,51.5155],POND=[-0.1370,51.5130,-0.1360,51.5140];
const bounded=(extra=[])=>{
  const w=geoprivacyExample();
  const layer=(id,label,box)=>({id,type:'polygon_input',x:0,y:0,params:{label,data:{features:[{type:'Feature',id,properties:{name:label},geometry:rect(...box)}]}}});
  w.nodes.push(layer('block','Block',BLOCK),layer('pond','Pond',POND));
  w.edges.push({id:'block-move',from:'block',to:'move',port:'polygons'},{id:'pond-move',from:'pond',to:'move',port:'water'},...extra);
  return w;
};
test('a donut with a boundary and water keeps each point inside its polygon and out of the water, and names the rest',async()=>{
  const run=await executeWorkflow(validateWorkflow(bounded()),ready);
  const moved=run.outputs.find(o=>o.nodeId==='after-move-table').rows;
  const outside=input.features.map((f,i)=>inRect(f.geometry.coordinates,BLOCK)?-1:i).filter(i=>i>=0);
  assert.ok(outside.length>0&&outside.length<input.features.length,`${outside.length} originals outside the block`);
  const receipt=run.receipts.find(r=>r.nodeId==='move');
  input.features.forEach((f,i)=>{
    const at=moved[i].coordinates;
    if(outside.includes(i))assert.match(receipt.facts,new RegExp(`feature:moved-${i+1}> fw:notKeptReason "outside-every-polygon"`));
    else{assert.ok(inRect(at,BLOCK),`moved-${i+1} at ${at} left the block`);assert.ok(!inRect(at,POND),`moved-${i+1} at ${at} is in the pond`);}
    const band=distanceKm(f.geometry.coordinates,at)*1000;assert.ok(band>=49.9&&band<=125.1,`moved-${i+1} moved ${band} m`);
  });
  assert.match(receipt.facts,/fw:keptWithin <urn:fieldwork:run:[^>]+:output:block>/);
  assert.match(receipt.facts,/fw:keptOutOfWater <urn:fieldwork:run:[^>]+:output:pond>/);
  assert.match(receipt.facts,new RegExp(`fw:notKeptCount ${outside.length}\\b`));
  assert.ok(Number(receipt.facts.match(/fw:redrawCount (\d+)/)[1])>0);
  assert.match(receipt.method,new RegExp(`Kept inside: ${250-outside.length} of 250 points`));
  // THE WIDGET IS FLAGGED, one row per point not kept inside, and the receipt states the same as data issues.
  const flagged=run.alerts.find(x=>x.nodeId==='move')?.dataIssues??[];
  assert.deepEqual(flagged.map(x=>x.field),outside.map(i=>`Moved location ${i+1}`));
  assert.ok(flagged.every(x=>x.kind==='PointNotKeptInside'&&x.why==='boundary'));
  assert.equal((receipt.facts.match(/<urn:fieldwork:issueKind> <urn:fieldwork:PointNotKeptInside>/g)??[]).length,outside.length);
  const audit=await auditRuntimeRun(run);assert.equal(audit.summary.conforms,true,JSON.stringify(audit.summary));
});
test('a donut with no boundary or water connected moves its points where it always did',async()=>{
  const plain=await executeWorkflow(validateWorkflow(geoprivacyExample()),ready);
  const rows=plain.outputs.find(o=>o.nodeId==='after-move-table').rows;
  const moved=moveDonut(input,{label:'Donut',innerM:50,outerM:125,seed:42});
  assert.equal(rows.length,250);
  assert.ok(!/fw:keptWithin|fw:redrawCount/.test(plain.receipts.find(r=>r.nodeId==='move').facts));
  assert.deepEqual(moved.features.slice(0,3).map(f=>f.geometry.coordinates),moveDonut(input,{label:'Donut',innerM:50,outerM:125,seed:42}).features.slice(0,3).map(f=>f.geometry.coordinates));
});
test('a donut kept within a study area and a polygon layer at once is refused as ambiguous',async()=>{
  await assert.rejects(executeWorkflow(validateWorkflow(bounded([{id:'study-move',from:'study',to:'move',port:'area'}])),ready),/not both/);
});
test('a point whose ring reaches no ground inside its polygon is moved anyway and named, in the built kernel',()=>{
  const one={type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{},geometry:{type:'Point',coordinates:[-0.1366,51.5133]}}]};
  // A polygon about 14 m across around the point, and a donut of 50 to 125 m: no part of the ring lies inside.
  const r=moveDonutBounded(one,{label:'Move',innerM:50,outerM:125,seed:7},[rect(-0.1367,51.51325,-0.1365,51.51335)],[]);
  assert.deepEqual(r.notKept,[{index:0,reason:'ring-cannot-reach'}]);assert.equal(r.redraws,0);
  const band=distanceKm(one.features[0].geometry.coordinates,r.collection.features[0].geometry.coordinates)*1000;
  assert.ok(band>=49.9&&band<=125.1,`moved ${band} m`);
});
test('the bearing drawn for a moved point is the one the seed drew, in degrees clockwise from north',()=>{
  // THE GENERATOR AS THE KERNEL RUNS IT: the first draw is the bearing (kernel/src/donut.rs).
  for(const seed of [7,42,4294967295]){
    const state=(Math.imul(1664525,seed)+1013904223)>>>0,drawn=360*state/2**32;
    const one={type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{},geometry:{type:'Point',coordinates:[-0.1366,51.5133]}}]};
    const moved=moveDonut(one,{label:'Move',innerM:50,outerM:125,seed});
    const b=geodesicBearing(one.features[0].geometry.coordinates,moved.features[0].geometry.coordinates);
    assert.ok(Math.abs(b-drawn)<1e-6,`seed ${seed}: ${b} against ${drawn}`);
  }
});
