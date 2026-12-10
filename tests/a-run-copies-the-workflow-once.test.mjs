import test from 'node:test';
import assert from 'node:assert/strict';

/** A RUN COPIES THE WORKFLOW ONCE (2026-12-10). Every validation copies the whole workflow, and the DRC street-networks
 *  example holds a 119 MB street network in one node: pressing Run copied it three times and validated it twice before
 *  the first step, 13.9 s before the page took the click. Run now validates once and hands that copy to the run. */
const w={schema:'fieldwork/workflow/1',id:'s',name:'Visits',nodes:[
  {id:'t',type:'table_input',x:0,y:0,params:{label:'Visits',keys:['day'],valueField:'n',
    data:{kind:'data-table',keys:['day'],valueField:'n',rowCount:1,missingValueCount:0,rows:[{key:{day:'1'},value:3}]}}},
  {id:'o',type:'table_output',x:0,y:0,params:{label:'Shown'}}],
  edges:[{id:'1',from:'t',to:'o',port:'table'}]};

test('a workflow already validated is run without another copy, and one not validated is copied',async()=>{
  const {executeWorkflow,validateWorkflow,workflowCopies}=await import('../build/core.js');
  const validated=validateWorkflow(w);
  let before=workflowCopies();
  await executeWorkflow(validated,async()=>[],()=>{},undefined,{validated:true});
  assert.equal(workflowCopies()-before,0);
  before=workflowCopies();
  await executeWorkflow(w,async()=>[]);
  assert.equal(workflowCopies()-before,1);
});
