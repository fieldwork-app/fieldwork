import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// A REFRESH MUST NOT SERVE NEW CSS OVER OLD JAVASCRIPT (0.234 item 19). `styles.css` was served network-first while
// every module under `build/` was served cache-first, so a browser holding the application took the new stylesheet and
// kept the old code. The practitioner met it on the SQL clause colours: the new `--sql-clause` arrived, the cached
// `sql-colours.js` went on emitting the old class names, and the query looked LESS coloured than before.
//
// The policy is one regular expression in `src/sw.ts`, so it is read out of the source and exercised here. A page
// served from a worker's cache is served ITS build's stylesheet, which it can only do if the stylesheet is precached.

const source=readFileSync(new URL('../src/sw.ts',import.meta.url),'utf8');
const literal=/const ALWAYS_FRESH=(\/.*\/);/.exec(source);
const manifest=JSON.parse(readFileSync(new URL('../build/asset-manifest.json',import.meta.url),'utf8'));

test('the service worker serves the stylesheet from the build that is running',()=>{
  assert.ok(literal,'src/sw.ts declares ALWAYS_FRESH as one regular expression');
  const fresh=new RegExp(literal[1].slice(1,-1));
  // The stylesheet goes with the modules: both from this worker's cache.
  assert.equal(fresh.test('/styles.css'),false,'the stylesheet is not fetched fresh over cached modules');
  assert.equal(fresh.test('/build/sql-colours.js'),false,'as the modules are not');
  assert.equal(fresh.test('/build/chunks/chunk-ABC123.js'),false);
  // What decides WHICH build runs is still asked for fresh.
  assert.equal(fresh.test('/sw.js'),true,'the worker itself');
  assert.equal(fresh.test('/index.html'),true,'and the document');
  assert.equal(fresh.test('/'),true);
});

test('and holds the stylesheet, so serving it from the cache is possible offline',()=>{
  const assets=manifest.assets;
  assert.ok(Array.isArray(assets),'the manifest lists what is precached');
  assert.ok(assets.includes('./styles.css'),'the stylesheet is precached with the build it belongs to');
  assert.ok(!(manifest.online??[]).includes('./styles.css'),'and is not left to the network');
});
