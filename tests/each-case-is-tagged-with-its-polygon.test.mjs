import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';

/** EACH CASE TAGGED WITH ITS POLYGON (gis-5, 2026-12-26; the practitioner chose to extend Keep points inside the area).
 *  The GIS audit: no step tagged each case in a line list with the attributes of the polygon it falls in, a health zone
 *  or a flood stratum, so the enriched table could go on to a two-by-two table. Keep points inside the area wrote the
 *  polygon's name and dropped the cases outside. Made up: two health zones side by side, four cases, one outside both. */
const ring=(x,y,d)=>[[x,y],[x+d,y],[x+d,y+d],[x,y+d],[x,y]];
const zone=(id,name,x,code,stratum)=>({id,name,geometry:{type:'Polygon',coordinates:[ring(x,4,0.1)]},properties:{name,zone_code:code,flood_stratum:stratum}});
const kase=(id,lon)=>({type:'Feature',id,properties:{name:id,onset:'2026-12-01'},geometry:{type:'Point',coordinates:[lon,4.05]}});
const workflow=params=>{
  const w=blankWorkflow();
  w.nodes=[
    {id:'cases',type:'point_input',x:20,y:20,params:{label:'Cases',
      data:{type:'FeatureCollection',features:[kase('c1',30.05),kase('c2',30.06),kase('c3',30.15),kase('c4',30.5)]}}},
    {id:'zones',type:'polygon_input',x:20,y:200,params:{label:'Health zones',nameField:'name',
      data:{features:[zone('z1','Alpha',30,'HZ-01','low'),zone('z2','Beta',30.1,'HZ-02','high')]}}},
    {id:'tag',type:'clip_points_to_area',x:400,y:100,params:{label:'Cases by zone',keepBoundary:true,showExcluded:true,insideAttribute:'zone',...params}},
    {id:'table',type:'table_output',x:700,y:100,params:{label:'Tagged'}},
  ];
  w.edges=[{id:'a',from:'cases',to:'tag',port:'points'},{id:'b',from:'zones',to:'tag',port:'polygons'},{id:'c',from:'tag',to:'table',port:'points'}];
  return w;
};
const none=async()=>[];
const rows=run=>run.outputs.find(o=>o.nodeId==='table').rows.map(r=>r.attributes);

test('the zone code and flood stratum are copied onto each case, and the case outside is kept with them empty',async()=>{
  const run=await executeWorkflow(validateWorkflow(workflow({carryColumns:['zone_code','flood_stratum'],keepOutside:true})),none);
  const got=rows(run).map(r=>[r.name,r.zone,r.zone_code,r.flood_stratum]);
  assert.deepEqual(got,[['c1','Alpha','HZ-01','low'],['c2','Alpha','HZ-01','low'],['c3','Beta','HZ-02','high'],['c4',null,null,null]]);
  const receipt=run.receipts.find(r=>r.nodeId==='tag');
  assert.match(receipt.method,/3 inside/);
  assert.match(receipt.method,/the 1 outside kept/);
  assert.match(receipt.method,/zone_code, flood_stratum copied/);
  assert.match(receipt.facts,/fw:outsidePointsKept true/);
});

test('without keeping the outside, the case outside is set aside as before',async()=>{
  const run=await executeWorkflow(validateWorkflow(workflow({carryColumns:['zone_code']})),none);
  assert.deepEqual(rows(run).map(r=>[r.name,r.zone_code]),[['c1','HZ-01'],['c2','HZ-01'],['c3','HZ-02']]);
});

test('a column the cases already have is not overwritten: the run stops and names it',async()=>{
  await assert.rejects(executeWorkflow(validateWorkflow(workflow({carryColumns:['name']})),none),/"name".*already a column of the points/);
});

test('a column the layer does not have is named',async()=>{
  await assert.rejects(executeWorkflow(validateWorkflow(workflow({carryColumns:['district']})),none),/"district" is not a column of the polygon layer/);
});
