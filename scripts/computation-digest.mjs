/** WHAT A CHECK MEASURED, BY ITS SOURCE, NOT BY ITS VERSION (2026-12-11; the TODO's "Parity is keyed to a version, so a
 *  cosmetic release invalidates real evidence", and the audit of audits' 44 drifted entries). A fixture's operation
 *  names the code that computes it in `implementation` ("src/rate.ts#rateTable; kernel/src/moran.rs"). The digest of
 *  those files, taken when the fixture is exported, says what the lab compared against; the same digest taken now says
 *  whether that code has changed since. A release that changed wording or the Inspector leaves it as it was, so the
 *  evidence stands; one that touched a named file changes it, so the evidence is behind.
 *
 *  WHAT IT REACHES AS WELL (`digest-1`'s second limb, the practitioner 2026-12-23: "Kernel and library versions only").
 *  The named files' imports are followed through src/ to find what they reach, and two things met on the way are
 *  digested with them: the built kernel, kernel/fieldwork-kernel.wasm, where src/kernel.ts or a Rust module is reached,
 *  and the version package-lock.json resolves for each library imported (a type-only import runs nothing and is left
 *  out). The helper files met on the way are not digested: that was the other choice, measured to flip checks 69 and 73
 *  on 43 of 200 commits. Recorded as `reaches`, so a reader sees what was covered; an entry recorded without it is read
 *  as it was recorded.
 *
 *  What it does not establish: that the named files are the whole computation. A helper the implementation does not
 *  name can change unseen. The kernel is digested whole, so a change to any of its modules puts every check that reaches
 *  it behind, whether that module is the one called or not; and following imports over-reaches, so a check whose
 *  imports pass through the interface (69 and 73) counts libraries it never calls. The names are the check author's
 *  declaration, read by a reviewer of each fixture. */
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));

/** The parts of an implementation string: split at `;` and `,`, but not inside parentheses, where a declaration says in
 *  prose what a path holds ("vendor/street-engine.wasm (Graphways bf2184f as patched: graph.rs way_speed, ...)"). */
function declaredParts(implementation){
  const parts=[];let depth=0,current='';
  for(const ch of implementation){
    if(ch==='(')depth++;
    else if(ch===')')depth=Math.max(0,depth-1);
    if((ch===';'||ch===',')&&depth===0){parts.push(current);current='';}
    else current+=ch;
  }
  parts.push(current);
  return parts;
}

/** The files an implementation string names (`digest-1`, 2026-12-23): each part's leading word, up to `#`, a space or a
 *  parenthesis, kept if it is a path -- a folder and a file with an extension -- wherever it sits: src/, kernel/ and
 *  vendor/ alike. A word with no folder ("twoByTwoTests", "example-2015-mers-korea at its pinned commit") is a name, not
 *  a path. build/ is left out: it is generated from src/, which is digested. */
export function computingFiles(implementation){
  if(typeof implementation!=='string')return [];
  return [...new Set(declaredParts(implementation).map(part=>part.trim().split('#')[0].trim().split(/[\s(]/)[0])
    .filter(path=>/^[\w.-]+(\/[\w.@-]+)+\.[A-Za-z0-9]+$/.test(path)&&!path.startsWith('build/')))].sort();
}

const KERNEL='kernel/fieldwork-kernel.wasm';
const IMPORT=/(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s*)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

/** What the named files reach: whether the kernel, and which libraries at which version. */
export function reachedBy(files,read){
  const seen=new Set(),libraries=new Set();
  let kernel=files.some(path=>path.startsWith('kernel/'));
  const queue=files.filter(path=>path.startsWith('src/'));
  while(queue.length){
    const path=queue.pop();
    if(seen.has(path))continue;
    seen.add(path);
    if(path==='src/kernel.ts'||path==='src/kernel-bytes.ts')kernel=true;
    const bytes=read(path);
    if(bytes===null)continue;
    for(const match of String(bytes).matchAll(IMPORT)){
      const spec=match[1]??match[2];
      if(spec.startsWith('./'))queue.push('src/'+spec.slice(2).replace(/\.js$/,'.ts'));
      else if(!spec.startsWith('.')&&!spec.startsWith('node:'))
        libraries.add(spec.startsWith('@')?spec.split('/').slice(0,2).join('/'):spec.split('/')[0]);
    }
  }
  const lock=libraries.size?JSON.parse(String(read('package-lock.json')??'{}')).packages??{}:{};
  return {kernel:kernel?KERNEL:null,
    libraries:[...libraries].sort().map(name=>`${name}@${lock['node_modules/'+name]?.version??'unresolved'}`)};
}

/** The digest a fixture is exported with. A file the declaration names and the repository does not hold is an error
 *  that names it, not a fixture quietly written without a digest: the reader of a fixture trusts that what was named was
 *  measured. */
export function declaredComputation(implementation,read=path=>existsSync(root+path)?readFileSync(root+path):null){
  const missing=computingFiles(implementation).filter(path=>read(path)===null);
  if(missing.length)throw new Error(`The implementation "${implementation}" names ${missing.join(', ')}, which ${missing.length===1?'is':'are'} not in this repository.`);
  return computationOf(implementation,read,{reach:true});
}

/** The digest of those files as they stand: each path and its bytes, in path order. Null where a file is missing, so a
 *  renamed file reads as changed rather than as unchanged. */
export function computationOf(implementation,read=path=>existsSync(root+path)?readFileSync(root+path):null,{reach=false}={}){
  const files=computingFiles(implementation);
  if(!files.length)return null;
  const reaches=reach?reachedBy(files,read):undefined;
  const digested=reaches?.kernel&&!files.includes(reaches.kernel)?[...files,reaches.kernel]:files;
  const hash=createHash('sha256');
  for(const path of digested){
    const bytes=read(path);
    if(bytes===null)return reaches?{files,reaches,sha256:null}:{files,sha256:null};
    hash.update(path).update('\0').update(bytes).update('\0');
  }
  if(reaches)for(const library of reaches.libraries)hash.update('library:').update(library).update('\0');
  return reaches?{files,reaches,sha256:hash.digest('hex')}:{files,sha256:hash.digest('hex')};
}

/** Whether a parity entry's evidence still describes the widget: 'current' where the code it measured is unchanged,
 *  'computation-changed' where it changed, and 'not-recorded' where the entry predates the digest, which is then read
 *  by version as before. */
export function parityCurrency(entry,read){
  if(!entry.computation?.sha256)return 'not-recorded';
  const now=computationOf(entry.computation.files.join('; '),read,{reach:Boolean(entry.computation.reaches)});
  return now?.sha256===entry.computation.sha256?'current':'computation-changed';
}
