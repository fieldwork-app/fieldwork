import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow} from '../build/core.js';
import {hagellochPeopleExample} from '../build/hagelloch-example.js';

// WHO FELL ILL, DESCRIBED (TODO 0.232: descriptive statistics in the worked examples, built-ins first; the practitioner:
// "beginning with built ins"). Hagelloch's 188 children: age, and complications, by gender and by school class. The
// expected numbers were worked out apart from Fieldwork, in numpy on examples/hagelloch-1861/cases.json (sample standard
// deviation; quartiles by numpy's default, R's type 7). Gender is blank for 11 children, who are their own group;
// complications is "yes" for every child, as the source holds it, so it is one category at 100%.
const at=(table,{column,group,by,statistic,value})=>table.rows.find(r=>r.key.column===column&&r.key[by]===group
  &&r.key.statistic===statistic&&(value===undefined||r.key.value===value))?.value;
const close=(a,b,what)=>assert.ok(a!==undefined&&Math.abs(a-b)<5e-4,`${what}: ${a}, expected ${b}`);

const tableOf=async id=>{
  const run=await executeWorkflow(hagellochPeopleExample(),async()=>[]);
  const table=run.outputs.find(o=>o.nodeId===id);
  assert.ok(table?.rows,`${id} made a table`);
  return table;
};

test('ages by gender: 83 girls, 94 boys and 11 not recorded, as numpy gives them', async () => {
  const t=await tableOf('describe-gender-table');
  for(const [group,[n,mean,sd,median,q1,q3,min,max]] of Object.entries({
    f:[83,6.747,4.039,7,3,10,0,15],m:[94,7.0851,4.4327,7,3,11,0,14],'not recorded':[11,8,5.2726,11,3.5,12.5,0,13]})){
    const s=statistic=>at(t,{column:'age',group,by:'gender',statistic});
    assert.equal(s('n'),n,`${group} n`);
    close(s('mean'),mean,`${group} mean`);close(s('standard deviation'),sd,`${group} sd`);
    for(const [statistic,v] of [['median',median],['lower quartile',q1],['upper quartile',q3],['minimum',min],['maximum',max]])
      close(s(statistic),v,`${group} ${statistic}`);
  }
  assert.equal(at(t,{column:'complications',group:'All',by:'gender',statistic:'percent',value:'yes'}),100);
});

test('ages by school class: 90 pre-school, 30 in the first class, 68 in the second', async () => {
  const t=await tableOf('describe-class-table');
  for(const [group,[n,mean,median,q1,q3]] of Object.entries({'0':[90,3.0778,3,2,4],'1':[30,7.9333,8,7,9],'2':[68,11.75,12,11,13]})){
    const s=statistic=>at(t,{column:'age',group,by:'class',statistic});
    assert.equal(s('n'),n,`class ${group} n`);
    close(s('mean'),mean,`class ${group} mean`);close(s('median'),median,`class ${group} median`);
    close(s('lower quartile'),q1,`class ${group} q1`);close(s('upper quartile'),q3,`class ${group} q3`);
  }
});
