import test from 'node:test';
import assert from 'node:assert/strict';
import {networkCoverage} from '../build/network-preview.js';
import {rasterOverhang} from '../build/raster.js';

/** THE EARTH-MEASURE STANDARDS AUDIT (docs/audits/earth-measure-standards.md, 2026-12-04): two measures gis-kernel-6
 *  missed. Expected values computed apart from Fieldwork, from WGS84's radii of curvature (NGA.STND.0036), in Python. */

test('earth-1: a street network\'s total length is its own streets\' lengths, not a sphere\'s between their ends',()=>{
  // Two junctions about 1 km apart, joined by a street that bends: 1,234.5 m long, present both ways for walking.
  const network={source:'fixture',nodes:[{id:'a',coordinates:[10,60]},{id:'b',coordinates:[10.018,60]}],
    edges:[{from:'a',to:'b',lengthM:1234.5},{from:'b',to:'a',lengthM:1234.5}]};
  assert.equal(networkCoverage(network).totalMetres,1234.5);
});

test('earth-2: how far a study area reaches past a raster is measured on WGS84',()=>{
  const metadata={width:10,height:5,origin:[10,60.5],resolution:[0.1,-0.1],bounds:[10,60,11,60.5]};
  const boundary={type:'Polygon',coordinates:[[[9.5,60],[11,60],[11,60.75],[9.5,60.75],[9.5,60]]]};
  const by=Object.fromEntries(rasterOverhang(metadata,boundary).map(e=>[e.edge,e.km]));
  assert.ok(Math.abs(by.west-27.58364816773281)<1e-6,`west ${by.west}`);
  assert.ok(Math.abs(by.north-27.854659182578995)<1e-6,`north ${by.north}`);
});
