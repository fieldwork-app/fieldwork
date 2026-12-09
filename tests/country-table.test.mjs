import test from 'node:test';
import assert from 'node:assert/strict';
import {countryTableRows,countryTableCsv} from '../build/country-table.js';

/** THE WORLD'S COUNTRIES AS A TABLE (2026-12-08): one row per name a source gives a country, with both ISO codes. */
test('a country named two ways has two rows; names differing only in capitals are one',()=>{
  const rows=countryTableRows();
  assert.deepEqual(rows.filter(r=>r.iso3==='CIV').map(r=>r.name).sort(),["Côte d'Ivoire",'Ivory Coast']);
  assert.deepEqual(rows.filter(r=>r.iso3==='SWZ'),[{name:'Eswatini',iso3:'SWZ',iso2:'SZ',named_by:'geoBoundaries, Natural Earth, UN M49'}]);
  assert.ok(new Set(rows.map(r=>r.iso3)).size>=250);
  assert.equal(rows.filter(r=>r.name==='Burma').length,0,'a former name no source gives is not invented');
});

test('the CSV quotes a name holding a comma',()=>{
  const csv=countryTableCsv();
  assert.match(csv,/^name,iso3,iso2,named_by\n/);
  assert.ok(csv.split('\n').every(line=>!line||line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).length===4));
});

test('no name is given to two countries, so relating a name finds one code (Kosovo was KOS and XKX)',()=>{
  const by=new Map();
  for(const r of countryTableRows()){const k=r.name.normalize('NFKC').toLowerCase();by.set(k,[...(by.get(k)??[]),r.iso3]);}
  assert.deepEqual([...by].filter(([,codes])=>codes.length>1),[]);
  assert.deepEqual(countryTableRows().filter(r=>r.name==='Kosovo'),[{name:'Kosovo',iso3:'XKX',iso2:'XK',named_by:'geoBoundaries, Natural Earth'}]);
});
