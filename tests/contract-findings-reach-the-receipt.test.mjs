/** A RULESET'S CONTRACT FINDINGS ARE SAID AS WHAT THEY ARE (0.229, review of PR #50; experiment 254). A finding that a
 *  table lacks a key column, states another unit, or holds a code outside the declared set reached the alerts and not
 *  the receipt when the rules go to the reasoner; evaluated directly, it was written as absent values ("N of M records
 *  had no value for unit"); and the line after a run, with only such findings, began ", in a column the rules read". */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {authoredReceipt} from '../build/authored-application.js';
import {build} from 'esbuild';

const bundled=await build({absWorkingDir:process.cwd(),entryPoints:['src/data-issue-notice.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const {dataIssueNotice}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));

globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const contract={field:'unit',why:'contract',kind:'UnitNotRead',count:1,of:1,
  says:'The table states its values are in "metre". This ruleset reads millimetre; the values are kept as stated and not converted.'};

test('on the reasoner\'s path, the contract\'s findings are in the receipt\'s N3',async()=>{
  const keys=['site_id','scenario','basis','family','year'];
  const data={kind:'data-table',keys,valueField:'value_mm',unit:'foot',
    rows:[{key:{site_id:'MNL',scenario:'ssp245',basis:'medium',family:'with_vlm',year:'2100'},value:0.41}],rowCount:1,missingValueCount:0};
  const flow=validateWorkflow(JSON.parse(JSON.stringify({schema:'fieldwork/workflow/1',name:'Projections',
    nodes:[{id:'p',type:'table_input',x:0,y:0,params:{label:'Projections',keys,valueField:'value_mm',data}},
      {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'Rules',ruleset:pinnedRuleset('urn:fieldwork:ruleset:extract-contract','1.1.0'),parameters:{}}},
      {id:'out',type:'table_output',x:600,y:0,params:{label:'Rows',inputMode:'table'}}],
    edges:[{id:'e',from:'p',to:'r',port:'projections'},{id:'e2',from:'r',to:'out',port:'table'}]})));
  const run=await executeWorkflow(flow,reason);
  const receipt=run.receipts.find(r=>r.nodeId==='r');
  assert.match(receipt.facts,/FieldMissing/,'the missing quantile key');
  assert.match(receipt.facts,/UnitNotRead/,'the unit');
});

test('evaluated directly, a contract finding is measured as its own kind, and said as the finding says it',()=>{
  const r=authoredReceipt({id:'r',params:{label:'Rules'}},{title:'t',mustNotBeReadAs:'',fields:[]},'','',[],[],'run1',[],[contract]);
  assert.match(r.facts,/dqv:isMeasurementOf fw:UnitNotRead/);
  assert.match(r.facts,/fw:problemKind fw:UnitNotRead/);
  assert.doesNotMatch(r.facts,/fw:absentValues|fw:ValueAbsent/);
  assert.ok(r.method.includes(contract.says));
  assert.doesNotMatch(r.method,/had no value for unit/);
});

test('the line after a run says a contract finding, and begins with words',()=>{
  const only=dataIssueNotice([{dataIssues:[contract]}],['Rules']);
  assert.match(only,/^1 finding about what the rules read/);
  assert.ok(only.includes('Steps: Rules.'));
  const both=dataIssueNotice([{dataIssues:[contract,{field:'x',why:'missing',count:3,of:9,says:''},{field:'y',why:'unreadable',count:63,of:9,says:''}]}],['Rules']);
  assert.ok(both.startsWith('63 records could not be read as declared, and 3 records have no value'),both);
  assert.equal(dataIssueNotice([],[]),'');
});
