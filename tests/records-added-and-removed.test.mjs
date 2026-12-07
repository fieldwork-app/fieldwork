import test from 'node:test';
import assert from 'node:assert/strict';
import {applyTableEdits,editsAt,editsSentence,editsFacts,validEdits,versionWords,applyFeatureEdits,recordsCsv} from '../build/cell-edits.js';

/** RECORDS ADDED AND REMOVED BY HAND (experiment 214, decided 2026-11-29, built 0.218). The practitioner: *"is there a way
 *  to add rows to the table and export the updated table as CSV to persist the changes in a new CSV?"* A record added or
 *  removed is a version in the step's edit log, as a value changed is; nothing is written to the file. */
const table={kind:'data-table',keys:['district','sex'],valueField:'cases',rowCount:3,missingValueCount:0,rows:[
  {key:{district:'Bo',sex:'F'},value:4},{key:{district:'Bo',sex:'M'},value:6},{key:{district:'Kenema',sex:'F'},value:2}]};
const at='2026-12-06T12:00:00.000Z';

test('a record added is a row at the end, named by its version, its values written by hand',()=>{
  const log=[{record:'added 1',added:{district:'Kailahun',sex:'F',cases:'3'},at,version:1}];
  const out=applyTableEdits(table,editsAt(log));
  assert.equal(out.table.rows.length,4);
  assert.deepEqual(out.table.rows[3].key,{district:'Kailahun',sex:'F'});
  assert.equal(out.table.rows[3].value,3,'a number where it reads as one');
  assert.deepEqual(out.ids,['row 1','row 2','row 3','added 1']);
  assert.deepEqual(Object.keys(out.table.rows[3].edited),['district','sex','cases'],'every value of it marked as edited');
  assert.equal(out.table.rowCount,4);
});

test('a record removed is dropped, and no other row moves: a later edit still finds its row',()=>{
  const log=[
    {record:'row 1',removed:{district:'Bo',sex:'F',cases:'4'},at,version:1},
    {record:'row 3',column:'district',from:'Kenema',to:'Kenema District',at,version:2}];
  const out=applyTableEdits(table,editsAt(log));
  assert.deepEqual(out.ids,['row 2','row 3']);
  assert.deepEqual(out.table.rows.map(r=>r.key.district),['Bo','Kenema District']);
  assert.equal(out.applied.length,2);
  assert.equal(out.table.rowCount,2);
});

test('a record is removed only while it still holds the values it held: otherwise reported, not applied',()=>{
  const out=applyTableEdits(table,editsAt([{record:'row 2',removed:{district:'Bo',sex:'M',cases:'7'},at,version:1}]));
  assert.equal(out.table.rows.length,3,'nothing removed');
  assert.equal(out.stale.length,1);
  assert.match(editsSentence(out,1),/1 edit was not applied/);
});

test('an added record can be edited and removed by its name, and taking the addition back removes it',()=>{
  const log=[{record:'added 1',added:{district:'Pujehun',sex:'M',cases:null},at,version:1},
    {record:'added 1',column:'cases',from:null,to:'5',at,version:2}];
  assert.equal(applyTableEdits(table,editsAt(log)).table.rows[3].value,5);
  const back=[...log,{version:3,revokes:1,at}];
  const out=applyTableEdits(table,editsAt(back));
  assert.equal(out.table.rows.length,3,'the record is gone');
  assert.equal(out.stale.length,1,'its edit, now with no record, is reported');
  assert.equal(versionWords(back,0),'added added 1');
});

test('the run says how many were added and removed, and the receipt names each with its values',()=>{
  const log=[{record:'added 1',added:{district:'Bonthe',sex:'F',cases:'1'},at,version:1},
    {record:'row 2',removed:{district:'Bo',sex:'M',cases:'6'},at,version:2},
    {record:'row 3',column:'cases',from:'2',to:'3',at,version:3}];
  const out=applyTableEdits(table,editsAt(log));
  assert.equal(editsSentence(out,3),"Version 3 of this step's edits. 1 value edited by hand. 1 record added and 1 record removed by hand.");
  const facts=editsFacts('<urn:x>',out,3);
  assert.match(facts,/a fw:RecordAdded; fw:editedRecord "added 1"; fw:recordValues "\{\\"district\\":\\"Bonthe\\"/);
  assert.match(facts,/a fw:RecordRemoved; fw:editedRecord "row 2"/);
  assert.match(facts,/a fw:CellEdit; fw:editedRecord "row 3"/);
  assert.ok(validEdits(log),'the log is accepted when the workflow is read');
  assert.ok(!validEdits([{record:'row 1',added:'Bo',at,version:1}]),'a malformed addition is refused');
});

test('a point is not added or removed here: such an entry is reported, never applied',()=>{
  const features=[{id:'p1',properties:{name:'A'}}];
  const out=applyFeatureEdits(features,[{record:'row 1',removed:{name:'A'},at}]);
  assert.equal(out.features.length,1);
  assert.equal(out.stale.length,1);
});

test('Download as CSV writes the records as shown, an unknown value left empty and never written as zero',()=>{
  const csv=recordsCsv({columns:['district','cases'],rows:[{district:'Bo, east',cases:4},{district:'Kenema',cases:null}]});
  assert.equal(csv,'district,cases\r\n"Bo, east",4\r\nKenema,\r\n');
});

test('an edit is one kind: a value changed, a record added or a record removed, never two at once',()=>{
  // Review of PR #24, 2026-12-06: an entry with a column and an addition was accepted, and applied as an addition.
  const at='2026-12-06T00:00:00Z';
  assert.ok(!validEdits([{record:'row 1',column:'cases',from:'1',to:'2',added:{district:'Bo'},at,version:1}]),'a change and an addition');
  assert.ok(!validEdits([{record:'row 1',column:'cases',from:'1',to:'2',removed:{district:'Bo'},at,version:1}]),'a change and a removal');
  assert.ok(!validEdits([{record:'row 1',column:'cases',added:{district:'Bo'},at,version:1}]),'an addition naming a column');
  assert.ok(validEdits([{record:'row 1',column:'cases',from:'1',to:'2',at,version:1}]),'a change alone');
  assert.ok(validEdits([{record:'row 1',added:{district:'Bo'},at,version:1}]),'an addition alone');
});
