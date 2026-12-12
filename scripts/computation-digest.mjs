/** WHAT A CHECK MEASURED, BY ITS SOURCE, NOT BY ITS VERSION (2026-12-11; the TODO's "Parity is keyed to a version, so a
 *  cosmetic release invalidates real evidence", and the audit of audits' 44 drifted entries). A fixture's operation
 *  names the code that computes it in `implementation` ("src/rate.ts#rateTable; kernel/src/moran.rs"). The digest of
 *  those files, taken when the fixture is exported, says what the lab compared against; the same digest taken now says
 *  whether that code has changed since. A release that changed wording or the Inspector leaves it as it was, so the
 *  evidence stands; one that touched a named file changes it, so the evidence is behind.
 *
 *  What it does not establish: that the named files are the whole computation. A helper the implementation does not
 *  name can change unseen. The names are the check author's declaration, read by a reviewer of each fixture. */
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));

/** The files an implementation string names: each part up to `#`, trimmed, kept if it is a path in this repository. */
export function computingFiles(implementation){
  if(typeof implementation!=='string')return [];
  return [...new Set(implementation.split(/[;,]/).map(part=>part.trim().split('#')[0].trim())
    .filter(path=>/^(src|kernel)\//.test(path)))].sort();
}

/** The digest of those files as they stand: each path and its bytes, in path order. Null where a file is missing, so a
 *  renamed file reads as changed rather than as unchanged. */
export function computationOf(implementation,read=path=>existsSync(root+path)?readFileSync(root+path):null){
  const files=computingFiles(implementation);
  if(!files.length)return null;
  const hash=createHash('sha256');
  for(const path of files){
    const bytes=read(path);
    if(bytes===null)return {files,sha256:null};
    hash.update(path).update('\0').update(bytes).update('\0');
  }
  return {files,sha256:hash.digest('hex')};
}

/** Whether a parity entry's evidence still describes the widget: 'current' where the code it measured is unchanged,
 *  'computation-changed' where it changed, and 'not-recorded' where the entry predates the digest, which is then read
 *  by version as before. */
export function parityCurrency(entry,read){
  if(!entry.computation?.sha256)return 'not-recorded';
  const now=computationOf(entry.computation.files.join('; '),read);
  return now?.sha256===entry.computation.sha256?'current':'computation-changed';
}
