import test from 'node:test';
import assert from 'node:assert/strict';
import {relateTable,relateShape,keptSaid} from '../build/relate-table.js';

/** A ROW WITH AN EMPTY VALUE IS A ROW (2026-12-10). PSMSL's annual means: Legaspi, 522, has a row for 1994 whose mean is
 *  empty. Relate said "no row in the second table" and asked whether to drop the gauge or write a category in its place,
 *  where the second table holds a row whose value is unknown. That row is matched, and brings an empty cell. */
const table=(rows,valueField)=>({kind:'data-table',keys:['psmsl_id','year'],valueField,unit:'millimetre',rowCount:rows.length,
  missingValueCount:rows.filter(r=>r[2]===null).length,rows:rows.map(([id,year,value])=>({key:{psmsl_id:id,year},value}))});
const y1993=table([['145','1993',7228],['522','1993',7169],['260','1993',7017]],'msl_mm');
const y1994=table([['145','1994',7296],['522','1994',null]],'msl_mm');

test('a key whose row in the second table has an empty value is matched, and brings an empty cell; no row at all is a gap',()=>{
  const request={on:'psmsl_id',bring:'msl_mm',bringAs:'msl_1994'};
  const shape=relateShape(y1993,y1994,request);
  assert.deepEqual(shape.overlap.gaps.map(g=>g.key),['260'],'Jolo has no 1994 row; Legaspi has one, empty');
  const r=relateTable(y1993,y1994,{...request,unmatched:{decision:'drop',signature:shape.signature}});
  const by=Object.fromEntries(r.table.rows.map(x=>[x.key.psmsl_id,x.key.msl_1994]));
  assert.equal(by['145'],'7296');
  assert.ok(by['522']===''||by['522']===undefined||by['522']===null,`Legaspi's 1994 is empty, not ${by['522']}`);
  assert.ok('522' in by,'Legaspi is kept');
});

/** KEPT WITH THE VALUE EMPTY (2026-12-10). Jolo, 260, has no 2013 row at all: its record ends in 1994. Dropping it loses
 *  the gauge; a category written in its place makes the brought column text, and the rules after it offer no number.
 *  The third decision keeps the row and leaves the cell empty, as a left join does, and the column stays numeric. */
test('the empty decision keeps every row, the unmatched cell empty, and the brought column numeric',()=>{
  const y2013=table([['145','2013',7600],['522','2013',null]],'msl_mm');
  const request={on:'psmsl_id',bring:'msl_mm',bringAs:'msl_2013'};
  const shape=relateShape(y1993,y2013,request);
  const r=relateTable(y1993,y2013,{...request,unmatched:{decision:'empty',signature:shape.signature}});
  const by=Object.fromEntries(r.table.rows.map(x=>[x.key.psmsl_id,x.key.msl_2013]));
  assert.deepEqual(Object.keys(by).sort(),['145','260','522'],'every gauge kept');
  assert.equal(by['145'],'7600');
  assert.equal(by['260'],'','Jolo has no 2013 row: its cell is empty, with no category in it');
  assert.ok(r.table.numericKeys&&'msl_2013' in r.table.numericKeys,'msl_2013 is declared numeric, so the rules after can read it');
  assert.equal(r.table.numericKeys.msl_2013,'millimetre','with the unit of the value brought');
  assert.equal(shape.labelRefusal,null);
  assert.ok(relateShape(y1993,y2013,{...request,unmatched:{decision:'empty',signature:''}}).previews.keep,'the preview shows every row');
});

test('the refusal names all three decisions, the value left empty among them',()=>{
  const y2013=table([['145','2013',7600]],'msl_mm');
  assert.throws(()=>relateTable(y1993,y2013,{on:'psmsl_id',bring:'msl_mm',bringAs:'msl_2013'}),
    e=>/drop those rows/.test(e.message)&&/category you name/.test(e.message)&&/value left empty/.test(e.message));
});

/** A NUMBER BROUGHT FROM ANOTHER COLUMN STAYS A NUMBER (2026-12-10). The sea-level example's fifth workflow brings each
 *  gauge's shift_mm, a column the rules computed and declared numeric in millimetres, beside the gauges. It arrived as
 *  text: Relate declared a brought column numeric only when it was the second table's value column. */
test('a column the second table declares numeric is brought as a number, with its unit',()=>{
  const gauges=table([['145','2100',1124],['260','2100',1000]],'rise');
  const shifts={kind:'data-table',keys:['psmsl_id','shift_mm'],valueField:'msl_mm',unit:'millimetre',rowCount:2,missingValueCount:0,
    numericKeys:{shift_mm:'millimetres'},rows:[{key:{psmsl_id:'145',shift_mm:'29.35'},value:7228},{key:{psmsl_id:'260',shift_mm:''},value:7017}]};
  const r=relateTable(gauges,shifts,{on:'psmsl_id',bring:'shift_mm'});
  assert.equal(r.table.numericKeys?.shift_mm,'millimetres');
  assert.equal(r.table.rows.find(x=>x.key.psmsl_id==='145').key.shift_mm,'29.35');
});

/** MORE COLUMNS FROM A ROW WHOSE VALUE IS EMPTY (PR #42 review). Legaspi's 1994 row is matched with an empty mean; asking
 *  for its station name as well threw a TypeError, because the rows the more columns come from skipped that row. */
test('a key whose only row has an empty value brings its other columns too, once or one row per match',()=>{
  const named=rows=>({kind:'data-table',keys:['psmsl_id','year','station'],valueField:'msl_mm',unit:'millimetre',rowCount:rows.length,
    missingValueCount:rows.filter(r=>r[3]===null).length,rows:rows.map(([id,year,station,value])=>({key:{psmsl_id:id,year,station},value}))});
  const right=named([['145','1994','Manila',7296],['522','1994','Legaspi',null]]);
  for(const several of [undefined,'each']){
    const request={on:'psmsl_id',bring:'msl_mm',bringAs:'msl_1994',alsoBring:['station'],...(several?{several}:{})};
    const shape=relateShape(y1993,right,request);
    const r=relateTable(y1993,right,{...request,unmatched:{decision:'drop',signature:shape.signature}});
    const legaspi=r.table.rows.filter(x=>x.key.psmsl_id==='522');
    assert.equal(legaspi.length,1,`${several??'one'}: Legaspi is one row`);
    assert.equal(legaspi[0].key.msl_1994,'');
    assert.equal(legaspi[0].key.station,'Legaspi');
  }
});

test('a key with a value and an empty row is refused as two values, naming the empty cell, with more columns asked for',()=>{
  const right={kind:'data-table',keys:['psmsl_id','station'],valueField:'msl_mm',unit:'millimetre',rowCount:3,missingValueCount:1,
    rows:[{key:{psmsl_id:'145',station:'Manila'},value:7296},{key:{psmsl_id:'522',station:'Legaspi'},value:7100},{key:{psmsl_id:'522',station:'Legaspi'},value:null}]};
  assert.throws(()=>relateShape(y1993,right,{on:'psmsl_id',bring:'msl_mm',alsoBring:['station']}),
    e=>/more than one "msl_mm"/.test(e.message)&&/an empty cell/.test(e.message)&&!/undefined/.test(e.message));
});

/** THE RECEIPT SAYS WHAT WAS KEPT (PR #42 review): rows kept with the value empty were said as kept as "undefined", a
 *  category the second table never measured. */
test('the receipt says rows kept with the value empty, and rows kept under a category by its name',()=>{
  const y2013=table([['145','2013',7600]],'msl_mm');
  const request={on:'psmsl_id',bring:'msl_mm',bringAs:'msl_2013'};
  const signature=relateShape(y1993,y2013,request).signature;
  const empty=relateTable(y1993,y2013,{...request,unmatched:{decision:'empty',signature}});
  assert.equal(keptSaid(empty),', 2 kept with the value empty at the practitioner’s declared choice');
  const named=relateTable(y1993,y2013,{...request,unmatched:{decision:'keep',label:'no record',signature}});
  assert.equal(keptSaid(named),', 2 kept as “no record” at the practitioner’s declared choice, a category the second table never measured');
  const dropped=relateTable(y1993,y2013,{...request,unmatched:{decision:'drop',signature}});
  assert.equal(keptSaid(dropped),'');
});
