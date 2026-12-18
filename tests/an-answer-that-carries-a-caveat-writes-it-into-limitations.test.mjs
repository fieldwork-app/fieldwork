import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow} from '../build/core.js';
import {refinementLimitations,DESIGN_QUESTIONS} from '../build/study-design-questions.js';

/** WHAT THESE EXPECT CHANGED ON 2026-12-17, and the change is the point: the strings here were the caveats shown
 *  beside a radio button, printed into a Discussion as they stood. They are now each option's own `limitation`, written
 *  for somebody reading the report. See tests/a-limitation-is-written-for-the-reports-reader.test.mjs, which holds the
 *  rule; this file still holds the plumbing -- which answers carry anything at all, in what order, and as how many
 *  notes.
 *
 *  WHAT AN ANSWER CARRIES, WRITTEN DOWN WHERE IT IS READ. Experiment 261's section 1b, which says each question
 *  "emits a Methods sentence, and a Limitations entry when the answer is 'not sure / not stated' or names a known
 *  bias", and experiment 159, which put the caveats on the options in the first place.
 *
 *  The sentences have gone into Methods since 159. The caveats went nowhere but the dialog: a person read "Name why
 *  trends would have run parallel" while choosing, and nothing carried it into the write-up, so an answer that
 *  narrows what a result means narrowed it only on the screen where it was given.
 *
 *  THIS IS NOT ABOUT BIBLIOMETRIC STUDIES. Every design's questions carry caveats, and all of them now reach
 *  Limitations; 261 is what asked the question of them. */

const design=(kind,answers)=>({id:'d',type:'study_design',x:0,y:0,
  params:{label:'Study design',design:kind,period:'',unitOfAnalysis:'',note:'',...(answers?{answers}:{})}});
/** A canvas with nothing to display refuses to run -- only Study area is exempt -- so the declaration governs a
 *  two-by-two and the table is shown, as it would be in a workflow. */
const CELLS={kind:'data-table',keys:['group','outcome'],valueField:'n',rowCount:4,missingValueCount:0,
  rows:[['e','c',30],['e','w',70],['u','c',10],['u','w',90]].map(([group,outcome,value])=>({key:{group,outcome},value}))};
const flow=nodes=>({schema:'fieldwork/workflow/1',id:'w',label:'w',nodes:[...nodes,
  {id:'cells',type:'table_input',x:0,y:100,params:{label:'Cells',keys:['group','outcome'],valueField:'n',data:CELLS}},
  {id:'t',type:'two_by_two',x:300,y:0,params:{label:'The table',exposureColumn:'group',exposed:'e',unexposed:'u',
    outcomeColumn:'outcome',caseValue:'c',nonCaseValue:'w',level:95}},
  {id:'o',type:'table_output',x:600,y:0,params:{label:'Out',inputMode:'table'}}],
  edges:[{id:'1',from:'cells',to:'t',port:'records'},{id:'2',from:'d',to:'t',port:'design'},
    {id:'3',from:'t',to:'o',port:'table'}]});
const run=w=>executeWorkflow(w,async()=>({conclusions:[]}),()=>{});
const sections=r=>Object.fromEntries((r.machined.d??[]).map(n=>[n.section,n.text]));

test('a caveat on a chosen answer becomes a limitation, and an unknown says what it withholds',()=>{
  // A KNOWN BIAS NAMED BY THE ANSWER: before and after with no comparison group.
  const named=refinementLimitations({design:'cohort',answers:{T1:{option:'T1.2'}}});
  assert.deepEqual(named,['Time is structured as before and after with no comparison group, so anything else that '
    +'changed at the same time is confounded with the change in exposure.']);
  // A STATED UNKNOWN CARRIES ITS CAVEAT, and only that: Methods already says what a not-stated answer withholds
  // ("so causal wording is not given"), so repeating the reading here would say it twice.
  const unknown=refinementLimitations({design:'cohort',answers:{A1:{option:'A1.9'}}});
  assert.deepEqual(unknown,['Who decided which units were exposed is not stated, so no causal wording is used '
    +'anywhere in this report.']);
  // NO ANSWER IS NOT A LIMITATION. An unanswered question is open, which the checklist reports; it is not a caveat.
  assert.deepEqual(refinementLimitations({design:'cohort'}),[]);
  // An answer with nothing to carry adds nothing.
  assert.deepEqual(refinementLimitations({design:'cohort',answers:{T1:{option:'T1.1'}}}),[]);
});

/** CASE-CONTROL, not cohort: a cohort declares its sources cell by cell on the table page, so stage 2 replaces the
 *  source question with the surveillance-only one and `SRC.5` is not among its options. An answer a design does not
 *  offer carries nothing, which is `designQuestions` deciding and not this function. */
test('several answers each carry their own, in the order the questions are asked, and none is repeated',()=>{
  const many=refinementLimitations({design:'case-control',
    answers:{SRC:{option:'SRC.5'},A1:{option:'A1.5'},T1:{option:'T1.3'},EX1:{option:'EX1.3'}}});
  assert.equal(many.length,4);
  assert.match(many[0],/kept for another purpose/);
  assert.match(many[1],/Outside control is not itself as-if random/);
  assert.match(many[2],/parallel/);
  assert.match(many[3],/such a screen raises a question/);
  assert.equal(new Set(many).size,many.length);
  // A MULTI-ANSWER CARRIES EACH OPTION'S OWN: A2 takes several at once.
  const multi=refinementLimitations({design:'cohort',answers:{A1:{option:'A1.3'},A2:{option:'A2.2 A2.3'}}});
  assert.ok(multi.some(t=>/covers the measured variables only/.test(t)),multi.join(' | '));
  assert.ok(multi.some(t=>/Passing it does not prove validity/.test(t)),multi.join(' | '));
});

test('a bibliometric study carries its own, and an unanswered corpus says nothing about coverage',()=>{
  const stated=refinementLimitations({design:'bibliometric',answers:{BIB1:{option:'BIB1.1 BIB1.5'},BIB2:{option:'BIB2.1'},
    BIB6:{option:'BIB6.3'}}});
  assert.ok(stated.some(t=>/uneven by language, discipline and region/.test(t)),stated.join(' | '));
  assert.ok(stated.some(t=>/language limit is a coverage decision/.test(t)),stated.join(' | '));
  // Full counting's caveat is the one 261 says a bibliometric map most often gets read wrongly.
  assert.ok(stated.some(t=>/add to more than the number of works/.test(t)),stated.join(' | '));
  assert.ok(stated.some(t=>/alongside peer-reviewed evidence/.test(t)),stated.join(' | '));
  // Not sure carries its caveat, which is what is NOT claimed. Methods carries what the unknown withholds.
  const unsure=refinementLimitations({design:'bibliometric',answers:{BIB1:{option:'BIB1.6'}}});
  assert.deepEqual(unsure,['Which indexes were searched is not stated, so no claim is made about what this corpus '
    +'covers.']);
});

/** The caveats are written to sit beside a radio button, so none ends in a full stop and this function adds one.
 *  A caveat that ended in one would read with two.
 *
 *  They are NOT all sentences, and the first draft of this test asserted they were: `CC1.3` is "13 of 150 unclear in
 *  Knol", a note to the person choosing. Rewriting forty caveats to suit a test would be the test deciding the
 *  wording, so the rule is the one that matters -- punctuation -- and the finding is recorded in 261. */
test('no caveat ends in a full stop, so a limitation does not read with two',()=>{
  for(const q of DESIGN_QUESTIONS)for(const o of q.options){
    if(!o.caveat)continue;
    assert.doesNotMatch(o.caveat,/[.!?]$/,`${o.id} ends in punctuation, which would double when it is written out`);
  }
});

/** LIMITATIONS IS A FUNCTION, NOT A SECTION. `notes.ts` records why: in IMRAD it is a subsection of Discussion, and a
 *  note filed under a section named `Limitations` is DROPPED by `readNotes` rather than coerced. So the caveats are
 *  `section:'Discussion'`, `fn:'limitation'` -- which is what 261's "a Limitations entry" means here. */
test('the run writes what was done and what it does not support as two notes, from one declaration',async()=>{
  const r=await run(flow([design('cohort',{T1:{option:'T1.2'},A1:{option:'A1.9'}})]));
  const said=sections(r);
  assert.match(said.Methods,/^Declared as a cohort study/);
  assert.match(said.Methods,/compared before and after/);
  assert.match(said.Discussion,/confounded with the change in exposure/);
  assert.match(said.Discussion,/no causal wording is used anywhere in this report\./);
  // Methods says what the not-stated answer withholds; the limitation does not say it again.
  assert.match(said.Methods,/so causal wording is not given/);
  // The limitation does not repeat the Methods sentence: two notes, each saying its own thing.
  assert.doesNotMatch(said.Discussion,/compared before and after/);
  assert.equal(r.machined.d.find(n=>n.section==='Discussion').fn,'limitation');
  // A declaration whose answers carry nothing writes Methods only, as it did before -- and a cohort writes that note
  // with no answers at all, which is the behaviour this change left alone.
  assert.deepEqual(Object.keys(sections(await run(flow([design('cohort',{T1:{option:'T1.1'}})])))),['Methods']);
  assert.deepEqual(Object.keys(sections(await run(flow([design('cohort')])))),['Methods']);
});
