/** Genomic Epidemiology Phase B — Spike 1: SequenceSet unit tests & scale benchmarks. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import {
  parseFasta,
  assertAlignedNucleotide,
  sequenceSummaryTable,
  SequenceParseError,
} from '../build/sequence-set.js';

const INLINE_DATA_LIMIT = 100_000;
const PAYLOAD_PART_CHARS = 16_000_000;

test('parses wrapped CRLF GenBank-style DNA FASTA with IUPAC mixtures and gaps', () => {
  const fasta = [
    '>KT892975.1 13ZAGFKZA001 HIV-1 isolate pol gene',
    'atg cga\tryt---',
    'GGCCAA',
    '',
    '>KT892976.1 13ZAGFKZA002',
    'ATGCGACGT---GGCCAN',
  ].join('\r\n');

  const set = parseFasta(fasta, {
    reference: {accession: 'K03455.1', name: 'HIV-1 HXB2 pol', coordinateSystem: 'PR 1-99, RT 1-560'},
  });

  assert.equal(set.kind, 'sequence-set');
  assert.equal(set.alphabet, 'dna');
  assert.equal(set.aligned, true);
  assert.equal(set.alignmentStatus, 'inferred-gapped-equal-length');
  assert.equal(set.summary.sequenceCount, 2);
  assert.equal(set.summary.lengthMin, 18);
  assert.equal(set.summary.lengthMax, 18);
  assert.equal(set.summary.equalLength, true);
  assert.equal(set.summary.hasGaps, true);
  assert.equal(set.summary.totalGaps, 6);
  assert.equal(set.summary.totalAmbiguous, 3);
  assert.equal(set.summary.sequencesWithAmbiguity, 2);
  assert.deepEqual(set.summary.ambiguitySymbols, {R: 1, Y: 1, N: 1});
  assert.equal(set.sequences[0].id, 'KT892975.1');
  assert.equal(set.sequences[0].description, '13ZAGFKZA001 HIV-1 isolate pol gene');
  assert.equal(set.sequences[0].ungappedLength, 15);
  assert.equal(set.sequences[0].ambiguousCount, 2);
  // Canonical bases of seq 0: A,T,G,C,G,A,T,G,G,C,C,A,A = 13 bases; G+C = 7 -> 53.85%
  assert.equal(set.sequences[0].gcPercent, 53.85);

  assert.doesNotThrow(() => assertAlignedNucleotide(set, {minSequences: 2}));
});

test('equal-length ungapped sequences stay unaligned until declared aligned', () => {
  const fasta = '>s1\nACGTACGT\n>s2\nACGTTCGT\n';
  const undeclared = parseFasta(fasta);
  assert.equal(undeclared.summary.equalLength, true);
  assert.equal(undeclared.summary.hasGaps, false);
  assert.equal(undeclared.aligned, false);
  assert.equal(undeclared.alignmentStatus, 'unaligned');
  assert.throws(() => assertAlignedNucleotide(undeclared), err => err.code === 'unequal-lengths');

  const declared = parseFasta(fasta, {declaredAligned: true});
  assert.equal(declared.aligned, true);
  assert.equal(declared.alignmentStatus, 'declared-aligned');
  assert.doesNotThrow(() => assertAlignedNucleotide(declared, {minSequences: 2}));
});

test('detects RNA and protein alphabets cleanly', () => {
  const rna = parseFasta('>r1\nAUGCGAU---\n>r2\nAUGCGAU---\n');
  assert.equal(rna.alphabet, 'rna');
  assert.equal(rna.sequences[0].gcPercent, 42.86);

  const protein = parseFasta('>p1\nPQITLWQRPLVTIKIGGQLK*\n');
  assert.equal(protein.alphabet, 'protein');
  assert.equal(protein.sequences[0].gcPercent, null);
  assert.throws(() => assertAlignedNucleotide(protein), err => err.code === 'invalid-character');
});

test('hard stops refuse malformed inputs with actionable error codes', () => {
  const cases = [
    ['empty', '   \n\t  ', {}, 'empty-input'],
    ['FASTQ raw reads', '@READ1\nACGT\n+\nIIII\n', {}, 'fastq-not-fasta'],
    ['CSV accidentally uploaded', 'sample_id,district,cases\nS1,Kenema,12\n', {}, 'missing-header'],
    ['empty header ID', '>   \nACGT\n', {}, 'empty-id'],
    ['duplicate IDs', '>S1\nACGT\n>S2\nACGT\n>S1 duplicate\nTGCA\n', {}, 'duplicate-id'],
    ['empty sequence body', '>S1\n>S2\nACGT\n', {}, 'empty-sequence'],
    ['trailing empty sequence', '>S1\nACGT\n>S2\n', {}, 'empty-sequence'],
    ['mixed T and U', '>S1\nACGTU\n', {}, 'mixed-t-and-u'],
    ['dot gap character', '>S1\nACGT..TG\n', {}, 'invalid-character'],
    ['explicit DNA alphabet rejects protein', '>P1\nPQITLWQR\n', {alphabet: 'dna'}, 'invalid-character'],
    ['declared aligned rejects unequal lengths', '>S1\nACGT\n>S2\nACGTTA\n', {declaredAligned: true}, 'unequal-lengths'],
    ['sequence count limit', '>S1\nACGT\n>S2\nACGT\n', {maxSequences: 1}, 'size-limit'],
  ];

  for (const [label, input, opts, expectedCode] of cases) {
    assert.throws(
      () => parseFasta(input, opts),
      err => {
        assert.ok(err instanceof SequenceParseError, `${label}: expected SequenceParseError`);
        assert.equal(err.code, expectedCode, `${label}: expected ${expectedCode}, got ${err.code} (${err.message})`);
        return true;
      },
      label,
    );
  }
});

test('sequenceSummaryTable produces a valid Fieldwork DataTable', () => {
  const set = parseFasta('>KT892975.1 ZAF_KZN\nATGC--RY\n>KT892976.1 ZAF_GP\nATGCGCTG\n', {declaredAligned: true});
  const table = sequenceSummaryTable(set);
  assert.equal(table.kind, 'data-table');
  assert.equal(table.valueField, 'ungapped_length');
  assert.equal(table.unit, 'bp');
  assert.deepEqual(table.record, {one: 'sequence', many: 'sequences'});
  assert.deepEqual(table.primaryKey, ['sequence_id']);
  assert.equal(table.rowCount, 2);
  assert.equal(table.rows[0].key.sequence_id, 'KT892975.1');
  assert.equal(table.rows[0].key.gap_count, '2');
  assert.equal(table.rows[0].key.ambiguous_count, '2');
  assert.equal(table.rows[0].value, 6);
  assert.equal(table.rows[1].value, 8);
});

/** Deterministic synthetic alignment generator with realistic mutation/IUPAC/gap rates. */
function makeSyntheticFasta(count, length, {ambigEvery = 250, gapEvery = 500, wrap = 80} = {}) {
  const bases = ['A', 'C', 'G', 'T'];
  const ambigs = ['R', 'Y', 'M', 'K', 'S', 'W', 'N'];
  // Build one reference consensus then apply deterministic point differences per sequence.
  const ref = new Array(length);
  for (let i = 0; i < length; i++) ref[i] = bases[(i * 7 + 3) & 3];
  const parts = [];
  for (let s = 0; s < count; s++) {
    const seq = ref.slice();
    // 1% substitutions + realistic Sanger IUPAC mixtures & short gaps.
    for (let p = s % 97; p < length; p += 97) seq[p] = bases[(p + s) & 3];
    for (let p = (s * 13) % ambigEvery; p < length; p += ambigEvery) seq[p] = ambigs[(p + s) % ambigs.length];
    if (s % 5 === 0) {
      for (let p = (s * 19) % gapEvery; p < Math.min(length, ((s * 19) % gapEvery) + 3); p++) seq[p] = '-';
    }
    const raw = seq.join('');
    parts.push(`>SEQ_${String(s + 1).padStart(4, '0')} synthetic_isolate_${s + 1}`);
    for (let o = 0; o < raw.length; o += wrap) parts.push(raw.slice(o, o + wrap));
  }
  return parts.join('\n') + '\n';
}

test('scale benchmark: HIV-1 pol (300 x 1,050 bp) and Ebola Makona (1,610 x 18,959 bp)', () => {
  const workloads = [
    {name: 'HIV-1 pol (300 x 1,050 bp)', count: 300, length: 1_050},
    {name: 'Ebola Makona (1,610 x 18,959 bp)', count: 1_610, length: 18_959},
  ];

  for (const w of workloads) {
    const fasta = makeSyntheticFasta(w.count, w.length);

    const t0 = performance.now();
    const set = parseFasta(fasta, {declaredAligned: true});
    const parseMs = performance.now() - t0;

    const t1 = performance.now();
    const table = sequenceSummaryTable(set);
    const tableMs = performance.now() - t1;

    const t2 = performance.now();
    const json = JSON.stringify(set);
    const stringifyMs = performance.now() - t2;

    const t3 = performance.now();
    const roundTripped = JSON.parse(json);
    const jsonParseMs = performance.now() - t3;

    const t4 = performance.now();
    const gz = gzipSync(Buffer.from(json, 'utf8'));
    const gzipMs = performance.now() - t4;

    const offloadedToPayloadStore = json.length >= INLINE_DATA_LIMIT;
    const idbParts = Math.max(1, Math.ceil(json.length / PAYLOAD_PART_CHARS));

    assert.equal(roundTripped.summary.sequenceCount, w.count);
    assert.equal(table.rowCount, w.count);
    assert.equal(offloadedToPayloadStore, true);

    console.log(
      `[SPIKE-1 BENCH] ${w.name}: ` +
      `fasta=${(fasta.length / 1e6).toFixed(2)} MB | ` +
      `parse=${parseMs.toFixed(1)} ms | ` +
      `summaryTable=${tableMs.toFixed(1)} ms | ` +
      `JSON=${(json.length / 1e6).toFixed(2)} MB (stringify=${stringifyMs.toFixed(1)} ms, parse=${jsonParseMs.toFixed(1)} ms, IDB parts=${idbParts}) | ` +
      `gzip=${(gz.length / 1e6).toFixed(2)} MB (${gzipMs.toFixed(1)} ms)`,
    );
  }
});
