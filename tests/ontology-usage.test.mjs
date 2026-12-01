// THE ONTOLOGY USAGE CHECK reads what code says the way code says it (scripts/validate-ontology-usage.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const listed=()=>{
  const out=execFileSync(process.execPath,['scripts/validate-ontology-usage.mjs','--list'],{encoding:'utf8'});
  const list=name=>(out.split(`\n${name}:\n`)[1]??'').split('\n')[0].split(',').map(t=>t.trim()).filter(Boolean);
  return {unsaid:list('unsaid'),implemented:list('implemented'),proposed:list('proposed')};
};

test('a port type is said by the name evidence.ts builds for it',()=>{
  // fw:SatelliteFilesPort is written nowhere literally: portTypeTerm('satellite-files') builds it.
  const {unsaid,implemented}=listed();
  for(const term of ['SatelliteFilesPort','SatelliteProductPort','DesignPort','GroundPort']){
    assert.ok(!unsaid.includes(term),`${term} counted as unsaid`);
    assert.ok(!implemented.includes(term),`${term} counted as implemented and unsaid`);
  }
});

test('a pinned ruleset says the fw: terms it computes, and not its column labels',()=>{
  const {unsaid,proposed}=listed();
  // The 7-1-7 ruleset computes fw:daysToDetect; it labels a column "Detection", which is not the class fw:Detection.
  assert.ok(!unsaid.includes('daysToDetect'));
  for(const term of ['Detection','Emergence','Notification'])assert.ok(!proposed.includes(term),`${term} read from a label`);
});
