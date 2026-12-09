/** A PART WITH NO VALUE READS AS NO DATA, WITH A STUDY AREA UNDER IT (2026-12-08). Found on a team planner's map of
 *  tasks by country, a world map wired as the study area: every country with no tasks was drawn light green, because
 *  the area was painted #dbe8d6 and a no-value part is the neutral at a low opacity over it. Under parts that carry
 *  values the area keeps its outline and gives up its fill, so the neutral is the only thing a no-value part shows. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonSvg} from '../build/catchment-output.js';

const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const square=(id,x,value)=>({id,name:id,value,geometry:{type:'Polygon',coordinates:[[[x,0],[x+1,0],[x+1,1],[x,1],[x,0]]]}});
const AREA={type:'Polygon',coordinates:[[[0,0],[4,0],[4,1],[0,1],[0,0]]]};
const areaPath=svg=>/<path data-fill-role="context" data-study-area[^>]*>/.exec(svg)?.[0];

test('under parts that carry values, the study area is an outline with no fill',()=>{
  const p={kind:'regions',features:[square('A',0,5),square('B',1,12),square('C',2,undefined),square('D',3,30)],sites:[],layerName:'Tasks'};
  const area=areaPath(polygonSvg(p,esc,AREA));
  assert.ok(area,'the wired area is drawn');
  assert.match(area,/fill="none"/);
  assert.match(area,/stroke="#668870"/);
});

test('under parts with no values, the study area keeps its wash',()=>{
  const p={kind:'regions',features:[square('A',0),square('B',1)],sites:[]};
  assert.match(areaPath(polygonSvg(p,esc,AREA)),/fill="#dbe8d6"/);
});
