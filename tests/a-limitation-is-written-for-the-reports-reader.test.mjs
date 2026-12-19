import test from 'node:test';
import assert from 'node:assert/strict';
import {refinementLimitations,DESIGN_QUESTIONS} from '../build/study-design-questions.js';

/** ONE STRING CANNOT SERVE TWO READERS. A `caveat` is read by a practitioner looking at a radio button, mid-decision,
 *  with the other options in view; a limitation is read by somebody reading the study's Discussion, who cannot see the
 *  dialog and never will. Until 2026-12-17 the same string did both jobs, so an ordinary selection put dialog
 *  navigation ("Brings the surveillance questions below"), back-references to radio siblings ("As above"), positive
 *  clearances that are the ABSENCE of a limitation ("No alignment caveat") and imperative prompts to the author
 *  ("State it") into prose a reader meets as the study's limitations.
 *
 *  The practitioner, 2026-12-17: *"And agents tailor what they draft to the audience of the render targets."*
 *
 *  So `limitation` is a second string beside `caveat`, and `''` means the report prints nothing. The caveats are
 *  unchanged: the dialog is their correct audience, and every one of the 221 is still shown there.
 *
 *  The drafts were read option by option and approved by the practitioner on 2026-12-17
 *  (docs/drafts/study-design-limitations-2026-12-17.md, *"The text all look OK to me"*). */

/** THE SURVEILLANCE QUESTIONS ARE REACHED THROUGH THE SOURCE, not through a design: `designQuestions` asks S1 to S11
 *  only where `SRC` says the data came from a surveillance system. So these answers are given on a cohort, which is
 *  how a practitioner meets them. SRC.1 itself prints nothing -- it is the dialog navigation above. */
const surveillance=answers=>refinementLimitations({design:'cohort',answers:{SRC:{option:'SRC.1'},...answers}});

const limitationsOf=()=>{
  const all=[];
  for(const q of DESIGN_QUESTIONS)for(const o of q.options)all.push([o.id,o]);
  return all;
};

test('every option says what a report should print, and the three kinds that must not reach a reader print nothing',()=>{
  for(const [id,o] of limitationsOf()){
    assert.equal(typeof o.limitation,'string',
      `${id} has no limitation, so the report would fall back to the caveat, which is written to the dialog`);
  }
  // DIALOG NAVIGATION. SRC.1 and SRC.2 exist to tell the answerer which questions come next.
  assert.deepEqual(refinementLimitations({design:'cohort',answers:{SRC:{option:'SRC.1'}}}),[]);
  // A BACK-REFERENCE the reader cannot follow: "As above", "None beyond CS2".
  assert.deepEqual(refinementLimitations({design:'case-series',answers:{CS4:{option:'CS4.2'}}}),[]);
  // A POSITIVE CLEARANCE is the absence of a limitation, so it is not one.
  assert.deepEqual(refinementLimitations({design:'cohort',answers:{C1:{option:'C1.1'}}}),[]);
  // AN IMPERATIVE TO THE AUTHOR. "State it" is an instruction, and a report is not where it is carried out.
  assert.ok(!surveillance({S10:{option:'S10.1'}}).some(t=>/^State it/.test(t)));
});

test('what is printed is a sentence that stands without the question or the option beside it',()=>{
  for(const [id,o] of limitationsOf()){
    if(!o.limitation)continue;
    assert.match(o.limitation,/[.]$/,`${id} does not end in a full stop`);
    assert.ok(o.limitation.split(/\s+/).length>=6,`${id} is too short to stand alone: ${o.limitation}`);
    // The marks used while drafting are not text, and neither is a note to the reviewer.
    assert.doesNotMatch(o.limitation,/^\(|\*\*|Dialog navigation|A clearance|back-reference/i,
      `${id} carries drafting commentary: ${o.limitation}`);
    // A slot is for the practitioner to fill in Methods; a limitation is printed as it stands, so it holds none.
    assert.doesNotMatch(o.limitation,/‹/,`${id} still carries an unfilled slot: ${o.limitation}`);
  }
});

test('a stated unknown says what is not stated, in words that name their own subject',()=>{
  assert.deepEqual(refinementLimitations({design:'cohort',answers:{A1:{option:'A1.9'}}}),
    ['Who decided which units were exposed is not stated, so no causal wording is used anywhere in this report.']);
  // DA1.3 carried no caveat where the other 52 "not sure / not stated" options do, which read as an omission rather
  // than a decision. Confirmed 2026-12-17 and given a limitation of its own.
  assert.deepEqual(refinementLimitations({design:'diagnostic-accuracy',answers:{DA1:{option:'DA1.3'}}}),
    ['How people came into the study is not stated, so whether the predictive values are estimable cannot be said.']);
});

/** THE CITATION BEHIND "same source". S9.2 and S10.2 both cited "(same source, p. 72)", which resolves in the dialog --
 *  the answerer has just read S8's options -- and resolves to nothing on a Discussion page. Settled 2026-12-17 against
 *  this repository's own record: docs/research/study-design-decision-tree-2026-11-01.md states that S8 to S10 are
 *  constructed from Groseclose and Buckeridge 2017, whose pages run 57 to 79, so p. 72 is theirs. */
test('a citation a report prints names its source, because the reader cannot see the question it came from',()=>{
  const gaps=surveillance({S9:{option:'S9.2'}});
  assert.equal(gaps.length,1);
  assert.match(gaps[0],/Groseclose and Buckeridge 2017, p\. 72/);
  assert.doesNotMatch(gaps[0],/same source/);
  const places=surveillance({S10:{option:'S10.2'}});
  assert.match(places[0],/Groseclose and Buckeridge 2017, p\. 72/);
});

/** A SPLIT, where one caveat held a clearance and a limitation at once. The report gets the limitation limb only, and
 *  the clearance is dropped rather than reworded into a reassurance. */
test('a caveat that mixed a clearance with a limitation prints the limitation limb',()=>{
  const split=refinementLimitations({design:'cohort',answers:{C1:{option:'C1.4'}}});
  assert.equal(split.length,1);
  assert.match(split[0],/still rests on a constant hazard ratio/);
  assert.match(split[0],/avoids immortal time/);
});
