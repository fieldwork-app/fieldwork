import test from 'node:test';
import assert from 'node:assert/strict';
import {joinTableToAreas} from '../build/area-join.js';
import {readUnits} from '../build/boundary-source.js';

/** COUNTRIES BY THEIR CODES (0.210, the open-access example's map, experiment 234). OpenAlex names an institution's country
 *  by ISO 3166-1 alpha-2 ("KE"); geoBoundaries names a country by alpha-3 in shapeISO ("KEN"), and its shapeID is opaque
 *  and its shapeName may be the long form ("Republic of Sierra Leone"). A unit carries its shapeISO as `code`, and a
 *  column of either code is matched to it. */
const table=(keys)=>({kind:'data-table',keys:['country'],valueField:'works',rows:keys.map(([k,v])=>({key:{country:k},value:v})),rowCount:keys.length});
const world=[{id:'89611731B11651679765342',name:'Republic of Sierra Leone',code:'SLE'},{id:'x2',name:'Kenya',code:'KEN'},
  {id:'x3',name:'Brazil',code:'BRA'}];

test('a column of alpha-2 codes is matched to each country by its alpha-3 code',()=>{
  const j=joinTableToAreas(world,table([['SL',4],['KE',9],['BR',2]]),{keyField:'country',normalisation:'exact'});
  assert.equal(j.declared.matchedOn,'code');
  assert.deepEqual(j.parts.map(p=>p.value),[4,9,2]);
  assert.equal(j.counts.unmatchedRows,0);
});
test('a column of alpha-3 codes is matched as well',()=>{
  const j=joinTableToAreas(world,table([['SLE',4],['KEN',9]]),{keyField:'country',normalisation:'exact'});
  assert.equal(j.declared.matchedOn,'code');
  assert.deepEqual(j.parts.map(p=>p.value),[4,9,null]);
});
test('a code no country carries is said, as any unmatched key',()=>{
  const j=joinTableToAreas(world,table([['KE',9],['XK',1]]),{keyField:'country',normalisation:'exact'});
  assert.ok(j.diagnostics.some(d=>d.code==='unmatched-data-key'&&d.subject==='XK'),JSON.stringify(j.diagnostics));
});
test('a unit read from geoBoundaries carries its shapeISO as its code',()=>{
  const level={iso:'SLE',level:'ADM0',boundaryID:'SLE-ADM0-1'};
  const [unit]=readUnits(level,{features:[{properties:{shapeName:'Republic of Sierra Leone',shapeISO:'SLE',shapeID:'s1'},
    geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]}}]});
  assert.equal(unit.code,'SLE');
});
test('with no column chosen, the column of country codes is the one proposed',async()=>{
  const {keyColumnForRun}=await import('../build/area-join.js');
  const t={kind:'data-table',keys:['label','country'],valueField:'works',rowCount:2,
    rows:[{key:{label:'a',country:'KE'},value:1},{key:{label:'b',country:'SL'},value:2}]};
  assert.equal(keyColumnForRun(t,world,'exact'),'country');
});
test('a country of many islands is one unit: counted once and named once when unmatched, its polygons said beside',()=>{
  // Fiji is many polygons, one country (as geoBoundaries publishes it); Kenya one.
  const parts=[{id:'k',name:'Kenya',code:'KEN'},...Array.from({length:5},()=>({id:'f',name:'Fiji',code:'FJI'})),{id:'b',name:'Brazil',code:'BRA'}];
  const j=joinTableToAreas(parts,table([['KE',9],['BR',2]]),{keyField:'country',normalisation:'exact'});
  assert.deepEqual([j.counts.units,j.counts.matchedUnits],[3,2]);
  assert.equal(j.diagnostics.filter(d=>d.code==='unmatched-boundary').length,1,'Fiji named once');
});
test('the settings sentence says a part is found by its name, ID or ISO code, not by its name only',async()=>{
  const {joinSentence}=await import('../build/area-join-ui.js');
  const said=joinSentence({keyField:'country',normalisation:'exact'},'Works in each country',"The world's countries");
  assert.match(said,/name, ID or ISO code/,said);
  assert.doesNotMatch(said,/exactly as the part’s name/,said);
});
