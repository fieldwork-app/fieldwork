/** EVERY BUILD ENTRY IS THE APPLICATION'S, OR DECLARED A TEST'S (2026-12-08, Gemini's duplicate-code review). Every name in
 *  build.mjs's entries is precached, so six modules only tests import (spikes and test helpers) were downloaded to every
 *  laptop for offline use, and `full-text` was listed twice. Entries only tests use are named in `TEST_ONLY`, built so
 *  the tests can import them, and kept out of the precache; this check keeps that list true in both directions. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const build=readFileSync('build.mjs','utf8');
const list=name=>JSON.parse(new RegExp(`const ${name}=(\\[[^\\]]*\\])`).exec(build)?.[1]?.replaceAll("'",'"')??'null');
const entries=list('entries'),testOnly=list('TEST_ONLY');
const sources=readdirSync('src',{recursive:true}).filter(f=>/\.tsx?$/.test(f)).map(f=>[f,readFileSync('src/'+f,'utf8')]);
const pages=readdirSync('.').filter(f=>f.endsWith('.html')).map(f=>readFileSync(f,'utf8')).join('\n');
const used=name=>pages.includes(`build/${name}.js`)
  ||sources.some(([file,text])=>file.replace(/\.tsx?$/,'')!==name&&new RegExp(`['"]\\./${name}\\.js['"]`).test(text));

test('no entry is listed twice',()=>{
  assert.deepEqual(entries.filter((e,i)=>entries.indexOf(e)!==i),[]);
});

test('an entry the application does not use is declared test-only, and a test-only entry is not used by it',()=>{
  assert.ok(Array.isArray(testOnly),'build.mjs declares TEST_ONLY');
  assert.deepEqual(entries.filter(e=>!used(e)&&!testOnly.includes(e)),[],'used by nothing in the app, and not declared');
  assert.deepEqual(testOnly.filter(used),[],'declared test-only, but the app uses it: it must be precached');
  assert.deepEqual(testOnly.filter(e=>!entries.includes(e)),[],'declared test-only, but not built');
});

test('the test-only entries are not precached',()=>{
  const manifest=JSON.parse(readFileSync('build/asset-manifest.json','utf8'));
  assert.deepEqual(manifest.assets.filter(a=>testOnly.some(e=>a===`./build/${e}.js`)),[]);
});
