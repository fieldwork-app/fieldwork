import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* THE CANDIDATE EACH POINT NAMES (0.217). The practitioner, 2026-12-05: "The use of pushpins is for quick prototyping and
 * exploration, and will be useful when local knowledge is available but no dataset exists." Pins carry a `pair` and a
 * `role`; Select rows splits them into origins and destinations; Measure distance measures each origin to the
 * destination it names, matching the point's column to the candidate's, as Map's lines match `infector` to `case_ID`.
 * The nearest candidate is not the answer here: a journey goes where it goes. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const routes=await bundle('src/street-routes.ts');
const core=await bundle('src/core.ts');

const at=(x,y,lon=30.5,lat=1.5)=>[lon+x/(111320*Math.cos(lat*Math.PI/180)),lat+y/110574];
const pt=(id,c,extra={})=>({type:'Feature',id,properties:{name:id,...extra},geometry:{type:'Point',coordinates:c}});
const fc=features=>({type:'FeatureCollection',features});
const both=(a,b,lengthM)=>[{from:a,to:b,lengthM},{from:b,to:a,lengthM}];
// Two origins and two destinations along one street, 0 to 1,000 m. Each origin's NEAREST destination is the other
// one's: a landing at 100 m names the market at 900 m, a landing at 800 m names the market at 50 m.
const network={source:'one street',nodes:[0,250,500,750,1000].map(x=>({id:`n${x}`,coordinates:at(x,0)})),
  edges:[...both('n0','n250',250),...both('n250','n500',250),...both('n500','n750',250),...both('n750','n1000',250)]};
const landingA=pt('landing-a',at(100,0),{pair:'1'}),landingB=pt('landing-b',at(800,0),{pair:'2'});
const marketNear=pt('market-west',at(50,0),{pair:'2'}),marketFar=pt('market-east',at(900,0),{pair:'1'});
const named={pointColumn:'pair',candidateColumn:'pair'};

test('in a straight line, each point is measured to the candidate it names, not the nearest', ()=>{
  const nearest=core.nearestPlaces(fc([landingA,landingB]),fc([marketNear,marketFar]),'metres');
  assert.equal(nearest.rows[0].center.id,'market-west','without naming, the nearest');
  const r=core.nearestPlaces(fc([landingA,landingB]),fc([marketNear,marketFar]),'metres',undefined,named);
  assert.equal(r.rows[0].center.id,'market-east');assert.ok(Math.abs(r.rows[0].distance-800)<1);
  assert.equal(r.rows[1].center.id,'market-west');assert.ok(Math.abs(r.rows[1].distance-750)<1);
});

test('along the streets, each point is routed to the candidate it names', ()=>{
  const r=routes.nearestAlongStreets(fc([landingA,landingB]),fc([marketNear,marketFar]),network,{unit:'metres',named});
  assert.equal(r.rows[0].center.id,'market-east');assert.equal(r.rows[1].center.id,'market-west');
  assert.deepEqual(r.routes.features.map(f=>[f.properties.point_id,f.properties.nearest_id]),
    [['landing-a','market-east'],['landing-b','market-west']]);
});

test('a point naming no candidate, or one not there, has no distance and says why, never the nearest instead', ()=>{
  const lost=pt('landing-c',at(500,0),{pair:'3'}),blank=pt('landing-d',at(500,0));
  for(const r of [core.nearestPlaces(fc([lost,blank]),fc([marketNear,marketFar]),'metres',undefined,named),
    routes.nearestAlongStreets(fc([lost,blank]),fc([marketNear,marketFar]),network,{unit:'metres',named})]){
    assert.equal(r.rows[0].distance,null);assert.equal(r.rows[0].center,null);
    assert.match(r.rows[0].reason,/No candidate's pair is 3\./);
    assert.equal(r.rows[1].distance,null);
    assert.match(r.rows[1].reason,/This point's pair is empty, so it names no candidate\./);
  }
});

test('two candidates with the name a point gives: the nearer of them, and the receipt counts the point', ()=>{
  const twin=pt('market-east-2',at(400,0),{pair:'1'});
  const r=core.nearestPlaces(fc([landingA]),fc([marketFar,twin]),'metres',undefined,named);
  assert.equal(r.rows[0].center.id,'market-east-2');
  assert.equal(r.namedSeveral,1);
});
