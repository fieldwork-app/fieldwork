import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonSvg,polygonFrame} from '../build/catchment-output.js';
import {escapeHtml as esc} from '../build/inspector-kit.js';

/** A POLYGON MAP'S INSET, ITS FRAME AS DRAWN (PR #42's review, 2026-12-11): the frame said a key band the drawing left out,
 *  and an enlarged part's ground was the whole layer's. */
const square=(id,x,y,v)=>({type:'Feature',id,properties:{},value:v,geometry:{type:'Polygon',coordinates:[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]]}});
const p={kind:'regions',features:[square('a',0,0,1),square('b',1,0,5),square('c',0,1,9),square('d',1,1,3)],sites:[]};
const rectHeight=svg=>Number(svg.match(/^<rect width="850" height="([\d.]+)"/)[1]);

test('drawn without its key, the frame is as tall as the drawing', () => {
  const box=[0.2,0.2,0.8,0.8];
  const drawn=rectHeight(polygonSvg(p,esc,undefined,{box,withKey:false}));
  assert.equal(polygonFrame(p,undefined,box,undefined,false).height,drawn);
  // And with its key, as before.
  assert.equal(polygonFrame(p).height,rectHeight(polygonSvg(p,esc)));
});

test('an enlarged part is grounded on the ground its drawing covers, not the whole layer', () => {
  const box=[0.2,0.2,0.4,0.4];
  const [w,s,e,n]=polygonFrame(p,undefined,box,undefined,false).bounds;
  assert.ok(w<=0.2&&e>=0.4&&s<=0.2&&n>=0.4,'it covers the box');
  assert.ok(e-w<1&&n-s<1,'and not the whole 2 by 2 layer');
  assert.deepEqual(polygonFrame(p).bounds,[0,0,2,2],'the whole map keeps the layer\'s extent');
});

test('an inset of a polygon map is measured against the polygons drawn, not only the study area', async () => {
  const {polygonMapBounds}=await import('../build/catchment-output.js');
  const {insetBoxOf,boxAroundArea}=await import('../build/map-inset.js');
  const {staticMapFrame}=await import('../build/static-map.js');
  // The areas reach well past the study area, which is the middle of them.
  const wide={kind:'regions',features:[square('w',-5,-5,1),square('e',5,5,2)],sites:[]};
  const area={type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,1],[0,0]]]};
  const shown={polygons:wide,boundary:area,rows:[]};
  assert.equal(typeof insetBoxOf(boxAroundArea(area),staticMapFrame(shown).bounds),'string','the old frame: the study area is all of it');
  assert.equal(typeof polygonMapBounds,'function','a polygon map has its own frame to measure against');
  const bounds=polygonMapBounds(shown);
  assert.deepEqual(bounds,[-5,-5,6,6]);
  assert.ok(Array.isArray(insetBoxOf(boxAroundArea(area),bounds)),'centred on the study area, the inset is a part of the map');
  assert.equal(polygonMapBounds({boundary:area,rows:[]}),null,'no polygons, no polygon frame');
});
