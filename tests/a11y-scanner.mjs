import {writeFileSync,mkdirSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';

/** THE SECTION 508 SCAN'S PARTS, shared by tests/a11y-scan.browser.mjs and tests/a11y-scan-recent-widgets.browser.mjs
 *  (moved here 2026-12-12, 0.228 item 7). axe-core against WCAG 2.0 A and AA, or AAA's 7:1 for the high-contrast theme. */

// An Inspector button is pressed only to see whether it opens a dialog; these change or remove the work instead.
export const NOT_PRESSED=/delete|remove|run|clear|reset|download|export|save|discard|unlink|forget|undo|redo|copy|duplicate|apply|fetch/i;

export const scanner=(page,info,found,aaa=false)=>async(surface,theme,scope)=>{
  // THE TOAST IS MEASURED ON ITS OWN (2026-11-17): its timer can start a fade while axe is reading the page, which no wait
  // beforehand prevents (1.79 on the Widgets tab, dark, gate 199). tests/toast-contrast.browser.mjs holds every tone in
  // both themes, after its fade.
  // HIGH CONTRAST IS HELD TO AAA'S 7:1 (2026-11-26): axe's color-contrast-enhanced, on its own, beside the A and AA scan.
  let b=(aaa?new AxeBuilder({page}).withRules(['color-contrast-enhanced']):new AxeBuilder({page}).withTags(['wcag2a','wcag2aa'])).exclude('#toast');
  if(scope)b=b.include(scope);
  // SETTLED BEFORE IT IS MEASURED (found on WebKit's CI run of 2026-11-16): a toast caught mid-fade in the dark theme
  // read as contrast 1.41, its colours halfway through the transition. Running animations finish before the scan.
  // A toast raised a moment after a click (2026-11-17, light theme, 1.69 on #project-new) had not begun to fade when
  // the first check ran, so the page must be settled twice, a quarter of a second apart.
  const settled=()=>page.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'||a.effect?.getComputedTiming().iterations===Infinity),null,{timeout:5000}).catch(()=>{});
  for(let i=0;i<2;i++){await page.waitForTimeout(250);await settled();}
  const r=await b.analyze();
  for(const v of r.violations)found.push({project:info.project.name,surface,theme,rule:v.id,impact:v.impact,help:v.help,
    wcag:v.tags.filter(t=>/^wcag\d{3,}$/.test(t)),nodes:v.nodes.length,
    examples:v.nodes.slice(0,3).map(n=>n.target.join(' ')),
    detail:v.nodes.slice(0,3).map(n=>(n.any?.[0]?.message||n.all?.[0]?.message||n.none?.[0]?.message||'').slice(0,200))});
};

export const report=(info,found,name)=>{
  mkdirSync('test-results',{recursive:true});
  const mine=found.filter(f=>f.project===info.project.name);
  writeFileSync(`test-results/a11y-scan-${name}-${info.project.name}.json`,JSON.stringify(mine,null,1));
  const lines=mine.map(f=>`${f.rule} (${f.impact}) on ${f.surface} ${f.theme}: ${f.examples.join(' | ')} :: ${f.detail[0]}`);
  console.log(`A11Y ${name} ${info.project.name}\n`+(lines.join('\n')||'no violations'));
  return lines;
};

/** Each step's Inspector, reached as a keyboard user reaches it (focus, then Enter), and each dialog its buttons open,
 *  scanned once per dialog. Returns the steps that could not be reached and the dialogs scanned. */
export async function scanInspectors(page,scan,{ids,label,theme,dialogsSeen=new Set()}){
  const skipped=[];
  for(const id of ids){
    const node=page.locator(`.react-flow__node[data-id="${id}"]`);
    if(!await node.count())continue; // a button pressed on an earlier widget may have changed the workflow
    if(!await node.evaluate(el=>{el.focus();return true;},null,{timeout:3000}).catch(()=>false)){skipped.push(id);continue;}
    await page.keyboard.press('Enter');await page.waitForTimeout(250);
    const type=await page.evaluate(i=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')??'{}').nodes?.find(n=>n.id===i)?.type??i,id);
    await scan(`${label} inspector:${type}`,theme,'#inspector');
    const buttons=await page.locator('#inspector button:visible').evaluateAll(bs=>bs.map((b,i)=>({i,text:(b.textContent||b.getAttribute('aria-label')||'').trim(),disabled:b.disabled})));
    for(const b of buttons){
      if(b.disabled||!b.text||NOT_PRESSED.test(b.text))continue;
      const button=page.locator('#inspector button:visible').nth(b.i);
      if(!await button.count())continue;
      await button.click({timeout:3000}).catch(()=>{});await page.waitForTimeout(400);
      const open=page.locator('dialog[open]');
      if(await open.count()){
        const did=await open.first().getAttribute('id')??b.text;
        if(!dialogsSeen.has(did)){dialogsSeen.add(did);await scan(`${label} dialog:${did} (from ${type}: ${b.text})`,theme,'dialog[open]');}
        for(let k=0;k<3&&await page.locator('dialog[open]').count();k++){
          await page.keyboard.press('Escape');await page.waitForTimeout(250);
          const keep=page.locator('dialog[open] button:visible',{hasText:/^(Discard|Close|Cancel|Leave)/});
          if(await keep.count())await keep.first().click().catch(()=>{});
        }
      }
    }
  }
  return {skipped,dialogsSeen};
}
