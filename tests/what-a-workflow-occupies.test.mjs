import test from 'node:test';
import assert from 'node:assert/strict';
import {payloadRefsOf,workflowOccupies,occupiedAcross,freedByDeleting,unreferencedDigests}
  from '../build/workflow-storage.js';

// WHAT A WORKFLOW OCCUPIES, AND WHAT DELETING IT WOULD FREE (0.234 item 9). The practitioner, 2026-12-17, on a
// screenful of unfiled chart-example workflows: "This is a long list of space occupying workflows that could be
// deleted. I wish there was a select all option or check boxes to batch delete", and "We can add bytes occupied to
// each row", and "The bytes reading then should be total storage?". A workflow does not own most of its bytes: the
// heavy parts are in the payload store by digest, and a digest is shared by every workflow that references it.

const node=(id,params)=>({id,type:'table_input',params});
const flow=(name,params)=>({name,nodes:[node('a',params)],edges:[]});
const bytesOf=digest=>({'rows:1':1000,'rows:2':2000,'dictionary:d':300}[digest]??0);

test('a payload reference is any param whose name ends in Ref, so every kind of reference counts',()=>{
  // Six kinds exist today -- dataRef, sourceRef, areaRef, searchRef, dictionaryRef, appraisalRef (src/app.ts's
  // PAYLOAD_PARAMS) -- and reading the suffix rather than a list means a seventh counts on the day it is written.
  const refs=payloadRefsOf({nodes:[node('a',{dataRef:'rows:1',dictionaryRef:'dictionary:d',label:'Cases'}),
    node('b',{areaRef:'area:1',sourceRef:'rows:1',unit:'cases'})],edges:[]});
  assert.deepEqual([...refs].sort(),['area:1','dictionary:d','rows:1']);
  assert.deepEqual([...payloadRefsOf({nodes:[node('a',{dataRef:7})],edges:[]})],[],'a reference is a digest, not a number');
  assert.deepEqual([...payloadRefsOf(undefined)],[],'and nothing saved refers to nothing');
});

test('what a workflow occupies is its own entry plus every payload it references',()=>{
  const one=flow('Cases by week',{dataRef:'rows:1',dictionaryRef:'dictionary:d'});
  const entry=JSON.stringify(one).length;
  assert.equal(workflowOccupies(one,bytesOf),entry+1000+300);
  // STABLE: the figure does not move when another workflow is deleted, which is why it is the one the row reads.
  assert.equal(workflowOccupies(one,bytesOf),workflowOccupies(one,bytesOf));
  assert.equal(workflowOccupies(flow('Empty',{}),bytesOf),JSON.stringify(flow('Empty',{})).length);
});

test('a total over the list counts each payload once, so it cannot exceed what the device holds',()=>{
  // Two workflows sharing one 2,000-byte table: the rows sum to more than the device holds, the total does not.
  const two=[flow('A',{dataRef:'rows:2'}),flow('B',{dataRef:'rows:2'})];
  const entries=two.reduce((sum,w)=>sum+JSON.stringify(w).length,0);
  assert.equal(occupiedAcross(two,bytesOf),entries+2000);
  assert.ok(occupiedAcross(two,bytesOf)<two.reduce((sum,w)=>sum+workflowOccupies(w,bytesOf),0),
    'the rows double-count the shared payload and the total does not');
});

test('what deleting frees is only the payloads nothing else references',()=>{
  const saved={a:flow('A',{dataRef:'rows:2'}),b:flow('B',{dataRef:'rows:2'}),c:flow('C',{dataRef:'rows:1'})};
  const entry=key=>JSON.stringify(saved[key]).length;
  // A SHARED DIGEST FREES NOTHING: deleting A leaves B holding the same 2,000 bytes.
  assert.equal(freedByDeleting(['a'],saved,[],bytesOf),entry('a'));
  // Both of them, and the table goes with them.
  assert.equal(freedByDeleting(['a','b'],saved,[],bytesOf),entry('a')+entry('b')+2000);
  assert.equal(freedByDeleting(['c'],saved,[],bytesOf),entry('c')+1000);
  // THE OPEN CANVAS COUNTS AS SURVIVING even where it is not in the saved store yet.
  assert.equal(freedByDeleting(['c'],saved,[flow('open',{dataRef:'rows:1'})],bytesOf),entry('c'));
});

test('a payload referenced through any kind of reference is not unreferenced',()=>{
  // The defect this fixes: the data store's "referred to by no workflow" line, and the button that removes them,
  // read only `dataRef`, so a table's data dictionary -- referenced as `dictionaryRef` -- was offered for removal
  // while the workflow holding it still pointed at it.
  const held=['rows:1','dictionary:d','rows:9'];
  const kept=[flow('A',{dataRef:'rows:1',dictionaryRef:'dictionary:d'})];
  assert.deepEqual(unreferencedDigests(kept,held),['rows:9']);
  assert.deepEqual(unreferencedDigests([],held),held,'nothing saved means nothing is referenced');
});
