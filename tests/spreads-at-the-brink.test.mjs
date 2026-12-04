import test from 'node:test';
import assert from 'node:assert/strict';

/** A PRACTITIONER'S DATA PAST THE ARGUMENT LIMIT (0.214; Copilot's review of PR #19): `Math.min(...values)` throws
 *  "Maximum call stack size exceeded" past about 120,000 values in Node and Chromium, 65,536 in Safari. Each step here
 *  read a layer's or a table's every value that way; each is given 200,000. */
const N=200_000;
const {lowest,highest}=await import('../build/extremes.js');

test('the lowest and highest of 200,000 values, as Math.min and Math.max give them for few',()=>{
  const values=Array.from({length:N},(_,i)=>(i*7919)%N-1000);
  assert.equal(lowest(values),-1000);assert.equal(highest(values),N-1001);
  assert.equal(lowest([]),Infinity);assert.equal(highest([]),-Infinity);
  assert.ok(Number.isNaN(lowest([1,NaN,0])));assert.ok(Number.isNaN(highest([1,NaN,0])));
  assert.equal(lowest([3,-2,5]),Math.min(3,-2,5));assert.equal(highest(new Set([3,-2,5])),5);
});

test('Total within groups: the sum, lowest and highest of one group of 200,000 rows',async()=>{
  const {groupTable}=await import('../build/group-table.js');
  const t={kind:'data-table',keys:['g'],valueField:'n',rows:Array.from({length:N},(_,i)=>({key:{g:'all'},value:i%10+0.5})),
    rowCount:N,missingValueCount:0};
  assert.equal(groupTable(t,{by:['g']}).table.rows[0].value,N*5);
  assert.equal(groupTable(t,{by:['g'],aggregate:'minimum'}).table.rows[0].value,0.5);
  assert.equal(groupTable(t,{by:['g'],aggregate:'maximum'}).table.rows[0].value,9.5);
});

test('a map\'s classes in words, over 200,000 values',async()=>{
  const {classRanges}=await import('../build/presentation.js');
  const values=Array.from({length:N},(_,i)=>i+1);
  assert.equal(classRanges(values,[N/2,N])[0],'1 to 100,000');
});

test('the extent of a boundary of 200,000 vertices, and of a footprint',async()=>{
  const {boundaryExtent}=await import('../build/point-grid.js');
  const {bboxOf}=await import('../build/satellite-catalog.js');
  const ring=Array.from({length:N},(_,i)=>{const a=2*Math.PI*i/N;return [10+Math.cos(a),5+Math.sin(a)];});ring.push(ring[0]);
  const box=boundaryExtent({type:'Polygon',coordinates:[ring]});
  assert.deepEqual(box.map(v=>Math.round(v)),[9,4,11,6]);
  assert.deepEqual(bboxOf({type:'Polygon',coordinates:[ring]}).map(v=>Math.round(v)),[9,4,11,6]);
});

test('a scan\'s replay over 200,000 dated cases, and a tree of 200,000 cases',async()=>{
  const {replayPlan}=await import('../build/space-time-scan.js');
  const {transmissionTree}=await import('../build/transmission-tree.js');
  const day=i=>new Date(Date.UTC(2020,0,1)+(i%365)*86400000).toISOString().slice(0,10);
  const points={type:'FeatureCollection',features:Array.from({length:N},(_,i)=>({type:'Feature',id:String(i),
    geometry:{type:'Point',coordinates:[0,0]},properties:{d:day(i)}}))};
  const plan=replayPlan(points,{dateField:'d',unit:'day'});
  assert.equal(plan.first,'2020-01-01');assert.equal(plan.days.length,365);
  const table={kind:'data-table',keys:['id','by','on'],valueField:'',rowCount:N,missingValueCount:0,
    rows:Array.from({length:N},(_,i)=>({key:{id:String(i),by:'',on:day(i)},value:null}))};
  const tree=transmissionTree(table,{id:'id',parent:'by',date:'on'});
  assert.equal(tree.firstDay,Date.UTC(2020,0,1)/86400000);
});

test('Travel time band over 200,000 junctions',async()=>{
  const {travelTimeBand}=await import('../build/travel-time-band.js');
  const features=Array.from({length:N},(_,i)=>({type:'Feature',id:`j${i}`,geometry:{type:'Point',coordinates:[0,0]},
    properties:{networkNodeId:`n${i}`,travelMetres:i%800,remainingM:800-i%800,speedMPerMin:80}}));
  const node={id:'b',type:'travel_time_band',x:0,y:0,params:{label:'Band',minutes:5}};
  const {value}=travelTimeBand({type:'FeatureCollection',features},node,'r','src');
  assert.equal(value.features.length,N/800*401);
});
