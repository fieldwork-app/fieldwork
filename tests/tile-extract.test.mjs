import test from 'node:test';
import assert from 'node:assert/strict';
import {drawnBounds,tilesIn,packTiles,unpackTile} from '../build/tile-extract.js';

test('the boundary is everything a map drew, a study area as much as polygons',()=>{
  const area={nodeId:'m',boundary:{type:'Polygon',coordinates:[[[121,14],[121.2,14],[121.2,14.3],[121,14]]]}};
  assert.deepEqual(drawnBounds(area),[121,14,121.2,14.3]);
  const points={features:[{geometry:{type:'Point',coordinates:[3,7]}},{geometry:{type:'Point',coordinates:[4,8]}}]};
  assert.deepEqual(drawnBounds(points),[3,7,4,8]);
  assert.equal(drawnBounds({nodeId:'m',label:'nothing drawn'}),null);
  assert.equal(drawnBounds({values:[1,2,3]}),null,'numbers outside a coordinates array are not a place');
});

test('tiles are counted from the boundary, and the packed file gives each one back',()=>{
  assert.deepEqual(tilesIn([121,14,121.2,14.3],0,1),[[0,0,0],[1,1,0]]);
  const packed=packTiles(new Map([['0/0/0',new Uint8Array([1,2])],['1/1/0',new Uint8Array([3])]]));
  assert.deepEqual([...unpackTile(packed,'1/1/0')],[3]);
  assert.equal(unpackTile(packed,'2/0/0'),null);
});

/** ACROSS 180° (gis-8, the GIS audit, 2026-12-18): an offline tile import for a study area crossing the antimeridian
 *  took the least and greatest longitude and asked for a band round the whole planet. Fiji's islands either side of
 *  180° are the case: two columns of tiles at zoom 4, not sixteen. */
test('a map drawn across 180° asks for the tiles either side of it, not a band round the world',()=>{
  const fiji={nodeId:'m',boundary:{type:'MultiPolygon',coordinates:[
    [[[177.2,-18.3],[178.6,-18.3],[178.6,-17.2],[177.2,-18.3]]],
    [[[-180,-17.0],[-179.8,-17.0],[-179.8,-16.7],[-180,-17.0]]]]}};
  assert.deepEqual(drawnBounds(fiji),[177.2,-18.3,-179.8,-16.7],'the extent crosses 180°: west is greater than east');
  const columns=new Set(tilesIn(drawnBounds(fiji),4,4).map(([,x])=>x));
  assert.deepEqual([...columns].sort((a,b)=>a-b),[0,15],'the column either side of 180° at zoom 4');
  assert.ok(tilesIn([170,-20,180,-10],2,2).every(([z,x])=>x<2**z),'longitude 180 stays inside the tile grid');
  assert.deepEqual(drawnBounds({coordinates:[[-10,1],[10,2]]}),[-10,1,10,2],'an extent near 0° is unchanged');
});
