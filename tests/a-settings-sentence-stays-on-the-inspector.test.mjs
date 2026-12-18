import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';

/** A SETTINGS SENTENCE IS WRITTEN FOR SOMEBODY LOOKING AT THE PANEL, so it must not reach a product.
 *
 *  The notes audience audit (docs/audits/notes-audience-2026-12-17.md) found one string serving two audiences twice
 *  over: a study-design `caveat` served the dialog and the report's Discussion (fixed in Study design 0.12.0), and a
 *  step's receipt `method` is republished verbatim as a Methods note for 67 of 80 step types (`src/core.ts:1996`,
 *  notes-1). The audit's third open question was whether the `*SettingsSentence` family has the same shape.
 *
 *  It does not, and this test holds that. Each of the ten is written to somebody with the Inspector in front of them
 *  -- it names the settings as the panel's own heading already named them, and says nothing a reader of a finished
 *  product could use -- and each reaches only `kit.section('Settings', ...)` on a panel, a Configure... dialog's
 *  preview, or a dialog's warning message. None reaches a receipt, a note or a product.
 *
 *  CONFIRMED 2026-12-18 by reading every call site, and written as a test rather than only as an audit paragraph
 *  because a confirmation is only worth what keeps it true: wiring one of these into a `method:` would reopen
 *  notes-1 on a tenth surface, silently, and the audit's claim would be false with nothing to say so. */

const src=new URL('../src/',import.meta.url);
const files=readdirSync(src).filter(f=>f.endsWith('.ts')||f.endsWith('.tsx'));
const sources=new Map(files.map(f=>[f,readFileSync(new URL(f,src),'utf8')]));

const defined=[...new Set([...sources.values()].flatMap(text=>
  [...text.matchAll(/export (?:function|const) ([a-zA-Z]*SettingsSentence)\b/g)].map(m=>m[1])))].sort();

test('every settings sentence is accounted for, so a new one cannot slip past this test',()=>{
  // The count is stated so that adding an eleventh fails here and has to be read, rather than being covered by a
  // pattern match that silently accepts whatever it finds.
  assert.equal(defined.length,10,`the settings sentences, as the audit read them: ${defined.join(', ')}`);
});

/** A PANEL, A DIALOG PREVIEW OR A DIALOG MESSAGE. Not a receipt, not a note, not a product. The files that build a
 *  product's notes are the ones a settings sentence must never be imported into. */
const PRODUCT_SIDE=/^(core|run-[a-z-]+|notes|notes-facts|publication|presentation|story-map|product|run-outputs)\.tsx?$/;

test('no settings sentence is read by the files that write a run record or a product',()=>{
  for(const [file,text] of sources){
    if(!PRODUCT_SIDE.test(file))continue;
    for(const name of defined)
      assert.ok(!text.includes(name),`${file} reads ${name}, which was written for the Inspector`);
  }
});

test('no settings sentence becomes a receipt’s method, which Methods republishes verbatim',()=>{
  for(const [file,text] of sources)
    for(const line of text.split('\n')){
      if(!/method: *[^,}]*SettingsSentence/.test(line))continue;
      assert.fail(`${file} puts a settings sentence into a receipt's method, which core.ts republishes into a `
        +`product's Methods section for 67 of 80 step types: ${line.trim()}`);
    }
});

test('each settings sentence is still used, and only inside the surface code that draws a panel or a dialog',()=>{
  for(const name of defined){
    const used=[...sources].filter(([file,text])=>text.includes(name)
      &&!new RegExp(`export (?:function|const) ${name}\\b`).test(text));
    const defining=[...sources].filter(([,text])=>new RegExp(`export (?:function|const) ${name}\\b`).test(text));
    const everywhere=[...new Set([...used,...defining].map(([file])=>file))];
    assert.ok(everywhere.length,`${name} is defined and never drawn`);
    for(const file of everywhere)
      assert.match(file,/-ui\.tsx?$/,`${name} is read in ${file}, which is not a surface file`);
  }
});
