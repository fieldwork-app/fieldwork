import test from 'node:test';
import assert from 'node:assert/strict';

/** A RELEASE'S CHANGE HAS A DEFINED KIND (0.227, item 1; the TODO's "release change vocabulary has ten values and no
 *  definition", measured at 15 across 882 files on 2026-12-11). A new release uses the defined kinds; a release already
 *  on main keeps its word, read through the legacy list. */
test('a new release must use a defined kind; one on main is read through the legacy list',async()=>{
  const {changeKindProblems}=await import('../scripts/validate-widgets.mjs');
  const release=kinds=>({changes:kinds.map(kind=>({kind,description:'x'}))});
  assert.deepEqual(changeKindProblems(release(['fixed','added']),false),[]);
  assert.equal(changeKindProblems(release(['minor']),false).length,1);
  assert.equal(changeKindProblems(release(['patch','feature']),false).length,2);
  assert.deepEqual(changeKindProblems(release(['minor','feature']),true),[]);
  assert.equal(changeKindProblems(release(['whatever']),true).length,1);
  assert.deepEqual(changeKindProblems({changes:['a bare string']},true),[]);
  assert.equal(changeKindProblems({changes:['a bare string']},false).length,1);
});
