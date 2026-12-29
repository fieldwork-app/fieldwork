import {test,expect} from './fixtures.mjs';
import {zipSync,strToU8} from 'fflate';
import {storedTable} from './stored-table.mjs';

/** A TIDE GAUGE'S RECORD, READ AS A TABLE (2026-12-10, the practitioner: "let's build the tide gauge data reader so we can
 *  download them as tables"). PSMSL's .rlrdata, or its bundle, chosen under Your file: a year with no value is kept. */
test.use({serviceWorkers:'block'});

const ANNUAL=' 1993;  7228;N;000\n 1994;  7296;N;000\n 2001;-99999;N;000\n 2013;  7600;Y;001\n 2014;  7511;N;000\n';
const openImport=async page=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="table_input"]').click();
  const id=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='table_input').id);
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  await page.locator('#configure-step').click();
  return id;
};
const keep=async(page,id,keys)=>{
  await page.locator('#table-shape').selectOption('long');
  await page.locator('#table-value').selectOption('msl_mm');
  const wanted=keys.split(/,\s*/);
  for(const box of await page.locator('dialog[open] #table-keys input[type=checkbox]:enabled').all())
    await box.setChecked(wanted.includes(await box.getAttribute('value')));
  await page.locator('#table-dialog #config-apply').click();await expect(page.locator('#table-dialog #config-apply')).toBeHidden();
  await expect.poll(async()=>(await storedTable(page)).data?.rows?.length??0).toBeGreaterThan(0);
  return (await storedTable(page)).data;
};

test('one gauge’s annual means: a row per year, the year with no value kept and counted',async({page})=>{
  const id=await openImport(page);
  await page.locator('#table-file').setInputFiles({name:'145.rlrdata',mimeType:'text/plain',buffer:Buffer.from(ANNUAL)});
  await expect(page.locator('#table-workbook')).toContainText('PSMSL annual means: 1 station, 5 years, 1 year with no value');
  const data=await keep(page,id,'psmsl_id, year');
  expect(data.rows.length).toBe(5);expect(data.missingValueCount).toBe(1);
  expect(data.rows.find(r=>r.key.year==='2013').value).toBe(7600);
  // THE FILE'S DIGEST is of its bytes (2026-12-11): it was of the empty text a PSMSL file leaves unread as CSV.
  const {createHash}=await import('node:crypto');
  expect(data.source.sha256).toBe(createHash('sha256').update(Buffer.from(ANNUAL)).digest('hex'));
});

test('PSMSL’s bundle: every station named from its list; a zip of anything else is refused by name',async({page})=>{
  const id=await openImport(page);
  const bundle=zipSync({'rlr_annual/filelist.txt':strToU8('  145;  14.583333; 120.966667; MANILA, S. HARBOR                       ; 660; 011; N\n 1708;   9.783333; 125.500000; SURIGAO                                 ; 660; 056; N\n'),
    'rlr_annual/data/145.rlrdata':strToU8(ANNUAL),'rlr_annual/data/1708.rlrdata':strToU8(' 1993;  7014;N;000\n')});
  await page.locator('#table-file').setInputFiles({name:'other.zip',mimeType:'application/zip',buffer:Buffer.from(zipSync({'a.csv':strToU8('a,b\n1,2\n')}))});
  await expect(page.locator('dialog[open]')).toContainText('holds no PSMSL records');
  await page.locator('#table-file').setInputFiles({name:'rlr_annual.zip',mimeType:'application/zip',buffer:Buffer.from(bundle)});
  await expect(page.locator('#table-workbook')).toContainText('PSMSL annual means: 2 stations, 6 years');
  const data=await keep(page,id,'psmsl_id, name, year');
  expect(data.rows.length).toBe(6);
  expect(data.rows.find(r=>r.key.psmsl_id==='1708').key.name).toBe('SURIGAO');
});

test('several stations’ files chosen together are one table; another kind of file among them is refused',async({page})=>{
  const id=await openImport(page);
  await page.locator('#table-file').setInputFiles([{name:'145.rlrdata',mimeType:'text/plain',buffer:Buffer.from(ANNUAL)},{name:'cases.csv',mimeType:'text/csv',buffer:Buffer.from('a,b\n1,2\n')}]);
  await expect(page.locator('dialog[open]')).toContainText('Not PSMSL’s: cases.csv');
  await page.locator('#table-file').setInputFiles([{name:'145.rlrdata',mimeType:'text/plain',buffer:Buffer.from(ANNUAL)},{name:'1708.rlrdata',mimeType:'text/plain',buffer:Buffer.from(' 1993;  7014;N;000\n')}]);
  await expect(page.locator('#table-workbook')).toContainText('PSMSL annual means: 2 stations, 6 years');
  const data=await keep(page,id,'psmsl_id, year');
  expect(data.rows.length).toBe(6);
  // WHERE THEY WERE READ FROM (2026-12-11): the files as chosen, and a digest of what they hold. It was a zip's name no
  // file has, psmsl-145-1708.zip, and the digest of nothing, e3b0c442…, so a project could not say which files to choose
  // again once its rows were not kept.
  const EMPTY='e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  expect(data.source.filename).toBe('145.rlrdata, 1708.rlrdata');
  expect(data.source.bytes).toBe(Buffer.byteLength(ANNUAL)+Buffer.byteLength(' 1993;  7014;N;000\n'));
  expect(data.source.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(data.source.sha256).not.toBe(EMPTY);
});

test('a second choice of several files that fails leaves the first table’s source as it was',async({page})=>{
  // Gemini's review of PR #43 (2026-12-11): the files were noted before they were read, so a refused second choice
  // left its names, size and digest to be saved over the table already read.
  const id=await openImport(page);
  await page.locator('#table-file').setInputFiles({name:'145.rlrdata',mimeType:'text/plain',buffer:Buffer.from(ANNUAL)});
  await expect(page.locator('#table-workbook')).toContainText('PSMSL annual means: 1 station, 5 years');
  await page.locator('#table-file').setInputFiles([{name:'145.rlrdata',mimeType:'text/plain',buffer:Buffer.from(ANNUAL)},{name:'notes.csv',mimeType:'text/csv',buffer:Buffer.from('a,b\n1,2\n')}]);
  await expect(page.locator('dialog[open]')).toContainText('Not PSMSL’s: notes.csv');
  const data=await keep(page,id,'psmsl_id, year');
  const {createHash}=await import('node:crypto');
  expect(data.source.filename).toBe('145.rlrdata');
  expect(data.source.sha256).toBe(createHash('sha256').update(Buffer.from(ANNUAL)).digest('hex'));
});
