import test from 'node:test';
import assert from 'node:assert/strict';
import {TYPES} from '../build/core.js';

/** The palette's hover text says what a step does now. The practitioner, 2026-11-30, on Tabular data's hover: "Note
 *  that tabular data still says it will import long format table". It reads wide or long since 0.208. */
test('Tabular data\'s hover says it reads a wide or long file, not a long-format table only',()=>{
  const said=TYPES.table_input.description;
  assert.doesNotMatch(said,/long-format/i,said);
  assert.match(said,/wide or long/i,said);
});
test('no hover text sends anyone to a retired step',()=>{
  const retired=Object.entries(TYPES).filter(([,d])=>/^Retired/.test(d.description)).map(([,d])=>d.title);
  for(const [type,d] of Object.entries(TYPES))
    for(const title of retired)
      if(d.title!==title)assert.ok(!d.description.includes(title),`${type}: "${d.description}" names ${title}, retired`);
});
