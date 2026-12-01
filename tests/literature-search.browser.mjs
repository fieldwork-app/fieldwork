import {test,expect} from './fixtures.mjs';
import {readFileSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** FIND LITERATURE FOR EACH TERM, in the application (experiment 232). A terms table, the query shown per source before
 *  anything is sent, the search refused until an identity is open, then searched and kept with who and when, and a run
 *  that reads what was kept. Every source answers from what it said on 2026-11-28; nothing reaches a network. */
test.use({serviceWorkers:'block'});
const recorded=source=>JSON.parse(readFileSync(new URL(`./fixtures/literature/ebola-bats-mining-${source}.json`,import.meta.url)));
const PASS='literature-test-passphrase';
const terms=[['disease','Ebola'],['disease','Ebola virus disease'],['reservoir','bats'],['reservoir','fruit bats'],['exposure','mining']];
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Ebola, bats and mining',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:5,missingValueCount:5,
      rows:terms.map(([concept,term])=>({key:{concept,term},value:null}))}}},
  {id:'lit',type:'find_literature_for_terms',x:320,y:20,params:{label:'Find literature for each term',conceptColumn:'',termColumn:'',
    sources:['openalex','europe-pmc','pmc'],years:{from:2014,to:2024}}},
  {id:'works',type:'table_output',x:640,y:20,params:{label:'Works found'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'works',port:'table'}]};

test('a terms table searched in three sources, kept with who and when, and read by a run',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const asked=[];
  const chunks=[];page.on('request',r=>{if(/\/chunks\/literature-config-/.test(r.url()))chunks.push(r.url());});
  for(const [pattern,source] of [[/api\.openalex\.org\/works/,'openalex'],[/ebi\.ac\.uk\/europepmc/,'europe-pmc'],
    [/eutils\.ncbi\.nlm\.nih\.gov\/entrez\/eutils\/esearch/,'pmc'],[/eutils\.ncbi\.nlm\.nih\.gov\/entrez\/eutils\/esummary/,'pmc-summary']])
    await page.route(pattern,route=>{asked.push({source,url:route.request().url(),headers:route.request().headers()});
      // THE RECORDED ANSWERS ARE FIRST PAGES (2026-11-30, every page read): a later page is answered with nothing, as a
      // source at its end answers.
      const p=new URL(route.request().url()).searchParams,body=recorded(source).body;
      const later=(p.get('cursor')&&p.get('cursor')!=='*')||p.get('page')||(p.get('cursorMark')&&p.get('cursorMark')!=='*')||p.get('retstart');
      const answer=!later?body:source==='openalex'?{...body,results:[]}:source==='europe-pmc'?{...body,resultList:{result:[]}}
        :source==='pmc'?{esearchresult:{...body.esearchresult,idlist:[]}}:body;
      route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(answer)});});
  await page.route(/scholar\.google\.com|bvsalud\.org|scielo\.org|cochranelibrary\.com/,route=>{asked.push({source:'hand',url:route.request().url()});route.abort();});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'literature.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  // THE FIRST RUN reads the terms; the search step has nothing to read yet, and says so.
  await page.locator('#run-button').click();
  await page.locator('.react-flow__node[data-id="lit"]').click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector).toContainText('Find literature for each term');
  // LOADED ON FIRST USE (2026-11-29): the dialog, the query translators and the search are not fetched until
  // Configure… is pressed; the Inspector above was drawn without them.
  expect(chunks,'the literature dialog is not loaded at startup').toEqual([]);
  await inspector.locator('#configure-step').click();
  const dialog=page.locator('#literature-config');
  await expect(dialog).toBeVisible();
  expect(chunks.length,'the literature dialog loaded when Configure… was pressed').toBe(1);
  // EACH SOURCE'S QUERY, VERBATIM, BEFORE ANYTHING IS SENT.
  await expect(dialog.locator('[data-lit-translation="openalex"] .lit-query')).toHaveText('(Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining');
  await expect(dialog.locator('[data-lit-translation="europe-pmc"] .lit-query')).toContainText('PUB_YEAR:[2014 TO 2024]');
  await expect(dialog.locator('[data-lit-translation="pmc"]')).toContainText('MeSH');
  // MEDRXIV, THROUGH EUROPE PMC, AND THREE MORE SEARCHED BY HAND (2026-11-30).
  await expect(dialog.locator('[data-lit-translation="europe-pmc"] .lit-notes')).toContainText('medRxiv');
  for(const hand of ['scielo','lilacs','cochrane-library'])
    await expect(dialog.locator(`[data-lit-translation="${hand}"] a`),hand).toHaveAttribute('href',/^https:\/\//);
  await expect(dialog.locator('[data-lit-translation="google-scholar"] a')).toHaveAttribute('href',/scholar\.google\.com\/scholar\?q=/);
  await expect(dialog.locator('[data-lit-translation="global-index-medicus"]')).toContainText('Created by AI');
  // THE SCOPE CHOICES ARE RADIOS OF THEIR OWN SIZE, labels beside them inside the dialog (2026-11-29: a rule for text
  // boxes stretched them across the box and pushed the labels out of it).
  const box=await dialog.boundingBox();
  for(const value of ['everything','title-abstract']){
    const radio=await dialog.locator(`input[name="lit-scope"][value="${value}"]`).boundingBox();
    expect(radio.width,`the ${value} radio`).toBeLessThan(40);
    const label=await dialog.locator(`label:has(> input[name="lit-scope"][value="${value}"])`).boundingBox();
    expect(label.x+label.width,`the ${value} label`).toBeLessThanOrEqual(box.x+box.width);
    expect(label.height,`the ${value} label on one line`).toBeLessThan(60);
  }
  await dialog.locator('fieldset:has(input[name="lit-scope"])').screenshot({path:'test-results/literature-scope.png'});
  // NO IDENTITY, NO SEARCH.
  await expect(dialog.locator('#lit-search')).toBeDisabled();
  await expect(dialog.locator('[data-lit-search]')).toContainText('Open your identity first');
  expect(asked).toEqual([]);
  await dialog.locator('#lit-open-identity').click();
  const identity=page.locator('#identity-dialog');
  await identity.locator('#identity-name').fill('Test Practitioner');
  await identity.locator('#identity-new-passphrase').fill(PASS);await identity.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');
  await identity.locator('#identity-create').click();await saving;
  await identity.locator('#identity-close').click();
  // READY WHEN THE IDENTITY DIALOG CLOSES, nothing else touched (PR #12 review).
  await expect(dialog.locator('[data-lit-search]')).toContainText('Searching as Test Practitioner');
  await expect(dialog.locator('#lit-search')).toBeEnabled();
  // A YEAR THAT IS NOT ONE stays as typed and blocks Search and Apply; it is never dropped (PR #12 review).
  await dialog.locator('#lit-from').fill('20');await dialog.locator('#lit-from').press('Tab');
  await expect(dialog.locator('#lit-from')).toHaveValue('20');
  await expect(dialog.locator('#lit-search')).toBeDisabled();
  await expect(dialog.locator('#config-apply')).toBeDisabled();
  await expect(dialog).toContainText('"20" is not a year');
  expect(asked).toEqual([]);
  await dialog.locator('#lit-from').fill('2014');await dialog.locator('#lit-from').press('Tab');
  await expect(dialog.locator('#lit-search')).toBeEnabled();
  await dialog.locator('#lit-search').click();
  await expect(dialog.locator('[data-lit-search]')).toContainText('15 works kept',{timeout:30000});
  // THE WORKS AS JSON LINES (2026-11-30): one a line, every author with what their source said of them.
  const jsonl=page.waitForEvent('download');await dialog.locator('#lit-jsonl').click();
  const file=await jsonl;expect(file.suggestedFilename()).toMatch(/-works-\d{4}-\d{2}-\d{2}\.jsonl$/);
  const lines=readFileSync(await file.path(),'utf8').trimEnd().split('\n').map(l=>JSON.parse(l));
  expect(lines.length).toBe(15);
  expect(lines.some(w=>w.authorships?.some(a=>a.institutions?.some(i=>i.ror&&i.country)))).toBe(true);
  await expect(dialog.locator('[data-lit-search]')).toContainText('5 received of 953');
  await expect(dialog.locator('[data-lit-search]')).toContainText('5 received of 369');
  // THE WORKS FOUND CAN BE READ BEFORE APPLYING (2026-11-29), each title linked to its DOI where it has one.
  await expect(dialog.locator('[data-lit-work]')).toHaveCount(15);
  await expect(dialog.locator('.lit-works')).toContainText('Mapping the zoonotic niche of Ebola virus disease in Africa');
  await expect(dialog.locator('.lit-works a[href="https://doi.org/10.7554/elife.04395"]')).toBeVisible();
  expect([...new Set(asked.map(a=>a.source))].slice(0,4),'each source in turn, every page of one before the next').toEqual(['openalex','europe-pmc','pmc','pmc-summary']);
  expect(asked.some(a=>a.source==='hand'),'no source searched by hand is ever fetched').toBe(false);
  // A WORK FOUND BY HAND, ADDED BY ITS DOI (2026-11-30): looked up in Crossref, shown, then added as the person's.
  const crossref=JSON.parse(readFileSync(new URL('./fixtures/literature/crossref-scielo-bats.json',import.meta.url)));
  await page.route(/api\.crossref\.org\/works\//,route=>{asked.push({source:'crossref',url:route.request().url()});
    route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(crossref.body)});});
  await dialog.locator('#lit-doi').fill('https://doi.org/10.1590/0074-02760150048');
  await dialog.locator('#lit-doi-via').selectOption('SciELO');
  await dialog.locator('#lit-doi-look').click();
  await expect(dialog.locator('[data-lit-looked]')).toContainText('Bats and zoonotic viruses');
  await dialog.locator('#lit-doi-add').click();
  await expect(dialog.locator('[data-lit-added]')).toHaveCount(1);
  await expect(dialog.locator('[data-lit-added]')).toContainText('SciELO, added by Test Practitioner');
  // A DOI already among the works is said to be, not looked up again.
  await dialog.locator('#lit-doi').fill('10.7554/elife.04395');await dialog.locator('#lit-doi-look').click();
  await expect(dialog.locator('[data-lit-hand] [role="alert"]')).toContainText('already among the works');
  // THE NEW CHOICES ARE KEPT BY APPLY (2026-11-30: they were dropped).
  await dialog.locator('#lit-cochrane').check();await dialog.locator('#lit-preprints').check();
  await dialog.screenshot({path:'test-results/literature-config.png'});
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  // The search itself is in the payload store, under searchRef (0.210: an 85 MB search could not be kept in local storage).
  const kept=await page.evaluate(async()=>{const params=JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='lit').params;
    const search=params.search??await new Promise((resolve,reject)=>{const open=indexedDB.open('fieldwork');open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{const get=open.result.transaction('payloads','readonly').objectStore('payloads').get(params.searchRef);
        get.onsuccess=()=>resolve(get.result);get.onerror=()=>reject(get.error);};});
    return {...params,search};});
  expect([kept.cochraneOnly,kept.preprints,kept.search.added.length]).toEqual([true,'exclude',1]);
  // THE RUN READS WHAT WAS KEPT, and asks nothing.
  const before=asked.length;
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  expect(asked.length,'the run sent no request').toBe(before);
  await page.locator('.react-flow__node[data-id="lit"]').click();
  await expect(inspector).toContainText('by Test Practitioner');
  await expect(inspector).toContainText('15 works kept');
  // KEPT THROUGH A RELOAD, by digest.
  await page.reload();await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="lit"]').click();
  await expect(page.locator('#inspector-content')).toContainText('15 works kept');
  expect(errors).toEqual([]);
});

/** EVERY PAGE, SAID AS IT COMES, AND A STOP THAT KEEPS WHAT WAS READ (2026-11-30). OpenAlex alone, answering 5,000 works
 *  200 a page, each page a little slow; Stop is pressed once some have come. */
test('a long search says how far it has read, and Stop keeps what came',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const body=recorded('openalex').body,one=body.results[0];
  await page.route(/api\.openalex\.org\/works/,async route=>{
    const n=Number(new URL(route.request().url()).searchParams.get('page')??'1');
    await new Promise(r=>setTimeout(r,250));
    route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},
      body:JSON.stringify({...body,meta:{...body.meta,count:5000},results:Array.from({length:200},(_,i)=>({...one,doi:null,id:`https://openalex.org/W${n}-${i}`}))})});});
  const only={...workflow,nodes:workflow.nodes.map(n=>n.id==='lit'?{...n,params:{...n.params,sources:['openalex']}}:n)};
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'literature.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(only))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await page.locator('.react-flow__node[data-id="lit"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#literature-config');
  await dialog.locator('#lit-open-identity').click();
  const identity=page.locator('#identity-dialog');
  await identity.locator('#identity-name').fill('Test Practitioner');
  await identity.locator('#identity-new-passphrase').fill(PASS);await identity.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');await identity.locator('#identity-create').click();await saving;
  await identity.locator('#identity-close').click();
  await dialog.locator('#lit-search').click();
  await expect(dialog.locator('#lit-progress')).toContainText(/OpenAlex: [1-9][\d,]* of 5,000 works/);
  await dialog.locator('#lit-stop').click();
  await expect(dialog.locator('[data-lit-search]')).toContainText(/Stopped when asked, after [\d,]+ of 5,000 works/,{timeout:30000});
  await expect(dialog.locator('#lit-stop')).toHaveCount(0);
  expect(errors).toEqual([]);
});
