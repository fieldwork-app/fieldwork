import {test as base,expect as baseExpect} from '@playwright/test';
import {appendFileSync,readFileSync} from 'node:fs';
import {answerFromRecordedCopies} from './recorded-copies.mjs';
const APP_VERSION=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;

/** EVERY BROWSER TEST, WITH NO TILE SERVER BEHIND IT. From 0.87.0 a map that states no basemap draws OpenStreetMap (the
 *  practitioner, 2026-11-10: "The default should be OSM"), so every test that draws a map would otherwise fetch real
 *  tiles: slow, dependent on someone else's server, and against OpenStreetMap's tile policy for automated use. Tile
 *  requests are answered here with a blank tile. A test that is about tiles registers its own answer after this one, and
 *  Playwright runs the most recently registered route first, so its answer wins.
 *
 *  Outside services with a recorded copy are answered from it the same way (recorded-copies.mjs). */
const BLANK=Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a4944415478'  +'9c6360000002000154a24f7e0000000049454e44ae426082','hex');
const TILES=/^https:\/\/([abc]\.)?tile\.(openstreetmap|opentopomap)\.org\//;
/** A SECOND DEVICE IS STILL NOT A FIRST VISIT (2026-12-15). A test that makes its own context with browser.newContext
 *  does not get the page fixture below, so nothing seeded the seen version there and the opening dialog intercepted the
 *  clean-device and offline runs. Every test that needs a context of its own makes it here instead, and gets the same
 *  seeding; a test about the opening dialog itself uses browser.newContext directly. */
export async function freshContext(browser,options={}){
  const context=await browser.newContext(options);
  await context.addInitScript(version=>{
    try{if(!localStorage.getItem('fieldwork-seen-version-v1'))localStorage.setItem('fieldwork-seen-version-v1',version);}catch{/* unavailable */}
  },APP_VERSION);
  return context;
}
export const test=base.extend({
  /** Set `test.use({openingDialog:true})` in tests that verify the first-visit / version-update opening dialog.
   *  All other browser tests pre-seed the seen version so the opening modal does not intercept unrelated workflows. */
  openingDialog:[false,{option:true}],
  page:async({page,openingDialog},use,testInfo)=>{
    if(!openingDialog)await page.addInitScript(version=>{
      try{if(!localStorage.getItem('fieldwork-seen-version-v1'))localStorage.setItem('fieldwork-seen-version-v1',version);}catch{/* unavailable */}
    },APP_VERSION);
    // WHAT A TEST ASKS OF THE OUTSIDE WORLD (2026-11-20, gating audit), with FIELDWORK_NETLOG naming a file: registered
    // first, so it runs last, after every answer a test or a recorded copy gives; what reaches it goes to the network.
    if(process.env.FIELDWORK_NETLOG)await page.route(()=>true,route=>{const url=new URL(route.request().url());
      if(!/^(127\.0\.0\.1|localhost|\[::1\])$/.test(url.hostname)&&/^https?:$/.test(url.protocol))
        appendFileSync(process.env.FIELDWORK_NETLOG,JSON.stringify({test:`${testInfo.file.split('/').pop()} › ${testInfo.title}`,
          host:url.hostname,path:url.pathname.slice(0,160)})+'\n');
      return route.fallback();});
    await page.route(TILES,route=>route.fulfill({status:200,contentType:'image/png',body:BLANK}));
    await answerFromRecordedCopies(page);
    // A MEASUREMENT, NOT A MODE (docs/audits/test-reliance-audit.md, 2026-11-30): with FIELDWORK_STRIP naming selectors,
    // whatever matches them is removed as it is drawn. A test that passes normally and fails so was reading that text.
    if(process.env.FIELDWORK_STRIP)await page.addInitScript(selectors=>{
      const strip=()=>document.querySelectorAll(selectors).forEach(el=>el.remove());
      new MutationObserver(strip).observe(document,{childList:true,subtree:true});},process.env.FIELDWORK_STRIP);
    // CONTOUR LINES ASKS BEFORE LONG TRACING (2026-12-14), and a run under the gate's load can cross the three seconds
    // where the same run alone does not (Rio de Janeiro's 28 levels, 2.6 s alone). Answered OK, as the practitioner who
    // ran the example would: Playwright otherwise dismisses it and the run stops. A test with its own dialog handler,
    // as the one that asserts the question, answers it itself.
    // Any other dialog is dismissed, as Playwright does where nothing listens.
    page.on('dialog',dialog=>{if(page.listenerCount('dialog')>1)return;
      void (/ Trace them\?$/.test(dialog.message())?dialog.accept():dialog.dismiss()).catch(()=>{});});
    await use(page);
  },
});
// A MEASUREMENT, NOT A MODE (docs/audits/test-reliance-audit.md, 2026-11-30): with FIELDWORK_VISIBLE_TEXT set, every
// toContainText reads the text a person can see (innerText) rather than all text, folded and hidden included. A test
// that passes normally and fails so was passing on text nobody could see.
// Only a whole container is measured (the Inspector, main, body), and case is ignored, because visible text carries the
// page's CSS capitals ("RESULT") and SVG text has none: those would be the instrument failing, not the test.
const WHOLE=/^locator\('(#inspector-content|main|body|\.inspector)'\)(\.first\(\))?$/;
const visibleOnly=matchers=>{const plain=matchers.toContainText.bind(matchers),not=matchers.not.toContainText.bind(matchers.not);
  matchers.toContainText=async(expected,options={})=>{
    if(process.env.FIELDWORK_WHERE&&typeof expected==='string')await matchers._where?.(expected);
    return plain(expected,{useInnerText:true,ignoreCase:true,...options});};
  matchers.not.toContainText=(expected,options={})=>not(expected,{useInnerText:true,ignoreCase:true,...options});return matchers;};
const expect=process.env.FIELDWORK_VISIBLE_TEXT
  ?Object.assign((actual,...rest)=>{const m=baseExpect(actual,...rest);
    if(typeof actual?.textContent==='function'&&WHOLE.test(String(actual))){
      // Where the words are, and what hides them: a measurement aid, printed, never asserted.
      m._where=expected=>actual.first().evaluate((root,want)=>{
        const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
        while((n=walker.nextNode()))if(n.textContent.includes(want)){
          const chain=[];let el=n.parentElement;
          while(el&&el!==root.parentElement){const cs=getComputedStyle(el);
            chain.push(`${el.tagName.toLowerCase()}${el.id?'#'+el.id:''}${el.className&&typeof el.className==='string'?'.'+el.className.split(' ').join('.'):''}`
              +(el.tagName==='DETAILS'&&!el.open?'[CLOSED]':'')+(cs.display==='none'?'[display:none]':'')+(el.hidden?'[hidden]':''));
            el=el.parentElement;}
          return chain.slice(0,8).join(' < ');}
        return '(not found in the DOM yet)';},expected).then(where=>console.log(`WHERE ${JSON.stringify(expected)}: ${where}`)).catch(()=>{});
      return visibleOnly(m);}
    return m;},baseExpect)
  :baseExpect;
export {expect};
