import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE PICKERS OFFER THE FILE'S COLUMNS, GROUP A (docs/audits/melted-counts-audit.md, decided 2026-11-29): a step reading
 *  a wide file never offers the melt's own key, "measure", as a column of the file. The check is exact: no option and no
 *  checkbox whose value is the measure key, not a search of the dialog's words. */
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const wide={id:'t',type:'table_input',x:20,y:200,params:{label:'Counties',keys:['county','measure'],valueField:'value',
  wide:{keys:['county'],valueFields:['total','male','female'],measureKey:'measure'},
  data:{kind:'data-table',keys:['county','measure'],valueField:'value',rowCount:6,missingValueCount:0,
    rows:[...melted('Alpha',{total:100,male:48,female:52}),...melted('Beta',{total:200,male:99,female:101})]}}};
const steps=[['vocab','map_terms_to_vocabulary','records'],['chains','transmission_chains','records'],['tbt','two_by_two','records'],
  ['dedup','deduplicate_records','records'],['detect','detect_unusual_counts','records']];
const SETTINGS={map_terms_to_vocabulary:{column:'county',decisions:{}},detect_unusual_counts:{timeField:'county',method:'ears-c1'},
  deduplicate_records:{format:'table',nameField:'county',nameMatch:'exact',fuzzyThreshold:0.85,blockDistanceM:500,nearDistanceM:50,
    matchThreshold:0.8,reviewThreshold:0.6,decisions:[]}};
test('no step offers the melt\'s measure key as a column of a wide file',async({page})=>{
  const errors=collectPageErrors(page);
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Pickers',nodes:[wide,
    ...steps.map(([id,type],i)=>({id,type,x:380+(i%2)*280,y:20+Math.floor(i/2)*130,params:{label:type,...SETTINGS[type]}}))],
    edges:steps.map(([id,,port])=>({id:`e-${id}`,from:'t',to:id,port}))};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'p.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.react-flow__node[data-id="vocab"]')).toBeVisible();
  await page.locator('#run-button').click();
  await page.waitForTimeout(1500);
  for(const [id,type] of steps){
    await page.locator(`.react-flow__node[data-id="${id}"]`).click();
    await page.locator('#inspector-content #configure-step').click();
    const dialog=page.locator('dialog[open]').last();
    await expect(dialog,`${type} opens Configure`).toBeVisible();
    if(type==='deduplicate_records'&&await dialog.locator('#dedup-format').count())await dialog.locator('#dedup-format').selectOption('table');
    await expect(dialog.locator('option[value="measure"], input[value="measure"]'),`${type} offers no "measure"`).toHaveCount(0);
    await expect(dialog.locator('option[value="county"], input[value="county"]').first(),`${type} offers the file's own county`).toBeAttached();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

/** GROUP B, RATE (decided 2026-11-29): on a wide file Rate asked the practitioner to call the table long ("one row per
 *  measure, named in a key column") and to name the melt's key. It reads the table's own reading instead: the file's
 *  columns are the numerator and denominator, and its key columns the groups. */
test('Rate on a wide file offers the file\'s columns, asks nothing about the shape, and computes from them',async({page})=>{
  const errors=collectPageErrors(page);
  const deaths={id:'t',type:'table_input',x:20,y:20,params:{label:'Districts',keys:['district','measure'],valueField:'value',
    wide:{keys:['district'],valueFields:['deaths','population'],measureKey:'measure'},
    data:{kind:'data-table',keys:['district','measure'],valueField:'value',rowCount:4,missingValueCount:0,
      rows:[{key:{district:'North',measure:'deaths'},value:12},{key:{district:'North',measure:'population'},value:4000},
        {key:{district:'South',measure:'deaths'},value:3},{key:{district:'South',measure:'population'},value:3000}]}}};
  const rate={id:'r',type:'rate',x:380,y:20,params:{label:'Death rate',source:'table',numeratorField:'',denominatorField:'',
    denominatorUnit:'people',rateKind:'proportion',multiplier:1000,minimumDenominator:0,numeratorPeriod:'',denominatorVintage:''}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Rate',nodes:[deaths,rate],edges:[{id:'e',from:'t',to:'r',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'r.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#rate-config');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('#rate-form'),'no question about the shape').toHaveCount(0);
  await expect(dialog.locator('#rate-measure'),'no key column to name').toHaveCount(0);
  await expect(dialog.locator('#rate-numerator option[value="deaths"]')).toBeAttached();
  await expect(dialog.locator('option[value="measure"], option[value="value"]')).toHaveCount(0);
  await dialog.locator('#rate-numerator').selectOption('deaths');
  await dialog.locator('#rate-denominator').selectOption('population');
  await dialog.locator('#rate-group').selectOption('district');
  await dialog.locator('#rate-period').fill('2024');await dialog.locator('#rate-period').press('Tab');
  await dialog.locator('#rate-vintage').fill('2024 census');await dialog.locator('#rate-vintage').press('Tab');
  await expect(dialog.locator('.relate-shares')).toContainText('North');
  await expect(dialog.locator('.relate-shares tr',{hasText:'North'})).toContainText('3');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  // Kept as the step computes it: the melted table, one row per measure, under the melt's own key.
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params);
  expect([params.tableForm,params.measureKey,params.numeratorField,params.denominatorField,params.groupBy])
    .toEqual(['long','measure','deaths','population','district']);
  expect(errors).toEqual([]);
});

/** GROUP B, CHART (decided 2026-11-29): on a wide file, "One panel per" offered "measure", a column no file had, and the
 *  look-alike "Or one panel per column" listed nothing usable and threw. The file's columns are offered as one choice,
 *  said as its columns; nothing called "measure" is shown; the look-alike is not offered there. */
test('Chart on a wide file offers its columns as panels, in its own words',async({page})=>{
  const errors=collectPageErrors(page);
  const byWeek={id:'t',type:'table_input',x:20,y:20,params:{label:'Weekly',keys:['week','measure'],valueField:'value',
    wide:{keys:['week'],valueFields:['cases','tests'],measureKey:'measure'},
    data:{kind:'data-table',keys:['week','measure'],valueField:'value',rowCount:4,missingValueCount:0,
      rows:[{key:{week:'2024-01-01',measure:'cases'},value:4},{key:{week:'2024-01-01',measure:'tests'},value:40},
        {key:{week:'2024-01-08',measure:'cases'},value:7},{key:{week:'2024-01-08',measure:'tests'},value:52}]}}};
  const chart={id:'c',type:'chart_output',x:380,y:20,params:{label:'Weekly chart'}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Chart',nodes:[byWeek,chart],edges:[{id:'e',from:'t',to:'c',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="c"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('dialog[open]').last();
  await expect(dialog).toBeVisible();
  const panels=dialog.locator('#chart-panels-by');
  await expect(panels).toBeVisible();
  const labels=await panels.locator('option').allInnerTexts();
  expect(labels.some(l=>/^each of its columns: cases, tests$/.test(l.trim())),labels.join(' | ')).toBe(true);
  expect(labels.map(l=>l.trim())).not.toContain('measure');
  await expect(dialog.locator('#chart-key-column option',{hasText:/^measure$/})).toHaveCount(0);
  await expect(dialog.locator('[data-panel-column]')).toHaveCount(0);
  await panels.selectOption({label:'each of its columns: cases, tests'});
  await expect(dialog.locator('[data-panel-mark="cases"]')).toBeAttached();
  expect(errors).toEqual([]);
});

/** GROUP C, RELATE (decided 2026-11-29): from a wide second table only "value", a mix of every column, could be brought,
 *  and matching on the county found three rows each. Its own columns are offered, each brought by its name. */
test('Relate brings a wide second table\'s column by its name',async({page})=>{
  const errors=collectPageErrors(page);
  const cases={id:'c',type:'table_input',x:20,y:20,params:{label:'Cases',keys:['county'],valueField:'cases',
    data:{kind:'data-table',keys:['county'],valueField:'cases',rowCount:2,missingValueCount:0,
      rows:[{key:{county:'Alpha'},value:7},{key:{county:'Beta'},value:9}]}}};
  const census={...wide,id:'w',y:260};
  const relate={id:'r',type:'relate_table',x:420,y:120,params:{label:'Cases with population',on:'county',bring:'',normalisation:'exact'}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Relate',nodes:[cases,census,relate],
    edges:[{id:'a',from:'c',to:'r',port:'records'},{id:'b',from:'w',to:'r',port:'related'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'r.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#relate-config');
  await expect(dialog).toBeVisible();
  const offered=(await dialog.locator('#relate-bring option').allInnerTexts()).map(t=>t.trim());
  for(const c of ['total','male','female'])expect(offered,offered.join(' | ')).toContain(c);
  expect(offered).not.toContain('measure');expect(offered).not.toContain('value');
  await dialog.locator('#relate-bring').selectOption('total');
  await expect(dialog).not.toContainText('more than one');
  expect(errors).toEqual([]);
});

/** GROUP C, SELECT ROWS BY VALUE (decided 2026-11-29): "counties whose total is at least 150" could not be asked; only
 *  "measure" could be chosen. The file's columns are offered, and a range on one keeps whole records. */
test('Select rows keeps the counties whose total is in range, counted in records',async({page})=>{
  const errors=collectPageErrors(page);
  const select={id:'s',type:'select_rows',x:420,y:20,params:{label:'Large counties',keyColumn:'',values:[]}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Select',nodes:[wide,select],edges:[{id:'e',from:'t',to:'s',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'s.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#select-config');
  await expect(dialog).toBeVisible();
  const offered=(await dialog.locator('#select-key option').allInnerTexts()).map(t=>t.trim());
  expect(offered,offered.join(' | ')).toContain('total');
  expect(offered).toContain('which of its columns: total, male, female');
  expect(offered).not.toContain('measure');
  await dialog.locator('#select-key').selectOption('total');
  await dialog.locator('#select-mode').selectOption('range');
  await dialog.locator('#select-from').fill('150');await dialog.locator('#select-from').press('Tab');
  await expect(dialog.locator('.select-preview-count')).toHaveText('Keeps 1 of 2 records; 1 left out.');
  expect(errors).toEqual([]);
});

/** GROUP C, REGRESSION (decided 2026-11-29): a wide file's columns could not be named as outcome or exposure, and the
 *  model was fitted on its melted rows. Its columns are offered by name. */
test('Regression offers a wide file\'s columns as outcome and exposure',async({page})=>{
  const errors=collectPageErrors(page);
  const days={id:'d',type:'table_input',x:20,y:20,params:{label:'Days',keys:['day','measure'],valueField:'value',
    wide:{keys:['day'],valueFields:['visits','ozone'],measureKey:'measure'},
    data:{kind:'data-table',keys:['day','measure'],valueField:'value',rowCount:4,missingValueCount:0,
      rows:[{key:{day:'2023-06-06',measure:'visits'},value:12},{key:{day:'2023-06-06',measure:'ozone'},value:61},
        {key:{day:'2023-06-07',measure:'visits'},value:30},{key:{day:'2023-06-07',measure:'ozone'},value:88}]}}};
  const reg={id:'g',type:'regression',x:400,y:20,params:{label:'Visits on ozone',family:'poisson',outcome:'',exposure:{column:'',as:'numeric'},adjust:[],errors:'model',level:95}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Reg',nodes:[days,reg],edges:[{id:'e',from:'d',to:'g',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'g.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="g"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#regression-config');
  await expect(dialog).toBeVisible();
  const outcomes=await dialog.locator('#reg-outcome option').evaluateAll(o=>o.map(x=>x.value).filter(Boolean));
  expect(outcomes.sort()).toEqual(['day','ozone','visits']);
  const exposures=await dialog.locator('#reg-exposure option').evaluateAll(o=>o.map(x=>x.value).filter(Boolean));
  expect(exposures).toContain('ozone');expect(exposures).not.toContain('measure');expect(exposures).not.toContain('value');
  expect(errors).toEqual([]);
});

/** PR #14's Copilot review, second round (2026-11-30): Deduplicate read the file's columns only from a Table input
 *  connected straight to it, so a wide file arriving through Select rows offered the melt's "measure" and "value". */
test('Deduplicate offers a wide file\'s columns when the file arrives through another step',async({page})=>{
  const errors=collectPageErrors(page);
  const select={id:'s',type:'select_rows',x:380,y:20,params:{label:'Both counties',keyColumn:'county',values:['Alpha','Beta']}};
  const dedup={id:'dd',type:'deduplicate_records',x:720,y:20,params:{label:'Repeats',...SETTINGS.deduplicate_records,blockColumns:['county']}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Dedup',nodes:[wide,select,dedup,{id:'out',type:'table_output',x:1060,y:20,params:{label:'Kept'}}],
    edges:[{id:'e1',from:'t',to:'s',port:'records'},{id:'e2',from:'s',to:'dd',port:'records'},{id:'e3',from:'dd',to:'out',port:'table'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'d.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="dd"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const boxes=page.locator('input[data-dedup-columns="compareColumns"]');
  await expect(boxes.first()).toBeAttached();
  const offered=await boxes.evaluateAll(els=>els.map(e=>e.value));
  expect(offered,offered.join(' | ')).toEqual(['county','total','male','female']);
  expect(errors).toEqual([]);
});

/** PR #14's Copilot review, second round (2026-11-30): Regression's preview counted a wide file's melted rows, each
 *  holding one of a record's columns, so no row carried both the outcome and the exposure. It counts records. */
test('Regression\'s preview counts a wide file\'s records',async({page})=>{
  const errors=collectPageErrors(page);
  const rec=(person,values)=>Object.entries(values).map(([measure,value])=>({key:{person,measure},value}));
  const people={id:'p',type:'table_input',x:20,y:20,params:{label:'People',keys:['person','measure'],valueField:'value',
    wide:{keys:['person'],valueFields:['ill','vanilla'],measureKey:'measure'},
    data:{kind:'data-table',keys:['person','measure'],valueField:'value',rowCount:7,missingValueCount:0,
      rows:[...rec('p1',{ill:1,vanilla:1}),...rec('p2',{ill:1,vanilla:0}),...rec('p3',{ill:0,vanilla:0}),...rec('p4',{ill:0})]}}};
  const model={id:'m',type:'regression',x:380,y:20,params:{label:'Illness on vanilla',family:'logistic',outcome:'ill',
    cases:['1'],controls:['0'],exposure:{column:'vanilla',as:'categorical'},adjust:[],errors:'profile'}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Model',nodes:[people,model],edges:[{id:'e',from:'p',to:'m',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'m.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="m"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const preview=page.locator('#regression-config [data-config-section="preview"]');
  await expect(preview).toContainText('3 of 4 rows are usable by this model');
  await expect(preview).toContainText('1 row is left out: vanilla missing (1)');
  expect(errors).toEqual([]);
});

/** PR #14's Copilot review, sixth round (2026-11-30): a declared wide file whose population is a key column, as Relate
 *  brings one, offered only its measures, so the population could not be the denominator. */
test('Rate offers a declared file\'s numeric key column as a denominator',async({page})=>{
  const errors=collectPageErrors(page);
  const deaths={id:'t',type:'table_input',x:20,y:20,params:{label:'Districts',keys:['district','population','measure'],valueField:'value',
    wide:{keys:['district','population'],valueFields:['deaths'],measureKey:'measure'},
    data:{kind:'data-table',keys:['district','population','measure'],valueField:'value',rowCount:2,missingValueCount:0,
      rows:[{key:{district:'North',population:'4000',measure:'deaths'},value:12},{key:{district:'South',population:'3000',measure:'deaths'},value:3}]}}};
  const rate={id:'r',type:'rate',x:380,y:20,params:{label:'Death rate',source:'table',numeratorField:'',denominatorField:'',
    denominatorUnit:'people',rateKind:'proportion',multiplier:1000,minimumDenominator:0,numeratorPeriod:'',denominatorVintage:''}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Rate',nodes:[deaths,rate],edges:[{id:'e',from:'t',to:'r',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'r.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#rate-config');
  await expect(dialog.locator('#rate-denominator option[value="population"]')).toBeAttached();
  await expect(dialog.locator('#rate-denominator option[value="district"]'),'a name is not a number').toHaveCount(0);
  await dialog.locator('#rate-numerator').selectOption('deaths');
  await dialog.locator('#rate-denominator').selectOption('population');
  await expect(dialog.locator('#rate-form')).toHaveCount(0);
  expect(errors).toEqual([]);
});
