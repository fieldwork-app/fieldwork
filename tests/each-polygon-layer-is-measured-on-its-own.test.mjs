/** EACH POLYGON LAYER IS MEASURED ON ITS OWN (0.228, 2026-12-12). How wide a Map draws each layer, for the note that says
 *  a layer is smaller than the marks over it, measured every polygon layer at the extent of all of them: a small layer
 *  beside a large one was never said to be small, and the measuring was N layers times every vertex, 5.4 s of a 5.5 s run
 *  at 192 layers of 20 areas. Found profiling why a Map's run grows faster than its polygon layers (0.228 item 5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow,validateWorkflow} from '../build/core.js';

const circle=(cx,cy,r)=>{const out=[];for(let i=0;i<32;i++){const a=2*Math.PI*i/32;out.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}out.push(out[0]);return out;};
const layer=(id,label,cx,cy,r)=>({id,type:'polygon_input',x:0,y:0,params:{label,
  data:{type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{name:label},geometry:{type:'Polygon',coordinates:[circle(cx,cy,r)]}}]}}});

test('a small polygon layer beside a large one is said to be smaller than the marks over it', async () => {
  const w=validateWorkflow({schema:'fieldwork/workflow/1',name:'Two',nodes:[
    layer('big','Province',29,1,2),layer('small','Clinic grounds',29.5,1.2,0.002),
    {id:'map',type:'map_output',x:300,y:0,params:{label:'Map',presentation:'plot',polygonInputCount:2}}],
    edges:[{id:'e1',from:'big',to:'map',port:'polygons'},{id:'e2',from:'small',to:'map',port:'polygons_2'}]});
  const r=await executeWorkflow(w,async()=>[],()=>{},()=>{},{validated:true});
  const text=JSON.stringify(r);
  assert.match(text,/Clinic grounds is drawn about \d+ of the figure’s 850 units across/);
  assert.doesNotMatch(text,/Province is drawn about/);
});
