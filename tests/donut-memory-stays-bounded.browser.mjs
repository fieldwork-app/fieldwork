import {test,expect} from './fixtures.mjs';

/** THE KERNEL'S MEMORY IS GIVEN BACK BETWEEN POINTS (2026-12-21, the second review of PR #65). Keeping a donut's points
 *  inside a boundary and out of water meets each ring against the water near it, which allocates; the allocator's
 *  `release` restored the limit from its mark and threw away the pages `memory_grow` had just added, so every point
 *  after the first grew the memory again and orphaned the chunk before it. Measured by the reviewer: 500 points against
 *  a 2,000-vertex water polygon grew the kernel by 226 MiB, and 8,000 points crashed it at 4 GiB with
 *  `RuntimeError: unreachable`. Held here at 500 points, which is a size a practitioner reaches. */
test('a donut kept out of a detailed water polygon does not grow the kernel point by point',async({page})=>{
  test.setTimeout(300_000);
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  const measured=await page.evaluate(async()=>{
    const {moveDonutBounded}=await import('/build/geoprivacy.js');
    const {kernel}=await import('/build/kernel.js');
    const points=n=>({type:'FeatureCollection',features:Array.from({length:n},(_,i)=>({type:'Feature',id:`p${i}`,
      properties:{name:`P ${i}`},geometry:{type:'Point',coordinates:[-0.138+(i%100)*2e-5,51.513+Math.floor(i/100)*2e-5]}}))});
    const boundary=[{type:'Polygon',coordinates:[[[-0.145,51.510],[-0.135,51.510],[-0.135,51.520],[-0.145,51.520],[-0.145,51.510]]]}];
    // A water polygon of 2,000 vertices, so meeting a ring against it allocates well past one page.
    const ring=Array.from({length:2001},(_,j)=>{const a=(j%2000)*2*Math.PI/2000,r=0.002+(j%2?3e-4:0);
      return [-0.138+r*Math.cos(a),51.514+r*Math.sin(a)];});
    ring[2000]=ring[0];
    const water=[{type:'Polygon',coordinates:[ring]}];
    const params={label:'Test',innerM:50,outerM:500,seed:7};
    // ONE CALL, FROM A COLD KERNEL, which is how a practitioner meets this: the arena the first point grows is thrown
    // away by its own release, so every point after it grows the memory again. A warm kernel hides it.
    const before=kernel.memory.buffer.byteLength;
    const run=moveDonutBounded(points(500),params,boundary,water);
    return {before,after:kernel.memory.buffer.byteLength,kept:500-run.notKept.length};
  });
  const grewMiB=(measured.after-measured.before)/(1<<20);
  console.log(`kernel memory: ${(measured.before/(1<<20)).toFixed(2)} MiB before, ${(measured.after/(1<<20)).toFixed(2)} MiB after `
    +`500 points (${measured.kept} kept): +${grewMiB.toFixed(2)} MiB`);
  expect(measured.kept,'the points are kept inside, which is what makes the rings meet the water').toBeGreaterThan(0);
  expect(grewMiB,'500 points grew the kernel by more than one arena, so the pages are not being reused').toBeLessThan(32);
});
