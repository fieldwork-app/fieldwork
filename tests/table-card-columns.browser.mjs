import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A TABLE OF MANY COLUMNS ON ITS CARD (the practitioner, 2026-12-04, of the Salmonella example's line list: "The sheer
 *  number of columns made the widget long"). Chosen that day: the column names that fit in two lines of the card, then
 *  how many more; every name in the card's hover box and in the Inspector. A table of a few columns keeps all its names. */
const table=(id,keys,y)=>({id,type:'table_input',x:20,y,params:{label:id,keys,valueField:'n',
  data:{kind:'data-table',keys,valueField:'n',rowCount:1,missingValueCount:0,rows:[{key:Object.fromEntries(keys.map(k=>[k,'x'])),value:1}]}}});
const many=['id','fall','sex','diaet','veget','vegan',...Array.from({length:144},(_,i)=>`column_${i+1}`)];
const workflow={schema:'fieldwork/workflow/1',name:'Columns',nodes:[table('wide',many,20),table('small',['concept','term'],400)],edges:[]};

test('a table of 150 columns shows the names that fit in two lines and how many more; a small one shows all',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'columns.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  const subtitle=id=>page.locator(`.react-flow__node[data-id="${id}"] .node-subtitle`);
  await expect(subtitle('wide')).toContainText(/^id, fall, sex.* and \d+ more → n$/,{timeout:45000});
  const shown=await subtitle('wide').evaluate(e=>{const s=getComputedStyle(e);
    return {lines:Math.round((e.getBoundingClientRect().height-parseFloat(s.paddingBottom))/parseFloat(s.lineHeight||'0')||0),height:e.getBoundingClientRect().height,lineHeight:s.lineHeight,text:e.textContent};});
  const lineHeight=await subtitle('small').evaluate(e=>e.getBoundingClientRect().height-parseFloat(getComputedStyle(e).paddingBottom));
  expect(shown.height-11,`${shown.text}`).toBeLessThanOrEqual(lineHeight*2+1);
  const named=shown.text.replace(/ and \d+ more → n$/,'').split(', ').length,more=Number(/and (\d+) more/.exec(shown.text)[1]);
  expect(named+more).toBe(150);
  await expect(subtitle('small')).toHaveText('concept, term → n');
  // Every name, in the hover box.
  await expect(page.locator('.react-flow__node[data-id="wide"] .hover-description')).toContainText('column_144');
  expect(errors).toEqual([]);
});
