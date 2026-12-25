// THE LESSONS AT THE COMMIT widgets/dive-deeper.json PINS (ped-6, 0.237), read as validate:lab-notebooks reads the
// lab at parity.json's pin: `git cat-file -e`, local and offline. The working files are not what a reader of the
// pinned site gets. How far the pin is behind the checkout is reported and never failed on: the lessons are deferred,
// and a lesson's age is a finding, not a fault (emergence-cannot-be-mandated).
import {execFileSync} from 'node:child_process';

const git=(root,...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
const has=(root,object)=>{try{git(root,'cat-file','-e',object);return true;}catch{return false;}};

/** For each notebook, whether `content/<notebook>` is in the pinned commit; and the pin's date and how many commits
 *  the checkout's HEAD is ahead of it. `known` is false when the checkout does not hold the pinned commit. */
export function lessonsAtPin(root,pin,notebooks){
  if(!pin||!has(root,`${pin}^{commit}`))return {known:false,missing:[]};
  const missing=notebooks.filter(notebook=>!has(root,`${pin}:content/${notebook}`));
  const date=git(root,'show','-s','--format=%cs',pin);
  let behind;
  try{behind=Number(git(root,'rev-list','--count',`${pin}..HEAD`));}catch{behind=undefined;}
  return {known:true,missing,date,behind};
}
