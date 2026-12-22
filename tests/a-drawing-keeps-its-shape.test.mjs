import test from 'node:test';
import assert from 'node:assert/strict';
import {donutShapes,previewDrawing} from '../build/spatial-walkthroughs.js';

/** A DEGREE EAST IS SHORTER THAN A DEGREE NORTH (Gemini's review of PR #65, note 4). Every Show me how drawing and every
 *  preview laid longitude and latitude on the same scale, so a round band came out 1.61 times as wide as it is tall at
 *  London's latitude, and an arrow pointing north-east was drawn pointing further east than the move goes. The drawing
 *  now shortens a degree of longitude by the cosine of the latitude it is drawn at, as a map does. */
const pathBox=svg=>{
  const nums=[...svg.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(m=>[Number(m[1]),Number(m[2])]);
  assert.ok(nums.length>32,'the band is drawn as a path');
  const xs=nums.map(p=>p[0]),ys=nums.map(p=>p[1]);
  return {w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
};

test('a round band is drawn round, at the equator and at London',()=>{
  for(const [lon,lat] of [[0,0],[-0.1366,51.5133],[20,60]]){
    const svg=previewDrawing(donutShapes([[lon,lat]],[[lon+0.0004,lat+0.0004]],0,125,[0]),'Band');
    const {w,h}=pathBox(svg);
    assert.ok(Math.abs(w/h-1)<0.02,`at ${lat}\u00b0 the band is drawn ${w.toFixed(1)} by ${h.toFixed(1)}: ${(w/h).toFixed(3)}:1`);
  }
});

/** TWO MOVES OF THE SAME LENGTH, in one drawing so they share its scale: 160 m east and 160 m north from the same place
 *  at London's latitude, drawn as two arrows that should be the same length and at right angles. */
test('a move east and a move north of the same distance are drawn the same length',()=>{
  const lat=51.5133,lon=-0.1366,m=160;
  const east=m/(111320*Math.cos(lat*Math.PI/180)),north=m/110574;
  const svg=previewDrawing(donutShapes([[lon,lat],[lon,lat]],[[lon+east,lat],[lon,lat+north]],0,200,[]),'Moves');
  const arrows=[...svg.matchAll(/<line x1="(-?[\d.]+)" y1="(-?[\d.]+)" x2="(-?[\d.]+)" y2="(-?[\d.]+)"/g)]
    .map(a=>a.slice(1).map(Number));
  assert.equal(arrows.length,2,'both moves are drawn');
  const len=([x1,y1,x2,y2])=>Math.hypot(x2-x1,y2-y1);
  const a=len(arrows[0]),b=len(arrows[1]);
  assert.ok(Math.abs(a/b-1)<0.03,`east drawn ${a.toFixed(1)}, north drawn ${b.toFixed(1)}`);
});
