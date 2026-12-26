import test from 'node:test';
import assert from 'node:assert/strict';
import {combinedArea} from '../build/combined-area.js';
import {metric} from '../build/catchments.js';

/** DISSOLVE BY A COLUMN (gis-5, 2026-12-26; the practitioner chose Combined area to carry it): Combine by a column gives
 *  one polygon per value, each with how many parts it holds and the sums of the number columns chosen. Made up: four
 *  health areas in two zones, 100 m squares in UTM 30N. */
const m=metric(30,'north');
const square=(x,y,props)=>{const o=m.forward([-0.14,51.51]);
  const ring=[[0,0],[100,0],[100,100],[0,100],[0,0]].map(([a,b])=>m.inverse([o[0]+x+a,o[1]+y+b]));
  return {id:props.area,siteId:props.area,name:props.area,properties:props,geometry:{type:'Polygon',coordinates:[ring]}};};
const layer=()=>({features:[
  square(0,0,{area:'A1',zone:'North',population:1200,households:300}),
  square(100,0,{area:'A2',zone:'North',population:800,households:'210'}),
  square(5000,0,{area:'A3',zone:'North',population:500,households:null}),
  square(0,1000,{area:'B1',zone:'South',population:2000,households:400}),
  square(0,3000,{area:'C1',population:50,households:10}),
],sites:[],method:'test',crs:'EPSG:32630',notes:[]});
const node=p=>({id:'u',type:'summarize_combined_area',x:0,y:0,params:{label:'Zones',zone:30,hemisphere:'north',...p}});

test('one polygon per value, each with its parts and the sums of the columns chosen',()=>{
  const {value,receipt}=combinedArea(layer(),node({groupBy:'zone',sum:['population','households']}),'r','src');
  const by=Object.fromEntries(value.features.map(f=>[String(f.properties.zone),f]));
  assert.deepEqual(Object.keys(by).sort(),['North','South','null']);
  assert.equal(by.North.properties.parts,3);
  assert.equal(by.North.properties.population,2500);
  // A NUMBER WRITTEN AS TEXT IS A NUMBER; an empty one adds nothing, and is counted.
  assert.equal(by.North.properties.households,510);
  assert.equal(by.South.properties.parts,1);
  assert.equal(by.South.properties.population,2000);
  // Two touching squares are one piece; the third, 5 km off, is a second.
  assert.equal(by.North.geometry.type,'MultiPolygon');
  assert.equal(by.North.geometry.coordinates.length,2);
  assert.ok(Math.abs(by.North.areaSquareMetres-30000)<1,`${by.North.areaSquareMetres}`);
  // THE PART WITH NO ZONE IS NOT DROPPED: it is a polygon of its own, its zone empty, and said.
  assert.equal(by.null.properties.zone,null);
  assert.equal(by.null.properties.parts,1);
  assert.match(value.notes.join(' '),/1 polygon has no zone/);
  assert.match(value.notes.join(' '),/1 households value is empty/);
  assert.match(receipt.facts,/fw:groupedBy "zone"/);
  assert.match(receipt.facts,/fw:groupCount 3/);
  assert.match(receipt.facts,/fw:summedColumn "population", "households"/);
});

test('a column the layer lacks, or one whose values are not numbers, is refused by name',()=>{
  assert.throws(()=>combinedArea(layer(),node({groupBy:'district'}),'r','src'),/"district" is not a column of the polygons/);
  assert.throws(()=>combinedArea(layer(),node({groupBy:'zone',sum:['area']}),'r','src'),/"area" holds no numbers/);
  assert.throws(()=>combinedArea(layer(),node({groupBy:'zone',sum:['zone']}),'r','src'),/"zone" is the column combined by/);
  assert.throws(()=>combinedArea(layer(),node({groupBy:'zone',sum:['rooms']}),'r','src'),/"rooms" is not a column of the polygons/);
  // A TEXT VALUE AMONG NUMBERS IS LEFT OUT AND COUNTED, never a refusal of the run.
  const odd=layer();odd.features[0].properties.population='n/a';
  const {value}=combinedArea(odd,node({groupBy:'zone',sum:['population']}),'r','src');
  assert.equal(value.features.find(f=>f.properties.zone==='North').properties.population,1300);
  assert.match(value.notes.join(' '),/1 population value is not a number \(n\/a\)/);
});

test('without a column it combines everything into one, as before',()=>{
  const {value}=combinedArea(layer(),node({}),'r','src');
  assert.equal(value.features.length,1);
  assert.equal(value.features[0].id,'combined');
});
