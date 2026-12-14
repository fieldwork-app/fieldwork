import {test,expect} from './fixtures.mjs';

/** A PAYLOAD LARGER THAN ONE VALUE THE STORE TAKES (0.229, 2026-12-13). Uganda's driving network, 166 MB once each road
 *  carried its time and class, could not be imported in a browser profile held in memory, as a private window and every
 *  test are: Chromium refused it as one value ("The serialized keys and/or value are too large (size=142828669 bytes,
 *  max=133169152 bytes)"), the store fell back to the 5 MB one, and the import was refused. A profile on disk took it
 *  whole. Kept in parts now, where one value is refused, and put back together when the store is read. */
test.use({serviceWorkers:'block'});

test('a payload past the largest value the store takes is kept in parts and read back whole after a reload',async({page})=>{
  test.slow();
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  const kept=await page.evaluate(async()=>{
    const store=await import('/build/payload-store.js');await store.loadPayloads();
    // 140 million characters, past Chromium's 133,169,152 bytes for one value; an edge list's shape, so it is not one string.
    const edges=[];for(let i=0;i<1_400_000;i++)edges.push({from:`osm-${i}`,to:`osm-${i+1}`,lengthM:i+0.123456789,roadClass:'residential',note:'x'.repeat(40)});
    const where=await store.putPayload('big-payload',{edges});
    return {where,kind:store.payloadStoreKind()};
  });
  expect(kept).toEqual({where:'indexeddb',kind:'indexeddb'});
  await page.reload();
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:60000});
  const back=await page.evaluate(async()=>{
    const store=await import('/build/payload-store.js');await store.loadPayloads();
    const p=store.cachedPayload('big-payload');
    return p?{edges:p.edges.length,last:p.edges.at(-1),keys:Object.keys(store.cachedPayloads()).filter(k=>k.startsWith('big-payload'))}:null;
  });
  expect(back).toEqual({edges:1_400_000,last:{from:'osm-1399999',to:'osm-1400000',lengthM:1399999.123456789,roadClass:'residential',note:'x'.repeat(40)},keys:['big-payload']});
  await page.evaluate(async()=>{const store=await import('/build/payload-store.js');await store.loadPayloads();await store.dropPayload('big-payload');});
  await page.reload();
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:60000});
  const left=await page.evaluate(()=>new Promise((resolve,reject)=>{const open=indexedDB.open('fieldwork');open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{const r=open.result.transaction('payloads','readonly').objectStore('payloads').getAllKeys();
      r.onsuccess=()=>resolve(r.result.map(String).filter(k=>k.startsWith('big-payload')));r.onerror=()=>reject(r.error);};}));
  expect(left).toEqual([]);
});
