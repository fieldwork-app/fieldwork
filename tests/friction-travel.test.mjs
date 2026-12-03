import test from 'node:test';
import assert from 'node:assert/strict';
import {travelToPlaces,travelMinutes,cellAt,MAX_FRICTION_CELLS} from '../build/friction-travel.js';

// WALKING TIME OVER A FRICTION SURFACE. Fieldwork routes over street networks, which is the wrong model for a
// campaign microplan where most of the walk is not on a mapped road -- and in Nigeria the expensive one, since
// GRID3's roads are CC BY-SA while the Malaria Atlas Project's walking friction is CC BY 4.0.
//
// A 3x3 grid of 0.01-degree cells near the equator. Friction is minutes per metre; 1/60 is a metre a second.
const grid=(values,width=3,height=3)=>({
  metadata:{width,height,origin:[0,0],resolution:[0.01,-0.01],crs:'EPSG:4326'},
  values:Float64Array.from(values),asset:{sha256:'x',bytes:1,mediaType:'image/tiff',filename:'friction.tif'}});
const point=(id,x,y)=>({type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:[x,y]}});
const points=(...f)=>({type:'FeatureCollection',features:f});
const slow=1/60; // one metre a second

test('a place on the origin costs nothing, and one a cell away costs the ground between',()=>{
  const g=grid(Array(9).fill(slow));
  const out=travelToPlaces(g,points(point('post',0.005,-0.005)),
    points(point('here',0.005,-0.005),point('next',0.015,-0.005)));
  const [here,next]=out.places.features;
  assert.equal(here.properties.minutes,0,'standing on the post is no walk at all');
  // One cell east is 0.01 degrees, about 1,113 m, at a minute per 60 m: about 18.6 minutes.
  assert.ok(next.properties.minutes>18&&next.properties.minutes<19,
    `a cell away is about 18.6 minutes, got ${next.properties.minutes}`);
  assert.equal(out.reached,2);
  assert.deepEqual(out.unreached,[]);
});

test('the nearest of several origins is the one answered, in one pass',()=>{
  const g=grid(Array(9).fill(slow));
  const far=travelToPlaces(g,points(point('a',0.005,-0.005)),points(point('p',0.025,-0.005)));
  const near=travelToPlaces(g,points(point('a',0.005,-0.005),point('b',0.025,-0.005)),
    points(point('p',0.025,-0.005)));
  assert.ok(far.places.features[0].properties.minutes>30);
  assert.equal(near.places.features[0].properties.minutes,0,'the second origin is on the place');
  assert.equal(near.originsUsed,2);
});

test('cheap ground is quicker than dear ground, which is the whole point of a friction surface',()=>{
  const cheap=travelToPlaces(grid(Array(9).fill(slow/10)),points(point('a',0.005,-0.005)),
    points(point('p',0.015,-0.005))).places.features[0].properties.minutes;
  const dear=travelToPlaces(grid(Array(9).fill(slow)),points(point('a',0.005,-0.005)),
    points(point('p',0.015,-0.005))).places.features[0].properties.minutes;
  assert.ok(cheap<dear/5,`cheap ${cheap} against dear ${dear}`);
});

test('a place the walk cannot reach is carried with the reason, not dropped',()=>{
  // A wall of no-data down the middle column.
  const g=grid([slow,NaN,slow, slow,NaN,slow, slow,NaN,slow]);
  const out=travelToPlaces(g,points(point('a',0.005,-0.005)),
    points(point('across',0.025,-0.005),point('outside',5,-5)));
  assert.equal(out.reached,0);
  assert.equal(out.places.features.length,2,'both places are still in the layer');
  assert.equal(out.places.features[0].properties.minutes,null);
  assert.equal(out.places.features[0].properties.minutes_why,'no path within the surface');
  assert.equal(out.unreached.find(u=>u.id==='outside').why,'outside the raster');
});

test('an origin that cannot start a walk is named, not silently ignored',()=>{
  const g=grid([NaN,slow,slow, slow,slow,slow, slow,slow,slow]);
  const out=travelToPlaces(g,points(point('nowhere',0.005,-0.005),point('ok',0.015,-0.015)),
    points(point('p',0.025,-0.025)));
  assert.equal(out.originsUsed,1);
  assert.deepEqual(out.originsSkipped,[{id:'nowhere',name:'nowhere',why:'no usable friction where it stands'}]);
  assert.ok(out.places.features[0].properties.minutes>0);
});

test('a walk is held to the minutes asked for',()=>{
  const g=grid(Array(9).fill(slow));
  const out=travelToPlaces(g,points(point('a',0.005,-0.005)),points(point('p',0.025,-0.005)),{maxMinutes:5});
  assert.equal(out.places.features[0].properties.minutes,null,'past the ceiling is unreached, not a big number');
  assert.equal(out.unreached[0].why,'no path within the surface');
});

test('a surface larger than one pass crosses is refused, saying so',()=>{
  const big={metadata:{width:4500,height:4500,origin:[0,0],resolution:[0.01,-0.01],crs:'EPSG:4326'},
    values:new Float64Array(1),asset:{}};
  assert.throws(()=>travelMinutes(big,points(point('a',0.005,-0.005))),
    new RegExp(`${MAX_FRICTION_CELLS.toLocaleString('en')}`));
});

test('a position outside the grid has no cell',()=>{
  const g=grid(Array(9).fill(slow));
  assert.equal(cellAt(g,[5,-5]),null);
  assert.deepEqual(cellAt(g,[0.005,-0.005]),{column:0,row:0,index:0});
});

// AGAINST AN INDEPENDENT SEARCH (2026-12-02, gis-kernel-1 in docs/audits/kernel-coverage-audit.md). Travel time over
// ground is computed by the kernel's travel_time.rs. This is a plain Dijkstra in 64-bit, written here from the rule the
// module states: eight neighbours, each row as wide and tall as a WGS84 degree at its latitude, a step between rows the
// mean of the two, a step costing its metres times the mean friction of the pair. A surface 0.5° a cell over 20° of
// latitude, so the rows' widths differ and the diagonals tell the rules apart.
test('the walk agrees with an independent 64-bit search over a surface spanning 20 degrees of latitude',()=>{
  const width=24,height=40,res=0.5,top=25;
  let seed=20261202;const u=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32;
  const values=Float64Array.from({length:width*height},()=>u()<0.08?NaN:(0.5+u())/60);
  const g={metadata:{width,height,origin:[10,top],resolution:[res,-res],crs:'EPSG:4326'},values,asset:{}};
  const starts=[[3,4],[20,30]].filter(([c,r])=>Number.isFinite(values[r*width+c]));
  // The WGS84 ellipsoid's degree at each row's latitude (gis-kernel-6), from its radii of curvature, written here.
  const A=6378137,F=1/298.257223563,E2=F*(2-F),R=Math.PI/180;
  const W=lat=>Math.sqrt(1-E2*Math.sin(lat*R)**2),latOf=r=>top-(r+0.5)*res;
  const rowWidth=r=>res*R*A/W(latOf(r))*Math.cos(latOf(r)*R),rowHeight=r=>res*R*A*(1-E2)/W(latOf(r))**3;
  const ref=new Float64Array(width*height).fill(Infinity),done=new Uint8Array(width*height);
  for(const [c,r] of starts)ref[r*width+c]=0;
  for(;;){let i=-1;for(let k=0;k<ref.length;k++)if(!done[k]&&ref[k]<(i<0?Infinity:ref[i]))i=k;
    if(i<0)break;done[i]=1;const r=(i/width)|0,c=i%width;
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc;
      if(rr<0||cc<0||rr>=height||cc>=width)continue;const j=rr*width+cc;if(!Number.isFinite(values[j]))continue;
      const dx=(rowWidth(r)+rowWidth(rr))/2,dy=(rowHeight(r)+rowHeight(rr))/2,len=Math.hypot(dc?dx:0,dr?dy:0);
      const cost=ref[i]+len*(values[i]+values[j])/2;if(cost<ref[j])ref[j]=cost;}}
  const origins=points(...starts.map(([c,r],k)=>point(`o${k}`,10+(c+0.5)*res,top-(r+0.5)*res)));
  const {minutes}=travelMinutes(g,origins);
  let worst=0,compared=0;
  for(let k=0;k<ref.length;k++){
    if(!Number.isFinite(ref[k])){assert.ok(!Number.isFinite(minutes[k]),`cell ${k}: unreachable in the reference`);continue;}
    worst=Math.max(worst,Math.abs(minutes[k]-ref[k])/Math.max(ref[k],1));compared++;
  }
  assert.ok(compared>800,`${compared} cells compared`);
  assert.ok(worst<1e-5,`the largest relative difference is ${worst}`);
});
