import test from 'node:test';
import assert from 'node:assert/strict';
import {joinTableToAreas} from '../build/area-join.js';

/** JOIN TABLE TO AREA ON A WIDE FILE (group C, decided 2026-11-29). A melted table holds each county three times, once
 *  per column, so the join kept whichever stored row came first and called the rest "more than one row" for every
 *  county. The column mapped is now chosen, the file's first by default, and the rows of the others are not repeats. */
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const counties={kind:'data-table',keys:['county','measure'],valueField:'value',missingValueCount:0,
  rows:[...melted('Alpha',{total:100,male:48,female:52}),...melted('Beta',{total:200,male:99,female:101})],
  wide:{measureKey:'measure',subjectKeys:['county']}};
counties.rowCount=counties.rows.length;
const units=[{id:'1',name:'Alpha'},{id:'2',name:'Beta'}];
const valueOf=(r,name)=>r.parts.find(p=>p.name===name)?.value;

test('the column to map is chosen, and the others are not repeats',()=>{
  const r=joinTableToAreas(units,counties,{keyField:'county',valueColumn:'male'});
  assert.equal(valueOf(r,'Alpha'),48);assert.equal(valueOf(r,'Beta'),99);
  assert.equal(r.diagnostics.filter(d=>d.code==='multiple-data-rows').length,0,'no county is a repeat');
  assert.equal(r.declared.valueField,'male','the value is named after the column mapped');
});
test('with none chosen, the file\'s first column is mapped, and said to be',()=>{
  const r=joinTableToAreas(units,counties,{keyField:'county'});
  assert.equal(valueOf(r,'Alpha'),100);
  assert.equal(r.declared.valueField,'total');
  assert.equal(r.declared.valueColumnDefaulted,true);
  assert.equal(r.diagnostics.filter(d=>d.code==='multiple-data-rows').length,0);
});
test('a column the file does not have is refused by name',()=>{
  assert.throws(()=>joinTableToAreas(units,counties,{keyField:'county',valueColumn:'elderly'}),/no column "elderly" to map\. Its columns are total, male, female/);
});
