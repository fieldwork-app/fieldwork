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

test('fieldBannerSvg renders 5-node F emblem, daytime sun/satellites/vehicles/walkers, and night yellow moon + light-outlined satellites', () => {
  const daySvg = fieldBannerSvg('test', {t: 1.5, cycleTime: 0.30, theme: 'light'});
  assert.match(daySvg, /^<svg class="od-banner-svg" viewBox="0 0 500 168"/);
  assert.match(daySvg, /aria-hidden="true"/);
  // 5-node Graph F emblem (Logo A): 3 hollow spine rings + 2 filled output nodes, no bottom-right drop leg
  assert.match(daySvg, /class="od-mark-path" d="M11\.8 29\.2 V10\.8 H29\.2 M11\.8 20 H23\.6"/);
  assert.equal((daySvg.match(/class="od-mark-dot"/g) || []).length, 5);
  assert.match(daySvg, /var\(--od-clinic-cross\)/);
  assert.match(daySvg, /var\(--od-road\)/);
  assert.match(daySvg, /var\(--od-tree-mid\)/);
  assert.match(daySvg, /var\(--od-person\)/);
  assert.match(daySvg, /class="od-sun"/);
  assert.match(daySvg, /class="od-satellite"/);
  assert.doesNotMatch(daySvg, /od-satellite-night/);
  assert.match(daySvg, /class="od-car"/);
  assert.match(daySvg, /class="od-walker"/);

  // Night phase in 24-hour cycle: yellow moon, light-outlined satellites, lit windows, and car headlights
  const nightSvg = fieldBannerSvg('night', {t: 6.0, cycleTime: 0.72, theme: 'light'});
  assert.match(nightSvg, /class="od-moon"/);
  assert.match(nightSvg, /var\(--od-moon\)/);
  assert.match(nightSvg, /class="od-satellite od-satellite-night"/);
  assert.match(nightSvg, /stroke="#eefcf6"/);
  assert.match(nightSvg, /var\(--od-window-lit\)/);
  assert.match(nightSvg, /class="od-headlight"/);
});
