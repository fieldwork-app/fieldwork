import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** KEPT PASSAGES REACH THE NOTES (experiment 240, step 4; moved to 0.214 by the practitioner, 2026-12-03). A passage kept
 *  in Appraise works is the source's words, a quoted note; the note written from it is the person's, an authored note about
 *  that quote, under their name; and the work is in the write-up's References through its citation. Nothing is fetched. */
const at='2026-12-02T10:00:00.000Z';
const works=[{key:'10.9999/made-up',doi:'10.9999/made-up',title:'A made-up review of field epidemiology training',year:2024,authors:'Ann Author',
  venue:'Journal of Made-up Studies',ids:{pmcid:'PMC0000001'},foundIn:['openalex'],openAccess:true,authorships:[{name:'Ann Author'}]}];
const search={query:{blocks:[[{concept:'c',term:'field epidemiology'}]]},startedAt:at,endedAt:at,by:{name:'Test Practitioner'},
  sources:[{source:'openalex',request:'r',startedAt:at,endedAt:at,outcome:'answered',received:1,reported:1}],works};
const appraisal={decisions:[],
  marks:[{id:'mark-1',work:'10.9999/made-up',pmcid:'PMC0000001',section:'Results',
    selector:{type:'TextQuoteSelector',exact:'trained 400 residents',prefix:'Programmes in 12 countries ',suffix:', most in outbreak'},
    licence:'CC BY 4.0',read:at,by:{name:'Test Practitioner'},at}],
  markNotes:[{mark:'mark-1',words:'About 33 residents a country.',by:{name:'Test Practitioner'},at}]};
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Marking',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'c',term:'field epidemiology'},value:null}]}}},
  {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},
  {id:'appraise',type:'appraise_works',x:600,y:20,params:{label:'Appraise works',appraisal}},
  {id:'out',type:'table_output',x:900,y:20,params:{label:'Works'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'},{id:'c',from:'appraise',to:'out',port:'table'}]};

test.use({serviceWorkers:'block'});
test('a passage kept and a note written from it reach the Notes, and the work is in the References',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'marking.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="notes"]').click();
  const quote=page.locator('.notes-note.k-quoted').filter({hasText:'trained 400 residents'});
  await expect(quote).toHaveCount(1);
  const note=page.locator('.notes-note.k-authored').filter({hasText:'About 33 residents a country.'});
  await expect(note).toHaveCount(1);
  await expect(page.locator('[data-section="References"] .notes-reference.r-work')).toContainText('A made-up review of field epidemiology training');
  // NUMBERED TO THE WORK, the quote and the note alike (Copilot's review of PR #20: the quote carried no number).
  await expect(quote.locator('.notes-cite')).toHaveText('[1]');
  await expect(note.locator('.notes-cite')).toHaveText('[1]');
  expect(errors).toEqual([]);
});
