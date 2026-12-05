import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* A SITE SNAPPED TO A PIECE OF THE NETWORK NOT JOINED TO THE REST IS NAMED (2026-12-04). Goma's general hospital, on
 * foot for 30 minutes: Overture's nearest junction, 49 m away, is in a piece of two junctions, and so is Microsoft's,
 * 8 m away. Each catchment was a speck and nothing said why. The site is still answered, from that junction, and the
 * answer says it could reach only that piece. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const cm=await bundle('src/catchments.ts');
const nm=await bundle('src/network-measures.ts');

const at=(x,y)=>[29.2+x/111320,-1.68+y/110574];
// A street of ten junctions 60 m south of the site, and a stub of two 5 m from it.
const street=Array.from({length:10},(_,i)=>({id:'s'+i,coordinates:at(-90+i*20,-60)}));
const stub=[{id:'t0',coordinates:at(0,-5)},{id:'t1',coordinates:at(10,-5)}];
const both=(a,b,lengthM)=>[{from:a,to:b,lengthM},{from:b,to:a,lengthM}];
const network={source:'two pieces',nodes:[...street,...stub],
  edges:[...street.slice(1).flatMap((n,i)=>both(street[i].id,n.id,20)),...both('t0','t1',10)]};
const sites={type:'FeatureCollection',features:[{type:'Feature',id:'hgr',properties:{name:'General hospital'},geometry:{type:'Point',coordinates:at(0,0)}}]};
const params={label:'walk',zone:35,hemisphere:'south',minutes:10,speedMPerMin:75,bufferM:5,maxSnapM:100,direction:'outbound'};

test('the network states the piece each junction is in, and which is the largest', ()=>{
  const parts=nm.networkParts(network);
  assert.equal(parts.junctionsWith('t0'),2);
  assert.equal(parts.junctionsWith('s3'),10);
  assert.equal(parts.largestJunctions,10);
  assert.equal(parts.inLargest('s0'),true);
  assert.equal(parts.inLargest('t1'),false);
});

test('a site whose nearest junction is in a detached piece is answered and named', ()=>{
  const r=cm.isochrone(sites,network,params);
  assert.equal(r.features.length,1,'the site is still answered, from the junction it snapped to');
  assert.deepEqual(r.detached,[{siteId:'hgr',name:'General hospital',junctions:2,largestJunctions:10}]);
  assert.match(r.notes[0],/General hospital/);
  assert.match(r.notes[0],/2 junctions/);
  assert.deepEqual(cm.detachedSites(r),r.detached,'the run reads it off any value, as it reads the other site findings');
});

test('with thresholds, the detached sites come from the widest band', ()=>{
  const r=cm.isochrone(sites,network,{...params,minutes:30,thresholds:[10,20,30]});
  assert.equal(r.detached.length,1);
});

test('a site on the largest piece is not named', ()=>{
  const near={...sites,features:[{...sites.features[0],geometry:{type:'Point',coordinates:at(0,-58)}}]};
  const r=cm.isochrone(near,network,params);
  assert.deepEqual(r.detached??[],[]);
});
