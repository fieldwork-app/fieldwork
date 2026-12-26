import test from 'node:test';
import assert from 'node:assert/strict';
import {unitAreasFrom,unitAreaColumns,unitRiversFrom} from '../build/held-water.js';
import {computeRate,fromPoints,rateTable} from '../build/rate.js';
import {nodeInputs} from '../build/core.js';

/** LAND AREA PER UNIT, FOR RATES PER KM² (TODO item 42: *"the same list gives land area for rates per km²"*; the
 *  practitioner, 2026-12-26, chose per unit, then Rate). A level's held `units.csv` gives each unit's area and the km² of
 *  lakes in it; a layer of its units carries them, with land_km2 the unit less its lakes, and Rate with a denominator
 *  reads a polygon layer's rows and divides by km². Made-up rows, in the file's own form. */
const none={rivers:null,river_km2:null,river_km2_not_lake:null};
const csv='shapeID,shapeName,lakes,lake_km2,unit_km2,lake_share\n'
  +'A1,Lakeside,3,120.5,1000.25,0.12047\nB2,Upland,0,0,400,0\nC3,Shore,1,10,90,0.11111\n';

test('the held list is read as published, and land is the unit less its lakes',()=>{
  const areas=unitAreasFrom(csv);
  assert.deepEqual(areas.get('A1'),{lakes:3,lake_km2:120.5,unit_km2:1000.25,lake_share:0.12047});
  assert.deepEqual(unitAreaColumns(['A1'],areas),{lakes:3,lake_km2:120.5,unit_km2:1000.25,lake_share:0.12047,...none,land_km2:879.75});
  assert.deepEqual(unitAreaColumns(['B2'],areas),{lakes:0,lake_km2:0,unit_km2:400,lake_share:0,...none,land_km2:400});
});

test('units merged into one feature add their areas, and the lake count is left empty',()=>{
  const areas=unitAreasFrom(csv);
  assert.deepEqual(unitAreaColumns(['A1','C3'],areas),{lakes:null,lake_km2:130.5,unit_km2:1090.25,lake_share:0.1197,...none,land_km2:959.75});
});

test('a unit the list does not hold gets empty columns, never a guess',()=>{
  const areas=unitAreasFrom(csv);
  assert.deepEqual(unitAreaColumns(['Z9'],areas),{lakes:null,lake_km2:null,unit_km2:null,lake_share:null,...none,land_km2:null});
  assert.deepEqual(unitAreaColumns(['A1','Z9'],areas).land_km2,null);
});

test('a list with a column missing, or a value that is not a number, is refused by name',()=>{
  assert.throws(()=>unitAreasFrom('shapeID,lakes,lake_km2,unit_km2\nA,1,2,3\n'),/has no lake_share column/);
  assert.throws(()=>unitAreasFrom('shapeID,shapeName,lakes,lake_km2,unit_km2,lake_share\nA,x,1,,3,0\n'),/lake_km2 of A is not a number/);
});

/** RIVER AREAS LEFT OUT OF LAND TOO (TODO item 42): where the level is also held with OpenStreetMap's river areas, its
 *  `units.csv` there gives the km² of river in each unit not already lake, and land is the unit less both. */
const rivers='shapeID,shapeName,rivers,river_km2,river_km2_not_lake,unit_km2,river_share\n'
  +'A1,Lakeside,4,2.5,2.25,1000.25,0.0025\nB2,Upland,0,0,0,400,0\nC3,Shore,1,0.5,0.5,90,0.00556\n';

test('without a river list, land is the unit less its lakes and the river columns are empty',()=>{
  assert.deepEqual(unitAreaColumns(['A1'],unitAreasFrom(csv)),{lakes:3,lake_km2:120.5,unit_km2:1000.25,lake_share:0.12047,...none,land_km2:879.75});
});

test('with a river list, land is the unit less its lakes and its river not already lake',()=>{
  const areas=unitAreasFrom(csv),r=unitRiversFrom(rivers);
  assert.deepEqual(r.get('A1'),{rivers:4,river_km2:2.5,river_km2_not_lake:2.25});
  assert.deepEqual(unitAreaColumns(['A1'],areas,r),{lakes:3,lake_km2:120.5,unit_km2:1000.25,lake_share:0.12047,
    rivers:4,river_km2:2.5,river_km2_not_lake:2.25,land_km2:877.5});
  assert.deepEqual(unitAreaColumns(['A1','C3'],areas,r),{lakes:null,lake_km2:130.5,unit_km2:1090.25,lake_share:0.1197,
    rivers:null,river_km2:3,river_km2_not_lake:2.75,land_km2:957});
});

test('a unit the river list does not hold has no land, never land with its rivers left in',()=>{
  const r=unitRiversFrom('shapeID,shapeName,rivers,river_km2,river_km2_not_lake,unit_km2,river_share\nB2,Upland,0,0,0,400,0\n');
  assert.deepEqual(unitAreaColumns(['A1'],unitAreasFrom(csv),r).land_km2,null);
  assert.throws(()=>unitRiversFrom('shapeID,rivers,river_km2\nA,1,2\n'),/has no river_km2_not_lake column/);
});

const polygons={features:[
  {id:'A1',name:'Lakeside',geometry:null,properties:{name:'Lakeside',cases:44,land_km2:879.75}},
  {id:'B2',name:'Upland',geometry:null,properties:{name:'Upland',cases:8,land_km2:400}}]};
const per=(extra={})=>({numeratorField:'cases',denominatorField:'land_km2',groupBy:'name',denominatorUnit:'km²',rateKind:'ratio',
  multiplier:1,minimumDenominator:0,numeratorPeriod:'2026',denominatorVintage:'boundaries list',...extra});

test('Rate reads a polygon layer one row per polygon, and divides by km²',()=>{
  const r=computeRate(fromPoints(polygons),per());
  const table=rateTable(r);
  assert.equal(table.valueField,'per 1 km²');
  assert.deepEqual(table.rows.map(x=>[x.key.name,+x.value.toFixed(5)]),[['Lakeside',0.05001],['Upland',0.02]]);
  assert.equal(rateTable(computeRate(fromPoints(polygons),per({multiplier:100}))).valueField,'per 100 km²');
});

test('a count per km² is a ratio: as a proportion it is refused',()=>{
  assert.throws(()=>computeRate(fromPoints(polygons),per({rateKind:'proportion'})),/per km² is a ratio/);
});

test('with polygons as its source, Rate takes a polygon layer on records',()=>{
  assert.deepEqual(nodeInputs({id:'r',type:'rate',params:{source:'polygons'}}),[['records','polygons'],['reference','table']]);
  assert.deepEqual(nodeInputs({id:'r',type:'rate',params:{}}),[['records','points'],['reference','table']]);
});
