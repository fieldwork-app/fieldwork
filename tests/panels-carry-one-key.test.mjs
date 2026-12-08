import test from 'node:test';
import assert from 'node:assert/strict';
import {mapPresentation} from '../build/map-communication.js';
import {polygonPanelsSvg} from '../build/catchment-output.js';

/** ONE KEY FOR A MAP IN PANELS (0.220; experiment 244 found Bunia's figure carrying two that did not match): the panels
 *  drew opaque swatches for their travel times, and the figure's key under them repeated the times in pale see-through
 *  colours and named observations, which panels do not draw. The panels' key is the figure's key, as with raster panels. */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const square=(x,y,d)=>({type:'Polygon',coordinates:[[[x,y],[x+d,y],[x+d,y+d],[x,y+d],[x,y]]]});
const band=(layer,minutes,d)=>({id:`${layer}-${minutes}`,name:`${layer} ${minutes} min`,layerName:layer,minutes,geometry:square(30.2-d/2,1.55-d/2,d)});
const polygons={kind:'isochrone',method:'Walking along the streets',
  features:['Geofabrik extract','Overture Maps'].flatMap(l=>[band(l,15,0.02),band(l,30,0.04)]),
  sites:[{id:'h',type:'Feature',properties:{name:'Hospital'},geometry:{type:'Point',coordinates:[30.2,1.55]}}],
  observations:{type:'FeatureCollection',features:[{id:'o',type:'Feature',properties:{name:'Case'},geometry:{type:'Point',coordinates:[30.21,1.56]}}]}};
const panels=[{layer:'Geofabrik extract'},{layer:'Overture Maps'}];
const node={id:'map',type:'map_output',params:{label:'Three sources',arrangement:{grid:'row',panels}}};
const workflow={nodes:[node],edges:[]};

test('a map in panels adds no second key; the panels\' own key is the figure\'s',()=>{
  const spec=mapPresentation(node,{nodeId:'map',label:'Map',view:'map',polygons},workflow);
  assert.deepEqual(spec.items,[],'no key beside the panels\' own');
  const single=mapPresentation({...node,params:{label:'One map'}},{nodeId:'map',label:'Map',view:'map',polygons},workflow);
  assert.ok(single.items.some(i=>/Within 15 min/.test(i.label)),'one map keeps its key');
});

test('the panels\' key names only what the panels draw: their bands and sites, not observations',()=>{
  const svg=polygonPanelsSvg(polygons,panels,'row',esc);
  assert.match(svg,/Within 15 min/);assert.match(svg,/squares: sites/i);
  assert.doesNotMatch(svg,/observations/,'panels draw no observations');
});
