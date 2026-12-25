import test from 'node:test';
import assert from 'node:assert/strict';
import {pointsHandedOn} from '../build/points-handed-on.js';

// POINT DATA'S DATES IN THEIR DECLARED FORM (fepi-1 follow-up, 0.237): as Tabular data's, a point's attribute declared
// in Describe columns… is handed on as year-month-day; a value that does not fit is a finding and handed on as written;
// the records the step holds are not changed. One reading feeds the run and Data quality.
const pt=(id,onset)=>({type:'Feature',id,geometry:{type:'Point',coordinates:[0,0]},properties:{id,onset}});
const params=(columns,extra={})=>({label:'Cases',data:{type:'FeatureCollection',features:[pt('a','18 mars 2026'),pt('b','31 février 2026'),pt('c','')]},columns,...extra});
const declared={onset:{dateForm:'day month-name year',origin:'practitioner',confirmed:true}};

test('a declared date is handed on as year-month-day, a value that does not fit as written with a finding', () => {
  const p=params(declared),{features,findings}=pointsHandedOn(p);
  assert.deepEqual(features.map(f=>f.properties.onset),['2026-03-18','31 février 2026','']);
  assert.equal(findings.length,1);
  assert.equal(findings[0].kind,'unreadable-value');
  assert.equal(findings[0].column,'onset');
  assert.deepEqual(findings[0].rows,[2]);
  assert.match(findings[0].text,/"31 février 2026" in onset is not a day written day month-name year/);
  // The records the step holds are the file's.
  assert.equal(p.data.features[0].properties.onset,'18 mars 2026');
});

test('undeclared, or proposed and not accepted, nothing is read', () => {
  assert.deepEqual(pointsHandedOn(params(undefined)).features.map(f=>f.properties.onset),['18 mars 2026','31 février 2026','']);
  assert.deepEqual(pointsHandedOn(params({onset:{...declared.onset,confirmed:false}})).findings,[]);
});

test('an edit by hand is read in the declared form too', () => {
  const edits=[{version:1,at:'2026-12-24T00:00:00Z',record:'b',column:'onset',from:'31 février 2026',to:'28 février 2026'}];
  const {features,findings}=pointsHandedOn(params(declared,{edits}));
  assert.equal(features[1].properties.onset,'2026-02-28');
  assert.equal(findings.length,0);
});
