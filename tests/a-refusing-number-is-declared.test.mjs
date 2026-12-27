/** A REFUSING NUMBER IS DECLARED (0.237 item 34; the practitioner, 2026-12-27: "For 1, as you recommend"). The caps
 *  ledger read only `export const NAME = number;` lines, so a number written where it refuses escaped it: Point grid's
 *  10,000 cells and Voronoi's 50 km, among 155 lines the sweep found. Now every comparison with a bare number that a
 *  throw, an `Err(` or a `panic!` follows is either declared, or listed in widgets/caps-in-place.json with its class --
 *  and a refusal of data by its size is listed only as owed, which can shrink and not grow. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {refusingNumbers,inPlaceProblems} from '../scripts/caps-in-place.mjs';

test('a comparison with a bare number before a throw is found, with its expression',()=>{
  const found=refusingNumbers("if(cells>10000)\n  throw new Error('Too many.');\nif(ok)return 1;",'src/x.ts');
  assert.deepEqual(found.map(f=>f.expression),['cells>10000']);
  assert.deepEqual(refusingNumbers('const MAX_CELLS=10000;\nif(cells>MAX_CELLS)throw new Error("x");','src/x.ts'),[],
    'a named constant is not a number written in place');
  assert.deepEqual(refusingNumbers('// if(cells>10000)throw\n','src/x.ts'),[],'a comment is not code');
  assert.deepEqual(refusingNumbers('if rows > 250_000 { return Err(1); }','kernel/src/x.rs').map(f=>f.expression),['rows>250_000']);
});

test('a refusing number the list does not hold is a problem, and so is a listed one that is gone',()=>{
  const list={entries:[{file:'src/x.ts',expression:'n.length>60',class:'length',count:1}]};
  const files={'src/x.ts':"if(n.length>60)throw new Error('Long.');\nif(size>5e6)throw new Error('Big.');"};
  const problems=inPlaceProblems(files,list);
  assert.equal(problems.length,1);
  assert.match(problems[0],/size>5e6/);
  assert.match(inPlaceProblems({'src/x.ts':''},list).join(' '),/no longer/);
});

test('owed is the class of a refusal of data by its size, and owed can only shrink',()=>{
  const list=JSON.parse(readFileSync(new URL('../widgets/caps-in-place.json',import.meta.url),'utf8'));
  const owed=list.entries.filter(e=>e.class==='owed').reduce((n,e)=>n+e.count,0);
  assert.ok(owed<=list.owedCeiling,`${owed} owed against a ceiling of ${list.owedCeiling}`);
  assert.equal(owed,list.owedCeiling,'lower the ceiling when an owed limit is declared or removed');
  for(const e of list.entries)assert.ok(['owed','setting','length','not-a-limit'].includes(e.class),`${e.file} ${e.expression}`);
});

test('the tree holds no refusing number that is neither declared nor listed',async()=>{
  const {treeProblems}=await import('../scripts/caps-in-place.mjs');
  assert.deepEqual(treeProblems(),[]);
});
