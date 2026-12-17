import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {test} from 'node:test';

import {
  buildHxb2SdrmMask,
  computeGeneticDistances,
  computeGeneticDistancesWithKernel,
  projectAlignmentsToWindow,
} from '../build/genetic-distance.js';
import {
  HXB2_POL_GENES,
  alignQueryToReference,
  alignSetWithKernel,
  buildReferenceIndex,
  callMutationsFromAlignment,
  callMutationsOnSet,
  callMutationsOnSetWithKernel,
  reverseComplement,
} from '../build/pairwise-align-and-call.js';
import {parseFasta} from '../build/sequence-set.js';

// THE SEQUENCES THIS TEST READS are committed fixtures, with their accessions, licences and digests in
// tests/fixtures/steegen-2016-hiv-pol/provenance.json. They were read by absolute path from one author's own machine
// until 2026-12-16, so this test skipped silently on every other machine -- the parity it exists to show went
// unchecked in CI rather than failing there, which is the worse of the two.
const HXB2_PATH = new URL('./fixtures/steegen-2016-hiv-pol/hxb2-K03455.1.fasta', import.meta.url);
const STEEGEN_FASTA = new URL('./fixtures/steegen-2016-hiv-pol/steegen-2016-277-pol.fasta', import.meta.url);

function assertAlignmentsEqual(a, b, label) {
  assert.equal(b.queryId, a.queryId, `${label}: queryId`);
  assert.equal(b.strand, a.strand, `${label}: strand`);
  assert.equal(b.refStart1, a.refStart1, `${label}: refStart1`);
  assert.equal(b.refEnd1, a.refEnd1, `${label}: refEnd1`);
  assert.equal(b.queryEnd1, a.queryEnd1, `${label}: queryEnd1`);
  assert.equal(b.score, a.score, `${label}: score`);
  assert.equal(b.identityPercent, a.identityPercent, `${label}: identityPercent`);
  assert.equal(b.gapOpens, a.gapOpens, `${label}: gapOpens`);
  assert.equal(b.gapBases, a.gapBases, `${label}: gapBases`);
  assert.deepEqual(b.refAligned, a.refAligned, `${label}: refAligned`);
  assert.deepEqual([...b.insertions.entries()], [...a.insertions.entries()], `${label}: insertions`);
}

function assertDistResultsEqual(tsRes, wasmRes, label) {
  assert.equal(wasmRes.sequenceCount, tsRes.sequenceCount, `${label}: sequenceCount`);
  assert.equal(wasmRes.alignmentLength, tsRes.alignmentLength, `${label}: alignmentLength`);
  assert.equal(wasmRes.maskedSites, tsRes.maskedSites, `${label}: maskedSites`);
  assert.equal(wasmRes.totalPairs, tsRes.totalPairs, `${label}: totalPairs`);
  assert.equal(wasmRes.comparablePairs, tsRes.comparablePairs, `${label}: comparablePairs`);
  assert.equal(wasmRes.skippedLowOverlap, tsRes.skippedLowOverlap, `${label}: skippedLowOverlap`);
  assert.equal(wasmRes.saturatedPairs, tsRes.saturatedPairs, `${label}: saturatedPairs`);
  assert.equal(wasmRes.links.length, tsRes.links.length, `${label}: link count`);
  for (let i = 0; i < tsRes.links.length; i++) {
    const tl = tsRes.links[i];
    const wl = wasmRes.links[i];
    assert.equal(wl.source, tl.source, `${label}[${i}]: source`);
    assert.equal(wl.target, tl.target, `${label}[${i}]: target`);
    assert.equal(wl.overlapBp, tl.overlapBp, `${label}[${i}]: overlapBp`);
    assert.ok(Math.abs(wl.differences - tl.differences) <= 1e-4, `${label}[${i}]: diffs ${wl.differences} vs ${tl.differences}`);
    assert.ok(Math.abs(wl.distance - tl.distance) <= 1e-8, `${label}[${i}]: dist ${wl.distance} vs ${tl.distance}`);
  }
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('Rust/WASM vs TS parity & speed on 277 real Steegen GenBank HIV-1 pol sequences', () => {
  const hxb2 = parseFasta(readFileSync(HXB2_PATH, 'utf8'), {alphabet: 'dna'}).sequences[0].sequence;
  const steegen = parseFasta(readFileSync(STEEGEN_FASTA, 'utf8'), {alphabet: 'dna'});
  const panel = {accession: 'K03455.1', name: 'HIV-1 HXB2', sequence: hxb2, genes: HXB2_POL_GENES};

  // Warmup WASM instantiation once before timing
  alignSetWithKernel({...steegen, sequences: steegen.sequences.slice(0, 1)}, hxb2);

  // 1. Pairwise alignment parity & timing
  const t0 = performance.now();
  const idx = buildReferenceIndex(hxb2);
  const tsAlns = steegen.sequences.map(s => alignQueryToReference(idx, s.id, s.sequence));
  const tsAlignMs = performance.now() - t0;

  const t1 = performance.now();
  const wasmAlns = alignSetWithKernel(steegen, hxb2);
  const wasmAlignMs = performance.now() - t1;

  assert.equal(wasmAlns.length, 277);
  for (let i = 0; i < 277; i++) {
    assertAlignmentsEqual(tsAlns[i], wasmAlns[i], steegen.sequences[i].id);
  }

  // 2. End-to-end mutation calling parity
  const t2 = performance.now();
  const tsCalls = callMutationsOnSet(steegen, panel);
  const tsCallMs = performance.now() - t2;

  const t3 = performance.now();
  const wasmCalls = callMutationsOnSetWithKernel(steegen, panel);
  const wasmCallMs = performance.now() - t3;

  assert.deepEqual(wasmCalls, tsCalls, '277/277 mutation calls must match bit-for-bit');

  // 3. Pairwise genetic distance parity & timing across all 3 ambiguity modes + metrics
  const projected = projectAlignmentsToWindow(wasmAlns, 2253, 3554, 'HXB2');
  const sdrmMask = buildHxb2SdrmMask(2253, 3554);

  const t4 = performance.now();
  const tsTn93 = computeGeneticDistances(projected, {
    metric: 'tn93', ambiguityMode: 'resolve', maxDistance: 0.015, minOverlap: 500, siteMask: sdrmMask,
  });
  const tsDistMs = performance.now() - t4;

  const t5 = performance.now();
  const wasmTn93 = computeGeneticDistancesWithKernel(projected, {
    metric: 'tn93', ambiguityMode: 'resolve', maxDistance: 0.015, minOverlap: 500, siteMask: sdrmMask,
  });
  const wasmDistMs = performance.now() - t5;

  assertDistResultsEqual(tsTn93, wasmTn93, 'Steegen TN93 resolve <= 1.5%');
  assert.equal(wasmTn93.links.length, 3);

  // Verify average, skip, snp, p-distance on first 60 Steegen isolates (1,770 pairs, all links emitted)
  const sub60 = {...projected, sequences: projected.sequences.slice(0, 60)};
  for (const metric of ['tn93', 'snp', 'p-distance']) {
    for (const ambiguityMode of ['resolve', 'average', 'skip']) {
      const tsR = computeGeneticDistances(sub60, {metric, ambiguityMode, maxDistance: Infinity, minOverlap: 500, siteMask: sdrmMask});
      const waR = computeGeneticDistancesWithKernel(sub60, {metric, ambiguityMode, maxDistance: Infinity, minOverlap: 500, siteMask: sdrmMask});
      assertDistResultsEqual(tsR, waR, `Steegen-60 ${metric}/${ambiguityMode}`);
    }
  }

  console.log(
    `[Steegen 277 real isolates] ` +
    `Align: TS=${tsAlignMs.toFixed(1)}ms vs WASM=${wasmAlignMs.toFixed(1)}ms (${(tsAlignMs / wasmAlignMs).toFixed(1)}x) | ` +
    `Align+Call: TS=${tsCallMs.toFixed(1)}ms vs WASM=${wasmCallMs.toFixed(1)}ms (${(tsCallMs / wasmCallMs).toFixed(1)}x) | ` +
    `TN93 (38,226 pairs, Sanger IUPAC+gaps): TS=${tsDistMs.toFixed(1)}ms vs WASM=${wasmDistMs.toFixed(1)}ms (${(tsDistMs / wasmDistMs).toFixed(1)}x)`,
  );
});

test('Rust/WASM vs TS parity & speed on 1,000 x 1,050 bp TN93 (499,500 pairs)', () => {
  const rng = mulberry32(20261215);
  const BASES = ['A', 'C', 'G', 'T'];
  const AMBIG = ['R', 'Y', 'M', 'K', 'S', 'W'];
  const L = 1050;
  const N = 1000;
  const template = Array.from({length: L}, () => BASES[Math.floor(rng() * 4)]);
  const mask = new Uint8Array(L);
  for (let i = 0; i < 129; i++) mask[i * 8] = 1;

  // Scenario A: 1,000 canonical ungapped consensus genomes (2% divergence + 10 tight transmission pairs ~0.8%)
  const canonSeqs = [];
  for (let i = 0; i < N; i++) {
    const arr = template.slice();
    const rate = i < 20 ? 0.004 : 0.03;
    for (let k = 0; k < L; k++) {
      if (rng() < rate) arr[k] = BASES[Math.floor(rng() * 4)];
    }
    canonSeqs.push({
      id: `C_${i}`, description: '', sequence: arr.join(''), length: L,
      ungappedLength: L, gapCount: 0, ambiguousCount: 0, gcPercent: 50,
    });
  }
  const canonSet = {
    kind: 'sequence-set', alphabet: 'dna', aligned: true, alignmentStatus: 'declared-aligned',
    sequences: canonSeqs,
    summary: {
      sequenceCount: N, totalResidues: N * L, lengthMin: L, lengthMax: L, equalLength: true,
      hasGaps: false, totalGaps: 0, totalAmbiguous: 0, sequencesWithAmbiguity: 0, ambiguitySymbols: {},
    },
  };

  const t0 = performance.now();
  const tsCanon = computeGeneticDistances(canonSet, {
    metric: 'tn93', ambiguityMode: 'resolve', maxDistance: 0.015, minOverlap: 500, siteMask: mask,
  });
  const tsCanonMs = performance.now() - t0;

  const t1 = performance.now();
  const wasmCanon = computeGeneticDistancesWithKernel(canonSet, {
    metric: 'tn93', ambiguityMode: 'resolve', maxDistance: 0.015, minOverlap: 500, siteMask: mask,
  });
  const wasmCanonMs = performance.now() - t1;
  assertDistResultsEqual(tsCanon, wasmCanon, '1000x1050 canonical TN93');

  // Scenario B: 1,000 Sanger-like sequences with terminal gaps + IUPAC mixtures
  const sangerSeqs = canonSeqs.map((s, idx) => {
    const arr = s.sequence.split('');
    const lead = idx % 25;
    for (let k = 0; k < lead; k++) arr[k] = '-';
    for (let a = 0; a < 5; a++) {
      const pos = 30 + ((idx * 17 + a * 193) % (L - 40));
      arr[pos] = AMBIG[(idx + a) % AMBIG.length];
    }
    return {...s, id: `S_${idx}`, sequence: arr.join('')};
  });
  const sangerSet = {...canonSet, sequences: sangerSeqs};

  const t2 = performance.now();
  const tsSanger = computeGeneticDistances(sangerSet, {
    metric: 'tn93', ambiguityMode: 'resolve', maxDistance: 0.015, minOverlap: 500, siteMask: mask,
  });
  const tsSangerMs = performance.now() - t2;

  const t3 = performance.now();
  const wasmSanger = computeGeneticDistancesWithKernel(sangerSet, {
    metric: 'tn93', ambiguityMode: 'resolve', maxDistance: 0.015, minOverlap: 500, siteMask: mask,
  });
  const wasmSangerMs = performance.now() - t3;
  assertDistResultsEqual(tsSanger, wasmSanger, '1000x1050 Sanger IUPAC+gaps TN93');

  console.log(
    `[1,000 x 1,050 bp TN93 (499,500 pairs)] ` +
    `Canonical: TS=${tsCanonMs.toFixed(1)}ms vs WASM=${wasmCanonMs.toFixed(1)}ms (${(tsCanonMs / wasmCanonMs).toFixed(1)}x, links=${wasmCanon.links.length}) | ` +
    `Sanger IUPAC+gaps: TS=${tsSangerMs.toFixed(1)}ms vs WASM=${wasmSangerMs.toFixed(1)}ms (${(tsSangerMs / wasmSangerMs).toFixed(1)}x, links=${wasmSanger.links.length})`,
  );
});

test('Rust/WASM vs TS parity & speed on Ebola-scale 10 x 18,959 bp pairwise alignments', () => {
  const rng = mulberry32(20140501);
  const BASES = ['A', 'C', 'G', 'T'];
  const L = 18959;
  const ref = Array.from({length: L}, () => BASES[Math.floor(rng() * 4)]).join('');

  const seqs = [];
  for (let i = 0; i < 10; i++) {
    const arr = ref.slice(50, L - 50).split('');
    // ~0.5% SNPs + 1 deletion + 1 insertion
    for (let k = 0; k < arr.length; k++) {
      if (rng() < 0.005) arr[k] = BASES[Math.floor(rng() * 4)];
    }
    arr.splice(3000, 3);
    arr.splice(9000, 0, 'A', 'T', 'G');
    const raw = i === 9 ? reverseComplement(arr.join('')) : arr.join('');
    seqs.push({
      id: `EBOV_${i}`, description: '', sequence: raw, length: raw.length,
      ungappedLength: raw.length, gapCount: 0, ambiguousCount: 0, gcPercent: 41,
    });
  }
  const set = {
    kind: 'sequence-set', alphabet: 'dna', aligned: false, alignmentStatus: 'unaligned',
    sequences: seqs,
    summary: {
      sequenceCount: 10, totalResidues: seqs.reduce((a, s) => a + s.length, 0),
      lengthMin: seqs[0].length, lengthMax: seqs[0].length, equalLength: true,
      hasGaps: false, totalGaps: 0, totalAmbiguous: 0, sequencesWithAmbiguity: 0, ambiguitySymbols: {},
    },
  };

  const t0 = performance.now();
  const idx = buildReferenceIndex(ref);
  const tsAlns = seqs.map(s => alignQueryToReference(idx, s.id, s.sequence));
  const tsMs = performance.now() - t0;

  const t1 = performance.now();
  const wasmAlns = alignSetWithKernel(set, ref);
  const wasmMs = performance.now() - t1;

  for (let i = 0; i < 10; i++) {
    assertAlignmentsEqual(tsAlns[i], wasmAlns[i], `EBOV_${i}`);
  }
  assert.equal(wasmAlns[9].strand, '-');

  console.log(
    `[Ebola-scale 10 x 18,959 bp alignment] ` +
    `TS=${tsMs.toFixed(1)}ms (${(tsMs / 10).toFixed(1)}ms/genome) vs ` +
    `WASM=${wasmMs.toFixed(1)}ms (${(wasmMs / 10).toFixed(1)}ms/genome) (${(tsMs / wasmMs).toFixed(1)}x)`,
  );
});
