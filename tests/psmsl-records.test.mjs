import test from 'node:test';
import assert from 'node:assert/strict';
import {psmslTableRows,rlrKind,readMonthly,stationOfName,bundleRecords} from '../build/psmsl-records.js';

/** PSMSL'S FILES READ AS A TABLE (2026-12-10). Lines as PSMSL writes them; Manila's 1993, 1994, 2013 and 2014 as its
 *  annual file has them, and a year with no value. */
const annual=' 1993;  7228;N;000\n 1994;  7296;N;000\n 2001;-99999;N;000\n 2013;  7600;Y;001\n 2014;  7511;N;000\n';
const monthly='  1993.0417;  7110; 0;000\n  1993.1250;-99999;99;010\n';

test('an annual file: one row per year, a year with no value kept with an empty cell, the flags as written',()=>{
  const r=psmslTableRows([{name:'145.rlrdata',text:annual}]);
  assert.equal(r.kind,'annual');assert.equal(r.stations,1);assert.equal(r.periods,5);assert.equal(r.empty,1);
  assert.deepEqual(r.rows.headers,['psmsl_id','year','msl_mm','missing_days_flag','attention_flag']);
  assert.deepEqual(r.rows.rows[2],['145','2001','','N','000']);
  assert.deepEqual(r.rows.rows[3],['145','2013','7600','Y','001']);
});

test('a monthly file: the month from the mid-month date, days missing as written',()=>{
  assert.equal(rlrKind(monthly),'monthly');
  const m=readMonthly(monthly,'145');
  assert.deepEqual(m.map(x=>[x.year,x.month,x.msl_mm,x.missing_days,x.attention_flag]),[[1993,1,7110,0,'000'],[1993,2,null,99,'010']]);
});

test('the bundle: every station, named from filelist.txt, in station order',()=>{
  const r=psmslTableRows([{name:'rlr_annual/filelist.txt',text:'  145;  14.583333; 120.966667; MANILA, S. HARBOR                       ; 660; 011; N\n 1708;   9.783333; 125.500000; SURIGAO                                 ; 660; 056; N\n'},
    {name:'rlr_annual/data/1708.rlrdata',text:' 1993;  7014;N;000\n'},{name:'rlr_annual/data/145.rlrdata',text:annual},{name:'rlr_annual/docu/145.txt',text:'notes'}]);
  assert.equal(r.stations,2);
  assert.deepEqual(r.rows.headers,['psmsl_id','name','year','msl_mm','missing_days_flag','attention_flag']);
  assert.deepEqual(r.rows.rows.at(-1),['1708','SURIGAO','1993','7014','N','000']);
});

test('not PSMSL’s: left to the other readers; a mangled line or mixed kinds are refused by name',()=>{
  assert.equal(psmslTableRows([{name:'cases.csv',text:'a,b\n1,2\n'}]),undefined);
  assert.equal(stationOfName('data/145.rlrdata'),'145');
  assert.throws(()=>psmslTableRows([{name:'145.rlrdata',text:' 1993;  7228;N;000\n 1994; abc;N;000\n'}]),/Line 2 of PSMSL station 145/);
  assert.throws(()=>psmslTableRows([{name:'145.rlrdata',text:annual},{name:'146.rlrdata',text:monthly}]),/mix annual and monthly/);
});

/** PR #42 REVIEW. A blank days-missing field is not a month with none missing; and a file chosen with the others whose name
 *  is not a station's number, as a second download names it, was taken and then skipped, unsaid. */
test('a blank days-missing field is empty, and a file not named by its station is refused by name',async()=>{
  assert.equal(readMonthly('  1993.0417;  7110;  ;000\n','145')[0].missing_days,null);
  const file=(name,text)=>new File([text],name);
  await assert.rejects(bundleRecords([file('145.rlrdata',annual),file('145 (1).rlrdata',annual)]),/145 \(1\)\.rlrdata/);
  const zip=await bundleRecords([file('1708.rlrdata',' 1993;  7014;N;000\n'),file('145.rlrdata',annual)]);
  assert.equal(zip.name,'psmsl-145-1708.zip');
});

test('an empty station file adds no station to the count', () => {
  // Gemini's review of PR #43 (2026-12-11): a file with no lines was counted as a station with no years.
  const read=psmslTableRows([{name:'145.rlrdata',text:' 1993;  7228;N;000\n 1994;  7296;N;000\n'},{name:'1708.rlrdata',text:''}]);
  assert.equal(read.stations,1);
  assert.equal(read.periods,2);
});
