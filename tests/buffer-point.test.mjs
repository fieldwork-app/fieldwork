import test from 'node:test';
import assert from 'node:assert/strict';
import {bufferPoint,bufferFeatures,validateBufferPointNode,requireRunnableBufferPoint,BUFFER_POINT_STEPS} from '../build/buffer-point.js';

const gauges={type:'FeatureCollection',features:[
  {type:'Feature',id:'145',properties:{name:'MANILA'},geometry:{type:'Point',coordinates:[120.97,14.58]}},
  {type:'Feature',id:'260',properties:{name:'JOLO'},geometry:{type:'Point',coordinates:[121.00,6.07]}},
  {type:'Feature',id:'x',properties:{name:'UNLOCATED'},geometry:null},
]};
const node=(params)=>({id:'scope',type:'buffer_point',x:0,y:0,
  params:{label:'Geometry buffer',pointId:'MANILA',distanceM:5000,...params}});

test('the scope is a circle to within a tenth of a percent, and says so',()=>{
  const {value,receipt}=bufferPoint(gauges,node(),'r1');
  assert.equal(value.kind,'study-area');
  assert.equal(value.boundary.type,'Polygon');
  assert.equal(value.boundary.coordinates[0].length-1,BUFFER_POINT_STEPS*4,'four quadrants of steps');
  const fraction=Number(receipt.facts.match(/fw:circleAreaFraction "([0-9.]+)"/)[1]);
  assert.ok(fraction>0.999&&fraction<=1,`area fraction ${fraction} should be within 0.1% of the true circle`);
  assert.match(receipt.method,/A derived scope, not a surveyed boundary/);
});

// THE PIECES THE SENTENCE STATES ARE IN THE RECEIPT (validate:sentence-numbers, 2026-12-28): the drc-ebola example's
// 62 bat records dissolved into 28 pieces, and 28 was in no result of the step.
test('a dissolved buffer records how many pieces its sentence says it made',()=>{
  const far={type:'FeatureCollection',features:Array.from({length:6},(_,i)=>({type:'Feature',id:`p${i}`,properties:{name:`P${i}`},
    geometry:{type:'Point',coordinates:[120+i*0.5,14]}}))};
  const {receipt}=bufferFeatures({points:far},node({pointId:'',distanceM:5000}),'r1',{rasterSteps:[]});
  const pieces=receipt.method.match(/dissolved into (\d+) piece/)?.[1];
  assert.equal(pieces,'6',receipt.method);
  assert.match(receipt.facts,/fw:combinedPieceCount 6;/);
});

test('a point can be named by id or by name',()=>{
  const byId=bufferPoint(gauges,node({pointId:'145'}),'r1');
  const byName=bufferPoint(gauges,node({pointId:'MANILA'}),'r1');
  assert.deepEqual(byId.value.bounds,byName.value.bounds);
});

test('the scope records its source point and radius with a unit',()=>{
  const {receipt}=bufferPoint(gauges,node({distanceM:3000}),'r1');
  assert.match(receipt.facts,/fw:sourcePoint "MANILA"/);
  assert.match(receipt.facts,/qudt:numericValue 3000/);
  assert.match(receipt.facts,/qudt:unit <http:\/\/qudt\.org\/vocab\/unit\/M>/);
  assert.match(receipt.facts,/a fw:StudyArea, geo:Feature/,'it is a scope like any other');
  assert.match(receipt.facts,/prov:wasGeneratedBy/,'and its derivation is recorded');
});

test('an unknown name is refused, and nothing named draws around everything connected',()=>{
  // A node with nothing chosen is an unfinished draft, not an invalid one: it must stay addable.
  assert.doesNotThrow(()=>validateBufferPointNode(node({pointId:''})),'an empty draft is valid');
  // NOTHING NAMED NO LONGER REFUSES (2026-11-23). It used to be the only behaviour a single-feature step could
  // have; now it means every feature connected, which is what several points asked for. Nothing CONNECTED still
  // refuses, because then there is nothing to draw around.
  assert.doesNotThrow(()=>requireRunnableBufferPoint(node({pointId:''})),'an unnamed step is runnable');
  assert.throws(()=>bufferPoint({type:'FeatureCollection',features:[]},node({pointId:''}),'r1'),
    /Connect points, lines or a polygon layer/);
  assert.throws(()=>bufferPoint(gauges,node({pointId:'CEBU'}),'r1'),/Nothing called "CEBU"/);
  const one=bufferPoint(gauges,node(),'r1');
  assert.ok(one.value.bounds[3]-one.value.bounds[1]<0.2,'the scope spans one place, not the archipelago');
});

test('a distance is any number of metres from 0, with no ceiling',()=>{
  // 50,000 m from 2026-10-12 to 2026-12-12 (0.228). Pushed in item 5, the ceiling protected nothing measured: buffers to
  // 8,000 km ran in at most 22 ms. The practitioner lifted it the same day, with earth-10 fixed, so a buffer past the
  // old ceiling is as wide as asked all along a long line (tests/a-long-shape-is-buffered-true-along-its-length).
  for(const distanceM of [-1,Number.NaN,Number.POSITIVE_INFINITY])
    assert.throws(()=>validateBufferPointNode(node({distanceM})),/0 metres or more/);
  for(const distanceM of [0,6000,50001,500000,2000000])
    assert.doesNotThrow(()=>validateBufferPointNode(node({distanceM})),`${distanceM} m`);
});

test('a 500 km buffer kept as a polygon layer is drawn, 500 km across its radius',()=>{
  const out=bufferPoint(gauges,node({pointId:'MANILA',distanceM:500000,yields:'polygons'}),'r1');
  const [ring]=out.value.features[0].geometry.coordinates;
  const halfHeightDeg=(Math.max(...ring.map(p=>p[1]))-Math.min(...ring.map(p=>p[1])))/2;
  assert.ok(Math.abs(halfHeightDeg*111000-500000)<6000,`${(halfHeightDeg*111).toFixed(0)} km`);
});

import {circleAround} from '../build/area-buffer.js';
import {validateAreaParams,studyAreaN3} from '../build/study-area.js';

// A study area can now be given as a centre and a radius, which is how a practitioner scopes to
// a place without a point layer and without panning the map there. It is the same construction
// buffer_point uses, so the two cannot drift.
test('a study area can be a circle around typed coordinates',()=>{
  const centre=[120.97,14.58],geometry=circleAround(centre,5000);
  assert.equal(geometry.type,'Polygon');
  assert.equal(geometry.coordinates[0].length-1,BUFFER_POINT_STEPS*4,'the same vertex count as buffer_point');
  const params={source:'drawn',label:'Around the Manila gauge',selectionMode:'circle',geometry};
  assert.doesNotThrow(()=>validateAreaParams(params));
  assert.match(studyAreaN3({id:'a',type:'study_area',x:0,y:0,params}).facts,/fw:selectionMode fw:Circle/,
    'and the facts say it was derived from a centre, not drawn by hand');
});

test('a circle refuses a centre or radius it cannot honour',()=>{
  assert.throws(()=>circleAround([120.97,85],5000),/below 80/);
  assert.throws(()=>circleAround([120.97,14.58],0),/1 to 50,000 metres/);
  assert.throws(()=>circleAround([120.97,14.58],50001),/1 to 50,000 metres/);
  assert.throws(()=>circleAround([Number.NaN,14.58],5000),/below 80/);
});

/** WHERE THE AREA IS DRAWN, AND HOW BIG (2026-11-24). Reported from a buffer around the Kibali mine: the circle on
 *  the map looked off-centre and several times too wide. The geometry was not at fault, and these are the checks
 *  that say so the next time -- the centre and the radius, measured off the ring rather than taken from the
 *  receipt's own arithmetic, because a receipt computed from a wrong ring would agree with it. */
const mines={type:'FeatureCollection',features:[
  {type:'Feature',id:'m1',properties:{name:'Kibali Mining Site'},geometry:{type:'Point',coordinates:[29.6833,3.1167]}},
  {type:'Feature',id:'m2',properties:{name:'Second mine'},geometry:{type:'Point',coordinates:[30.9,2.2]}},
]};
const ringBounds=g=>{let b=[Infinity,Infinity,-Infinity,-Infinity];
  const walk=c=>{if(typeof c[0]==='number'){b[0]=Math.min(b[0],c[0]);b[1]=Math.min(b[1],c[1]);b[2]=Math.max(b[2],c[0]);b[3]=Math.max(b[3],c[1]);}else c.forEach(walk);};
  walk(g.coordinates);return b;};

test('the area is centred on the feature named, at the radius given',()=>{
  for(const named of ['Kibali Mining Site','m1']){
    const {value}=bufferPoint(mines,{id:'b',type:'buffer_point',x:0,y:0,
      params:{label:'Geometry buffer',pointId:named,distanceM:50000,yields:'area'}},'r');
    const [west,south,east,north]=ringBounds(value.boundary);
    const cx=(west+east)/2,cy=(south+north)/2;
    // To 1e-4 degrees (about 11 m) on 50 km: on the WGS84 ellipsoid a degree of latitude lengthens towards the pole, so
    // a circle on the ground reaches a hair further in degrees south of the mine than north of it.
    assert.ok(Math.abs(cx-29.6833)<1e-6&&Math.abs(cy-3.1167)<1e-4,
      `${named}: centred on the mine, not at ${cx.toFixed(5)}, ${cy.toFixed(5)}`);
    // Half-height in metres, by the WGS84 degree of latitude there (110,578 m at 3.1167° N, GeographicLib, 2026-12-02).
    const halfHeightM=(north-south)/2*110578;
    assert.ok(Math.abs(halfHeightM-50000)<600,`${named}: 50 km across the radius, not ${(halfHeightM/1000).toFixed(1)} km`);
    // And the second mine is NOT in it: naming one feature draws around that one only.
    assert.ok(east<30.9,`${named}: the area stops short of the mine that was not named`);
  }
});

test('the radius sets the size, in proportion',()=>{
  const radiusM=distanceM=>{
    const {value}=bufferPoint(mines,{id:'b',type:'buffer_point',x:0,y:0,
      params:{label:'Geometry buffer',pointId:'m1',distanceM,yields:'area'}},'r');
    const [,south,,north]=ringBounds(value.boundary);
    return (north-south)/2*111320;
  };
  const small=radiusM(5000),large=radiusM(50000);
  assert.ok(Math.abs(small-5000)<60,`5 km asked, ${(small/1000).toFixed(2)} km drawn`);
  assert.ok(Math.abs(large/small-10)<0.01,'ten times the radius is ten times the distance across');
});

/** THE ONE-DEGREE LIMIT GUARDS A RASTER, AND ONLY A RASTER (2026-11-24). It was unconditional, so a workflow with
 *  no grid in it at all was refused by a rule whose own sentence is about grids. Reported with two study areas, a
 *  border, a buffer and a Map — told that "a study area windows every raster this workflow reads" when it read
 *  none. The same error the polygon-layer fix of the day before was written about, made one level up: a guard
 *  applied past what it guards. */
const borderStretches=Array.from({length:32},(_,i)=>{
  const x=27.5+i*(3.5/32);
  return {type:'Feature',id:`s${i}`,properties:{name:`Stretch ${i+1}`},
    geometry:{type:'LineString',coordinates:[[x,4.4],[x+3.5/32,4.45]]}};
});
const border={kind:'lines',source:'border',features:borderStretches};
const scope=(params)=>({id:'b',type:'buffer_point',x:0,y:0,
  params:{label:'Geometry buffer',pointId:'',distanceM:5000,yields:'area',...params}});

test('a scope spanning degrees is allowed where no raster would be windowed through it',()=>{
  const {value}=bufferFeatures({lines:border},scope(),'r',{rasterSteps:[]});
  assert.equal(value.kind,'study-area');
  const span=value.bounds[2]-value.bounds[0];
  assert.ok(span>3,`the border buffer spans ${span.toFixed(2)}°, well past the old limit`);
});

test('and refused where one would be, naming the step it protects',()=>{
  assert.throws(()=>bufferFeatures({lines:border},scope(),'r',{rasterSteps:['Population (WorldPop)']}),
    err=>{
      assert.match(err.message,/Population \(WorldPop\)/,'the refusal names the step, not just the rule');
      assert.match(err.message,/cells too coarse to mean anything/);
      // The three ways out, including the one that was always true and never said.
      assert.match(err.message,/polygon layer/);
      assert.match(err.message,/fewer features/);
      assert.match(err.message,/take the raster out of this workflow/);
      return true;
    });
});

test('a polygon layer is never held to the limit, raster or not',()=>{
  for(const rasterSteps of [[],['Population (WorldPop)']]){
    const {value}=bufferFeatures({lines:border},scope({yields:'polygons'}),'r',{rasterSteps});
    assert.equal(value.features.length,32,'every stretch kept, whatever else the workflow reads');
  }
});

test('a scope under a degree is unaffected by either',()=>{
  const one={kind:'lines',source:'border',features:[borderStretches[0]]};
  for(const rasterSteps of [[],['Population (WorldPop)']]){
    const {value}=bufferFeatures({lines:one},scope(),'r',{rasterSteps});
    assert.equal(value.kind,'study-area');
  }
});

/** earth-4 (docs/audits/earth-measure-standards.md, 2026-12-04): since 2026-12-02 a point's circle is 128 points along
 *  the WGS84 geodesic, but the receipt still said Turf's buffer, which works on a sphere. A line or area still is. */
test('earth-4: the receipt names the method that drew the circle: geodesic on WGS84 for a point, the WGS84 azimuthal equidistant projection for a line (earth-8)',()=>{
  const point=bufferPoint(gauges,node(),'r1');
  assert.match(point.receipt.facts,/fw:method "[^"]*geodesic[^"]*WGS84/);
  assert.doesNotMatch(point.receipt.facts,/Turf/);
  const roads={type:'FeatureCollection',features:[{type:'Feature',id:'r',properties:{name:'Road'},
    geometry:{type:'LineString',coordinates:[[120.97,14.58],[120.99,14.6]]}}]};
  const line=bufferFeatures({lines:roads},{id:'scope',type:'buffer_point',x:0,y:0,params:{label:'Buffer',distanceM:500}},'r1',{rasterSteps:[]});
  assert.match(line.receipt.facts,/fw:method "[^"]*WGS84 azimuthal equidistant/);
  assert.doesNotMatch(line.receipt.facts,/sphere/);
});

/** EARTH-8 (2026-12-11): A LINE'S BUFFER IS THE DISTANCE ON THE ELLIPSOID. Turf widened a line on a sphere of
 *  6,371,008.8 m; at 60° north that sphere's metre east is about 0.2% short of the ellipsoid's and its metre north about
 *  0.4% long, so the boundary sat that far off the distance asked for. Every boundary vertex is measured back to the line
 *  by Karney's geodesic (earth.js), the line walked along its geodesic in 2 m steps, and must be within 0.05% of the 1,000 m asked. */
import {geodesicMetres,destination} from '../build/earth.js';
import {kernelHere} from '../build/kernel-handle.js';
test('a line buffered at 60° north lies the requested distance from the line on the ellipsoid',()=>{
  const a=[10,60],b=[10.12,60.04];
  const line={kind:'lines',source:'track',features:[{type:'Feature',id:'t',properties:{name:'Track'},
    geometry:{type:'LineString',coordinates:[a,b]}}]};
  const {value}=bufferFeatures({lines:line},scope({distanceM:1000}),'r',{rasterSteps:[]});
  const length=geodesicMetres(a,b);
  kernelHere().geodesic_inverse(a[1],a[0],b[1],b[0]);const bearing=kernelHere().geodesic_last(0);
  const walked=Array.from({length:Math.ceil(length/2)+1},(_,i)=>destination(a,bearing,Math.min(length,i*2)));
  walked.push(b);
  const ring=value.boundary.type==='Polygon'?value.boundary.coordinates[0]:value.boundary.coordinates[0][0];
  let worst=0;
  for(const p of ring){
    let d=Infinity;for(const q of walked){const m=geodesicMetres(p,q);if(m<d)d=m;}
    worst=Math.max(worst,Math.abs(d-1000)/1000);
  }
  assert.ok(worst<0.0005,`the boundary is up to ${(worst*100).toFixed(3)}% off 1,000 m`);
});

test('a hundred overlapping circles dissolve, to the area a grid of points counts', async () => {
  // gis-kernel-8 (2026-12-11): polyclip-ts's union threw "Unable to complete output ring" on 100 overlapping circles of
  // 150 m around central London, and on 200 and 400; 50 went through. The kernel's union is checked here against an
  // expectation that uses neither: the circles' cover counted on a 5 m grid in the same projection.
  const {dissolve}=await import('../build/buffer-point.js');
  const {metric}=await import('../build/catchments.js');
  let seed=5;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
  const centres=Array.from({length:100},()=>[-0.14+random()*0.02,51.51+random()*0.02]);
  const circle=([lon,lat],m)=>{const ring=Array.from({length:64},(_,i)=>{const a=2*Math.PI*i/64;
    return [lon+m/111320/Math.cos(lat*Math.PI/180)*Math.cos(a),lat+m/110540*Math.sin(a)];});ring.push(ring[0]);return ring;};
  const rings=centres.map(c=>circle(c,150));
  const d=dissolve(rings.map(r=>({geometry:{type:'Polygon',coordinates:[r]}})),30,'north');
  const projection=metric(30,'north'),projected=rings.map(r=>r.map(p=>projection.forward(p)));
  const inside=(x,y,ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
  const xs=projected.flat().map(p=>p[0]),ys=projected.flat().map(p=>p[1]),step=5;
  let hits=0;
  for(let x=Math.min(...xs);x<Math.max(...xs);x+=step)for(let y=Math.min(...ys);y<Math.max(...ys);y+=step)
    if(projected.some(r=>inside(x+step/2,y+step/2,r)))hits++;
  const counted=hits*step*step;
  assert.ok(Math.abs(d.combinedM2-counted)/counted<0.002,`${d.combinedM2} m² against ${counted} counted`);
  assert.ok(d.combinedM2<=d.partsArea);
});

/** EVERY FIGURE THE DISSOLVED SENTENCE STATES IS IN THE RECEIPT (validate:sentence-numbers, 2026-12-20). The DRC
 *  Ebola border workflow's band said the 32 stretches cover so many m² apart, so many once combined, so many twice,
 *  and that they span 4.32°, and none of the four was in the step's facts: a reader of the receipt could not check
 *  the sentence against anything. The parts and combined areas are the terms Combine areas already states. */
test('a dissolved buffer records the areas and span its sentence states',()=>{
  const {receipt}=bufferFeatures({lines:border},scope({distanceM:50000}),'r',{rasterSteps:[]});
  const fact=name=>{const m=receipt.facts.match(new RegExp(`fw:${name} ([0-9.]+)`));return m&&Number(m[1]);};
  const said=receipt.method.match(/cover (\d+) m² between them and (\d+) m² once combined; (\d+) m² was covered more than once/);
  assert.ok(said,receipt.method);
  assert.equal(fact('partsAreaSquareMetres')?.toFixed(0),said[1]);
  assert.equal(fact('combinedAreaSquareMetres')?.toFixed(0),said[2]);
  assert.equal(fact('overlapAreaSquareMetres')?.toFixed(0),said[3]);
  const span=receipt.method.match(/They span ([0-9.]+)°/);
  assert.ok(span,'a 3.5° border is a scattered scope, and says so');
  assert.equal(fact('spanDegrees')?.toFixed(2),span[1]);
});
