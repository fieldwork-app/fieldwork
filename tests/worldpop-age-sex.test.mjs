import test from 'node:test';
import assert from 'node:assert/strict';
import {global2FileFor,global2RastersForCountry,worldPopRecordFor} from '../build/worldpop-catalogue.js';

/** WORLDPOP GLOBAL2 R2025A: AGE AND SEX, AND 1 KM (0.212 item 3). The addresses are those WorldPop's own listing gave on
 *  2026-12-02 (hub.worldpop.org/rest/data/pop, aliases G2_CN_POP_R25A_1km, G2_CN_Age_R25A_100m, G2_CN_Age_R25A_1km),
 *  for Botswana, 2025. A downloaded file is recognised by its name and given its own dataset's DOI. */
const BASE='https://data.worldpop.org/GIS/';
test('each kind of Global2 file has the address WorldPop lists',()=>{
  assert.equal(global2FileFor('BWA','2025'),BASE+'Population/Global_2015_2030/R2025A/2025/BWA/v1/100m/constrained/bwa_pop_2025_CN_100m_R2025A_v1.tif');
  assert.equal(global2FileFor('BWA','2025',{what:'total',resolution:'1km'}),BASE+'Population/Global_2015_2030/R2025A/2025/BWA/v1/1km_ua/constrained/bwa_pop_2025_CN_1km_R2025A_UA_v1.tif');
  assert.equal(global2FileFor('BWA','2025',{what:'ageSex',sex:'m',age:'25',resolution:'100m'}),BASE+'AgeSex_structures/Global_2015_2030/R2025A/2025/BWA/v1/100m/constrained/bwa_m_25_2025_CN_100m_R2025A_v1.tif');
  assert.equal(global2FileFor('BWA','2025',{what:'ageSex',sex:'m',age:'25',resolution:'1km'}),BASE+'AgeSex_structures/Global_2015_2030/R2025A/2025/BWA/v1/1km_ua/constrained/bwa_m_25_2025_CN_1km_R2025A_UA_v1.tif');
  assert.equal(global2FileFor('BWA','2025',{what:'ageSex',sex:'f',age:'all',resolution:'100m'}),BASE+'AgeSex_structures/Global_2015_2030/R2025A/2025/BWA/v1/100m/constrained/bwa_T_F_2025_CN_100m_R2025A_v1.tif');
  assert.equal(global2RastersForCountry('BWA',{what:'ageSex',sex:'t',age:'00',resolution:'1km'}).length,16);
});
test('every age and sex at 1 km has a file, all ages by sex only at 100 m',()=>{
  assert.throws(()=>global2FileFor('BWA','2025',{what:'ageSex',sex:'f',age:'all',resolution:'1km'}),/only at 100 m/);
});
test('a downloaded Global2 file is recognised by its name, with its own dataset',()=>{
  const a=worldPopRecordFor('bwa_f_00_2025_CN_100m_R2025A_v1.tif');
  assert.match(a.title,/Botswana population, 2025, females under 1, WorldPop Global2 R2025A, constrained, 100 m/);
  assert.equal(a.identifier,'10.5258/SOTON/WP00841');
  assert.equal(worldPopRecordFor('bwa_pop_2025_CN_1km_R2025A_UA_v1.tif').identifier,'10.5258/SOTON/WP00840');
  assert.equal(worldPopRecordFor('bwa_t_90_2030_CN_1km_R2025A_UA_v1.tif').identifier,'10.5258/SOTON/WP00842');
  assert.match(worldPopRecordFor('bwa_T_M_2025_CN_100m_R2025A_v1.tif').title,/males of all ages/);
  assert.equal(worldPopRecordFor('bwa_pop_2025_CN_100m_R2025A_v1.tif').identifier,'10.5258/SOTON/WP00839');
});
