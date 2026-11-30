import test from 'node:test';
import assert from 'node:assert/strict';
import {deduplicateTable} from '../build/deduplicate-table.js';

/** DEDUPLICATE A WIDE FILE (group C, decided 2026-11-29). A melted table is one row per record per column, so blocking on
 *  the record's key put each record's own columns together as candidates, and the file's columns could not be compared.
 *  Records are compared whole: the file's rows, its columns by name. */
const melted=(site,values)=>Object.entries(values).map(([measure,value])=>({key:{site,measure},value}));
const sites={kind:'data-table',keys:['site','measure'],valueField:'value',missingValueCount:0,
  rows:[...melted('Cave A',{bats:40,year:1952}),...melted('Cave B',{bats:12,year:1960}),...melted('Cave A',{bats:40,year:1952})],
  wide:{measureKey:'measure',subjectKeys:['site']}};
sites.rowCount=sites.rows.length;
const params={blockColumns:['site'],compareColumns:['bats','year'],nameMatch:'exact',fuzzyThreshold:0.9};

test('records are compared whole: the third repeats the first, and is dropped with all its columns',()=>{
  const r=deduplicateTable(sites,'s','Sites',params);
  assert.equal(r.compared,1,'one pair of records shares a site, not every pair of melted rows');
  assert.equal(r.matched,1);
  assert.deepEqual(r.removedRows,[3],'the file\'s third row');
  assert.equal(r.table.rows.length,4,'two records left, each with its two columns');
  assert.ok(r.table.wide,'still read wide');
});
