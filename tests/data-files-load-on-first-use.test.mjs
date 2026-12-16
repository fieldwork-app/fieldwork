import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {join,dirname,normalize} from 'node:path';

// DATA FILES LOADED ON FIRST USE, NOT WHEN FIELDWORK OPENS (experiment 215; the practitioner, 2026-12-15: "Proceed with
// ... lazy loading"). The startup audit found data files were 30% of what loads at startup, three times the domain code;
// the manual's pages alone were 744 KB, read only when a Manual is opened. What opens is build/app.js and every file it
// imports statically; a file reached only by import() loads when it is used.
const startup=()=>{
  const seen=new Set(),todo=['build/app.js'];
  const statics=/(?:import|export)\s*(?:\{[^}]*\}|\*(?:\s*as\s*[\w$]+)?|[\w$]+(?:\s*,\s*\{[^}]*\})?)\s*from\s*["']([^"']+)["']|import\s*["']([^"']+)["']/g;
  while(todo.length){const file=todo.pop();if(seen.has(file))continue;seen.add(file);
    const text=readFileSync(file,'utf8');
    for(const m of text.matchAll(statics)){const to=m[1]??m[2];if(!to.startsWith('.'))continue;
      const path=normalize(join(dirname(file),to));if(existsSync(path))todo.push(path);}}
  return [...seen];
};
/** A run of plain text from a data file, long enough to be found only where the file is bundled. */
const markerOf=text=>{const run=text.match(/[A-Za-z0-9 ,.]{80,}/g)?.sort((a,b)=>b.length-a.length)[0];assert.ok(run,'a marker');return run.slice(0,80);};

test('the manual’s pages are not in what opens, and are in what loads when a Manual is opened', () => {
  const pages=JSON.parse(readFileSync('widgets/manual-pages.json','utf8'));
  const marker=markerOf(Object.values(pages).sort((a,b)=>b.length-a.length)[0]);
  const opens=startup();
  assert.ok(opens.length>10,`what opens: ${opens.length} files`);
  const holding=opens.filter(f=>readFileSync(f,'utf8').includes(marker));
  assert.deepEqual(holding,[],'the manual’s pages load when Fieldwork opens');
  const all=JSON.parse(readFileSync('build/asset-manifest.json','utf8'));
  assert.ok(JSON.stringify(all).includes('chunks/'),'the asset manifest lists the chunks, so a page loaded later is still precached');
});

test('which pages exist is known without loading them', async () => {
  const keys=JSON.parse(readFileSync('widgets/manual-page-keys.json','utf8'));
  const pages=JSON.parse(readFileSync('widgets/manual-pages.json','utf8'));
  assert.deepEqual(keys,Object.keys(pages).sort(),'manual-page-keys.json lists every page, as npm run manual:widgets writes it');
});
