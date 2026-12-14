import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* A ROUTE ALONG THE STREETS, FROM EACH POINT TO ITS NEAREST CANDIDATE (0.215). The practitioner, 2026-12-04, routing
 * between a province of South Sudan and one of the DRC: "the important outputs to produce (1) point to point routes
 * (which can be superimposed as thick lines over thin faint street networks) (2) distance and travel time between two
 * points for those routes". Measure distance measured a straight line only. With a street network connected it
 * measures the three legs of the glossary's route distance (D1 onto the network, D2 along it, D3 off it), finds the
 * nearest candidate by that total, and keeps the route, which a Map draws as a line layer. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const routes=await bundle('src/street-routes.ts');
const core=await bundle('src/core.ts');

const at=(x,y,lon=31.6,lat=4.85)=>[lon+x/(111320*Math.cos(lat*Math.PI/180)),lat+y/110574];
const pt=(id,c,extra={})=>({type:'Feature',id,properties:{name:id,...extra},geometry:{type:'Point',coordinates:c}});
const fc=features=>({type:'FeatureCollection',features});
const both=(a,b,lengthM)=>[{from:a,to:b,lengthM},{from:b,to:a,lengthM}];
// A street round three sides of a square, 100 m a side: s0 (0,0) s1 (0,100) s2 (100,100) s3 (100,0). The straight
// line from s0 to s3 is 100 m; the street is 300 m. A stub t0-t1 below it is not joined to it.
const network={source:'a square',nodes:[
  {id:'s0',coordinates:at(0,0)},{id:'s1',coordinates:at(0,100)},{id:'s2',coordinates:at(100,100)},{id:'s3',coordinates:at(100,0)},
  {id:'t0',coordinates:at(40,-60)},{id:'t1',coordinates:at(60,-60)}],
  edges:[...both('s0','s1',100),...both('s1','s2',100),...both('s2','s3',100),...both('t0','t1',20)]};
const home=pt('home',at(0,-10)),clinic=pt('clinic',at(100,-10));

test('the distance is the three legs, and the route runs along the streets', ()=>{
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic]),network,{unit:'metres',speedMPerMin:75});
  const row=r.rows[0];
  assert.equal(row.center.id,'clinic');
  assert.ok(Math.abs(row.legs.d1-10)<0.2,`D1 is the walk onto the network: ${row.legs.d1}`);
  assert.equal(row.legs.d2,300,'D2 is along the streets, round the square');
  assert.ok(Math.abs(row.legs.d3-10)<0.2,`D3 is the walk off it: ${row.legs.d3}`);
  assert.ok(Math.abs(row.distance-(row.legs.d1+row.legs.d2+row.legs.d3))<1e-9,'the distance is their sum');
  assert.ok(Math.abs(row.minutes-row.distance/75)<1e-9,'minutes at the stated speed');
  const line=r.routes.features[0];
  assert.equal(line.geometry.coordinates.length,6,'the point, four junctions, the candidate');
  assert.deepEqual(line.geometry.coordinates[0],home.geometry.coordinates);
  assert.deepEqual(line.geometry.coordinates.slice(1,5),['s0','s1','s2','s3'].map(id=>network.nodes.find(n=>n.id===id).coordinates));
  assert.deepEqual(line.geometry.coordinates[5],clinic.geometry.coordinates);
  assert.equal(line.properties.point_id,'home');assert.equal(line.properties.nearest_id,'clinic');
});

test('the nearest is nearest along the streets, not in a straight line', ()=>{
  // The clinic is 100 m from home in a straight line and 320 m along the streets; north, 170 m off in a straight line,
  // is 170 m along them, by s1.
  const north=pt('north',at(0,160));
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic,north]),network,{unit:'metres',speedMPerMin:75});
  assert.equal(r.rows[0].center.id,'north');
});

test('a candidate beside a cut-off stub joins the largest part, as OSMnx does, and is reached along it (0.216)', ()=>{
  // Until 0.216 the stub's candidate joined the stub, and no street led there from home.
  const near=pt('near',at(50,-60));
  const r=routes.nearestAlongStreets(fc([home]),fc([near,clinic]),network,{unit:'metres',speedMPerMin:75});
  assert.equal(r.rows[0].center.id,'near');
  assert.deepEqual(r.passedOver,{points:0,candidates:1});
});

test('a point that reaches no candidate keeps its row, with no distance and a reason', ()=>{
  // One-way streets leading only towards home: the clinic's junction cannot be reached from it.
  const oneWay={...network,edges:[{from:'s3',to:'s2',lengthM:100},{from:'s2',to:'s1',lengthM:100},{from:'s1',to:'s0',lengthM:100}]};
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic]),oneWay,{unit:'metres',speedMPerMin:75});
  assert.equal(r.rows[0].distance,null);
  assert.match(r.rows[0].reason,/street/);
  assert.equal(r.routes.features.length,0);
});

test('a route across two UTM zones is measured: no zone is chosen', ()=>{
  // Juba is in zone 36 and Bunia in zone 35; the isochrone's single-zone projection refuses one or the other.
  const far={source:'two towns',nodes:[{id:'a',coordinates:[31.58,4.85]},{id:'b',coordinates:[30.9,3.5]},{id:'c',coordinates:[30.25,1.56]}],
    edges:[...both('a','b',170000),...both('b','c',240000)]};
  const r=routes.nearestAlongStreets(fc([pt('juba',[31.581,4.851])]),fc([pt('bunia',[30.251,1.561])]),far,{unit:'kilometres',speedMPerMin:1000});
  assert.equal(r.rows[0].center.id,'bunia');
  assert.ok(Math.abs(r.rows[0].legs.d2-410)<1e-9,`410 km along the streets: ${r.rows[0].legs.d2}`);
  assert.ok(Math.abs(r.rows[0].minutes-r.rows[0].distance*1000/1000)<1e-6);
});

test('a distances result reads as a table with its legs and minutes, and as a line layer', ()=>{
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic]),network,{unit:'metres',speedMPerMin:75});
  const table=core.distancesAsTable(r);
  for(const k of ['d1','d2','d3','minutes'])assert.ok(table.keys.includes(k),k);
  assert.ok('d2' in table.numericKeys&&'minutes' in table.numericKeys);
  assert.equal(core.portAccepts('lines','distances'),true);
  const lines=core.distancesAsLines(r);
  assert.equal(lines.kind,'lines');assert.equal(lines.routes,true);
  assert.deepEqual(lines.features.map(f=>f.geometry),r.routes.features.map(f=>f.geometry));
  // Each route as measured, its point's attributes added beside what it says of itself (see below).
  lines.features.forEach((f,i)=>{for(const [k,v] of Object.entries(r.routes.features[i].properties))assert.equal(f.properties[k],v,k);});
  // A straight-line result is a line from each point to its nearest candidate.
  const straight=core.distancesAsLines({...core.nearestPlaces(fc([home]),fc([clinic]),'metres'),centers:[clinic]});
  assert.deepEqual(straight.features[0].geometry.coordinates,[home.geometry.coordinates,clinic.geometry.coordinates]);
  assert.equal(straight.routes,undefined);
});

/* A LINE CARRIES ITS POINT'S ATTRIBUTES, as the table does, under the same names (experiment 251, 2026-12-10): a story
 * map orders a journey's legs and draws how each was travelled from the lines alone, and a route had only its name. */
test('each line carries its point\u2019s attributes as point_<attribute>, the names the table gives them', ()=>{
  const leg=pt('home',at(0,-10),{pair:'c1-1',by:'road',km:4});
  const r=routes.nearestAlongStreets(fc([leg]),fc([clinic]),network,{unit:'metres'});
  const along=core.distancesAsLines(r).features[0].properties;
  assert.equal(along.point_pair,'c1-1');assert.equal(along.point_by,'road');assert.equal(along.point_km,4);
  assert.equal(along.point_name,'home');
  assert.ok(core.distancesAsTable(r).keys.includes('point_pair'),'the table\u2019s name for it');
  const straight=core.distancesAsLines({...core.nearestPlaces(fc([leg]),fc([clinic]),'metres'),centers:[clinic]}).features[0].properties;
  assert.equal(straight.point_pair,'c1-1');assert.equal(straight.point_by,'road');
  // What the line says of itself is kept: its name, and where it starts and ends.
  assert.equal(along.name,'home to clinic');assert.equal(along.point_id,'home');
});

test('Measure distance takes a street network, and does not need one', ()=>{
  const node={id:'d',type:'measure_distance',x:0,y:0,params:{unit:'kilometres'}};
  assert.deepEqual(core.requiredInputs(node).map(([p])=>p),['points','candidates']);
  assert.ok(core.nodeInputs(node).some(([p,t])=>p==='network'&&t==='network'));
});

test('a map of a street network draws the routes over it, and the streets faint', async()=>{
  // A Map with a network and no point layer is drawn by the network's own figure, which returned before any line layer
  // was drawn: the Juba to Bunia route was listed among the map's sources and not drawn (2026-12-04).
  const preview=await bundle('src/network-preview.ts');
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic]),network,{unit:'metres',speedMPerMin:75});
  const svg=preview.networkPreviewSvg(network,undefined,[{...r.routes,sourceNodeId:'dist',label:'Route'}]);
  assert.match(svg,/data-line-layer="dist"/,'the route is drawn');
  assert.match(svg,/stroke-opacity="0\.35"/,'the streets under routes are faint');
  assert.doesNotMatch(preview.networkPreviewSvg(network),/stroke-opacity/,'a network alone is drawn as before');
});

/* GEMINI ON PR #21 (2026-12-05): the snap's projection was centred on the mean of the westmost and eastmost longitudes,
 * so a network across 180° was centred near 0° and a point beside a junction across the line snapped to one far off on
 * its own side; and an empty network was snapped into. */
test('across 180°, a point joins the junction beside it on the other side of the line', ()=>{
  const lat=-17,far={source:'Taveuni',nodes:[{id:'a',coordinates:[179.9,lat]},{id:'b',coordinates:[-179.999,lat]}],edges:both('a','b',11000)};
  const r=routes.nearestAlongStreets(fc([pt('p',[179.999,lat])]),fc([pt('c',[179.9,lat+0.0005])]),far,{unit:'metres'});
  assert.equal(r.rows[0].center.id,'c');
  assert.ok(r.rows[0].legs.d1<300,`D1 is the 213 m across the line: ${r.rows[0].legs.d1}`);
});

test('an empty street network reaches nothing, and says so', ()=>{
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic]),{source:'none',nodes:[],edges:[]},{unit:'metres'});
  assert.equal(r.rows[0].distance,null);assert.match(r.rows[0].reason,/no junctions/);
});

/* THE ROAD LEG'S TIME, FROM THE NETWORK (0.229, TODO item 1). The practitioner, 2026-12-13: "road leg uses the time of
 * the same route the kilometres come from". A network built for driving carries each segment's seconds at its road's
 * speed and the metres of it timed at a posted speed; D2's minutes are those seconds summed along the segments D2's
 * kilometres are summed along, and the posted part is said. Where two segments join the same junctions, the shorter is
 * D2's, and so its time too. Straight legs have no road and no road time. */
test('D2\'s minutes are the network\'s seconds along the same segments as D2\'s kilometres, the posted part said', ()=>{
  const timed=(a,b,lengthM,driveS,postedM)=>[{from:a,to:b,lengthM,driveS,postedM},{from:b,to:a,lengthM,driveS,postedM}];
  const driving={source:'a square, driven',nodes:network.nodes.slice(0,4),
    edges:[...timed('s0','s1',100,12,0),...timed('s1','s2',100,8,100),...timed('s2','s3',100,12,0),
      {from:'s1',to:'s2',lengthM:150,driveS:5}]};
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic]),driving,{unit:'kilometres'});
  const row=r.rows[0];
  assert.equal(row.legs.d2,0.3);
  assert.equal(row.d2Minutes,32/60,'12 + 8 + 12 seconds: the 100 m segment, not the faster 150 m one beside it');
  assert.equal(row.d2AtPostedSpeed,0.1,'100 m of it at a posted speed, in the row\'s unit');
  assert.equal(r.routes.features[0].properties.d2_minutes,32/60);
  assert.equal(r.routes.features[0].properties.d2_at_posted_speed,0.1);
  const t=core.distancesAsTable({rows:r.rows});
  assert.ok(t.keys.includes('d2_minutes')&&t.keys.includes('d2_at_posted_speed'),t.keys.join());
});

test('a network with no times, a walking one among them, gives no D2 minutes, rather than a partial sum', ()=>{
  const r=routes.nearestAlongStreets(fc([home]),fc([clinic]),network,{unit:'kilometres'});
  assert.equal(r.rows[0].d2Minutes,undefined);
  const part={...network,edges:network.edges.map((e,i)=>i===0?{...e,driveS:12}:e)};
  assert.equal(routes.nearestAlongStreets(fc([home]),fc([clinic]),part,{unit:'kilometres'}).rows[0].d2Minutes,undefined);
});

/* SPEEDS SET IN CONFIGURE… (0.229, TODO item 1; the practitioner, 2026-12-13: "Yes to editable speed as option but we
 * put default first, max speed if available and indicate so if used in default"). A speed set for a road class times
 * that class's segments where nothing is posted; a posted segment keeps its posted speed, another class keeps the
 * engine's, and a signal's wait stays as it was. */
test('a speed set for a road class times its unposted segments at it; posted segments, other classes and waits are kept', ()=>{
  const timed=(a,b,lengthM,driveS,postedM,roadClass,waitS)=>[a,b].map((x,i)=>({from:i?b:a,to:i?a:b,lengthM,driveS,postedM,roadClass,...(waitS?{waitS}:{})}));
  const driving={source:'a square, driven',nodes:network.nodes.slice(0,4),
    edges:[...timed('s0','s1',100,12+2,0,'residential',2),...timed('s1','s2',100,8,100,'residential'),...timed('s2','s3',100,100/(65/3.6),0,'primary')]};
  const engine=routes.nearestAlongStreets(fc([home]),fc([clinic]),driving,{unit:'kilometres'}).rows[0];
  const set=routes.nearestAlongStreets(fc([home]),fc([clinic]),driving,{unit:'kilometres',roadSpeedsKmh:{residential:20}}).rows[0];
  assert.ok(Math.abs(engine.d2Minutes-(14+8+100/(65/3.6))/60)<1e-12);
  assert.ok(Math.abs(set.d2Minutes-(100/(20/3.6)+2+8+100/(65/3.6))/60)<1e-12,
    `residential at 20 km/h with its 2 s, the posted 100 m as it was, primary at 65: ${set.d2Minutes}`);
  assert.equal(set.legs.d2,engine.legs.d2,'the route and its kilometres do not change');
});

/* THE RECEIPT NAMES THE SPEEDS (0.229; the decision of 2026-12-13: "the speeds used are named in the receipt"). Along a
 * driving network the method says how D2's time was reached: posted speeds where tagged, class speeds otherwise, each
 * set one marked, the 2 s at a signal, and that private roads, rest areas and service areas are driven. */
const spatial=await bundle('src/run-spatial.ts');
test('the method names the speeds D2\'s time is at, the ones set marked, and the roads a driving network drives', async ()=>{
  const timed=(a,b,lengthM,driveS,roadClass)=>[a,b].map((x,i)=>({from:i?b:a,to:i?a:b,lengthM,driveS,postedM:0,roadClass}));
  const driving={source:'a square, driven',nodes:network.nodes.slice(0,4),
    edges:[...timed('s0','s1',100,12,'residential'),...timed('s1','s2',100,12,'residential'),...timed('s2','s3',100,12,'residential')]};
  const run=params=>spatial.runMeasureDistance({inputs:{points:fc([home]),candidates:fc([clinic]),network:driving},
    node:{id:'m',type:'measure_distance',params:{unit:'kilometres',...params}}});
  const engine=await run({});
  assert.match(engine.method,/D2's time: each road at the speed posted on it where OpenStreetMap has one, otherwise at its class speed, motorway 110, .*residential 30,/);
  assert.match(engine.method,/2 seconds at each traffic signal/);
  assert.match(engine.method,/private roads, rest areas and service areas are driven/);
  const set=await run({roadSpeedsKmh:{residential:20}});
  assert.match(set.method,/residential 20 \(set here\)/);
  const plain={...driving,edges:driving.edges.map(({driveS,...e})=>e)};
  const w=await spatial.runMeasureDistance({inputs:{points:fc([home]),candidates:fc([clinic]),network:plain},node:{id:'m',type:'measure_distance',params:{unit:'kilometres'}}});
  assert.doesNotMatch(w.method,/D2's time/,'no time, so no speeds');
});

/** A WALKING NETWORK HAS NO TIME FOR D2, EVEN A D2 OF NOTHING (0.229, review of PR #50). A point and its candidate
 *  joining the streets at one junction gave a route of no segments, which counted as timed, so a walking network got
 *  d2_minutes 0 and a receipt naming driving speeds. */
test('on a network with no driving times, a point and candidate at one junction get no time for D2', ()=>{
  const r=routes.nearestAlongStreets(fc([pt('home',at(0,-5))]),fc([pt('clinic',at(0,-8))]),network,{unit:'metres'});
  const row=r.rows[0];
  assert.equal(row.legs.d2,0,'both join at s0');
  assert.equal(row.d2Minutes,undefined);
  assert.equal(r.routes.features[0].properties.d2_minutes,undefined);
  // On a driving network the same route is timed: no segments, no seconds.
  const driving={...network,edges:network.edges.map(e=>({...e,driveS:e.lengthM/10}))};
  assert.equal(routes.nearestAlongStreets(fc([pt('home',at(0,-5))]),fc([pt('clinic',at(0,-8))]),driving,{unit:'metres'}).rows[0].d2Minutes,0);
});
