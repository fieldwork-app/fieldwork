import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  SEEN_VERSION_KEY,
  decideOpeningMode,
  extractUpdateHighlights,
  fieldBannerSvg,
} from '../build/opening-dialog.js';

test('decideOpeningMode distinguishes first visit, version update, repeat load, and URL overrides', () => {
  assert.equal(SEEN_VERSION_KEY, 'fieldwork-seen-version-v1');
  assert.deepEqual(decideOpeningMode('0.231.0', null), {mode: 'first', previousVersion: null});
  assert.deepEqual(decideOpeningMode('0.231.0', ''), {mode: 'first', previousVersion: null});
  assert.deepEqual(decideOpeningMode('0.231.0', '0.230.0'), {mode: 'update', previousVersion: '0.230.0'});
  assert.deepEqual(decideOpeningMode('0.231.0', '0.231.0'), {mode: null, previousVersion: '0.231.0'});

  // Explicit replay overrides
  assert.deepEqual(decideOpeningMode('0.231.0', '0.231.0', '?welcome=1'), {mode: 'first', previousVersion: '0.231.0'});
  assert.deepEqual(decideOpeningMode('0.231.0', '0.231.0', '?welcome=update'), {mode: 'update', previousVersion: '0.231.0'});

  // Recovery and playback URLs do not launch the opening modal
  assert.equal(decideOpeningMode('0.231.0', null, '?playback=1').mode, null);
  assert.equal(decideOpeningMode('0.231.0', null, '?reset-cache=1').mode, null);
  assert.equal(decideOpeningMode('0.231.0', null, '?forget-datasets').mode, null);
  assert.equal(decideOpeningMode('0.231.0', null, '?forget-everything').mode, null);
});

test('extractUpdateHighlights parses bold release bullets cleanly and respects limit', () => {
  const md = [
    '- **Classes on a map.** Quantiles, equal steps, or diverging in *blue* and `red`.',
    '  Continuation line with [a link](https://example.org).',
    '- **As SQL for rules.** Shows a query.',
    '- **Third item.** Details three.',
    '- **Fourth item.** Details four.',
    '- **Fifth item.** Should be capped out.',
  ].join('\n');

  const items = extractUpdateHighlights(md, 4);
  assert.equal(items.length, 4);
  assert.equal(items[0].title, 'Classes on a map');
  assert.equal(items[0].detail, 'Quantiles, equal steps, or diverging in blue and red. Continuation line with a link.');
  assert.equal(items[1].title, 'As SQL for rules');
  assert.equal(items[3].title, 'Fourth item');
  assert.deepEqual(extractUpdateHighlights(''), []);
});

test('fieldBannerSvg renders shaded valley, stick trees, village roads, Health Post, and emblem', () => {
  const svg = fieldBannerSvg('test');
  assert.match(svg, /^<svg class="od-banner-svg" viewBox="0 0 500 168"/);
  assert.match(svg, /aria-hidden="true"/);
  assert.match(svg, /class="od-mark-path"/);
  assert.match(svg, /var\(--od-clinic-cross\)/);
  assert.match(svg, /var\(--od-road\)/);
  assert.match(svg, /var\(--od-tree-mid\)/);
  assert.match(svg, /var\(--od-person\)/);
});
