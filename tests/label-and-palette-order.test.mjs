import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {paletteOrder,PALETTE_GROUPS} from '../build/palette.js';

/** ONE WORD FOR A STEP'S LABEL, AND THE PALETTE IN ALPHABETICAL ORDER (the practitioner, 2026-12-07: "use Apply label";
 *  "alphabetical"). The Inspector audit found one field under three names: section "Name", field "Name", button
 *  "Apply label", and "Results tab name" on Chart, Map and Table. */
test('within each group the palette is alphabetical by title, the groups in their own order',()=>{
  const entries=[['z',{group:'Outputs',title:'Chart'}],['b',{group:'Sources',title:'Study area'}],
    ['a',{group:'Sources',title:'point data'}],['c',{group:'Sources',title:'Line layer'}],['d',{group:'Outputs',title:'Map'}]];
  assert.deepEqual(paletteOrder(entries).map(([k])=>k),['c','a','b','z','d']);
  assert.ok(PALETTE_GROUPS.indexOf('Sources')<PALETTE_GROUPS.indexOf('Outputs'));
});

test('no Inspector calls the label anything but Label',()=>{
  const src=new URL('../src/',import.meta.url);
  for(const file of readdirSync(src).filter(f=>f.endsWith('.ts'))){
    const text=readFileSync(new URL(file,src),'utf8');
    assert.doesNotMatch(text,/section\('Name'/,`${file}: a section headed Name`);
    assert.doesNotMatch(text,/Results tab name|Study area label/,`${file}: the label under another name`);
    assert.doesNotMatch(text,/-label">Name<\/label>/,`${file}: a field captioned Name`);
  }
});
