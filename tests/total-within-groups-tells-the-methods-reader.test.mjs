/** WHAT TOTAL WITHIN GROUPS PRINTS INTO METHODS (0.237 item 33, the notes-audience read). The receipt's method line is
 *  republished into a product's Methods as written, and Total within groups wrote it for the Inspector: "90 rows
 *  totalled into 3 groups within source and statistic, each of its 1 columns on its own, dropping name and
 *  census_share" -- no subject, no full stop, and every column left out joined by "and", nineteen of them in one. 25 of
 *  the 80 strings left to read on 2026-12-27 were this one sentence (notes-12 of
 *  docs/audits/notes-audience-2026-12-17.md). It is now written for the reader of the product: the step named, the rows
 *  counted, what was done to them, the groups, a described column glossed beside its name, and the columns left out
 *  listed as such. Every clause it had is still said; none is a number the result does not hold. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {groupMethod} from '../build/group-table.js';
import {readPlainLanguage} from '../build/note-plain-language.js';

const readable=text=>{
  assert.match(text,/^[A-Z]/,`opens lower case: ${text}`);
  assert.match(text,/\.$/,`no full stop: ${text}`);
  assert.deepEqual(readPlainLanguage(text).subjectless,[],`a sentence names no subject: ${text}`);
};
const table=(over={})=>({kind:'data-table',keys:['source','statistic','name'],valueField:'value',rows:[],rowCount:0,missingValueCount:0,...over});
const result=(over={})=>({groups:3,collapsedFrom:90,dropped:['name','census_share'],gaps:[],aggregate:'sum',...over});

test('a total: the step named, the rows, the groups, and the columns left out said as such',()=>{
  const text=groupMethod(table(),{label:'Each district’s share, by source',by:['source','statistic']},result());
  assert.equal(text,'In "Each district’s share, by source", the 90 rows were totalled within source and statistic, '
    +'into 3 groups. The columns name and census_share are not in the result.');
  readable(text);
});

test('a count names what a row is and glosses a described column beside its name',()=>{
  const text=groupMethod(table({record:{one:'work',many:'works'},columns:{year:{label:'Year of publication'}}}),
    {label:'Works by year',by:['year'],aggregate:'count'},
    result({groups:7,collapsedFrom:25749,dropped:['work','title','authors'],aggregate:'count'}));
  assert.equal(text,'In "Works by year", the 25,749 works were counted within year (Year of publication), into 7 groups. '
    +'The columns work, title and authors are not in the result.');
  readable(text);
});

test('each row its own group, a mean, empty cells, shares and a blank group are each a sentence of their own',()=>{
  const own=groupMethod(table(),{label:'By ISO code',by:['bula','iso'],total:'cases'},result({groups:16,collapsedFrom:16,dropped:[]}));
  assert.equal(own,'In "By ISO code", the 16 rows were totalled within bula and iso, into 16 groups. '
    +'Each row was its own group, with cases as the value.');
  readable(own);
  const many=groupMethod(table(),{label:'Median',by:['exposure']},result({groups:5,collapsedFrom:98,dropped:['from','to'],aggregate:'median',
    excluded:{cells:4,groups:2,of:[]},shares:{within:[],name:'share',unknownStrata:0,zeroStrata:0},blankKeys:{rows:6,groups:1}}));
  assert.match(many,/the 98 rows were reduced to their median within exposure, into 5 groups\./);
  assert.match(many,/ 4 empty cells were left out of 2 groups, as the step was set to do\./);
  assert.match(many,/ Each group's share of the whole table is given as a percentage to one decimal place\./);
  assert.match(many,/ 6 rows with a blank exposure were totalled as a group of their own\./);
  readable(many);
});
