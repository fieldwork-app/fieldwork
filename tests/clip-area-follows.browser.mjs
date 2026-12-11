import {test,expect} from './fixtures.mjs';

/** A CLIP TAKES THE BOUNDARY OF THE STUDY AREA CONNECTED (2026-12-10). Clip raster copies its study area's boundary as
 *  its cutline when an area is connected, but only when it held none. Added to a workflow with two study areas, it was
 *  connected to the first and copied it; connected then to the second, it kept the first's boundary. The sea-level
 *  example's fifth workflow clipped Surigao's ground with Manila's box and stopped: "do not overlap". Connecting a
 *  different study area copies that one's boundary. */
test.use({serviceWorkers:'block'});
const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
const MANILA=box(120.93,14.52,121.05,14.68),SURIGAO=box(125.42,9.66,125.75,9.93);
const flow=()=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Two cities',nodes:[
  {id:'manila',type:'study_area',x:20,y:20,params:{label:'Manila',source:'drawn',selectionMode:'polygon',geometry:MANILA}},
  {id:'surigao',type:'study_area',x:20,y:320,params:{label:'Surigao',source:'drawn',selectionMode:'polygon',geometry:SURIGAO}},
  {id:'clip',type:'clip_raster',x:420,y:20,params:{label:'Clip',method:'all-touched',marginPixels:0,cutline:{geometry:MANILA,selectionMode:'polygon'}}}],
  edges:[{id:'e1',from:'manila',to:'clip',port:'area'}]});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));

test('connecting a different study area to Clip raster copies that area’s boundary',async({page})=>{
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow());
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="clip"]').click();
  await page.locator('#inspector select[data-connect-port="area"]').selectOption('surigao');
  await expect.poll(async()=>(await stored(page)).edges.filter(e=>e.to==='clip').map(e=>`${e.from}>${e.port}`)).toEqual(['surigao>area']);
  expect((await stored(page)).nodes.find(n=>n.id==='clip').params.cutline.geometry).toEqual(SURIGAO);
});
