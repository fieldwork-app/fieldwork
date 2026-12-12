import {test,expect} from './fixtures.mjs';
import {dragConnection} from './canvas-drag.mjs';

/** A WIDGET SHOWS ONE ROW PER KIND OF INPUT (0.228, 2026-12-12). The practitioner: *"We should not end up with grotesque
 *  canvases with overgrown output widgets."* A Map grew one row per layer connected: 24 layers made it about 720 px tall
 *  at 100%, and fitting the canvas drew it at 30%, where nothing reads. Inputs of one kind now share one row, saying how
 *  many and naming them; each connection still draws to it; and a drop on it adds one rather than replacing one. */
const sq=(x,d=0.02)=>({type:'Polygon',coordinates:[[[x,1],[x+d,1],[x+d,1+d],[x,1+d],[x,1]]]});
const polygons=(i)=>({id:`g${i}`,type:'polygon_input',x:0,y:i*160,params:{label:`Districts ${i+1}`,
  data:{type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{name:'A'},geometry:sq(29+i*0.05)}]}}});
const lines=(i)=>({id:`l${i}`,type:'line_input',x:0,y:640+i*160,params:{label:`Route ${i+1}`,inputMethod:'file',
  data:{kind:'lines',source:`Route ${i+1}`,features:[{type:'Feature',id:'r',properties:{name:'R'},geometry:{type:'LineString',coordinates:[[29,1],[29.1,1.1]]}}]}}});
const workflow={schema:'fieldwork/workflow/1',name:'Rows',exampleId:'blank',
  nodes:[...[0,1,2,3].map(polygons),...[0,1].map(lines),
    {id:'map',type:'map_output',x:520,y:200,params:{label:'Map',presentation:'plot',polygonInputCount:3,linesInputCount:2}}],
  edges:[{id:'e0',from:'g0',to:'map',port:'polygons'},{id:'e1',from:'g1',to:'map',port:'polygons_2'},{id:'e2',from:'g2',to:'map',port:'polygons_3'},
    {id:'e3',from:'l0',to:'map',port:'lines'},{id:'e4',from:'l1',to:'map',port:'lines_2'}]};
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));

test('three polygon layers and two line layers are two rows, and a fourth dropped on the row is added',async({page})=>{
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  const map=page.locator('.react-flow__node[data-id="map"]');
  await expect(map).toBeVisible();
  const rows=map.locator('.node-port-row:not(.node-add-layer)');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('3 Areas: Districts 1, Districts 2, Districts 3');
  await expect(rows.nth(1)).toContainText('2 Lines: Route 1, Route 2');
  // Every connection still drawn, into its kind's row.
  await expect(page.locator('.react-flow__edge')).toHaveCount(5);
  const row=map.locator('.react-flow__handle[data-handleid="group:polygons"]');
  await expect(row).toHaveCount(1);
  await dragConnection(page,page.locator('.react-flow__node[data-id="g3"] .react-flow__handle.source'),row,
    async()=>(await saved(page)).edges.length===6);
  const w=await saved(page);
  expect(w.edges.filter(e=>e.to==='map').map(e=>e.port).sort()).toEqual(['lines','lines_2','polygons','polygons_2','polygons_3','polygons_4']);
  await expect(rows.nth(0)).toContainText('4 Areas');
});

test('a Map taking five kinds of input shows four rows, the last saying what else arrived',async({page})=>{
  const pt=(id,label)=>({id,type:'point_input',x:0,y:0,params:{label,data:{type:'FeatureCollection',
    features:[{type:'Feature',id:'p',properties:{name:'P'},geometry:{type:'Point',coordinates:[29.02,1.02]}}]}}});
  const area={id:'s',type:'study_area',x:0,y:0,params:{label:'Area',source:'drawn',selectionMode:'polygon',geometry:sq(29,0.3)}};
  const w={...workflow,nodes:[...workflow.nodes,pt('p1','Clinics'),pt('p2','Wells'),area],
    edges:[...workflow.edges,{id:'e5',from:'p1',to:'map',port:'points'},{id:'e6',from:'p2',to:'map',port:'context'},
      {id:'e7',from:'s',to:'map',port:'area'},{id:'e8',from:'g3',to:'map',port:'polygons_4'}]};
  w.nodes=w.nodes.map(n=>n.id==='map'?{...n,params:{...n.params,polygonInputCount:4}}:n);
  w.nodes.forEach((n,i)=>{if(n.id!=='map'){n.x=0;n.y=i*170;}});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  const map=page.locator('.react-flow__node[data-id="map"]');
  const rows=map.locator('.node-port-row:not(.node-add-layer)');
  await expect(rows).toHaveCount(4);
  await expect(map.locator('[data-row="group:more"]')).toContainText('more: ');
  await expect(page.locator('.react-flow__edge')).toHaveCount(9);
});

test('a table with many key columns keeps its subtitle to a few lines, the rest on hover',async({page})=>{
  // Found checking every widget for growth (0.228): the subtitle of a wide table joined every key column.
  const keys=Array.from({length:30},(_,i)=>`district_code_${i+1}`);
  const key=Object.fromEntries([...keys.map(k=>[k,'x']),['measure','cases']]);
  const table={id:'t',type:'table_input',x:20,y:20,params:{label:'Wide',keys:[...keys,'measure'],valueField:'value',
    wide:{keys,valueFields:['cases'],measureKey:'measure'},
    data:{kind:'data-table',keys:[...keys,'measure'],valueField:'value',rowCount:1,missingValueCount:0,rows:[{key,value:1}]}}};
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({schema:'fieldwork/workflow/1',name:'Wide',exampleId:'blank',nodes:[table],edges:[]}))});
  const node=page.locator('.react-flow__node[data-id="t"]');
  await expect(node.locator('.node-subtitle')).toContainText(/One row per (district_code_1.* and \d+ more|30 key columns)/);
  await expect(node.locator('.hover-description')).toContainText('district_code_30');
  expect(await node.locator('.node-subtitle').evaluate(el=>el.offsetHeight)).toBeLessThanOrEqual(70);
});
