import test from 'node:test';
import assert from 'node:assert/strict';
import {groupTable} from '../build/group-table.js';

/** TOTAL WITHIN GROUPS ON A WIDE FILE (group C, decided by the practitioner 2026-11-29: "Agree with recommendations
 *  above"). Grouped by its region alone, a melted table of counties with total, male and female added all three into
 *  one number per region: 100+48+52 plus 200+99+101 = 600 for the North, a sum with no meaning. Each column is now
 *  totalled on its own, and a count counts records, not records times columns. */
const melted=(county,region,values)=>Object.entries(values).map(([measure,value])=>({key:{county,region,measure},value}));
const counties={kind:'data-table',keys:['county','region','measure'],valueField:'value',missingValueCount:0,
  rows:[...melted('Alpha','North',{total:100,male:48,female:52}),...melted('Beta','North',{total:200,male:99,female:101}),
    ...melted('Gamma','South',{total:50,male:24,female:26})],
  wide:{measureKey:'measure',subjectKeys:['county','region']}};
counties.rowCount=counties.rows.length;
const cell=(t,region,measure)=>t.rows.find(r=>r.key.region===region&&(measure===undefined||r.key.measure===measure))?.value;

test('grouped by region, each column of a wide file is totalled on its own',()=>{
  const {table}=groupTable(counties,{by:['region']});
  assert.equal(cell(table,'North','total'),300,'North total: 100 + 200, was 600 with male and female added in');
  assert.equal(cell(table,'North','male'),147);
  assert.equal(cell(table,'North','female'),153);
  assert.equal(cell(table,'South','total'),50);
  assert.deepEqual(table.keys,['region','measure'],'kept wide: one row per region, a column per measure');
  assert.ok(table.wide,'the result is still read wide');
  const result=groupTable(counties,{by:['region']});
  assert.equal(result.collapsedFrom,3,'three records, not nine melted rows');
  assert.equal(result.groups,2,'two regions');
  assert.equal(result.eachColumn,3);
});
test('a count on a wide file counts records, not records times columns',()=>{
  const {table}=groupTable(counties,{by:['region'],aggregate:'count'});
  assert.equal(cell(table,'North'),2,'two counties, was 6');
  assert.equal(cell(table,'South'),1,'one county, was 3');
});
test('a table read long is grouped as before',()=>{
  const long={kind:'data-table',keys:['county','region'],valueField:'cases',missingValueCount:0,rowCount:3,
    rows:[{key:{county:'Alpha',region:'North'},value:5},{key:{county:'Beta',region:'North'},value:7},{key:{county:'Gamma',region:'South'},value:2}]};
  assert.equal(cell(groupTable(long,{by:['region']}).table,'North'),12);
});
