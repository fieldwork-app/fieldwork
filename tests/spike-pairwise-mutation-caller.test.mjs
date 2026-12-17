/** Genomic Epidemiology Phase B — Spike 2: Pairwise reference aligner & mutation caller verification.
 *
 *  Tests both synthetic edge cases (reverse-complement, indels, frameshifts, IUPAC mixtures, NNN)
 *  and full end-to-end validation of all 277 real GenBank HIV-1 pol sequences (Steegen et al. 2016,
 *  KT892975-KT893251) against HXB2 (K03455.1) and the WHO 2009 SDRM list (Bennett et al. 2009).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import {parseFasta} from '../build/sequence-set.js';
import {
  HXB2_POL_GENES,
  buildReferenceIndex,
  alignQueryToReference,
  callMutationsFromAlignment,
  callMutationsOnSet,
  mutationCallsTable,
  reverseComplement,
} from '../build/pairwise-align-and-call.js';

// THE SEQUENCES THESE TESTS READ are committed fixtures, with their accessions, licences and digests in
// tests/fixtures/steegen-2016-hiv-pol/provenance.json. They were read by absolute path from one author's own
// machine until 2026-12-16, which passed there and failed with ENOENT on every other machine, CI's nightly
// verify included; a test reads what the repository carries.
const HXB2_PATH = new URL('./fixtures/steegen-2016-hiv-pol/hxb2-K03455.1.fasta', import.meta.url);
const STEEGEN_FASTA = new URL('./fixtures/steegen-2016-hiv-pol/steegen-2016-277-pol.fasta', import.meta.url);
const STEEGEN_CSV = new URL('./fixtures/steegen-2016-hiv-pol/steegen-2016-277-isolates.csv', import.meta.url);

/** Complete WHO 2009 Surveillance Drug Resistance Mutation (SDRM) list (Bennett et al., PLoS ONE 2009, Table 1). */
const WHO_2009_SDRM = {
  PI: new Set([
    'L23I','L24I','D30N','V32I','M46I','M46L','I47V','I47A','G48V','G48M','I50V','I50L',
    'F53L','F53Y','I54V','I54L','I54M','I54A','I54T','I54S','G73S','G73T','G73C','G73A',
    'L76V','V82A','V82T','V82F','V82S','V82C','V82M','V82L','N83D','I84V','I84A','I84C',
    'I85V','N88D','N88S','L90M',
  ]),
  NRTI: new Set([
    'M41L','K65R','D67N','D67G','D67E','T69D','T69ins','K70R','K70E','L74V','L74I',
    'V75M','V75T','V75A','V75S','F77L','Y115F','F116Y','Q151M','M184V','M184I',
    'L210W','T215Y','T215F','T215I','T215S','T215C','T215D','T215V','T215E',
    'K219Q','K219E','K219N','K219R',
  ]),
  NNRTI: new Set([
    'L100I','K101E','K101P','K103N','K103S','V106M','V106A','V179F','Y181C','Y181I','Y181V',
    'Y188L','Y188H','Y188C','G190A','G190S','G190E','P225H','M230L',
  ]),
};

function parseCsvSimple(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  return lines.slice(1).map(line => {
    const out = {};
    let i = 0, col = 0;
    while (col < headers.length) {
      if (line[i] === '"') {
        const end = line.indexOf('"', i + 1);
        out[headers[col++]] = line.slice(i + 1, end);
        i = end + 2;
      } else {
        const next = line.indexOf(',', i);
        if (next === -1) {
          out[headers[col++]] = line.slice(i);
          break;
        }
        out[headers[col++]] = line.slice(i, next);
        i = next + 1;
      }
    }
    return out;
  });
}

test('synthetic edge cases: IUPAC mixture, reverse complement, 3-bp deletion, frameshift, and NNN', () => {
  const hxb2 = parseFasta(fs.readFileSync(HXB2_PATH, 'utf8')).sequences[0].sequence;
  const index = buildReferenceIndex(hxb2);
  // Extract PR + first 250 codons of RT (1-based 2253..3299 = 1047 nt)
  const wild = hxb2.slice(2252, 3299);

  // 1. K103N mixture (RT codon 103 in HXB2 is AAA -> AAW expands to {AAA=K, AAT=N})
  const rtOffsetInWild = 2549 - 2252; // 297
  const k103Pos = rtOffsetInWild + (103 - 1) * 3;
  assert.equal(wild.slice(k103Pos, k103Pos + 3), 'AAA');
  const mixedSeq = wild.slice(0, k103Pos) + 'AAW' + wild.slice(k103Pos + 3);
  const alnMix = alignQueryToReference(index, 'mix', mixedSeq);
  const callMix = callMutationsFromAlignment(hxb2, HXB2_POL_GENES, alnMix);
  assert.equal(callMix.strand, '+');
  assert.deepEqual(callMix.genes.RT.mutations, ['K103N']);
  assert.deepEqual(callMix.genes.RT.mixtureMutations, ['K103N']);

  // 2. Reverse-complement detection recovers exact same mutation
  const rcAln = alignQueryToReference(index, 'rc', reverseComplement(mixedSeq));
  const rcCall = callMutationsFromAlignment(hxb2, HXB2_POL_GENES, rcAln);
  assert.equal(rcCall.strand, '-');
  assert.deepEqual(rcCall.genes.RT.mutations, ['K103N']);

  // 3. In-frame 3-bp deletion at RT codon 67 (D67del)
  const d67Pos = rtOffsetInWild + (67 - 1) * 3;
  const delSeq = wild.slice(0, d67Pos) + wild.slice(d67Pos + 3);
  const delCall = callMutationsFromAlignment(hxb2, HXB2_POL_GENES, alignQueryToReference(index, 'del', delSeq));
  assert.deepEqual(delCall.genes.RT.deletions, ['D67del']);
  assert.deepEqual(delCall.genes.RT.frameshifts, []);

  // 4. 1-bp deletion at RT codon 67 is flagged as frameshift (not silent nonsense mutations!)
  const fsSeq = wild.slice(0, d67Pos + 1) + wild.slice(d67Pos + 2);
  const fsCall = callMutationsFromAlignment(hxb2, HXB2_POL_GENES, alignQueryToReference(index, 'fs', fsSeq));
  assert.ok(fsCall.genes.RT.frameshifts.length > 0, 'expected frameshift to be flagged');

  // 5. NNN codon at RT codon 103 is recorded as ambiguous, NOT called as mutations
  const nnnSeq = wild.slice(0, k103Pos) + 'NNN' + wild.slice(k103Pos + 3);
  const nnnCall = callMutationsFromAlignment(hxb2, HXB2_POL_GENES, alignQueryToReference(index, 'nnn', nnnSeq));
  assert.deepEqual(nnnCall.genes.RT.mutations, []);
  assert.deepEqual(nnnCall.genes.RT.ambiguousCodons, [103]);

  // 6. Unphased 2-base mixture RTR at RT codon 75: flagged ambiguous in strict-phased, expanded in permissive
  const v75Pos = rtOffsetInWild + (75 - 1) * 3;
  const rtrSeq = wild.slice(0, v75Pos) + 'RTR' + wild.slice(v75Pos + 3);
  const rtrAln = alignQueryToReference(index, 'rtr', rtrSeq);
  const strictCall = callMutationsFromAlignment(hxb2, HXB2_POL_GENES, rtrAln, '', 'strict-phased');
  assert.deepEqual(strictCall.genes.RT.mutations, []);
  assert.deepEqual(strictCall.genes.RT.ambiguousCodons, [75]);
  const permCall = callMutationsFromAlignment(hxb2, HXB2_POL_GENES, rtrAln, '', 'permissive');
  assert.deepEqual(permCall.genes.RT.mutations, ['V75I', 'V75M']);
});

test('real GenBank Steegen et al. 2016: 277 HIV-1 pol sequences vs HXB2 and Table 2 WHO 2009 SDRMs', () => {
  const hxb2 = parseFasta(fs.readFileSync(HXB2_PATH, 'utf8')).sequences[0].sequence;
  const polSet = parseFasta(fs.readFileSync(STEEGEN_FASTA, 'utf8'));
  const expectedRows = parseCsvSimple(fs.readFileSync(STEEGEN_CSV, 'utf8'));
  assert.equal(polSet.sequences.length, 277);
  assert.equal(expectedRows.length, 277);

  const t0 = performance.now();
  const calls = callMutationsOnSet(polSet, {
    accession: 'K03455.1',
    name: 'HIV-1 HXB2',
    sequence: hxb2,
    genes: [...HXB2_POL_GENES],
  });
  const totalMs = performance.now() - t0;

  const t1 = performance.now();
  const table = mutationCallsTable(calls, ['PR', 'RT']);
  const tableMs = performance.now() - t1;
  assert.equal(table.rowCount, 277);

  const byAcc = new Map(calls.map(c => [c.id, c]));
  const mismatches = [];
  let exactMatches = 0;
  let totalFrameshifts = 0;
  let totalStops = 0;
  let mixtureSdrmCount = 0;

  const normList = str => (str === 'None' || !str ? [] : str.split(/,\s*/).map(s => s.trim()).filter(Boolean).sort());

  for (const row of expectedRows) {
    const call = byAcc.get(row.accession);
    assert.ok(call, `missing call for ${row.accession}`);
    totalFrameshifts += call.genes.PR.frameshifts.length + call.genes.RT.frameshifts.length;
    totalStops += call.genes.PR.stopCodons.length + call.genes.RT.stopCodons.length;

    const rtAll = [...call.genes.RT.mutations, ...call.genes.RT.insertions];
    const gotPI = call.genes.PR.mutations.filter(m => WHO_2009_SDRM.PI.has(m)).sort();
    const gotNRTI = rtAll.filter(m => WHO_2009_SDRM.NRTI.has(m)).sort();
    const gotNNRTI = rtAll.filter(m => WHO_2009_SDRM.NNRTI.has(m)).sort();

    const mixSet = new Set([...call.genes.PR.mixtureMutations, ...call.genes.RT.mixtureMutations]);
    for (const m of [...gotPI, ...gotNRTI, ...gotNNRTI]) if (mixSet.has(m)) mixtureSdrmCount++;

    const wantPI = normList(row.pi_mutations);
    const wantNRTI = normList(row.nrti_mutations);
    const wantNNRTI = normList(row.nnrti_mutations);

    if (
      JSON.stringify(gotPI) === JSON.stringify(wantPI) &&
      JSON.stringify(gotNRTI) === JSON.stringify(wantNRTI) &&
      JSON.stringify(gotNNRTI) === JSON.stringify(wantNNRTI)
    ) {
      exactMatches++;
    } else {
      mismatches.push({
        accession: row.accession,
        sample_id: row.sample_id,
        strand: call.strand,
        identity: call.identityPercent,
        got: {PI: gotPI, NRTI: gotNRTI, NNRTI: gotNNRTI},
        want: {PI: wantPI, NRTI: wantNRTI, NNRTI: wantNNRTI},
      });
    }
  }

  console.log(
    `[SPIKE-2 BENCH] Steegen 277 real HIV-1 pol: ` +
    `align+call=${totalMs.toFixed(1)} ms (${(totalMs / 277).toFixed(2)} ms/seq) | ` +
    `table=${tableMs.toFixed(1)} ms | ` +
    `exactMatches=${exactMatches}/277 | ` +
    `mixtureSDRMs=${mixtureSdrmCount} | ` +
    `frameshifts=${totalFrameshifts} | stops=${totalStops}`,
  );
  if (mismatches.length > 0) {
    console.log('[SPIKE-2 MISMATCHES]:', JSON.stringify(mismatches, null, 2));
  }
  assert.equal(exactMatches, 277, `Expected 277/277 exact SDRM matches, got ${exactMatches}/277 (${mismatches.length} mismatches)`);
});
