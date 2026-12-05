import test from 'node:test';
import assert from 'node:assert/strict';
import {toHTML,compiledPages,leftOver} from '../scripts/widget-manual.mjs';
import {REPOSITORY_URL,literally} from './site.mjs';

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

// MARKDOWN THE COMPILER DID NOT KNOW WAS PRINTED AS TEXT (the practitioner, 2026-12-04: "Let's make sure Manual content
// does not have these kinds of defects"). A scan of the compiled pages found 24 more on 21 pages: links into the
// repository printed as [text](../path), a fenced example shown as its backticks, two quotations shown with ">", and
// asterisks around bold that held an italic word.
test('a link into the repository goes to the file on GitHub',()=>{
  assert.equal(toHTML('See [experiment 21](../experiments/21-shared.md).'),
    `<p>See <a href="${REPOSITORY_URL}/blob/main/docs/experiments/21-shared.md" target="_blank" rel="noopener noreferrer">experiment 21</a>.</p>`);
  assert.match(toHTML('the [schema](../../schemas/a.json)'),new RegExp(`href="${literally(REPOSITORY_URL)}/blob/main/schemas/a.json"`));
});
test('a fenced block is a block of code, its text escaped and its lines kept',()=>{
  assert.equal(toHTML('Before.\n\n```json\n{\n  "a": "<b>"\n}\n```\n\nAfter.'),
    '<p>Before.</p><pre><code>{\n  &quot;a&quot;: &quot;&lt;b&gt;&quot;\n}</code></pre><p>After.</p>');
});
test('a quotation is a blockquote, its lines joined',()=>{
  assert.equal(toHTML('> **Mind this.** It wraps\n> onto a second line.\n\nNext.'),
    '<blockquote><p><strong>Mind this.</strong> It wraps onto a second line.</p></blockquote><p>Next.</p>');
});
test('bold holding an italic word, and an italic letter after a number',()=>{
  assert.equal(toHTML('**It will not claim the row *is* that entity.**'),'<p><strong>It will not claim the row <em>is</em> that entity.</strong></p>');
  assert.equal(toHTML('is 7*k* days fewer'),'<p>is 7<em>k</em> days fewer</p>');
});
test('the scan finds markdown left as text',()=>{
  const found=leftOver('<p>a | b | c</p><p>**x** and [t](../a.md) and ```</p><p>&gt; quoted</p><p>1. step</p>').map(f=>f.what);
  for(const what of ['a table row','bold marks','link syntax','a code fence','a quotation mark','a list marker'])assert.ok(found.includes(what),what);
  assert.deepEqual(leftOver('<p>Plain <code>a|b|c **x**</code> text, 3 * 4 = 12.</p>'),[]);
});
test('no compiled manual page holds markdown left as text',()=>{
  const found=[];
  for(const [name,page] of Object.entries(compiledPages()))
    for(const f of leftOver(typeof page==='string'?page:JSON.stringify(page)))found.push(`${name}: ${f.what}: ${f.at}`);
  assert.deepEqual(found,[]);
});
test('a row with no separator under it is not a table, so the scan finds it (Gemini on PR #21, 2026-12-05)',()=>{
  // A worked example's row appended under a section's prose, away from its table, was drawn as a table of one heading.
  const html=toHTML('A word the workflow does not state is said.\n| **An example** | what the map shows |\n\n## Next');
  assert.doesNotMatch(html,/<table>/);
  assert.ok(leftOver(html).some(f=>f.what==='a table row'));
  assert.match(toHTML('| A | B |\n| --- | --- |\n| 1 | 2 |'),/<table><thead><tr><th>A<\/th>/);
});
