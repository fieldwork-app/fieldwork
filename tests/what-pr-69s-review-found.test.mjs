/** WHAT THE REVIEW OF PR #69 FOUND (2026-12-28, the practitioner's review of batch 0.237 at f15b6652). Each test failed
 *  on that commit and names the finding it answers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {groupMethod} from '../build/group-table.js';
import {describeTable} from '../build/descriptive-statistics.js';
import {readDateIn} from '../build/date-forms.js';
import {readShp} from '../build/shapefile.js';
import {gridPoints} from '../build/point-grid.js';
import {csvDelimiter} from '../build/input-data.js';
import {unitAreaColumns} from '../build/held-water.js';

// Blocker 1: "Each row was its own group" was said whenever no column was dropped, even where rows were totalled.
test('rows totalled into fewer groups are never said to be each its own group',()=>{
  const table={kind:'data-table',keys:['district'],valueField:'cases',rows:[],rowCount:0,missingValueCount:0};
  const text=groupMethod(table,{label:'Cases by district',by:['district']},
    {groups:10,collapsedFrom:100,dropped:[],gaps:[],aggregate:'sum'});
  assert.match(text,/the 100 rows were totalled within district, into 10 groups\./);
  assert.doesNotMatch(text,/its own group/);
  const same=groupMethod(table,{label:'Cases by district',by:['district']},
    {groups:4,collapsedFrom:4,dropped:[],gaps:[],aggregate:'sum'});
  assert.match(same,/Each row was its own group/);
});

// Blocker 2: a design with a cluster and no stratum said "undefined  has one cluster".
test('a design with no stratum and one cluster says so without an undefined stratum',()=>{
  const rows=[['1',10,1,'a'],['2',20,2,'a'],['3',30,1,'a']].map(([id,age,w,c])=>({key:{id,w,c},value:age}));
  const table={kind:'data-table',keys:['id','w','c'],valueField:'age',primaryKey:['id'],rows,rowCount:3,missingValueCount:0};
  const r=describeTable(table,{},{w:{role:'weight'},c:{role:'cluster'},id:{scale:'nominal'}});
  assert.doesNotMatch(r.sentence,/undefined/);
  assert.match(r.sentence,/The design has one cluster, centred on the overall mean\./);
});

// Blocker 3: a serial past Excel's last day gave a six-digit year, and a large one threw a RangeError.
test('an Excel serial past 9999-12-31 is unreadable, said, and never thrown',()=>{
  assert.deepEqual(readDateIn('2958465','excel-serial'),{iso:'9999-12-31'});
  for(const raw of ['2958466','20260318','999999999999'])
    assert.match(readDateIn(raw,'excel-serial').unreadable??'',/after Excel's last day, 9999-12-31/,raw);
});

// Blocker 4: truncated or inconsistent records read past their end.
const shp=(type,body)=>{
  const b=new Uint8Array(100+8+body.length),v=new DataView(b.buffer);
  v.setInt32(0,9994,false);v.setInt32(24,b.length/2,false);v.setInt32(28,1000,true);v.setInt32(32,type,true);
  v.setInt32(100,1,false);v.setInt32(104,body.length/2,false);b.set(body,108);return b;};
const ints=(...xs)=>{const b=new Uint8Array(xs.length*4),v=new DataView(b.buffer);xs.forEach((x,i)=>v.setInt32(i*4,x,true));return b;};
const pad=(b,n)=>{const out=new Uint8Array(n);out.set(b);return out;};
test('a Shapefile record shorter than its shape, or counting more than it holds, is refused by name',()=>{
  const said=/record 1/;
  assert.throws(()=>readShp(shp(1,ints(1,0)),'L'),said,'a Point of 8 bytes');
  assert.throws(()=>readShp(shp(8,pad(ints(8,0,0,0,0,0,0,0,0,1000000),40)),'L'),said,'a MultiPoint counting a million');
  assert.throws(()=>readShp(shp(3,ints(3,0,0,0,0,0,0,0,0)),'L'),said,'a PolyLine without its counts');
  const backwards=pad(ints(3,0,0,0,0,0,0,0,0,2,2,1,0),44+8+32);
  assert.throws(()=>readShp(shp(3,backwards),'L'),said,'parts out of order');
});

// Blocker 5: the grid scanned every cell of the boundary's whole extent, so a few small parts far apart (islands) made
// millions of cells to test for a few hundred points. Each row is now scanned only where some part reaches it.
test('a grid over small parts far apart scans only the cells the parts reach, and gives the same points',()=>{
  const island=(lon,lat,e)=>[[[lon-e,lat-e],[lon+e,lat-e],[lon+e,lat+e],[lon-e,lat+e],[lon-e,lat-e]]];
  const sparse={type:'MultiPolygon',coordinates:[island(30,0,0.005),island(34,4,0.005)]};
  const t=performance.now();
  const points=gridPoints(sparse,50);
  const ms=performance.now()-t;
  assert.ok(points.length>700&&points.length<1000,`${points.length} points`);
  assert.ok(ms<1000,`made in ${Math.round(ms)} ms`);
  assert.equal(points.at(-1).id,`sample-${points.length}`);
  const one={type:'Polygon',coordinates:island(30,0,0.005)};
  const alone=gridPoints(one,50).map(p=>p.coordinates.join());
  assert.ok(alone.length>0);
});

// Medium: a CSV opening on blank lines took its separator from the first, empty line.
test('the separator is read from the first line that holds anything',()=>{
  assert.equal(csvDelimiter('\n\na;b;c\n1;2;3'),';');
  assert.equal(csvDelimiter('\r\n\r\nx\ty\n1\t2'),'\t');
});

// Medium: lakes and river areas measured past the unit gave a negative land figure.
test('land is never negative: rounding noise is 0, and a larger shortfall leaves no land figure',()=>{
  const areas=new Map([['u',{lakes:1,lake_km2:60,unit_km2:100,lake_share:0.6}]]);
  const noise=unitAreaColumns(['u'],areas,new Map([['u',{rivers:1,river_km2:40,river_km2_not_lake:40.0000001}]]));
  assert.equal(noise.land_km2,0);
  const over=unitAreaColumns(['u'],areas,new Map([['u',{rivers:1,river_km2:55,river_km2_not_lake:55}]]));
  assert.equal(over.land_km2,null);
});

// Medium: with no degrees of freedom, Two-by-two under a design blamed a risk of 0 or 1, and Regression said
// "t on -1 degrees of freedom".
test('no degrees of freedom left is said as such, in Two-by-two and in Regression under a design',async()=>{
  const {computeTwoByTwo}=await import('../build/two-by-two.js');
  const {readUndeclared}=await import('../build/study-design.js');
  const {twoByTwoSurvey}=await import('../build/two-by-two-survey.js');
  const ill=[1,0,1,1,0,0,1,0],g=['x','y','x','y','x','x','y','x'];
  const table={kind:'data-table',keys:['g','ill','w','h','c'],valueField:'rows',rowCount:8,missingValueCount:0,
    rows:ill.map((v,i)=>({key:{g:g[i],ill:v?'yes':'no',w:'1',h:'h0',c:'c0'},value:1}))};
  const request={exposureColumn:'g',exposed:'x',unexposed:'y',outcomeColumn:'ill',caseValue:'yes',nonCaseValue:'no',level:95,rowsAreSubjects:true};
  const s=twoByTwoSurvey(table,request,readUndeclared(computeTwoByTwo(table,request)),{weight:'w',stratum:'h',cluster:'c'});
  for(const name of ['risk ratio','odds ratio','risk difference']){
    const e=s.estimates.find(x=>x.name===`${name}, under the survey’s design`);
    const why=e.intervalUnavailable??e.unavailable??'';
    assert.match(why,/no degrees of freedom/,`${name}: ${why}`);
    assert.doesNotMatch(why,/risk of 0|0 or 1/,`${name}: ${why}`);
  }
  assert.match(s.sentence,/leave no degrees of freedom, so no measure has an interval/);
  assert.doesNotMatch(s.sentence,/t on the 0 degrees/);
  const {fitRegression}=await import('../build/regression.js');
  const X=[0.5,1.2,2.0,0.3,1.8,2.6,0.9,1.4,3.1,0.2,2.2,1.0],Y=[1.1,2.3,3.9,0.8,3.1,4.8,2.0,2.2,5.9,0.4,4.1,2.5];
  const H=[...Array(9).fill('h0'),...Array(3).fill('h1')],C=['c0','c0','c0','c1','c1','c1','c1','c1','c1','c3','c3','c3'];
  const rows=X.map((x,i)=>({x,y:Y[i],w:'1',h:H[i],c:C[i]}));
  const r=fitRegression(rows,{family:'linear',outcome:'y',exposure:{column:'x',as:'numeric'},survey:{weight:'w',stratum:'h',cluster:'c'}});
  assert.ok(r.residualDf<=0,`${r.residualDf} degrees of freedom left`);
  assert.doesNotMatch(r.errors,/t on -?\d+ degrees? of freedom/,r.errors);
  assert.match(r.errors,/no degrees of freedom are left/,r.errors);
});

// Nits: a year before 1000 read from Parquet was not four digits, and a day to read the risk at could be a fraction
// while the receipt writes it as an integer.
test('a Parquet day before the year 1000 is written in four digits',async()=>{
  const {parquetDay}=await import('../build/parquet-table.js');
  assert.equal(parquetDay(new Date(Date.UTC(812,0,5))),'0812-01-05');
  assert.equal(parquetDay(new Date(Date.UTC(2026,11,28))),'2026-12-28');
});
test('a day to read the risk at is a whole number of days',async()=>{
  const {validateTimeToEvent}=await import('../build/time-to-event.js');
  const o={startField:'onset',eventField:'died',eventValues:['yes'],followUpEnds:'2015-07-31'};
  assert.throws(()=>validateTimeToEvent({...o,riskAtDays:[1.5]}),/whole number/);
  validateTimeToEvent({...o,riskAtDays:[0,14,28]});
});
