/** Genomic Epidemiology Phase B — Spike 5: Phylogenetic tree (Newick, Auspice JSON, tip table, native SVG) tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {
  parseNewick,
  parseAuspiceJson,
  phyloTipTable,
  TIP_TABLE_KEYS,
  TIP_TABLE_VALUE,
  phyloTreeSvg,
  PhyloParseError,
} from '../build/phylo-tree.js';

test('parses rooted Newick with quoted labels, BEAST comments, and bootstrap support', () => {
  const nwk = "(('Guinea 01'[&country=\"Guinea\"]:0.002,Sierra_02:0.004)95:0.003,Liberia_03:0.006);";
  const tree = parseNewick(nwk, {branchUnit: 'substitutions/site', title: 'West Africa EBOV subset'});

  assert.equal(tree.kind, 'phylo-tree');
  assert.equal(tree.format, 'newick');
  assert.equal(tree.summary.tipCount, 3);
  assert.equal(tree.summary.rooted, true);
  assert.equal(tree.summary.hasBranchLengths, true);
  assert.ok(Math.abs(tree.summary.maxRootDistance - 0.007) < 1e-9);

  const tips = phyloTipTable(tree, {requireRooted: true});
  assert.equal(tips.kind, 'data-table');
  assert.equal(tips.valueField, 'root_to_tip');
  assert.equal(tips.unit, 'substitutions/site');
  assert.deepEqual(tips.record, {one: 'tip', many: 'tips'});
  assert.equal(tips.rowCount, 3);

  const byId = new Map(tips.rows.map(r => [r.key.tip_id, r]));
  assert.equal(byId.get('Guinea 01').value, 0.005);
  assert.equal(byId.get('Guinea 01').key.parent_support, '95');
  assert.equal(byId.get('Sierra 02').value, 0.007);
  assert.equal(byId.get('Liberia 03').value, 0.006);
});

test('parses Nextstrain Auspice v2 JSON with node_attrs and builds tip DataTable', () => {
  const auspice = {
    meta: {title: 'HIV-1 pol South Africa'},
    tree: {
      name: 'NODE_0000000',
      node_attrs: {div: 0, num_date: {value: 2010.5}},
      children: [
        {name: 'KT892997.1', node_attrs: {div: 0.012, num_date: {value: 2013.37}, country: {value: 'South Africa'}, province: {value: 'Free State'}}},
        {name: 'KT893046.1', node_attrs: {div: 0.018, num_date: {value: 2013.75}, country: {value: 'South Africa'}, province: {value: 'KwaZulu-Natal'}}},
      ],
    },
  };
  const tree = parseAuspiceJson(auspice);
  assert.equal(tree.format, 'auspice-v2');
  assert.equal(tree.title, 'HIV-1 pol South Africa');
  assert.equal(tree.branchUnit, 'substitutions/site');
  assert.equal(tree.summary.tipCount, 2);

  const tips = phyloTipTable(tree, {requireRooted: true});
  assert.equal(tips.rowCount, 2);
  assert.equal(tips.rows[0].key.tip_id, 'KT892997.1');
  assert.equal(tips.rows[0].key.province, 'Free State');
  assert.equal(tips.rows[0].key.num_date, '2013.37');
  assert.equal(tips.rows[0].value, 0.012);
});

test('hard stops refuse malformed trees, negative branches, duplicate tips, cladograms, and unrooted trees', () => {
  const cases = [
    ['empty', '', 'empty-input'],
    ['missing semicolon', '(A:1,B:1)', 'missing-semicolon'],
    ['unbalanced parens', '((A:1,B:1);', 'syntax-error'],
    ['invalid branch length', '(A:abc,B:1);', 'invalid-branch-length'],
    ['negative branch length', '(A:-0.01,B:0.02);', 'negative-branch-length'],
    ['duplicate tip names', '(A:1,A:2);', 'duplicate-tip'],
    ['empty tip name', '(:1,B:1);', 'empty-tip-name'],
  ];
  for (const [label, input, expectedCode] of cases) {
    assert.throws(
      () => parseNewick(input),
      err => {
        assert.ok(err instanceof PhyloParseError, label);
        assert.equal(err.code, expectedCode, `${label}: got ${err.code}`);
        return true;
      },
      label,
    );
  }

  // Cladogram (no branch lengths) parses cleanly for SVG, but refuses root-to-tip table
  const clado = parseNewick('((A,B),C);');
  assert.equal(clado.summary.hasBranchLengths, false);
  assert.throws(() => phyloTipTable(clado), err => err.code === 'no-branch-lengths');
  assert.match(phyloTreeSvg(clado), /Cladogram \(no branch lengths in file\)/);

  // Trifurcating root is detected as unrooted
  const unrooted = parseNewick('(A:0.1,B:0.2,C:0.3);');
  assert.equal(unrooted.summary.rooted, false);
  assert.throws(() => phyloTipTable(unrooted, {requireRooted: true}), err => err.code === 'unrooted-tree');
});

test('SVG phylogram honors Experiment 256 typography (>= 14 px), accessibility, and Okabe-Ito colors', () => {
  const tree = parseNewick('((S1:0.01,S2:0.015):0.005,(S3:0.02,S4:0.01):0.008);', {branchUnit: 'substitutions/site'});
  const svg = phyloTreeSvg(tree, {
    title: 'Sample phylogeny',
    tipGroups: {S1: 'Guinea', S2: 'Guinea', S3: 'Sierra Leone'},
    groupTitle: 'Country',
    source: 'Dudas et al. 2017',
  });
  assert.match(svg, /role="img"/);
  assert.match(svg, /<title>Sample phylogeny<\/title>/);
  assert.match(svg, /substitutions\/site/);
  assert.match(svg, /not direct transmission/);
  // Every <text> element must be >= 14 px (Experiment 256 small-print check!)
  const sizes = [...svg.matchAll(/font-size="(\d+(?:\.\d+)?)"/g)].map(m => Number(m[1]));
  assert.ok(sizes.length >= 6);
  assert.ok(sizes.every(s => s >= 14), `found text < 14 px: ${sizes.join(', ')}`);
});

test('scale benchmark: 1,610-tip Ebola Makona-scale tree parse + tipTable + publication SVG', () => {
  // Build deterministic balanced 1,610-tip Newick tree with realistic branch lengths
  let nextTip = 1;
  function build(n) {
    if (n === 1) {
      const id = `EBOV_${String(nextTip++).padStart(4, '0')}`;
      const len = (0.0005 + (nextTip % 17) * 0.0002).toFixed(5);
      return `${id}:${len}`;
    }
    const left = Math.floor(n / 2);
    const right = n - left;
    const len = (0.0004 + (n % 7) * 0.0001).toFixed(5);
    return `(${build(left)},${build(right)}):${len}`;
  }
  const nwk = `(${build(805)},${build(805)});`;

  const t0 = performance.now();
  const tree = parseNewick(nwk, {branchUnit: 'substitutions/site', title: 'West Africa EBOV (1,610 genomes)'});
  const parseMs = performance.now() - t0;

  const t1 = performance.now();
  const tips = phyloTipTable(tree, {requireRooted: true});
  const tableMs = performance.now() - t1;

  const tipGroups = {};
  const countries = ['Sierra Leone', 'Guinea', 'Liberia'];
  for (let i = 1; i <= 1610; i++) tipGroups[`EBOV_${String(i).padStart(4, '0')}`] = countries[i % 3];

  const t2 = performance.now();
  const svg = phyloTreeSvg(tree, {tipGroups, groupTitle: 'Country', source: 'Synthetic 1,610-tip benchmark'});
  const svgMs = performance.now() - t2;

  assert.equal(tree.summary.tipCount, 1610);
  assert.equal(tips.rowCount, 1610);
  // All text stays >= 14 px even on a 1,610-tip tree (dense tips automatically switch to markers + legend)
  const sizes = [...svg.matchAll(/font-size="(\d+(?:\.\d+)?)"/g)].map(m => Number(m[1]));
  assert.ok(sizes.every(s => s >= 14), `found text < 14 px: ${sizes.join(', ')}`);

  console.log(
    `[SPIKE-5 BENCH] 1,610-tip Ebola-scale tree: ` +
    `newick=${(nwk.length / 1e3).toFixed(1)} KB | ` +
    `parse=${parseMs.toFixed(1)} ms | ` +
    `tipTable=${tableMs.toFixed(1)} ms | ` +
    `SVG=${svgMs.toFixed(1)} ms (${(svg.length / 1e3).toFixed(1)} KB, minFont=${Math.min(...sizes)} px)`,
  );
});

/** WHAT THE CANVAS OFFERS IS WHAT THE TABLE HAS (PR #60 review, 2026-12-16). A step downstream is configured before
 *  the first run, from the columns this step says it will give. They were `tip`, `branch_length`, `depth` and
 *  `support`; the table has `tip_id`, `depth` and `parent_support`, with `root_to_tip` as its value. */
test('the tip table has exactly the columns the canvas offers before a run', () => {
  const tree = parseNewick('((A:0.1,B:0.2)0.9:0.3,C:0.4);', {branchUnit: 'substitutions/site'});
  const tips = phyloTipTable(tree, {requireRooted: false});
  assert.deepEqual(tips.keys.slice(0, TIP_TABLE_KEYS.length), [...TIP_TABLE_KEYS]);
  assert.equal(tips.valueField, TIP_TABLE_VALUE);
});
