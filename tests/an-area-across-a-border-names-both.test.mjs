import test from 'node:test';
import assert from 'node:assert/strict';
import {countriesOfArea} from '../build/area-countries.js';
import {studyAreaN3} from '../build/study-area.js';

/* An area across a border (0.215) holds units of two countries' levels: it states both countries, and its receipt
 * cites each level's source, licence and file. */
const square=(x,y)=>[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]];
const level=(iso,licence)=>({boundaryID:`${iso}-ADM1-1`,source:`${iso} source`,licence,licenceSource:'https://example.invalid/terms',
  yearRepresented:'2020',canonical:'province',retrievedFrom:`https://example.invalid/${iso}.geojson`,retrievedAt:'2026-12-04T00:00:00Z'});
const geometry={type:'MultiPolygon',coordinates:[square(29,2),square(31,4)]};
const levels=[level('COD','CC BY 3.0 IGO'),level('SSD','ODbL 1.0')];
const boundary={...levels[0],source:'COD source; SSD source',licence:'CC BY 3.0 IGO; ODbL 1.0',unitID:'COD-IT SSD-CE',unitName:'Ituri, Central Equatoria',
  units:[{id:'COD-IT',name:'Ituri',level:0},{id:'SSD-CE',name:'Central Equatoria',level:1}],levels,vertices:8};

test('an area of two countries\' units states both countries', ()=>{
  assert.deepEqual(countriesOfArea({boundary}),['COD','SSD']);
});

test('its receipt cites each level it was taken from', ()=>{
  const n3=studyAreaN3({id:'area',params:{source:'drawn',label:'Juba to Ituri',selectionMode:'polygon',geometry,boundary}}).facts;
  for(const iso of ['COD','SSD']){
    assert.match(n3,new RegExp(`dcterms:source[^;]*"${iso} source"`),`${iso}'s source`);
    assert.ok(n3.includes(`<https://example.invalid/${iso}.geojson>`),`${iso}'s file`);
  }
  assert.match(n3,/dcterms:license[^;]*"CC BY 3.0 IGO"[^;]*"ODbL 1.0"/);
});
