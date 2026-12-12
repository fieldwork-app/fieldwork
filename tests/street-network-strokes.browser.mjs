import {test,expect} from './fixtures.mjs';
import {importWorkflow} from './import-workflow.mjs';
import {blankWorkflow} from '../build/study-area.js';
import {collectPageErrors} from './page-errors.mjs';

/* THE STREETS DRAWN IN STROKES OF AT MOST 500 SEGMENTS (0.227). A story map of the two journeys into Uganda drew its street
 * network, 174,907 segments, as one canvas path: in WebKit the page drew no frame for 10 to 20 seconds after the story
 * opened, and the test of it timed out on its Back to Notes button. Replayed outside the app, the same path took 7,144 ms
 * to the next frame in WebKit and 32 ms in Chromium; half of it took 1,834 ms, a quarter of the time. The cost is in
 * building the path: zero-length segments, most of them at that zoom, become lone moveTo calls in WebKit, and each one
 * after a line costs CoreGraphics time in proportion to the path so far. In strokes of 500 it took 34 ms. The look is kept: the strokes are drawn
 * opaque in a pane of their own, and the pane carries the opacity, so where two strokes cross they are not darker. */

const SIDE=40,STEP=0.002;
const id=(i,j)=>`n${i}-${j}`;
const nodes=[],edges=[];
for(let i=0;i<SIDE;i++)for(let j=0;j<SIDE;j++)nodes.push({id:id(i,j),coordinates:[30+i*STEP,3+j*STEP]});
const both=(a,b)=>{edges.push({from:a,to:b,lengthM:220},{from:b,to:a,lengthM:220});};
for(let i=0;i<SIDE;i++)for(let j=0;j<SIDE;j++){if(i+1<SIDE)both(id(i,j),id(i+1,j));if(j+1<SIDE)both(id(i,j),id(i,j+1));}
const DRAWABLE=edges.filter(e=>e.from<=e.to).length;

test.use({serviceWorkers:'block'});

test('an interactive map draws a street network in strokes of at most 500 segments, at the opacity of one',async({page})=>{
  const errors=collectPageErrors(page);
  // Every canvas stroke, with the subpaths it carried and the alpha it was drawn at.
  await page.addInitScript(()=>{const P=CanvasRenderingContext2D.prototype,w=window;w.__strokes=[];let moves=0;
    const begin=P.beginPath,move=P.moveTo,stroke=P.stroke;
    P.beginPath=function(){moves=0;return begin.call(this);};
    P.moveTo=function(x,y){moves++;return move.call(this,x,y);};
    P.stroke=function(...a){w.__strokes.push({colour:String(this.strokeStyle),moves,alpha:this.globalAlpha,
      pane:this.canvas.closest('.leaflet-streets-pane')?getComputedStyle(this.canvas.closest('.leaflet-streets-pane')).opacity:null});
      moves=0;return stroke.apply(this,a);};});
  const w=blankWorkflow();
  w.nodes=[{id:'net',type:'network_input',x:60,y:60,params:{label:'Streets',inputMethod:'file',travelMode:'driving',
      data:{source:'a 40 by 40 grid',nodes,edges}}},
    {id:'map',type:'map_output',x:360,y:60,params:{label:'Map',presentation:'interactive',basemap:'none'}}];
  w.edges=[{id:'e1',from:'net',to:'map',port:'network'}];
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await importWorkflow(page,w,'grid.json');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs [data-output="map"]').click();
  await expect(page.locator('.catchment-leaflet')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.__strokes.filter(s=>s.colour==='#55706a').length)).toBeGreaterThan(1);
  const streets=await page.evaluate(()=>window.__strokes.filter(s=>s.colour==='#55706a'));
  // None in a stroke of more than 500, and every segment drawn: the map draws the streets more than once as it settles,
  // so the last drawing is the strokes that hold them all.
  expect(Math.max(...streets.map(s=>s.moves))).toBeLessThanOrEqual(500);
  expect(streets.slice(-Math.ceil(DRAWABLE/500)).reduce((n,s)=>n+s.moves,0)).toBe(DRAWABLE);
  // Opaque strokes in a pane at the streets' opacity: one network, one opacity.
  for(const s of streets){expect(s.alpha).toBe(1);expect(Number(s.pane)).toBeCloseTo(.9,5);}
  // Still one layer to the reader: one Street network in the layer control.
  const labels=await page.locator('.leaflet-control-layers-overlays label').allInnerTexts();
  expect(labels.filter(l=>/Street network/.test(l))).toHaveLength(1);
  expect(errors).toEqual([]);
});
