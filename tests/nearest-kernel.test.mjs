/** THE KERNEL'S NEAREST CANDIDATE AND PAIRS WITHIN A DISTANCE ARE THE TYPESCRIPT'S (gis-kernel-7, 2026-12-11). The loop
 *  over every pair is kept as tests/nearest-reference.mjs. Seeded cases: scattered, clustered so many pairs are near,
 *  repeated positions for ties, absent positions, and across 180°. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestOf} from '../build/nearest-neighbour.js';
import {deduplicatePoints} from '../build/deduplicate-points.js';
import {nearestReference,pairsReference} from './nearest-reference.mjs';

let state=11;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
const place=(kind)=>kind===0?[-180+random()*360,-85+random()*170]
  :kind===1?[29+random()*0.01,1+random()*0.01]
  :kind===2?[[0,0],[0.001,0],[0,0.001]][Math.floor(random()*3)]
  :[179.995+random()*0.01-(random()<0.5?360:0),-16+random()*0.01];

test('the nearest candidate and its kilometres are the loop\'s, ties to the first',()=>{
  for(let trial=0;trial<400;trial++){
    const kind=trial%4,m=1+Math.floor(random()*60);
    const candidates=Array.from({length:m},(_,i)=>({i,at:random()<0.1?null:place(kind)}));
    const from=place(kind);
    const mine=nearestOf(from,candidates,c=>c.at),theirs=nearestReference(from,candidates,c=>c.at);
    assert.deepEqual(mine&&[mine.candidate.i,mine.kilometres],theirs&&[theirs.candidate.i,theirs.kilometres],`trial ${trial}`);
  }
});

test('deduplication compares and blocks the same pairs, at the same metres',()=>{
  for(let trial=0;trial<40;trial++){
    const kind=trial%4,n=2+Math.floor(random()*80),block=[10,150,500,5e6][trial%4];
    const records=Array.from({length:n},(_,i)=>({source:random()<0.5?'a':'b',at:place(kind),i}));
    const layers=['a','b'].map(id=>({sourceNodeId:id,label:id,features:records.filter(r=>r.source===id)
      .map(r=>({type:'Feature',id:`r${r.i}`,properties:{name:`Site ${r.i}`},geometry:{type:'Point',coordinates:r.at}}))}));
    const ordered=layers.flatMap(l=>l.features.map(f=>({group:l.sourceNodeId,at:f.geometry.coordinates,id:f.id})));
    const ref=pairsReference(ordered.map(o=>o.at),ordered.map(o=>o.group),block);
    const params={nameField:'name',nameMatch:'exact',fuzzyThreshold:0.9,blockDistanceM:block,nearDistanceM:5,matchThreshold:2,reviewThreshold:1};
    const got=deduplicatePoints(layers,params);
    // The candidates are sorted by score afterwards, so they are compared as a set of (record, record, metres).
    const named=(x,y,metres)=>`${x.group}:${x.id} ${y.group}:${y.id} ${metres}`;
    const mine=got.candidates.map(c=>named({group:c.a.sourceNodeId,id:c.a.id},{group:c.b.sourceNodeId,id:c.b.id},c.metres)).sort();
    const theirs=ref.pairs.map(([i,j,metres])=>named(ordered[i],ordered[j],metres)).sort();
    assert.deepEqual(mine,theirs,`trial ${trial}: pairs and metres`);
    assert.equal(got.blocked,ref.blocked,`trial ${trial}: pairs blocked`);
    assert.equal(got.compared,ref.pairs.length,`trial ${trial}: pairs compared`);
  }
});

test('a candidate whose position is not a number is never the nearest', () => {
  // Gemini's review of PR #44 (2026-12-11): a first candidate at [NaN, NaN] was returned, at NaN km, over a real one;
  // the loop the kernel replaced did the same.
  const found=nearestOf([0,0],[{id:'bad',p:[NaN,NaN]},{id:'good',p:[0.1,0.1]}],c=>c.p);
  assert.equal(found.candidate.id,'good');
  assert.ok(Number.isFinite(found.kilometres));
  assert.equal(nearestOf([0,0],[{id:'bad',p:[NaN,0]}],c=>c.p),null);
});
