/** THE BORDERS BETWEEN AREAS, AS THE MAP CHOOSES (2026-12-08). The practitioner, on a world map of tasks by country:
 *  *"For whole world map we can keep the country outlines very thin so we can see the colors on small countries."* A
 *  border is drawn at the same width on every part, so on a small part it covers the fill. Very thin is chosen on the
 *  Map; left alone the borders are what they were. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonSvg,polygonPanelsSvg} from '../build/catchment-output.js';
import {areaBorderWidth} from '../build/outline-style.js';

const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const square=(id,x,value)=>({id,name:id,value,geometry:{type:'Polygon',coordinates:[[[x,0],[x+1,0],[x+1,1],[x,1],[x,0]]]}});
const P={kind:'regions',features:[square('A',0,5),square('B',1,12),square('C',2,30)],sites:[],layerName:'Tasks'};
const widths=svg=>[...svg.matchAll(/<path data-catchment="[^"]*"[^>]*?stroke-width="([\d.]+)"/g)].map(m=>Number(m[1]));

test('left alone, the borders between shaded areas are as they were',()=>{
  assert.deepEqual(widths(polygonSvg(P,esc)),[.6,.6,.6]);
  assert.deepEqual(widths(polygonSvg(P,esc,null,{borders:'thin'})),[.6,.6,.6]);
});

test('very thin borders leave a small area its colour, on the figure and the interactive map',()=>{
  const thin=widths(polygonSvg(P,esc,null,{borders:'very-thin'}));
  assert.equal(thin.length,3);
  for(const w of thin)assert.ok(w>0&&w<.6,`${w} is thinner than .6`);
  assert.ok(areaBorderWidth('very-thin',1)<areaBorderWidth('thin',1));
  assert.equal(areaBorderWidth(undefined,1),1);
});

test('the study area under them is drawn very thin too, since on a world map its outline is the coast',()=>{
  const AREA={type:'Polygon',coordinates:[[[0,0],[3,0],[3,1],[0,1],[0,0]]]};
  const area=svg=>Number(/<path data-fill-role="context" data-study-area[^>]*stroke-width="([\d.]+)"/.exec(svg)?.[1]);
  assert.equal(area(polygonSvg(P,esc,AREA)),1.5);
  assert.ok(area(polygonSvg(P,esc,AREA,{borders:'very-thin'}))<1.5);
});

/** BOUNDARIES ON EVERY MAP (2026-12-08). The practitioner asked whether there was an option for thin boundary lines,
 *  and, on hearing it reached only maps with a polygon layer, *"Yes do that"*: one choice for every boundary the Map
 *  draws, offered whenever it draws one, from very thin to thick as the country outline is. */
import {staticBoundaryMap} from '../build/static-map.js';
const AREA2={type:'Polygon',coordinates:[[[0,0],[3,0],[3,1],[0,1],[0,0]]]};
const POINT={id:'p1',name:'Clinic',coordinates:[1,0.5],relation:'Inside',status:'NoFlag'};
const studyArea=svg=>Number(/<path data-fill-role="context"[^>]*stroke-width="([\d.]+)"/.exec(svg)?.[1]);
const pointMap=areaBorders=>staticBoundaryMap({kind:'spatial-map',boundary:AREA2,rows:[POINT],centers:[],...(areaBorders?{areaBorders}:{})},undefined,esc,s=>s||'');

test('on a map of points, the study area outline takes the chosen thickness',()=>{
  assert.equal(studyArea(pointMap()),1.5);
  assert.equal(studyArea(pointMap('thin')),1.5);
  assert.ok(studyArea(pointMap('very-thin'))<1.5);
  assert.ok(studyArea(pointMap('medium'))>1.5);
  assert.ok(studyArea(pointMap('thick'))>studyArea(pointMap('medium')));
});

test('medium and thick run in order, as the country outline does',()=>{
  const at=c=>areaBorderWidth(c,1);
  assert.ok(at('very-thin')<at('thin')&&at('thin')<at('medium')&&at('medium')<at('thick'));
  assert.ok(widths(polygonSvg(P,esc,null,{borders:'thick'})).every(w=>w>.6));
});

test('maps in panels draw their polygon borders at the chosen thickness',()=>{
  const PANELS={kind:'regions',features:[{...square('A',0,5),layerName:'One'},{...square('B',1,12),layerName:'Two'}],sites:[]};
  const borders=svg=>[...svg.matchAll(/fill-rule="evenodd" stroke="[^"]*" stroke-width="([\d.]+)"/g)].map(m=>Number(m[1]));
  const at=choice=>borders(polygonPanelsSvg(PANELS,[{layer:'One'},{layer:'Two'}],'row',esc,choice));
  assert.deepEqual(at(),[.6,.6]);
  assert.ok(at('very-thin').every(w=>w<.6));
  assert.ok(at('thick').every(w=>w>.6));
});
