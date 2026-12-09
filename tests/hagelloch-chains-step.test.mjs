import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow} from '../build/core.js';
import {hagellochChainsExample} from '../build/hagelloch-example.js';

/** HAGELLOCH'S CHAINS BY THE STEP BUILT FOR THEM (the practitioner, 2026-12-06: "Hagelloch also has transmission
 *  chains"). Transmission chains' offspring must be the secondary cases the workflow already counts by hand, child by
 *  child, and its chains and generations are stated here as found. */
test('Transmission chains on Hagelloch: offspring equal the hand-counted secondary cases, every child placed',async()=>{
  const w=hagellochChainsExample();
  const run=await executeWorkflow(w,async()=>w.nodes.filter(n=>n.type==='study_area').map(n=>({subject:`urn:fieldwork:area:${n.id}`,predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'})));
  assert.deepEqual(run.unfinished??[],[]);
  const chains=run.tables.chains,secondary=run.tables.secondary;
  assert.ok(chains&&secondary);
  const by=(t,col)=>new Map(t.rows.map(r=>[r.key.case_ID,col in r.key?r.key[col]:r.value]));
  const offspring=by(chains,'offspring'),hand=by(secondary,'secondary_cases');
  assert.equal(offspring.size,188);
  let differ=0;for(const [id,n] of offspring)if(String(n)!==String(hand.get(id)??'0'))differ++;
  assert.equal(differ,0,'offspring and the hand-counted secondary cases differ');
  const generations=new Set(chains.rows.map(r=>r.key.generation));
  assert.ok(!generations.has(''),'every child is placed in a chain');
  const roots=chains.rows.filter(r=>r.key.generation==='0').length;
  const sizes=new Map(chains.rows.map(r=>[r.key.chain,Number(r.key.chain_size)]));
  // As found, 2026-12-08: the four children with no infector recorded each start a chain; one holds 173 of the 188.
  assert.equal(sizes.size,4);assert.equal(roots,4);
  assert.equal(Math.max(...sizes.values()),173);
  assert.equal(Math.max(...chains.rows.map(r=>Number(r.key.generation))),5);
});
