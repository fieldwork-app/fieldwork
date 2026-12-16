#!/usr/bin/env node
/** Export Genomic Epidemiology Phase B validation fixtures (Checks 73, 74, 75) from Fieldwork spike modules
 *  into validation-lab/content/fixtures/ using schema fieldwork/validation-fixture/1. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {parseFasta} from '../build/sequence-set.js';
import {
  HXB2_POL_GENES,
  buildReferenceIndex,
  alignQueryToReference,
  callMutationsFromAlignment,
  reverseComplement,
} from '../build/pairwise-align-and-call.js';
import {
  buildHxb2SdrmMask,
  projectAlignmentsToWindow,
  computeGeneticDistances,
} from '../build/genetic-distance.js';
import {parseNewick, parseAuspiceJson, phyloTipTable} from '../build/phylo-tree.js';
import {computationOf} from './computation-digest.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const APP_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
// WHERE THE LAB AND THE SEQUENCES ARE, ON THIS MACHINE OR ANY OTHER (PR #60 review, 2026-12-16): one person's home
// directory was written into the script, so it ran nowhere else. Each is an environment variable with a default
// beside this repository, as the other exporters find their examples.
const beside = (...parts) => path.resolve(ROOT, '..', ...parts);
const LAB_FIXTURES = process.env.FIELDWORK_LAB_FIXTURES ?? beside('validation-lab', 'content', 'fixtures');
const SEQUENCES = process.env.FIELDWORK_HIV_POL_FASTA ?? beside('data-downloads', 'steegen-2016-hiv-pol-fasta');
const HXB2_PATH = path.join(SEQUENCES, 'hxb2-K03455.1.fasta');
const STEEGEN_FASTA = path.join(SEQUENCES, 'steegen-2016-277-pol.fasta');
for (const [what, where] of [['The lab', LAB_FIXTURES], ['The sequences', SEQUENCES]])
  if (!fs.existsSync(where)) throw new Error(`${what} is not checked out beside this repository: ${where}. `
    + 'Set FIELDWORK_LAB_FIXTURES or FIELDWORK_HIV_POL_FASTA to say where it is.');

// THE DIGEST THE PARITY VALIDATOR READS (PR #60 review, 2026-12-16): it was the files' bytes concatenated, and the
// validator takes each path, a NUL, its bytes and a NUL, so every check reported computation-changed from the day it
// was written. One function, computationOf, gives both the file list and the digest.
const computationFor = implementation => {
  const computed = computationOf(implementation);
  if (!computed || computed.sha256 === null) throw new Error(`No computing files found for ${implementation}`);
  return computed;
};
const canonicalJson = v => {
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}';
  return JSON.stringify(v);
};
const writeVerifiedFixture = (filename, obj) => {
  const digest = crypto.createHash('sha256').update(Buffer.from(canonicalJson(obj), 'utf8')).digest('hex');
  const full = {...obj, integrity: {algorithm: 'sha256-canonical-json', value: digest}};
  fs.writeFileSync(path.join(LAB_FIXTURES, filename), JSON.stringify(full, null, 2) + '\n');
  console.log(`wrote ${filename} (sha256-canonical-json=${digest.slice(0, 12)}…)`);
};
const nowIso = new Date().toISOString();

const hxb2Full = parseFasta(fs.readFileSync(HXB2_PATH, 'utf8')).sequences[0].sequence;
const polSet = parseFasta(fs.readFileSync(STEEGEN_FASTA, 'utf8'));
const polById = new Map(polSet.sequences.map(s => [s.id, s]));
const hxb2Index = buildReferenceIndex(hxb2Full);

// =========================================================================
// 1. call-mutations-001.json (Check 73)
// =========================================================================
const wildPol = hxb2Full.slice(2252, 3299); // PR 1..99 + RT 1..250 (1,047 nt)
const rtOff = 2549 - 2252; // 297
const spliceCodon = (seq, rtCodon1, replacement) => {
  const pos = rtOff + (rtCodon1 - 1) * 3;
  return seq.slice(0, pos) + replacement + seq.slice(pos + 3);
};

const syntheticCases = [
  {name: 'hxb2-wild-type', sequence: wildPol, policy: 'strict-phased'},
  {name: 'rt-k103n-mixture-aaw', sequence: spliceCodon(wildPol, 103, 'AAW'), policy: 'strict-phased'},
  {name: 'rt-k103n-reverse-complement', sequence: reverseComplement(spliceCodon(wildPol, 103, 'AAC')), policy: 'strict-phased'},
  {name: 'rt-v75-rtr-strict-phased', sequence: spliceCodon(wildPol, 75, 'RTR'), policy: 'strict-phased'},
  {name: 'rt-v75-rtr-permissive', sequence: spliceCodon(wildPol, 75, 'RTR'), policy: 'permissive'},
  {name: 'rt-d67-3bp-deletion', sequence: spliceCodon(wildPol, 67, ''), policy: 'strict-phased'},
  {name: 'rt-t69-3bp-insertion', sequence: wildPol.slice(0, rtOff + 69 * 3) + 'AGC' + wildPol.slice(rtOff + 69 * 3), policy: 'strict-phased'},
  {name: 'rt-k103-nnn-ambiguous', sequence: spliceCodon(wildPol, 103, 'NNN'), policy: 'strict-phased'},
];

// 5 real public-domain GenBank isolates from Steegen et al. 2016 Table 2 (INSDC)
const realIds = [
  {id: 'KT893006.1', publishedSdrm: {PI: [], NRTI: [], NNRTI: ['L100I']}},
  {id: 'KT893009.1', publishedSdrm: {PI: [], NRTI: ['D67N', 'K65R'], NNRTI: ['K103N', 'V106M', 'Y181C']}},
  {id: 'KT893038.1', publishedSdrm: {PI: [], NRTI: ['M184V'], NNRTI: ['G190S']}},
  {id: 'KT893090.1', publishedSdrm: {PI: ['V32I'], NRTI: [], NNRTI: []}},
  {id: 'KT893126.1', publishedSdrm: {PI: [], NRTI: ['K65R', 'M184V'], NNRTI: ['K101E', 'Y181C', 'G190A']}},
];

const callFixture = {
  schema: 'fieldwork/validation-fixture/1',
  fixtureId: 'call-mutations-001',
  exportedAt: nowIso,
  application: {name: 'Fieldwork', version: APP_VERSION},
  operation: {
    widget: 'urn:fieldwork:widget:call_mutations',
    release: '0.1.0',
    label: 'Call mutations: pairwise reference aligner and IUPAC codon translation',
    implementation: 'src/sequence-set.ts; src/pairwise-align-and-call.ts#alignQueryToReference, callMutationsFromAlignment; kernel/src/lib.rs',
    computation: computationFor('src/sequence-set.ts; src/pairwise-align-and-call.ts#alignQueryToReference, callMutationsFromAlignment; kernel/src/lib.rs'),
  },
  declaredParameters: {
    referenceAccession: 'K03455.1',
    referenceWindow1Based: [2253, 4229],
    genes: [
      {name: 'PR', start1: 2253, end1: 2549},
      {name: 'RT', start1: 2550, end1: 4229},
    ],
    semantics: 'Semi-global banded Gotoh alignment against HXB2 K03455.1; strict-phased rejects codons with >= 2 ambiguous IUPAC bases yielding > 1 distinct AA; insertions use <ref><pos>ins and deletions <ref><pos>del.',
  },
  source: 'Synthetic HXB2 pol edge cases plus five public-domain GenBank HIV-1 pol sequences from Steegen et al. 2016 (PLoS ONE, CC BY 4.0; INSDC KT893006.1, KT893009.1, KT893038.1, KT893090.1, KT893126.1).',
  input: {
    referencePol2253to4229: hxb2Full.slice(2252, 4229),
    syntheticCases,
    realIsolates: realIds.map(r => ({
      accession: r.id,
      sequence: polById.get(r.id).sequence,
      publishedTable2Sdrm: r.publishedSdrm,
    })),
  },
  output: {
    syntheticCases: syntheticCases.map(c => {
      const aln = alignQueryToReference(hxb2Index, c.name, c.sequence);
      const call = callMutationsFromAlignment(hxb2Full, HXB2_POL_GENES.slice(0, 2), aln, '', c.policy);
      return {
        name: c.name,
        policy: c.policy,
        strand: call.strand,
        refStart1: call.refStart1,
        refEnd1: call.refEnd1,
        PR: call.genes.PR,
        RT: call.genes.RT,
      };
    }),
    realIsolates: realIds.map(r => {
      const seq = polById.get(r.id).sequence;
      const aln = alignQueryToReference(hxb2Index, r.id, seq);
      const call = callMutationsFromAlignment(hxb2Full, HXB2_POL_GENES.slice(0, 2), aln, '', 'strict-phased');
      return {
        accession: r.id,
        strand: call.strand,
        refStart1: call.refStart1,
        refEnd1: call.refEnd1,
        identityPercent: call.identityPercent,
        PR: call.genes.PR,
        RT: call.genes.RT,
      };
    }),
  },
};
writeVerifiedFixture('call-mutations-001.json', callFixture);

// =========================================================================
// 2. genetic-distance-001.json (Check 74)
// =========================================================================
const base200 = 'AAAGGGCCCTTTAAAGGGCC'.repeat(10);
const mutateAt = (seq, edits) => {
  const a = seq.split('');
  for (const [i, ch] of edits) a[i] = ch;
  return a.join('');
};
const pairMut = mutateAt(base200, [[0, 'G'], [20, 'G'], [40, 'G'], [60, 'G'], [6, 'T'], [26, 'T'], [46, 'T'], [1, 'C'], [21, 'C']]);
const pairAmb = mutateAt(base200, [[0, 'R'], [6, 'Y'], [1, 'M']]);
const hxb2Win = hxb2Full.slice(2252, 3554); // 1,302 nt
const k103Off = (2550 - 2253) + (103 - 1) * 3;
const m184Off = (2550 - 2253) + (184 - 1) * 3;
const hxb2DrmMut = mutateAt(hxb2Win, [[k103Off + 2, 'C'], [m184Off, 'G']]);
const sdrmMask = buildHxb2SdrmMask(2253, 3554);

// Also include the 3 real Steegen <= 1.5% TN93 pairs projected onto HXB2 2253..3554
const clusterAccs = ['KT892997.1', 'KT893005.1', 'KT893046.1', 'KT893047.1', 'KT893088.1', 'KT893155.1'];
const clusterAlns = clusterAccs.map(id => alignQueryToReference(hxb2Index, id, polById.get(id).sequence));
const clusterMsa = projectAlignmentsToWindow(clusterAlns, 2253, 3554, 'HIV-1 HXB2');

const distCases = [
  {
    name: 'unequal-base-acgt',
    sequences: [{id: 's1', sequence: base200}, {id: 's2', sequence: pairMut}],
    metric: 'tn93', ambiguityMode: 'skip', minOverlap: 50, masked: false,
  },
  {
    name: 'unequal-base-snp',
    sequences: [{id: 's1', sequence: base200}, {id: 's2', sequence: pairMut}],
    metric: 'snp', ambiguityMode: 'skip', minOverlap: 50, masked: false,
  },
  {
    name: 'ambiguity-resolve',
    sequences: [{id: 's1', sequence: base200}, {id: 's2', sequence: pairAmb}],
    metric: 'tn93', ambiguityMode: 'resolve', minOverlap: 50, masked: false,
  },
  {
    name: 'ambiguity-average',
    sequences: [{id: 's1', sequence: base200}, {id: 's2', sequence: pairAmb}],
    metric: 'tn93', ambiguityMode: 'average', minOverlap: 50, masked: false,
  },
  {
    name: 'ambiguity-skip',
    sequences: [{id: 's1', sequence: base200}, {id: 's2', sequence: pairAmb}],
    metric: 'tn93', ambiguityMode: 'skip', minOverlap: 50, masked: false,
  },
  {
    name: 'drm-unmasked-k103n-m184v',
    sequences: [{id: 'wild', sequence: hxb2Win}, {id: 'drm', sequence: hxb2DrmMut}],
    metric: 'snp', ambiguityMode: 'resolve', minOverlap: 500, masked: false,
  },
  {
    name: 'drm-masked-k103n-m184v',
    sequences: [{id: 'wild', sequence: hxb2Win}, {id: 'drm', sequence: hxb2DrmMut}],
    metric: 'snp', ambiguityMode: 'resolve', minOverlap: 500, masked: true,
  },
  {
    name: 'steegen-6-cluster-isolates-masked-tn93',
    sequences: clusterMsa.sequences.map(s => ({id: s.id, sequence: s.sequence})),
    metric: 'tn93', ambiguityMode: 'resolve', minOverlap: 500, masked: true, maxDistance: 0.015,
  },
];

const distFixture = {
  schema: 'fieldwork/validation-fixture/1',
  fixtureId: 'genetic-distance-001',
  exportedAt: nowIso,
  application: {name: 'Fieldwork', version: APP_VERSION},
  operation: {
    widget: 'urn:fieldwork:widget:genetic_distance',
    release: '0.1.0',
    label: 'Genetic distance: Tamura-Nei 93, SNP, and WHO SDRM site masking',
    implementation: 'src/sequence-set.ts; src/genetic-distance.ts#computeGeneticDistances, buildHxb2SdrmMask; kernel/src/lib.rs',
    computation: computationFor('src/sequence-set.ts; src/genetic-distance.ts#computeGeneticDistances, buildHxb2SdrmMask; kernel/src/lib.rs'),
  },
  declaredParameters: {
    sdrmMaskWindow1Based: [2253, 3554],
    sdrmMaskedCodons: 43,
    sdrmMaskedNucleotides: 129,
    semantics: 'Tamura & Nei (1993) pairwise nucleotide distance with pairwise base frequencies; resolve (overlapping IUPAC = 0 diff), average (Cartesian mean), skip (ACGT only); WHO 2009 SDRM 43-codon mask over HXB2 PR+RT.',
  },
  source: 'Synthetic nucleotide pairs plus 6 projected public-domain Steegen et al. 2016 HIV-1 pol sequences forming the 3 <= 1.5% TN93 pairs.',
  input: {
    cases: distCases,
    sdrmMaskIndices0Based: [...sdrmMask].map((v, i) => v ? i : -1).filter(i => i >= 0),
  },
  output: {
    cases: distCases.map(c => {
      const fasta = c.sequences.map(s => `>${s.id}\n${s.sequence}`).join('\n') + '\n';
      const set = parseFasta(fasta, {declaredAligned: true});
      const res = computeGeneticDistances(set, {
        metric: c.metric,
        ambiguityMode: c.ambiguityMode,
        minOverlap: c.minOverlap,
        ...(c.maxDistance !== undefined ? {maxDistance: c.maxDistance} : {}),
        ...(c.masked ? {siteMask: sdrmMask} : {}),
      });
      return {
        name: c.name,
        maskedSites: res.maskedSites,
        totalPairs: res.totalPairs,
        comparablePairs: res.comparablePairs,
        links: res.links,
      };
    }),
  },
};
writeVerifiedFixture('genetic-distance-001.json', distFixture);

// =========================================================================
// 3. phylo-tree-001.json (Check 75)
// =========================================================================
const nwkDated =
  "((('EBOV 01'[&country=\"Guinea\"]:0.0012,EBOV_02:0.0018)92:0.0009," +
  "(EBOV_03:0.0021,EBOV_04:0.0025)88:0.0011)97:0.0015," +
  "((EBOV_05:0.0030,EBOV_06:0.0034)84:0.0014," +
  "(EBOV_07:0.0040,EBOV_08:0.0045)95:0.0016)99:0.0012);";
const auspiceSample = {
  meta: {title: 'HIV-1 pol South Africa subset'},
  tree: {
    name: 'NODE_0',
    node_attrs: {div: 0, num_date: {value: 2010.0}},
    children: [
      {
        name: 'NODE_1',
        node_attrs: {div: 0.008, num_date: {value: 2012.0}},
        children: [
          {name: 'KT892997.1', node_attrs: {div: 0.013, num_date: {value: 2013.37}, province: {value: 'Free State'}}},
          {name: 'KT893005.1', node_attrs: {div: 0.017, num_date: {value: 2013.37}, province: {value: 'Free State'}}},
        ],
      },
      {
        name: 'NODE_2',
        node_attrs: {div: 0.010, num_date: {value: 2012.5}},
        children: [
          {name: 'KT893046.1', node_attrs: {div: 0.015, num_date: {value: 2013.75}, province: {value: 'KwaZulu-Natal'}}},
          {name: 'KT893155.1', node_attrs: {div: 0.022, num_date: {value: 2014.37}, province: {value: 'KwaZulu-Natal'}}},
        ],
      },
    ],
  },
};
const cladoNwk = '((A,B),(C,D));';
const unrootedNwk = '(A:0.1,B:0.2,C:0.3);';

const tNwk = parseNewick(nwkDated, {branchUnit: 'substitutions/site', title: 'Dated EBOV subset'});
const tAuspice = parseAuspiceJson(auspiceSample);
const tClado = parseNewick(cladoNwk);
const tUnrooted = parseNewick(unrootedNwk);

const treeFixture = {
  schema: 'fieldwork/validation-fixture/1',
  fixtureId: 'phylo-tree-001',
  exportedAt: nowIso,
  application: {name: 'Fieldwork', version: APP_VERSION},
  operation: {
    widget: 'urn:fieldwork:widget:tree_input',
    release: '0.1.0',
    label: 'Phylogenetic tree: Newick and Auspice v2 JSON parsing and root-to-tip distances',
    implementation: 'src/phylo-tree.ts#parseNewick, parseAuspiceJson, phyloTipTable',
    computation: computationFor('src/phylo-tree.ts#parseNewick, parseAuspiceJson, phyloTipTable'),
  },
  declaredParameters: {
    semantics: 'Root-to-tip distance equals the sum of branch lengths along the unique path from the root to each tip; trifurcating Newick roots are flagged unrooted; cladograms without branch lengths report hasBranchLengths=false.',
  },
  source: 'Synthetic Newick, Auspice v2 JSON, cladogram, and unrooted tree test cases.',
  input: {
    newickDated: nwkDated,
    auspiceJson: auspiceSample,
    cladogramNewick: cladoNwk,
    unrootedNewick: unrootedNwk,
  },
  output: {
    newickDated: {
      summary: tNwk.summary,
      tips: phyloTipTable(tNwk, {requireRooted: true}).rows.map(r => ({
        tip_id: r.key.tip_id,
        depth: Number(r.key.depth),
        parent_support: r.key.parent_support === '' ? null : Number(r.key.parent_support),
        root_to_tip: r.value,
      })),
    },
    auspiceJson: {
      summary: tAuspice.summary,
      tips: phyloTipTable(tAuspice, {requireRooted: true}).rows.map(r => ({
        tip_id: r.key.tip_id,
        depth: Number(r.key.depth),
        province: r.key.province,
        num_date: Number(r.key.num_date),
        root_to_tip: r.value,
      })),
    },
    cladogram: {summary: tClado.summary},
    unrooted: {summary: tUnrooted.summary},
  },
};
writeVerifiedFixture('phylo-tree-001.json', treeFixture);
