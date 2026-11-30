import test from 'node:test';
import assert from 'node:assert/strict';
import {tablePoints} from '../build/table-points.js';

/** POINT DATA FROM A WIDE FILE (group C, decided 2026-11-29). The bat database's Latitude and Longitude were taken as
 *  value columns, so they could not be chosen as coordinates (the practitioner, 2026-11-23: "Latitude and Longitude does
 *  not show up on the point table so it cannot be picked"), and a point was made per melted row. Each record is now one
 *  point, its coordinates read from the file's own columns, every column a property. */
const melted=(site,values)=>Object.entries(values).map(([measure,value])=>({key:{site,measure},value}));
const sites={keys:['site','measure'],valueField:'value',wide:{measureKey:'measure'},
  rows:[...melted('Cave A',{Longitude:29.1,Latitude:-1.5,Year:1952}),...melted('Cave B',{Longitude:30.2,Latitude:-2.25,Year:1960})]};

test('a wide file\'s coordinate columns place one point per record',()=>{
  const r=tablePoints(sites,{x:'Longitude',y:'Latitude',name:'site'});
  assert.equal(r.points.features.length,2,'two records, not six melted rows');
  const a=r.points.features.find(f=>f.properties.name==='Cave A');
  assert.deepEqual(a.geometry.coordinates,[29.1,-1.5]);
  assert.equal(String(a.properties.Year),'1952');
  assert.ok(!('measure' in a.properties)&&!('value' in a.properties),'no melted columns on the point');
});
