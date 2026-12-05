import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync,crc32} from 'node:zlib';
import {detectionText,detectionsIn,networkFromDetections,readRoadDetections} from '../build/road-detections.js';

/** MICROSOFT'S ROAD DETECTIONS AS A STREET NETWORK (0.215). One TSV in a zip: a country code, a tab, a GeoJSON road. */
const area={type:'Polygon',coordinates:[[[0,0],[0.02,0],[0.02,0.02],[0,0.02],[0,0]]]};
const row=(coords,cc='COD')=>`${cc}\t${JSON.stringify({type:'Feature',geometry:{type:'LineString',coordinates:coords},properties:{WidthMeters:'9.5',CountryCode:cc}})}`;
const tsv=rows=>rows.join('\n')+'\n';
function zip(name,text,method=8){
  const data=Buffer.from(text),body=method===8?deflateRawSync(data):data,n=Buffer.from(name),crc=crc32(data);
  const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(method,8);
  local.writeUInt32LE(crc,14);local.writeUInt32LE(body.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(n.length,26);
  const dir=Buffer.alloc(46);dir.writeUInt32LE(0x02014b50,0);dir.writeUInt16LE(20,4);dir.writeUInt16LE(20,6);dir.writeUInt16LE(method,10);
  dir.writeUInt32LE(crc,16);dir.writeUInt32LE(body.length,20);dir.writeUInt32LE(data.length,24);dir.writeUInt16LE(n.length,28);dir.writeUInt32LE(0,42);
  const dirAt=30+n.length+body.length,end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);
  end.writeUInt32LE(46+n.length,12);end.writeUInt32LE(dirAt,16);
  return new Blob([local,n,body,dir,n,end]);
}
const all=async stream=>{let t='';for await(const c of stream)t+=c;return t;};
const ROWS=[row([[0.001,0.01],[0.005,0.01],[0.01,0.01]]),row([[0.005,0.01],[0.005,0.015]]),row([[0.01,0.01],[0.015,0.01],[0.019,0.012]]),row([[5,5],[5.1,5]],'GAB')];

test('the TSV is read as it is, and the zip by its one entry, stored or deflated',async()=>{
  const text=tsv(ROWS);
  assert.equal(await all(await detectionText(new Blob([text]))),text);
  assert.equal(await all(await detectionText(zip('Middle_Africa.tsv',text))),text);
  assert.equal(await all(await detectionText(zip('Middle_Africa.tsv',text,0))),text);
});

test('a zip of several files, or none, is refused with what to do',async()=>{
  const two=zip('a.tsv','x');const bytes=new Uint8Array(await two.arrayBuffer());new DataView(bytes.buffer).setUint16(bytes.length-22+10,2,true);
  await assert.rejects(detectionText(new Blob([bytes])),/holds 2 files.*Unzip it/);
  await assert.rejects(detectionText(new Blob([new Uint8Array([0x50,0x4b,3,4,0,0,0,0])])),/no directory/);
});

test('only the roads meeting the area are kept, each by its own extent',async()=>{
  const {lines,read}=await detectionsIn(new Blob([tsv(ROWS)]).stream().pipeThrough(new TextDecoderStream()),[[0,0,0.02,0.02]]);
  assert.equal(read,4);assert.equal(lines.length,3);
});

test('a junction where roads share a vertex or one ends; the chain between junctions is one edge, both ways',()=>{
  const lines=ROWS.slice(0,3).map(r=>JSON.parse(r.split('\t')[1]).geometry.coordinates);
  const {nodes,edges}=networkFromDetections(lines,area);
  // Ends: (0.001), (0.01) shared by roads 1 and 3, (0.005,0.015), (0.019,0.012); (0.005,0.01) shared by roads 1 and 2.
  assert.equal(nodes.length,5);
  assert.equal(edges.length,8,'four chains, both ways');
  const long=edges.find(e=>nodes.find(n=>n.id===e.from).coordinates[0]===0.01&&nodes.find(n=>n.id===e.to).coordinates[0]===0.019);
  assert.ok(long&&Math.abs(long.lengthM-1053.8)<2,`556.6 m to the bend at 0.015 and 497.2 m after it: ${long?.lengthM}`);
});

test('a chain with no point in the study area is left out',()=>{
  const {edges}=networkFromDetections([[[0.03,0.01],[0.04,0.01]],[[0.01,0.01],[0.03,0.01]]],area);
  assert.equal(edges.length,2);
});

test('the file read gives a network that says what a detection is and is not',async()=>{
  const file=new File([zip('Middle_Africa.tsv',tsv(ROWS))],'Middle_Africa.zip');
  const net=await readRoadDetections(file,{boundary:area,marginM:0,mode:'walking'});
  assert.equal(net.nodes.length,5);
  assert.match(net.source,/no class, access, name or direction/);
  assert.match(net.source,/ODbL 1\.0/);
  assert.equal(net.provenance.roadsRead,4);assert.equal(net.provenance.medianWidthM,9.5);
  await assert.rejects(readRoadDetections(new File([tsv([row([[5,5],[5.1,5]])])],'x.tsv'),{boundary:area,marginM:0,mode:'walking'}),/None of the 1 detected roads/);
});

/* GEMINI ON PR #21 (2026-12-05): the median width was indexed by every road, not those with a width; a damaged zip threw
 * the DataView's own RangeError; an entry was inflated past the size its directory declares; and a line that is not a
 * detection threw JSON's SyntaxError. */
const bare=coords=>`COD\t${JSON.stringify({type:'Feature',geometry:{type:'LineString',coordinates:coords},properties:{}})}`;

test('the median width is of the roads that state one',async()=>{
  const file=new File([tsv([bare([[0.001,0.01],[0.005,0.01]]),bare([[0.005,0.01],[0.005,0.015]]),row([[0.01,0.01],[0.015,0.01]])])],'x.tsv');
  const net=await readRoadDetections(file,{boundary:area,marginM:0,mode:'walking'});
  assert.equal(net.provenance.medianWidthM,9.5);
});

test('a damaged zip is said in words: its directory or its entry past the end, or no entry where it points',async()=>{
  const good=new Uint8Array(await zip('a.tsv',tsv(ROWS)).arrayBuffer());
  const pastEnd=good.slice();new DataView(pastEnd.buffer).setUint32(pastEnd.length-22+16,good.length+100,true);
  await assert.rejects(detectionText(new Blob([pastEnd])),/damaged/);
  const notLocal=good.slice();{const d=new DataView(notLocal.buffer);d.setUint32(d.getUint32(notLocal.length-22+16,true)+42,4,true);}
  await assert.rejects(detectionText(new Blob([notLocal])),/damaged/);
  const cut=good.slice();const d=new DataView(cut.buffer),at=d.getUint32(cut.length-22+16,true);d.setUint32(at+20,cut.length*4,true);
  await assert.rejects(detectionText(new Blob([cut])),/damaged/);
});

test('an entry is inflated no further than its directory declares',async()=>{
  const text=tsv(ROWS),bytes=new Uint8Array(await zip('a.tsv',text).arrayBuffer());
  const d=new DataView(bytes.buffer),at=d.getUint32(bytes.length-22+16,true);d.setUint32(at+24,10,true);
  await assert.rejects(all(await detectionText(new Blob([bytes]))),/expands past the 10 bytes its directory declares/);
});

test('a line that is not a detection is skipped and counted, not thrown',async()=>{
  const file=new File([tsv([...ROWS,'not a detection','COD\t{broken'])],'x.tsv');
  const net=await readRoadDetections(file,{boundary:area,marginM:0,mode:'walking'});
  assert.equal(net.provenance.roadsRead,4);assert.equal(net.provenance.linesNotRead,2);
  assert.match(net.source,/2 lines were not detections and were skipped/);
  await assert.rejects(readRoadDetections(new File(['a,b\n1,2\n'],'x.tsv'),{boundary:area,marginM:0,mode:'walking'}),/holds no road detections/);
});
