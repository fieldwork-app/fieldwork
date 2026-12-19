import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';

/** A SETTINGS SENTENCE IS WRITTEN FOR THE PANEL, AND MUST NOT REACH A PUBLICATION'S METHODS.
 *
 *  The notes audience audit (docs/audits/notes-audience-2026-12-17.md) found the shape item 7 had found in the
 *  study-design caveats: one string serving two audiences. `src/core.ts` republishes a step's receipt `method`
 *  verbatim as a Methods note, and 67 of 80 step types reach it. The audit's next pass asks whether the
 *  `*SettingsSentence` family -- `appendSettingsSentence`, `contourSettingsSentence`, `detectSettingsSentence` and
 *  the rest -- is on that path too. It is not, and this holds it there.
 *
 *  A settings sentence is read by a practitioner looking at the Inspector with the dialog's controls in view, so it
 *  recaps settings in the present tense and names them as the dialog does. A reader of a study's Methods has neither.
 *  The two must stay two strings, which means these functions are defined in the panel's modules and referenced from
 *  nowhere else.
 *
 *  Read from the source rather than from behaviour, because the defect this prevents is a call added in a year's time
 *  in a module that has not been written yet; nothing a run produces today would show it. */
const src='src/';
const files=readdirSync(src).filter(f=>f.endsWith('.ts'));
const text=Object.fromEntries(files.map(f=>[f,readFileSync(src+f,'utf8')]));

/** The family, read out of the source: every exported function whose name ends in `SettingsSentence`. */
const declared=Object.entries(text).flatMap(([file,body])=>
  [...body.matchAll(/export function (\w*SettingsSentence)\(/g)].map(m=>({file,name:m[1]})));

test('the settings-sentence family is found, so this test cannot pass by finding nothing',()=>{
  assert.ok(declared.length>=10,`expected the family to have at least ten members, found ${declared.length}: `
    +declared.map(d=>d.name).join(', '));
  // Each is declared in a panel module. A settings sentence written anywhere else is already on the wrong side of
  // the split, whatever calls it.
  for(const {file,name} of declared)
    assert.ok(file.endsWith('-ui.ts'),`${name} is declared in src/${file}; a settings sentence belongs to a panel `
      +`module (*-ui.ts), because that is the audience it is written for`);
});

test('nothing on the Methods path calls one', ()=>{
  // The path a Methods note travels: a step runner writes a receipt `method`, and core republishes it. Any module
  // that is not a panel is on the wrong side of the split for this family -- the runners and the kernel most of all.
  const offenders=[];
  for(const [file,body] of Object.entries(text)){
    if(file.endsWith('-ui.ts'))continue;
    for(const {name} of declared)
      if(new RegExp(`\\b${name}\\b`).test(body))offenders.push(`src/${file} names ${name}`);
  }
  assert.deepEqual(offenders,[],'a settings sentence is written for the Inspector and reads wrongly in a study\'s '
    +'Methods; write a second string for the reader who meets it there:\n  '+offenders.join('\n  '));
});
