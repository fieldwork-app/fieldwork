import test from 'node:test';
import assert from 'node:assert/strict';
import {dictionarySheets} from '../build/columns-dialog.js';

/** A DATA DICTIONARY IN CSV IS READ WITH ITS OWN SEPARATOR (ds-3, 0.237), as Tabular data and Point data read theirs:
 *  a dictionary written where the comma is the decimal mark is separated by semicolons, and was read as one column. */
const bytes=text=>new TextEncoder().encode(text);
for(const [kind,text] of [['semicolon','variable;label;unit\nage;Age at onset;years\nwt;"Weight; measured";kg\n'],
  ['tab','variable\tlabel\tunit\nage\tAge at onset\tyears\nwt\tWeight, measured\tkg\n'],
  ['comma','variable,label,unit\nage,Age at onset,years\nwt,"Weight, measured",kg\n']])
  test(`a dictionary separated by ${kind}s keeps its columns`,()=>{
    const [sheet]=dictionarySheets('dictionary.csv',bytes(text));
    assert.deepEqual(sheet.headers,['variable','label','unit']);
    assert.deepEqual(sheet.rows[1],['wt',kind==='semicolon'?'Weight; measured':'Weight, measured','kg']);
  });
