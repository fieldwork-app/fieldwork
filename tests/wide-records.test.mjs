import test from 'node:test';
import assert from 'node:assert/strict';
import {deduplicateTable} from '../build/deduplicate-table.js';
import {groupTable} from '../build/group-table.js';
import {rowsOf} from '../build/regression.js';
import {tablePoints} from '../build/table-points.js';

/** A WIDE FILE'S RECORDS, PUT BACK TOGETHER WHATEVER THE ORDER OF ITS ROWS, AND NEVER MERGED (PR #14's Copilot review,
 *  2026-11-30). Group C rebuilt records three ways, each assuming the melted rows were in file order and that no two
 *  records share every key. */
const melt=(rows,columns)=>rows.flatMap(([site,...values])=>columns.map((measure,i)=>({key:{site,measure},value:values[i]})));
const wide=(rows,columns,subject=['site'])=>{const t={kind:'data-table',keys:[...subject,'measure'],valueField:'value',missingValueCount:0,
  rows:melt(rows,columns),wide:{measureKey:'measure',subjectKeys:subject}};t.rowCount=t.rows.length;return t;};
const byMeasure=t=>({...t,rows:[...t.rows].sort((a,b)=>a.key.measure<b.key.measure?-1:a.key.measure>b.key.measure?1:0)});

test('[P1] Deduplicate rebuilds records from rows sorted by column, and deletes nothing that is not a repeat',()=>{
  const sites=byMeasure(wide([['Cave A',40,1952],['Cave B',12,1960],['Cave C',7,1971]],['bats','year']));
  const r=deduplicateTable(sites,'s','Sites',{blockColumns:['site'],compareColumns:['bats','year'],nameMatch:'exact',fuzzyThreshold:0.9});
  assert.equal(r.merged,0,'three different caves: nothing removed');
  assert.equal(r.table.rows.length,6);
});

test('[P1] Deduplicate refuses a wide table it cannot read as records, rather than comparing cells',()=>{
  const odd=wide([['Cave A',40,1952]],['bats','year']);odd.rows.push({key:{site:'Cave A',measure:'bats'},value:41});odd.rowCount++;
  const r=deduplicateTable(odd,'s','Sites',{blockColumns:['site'],compareColumns:['bats','year'],nameMatch:'exact',fuzzyThreshold:0.9});
  assert.equal(r.table.rows.length,3,'an incomplete second record is kept, not merged away');
});

test('[P2] two records sharing every key stay two: Point data and Regression',()=>{
  const twins=wide([['Cave A',29.1,-1.5],['Cave A',30.2,-2.25]],['Longitude','Latitude']);
  const points=tablePoints(twins,{x:'Longitude',y:'Latitude'});
  assert.equal(points.points.features.length,2,'two points, not one');
  assert.deepEqual(points.points.features.map(f=>f.geometry.coordinates),[[29.1,-1.5],[30.2,-2.25]]);
  const rows=rowsOf(twins);
  assert.equal(rows.length,2,'two rows fitted, not the last one');
});

test('[P2] shares are taken within each column of a wide file, not across them',()=>{
  const melted=(county,region,values)=>Object.entries(values).map(([measure,value])=>({key:{county,region,measure},value}));
  const t={kind:'data-table',keys:['county','region','measure'],valueField:'value',missingValueCount:0,
    rows:[...melted('Alpha','North',{total:100,male:48,female:52}),...melted('Beta','North',{total:200,male:99,female:101}),
      ...melted('Gamma','South',{total:50,male:24,female:26})],wide:{measureKey:'measure',subjectKeys:['county','region']}};
  t.rowCount=t.rows.length;
  const {table}=groupTable(t,{by:['region'],share:{within:[]}});
  const north=table.rows.find(r=>r.key.region==='North'&&r.key.measure==='total'&&r.key.statistic==='% of all');
  const pct=north?.value;
  assert.equal(Math.round(pct*10)/10,85.7,`North's share of total: 300 of 350, got ${pct}`);
});

test('[P2] Deduplicate on a wide file keeps the input\'s other findings and refreshes repeated keys',()=>{
  const sites=wide([['Cave A',40,1952],['Cave B',12,1960],['Cave A',40,1952]],['bats','year']);
  sites.findings=[{kind:'blank-cell',rows:[2],text:'Row 2 has a blank.'},{kind:'repeated-key',rows:[1,3],text:'Rows 1 and 3 repeat Cave A.'}];
  const r=deduplicateTable(sites,'s','Sites',{blockColumns:['site'],compareColumns:['bats','year'],nameMatch:'exact',fuzzyThreshold:0.9});
  assert.deepEqual(r.removedRows,[3]);
  const kinds=(r.table.findings??[]).map(f=>f.kind);
  assert.ok(kinds.includes('blank-cell'),'an unrelated finding on a surviving record is kept');
  assert.ok(!kinds.includes('repeated-key'),'the resolved repeat is gone');
});
