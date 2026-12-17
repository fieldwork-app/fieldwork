// WHERE A PARITY CHECK'S EVIDENCE IS READ FROM (0.234 item 6, the practitioner: "Let's prioritize foundational
// issues"). The ledger claims a widget was independently recomputed, and `widgets/parity.json` pins the Validation
// Lab commit that claim is about. CI checks the lab out at that pin, so CI has always verified the right thing.
//
// A LOCAL RUN DID NOT. It read whatever sat in the sibling working copy, and said so in one line at the end. Mostly
// that is the same bytes, because a result file whose content differs fails on its digest. The case it cannot catch
// is a result file that exists in the working copy and NOT IN THE PIN: a lab check written but not yet pushed, or
// pushed but not yet pinned. The digest matches, the check passes, and the ledger records parity against a commit
// that does not contain the evidence. The push-then-pin order exists precisely so that cannot happen, and the check
// meant to enforce it was reading around it.
//
// So the evidence is read out of the pinned commit with `git show`, which is what CI reads, and a local pass and a
// CI pass now mean the same thing. `--working-copy` reads the files instead, for somebody writing a lab check who
// has not pushed yet; it is reported in every line that mentions the lab, because a result from it is not a result
// about the pin.
import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {promisify} from 'node:util';
import {resolve} from 'node:path';

const run=promisify(execFile);

/** Reads a path either from a commit in `lab` or from its working copy.
 *  Returns `{read, describe, fromPin}`; `read` throws where the path is absent, as a missing file would. */
export function labReader({lab,commit,workingCopy=false}){
  const root=resolve(lab);
  if(workingCopy||!commit){
    return {fromPin:false,
      describe:()=>`the working copy at ${root}${commit?', NOT the pin':''}`,
      read:path=>readFile(resolve(root,path),'utf8')};
  }
  return {fromPin:true,
    describe:()=>`the pinned commit ${commit.slice(0,12)} in ${root}`,
    read:async path=>{
      // `git show <commit>:<path>` wants a repository-relative path with forward slashes, and no leading "./".
      const at=String(path).replace(/\\/g,'/').replace(/^\.\//,'');
      const {stdout}=await run('git',['-C',root,'show',`${commit}:${at}`],{maxBuffer:64*1024*1024});
      return stdout;
    }};
}

/** Whether `lab` is a git checkout that holds `commit`, so the pin can be read at all. */
export async function labHasCommit(lab,commit){
  const root=resolve(lab);
  if(!existsSync(root))return false;
  try{await run('git',['-C',root,'cat-file','-e',`${commit}^{commit}`]);return true;}
  catch{return false;}
}
