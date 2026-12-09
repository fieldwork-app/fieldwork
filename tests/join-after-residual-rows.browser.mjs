import {test,expect} from './fixtures.mjs';

/** FOUND REPLAYING THE DENGUE EXAMPLE'S SEVENTH WORKFLOW, 2026-12-09: Regression's rows with their fitted values and
 *  residuals were marked wide without the subject keys every wide table carries, and Join a table to the study area's
 *  Configure… threw before its dialog showed. The step after a regression in that workflow is that join. */
test('Join a table to the study area opens on a regression\'s rows with their residuals',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(String(e.stack||e)));
  await page.goto('/?example=blank');
  const r=await page.evaluate(async()=>{
    const {rowsWithResiduals}=await import('/build/regression.js');
    const {openJoinConfig,joinDraftOf}=await import('/build/area-join-ui.js');
    const rows=[{municipio:'A',t:30,h:100},{municipio:'B',t:29,h:300},{municipio:'C',t:31,h:50}];
    const src={kind:'data-table',keys:['municipio','measure'],valueField:'value',wide:{measureKey:'measure',subjectKeys:['municipio']},
      rows:rows.flatMap(r=>[{key:{municipio:r.municipio,measure:'t'},value:r.t},{key:{municipio:r.municipio,measure:'h'},value:r.h}])};
    const table=rowsWithResiduals(src,rows,{fitted:[30,29,31]},'t','linear');
    const ring=[[0,0],[1,0],[1,1],[0,1],[0,0]];
    const parts=['A','B','C'].map((n,i)=>({id:n,name:n,geometry:{type:'Polygon',coordinates:[ring.map(([x,y])=>[x+i,y])]},properties:{name:n}}));
    try{const initial=joinDraftOf({label:'J'},table,parts,table.keys);
      openJoinConfig({step:'J',tableName:'T',areaName:'A',columns:table.keys,table,parts,initial,apply:()=>{}},s=>String(s));
      return 'opened '+!!document.querySelector('dialog[open]');}catch(e){return 'threw '+e.stack;}
  });
  expect(r).toBe('opened true');
  expect(errors).toEqual([]);
});

/** THE SAME WORKFLOW, BEFORE ANY RUN (2026-12-09, the dengue replay's next stop): Join reads its columns up the workflow,
 *  and a regression was read as giving its estimates, term and statistic, whatever it gives. Giving rows, it hands on
 *  the columns of the table it read. */
test('Join a table to the study area offers a regression\'s row columns before a run',async({page})=>{
  const ring=[[0,0],[3,0],[3,1],[0,1],[0,0]];
  const rows=[['A',30,100],['B',29,300],['C',31,50],['D',28,400]].flatMap(([district,t,h])=>
    [{key:{district,measure:'t'},value:t},{key:{district,measure:'h'},value:h}]);
  const data={kind:'data-table',keys:['district','measure'],valueField:'value',rows,rowCount:rows.length,missingValueCount:0,
    wide:{measureKey:'measure',subjectKeys:['district']}};
  const w={schema:'fieldwork/workflow/1',id:'p',label:'Residuals joined',exampleId:'blank',nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'Area',source:'drawn',selectionMode:'polygon',geometry:{type:'Polygon',coordinates:[ring]}}},
    {id:'table',type:'table_input',x:20,y:200,params:{label:'Districts',keys:['district','measure'],valueField:'value',data}},
    {id:'model',type:'regression',x:300,y:200,params:{label:'t on h',family:'linear',outcome:'t',exposure:{column:'h',as:'numeric'},adjust:[],errors:'wald',gives:'rows'}},
    {id:'join',type:'join_table_to_area',x:600,y:120,params:{label:'Residuals on the area'}}],
    edges:[{id:'e1',from:'table',to:'model',port:'records'},{id:'e2',from:'model',to:'join',port:'records'},{id:'e3',from:'area',to:'join',port:'area'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="join"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const options=await page.locator('#join-key option').allTextContents();
  expect(options).toContain('district');
  expect(options).not.toContain('term');
});
