/** A BUFFER AT ITS EDGES (Gemini's review of PR #44, 2026-12-11): a shape consumed, a width of nothing, a shape with no
 *  positions, and a line across 180°. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {bufferGeometry} from '../build/geodesic-buffer.js';
import {polygonAreaM2,geodesicMetres} from '../build/earth.js';

const square={type:'Polygon',coordinates:[[[30,-1],[30.01,-1],[30.01,-0.99],[30,-0.99],[30,-1]]]};

test('a buffer that leaves nothing is undefined, not a polygon with an empty ring', () => {
  assert.equal(bufferGeometry(square,-50000),undefined);
  assert.equal(bufferGeometry({type:'LineString',coordinates:[[30,-1],[30.01,-1]]},0),undefined);
  assert.equal(bufferGeometry({type:'Point',coordinates:[30,-1]},0),undefined);
});

test('a shape with no positions has no buffer, and does not throw', () => {
  assert.equal(bufferGeometry({type:'Polygon',coordinates:[]},100),undefined);
  assert.equal(bufferGeometry({type:'MultiLineString',coordinates:[]},100),undefined);
});

test('a line across 180° is widened where it is, not about the far side of the Earth', () => {
  const line={type:'LineString',coordinates:[[179.9,-16.8],[-179.9,-16.8]]};
  const length=geodesicMetres([179.9,-16.8],[-179.9,-16.8]);
  const out=bufferGeometry(line,500);
  const expected=length*1000+Math.PI*500*500;
  const area=polygonAreaM2(out);
  assert.ok(Math.abs(area-expected)/expected<0.01,`${area} m² against about ${expected}`);
});
