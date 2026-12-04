import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

/** THE WORLD'S COUNTRIES FOR A WORLD MAP (the practitioner, 2026-12-04: "For the whole world boundaries, can we just use
 *  natural earth?", then, of experiment 52's rule, "Narrow it"). Natural Earth's 1:50m countries, held as
 *  ALL/ADM0-natural-earth-50m; drawn and joined by code on a world map, and refused to any step that measures. Served
 *  from the boundaries checkout beside this repository, as boundaries-world.test.mjs is. */
const repo=new URL('../../boundaries/',import.meta.url);
const held={skip:existsSync(new URL('ALL/ADM0-natural-earth-50m/',repo))?false:'digital-twin-ph/boundaries is not checked out beside this repository.'};
globalThis.fetch=async url=>new Response(readFileSync(new URL(String(url).split(/boundaries\/[0-9a-f]{40}\//)[1],repo)),{status:200});
const {resolveCountry,countryName,readUnits,WORLD_MAP_CHOICE}=await import('../build/boundary-source.js');
const {heldWorldMap}=await import('../build/boundaries-held.js');
const {executeWorkflow,validateWorkflow,cartographicAbove}=await import('../build/core.js');

test('the picker resolves "The world\'s countries, for a world map" and names it',()=>{
  assert.equal(resolveCountry("The world's countries, for a world map"),WORLD_MAP_CHOICE.iso);
  assert.equal(resolveCountry("The world's countries"),'ALL');
  assert.equal(countryName(WORLD_MAP_CHOICE.iso),"The world's countries, for a world map");
});

test('248 countries, named and coded by Natural Earth\'s own fields, drawn for a map at 1:50m',held,async()=>{
  const {level,shapes}=await heldWorldMap(()=>{});
  const units=readUnits(level,JSON.parse(shapes));
  assert.equal(units.length,248);
  assert.deepEqual(level.cartographic,{scale:'1:50m'});
  assert.match(level.source,/never for measuring/);
  const by=name=>units.find(u=>u.name===name);
  // ISO_A3_EH, not ISO_A3 (-99 for France and Norway); -99 is no code.
  assert.equal(by('France').code,'FRA');assert.equal(by('Norway').code,'NOR');assert.equal(by('Singapore').code,'SGP');
  assert.equal(by('Somaliland').code,undefined);
  assert.equal(new Set(units.map(u=>u.id)).size,248);
});

/** NATURAL EARTH WITH CHANGES (the practitioner, 2026-12-04: "Let's go with natural earth with mods"): France's overseas
 *  departments as units of their own, Gibraltar from geoBoundaries, and Kosovo's code declared on the level, so that every
 *  country the open-access example's authors name has an outline to join to. */
test('France\'s overseas departments, Gibraltar and Kosovo each have a unit and a code',held,async()=>{
  const {level,shapes}=await heldWorldMap(()=>{});
  const units=readUnits(level,JSON.parse(shapes));
  const code=name=>units.find(u=>u.name===name)?.code;
  assert.deepEqual(['French Guiana','Guadeloupe','Martinique','Mayotte','Réunion','Gibraltar','Kosovo'].map(code),
    ['GUF','GLP','MTQ','MYT','REU','GIB','XKX']);
  // France keeps mainland France, Corsica and its Atlantic islands, and nothing west of -5° or south of 41°.
  const france=units.find(u=>u.code==='FRA').geometry.coordinates.flat(2);
  assert.ok(france.every(([x,y])=>x>-5&&y>41),'France holds none of its overseas departments');
});

test('Kosovo\'s two-letter code is XK, the code OpenAlex gives it, for XKX, geoBoundaries\'',()=>{
  const table=JSON.parse(readFileSync(new URL('../ontology/country-names.json',import.meta.url),'utf8'));
  assert.equal(table.countries.find(c=>c.iso3==='XKX')?.iso2,'XK');
});

const square=[[[0,0],[1,0],[1,1],[0,1],[0,0]]];
const area={id:'world',type:'study_area',x:0,y:0,params:{source:'drawn',label:'World map',selectionMode:'polygon',
  geometry:{type:'Polygon',coordinates:square},
  boundary:{boundaryID:'ALL/ADM0-natural-earth-50m',unitID:'X',unitName:'X',source:'Natural Earth',licence:'Public domain',licenceSource:'',
    yearRepresented:'',canonical:'Country',retrievedFrom:'',retrievedAt:'2026-12-04T00:00:00Z',vertices:4,publishedHash:'x',cartographic:{scale:'1:50m'}}}};

test('a step that measures refuses outlines drawn for a map, and says which and why',async()=>{
  const w={schema:'fieldwork/workflow/1',name:'t',nodes:[area,{id:'m',type:'measure_area',x:0,y:0,params:{unit:'km2'}}],
    edges:[{id:'e',from:'world',to:'m',port:'area'}]};
  await assert.rejects(executeWorkflow(validateWorkflow(w),async()=>[{subject:'urn:fieldwork:area:world',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}],()=>{}),
    /The study area "World map" holds outlines drawn for a map at 1:50m, which are never measured from/);
});

test('outlines drawn for a map are traced through a join, and not from a geoBoundaries area',()=>{
  const join={id:'j',type:'join_table_to_area',x:0,y:0,params:{}},clip={id:'c',type:'clip_points_to_area',x:0,y:0,params:{}};
  const w={nodes:[area,join,clip],edges:[{id:'a',from:'world',to:'j',port:'area'},{id:'b',from:'j',to:'c',port:'area'}]};
  assert.equal(cartographicAbove(w,'c')?.scale,'1:50m');
  const plain={...area,params:{...area.params,boundary:{...area.params.boundary,cartographic:undefined}}};
  assert.equal(cartographicAbove({nodes:[plain,join,clip],edges:w.edges},'c'),undefined);
});
