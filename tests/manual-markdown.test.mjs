import test from 'node:test';
import assert from 'node:assert/strict';
import {toHTML} from '../scripts/widget-manual.mjs';

// THE MANUAL'S STEPS AND TABLES (the practitioner, 2026-12-04, of Find literature's manual: "the table for the search
// terms does not appear as a table. That table is very important for understanding the input table shape"). The compiler
// had no numbered list: 35 of 56 pages' steps ran together as one paragraph, and a table inside a step was printed as
// pipes. A wrapped bullet's second line closed the list as well.
const page=`## How to use it

1. Make the terms table with two columns. Give a concept several rows
   for its synonyms:

   | concept | term |
   | --- | --- |
   | disease | Ebola |
   | reservoir | bats |

   A work must match every concept.
2. Add **Find literature** and connect the table to it.
3. Open your identity: a search is
   recorded as yours.

After the steps.

- One point that wraps
  onto a second line.
- Another.
`;

test('numbered steps are an ordered list, each step whole',()=>{
  const html=toHTML(page);
  assert.equal((html.match(/<ol>/g)||[]).length,1,html);
  assert.equal((html.match(/<ol>[\s\S]*?<\/ol>/)[0].match(/<li>/g)||[]).length,3);
  assert.match(html,/<li>Make the terms table with two columns\. Give a concept several rows for its synonyms:/);
  assert.match(html,/<li>Open your identity: a search is recorded as yours\.<\/li>/);
  assert.match(html,/<\/ol><p>After the steps\.<\/p>/);
});

test('a table inside a step is a table, in that step, and the step goes on after it',()=>{
  const html=toHTML(page);
  const first=html.match(/<li>Make[\s\S]*?<\/li>/)[0];
  assert.match(first,/<table><thead><tr><th>concept<\/th><th>term<\/th><\/tr><\/thead><tbody><tr><td>disease<\/td><td>Ebola<\/td><\/tr><tr><td>reservoir<\/td><td>bats<\/td><\/tr><\/tbody><\/table>/);
  assert.match(first,/<p>A work must match every concept\.<\/p><\/li>$/);
  assert.doesNotMatch(html,/\| concept \|/);
});

test('a wrapped bullet stays one item, in one list',()=>{
  const html=toHTML(page);
  assert.match(html,/<ul><li>One point that wraps onto a second line\.<\/li><li>Another\.<\/li><\/ul>/);
});

test('a list that starts past 1 keeps its number',()=>{
  assert.match(toHTML('3. Third.\n4. Fourth.\n'),/<ol start="3"><li>Third\.<\/li><li>Fourth\.<\/li><\/ol>/);
});

test('a table at the margin is as before',()=>{
  assert.equal(toHTML('| a | b |\n| --- | --- |\n| 1 | 2 |\n'),'<table><thead><tr><th>a</th><th>b</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>');
});
