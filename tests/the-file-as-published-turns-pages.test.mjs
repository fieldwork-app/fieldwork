import test from 'node:test';
import assert from 'node:assert/strict';
import {beforeMarkup,BEFORE_PAGE_ROWS,BEFORE_PAGE_COLUMNS} from '../build/data-table-ui.js';

/** THE FILE AS PUBLISHED, A PAGE AT A TIME (the practitioner, 2026-12-25: 40 rows by 40 columns). Tabular data's Before drew
 *  1,000 rows of every column: the Sri Lanka leptospirosis file's 230 columns were 808,619 elements, and Keep these took
 *  over 15 s on WebKit. The key columns stand on every page, so a row is always known by what identifies it. */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const headers=['id','site',...Array.from({length:98},(_,i)=>`v${i+1}`)];
const rows=Array.from({length:95},(_,r)=>headers.map((h,c)=>`${h}r${r+1}c${c}`));
const role=h=>h==='id'||h==='site'?'key':h==='v99'?'untaken':'value';
const cells=html=>[...html.matchAll(/<td class="role-[a-z]+">([^<]*)<\/td>/g)].map(m=>m[1]);
const heads=html=>[...html.matchAll(/<th scope="col" class="role-[a-z]+">([^<]*)</g)].map(m=>m[1]);

test('the decided page is 40 rows by 40 columns',()=>{
  assert.equal(BEFORE_PAGE_ROWS,40);assert.equal(BEFORE_PAGE_COLUMNS,40);
});

test('a page holds 40 rows, the key columns and 40 of the rest, in the file\'s order',()=>{
  const html=beforeMarkup(headers,rows,role,esc,{rowPage:0,columnPage:0});
  assert.deepEqual(heads(html),['id','site',...Array.from({length:40},(_,i)=>`v${i+1}`)]);
  assert.equal(cells(html).length,40*42);
  assert.equal(cells(html)[0],'idr1c0');
  assert.match(html,/Rows 1 to 40 of 95/);assert.match(html,/Columns 1 to 40 of 98, beside the 2 key columns/);
});

test('the last pages hold what is left, the keys still first',()=>{
  const html=beforeMarkup(headers,rows,role,esc,{rowPage:2,columnPage:2});
  assert.deepEqual(heads(html),['id','site',...Array.from({length:18},(_,i)=>`v${i+81}`)]);
  assert.equal(cells(html).length,15*20);
  assert.equal(cells(html)[0],'idr81c0');assert.equal(cells(html)[2],'v81r81c82');
  assert.match(html,/Rows 81 to 95 of 95/);assert.match(html,/Columns 81 to 98 of 98/);
  assert.match(html,/data-before-rows="1"[^>]*>Previous rows/);assert.match(html,/disabled[^>]*>Next rows/);
});

test('a page past the end is the last page, as a column list that shrank leaves it',()=>{
  assert.equal(beforeMarkup(headers,rows,role,esc,{rowPage:9,columnPage:9}),beforeMarkup(headers,rows,role,esc,{rowPage:2,columnPage:2}));
});

test('a small file is drawn whole, with no pager',()=>{
  const html=beforeMarkup(['a','b'],[['1','2'],['3','4']],()=>'value',esc,{rowPage:0,columnPage:0});
  assert.equal(cells(html).length,4);
  assert.doesNotMatch(html,/data-before-(rows|columns)/);
});

test('every column is a key: the columns are not paged away',()=>{
  const all=Array.from({length:50},(_,i)=>`k${i}`);
  const html=beforeMarkup(all,[all],()=>'key',esc,{rowPage:0,columnPage:0});
  assert.equal(heads(html).length,50);
});
