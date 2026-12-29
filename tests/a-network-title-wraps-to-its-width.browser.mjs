import {test,expect} from './fixtures.mjs';

/** A NETWORK'S TITLE WRAPS TO THE FIGURE'S WIDTH (0.237, found by Verify on WebKit 2026-12-24). Vega keeps a title on one
 *  line and widens the drawing to hold it, so narrowing the plot could not bring it back: the HIV cluster network asked
 *  for 653 px was 731 wide with its plot at 543 or at 640, the title the widest thing in it, and its names were shown at
 *  12.5 px. On WebKit's fonts that title overran; on Chromium's here a longer one does, and is measured the same way.
 *  Vega measures text only in a browser, so this runs in one. */
const nodes=Array.from({length:6},(_,i)=>({id:`n${i}`,label:`KT89299${i}.1`,x:i*10,y:(i%3)*10,degree:1,component:'c'}));
const figure={directed:false,form:'node-link',notDrawn:0,sentence:'',tables:{},nodes,
  links:[{source:'n0',target:'n1',weight:1},{source:'n2',target:'n3',weight:1},{source:'n4',target:'n5',weight:1}]};
const LONG='HIV-1 pol molecular cluster network (TN93 \u2264 0.015, WHO SDRM-masked), Africa, every sequence from every study pooled';

test('a title wider than the figure wraps, every word kept, and the drawing is no wider than asked',async({page})=>{
  await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
  for(const width of [653,420]){
    const found=await page.evaluate(async ({fig,title,width})=>{
      const {networkVegaSvg}=await import('/build/network-vega.js');
      const svg=await networkVegaSvg(fig,{title,width});
      const host=document.createElement('div');host.innerHTML=svg;document.body.append(host);
      const drawn=Number(host.querySelector('svg').getAttribute('width'));
      // EACH LINE ITS OWN TSPAN, so the title is read line by line, joined by the space each break took.
      const heading=host.querySelector('.role-title-text text');
      const lines=heading?[...heading.querySelectorAll('tspan')].map(t=>t.textContent):[];
      const said=lines.length?lines.join(' '):heading?.textContent??'';
      host.remove();return {drawn,said};
    },{fig:figure,title:LONG,width});
    expect(found.drawn,`asked ${width}`).toBeLessThanOrEqual(width+0.5);
    expect(found.said,'every word of the title, in order').toBe(LONG);
  }
});

test('a title that fits stays one line',async({page})=>{
  await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
  const lines=await page.evaluate(async fig=>{
    const {networkVegaSvg}=await import('/build/network-vega.js');
    const host=document.createElement('div');host.innerHTML=await networkVegaSvg(fig,{title:'Clusters',width:653});
    const n=host.querySelectorAll('.role-title-text text').length;return n;},figure);
  expect(lines).toBe(1);
});
