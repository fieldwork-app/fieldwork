import test from 'node:test';
import assert from 'node:assert/strict';
import {OVERTURE_STAC,latestOvertureRelease,overtureFilesFor,rowGroupWindows} from '../build/overture-stac.js';

/** OVERTURE'S FILES FROM ITS OWN CATALOGUE (docs/audits/overture-maps-themes.md). Every file's footer was read to learn
 *  which files held a study area: over Bunia, Overture Places read 16 footers, 44 MB in 52 requests, for one row group. */
const BUNIA=[30.20,1.52,30.30,1.62];
const R='2026-11-18.0',base=`${OVERTURE_STAC}/${R}/places/place/`;
const extents=[[-180,-85,180,85],[-180,-85,-60,10],[12.8,-3.4,36.9,2.5],[12.9,2.1,37.2,25.3],[100,0,180,60]];
const catalogue=(over={})=>{const asked=[];
  const body={[`${base}collection.json`]:{extent:{spatial:{bbox:extents}},links:[{rel:'root',href:'x'},
    ...[0,1,2,3].map(i=>({rel:'item',href:`./0000${i}/0000${i}.json`}))]},
    ...Object.fromEntries([0,1,2,3].map(i=>[`${base}0000${i}/0000${i}.json`,{bbox:extents[i+1],assets:{aws:{href:`https://s3.test/part-${i}.parquet`,'file:size':1000+i}}}])),...over};
  return {asked,fetcher:async url=>{asked.push(String(url));const b=body[String(url)];return b?Response.json(b):new Response('',{status:404});}};};

test('the files are those whose extent meets the area, and only their entries are read',async()=>{
  const {asked,fetcher}=catalogue();
  const {files,total}=await overtureFilesFor(R,'places','place',[BUNIA],fetcher);
  assert.equal(total,4);
  assert.deepEqual(files.map(f=>[f.href,f.bytes]),[['https://s3.test/part-1.parquet',1001]]);
  assert.deepEqual(asked,[`${base}collection.json`,`${base}00001/00001.json`]);
});

test('an item whose own extent misses the area is left out, though the collection chose it',async()=>{
  const {fetcher}=catalogue({[`${base}00001/00001.json`]:{bbox:[0,0,1,1],assets:{aws:{href:'https://s3.test/x.parquet','file:size':5}}}});
  assert.deepEqual((await overtureFilesFor(R,'places','place',[BUNIA],fetcher)).files,[]);
});

test('where the collection\'s extents are not one per item, every item is read',async()=>{
  const {asked,fetcher}=catalogue({[`${base}collection.json`]:{extent:{spatial:{bbox:[[-180,-85,180,85]]}},
    links:[0,1,2,3].map(i=>({rel:'item',href:`./0000${i}/0000${i}.json`}))}});
  const {files}=await overtureFilesFor(R,'places','place',[BUNIA],fetcher);
  assert.equal(files.length,1);assert.equal(asked.length,5);
});

test('an area across 180° is two boxes, and a file on either side is found',async()=>{
  const {fetcher}=catalogue();
  const {files}=await overtureFilesFor(R,'places','place',[[179,-17,180,-16],[-180,-17,-179.5,-16]],fetcher);
  assert.deepEqual(files.map(f=>f.href),['https://s3.test/part-0.parquet']);
});

test('the latest release is the catalogue\'s, and a layout it does not understand is refused',async()=>{
  assert.equal(await latestOvertureRelease(async()=>Response.json({latest:'2026-11-18.0'})),'2026-11-18.0');
  await assert.rejects(latestOvertureRelease(async()=>Response.json({})),/no latest release/);
  await assert.rejects(latestOvertureRelease(async()=>new Response('',{status:503})),/HTTP 503/);
});

test('row groups are chosen by their bbox statistics, and a group without them is kept',()=>{
  const group=(xmin,ymin,xmax,ymax,rows=10)=>({num_rows:BigInt(rows),columns:[['xmin',xmin,xmin+0.01],['xmax',xmax-0.01,xmax],['ymin',ymin,ymin+0.01],['ymax',ymax-0.01,ymax]]
    .map(([k,min,max])=>({meta_data:{path_in_schema:['bbox',k],statistics:{min_value:min,max_value:max}}}))});
  const {windows,groups}=rowGroupWindows({row_groups:[group(0,0,1,1),group(30.1,1.5,30.25,1.6),{num_rows:5n,columns:[]},group(31,2,32,3)]},[BUNIA]);
  assert.equal(groups,4);
  assert.deepEqual(windows,[{start:10,end:20},{start:20,end:25}]);
});

/* GEMINI ON PR #21 (2026-12-05): RFC 7946 writes a box across 180° with its west greater than its east. Read as west
 * below east, such a box met nothing. */
test('a box across 180° meets the boxes on either side of the line, and not those away from it',async()=>{
  const {meets}=await import('../build/overture-stac.js');
  const across=[179,-20,-179,-10];
  assert.equal(meets(across,[179.5,-18,179.6,-17]),true);
  assert.equal(meets(across,[-179.6,-18,-179.5,-17]),true);
  assert.equal(meets([179.5,-18,179.6,-17],across),true);
  assert.equal(meets(across,[0,-18,1,-17]),false);
  assert.equal(meets(across,[170,-18,178,-17]),false);
  assert.equal(meets(across,[178,-30,-178,-25]),false);
  assert.equal(meets(across,[178.5,-15,-178.5,-12]),true);
});
