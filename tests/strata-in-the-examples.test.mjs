import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {workflowOfProject} from '../build/project-document.js';

/** STRATA IN THE WORKED EXAMPLES' OWN WORKFLOWS (experiment 237, the batch 0.218; the widget features audit,
 *  `features-3`, 2026-12-06: no example stratified a two-by-two table).
 *
 *  Oswego within sex, MERS within age class and Salmonella within sex were checked in the Validation Lab (check 58)
 *  from each example's file, not as a workflow. Each example now carries the stratified table in the workflow that asks
 *  the question, and this runs that workflow from the example's bundle and holds it to check 58's figures. Salmonella is
 *  a case-control study with its design connected, so no risk ratio is reported across its strata. */
const cases=[
  {repo:'example-1940-oswego-church-supper',workflow:'Was it the vanilla ice cream?',stratum:'Sex',strata:['F','M'],
    or:[37.63978494623656,7.191632782263893,197.00024371279832],rr:5.7277,mh:28.009849413840637,bd:0.8514115859702989},
  {repo:'example-2015-mers-korea',workflow:'How deadly was it, and for whom?',stratum:'age_class',strata:['10-20','20-29','30-39','40-49','50-59','60-69','70-79','80-89'],
    or:[2.2692171392604576,0.7471013611997803,6.892433466918076],rr:1.9673,mh:2.1335686407675856,bd:1.9326755975759538},
  {repo:'example-2021-salmonella-germany',workflow:'Which foods did cases eat more often than classical controls?',stratum:'sex',strata:['Female','Male'],
    or:[8.695994065281898,3.525949413226218,21.446794585242216],rr:null,mh:25.97097670028174,bd:1.395137553094186},
];

for(const c of cases){
  const bundle=new URL(`../../${c.repo}/fieldwork-project.json.gz`,import.meta.url);
  const skip=existsSync(bundle)?false:`${c.repo} is not checked out beside this repository.`;
  test(`${c.repo}: "${c.workflow}" stratifies by ${c.stratum}, and agrees with the lab's check 58`,{skip},async()=>{
    const project=JSON.parse(gunzipSync(readFileSync(bundle)).toString('utf8'));
    const index=project.workflows.findIndex(w=>(w.document.workflow??w.document).name===c.workflow);
    assert.ok(index>=0,`the workflow "${c.workflow}"`);
    const workflow=validateWorkflow(workflowOfProject(project,index));
    const node=workflow.nodes.find(n=>n.type==='two_by_two'&&n.params.stratumColumn===c.stratum);
    assert.ok(node,`a Two-by-two table stratified by ${c.stratum}`);
    const result=(await executeWorkflow(workflow,async()=>[])).tables[node.id].twoByTwo;
    assert.equal(result.strata.column,c.stratum);
    assert.deepEqual(result.strata.strata.map(s=>s.value).sort(),c.strata,'the strata check 58 reads');
    const named=name=>result.estimates.find(e=>e.name===name);
    const or=named('odds ratio, Mantel-Haenszel');
    for(const [got,want] of [[or.value,c.or[0]],[or.lower,c.or[1]],[or.upper,c.or[2]]])assert.ok(Math.abs(got-want)<1e-9,`${got} against ${want}`);
    const rr=named('risk ratio, Mantel-Haenszel');
    if(c.rr===null)assert.equal(rr,undefined,'a case-control design reports no risk ratio');
    else assert.ok(Math.abs(rr.value-c.rr)<5e-5,`${rr.value} against ${c.rr}`);
    const testNamed=name=>result.tests.find(t=>t.name===name).statistic;
    assert.ok(Math.abs(testNamed('chi-square, Mantel-Haenszel, across strata')-c.mh)<1e-9);
    assert.ok(Math.abs(testNamed('Breslow-Day, odds ratios alike across strata')-c.bd)<1e-9);
    // The table output beside it receives the stratified table.
    assert.ok(workflow.edges.some(e=>e.from===node.id&&workflow.nodes.find(n=>n.id===e.to)?.type==='table_output'));
  });
}
