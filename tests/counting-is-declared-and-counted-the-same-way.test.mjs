import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';
import {countingDeclaredFor} from '../build/study-design.js';

/** COUNTING, DECLARED AND THEN COUNTED THE SAME WAY. Experiment 261's counting question.
 *
 *  Full and fractional counting give different networks from the same works, and the difference is not small: under
 *  full counting every pair in a group of n gets a whole link, so a work with two hundred authors contributes 19,900
 *  of them and the hubs are consortia. The question asks which the study uses. What makes the answer more than a
 *  sentence is that the network has the same setting, and nothing compared them.
 *
 *  261's section 1a is explicit about the category: recording the answer and annotating a receipt is a LIMITATION, and
 *  it becomes a RUN-TIME CHECK only when a mismatch STOPS THE RUN rather than being noted beside it. So this refuses.
 *
 *  It refuses only where both are stated. "Both, reported side by side" and "not sure" fit either network, and a
 *  workflow that declares no design keeps counting however it was configured. */

const table=(rows)=>({kind:'data-table',keys:['work','author'],valueField:'n',rowCount:rows.length,
  missingValueCount:rows.length,rows:rows.map(([work,author])=>({key:{work,author},value:null}))});

/** Three works. The first has three authors, so full and fractional counting differ on it. */
const ROWS=[['10.1/a','Ann'],['10.1/a','Bo'],['10.1/a','Cy'],['10.1/b','Ann'],['10.1/b','Di'],['10.1/c','Ed']];

async function run({answer,counting,design='bibliometric'}={}){
  const w=blankWorkflow();
  w.nodes=[{id:'rows',type:'table_input',x:0,y:0,params:{label:'Authorships',keys:['work','author'],valueField:'n',data:table(ROWS)}},
    {id:'net',type:'shape_table_as_network',x:300,y:0,params:{label:'Co-authorship',shape:'membership',member:'author',
      group:'work',gives:'nodes',layout:'none',...(counting?{counting}:{})}},
    {id:'out',type:'table_output',x:600,y:0,params:{label:'Authors'}}];
  w.edges=[{id:'a',from:'rows',to:'net',port:'records'},{id:'b',from:'net',to:'out',port:'table'}];
  if(design){w.nodes.push({id:'design',type:'study_design',x:0,y:200,
    params:{label:'Design',design,period:'1980 to 2025',unitOfAnalysis:'',note:'',...(answer?{answers:{BIB2:{option:answer}}}:{})}});
    w.edges.push({id:'d',from:'design',to:'net',port:'design'});}
  return executeWorkflow(validateWorkflow(w),async()=>[]);
}
/** A step that throws is reported in the run's alerts, which is where a practitioner meets it. */
const failed=r=>(r.alerts??[]).filter(a=>a.nodeId==='net').map(a=>a.message??a.text??JSON.stringify(a));

test('what the design says about counting is read from the declaration',()=>{
  const w=blankWorkflow();
  w.nodes=[{id:'design',type:'study_design',x:0,y:0,params:{label:'d',design:'bibliometric',period:'',unitOfAnalysis:'',note:'',
      answers:{BIB2:{option:'BIB2.2'}}}},
    {id:'net',type:'shape_table_as_network',x:300,y:0,params:{label:'n',shape:'membership',member:'a',group:'w',gives:'nodes'}}];
  w.edges=[];
  // FOUND BY WALKING UPSTREAM, as every other consumer of a declaration finds it: with no edge and no upstream node
  // there is nothing to read.
  assert.equal(countingDeclaredFor(w,'net'),undefined);
  w.edges=[{id:'e',from:'design',to:'net',port:'design'}];
  assert.deepEqual(countingDeclaredFor(w,'net'),{counting:'fractional',nodeId:'design'});
  w.nodes[0].params.answers={BIB2:{option:'BIB2.1'}};
  assert.equal(countingDeclaredFor(w,'net').counting,'full');
  // BOTH AND NOT SURE ARE NOT A THIRD SETTING: neither contradicts a network, so neither is returned as one.
  w.nodes[0].params.answers={BIB2:{option:'BIB2.3'}};
  assert.equal(countingDeclaredFor(w,'net'),undefined);
  w.nodes[0].params.answers={BIB2:{option:'BIB2.4'}};
  assert.equal(countingDeclaredFor(w,'net'),undefined);
  // Another design does not have the question at all, so its answers cannot be read as one.
  w.nodes[0].params.design='cohort';w.nodes[0].params.answers={BIB2:{option:'BIB2.2'}};
  assert.equal(countingDeclaredFor(w,'net'),undefined);
});

test('a network counted the other way from the declaration stops the run, and says which to change',async()=>{
  // IT STOPS THE RUN, as the other licence refusals do -- the step throws and the run does not finish, rather than
  // the network being drawn with a note beside it. That is the whole difference between 261's limitation and its
  // run-time check.
  await assert.rejects(()=>run({answer:'BIB2.2',counting:'full'}),err=>{
    assert.match(err.message,/declares fractional counting, and this network counts fully/);
    // It names both ways out: the setting or the answer. A refusal that names one picks for the practitioner.
    assert.match(err.message,/Fractionally: a group of n gives each of its pairs/);
    assert.match(err.message,/How is a work credited to an author or a country\?/);
    return true;});
  // And the other way round, which is the likelier mistake: the answer says whole works, the network shares them out.
  await assert.rejects(()=>run({answer:'BIB2.1',counting:'fractional'}),
    /declares full counting, and this network counts fractionally/);
});

test('counted the way it was declared, the run goes through, and the two ways differ',async()=>{
  const full=await run({answer:'BIB2.1',counting:'full'});
  const fractional=await run({answer:'BIB2.2',counting:'fractional'});
  assert.deepEqual(failed(full),[]);
  assert.deepEqual(failed(fractional),[]);
  // THE CHECK IS WORTH HAVING ONLY IF THE TWO DIFFER. Ann and Bo share work a, a group of three, so fractional
  // counting gives that pair 1/2 where full counting gives it 1; Ann and Di share work b, a pair, and get 1 either way.
  const strength=r=>Object.fromEntries(r.tables.out.rows.map(x=>[x.key.id,x.key.strength]));
  assert.notDeepEqual(strength(full),strength(fractional));
});

test('an undeclared design, and a declaration that does not answer, leave the network as it was set',async()=>{
  assert.deepEqual(failed(await run({counting:'full',design:undefined})),[]);
  assert.deepEqual(failed(await run({counting:'fractional',design:undefined})),[]);
  // A bibliometric design that has not answered the question yet is not a contradiction: it is an unanswered question,
  // which the checklist already reports as open.
  assert.deepEqual(failed(await run({counting:'fractional'})),[]);
});
