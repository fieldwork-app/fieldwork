/** WHAT APPLY RULESET PRINTS INTO METHODS (0.237 item 33, the notes-audience read). The receipt's method line is
 *  republished into a product's Methods as written, and Apply ruleset wrote it for the run record: "Rules evaluated
 *  directly over 3 records, because a rule computes a value. Rule 1: 3." -- why the reasoner was not used, each rule a
 *  number and its count, and the first five records no rule matched, by ID. 30 of the 80 strings left to read on
 *  2026-12-27 were this one sentence (notes-12 of docs/audits/notes-audience-2026-12-17.md). It is now written for the
 *  reader of the product: the step named, each rule said by what it gives, the records counted, a value given when no
 *  rule applies named as such, and a record a rule could not compute for still named, since those are what to check.
 *  How the rules ran is kept, last, in a sentence of its own. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {rulesetMethod} from '../build/rule-evaluation.js';
import {readPlainLanguage} from '../build/note-plain-language.js';

const readable=text=>{
  assert.match(text,/^[A-Z]/,`opens lower case: ${text}`);
  assert.match(text,/\.$/,`no full stop: ${text}`);
  assert.deepEqual(readPlainLanguage(text).subjectless,[],`a sentence names no subject: ${text}`);
};
const outcome=(over={})=>({values:{},rules:[1],divisionsByZero:[],missing:[],conflicts:[],unreadable:[],noPrevious:[],...over});
const evaluation=(records,over={})=>({records,matchedByRule:[records.length],unmatched:0,computedColumns:[],
  sequence:records.map((_,i)=>i),...over});

test('a category from each rule: the rules said by what they give, and the otherwise named as one',()=>{
  const records=[...Array(6)].map((_,i)=>outcome({rules:i<5?[i%2]:[]}));
  const text=rulesetMethod(evaluation(records,{matchedByRule:[3,2],unmatched:1,defaultedByColumn:{syndrome:1}}),{
    label:'Syndrome from the chief complaint',
    rules:[{any:[],then:[{predicate:'fwa:syndrome',value:'ILI'}]},{any:[],then:[{predicate:'fwa:syndrome',value:'GI'}]}],
    otherwise:[{predicate:'fwa:syndrome',value:'Other'}]},records.map((_,i)=>`V${i}`));
  assert.equal(text,'In "Syndrome from the chief complaint", 2 rules were applied to 6 records. '
    +'Rule 1, which gives syndrome "ILI", applied to 3 of them, and rule 2, which gives syndrome "GI", to 2. '
    +'1 record matched no rule. 1 record took "Other" for syndrome, the value given when no rule gives one. '
    +'The rules were evaluated directly rather than by the N3 reasoner, because a column has a value for when no rule gives one.');
  readable(text);
  assert.doesNotMatch(text,/V5/,'the records no rule matched are counted, not listed');
});

test('a computed column: what it computes, and a unit nobody stated said as such',()=>{
  const records=[outcome(),outcome(),outcome()];
  const text=rulesetMethod(evaluation(records,{computedColumns:['1854 deaths per 1849 death']}),{label:'Deaths against 1849',
    rules:[{any:[],then:[{predicate:'fwa:ratio',column:'1854 deaths per 1849 death',compute:{left:'a',operator:'dividedBy',right:'b'}}]}]},
    ['a','b','c']);
  assert.equal(text,'In "Deaths against 1849", 1 rule was applied to 3 records. Rule 1, which computes '
    +'1854 deaths per 1849 death, applied to all 3. No unit was stated for 1854 deaths per 1849 death. '
    +'The rules were evaluated directly rather than by the N3 reasoner, because a rule computes a value.');
  readable(text);
});

test('a record a rule could not compute for is still named: it is what a reader checks',()=>{
  const records=[outcome({divisionsByZero:['rate']}),outcome(),outcome()];
  const text=rulesetMethod(evaluation(records,{computedColumns:['rate'],computedMeta:{rate:{meaning:'cases per house',unit:'per house'}}}),
    {label:'Rate',rules:[{any:[],then:[{predicate:'fwa:rate',column:'rate',meaning:'cases per house',compute:{left:'a',operator:'dividedBy',right:'b'}}]}]},
    ['Lambeth','Southwark','Vauxhall']);
  assert.match(text,/Rule 1, which computes rate \(cases per house\), applied to all 3\./);
  assert.match(text,/1 record has an empty value, from a division by zero: Lambeth\./);
  assert.doesNotMatch(text,/No unit was stated/);
  readable(text);
});

/** A VALUE OF SEVERAL WORDS is said as the table carries it (found by the gate, 2026-12-28): the rule editor stores
 *  "Cannot be classified" as fwa:Cannot_be_classified, and the evaluation writes it back with its spaces, so Methods
 *  printed `Cannot_be_classified` beside a table that says "Cannot be classified". */
test('a value of several words is said with its spaces, in a rule and in the otherwise',()=>{
  const records=[outcome({rules:[0]}),outcome({rules:[]})];
  const text=rulesetMethod(evaluation(records,{matchedByRule:[1],unmatched:1,defaultedByColumn:{class:1}}),{label:'Classify',
    rules:[{any:[],then:[{predicate:'fwa:class',value:'fwa:Probable_case'}]}],
    otherwise:[{predicate:'fwa:class',value:'fwa:Cannot_be_classified'}]},['A','B']);
  assert.match(text,/gives class "Probable case"/);
  assert.match(text,/1 record took "Cannot be classified" for class/);
  assert.doesNotMatch(text,/_/);
});
