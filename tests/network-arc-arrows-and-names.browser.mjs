import {test,expect} from './fixtures.mjs';

// THE ARC DIAGRAM, FROM EXPERIMENT 244'S "NOT ESTABLISHED" (0.220): arcs carried no arrow, so a directed network's
// direction could not be read from them; and two names could touch. Vega measures names only in a browser, so this runs
// in one, drawing the specification as the Notes do.
const figure=n=>({directed:true,form:'arc',notDrawn:0,sentence:'',tables:{},
  nodes:Array.from({length:n},(_,i)=>({id:`n${i}`,label:`Place ${String.fromCharCode(65+i%26)}${i}`,x:i,y:0,degree:n-i,component:'c'})),
  links:Array.from({length:n-1},(_,i)=>({source:`n${i+1}`,target:`n${i}`,weight:1}))});

test('a directed arc diagram draws an arrow at each link\'s target, and no two names touch',async({page})=>{
  await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
  for(const n of [12,30,60]){
    const found=await page.evaluate(async fig=>{
      const {networkVegaSvg}=await import('/build/network-vega.js');
      const host=document.createElement('div');host.innerHTML=await networkVegaSvg(fig,{form:'arc'});document.body.append(host);
      const arrows=host.querySelectorAll('.mark-symbol.role-mark:not([class*="dots"]) path').length;
      const boxes=[...host.querySelectorAll('.mark-text text')].filter(t=>t.textContent.trim()).map(t=>t.getBoundingClientRect())
        .filter(b=>b.width>0).sort((a,b)=>a.left-b.left);
      // NEIGHBOURS THAT SHARE ROWS: two names whose heights overlap must keep 4 px apart across.
      let gap=Infinity;
      for(let i=1;i<boxes.length;i++)if(boxes[i].top<boxes[i-1].bottom&&boxes[i-1].top<boxes[i].bottom)gap=Math.min(gap,boxes[i].left-boxes[i-1].right);
      host.remove();return {arrows,gap,names:boxes.length};
    },figure(n));
    expect(found.arrows,`${n} nodes: one arrow per link`).toBe(n-1);
    expect(found.names).toBeGreaterThan(1);
    expect(found.gap,`${n} nodes: the closest two names`).toBeGreaterThanOrEqual(4);
  }
});
