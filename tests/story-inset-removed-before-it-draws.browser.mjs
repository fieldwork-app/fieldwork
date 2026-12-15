import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A STORY MAP'S INSET REMOVED BEFORE ITS FIRST FRAME (PR #59's review, 2026-12-15). The story map redraws its sections
 *  as it opens, and a reader may scroll to the next chapter at once: the map and its inset are removed in the frame they
 *  were made. The inset's first drawing was queued and never cancelled, so it ran on a map already removed and threw. */
test('an inset removed in the frame it was made draws nothing afterwards and throws nothing',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  const left=await page.evaluate(async()=>{
    // Leaflet puts itself on window as it loads: the inset's module brings it.
    const {mountStoryInset}=await import('/build/story-inset.js');const L=window.L;
    const host=document.createElement('div');host.style.cssText='position:fixed;left:0;top:0;width:800px;height:600px';
    document.body.append(host);
    const el=document.createElement('div');el.style.cssText='width:100%;height:100%';host.append(el);
    const map=L.map(el,{center:[14.6,121],zoom:8});
    const undo=mountStoryInset(host,map,{settings:{box:[120.9,14.4,121.1,14.8]},name:'Manila'},(frame,onMap)=>{
      const part=L.map(frame,{center:[14.6,121],zoom:10});onMap(part);return ()=>part.remove();});
    undo();map.remove();host.remove();
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    return document.querySelectorAll('.story-inset').length;
  });
  expect(left).toBe(0);
  expect(errors).toEqual([]);
});

// PR #59'S RE-REVIEW (2026-12-15): the frame is a picture (role img), and the map mounted in it, with its markers, could
// still be reached by Tab: something to operate inside something that is not (WCAG 4.1.2, nested-interactive).
test('nothing inside the inset’s frame can be reached by the keyboard',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  const reachable=await page.evaluate(async()=>{
    const {mountStoryInset}=await import('/build/story-inset.js');const L=window.L;
    const host=document.createElement('div');host.style.cssText='position:fixed;left:0;top:0;width:800px;height:600px';
    document.body.append(host);
    const el=document.createElement('div');el.style.cssText='width:100%;height:100%';host.append(el);
    const map=L.map(el,{center:[14.6,121],zoom:8});
    mountStoryInset(host,map,{settings:{box:[120.9,14.4,121.1,14.8]},name:'Manila'},(frame,onMap)=>{
      const part=L.map(frame,{center:[14.6,121],zoom:10});L.marker([14.6,121]).addTo(part);onMap(part);return ()=>part.remove();});
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const frame=host.querySelector('[data-inset-frame]');
    const focusable=[...frame.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(e=>e.tabIndex>=0);
    return {frame:frame.getAttribute('role'),open:focusable.filter(e=>!e.closest('[inert]')).length,all:focusable.length};
  });
  expect(reachable.frame).toBe('img');
  expect(reachable.all).toBeGreaterThan(0);
  expect(reachable.open).toBe(0);
  expect(errors).toEqual([]);
});

// GEMINI ON PR #59, CARRIED TO 0.232, asked whether an inset made before its map has a size (a chapter collapsed, or not
// yet laid out) stays drawn from nothing. Checked 2026-12-15: it does not; the size is watched and the inset drawn again
// once there is one. This passed before any change and is kept so that it goes on holding.
test('an inset made while its map has no size is drawn once the map has one',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  const drawn=await page.evaluate(async()=>{
    const {mountStoryInset}=await import('/build/story-inset.js');const L=window.L;
    const host=document.createElement('div');host.style.cssText='position:fixed;left:0;top:0;width:0;height:0';
    document.body.append(host);
    const el=document.createElement('div');el.style.cssText='width:100%;height:100%';host.append(el);
    const map=L.map(el,{center:[14.6,121],zoom:8});
    mountStoryInset(host,map,{settings:{box:[120.9,14.4,121.1,14.8]},name:'Manila'},(frame,onMap)=>{
      const part=L.map(frame,{center:[14.6,121],zoom:10});onMap(part);return ()=>part.remove();});
    const frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    await frames();
    host.style.width='800px';host.style.height='600px';map.invalidateSize();
    for(let i=0;i<10;i++)await frames();
    const frame=host.querySelector('[data-inset-frame]');
    return {width:frame.getBoundingClientRect().width,ring:host.querySelectorAll('[data-inset-box]').length,
      scale:host.querySelector('[data-inset-scale]').textContent};
  });
  expect(drawn.width).toBeGreaterThan(100);
  expect(drawn.ring).toBe(1);
  expect(drawn.scale).toMatch(/^\d[\d,.]* (km|m)$/);
  expect(errors).toEqual([]);
});
