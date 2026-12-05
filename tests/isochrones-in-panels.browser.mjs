import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** ISOCHRONES IN PANELS (0.215). A Map arranged in panels drew two networks' isochrones as one isochrone plot, all bands
 *  of both on one frame: the plot for layers carrying minutes did not look at Arrange. Found building the roads example,
 *  three sources' walks from one hospital. */
test.use({serviceWorkers:'block'});
const network=(spacing)=>{const ids=['a','b','c','d'];
  return {nodes:ids.map((id,i)=>({id,coordinates:[-0.136+i*spacing,51.513]})),
    edges:ids.slice(1).flatMap((id,i)=>{const lengthM=spacing*69_400;return [{from:ids[i],to:id,lengthM},{from:id,to:ids[i],lengthM}];}),source:'A test network'};};
const iso=(id,label,y)=>({id,type:'isochrone',x:400,y,params:{label,zone:30,hemisphere:'north',minutes:4,thresholds:[2,4],fillHoles:true,speedMPerMin:75,bufferM:25,maxSnapM:100,direction:'outbound'}});

test('two isochrones arranged in panels are drawn in two panels, each with its bands',async({page})=>{
  const errors=collectPageErrors(page);
  await page.route(/tile\.openstreetmap\.org|basemaps|tiles/,route=>route.abort('failed'));
  const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Isochrones side by side',nodes:[
    {id:'site',type:'point_input',x:20,y:40,params:{label:'Site',data:{type:'FeatureCollection',features:[{type:'Feature',id:'s1',geometry:{type:'Point',coordinates:[-0.136,51.513]},properties:{name:'Site'}}]}}},
    {id:'net-a',type:'network_input',x:20,y:200,params:{label:'Network A',inputMethod:'file',data:network(0.0015)}},
    {id:'net-b',type:'network_input',x:20,y:400,params:{label:'Network B',inputMethod:'file',data:network(0.0010)}},
    iso('iso-a','Source A',200),iso('iso-b','Source B',400),
    {id:'map',type:'map_output',x:700,y:300,params:{label:'Side by side',basemap:'none',polygonInputCount:2,arrangement:{grid:'row',panels:[{layer:'Source A'},{layer:'Source B'}]}}}],
    edges:[{id:'s-a',from:'site',to:'iso-a',port:'sites'},{id:'s-b',from:'site',to:'iso-b',port:'sites'},
      {id:'n-a',from:'net-a',to:'iso-a',port:'network'},{id:'n-b',from:'net-b',to:'iso-b',port:'network'},
      {id:'m-a',from:'iso-a',to:'map',port:'polygons'},{id:'m-b',from:'iso-b',to:'map',port:'polygons_2'}]};
  await page.goto('/');await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  const panels=page.locator('#map g[data-map-panel]');
  await expect(panels).toHaveCount(2);
  for(const i of [0,1]){
    const fills=await panels.nth(i).locator('path[data-catchment]').evaluateAll(ps=>[...new Set(ps.map(p=>p.getAttribute('fill')))]);
    expect(fills.length,`panel ${i+1}: one colour for each band`).toBe(2);
  }
  await expect(page.locator('#map')).toContainText('Within 2 min');
  // The key promises squares for sites; each panel draws its site.
  await expect(page.locator('#map')).toContainText('Squares: sites');
  for(const i of [0,1])await expect(panels.nth(i).locator('path[data-plot-site]')).toHaveCount(1);
  // Each band is the colour its key gives it.
  const key=await page.locator('#map g[data-band] rect').evaluateAll(rs=>rs.map(r=>r.getAttribute('fill')));
  const drawn=await panels.nth(0).locator('path[data-catchment]').evaluateAll(ps=>ps.map(p=>[p.getAttribute('fill'),p.getAttribute('fill-opacity')]));
  for(const [fill,opacity] of drawn){expect(key).toContain(fill);expect(opacity).toBe('1');}
  expect(errors).toEqual([]);
});
