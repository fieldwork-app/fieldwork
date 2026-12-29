import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** RIVER AREAS FOR EVERY LEVEL THEY WERE BUILT FOR (TODO item 42, the practitioner, 2026-12-28: "Yes" to Geofabrik's
 *  DR Congo, South Korea and Sudeste extracts). The boundaries repository holds OpenStreetMap's river areas for these
 *  levels at the pinned commit, so a layer of their units leaves rivers out of land_km2. Brazil's are Sudeste's alone:
 *  the pinned list says so, and a unit it does not hold gets no land figure (tests/land-area-per-unit.test.mjs). */
const catalogue=JSON.parse(readFileSync(new URL('../examples/boundaries/catalogue.json',import.meta.url),'utf8'));
const level=(iso,adm)=>catalogue.levels.find(l=>l.iso===iso&&l.adm===adm);

test('every level built with river areas has them pinned',()=>{
  for(const [iso,adm] of [['RWA','ADM1'],['RWA','ADM2'],['SLE','ADM0'],['COD','ADM1'],['COD','ADM2'],['KOR','ADM1'],['BRA','ADM1'],['BRA','ADM2']]){
    const rivers=level(iso,adm)?.rivers?.[0];
    assert.ok(rivers,`${iso} ${adm} has no river areas pinned`);
    for(const f of ['provenance','units','rivers'])assert.match(rivers[f].sha256,/^[0-9a-f]{64}$/,`${iso} ${adm} ${f}`);
  }
});

test('a river list of part of a country says so in the receipt, so a unit with no land figure is explained',async()=>{
  const {riverAreaWords}=await import('../build/held-water.js');
  const covers="Only Geofabrik's sudeste region: the units of BRA/ADM1 named Espirito Santo, Minas Gerais, Rio de Jeneiro, Sao Paulo, and of a finer level those whose interior point lies in them. The other units of the country are not listed.";
  const said=riverAreaWords('BRA/ADM2/water/osm-riverbanks/units.csv','osm-riverbanks',{source:{name:"OpenStreetMap, through Geofabrik's free shapefiles",extract:'2026-12-27'},
    licence:{stated:'Open Data Commons Open Database License 1.0 (ODbL 1.0)',attribution:'© OpenStreetMap contributors'},covers});
  assert.ok(said.includes(covers),said);
  assert.match(said,/A unit the list does not hold has no land_km2\./);
  const whole=riverAreaWords('RWA/ADM1/water/osm-riverbanks/units.csv','osm-riverbanks',{source:{name:'OpenStreetMap'}});
  assert.doesNotMatch(whole,/does not hold/);
  assert.match(BRA_ADM2().rivers[0].provenance.path,/BRA\/ADM2\/water\/osm-riverbanks\/provenance\.json/);
});
const BRA_ADM2=()=>level('BRA','ADM2');
