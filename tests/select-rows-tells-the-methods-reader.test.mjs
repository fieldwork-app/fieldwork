/** WHAT SELECT ROWS PRINTS INTO METHODS (0.237 item 33, the notes-audience read). The receipt's method line is
 *  republished into a product's Methods as written (notes-1), and Select rows wrote it for the Inspector: "kept Y of
 *  Ill", four words with no subject, no verb and no full stop, printed 43 times across nine worked examples (notes-11).
 *  The sentence is now written for the reader of the product: the step named, the rows counted, the values quoted,
 *  the column glossed where somebody described it, and every mode in the past tense. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {selectMethod} from '../build/select-rows.js';
import {readPlainLanguage} from '../build/note-plain-language.js';

const table=(n,extra={})=>({kind:'data-table',keys:['Ill'],valueField:'count',rows:Array.from({length:n},()=>({key:{},value:1})),
  rowCount:n,missingValueCount:0,...extra});

// A Methods sentence opens with a capital, ends with a full stop, and the application's own reader finds a subject in
// every sentence of it.
const readable=text=>{
  assert.match(text,/^[A-Z]/,`opens lower case: ${text}`);
  assert.match(text,/\.$/,`no full stop: ${text}`);
  assert.deepEqual(readPlainLanguage(text).subjectless,[],`a sentence names no subject: ${text}`);
};

test('keeping values says which rows, of how many, and quotes the values',()=>{
  const text=selectMethod(table(75),{label:'The ill',keyColumn:'Ill',values:['Y']},{kept:40,dropped:35,absent:[]});
  assert.equal(text,'In "The ill", 40 of the 75 rows were kept: those whose Ill is "Y".');
  readable(text);
});

test('several values are listed with "or", and a value no row holds is said',()=>{
  const text=selectMethod(table(20),{keyColumn:'drug_class',values:['NNRTI','NRTI','PI']},{kept:12,dropped:8,absent:['PI']});
  assert.equal(text,'In "Select rows by value", 12 of the 20 rows were kept: those whose drug_class is "NNRTI", "NRTI" '
    +'or "PI". "PI" was named and no row holds it.');
  readable(text);
});

test('leaving out says what was left out and what remains',()=>{
  const text=selectMethod(table(833),{keyColumn:'week',values:['2019-W01','2019-W02'],leaveOut:true},{kept:821,dropped:12,absent:[]});
  assert.equal(text,'In "Select rows by value", 12 of the 833 rows were left out: those whose week is "2019-W01" or '
    +'"2019-W02". The other 821 were kept.');
  readable(text);
});

test('a list in a cell is said to be read as one',()=>{
  const text=selectMethod(table(10),{keyColumn:'drugs',values:['EFV'],separator:';'},{kept:4,dropped:6,absent:[]});
  assert.equal(text,'In "Select rows by value", 4 of the 10 rows were kept: those whose drugs lists "EFV", each cell read '
    +'as a list separated by ";".');
  readable(text);
});

test('a range says its ends, and an open end in the words of its order',()=>{
  assert.equal(selectMethod(table(75),{keyColumn:'week',values:[],range:{from:'2',to:'4'}},{kept:30,dropped:45,absent:[]}),
    'In "Select rows by value", 30 of the 75 rows were kept: those whose week is from 2 to 4, both ends included.');
  const dated=selectMethod(table(75),{keyColumn:'onset',values:[],range:{from:'2020-01-01',to:''}},{kept:9,dropped:66,absent:[]});
  assert.equal(dated,'In "Select rows by value", 9 of the 75 rows were kept: those whose onset is 2020-01-01 or later.');
  readable(dated);
  const upTo=selectMethod(table(75),{keyColumn:'age',values:[],range:{from:'',to:'14'}},{kept:20,dropped:55,absent:[]});
  assert.equal(upTo,'In "Select rows by value", 20 of the 75 rows were kept: those whose age is 14 or less.');
  readable(upTo);
});

test('the first n by a value says the ties and the rows that could not be ranked',()=>{
  const text=selectMethod(table(52),{keyColumn:'cases',values:[],first:{n:5,by:'cases',order:'largest',within:['region']}},
    {kept:12,dropped:40,absent:[],noValue:3});
  assert.equal(text,'In "Select rows by value", 12 of the 52 rows were kept: the 5 with the largest cases in each region, '
    +'rows tied for the last place all kept. Of those left out, 3 had no cases to rank by.');
  readable(text);
  const one=selectMethod(table(52),{keyColumn:'cases',values:[],first:{n:1,by:'cases',order:'smallest',within:['region']}},
    {kept:7,dropped:45,absent:[]});
  assert.equal(one,'In "Select rows by value", 7 of the 52 rows were kept: the one with the smallest cases in each region, '
    +'rows tied for it all kept.');
});

test('a described column is glossed beside its name, never instead of it; the table names what a row is',()=>{
  const described=table(3,{record:{one:'work',many:'works'},
    columns:{journal:{label:'Where it was published',origin:'practitioner',confirmed:true}}});
  const text=selectMethod(described,{keyColumn:'journal',values:['Eurosurveillance']},{kept:1,dropped:2,absent:[]});
  assert.equal(text,'In "Select rows by value", 1 of the 3 works was kept: the one whose journal (Where it was published) '
    +'is "Eurosurveillance".');
  readable(text);
});
