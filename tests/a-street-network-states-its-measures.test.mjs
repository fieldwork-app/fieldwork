import test from 'node:test';
import assert from 'node:assert/strict';
import {networkMeasures,measuresSentence} from '../build/network-measures.js';

/** A STREET NETWORK STATES ITS MEASURES (0.215), as OSMnx defines them, so networks from different sources can be set
 *  side by side: the extract collapses a junction where two streets meet end to end, Overture keeps one. */
const net=(nodes,edges)=>({nodes:nodes.map(id=>({id,coordinates:[0,0]})),edges:edges.map(([from,to,lengthM])=>({from,to,lengthM})),source:'test'});

test('a two-way street is one street; streets meeting at three or more make a junction',()=>{
  // A star: centre c, arms to a, b, d, each two-way; and a one-way e→a.
  const m=networkMeasures(net(['c','a','b','d','e'],[['c','a',100],['a','c',100],['c','b',200],['b','c',200],['c','d',300],['d','c',300],['e','a',50]]));
  assert.equal(m.streets,4);
  assert.equal(m.streetLengthKm,0.65);
  assert.equal(m.junctions3,1);
  assert.equal(m.deadEnds,3,'b, d and e');
  assert.equal(m.parts,1);assert.equal(m.largestPartShare,1);
});

test('a junction joining two streets end to end does not change the counts that are compared',()=>{
  const whole=networkMeasures(net(['a','b','c','d'],[['a','b',300],['b','a',300],['b','c',100],['c','b',100],['b','d',100],['d','b',100]]));
  const split=networkMeasures(net(['a','m','b','c','d'],[['a','m',100],['m','a',100],['m','b',200],['b','m',200],['b','c',100],['c','b',100],['b','d',100],['d','b',100]]));
  for(const k of ['streetLengthKm','junctions3','deadEnds','parts','largestPartShare'])assert.equal(split[k],whole[k],k);
});

// THE LARGEST PART IS THE ONE WITH THE MOST JUNCTIONS (the practitioner, 2026-12-11: "For streets I think it's number of
// junctions"), as OSMnx keeps it; it was the part with the longest streets. Here a-b, 260 m on two junctions, against
// x-y-z, 240 m on three: by length the first would be taken (52%), by junctions the second (48%).
test('two streets between the same junctions by different lengths are two; the largest part has the most junctions',()=>{
  const m=networkMeasures(net(['a','b','x','y','z'],[['a','b',100],['b','a',100],['a','b',160],['x','y',120],['y','z',120]]));
  assert.equal(m.streets,4);assert.equal(m.parts,2);
  assert.equal(m.largestPartShare,0.48);
  assert.equal(measuresSentence(m),'0 junctions where three or more streets meet and 2 dead ends; 48.0% of the street length in its largest connected part, of 2.');
});
