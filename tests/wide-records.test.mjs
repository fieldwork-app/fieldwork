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

/** PR #14's Copilot review, second round (2026-11-30). */
import {wideRecords} from '../build/data-table.js';
import {tableChart} from '../build/chart-output.js';

test('a column called constructor or toString is a column like any other',()=>{
  const t=wide([['Cave A',29.1,7]],['Longitude','constructor']);
  const r=wideRecords(t);
  assert.equal(r.records.length,1,'one record, not split on an inherited name');
  assert.equal(r.records[0].values.constructor,7);
});

test('Deduplicate refuses a column to compare that the table does not have, instead of dropping it',()=>{
  const sites=wide([['Cave A',40,1952],['Cave A',41,1952]],['bats','year']);
  assert.throws(()=>deduplicateTable(sites,'s','Sites',{blockColumns:['site'],compareColumns:['measure'],nameMatch:'exact',fuzzyThreshold:0.9}),
    /no "measure" column to compare/);
});

test('a wide file with two subject keys is drawn, its points told apart by both',()=>{
  const melted=(county,year,values)=>Object.entries(values).map(([measure,value])=>({key:{county,year,measure},value}));
  const t={kind:'data-table',keys:['county','year','measure'],valueField:'value',missingValueCount:0,
    rows:[...melted('Alpha','2023',{cases:4,tests:40}),...melted('Alpha','2024',{cases:5,tests:41}),
      ...melted('Beta','2023',{cases:7,tests:52}),...melted('Beta','2024',{cases:8,tests:60})],wide:{measureKey:'measure',subjectKeys:['county','year']}};
  t.rowCount=t.rows.length;
  for(const axis of ['county','year']){const r=tableChart(t,axis);assert.deepEqual(r.panels,['cases','tests'],axis);
    assert.equal(r.bins.length,8,axis);}
});

test('a wide chart with an empty cell still says so in its caption',()=>{
  const t=wide([['Cave A',4,null],['Cave B',7,52]],['cases','tests']);
  assert.match(tableChart(t,'site').caption,/1 point with no value, left as gaps/);
});

test('a count on a ragged wide file counts every record, whatever columns it has',()=>{
  const t={kind:'data-table',keys:['county','region','measure'],valueField:'value',missingValueCount:0,
    rows:[{key:{county:'A',region:'North',measure:'total'},value:10},{key:{county:'A',region:'North',measure:'male'},value:4},
      {key:{county:'B',region:'North',measure:'male'},value:6}],wide:{measureKey:'measure',subjectKeys:['county','region']}};
  t.rowCount=3;
  const {table}=groupTable(t,{by:['region'],aggregate:'count'});
  assert.equal(table.rows.find(r=>r.key.region==='North').value,2,'two counties, not one');
});

test('shares within the columns, asked for explicitly, are not asked for twice',()=>{
  const melted=(county,region,values)=>Object.entries(values).map(([measure,value])=>({key:{county,region,measure},value}));
  const t={kind:'data-table',keys:['county','region','measure'],valueField:'value',missingValueCount:0,
    rows:[...melted('Alpha','North',{total:100,male:48}),...melted('Gamma','South',{total:50,male:24})],
    wide:{measureKey:'measure',subjectKeys:['county','region']}};
  t.rowCount=t.rows.length;
  const {table}=groupTable(t,{by:['region','measure'],share:{within:['measure']}});
  const north=table.rows.find(r=>r.key.region==='North'&&r.key.measure==='total'&&r.key.statistic!=='value');
  assert.equal(Math.round(north.value*10)/10,66.7,'100 of 150 within total');
});

/** PR #14's Copilot review, third round (2026-11-30). */
test('a wide chart keeps a column\'s declared codes: their order and their meanings',()=>{
  const melted=(severity,values)=>Object.entries(values).map(([measure,value])=>({key:{severity,measure},value}));
  const t={kind:'data-table',keys:['severity','measure'],valueField:'value',missingValueCount:0,
    rows:[...melted('2',{cases:4}),...melted('1',{cases:9})],wide:{measureKey:'measure',subjectKeys:['severity']}};
  t.rowCount=t.rows.length;
  const r=tableChart(t,'severity',undefined,{severity:{scale:'ordinal',codes:[{value:'1',label:'mild'},{value:'2',label:'severe'}]}});
  assert.deepEqual(r.bins.map(b=>b.label),['1 mild','2 severe']);
});

test('a wide file by date with a second key held constant stays a date axis',()=>{
  const melted=(day,values)=>Object.entries(values).map(([measure,value])=>({key:{day,county:'Alpha',measure},value}));
  const t={kind:'data-table',keys:['day','county','measure'],valueField:'value',missingValueCount:0,
    rows:[...melted('2023-06-05',{visits:12,ozone:61}),...melted('2023-06-06',{visits:9,ozone:55})],
    wide:{measureKey:'measure',subjectKeys:['day','county']}};
  t.rowCount=t.rows.length;
  const r=tableChart(t,'day');
  assert.deepEqual([...new Set(r.bins.map(b=>b.label))],['2023-06-05','2023-06-06']);
  assert.equal(r.temporal,true);
});

/** PR #14's Copilot review, fourth round (2026-11-30). */
import {relateTable} from '../build/relate-table.js';

test('Relate refuses to bring a column under a name the first table\'s file already has as a column',()=>{
  const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
  const file=(rows)=>({kind:'data-table',keys:['county','measure'],valueField:'value',missingValueCount:0,rowCount:rows.length,
    rows,wide:{measureKey:'measure',subjectKeys:['county']}});
  const left=file([...melted('Alpha',{total:100,male:48}),...melted('Beta',{total:200,male:99})]);
  const right=file([...melted('Alpha',{total:7}),...melted('Beta',{total:9})]);
  assert.throws(()=>relateTable(left,right,{on:'county',bring:'total'}),/already has a "total" column/);
  assert.doesNotThrow(()=>relateTable(left,right,{on:'county',bring:'total',bringAs:'total_related'}));
});

test('a wide file with a repeated key is rebuilt in time that grows with its rows, not their square',()=>{
  const rows=[];
  for(let i=0;i<20000;i++)for(const measure of ['a','b'])rows.push({key:{site:'same',measure},value:i});
  const t={keys:['site','measure'],wide:{measureKey:'measure'},rows};
  const started=performance.now(),r=wideRecords(t),took=performance.now()-started;
  assert.equal(r.records.length,20000);
  assert.deepEqual(r.records[19999].values,Object.assign(Object.create(null),{a:19999,b:19999}));
  assert.ok(took<500,`${Math.round(took)} ms for 40,000 rows`);
});

/** PR #14's Copilot review, fifth round (2026-11-30). */
import {selectRows,selectRange} from '../build/select-rows.js';
import {recordsSaid} from '../build/data-table.js';

test('Select rows reads each record\'s own value, though two records share their keys',()=>{
  const t=wide([['Alpha',10],['Alpha',20]],['total']);
  assert.equal(selectRows(t,'total',['20']).table.rows.length,1);
  const r=selectRange(t,'total','15','');
  assert.equal(r.table.rows.length,1);
  assert.deepEqual([r.kept,r.dropped],[1,1]);
});

test('a ragged wide file is said in all its records',()=>{
  const t={kind:'data-table',keys:['county','measure'],valueField:'value',missingValueCount:0,rowCount:3,
    rows:[{key:{county:'A',measure:'total'},value:10},{key:{county:'A',measure:'male'},value:4},{key:{county:'B',measure:'male'},value:6}],
    wide:{measureKey:'measure',subjectKeys:['county']}};
  assert.equal(recordsSaid(t),'2 records');
});

/** PR #14's Copilot review, sixth round (2026-11-30). */
test('Group by totals two records of one county, grouped by the county alone',()=>{
  const t=wide([['Alpha',4,40],['Alpha',5,41]],['cases','tests']);
  const {table}=groupTable(t,{by:['site']});
  assert.deepEqual(table.rows.map(r=>[r.key.measure,r.value]),[['cases',9],['tests',81]]);
  const counted=groupTable(t,{by:['site'],aggregate:'count'}).table;
  assert.equal(counted.rows[0].value,2);
});

test('Group by on a ragged wide file says its records and groups as they are',()=>{
  const t={kind:'data-table',keys:['county','region','measure'],valueField:'value',missingValueCount:0,rowCount:4,
    rows:[{key:{county:'A',region:'North',measure:'total'},value:10},{key:{county:'A',region:'North',measure:'male'},value:4},
      {key:{county:'A',region:'North',measure:'female'},value:6},{key:{county:'B',region:'South',measure:'male'},value:3}],
    wide:{measureKey:'measure',subjectKeys:['county','region']}};
  const r=groupTable(t,{by:['region']});
  assert.deepEqual([r.collapsedFrom,r.groups],[2,2]);
});

/** PR #14's Copilot review, seventh round (2026-11-30): Rate merged two records sharing their keys, and Apply ruleset's
 *  subjects were rebuilt the same way. */
import {wideSubjects} from '../build/authored-application.js';
test('Apply ruleset reads two records sharing their keys as two subjects, each row with its own',()=>{
  const t=wide([['Alpha',10,100],['Alpha',20,100]],['cases','population']);
  const s=wideSubjects(t);
  assert.equal(s.records.length,2);
  assert.deepEqual(s.records.map(r=>r.properties.cases),[10,20]);
  assert.deepEqual(s.rowSubject,[0,0,1,1]);
});
