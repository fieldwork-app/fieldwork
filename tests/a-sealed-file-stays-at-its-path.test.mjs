import test from 'node:test';
import assert from 'node:assert/strict';
import {sealRepositoryFiles,openRepositoryFiles} from '../build/repository-seal.js';
import {newSealingKeys,importSealingKey} from '../build/sealed-file.js';

/** A SEALED FILE STAYS AT ITS PATH (the independent review of 2026-12-02, encryption-4). A sealed file names the file
 *  it holds, and that name is bound to its body; but it was never compared with where the file lies in the
 *  repository, so a sealed workflow moved over project.json opened as project.json. */
test('a sealed file moved to another path is refused, naming both',async()=>{
  const keys=await newSealingKeys(),identity={publicKey:keys.publicKey,privateKey:await importSealingKey(keys.privateKey)};
  const sealed=await sealRepositoryFiles(new Map([['workflows/a.json','{"a":1}']]),[keys.publicKey]);
  assert.deepEqual([...await openRepositoryFiles(sealed,identity)],[['workflows/a.json','{"a":1}']]);
  const moved=new Map([['project.json.fwsealed',sealed.get('workflows/a.json.fwsealed')]]);
  await assert.rejects(openRepositoryFiles(moved,identity),/project\.json.*workflows\/a\.json|workflows\/a\.json.*project\.json/);
});
