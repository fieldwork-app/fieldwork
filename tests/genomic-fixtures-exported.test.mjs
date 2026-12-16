/** THE GENOMIC FIXTURES THE LAB READS ARE BUILT BY THE GATE (TODO item 0, the practitioner 2026-12-16: *"Let's wrap up
 *  Phase B items as well in this batch"*). Phase B shipped three widgets -- Call mutations, Genetic distance and
 *  Phylogenetic tree -- and the lab's checks 75 to 77 recompute their fixtures. Those fixtures were written by a
 *  script of their own, `scripts/export-genomic-lab-fixtures.mjs`, that nothing called: `validate:fixtures` is a dry
 *  run over `export-validation-fixture.mjs`'s builders, so a widget whose code changed could no longer regenerate the
 *  lab's input and no check would say so. That is the failure the dry run exists to catch, and these three slipped
 *  past it.
 *
 *  The script names its builders in its own usage message, so this asks the script rather than reading its source. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

const script=new URL('../scripts/export-validation-fixture.mjs',import.meta.url).pathname;
// No arguments: it throws the usage line, which lists every builder it has. Cheap -- it builds nothing.
const usage=spawnSync(process.execPath,[script],{encoding:'utf8'}).stderr;

test('every Phase B genomic fixture the lab recomputes has a builder in the gate’s dry run',()=>{
  for(const fixtureId of ['call-mutations-001','genetic-distance-001','phylo-tree-001'])
    assert.ok(usage.includes(fixtureId),
      `${fixtureId} is read by a Validation Lab check but no builder exports it, so validate:fixtures cannot `
      +`regenerate it and a changed implementation would go unreported. Builders offered:\n${usage}`);
});
