import test from 'node:test';
import assert from 'node:assert/strict';
import {sentencesOf,namesItsSubject,readPlainLanguage,plainLanguageCue,HOUSE_SHORTHAND} from '../build/note-plain-language.js';

/** PLAIN LANGUAGE, MEASURED WHILE A NOTE IS WRITTEN (the practitioner, 2026-12-17: *"Build it (note
 *  metrics) as a subtle cue under text field"*), and the two things measured are the two findings of
 *  `docs/audits/notes-audience-2026-12-17.md`: a sentence that names no subject, and house shorthand.
 *
 *  The audit's own corpora are the fixtures here. The 221 study-design caveats fail the subject test
 *  almost everywhere, which is what the audit found and what the code must reproduce; the method
 *  strings written as whole sentences pass it, which is what keeps the test from being satisfied by
 *  a function that flags everything. */

test('the caveats the audit read as fragments name no subject',()=>{
  // Every one of these is a real caveat from src/study-design-questions.ts.
  for(const fragment of ['Recall bias','Left truncation','As above','None beyond CS2','(same source)',
    'Differential misclassification','Selection bias from loss to follow-up']){
    assert.equal(namesItsSubject(fragment),false,fragment);
  }
});

test('an imperative addressed to the author names no subject either',()=>{
  // The audit counted 31 of 221 caveats carrying one, 25 of them opening with it.
  for(const told of ['State it in the Discussion.','Report the denominator.','Say which source.','Do not nowcast.',
    'Check the date the register closed.','Split it by stratum.']){
    assert.equal(namesItsSubject(told),false,told);
  }
});

test('a method string written as a whole sentence does name its subject',()=>{
  // From src/convex-hull.ts:80-85 and src/catchments.ts, the 13 of 52 the audit read as sentences.
  for(const sentence of ['A hull is convex.',
    'It is an outline of what was observed, not a service area, a catchment or a boundary anyone agreed to.',
    'Cells model proximity, not actual pump use.',
    'The rows whose sub_district was absent from the published boundaries were excluded.',
    'Deaths cluster around the pump.',
    'This note restates what the input declares in its provenance.']){
    assert.equal(namesItsSubject(sentence),true,sentence);
  }
});

test('a note is split into the sentences a reader meets, markup and bullets taken off',()=>{
  assert.deepEqual(sentencesOf('**Two pumps** were in use.\n- Broad Street closed on 8 September.\n- Rupert Street did not.'),
    ['Two pumps were in use.','Broad Street closed on 8 September.','Rupert Street did not.']);
  // A decimal point and an abbreviation do not end a sentence.
  assert.deepEqual(sentencesOf('The rate was 1.4 per 1,000.'),['The rate was 1.4 per 1,000.']);
  // Code and a formula are not prose and are not read as sentences.
  assert.deepEqual(sentencesOf('`sub_district` matched exactly.'),['matched exactly.']);
  assert.equal(sentencesOf('   \n  ').length,0);
});

test('house shorthand is named where the note uses it, and the longer term wins',()=>{
  assert.deepEqual(readPlainLanguage('We interpolated partial edges, and the D1+D2+D3 buffered legs are in it.').shorthand,
    ['partial edges','D1+D2+D3 buffered']);
  assert.deepEqual(readPlainLanguage('The cells are a finite reporting envelope.').shorthand,['finite reporting envelope']);
  assert.deepEqual(readPlainLanguage('Rows sharing the blocking columns were compared.').shorthand,['blocking columns']);
  assert.deepEqual(readPlainLanguage('Cells below the minimum occupancy are withheld.').shorthand,['minimum occupancy']);
  assert.deepEqual(readPlainLanguage('We walked the streets of Soho.').shorthand,[]);
  assert.ok(HOUSE_SHORTHAND.every(h=>/^src\/[a-z-]+\.ts:\d+$/.test(h.from)),'each term says where the application writes it');
});

test('no length is measured, because shortness is the defect the audit found',()=>{
  // Both of the audit's corpora pass every length test; a meter would have scored the 221 caveats
  // excellent. So a long, plain, subject-naming sentence reports nothing at all.
  const long='We assigned each sub-district its water supply company by matching sub-district names, '
    +'and of the 32 sub-districts 23 matched, leaving 332,266 of 486,936 residents in the analysis.';
  const reading=readPlainLanguage(long);
  assert.deepEqual(reading.subjectless,[]);
  assert.equal(plainLanguageCue(reading),'','nothing is said about a note with nothing to report');
  assert.ok(!Object.keys(reading).includes('words'),'no word count is part of the reading');
});

test('the cue is one short line of counts and the author’s own words, and never a verdict',()=>{
  const cue=plainLanguageCue(readPlainLanguage('Recall bias. The study began in 1854. As above.'));
  assert.match(cue,/^2 of 3 sentences name no subject: “Recall bias\.”, “As above\.”$/);
  assert.doesNotMatch(cue,/good|poor|better|should|improve|score|too /i,'no judgement of the words');
  assert.equal(plainLanguageCue(readPlainLanguage('Partial edges.')),'House shorthand: “partial edges”');
  // A long run is summarised rather than printed in full: the cue sits under the box the sentences are in.
  const many=plainLanguageCue(readPlainLanguage('Recall bias. Left truncation. As above. Selection bias. Immortal time.'));
  assert.match(many,/5 of 5 sentences name no subject/);
  assert.match(many,/, and 2 more$/);
});

test('the subject test errs towards silence, and the misses are these',()=>{
  // STATED, NOT HIDDEN. Finding a finite verb without a part-of-speech tagger needs morphology,
  // and a plural noun in `-s` supplies one that is not there: "Partial edges." is a fragment and
  // is not reported as one, because "edges" is read as a verb. A bare stem the list does not hold
  // misses the other way. Both leave the cue quieter than the audit's own read, which is the
  // cheaper error for a line sitting under the words themselves.
  assert.equal(namesItsSubject('Partial edges.'),true,'a fragment whose last word ends in -s is missed');
  assert.equal(namesItsSubject('Deaths subtend the pump.'),false,'a bare stem the list does not hold is flagged');
});

/** ORDINARY EPIDEMIOLOGICAL PROSE IS NOT AN IMPERATIVE (found 2026-12-18, in Gemini's review of this batch, and
 *  reproduced here before anything was changed).
 *
 *  The cue sits under the practitioner's own writing box, so a sentence it wrongly calls subjectless is worse than one
 *  it misses: it tells somebody their correct sentence is wrong. Ten such sentences were found, and they divide in two.
 *
 *  A WORD THAT CAN BE A VERB CAN ALSO BE A NOUN. `mean`, `sample`, `cluster`, `model`, `weight`, `report` and `spread`
 *  all open a noun phrase at least as often as they open a command, and the leading-word test read every one as a
 *  command. What separates them is what comes next: a command takes its object straight away -- "Report THE
 *  denominator", "Split IT by stratum" -- where a noun phrase runs on into its own finite verb.
 *
 *  AND A QUESTION PUTS ITS VERB FIRST. "Did the case definition change?" names its subject; the inversion is the
 *  grammar of a question, not a missing subject. */
test('a sentence opening with a word that is also a noun is not read as a command',()=>{
  for(const sentence of ['Mean age was 34 years.','Sample size was 240.','Spread between households was common.',
    'Report dates lagged onset by four days.','Cluster sampling was used for the second round.',
    'Model fit was checked against the recorded curve.','Weight was recorded for every child.',
    'Cover of the study area was 92%.']){
    assert.equal(namesItsSubject(sentence),true,sentence);
  }
});

test('a question names its subject, however its verb is ordered',()=>{
  for(const asked of ['Did the case definition change?','Was the last period complete?',
    'Are the denominators from the same year?']){
    assert.equal(namesItsSubject(asked),true,asked);
  }
});

test('and a command is still a command, so the fix did not simply stop flagging things',()=>{
  // The same list as the imperative test above, which must keep failing the subject test, plus the shapes the
  // distinction turns on: an object pronoun, a determiner, a wh-word and a negation.
  for(const told of ['Report the denominator.','Split it by stratum.','Say which source.','Do not nowcast.',
    'State it in the Discussion.','Check the date the register closed.','Sample the raster at each point.',
    'Model the outbreak before the intervention.','Weight each stratum by its population.']){
    assert.equal(namesItsSubject(told),false,told);
  }
});

test('an abbreviation does not end a sentence, however the next word is capitalised',()=>{
  // Split after "St." and after "al.", each piece was then read as a sentence of its own and the first of them has no
  // verb, so a correct sentence was reported as two and one of them flagged.
  assert.deepEqual(sentencesOf('St. Ann had 12 cases.'),['St. Ann had 12 cases.']);
  assert.deepEqual(sentencesOf('We followed Smith et al. (2020) for the threshold.'),
    ['We followed Smith et al. (2020) for the threshold.']);
  assert.deepEqual(readPlainLanguage('St. Ann had 12 cases.').subjectless,[]);
  assert.deepEqual(readPlainLanguage('We followed Smith et al. (2020) for the threshold.').subjectless,[]);
  // Two sentences are still two.
  assert.deepEqual(sentencesOf('The rate rose. Cases fell.'),['The rate rose.','Cases fell.']);
});
