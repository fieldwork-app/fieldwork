import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** "WHAT ONE ROW OF THE LINE LIST, EVERY COLUMN IS IS NOT DESCRIBED." Printed in the Oswego example, twice in one
 *  workflow's Methods, 2026-12-18.
 *
 *  Found by printing every Methods note from the worked examples (`scripts/print-example-notes.mjs`), the second pass
 *  of the notes audience audit (docs/audits/notes-audience-2026-12-17.md, notes-8). The source string reads
 *  `What one row of ${originLabel(...)} is is not described`, and no static read catches it: the first `is` belongs to
 *  the clause and the second to the predicate, and they only meet once a label is substituted. The first pass read this
 *  file and did not see it, which is the whole argument for printing the notes rather than reading them.
 *
 *  This test holds the grammar only. Whether that sentence should carry "say it in its Describe columns…" at all --
 *  an instruction to the person building the workflow, printed to somebody reading a finished product -- is notes-1's
 *  question for the whole corpus and is the practitioner's to settle, so nothing here asserts it either way. */

const source=readFileSync(new URL('../src/run-tables.ts',import.meta.url),'utf8');
// The code line, not the comment above it that quotes the defect.
const line=source.split('\n').find(l=>l.includes('const undescribed='));

test('the note about an undescribed row does not say “is is”',()=>{
  assert.ok(line,'the note is still written here');
  // The label is substituted at run time, so the defect is only visible with one in place. Any label ending in a noun
  // reproduces it; the Oswego table's own label is used, because that is where it was printed.
  const printed=line.replace(/\$\{originLabel\([^)]*\)\}/,'The line list, every column');
  assert.doesNotMatch(printed,/\bis is\b/,
    `a Methods note printed "is is" to a reader: ${printed.trim().slice(0,200)}`);
});

test('and it still says which table it means, so the repair did not drop the subject',()=>{
  assert.ok(line.includes('originLabel('),'the sentence names the table it is about');
  assert.match(line,/one row/,'and says it is about what one row is');
});
