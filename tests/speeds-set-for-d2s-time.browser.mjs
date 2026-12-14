import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** SPEEDS SET FOR D2'S TIME, in Configure… (0.229 item 1; the practitioner, 2026-12-13: "Yes to editable speed as option
 *  but we put default first, max speed if available and indicate so if used in default"). Along a driving network the
 *  engine's speeds come first; a speed set for a road class times that class's roads, the run's table carries the new
 *  minutes, and the Inspector's Result names the speeds, the set one marked. */
const at=(x,y)=>[31.6+x/110900,4.85+y/110574];
// Three sides of a square, 100 m each: residential, residential with 40 km/h posted on it, then primary.
const seg=(a,b,lengthM,driveS,postedM,roadClass)=>[a,b].map((x,i)=>({from:i?b:a,to:i?a:b,lengthM,driveS,postedM,roadClass}));
const NETWORK={source:'a square of streets, driven',nodes:[{id:'s0',coordinates:at(0,0)},{id:'s1',coordinates:at(0,100)},
  {id:'s2',coordinates:at(100,100)},{id:'s3',coordinates:at(100,0)}],
  edges:[...seg('s0','s1',100,12,0,'residential'),...seg('s1','s2',100,9,100,'residential'),...seg('s2','s3',100,100/(65/3.6),0,'primary')]};
const point=(id,c)=>({type:'FeatureCollection',features:[{type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:c}}]});
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Speeds',nodes:[
  {id:'net',type:'network_input',x:20,y:20,params:{label:'Streets',inputMethod:'file',travelMode:'driving',data:NETWORK}},
  {id:'home',type:'point_input',x:20,y:200,params:{label:'Home',data:point('home',at(0,-10))}},
  {id:'clinic',type:'point_input',x:20,y:380,params:{label:'Clinic',data:point('clinic',at(100,-10))}},
  {id:'go',type:'measure_distance',x:360,y:200,params:{label:'Home to clinic',unit:'metres'}},
  {id:'out',type:'table_output',x:660,y:200,params:{label:'Legs'}}],
  edges:[{id:'e0',from:'home',to:'go',port:'points'},{id:'e1',from:'clinic',to:'go',port:'candidates'},
    {id:'e2',from:'net',to:'go',port:'network'},{id:'e3',from:'go',to:'out',port:'table'}]};

test.use({serviceWorkers:'block'});

test('speeds set by road class time D2, and the Result names them, the set one marked',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="go"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#distance-config');
  const choice=dialog.getByLabel('Speeds for D2’s time');
  await expect(choice).toHaveValue('');
  await expect(dialog.locator('[data-road-speed]')).toHaveCount(0);
  await choice.selectOption('set');
  const residential=dialog.getByLabel('residential, km an hour',{exact:true});
  await expect(residential).toHaveValue('30');
  await residential.fill('20');await residential.blur();
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='go').params);
  expect(params.roadSpeedsKmh).toEqual({residential:20});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="go"]').click();
  const said=page.locator('#inspector-content [data-road-speeds-said]');
  await expect(said).toContainText('residential 20 (set here)');
  await expect(said).toContainText('Private roads, rest areas and service areas are driven.');
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('D2’s time is at speeds set here for some road classes.');
  // Residential at 20 km/h (18 s), the posted 100 m as it was (9 s), primary at 65: 32.54 s, 0.5423 minutes.
  await page.locator('[data-view="results"]').click();
  await page.locator('[data-output="out"]').click();
  const heads=(await page.locator('#table-panel th').allInnerTexts()).map(h=>h.trim());
  const cells=await page.locator('#table-panel tbody tr').first().locator('td').allInnerTexts();
  const minutes=Number(cells[heads.indexOf('d2_minutes')]);
  expect(Math.abs(minutes-(18+9+100/(65/3.6))/60)).toBeLessThan(0.001);
  expect(errors).toEqual([]);
});
