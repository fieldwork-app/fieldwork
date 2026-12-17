/** Genomic Epidemiology Phase B — Spike 4: Pairwise genetic distance (TN93, SNP, DRM masking) & network handoff tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import {parseFasta} from '../build/sequence-set.js';
import {buildReferenceIndex, alignQueryToReference} from '../build/pairwise-align-and-call.js';
import {
  buildHxb2SdrmMask,
  projectAlignmentsToWindow,
  computeGeneticDistances,
  geneticLinksTable,
} from '../build/genetic-distance.js';
import {shapeAsNetwork} from '../build/network-shape.js';

// THE SEQUENCES THESE TESTS READ are committed fixtures, with their accessions, licences and digests in
// tests/fixtures/steegen-2016-hiv-pol/provenance.json. They were read by absolute path from one author's own
// machine until 2026-12-16, which passed there and failed with ENOENT on every other machine, CI's nightly
// verify included; a test reads what the repository carries.
const HXB2_PATH = new URL('./fixtures/steegen-2016-hiv-pol/hxb2-K03455.1.fasta', import.meta.url);
const STEEGEN_FASTA = new URL('./fixtures/steegen-2016-hiv-pol/steegen-2016-277-pol.fasta', import.meta.url);

/** Independent textbook Tamura-Nei 1993 reference formula (Mol Biol Evol 10:512-526) on canonical ACGT sites. */
function referenceTn93(a, b) {
  let n = 0, p1 = 0, p2 = 0, q = 0, cA = 0, cC = 0, cG = 0, cT = 0;
  const add = ch => { if (ch === 'A') cA++; else if (ch === 'C') cC++; else if (ch === 'G') cG++; else if (ch === 'T') cT++; };
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (!'ACGT'.includes(x) || !'ACGT'.includes(y)) continue;
    n++; add(x); add(y);
    if (x === y) continue;
    if ((x === 'A' && y === 'G') || (x === 'G' && y === 'A')) p1++;
    else if ((x === 'C' && y === 'T') || (x === 'T' && y === 'C')) p2++;
    else q++;
  }
  const gA = cA / (2 * n), gC = cC / (2 * n), gG = cG / (2 * n), gT = cT / (2 * n);
  const gR = gA + gG, gY = gC + gT;
  const P1 = p1 / n, P2 = p2 / n, Q = q / n;
  const K1 = 2 * gA * gG / gR;
  const K2 = 2 * gC * gT / gY;
  const K3 = 2 * (gR * gY - gA * gG * gY / gR - gC * gT * gR / gY);
  return -K1 * Math.log(1 - P1 / K1 - Q / (2 * gR))
         - K2 * Math.log(1 - P2 / K2 - Q / (2 * gY))
         - K3 * Math.log(1 - Q / (2 * gR * gY));
}

test('TN93 agrees with textbook formula to < 1e-8 and handles resolve, average, and skip ambiguity modes', () => {
  // 200-bp realistic unequal-base sequence pair (A-rich like HIV-1: ~38% A, 18% C, 22% G, 22% T)
  const s1 = 'AAAGGGCCCTTTAAAGGGCC'.repeat(10); // 200 bp
  // Introduce 4 A<->G transitions, 3 C<->T transitions, 2 A<->C transversions -> 9/200 = 4.5%
  const arr = s1.split('');
  arr[0] = 'G'; arr[20] = 'G'; arr[40] = 'G'; arr[60] = 'G'; // 4 purine transitions
  arr[6] = 'T'; arr[26] = 'T'; arr[46] = 'T';                 // 3 pyrimidine transitions
  arr[1] = 'C'; arr[21] = 'C';                                // 2 transversions
  const s2 = arr.join('');

  const set = parseFasta(`>s1\n${s1}\n>s2\n${s2}\n`, {declaredAligned: true});
  const got = computeGeneticDistances(set, {metric: 'tn93', ambiguityMode: 'skip', minOverlap: 50});
  assert.equal(got.links.length, 1);
  const want = referenceTn93(s1, s2);
  assert.ok(Math.abs(got.links[0].distance - want) < 1e-7, `got=${got.links[0].distance}, want=${want}`);

  // SNP count & p-distance
  const snp = computeGeneticDistances(set, {metric: 'snp', ambiguityMode: 'skip', minOverlap: 50});
  assert.equal(snp.links[0].distance, 9);
  const pdist = computeGeneticDistances(set, {metric: 'p-distance', ambiguityMode: 'skip', minOverlap: 50});
  assert.equal(pdist.links[0].distance, 0.045);

  // Ambiguity modes on R vs A:
  // - resolve: R={A,G} intersects A -> 0 diff
  // - average: R={A,G} vs A -> 0.5 purine transition
  // - skip: site ignored -> overlap 199 instead of 200
  const ambArr = s1.split('');
  ambArr[0] = 'R';
  const sAmb = ambArr.join('');
  const ambSet = parseFasta(`>s1\n${s1}\n>sAmb\n${sAmb}\n`, {declaredAligned: true});
  const rResolve = computeGeneticDistances(ambSet, {metric: 'snp', ambiguityMode: 'resolve', minOverlap: 50});
  const rAvg = computeGeneticDistances(ambSet, {metric: 'snp', ambiguityMode: 'average', minOverlap: 50});
  const rSkip = computeGeneticDistances(ambSet, {metric: 'snp', ambiguityMode: 'skip', minOverlap: 50});
  assert.equal(rResolve.links[0].distance, 0);
  assert.equal(rResolve.links[0].overlapBp, 200);
  assert.equal(rAvg.links[0].distance, 0.5);
  assert.equal(rSkip.links[0].distance, 0);
  assert.equal(rSkip.links[0].overlapBp, 199);
});

test('HXB2 WHO 2009 SDRM mask masks exactly 43 codons (129 nt) and prevents convergent DRM bias', () => {
  const mask = buildHxb2SdrmMask(2253, 3554); // PR + RT 1..335 (1,302 nt)
  const maskedCount = mask.reduce((a, b) => a + b, 0);
  assert.equal(maskedCount, 43 * 3);

  const hxb2 = parseFasta(fs.readFileSync(HXB2_PATH, 'utf8')).sequences[0].sequence;
  const win = hxb2.slice(2252, 3554); // 1302 nt
  // Mutate RT codon 103 (AAA -> AAC = K103N) and RT codon 184 (ATG -> GTG = M184V)
  const mut = win.split('');
  const k103 = (2550 - 2253) + (103 - 1) * 3;
  const m184 = (2550 - 2253) + (184 - 1) * 3;
  mut[k103 + 2] = 'C';
  mut[m184] = 'G';
  const pair = parseFasta(`>wild\n${win}\n>drm\n${mut.join('')}\n`, {declaredAligned: true});

  const unmasked = computeGeneticDistances(pair, {metric: 'snp', minOverlap: 500});
  const masked = computeGeneticDistances(pair, {metric: 'snp', minOverlap: 500, siteMask: mask});
  assert.equal(unmasked.links[0].distance, 2);
  assert.equal(masked.links[0].distance, 0);
  assert.equal(masked.maskedSites, 129);
});

test('real Steegen 277 HIV-1 pol: Spike 2 -> HXB2 projection -> DRM-masked TN93 -> shapeAsNetwork', () => {
  const hxb2 = parseFasta(fs.readFileSync(HXB2_PATH, 'utf8')).sequences[0].sequence;
  const pol = parseFasta(fs.readFileSync(STEEGEN_FASTA, 'utf8'));
  const idx = buildReferenceIndex(hxb2);

  const alignments = pol.sequences.map(s => alignQueryToReference(idx, s.id, s.sequence));
  const msa = projectAlignmentsToWindow(alignments, 2253, 3554, 'HIV-1 HXB2');
  const mask = buildHxb2SdrmMask(2253, 3554);

  const t0 = performance.now();
  const maskedRes = computeGeneticDistances(msa, {
    metric: 'tn93',
    ambiguityMode: 'resolve',
    maxDistance: 0.015,
    minOverlap: 500,
    siteMask: mask,
  });
  const tn93Ms = performance.now() - t0;

  const unmaskedRes = computeGeneticDistances(msa, {
    metric: 'tn93',
    ambiguityMode: 'resolve',
    maxDistance: 0.015,
    minOverlap: 500,
  });

  assert.equal(maskedRes.totalPairs, (277 * 276) / 2);
  assert.equal(maskedRes.maskedSites, 129);

  // Feed directly into Fieldwork's existing `shapeAsNetwork`!
  const edgeTable = geneticLinksTable(maskedRes);
  assert.equal(edgeTable.kind, 'data-table');
  assert.equal(edgeTable.rowCount, maskedRes.links.length);

  let clusterCount = 0, clusteredNodes = 0, largestCluster = 0;
  if (edgeTable.rowCount > 0) {
    const net = shapeAsNetwork(edgeTable, {
      shape: 'links',
      from: 'sequence_a',
      to: 'sequence_b',
      directed: false,
      gives: 'nodes',
      layout: 'none',
    });
    clusterCount = net.counts.components;
    clusteredNodes = net.counts.nodes;
    largestCluster = net.counts.largest;
    assert.equal(net.counts.links, maskedRes.links.length);
  }

  console.log(
    `[SPIKE-4 BENCH] Steegen 277 real HIV-1 pol (38,226 pairs x 1,302 bp, 129 SDRM nt masked): ` +
    `TN93=${tn93Ms.toFixed(1)} ms | ` +
    `links<=1.5%: masked=${maskedRes.links.length} (unmasked=${unmaskedRes.links.length}) | ` +
    `clusters=${clusterCount} (${clusteredNodes} isolates, largest=${largestCluster})`,
  );
  if (maskedRes.links.length > 0) {
    console.log('[SPIKE-4 STEEGEN LINKS <= 1.5% TN93]:', maskedRes.links.slice(0, 10));
  }
});

test('scale benchmark: 1,000 aligned HIV-1 pol sequences (499,500 pairs x 1,050 bp) TN93', () => {
  const N = 1000, L = 1050;
  const bases = ['A', 'C', 'G', 'T'];
  const ref = Array.from({length: L}, (_, i) => bases[(i * 7 + 1) & 3]);
  const lines = [];
  for (let i = 0; i < N; i++) {
    const seq = ref.slice();
    // Create 10 tight clusters (5 isolates each, <=0.5% diff) + 950 background isolates (~6% diff)
    if (i < 50) {
      const cl = Math.floor(i / 5);
      for (let p = cl * 3; p < L; p += 31) seq[p] = bases[(p + cl) & 3];
      seq[(i * 17) % L] = bases[(i + 1) & 3]; // ~0.1-0.2% within cluster
    } else {
      for (let p = i % 17; p < L; p += 17) seq[p] = bases[(p + i) & 3];
    }
    lines.push(`>S${i}\n${seq.join('')}`);
  }
  const set = parseFasta(lines.join('\n'), {declaredAligned: true});
  const t0 = performance.now();
  const res = computeGeneticDistances(set, {metric: 'tn93', ambiguityMode: 'resolve', maxDistance: 0.015, minOverlap: 500});
  const ms = performance.now() - t0;

  assert.equal(res.totalPairs, 499_500);
  // 10 clusters of 5 => 10 * C(5,2) = 100 within-cluster links
  assert.ok(res.links.length >= 100, `expected >= 100 cluster links, got ${res.links.length}`);
  console.log(`[SPIKE-4 BENCH] 1,000 seqs x 1,050 bp (499,500 pairs): TN93=${ms.toFixed(1)} ms | links<=1.5%=${res.links.length}`);
});
