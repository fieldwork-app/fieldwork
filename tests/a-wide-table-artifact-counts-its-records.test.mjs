/** A WIDE TABLE'S ARTIFACT COUNTS ITS RECORDS (the audit of audits, 2026-12-11, table-5: provenance
 *  `fw:artifactRowCount` "with no record-count companion"). A table read wide is held melted, one row per record per
 *  column, so a published table of 3 people with 2 measures each said 6 rows and nothing said 3 records. A reader of the
 *  evidence took the melted count for the file's. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {publishedArtifactFacts,tableArtifactCounts} from '../build/artifact-notes.js';

const melted={kind:'data-table',keys:['person','measure'],valueField:'value',wide:{measureKey:'measure',subjectKeys:['person']},
  rows:['A','B','C'].flatMap(person=>[{key:{person,measure:'age'},value:30},{key:{person,measure:'weight'},value:null}]),
  rowCount:6,missingValueCount:3};

test('a table held melted is published with its records counted beside its rows',()=>{
  const counts=tableArtifactCounts(melted);
  assert.deepEqual(counts,{rowCount:6,missingValueCount:3,recordCount:3});
  assert.match(publishedArtifactFacts('<urn:x>',{kind:'table',...counts}),/fw:artifactRowCount 6; fw:missingValueCount 3; fw:artifactRecordCount 3/);
});

test('a table shown wide by the step that made it counts its records too',()=>{
  const {wide,...rest}=melted;
  assert.equal(tableArtifactCounts({...rest,shownWide:wide}).recordCount,3);
});

test('a long table states no record count: its rows are its records',()=>{
  const long={kind:'data-table',keys:['person'],valueField:'age',rows:[{key:{person:'A'},value:30}],rowCount:1,missingValueCount:0};
  assert.deepEqual(tableArtifactCounts(long),{rowCount:1,missingValueCount:0});
  assert.doesNotMatch(publishedArtifactFacts('<urn:x>',{kind:'table',...tableArtifactCounts(long)}),/RecordCount/);
});
