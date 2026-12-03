import test from 'node:test';
import assert from 'node:assert/strict';
import {editsAt} from '../build/cell-edits.js';

/** THE LOG REPLAYED IN TIME PROPORTIONAL TO ITS LENGTH, WITH THE SAME EDITS IN FORCE (0.213, the brink trials). The
 *  replay as it was, copied here as the reference: every random log of edits, take-backs and restores gives the same. */
const versionOf=(log,i)=>log[i]?.version??i+1;
function reference(log,upTo=log.length){
  let state=[];
  for(let i=0;i<Math.min(upTo,log.length);i++){
    const e=log[i],v=versionOf(log,i);
    if('record' in e)state=[...state,{record:e.record,column:e.column,from:e.from,to:e.to,at:e.at,version:v}];
    else if('revokes' in e)state=state.filter(x=>x.version!==e.revokes);
    else state=reference(log,e.restore);
  }
  return state;
}
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
test('every log of edits, take-backs and restores gives the edits the old replay gave, in its order',()=>{
  for(let trial=0;trial<200;trial++){
    const log=[],plain=trial%4===0;
    for(let i=0;i<1+Math.floor(rnd()*120);i++){
      const v=log.length+1,roll=rnd();
      const entry=roll<0.7||!log.length?{record:`row ${1+Math.floor(rnd()*9)}`,column:'cases',from:String(i),to:String(i+1),at:'t'}
        :roll<0.9?{revokes:1+Math.floor(rnd()*log.length),at:'t'}:{restore:Math.floor(rnd()*log.length),at:'t'};
      log.push(plain&&'record' in entry?entry:{version:v,...entry});
    }
    for(const upTo of [log.length,Math.floor(log.length/2),0])assert.deepEqual(editsAt(log,upTo),reference(log,upTo),`trial ${trial}`);
  }
});
