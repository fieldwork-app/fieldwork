import test from 'node:test';
import assert from 'node:assert/strict';
import {donutDrawing,DRAWN_MOVES} from '../build/spatial-walkthroughs.js';

/** EVERY POINT COUNTED, A MEASURED NUMBER DRAWN (the practitioner, 2026-12-21: "Agree with first choice"). A move is
 *  five elements and the browser lays each one out: 20,000 moves are 100,014 elements and 217 ms in Chromium on one
 *  Mac, where 100,000 are 1.38 s. Above that number the other moves are drawn evenly spaced through the layer and the
 *  key says how many of how many; the three drawn in full are always drawn, and no number beside the drawing changes. */
const at=(n,metres=2000)=>{
  const side=Math.ceil(Math.sqrt(n)),lat=metres/110574/side,lon=metres/(111320*Math.cos(51.5*Math.PI/180))/side;
  return Array.from({length:n},(_,i)=>[-0.14+lon*(i%side),51.513+lat*Math.floor(i/side)]);
};
const moved=before=>before.map(([x,y])=>[x+0.0008,y+0.0006]);
const arrows=svg=>(svg.match(/walk-arrow-gone/g)??[]).length;

test('under the number, every move is drawn and the key says nothing about a sample',()=>{
  const before=at(2000),svg=donutDrawing(before,moved(before),{innerM:50,outerM:125});
  assert.equal(arrows(svg),1997,'every move but the three drawn in full');
  assert.ok(!/evenly spaced/.test(svg),'no sample to declare');
  assert.match(svg,/Faint arrow: each other point\u2019s move/);
});

test('over it, the moves drawn are evenly spaced and the key says how many of how many',()=>{
  const n=DRAWN_MOVES*3,before=at(n,20000),svg=donutDrawing(before,moved(before),{innerM:50,outerM:125});
  const count=arrows(svg);
  assert.ok(count<=DRAWN_MOVES,`${count} drawn, at most ${DRAWN_MOVES}`);
  assert.ok(count>=DRAWN_MOVES-3,`${count} drawn, close to the number`);
  assert.match(svg,new RegExp(`${count.toLocaleString('en')} of the ${n.toLocaleString('en')} points\u2019 moves, evenly spaced`),
    'the key states the number of faint arrows actually drawn');
  assert.match(svg,/Every point was moved, and every number here is of them all/);
  // THE THREE IN FULL ARE STILL DRAWN, with their bands, bearings and distances.
  assert.equal((svg.match(/walk-arrow-look/g)??[]).length,3);
  assert.match(svg,/\d{1,3}°, \d+ m/);
});
