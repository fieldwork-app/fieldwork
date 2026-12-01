import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';

/** THE WORLD'S COUNTRIES (0.210, the open-access example's map; the practitioner chose geoBoundaries' simplified ADM0 files
 *  on 2026-11-30). Held in digital-twin-ph/boundaries as two levels by licence, ALL/ADM0 and ALL/ADM0-share-alike; the
 *  picker offers them as one choice, "The world's countries", and reads both. Served here from the checkout beside this
 *  repository, each file checked against its pin, as the picker checks it. */
const repo=new URL('../../boundaries/',import.meta.url);
// SKIPPED WHERE THE CHECKOUT IS NOT BESIDE THIS ONE, as boundaries-pin.test.mjs is: CI's verify job does not provision it
// (Copilot's review of PR #15).
const held={skip:existsSync(repo)?false:'digital-twin-ph/boundaries is not checked out beside this repository.'};
globalThis.fetch=async url=>{
  const path=String(url).split(/boundaries\/[0-9a-f]{40}\//)[1];
  const bytes=readFileSync(new URL(path,repo));
  return new Response(bytes,{status:200});
};
const {resolveCountry,countryName,readUnits}=await import('../build/boundary-source.js');
const {heldWorld,WORLD}=await import('../build/boundaries-held.js');

test('the picker resolves "The world\'s countries" and names it',()=>{
  assert.equal(resolveCountry("The world's countries"),WORLD);
  assert.equal(countryName(WORLD),"The world's countries");
});
test('the world is read from both levels: 233 countries, each with its alpha-3 code',held,async()=>{
  const seen=[];
  const {level,shapes}=await heldWorld((read,total)=>seen.push([read,total]));
  const units=readUnits(level,JSON.parse(shapes));
  assert.equal(units.length,233);
  assert.equal(level.units,233);
  assert.ok(units.every(u=>/^[A-Z]{3}$/.test(u.code)),units.filter(u=>!/^[A-Z]{3}$/.test(u.code)).map(u=>u.name).join(', '));
  assert.ok(units.some(u=>u.code==='KEN')&&units.some(u=>u.code==='BRA'));
  assert.equal(seen.at(-1)[0],seen.at(-1)[1]);
});
test('the world says its licences are each country\'s own, and how many are share-alike',held,async()=>{
  const {level}=await heldWorld(()=>{});
  assert.match(level.licence,/each country its own/);
  assert.match(level.licence,/89 share-alike/);
  assert.equal(level.level,'ADM0');
});
test('India is IND and Italy ITA, from their files, though their features carry a province\'s name and code',held,async()=>{
  const {level,shapes}=await heldWorld(()=>{});
  const units=readUnits(level,JSON.parse(shapes));
  assert.equal(units.find(u=>u.name==='Puducherry').code,'IND');
  assert.equal(units.find(u=>u.name==='Nord-Ovest').code,'ITA');
  assert.equal(new Set(units.map(u=>u.code)).size,233);
});
