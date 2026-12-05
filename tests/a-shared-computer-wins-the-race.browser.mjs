import {test,expect} from './fixtures.mjs';

/** MARKED SHARED, NOTHING COMES BACK (WebKit on CI, main 054d4779, 2026-12-04: a-shared-computer-keeps-nothing kept the
 *  identity after the box was checked). Checking the box clears what is kept; a keep or an extension already under way,
 *  its record read or encrypted before the clear and written after it, put the copy back. Each write now asks, inside its
 *  own transaction, whether the computer is marked shared. */
test.use({serviceWorkers:'block'});
for(const [what,during] of [['an extension',`m.extend('t',Date.now()+120000)`],['a keep',`m.keep('t',{a:2},Date.now()+120000)`]])
  test(`${what} under way when the box is checked does not keep the copy`,async({page})=>{
    await page.goto('/');await page.waitForSelector('html[data-ready]');
    const left=await page.evaluate(async during=>{
      const m=await import('./build/session-keep.js');
      await m.setSharedComputer(false);
      const names=()=>new Promise(resolve=>{const r=indexedDB.open('fieldwork-unlocked-v1');r.onsuccess=()=>{const db=r.result;
        const g=db.transaction('kept','readonly').objectStore('kept').getAllKeys();g.onsuccess=()=>{db.close();resolve(g.result.filter(k=>k==='t'));};};});
      await m.keep('t',{a:1},Date.now()+60000);
      const underWay=new Function('m',`return ${during}`)(m);
      await m.setSharedComputer(true);await underWay;
      const out=await names();await m.setSharedComputer(false);return out;
    },during);
    expect(left).toEqual([]);
  });
