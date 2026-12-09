import {test,expect} from './fixtures.mjs';

/** THE TABLE WIDGETS AUDIT, 2026-12-08 (docs/audits/table-widgets-audit-2026-12-08.md): a wide file's Before, in Detect
 *  unusual counts and Join a table to the study area, counted the melted rows (one per record per column) above a table
 *  drawn wide. Each now counts the file's records. */
const wideTable=(n,columns)=>{
  const rows=[];
  for(let i=0;i<n;i++)for(const c of columns)rows.push({key:{week:`2024-W${String(i%52+1).padStart(2,'0')}`,site:`s${i}`,measure:c},value:i});
  return {kind:'data-table',keys:['week','site','measure'],valueField:'value',rowCount:rows.length,missingValueCount:0,
    wide:{measureKey:'measure',subjectKeys:['week','site']},rows};
};
const esc=`s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])`;

test('Detect unusual counts counts a wide file\'s records in Before, not its melted rows',async({page})=>{
  await page.goto('/?example=blank');
  await page.evaluate(async({table,esc})=>{
    const {openDetectConfig}=await import('/build/detect-ui.js');
    openDetectConfig({step:'Detect',table,source:'Counts',initial:{method:'ears-c1',timeField:'week'},apply:()=>{}},(0,eval)(esc));
  },{table:wideTable(30,['cases','visits','tests']),esc});
  const before=page.locator('.detect-before').first();
  await expect(before).toContainText('30 records');
  await expect(before).not.toContainText('90 rows');
});

test('Join a table to the study area says how many records are shown of how many',async({page})=>{
  await page.goto('/?example=blank');
  await page.evaluate(async({table,esc})=>{
    const {openJoinConfig}=await import('/build/area-join-ui.js');
    openJoinConfig({step:'Join',tableName:'Counts',areaName:'Area',columns:['week','site','measure'],table,
      initial:{keyField:'site',normalisation:'fuzzy',valueColumn:'',frameField:'',categoryField:''},apply:()=>{}},(0,eval)(esc));
  },{table:wideTable(400,['cases','visits','tests']),esc});
  const before=page.locator('.join-before').first();
  await expect(before).toContainText('400 records');
  await expect(before).not.toContainText('of 1,200 rows');
});
