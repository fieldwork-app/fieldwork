/** gis-2: SATELLITE FILES IN A WGS84 UTM ZONE (Sentinel-2 L2A from Earth Search) are read into one raster in their own
 *  zone's grid, never resampled: the area's box taken into the zone, each file's stated scale and offset applied, files
 *  of two zones refused by name, and no token fetched where the files are open to read. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readSatelliteRaster} from '../build/satellite-raster.js';
import {gridReaderFor,tokenFor,readGridFiles} from '../build/satellite-grid-sample.js';
import {pointsInGrid} from '../build/raster-crs.js';

const ZONE={crs:'EPSG:32651'};
/** A file of 100 by 100 cells of 20 m in zone 51N, its corner at (280000, 1620000), stored values 1000 + column. */
const file=(crs='EPSG:32651',x0=280000)=>({getOrigin:()=>[x0,1620000],getResolution:()=>[20,-20],getWidth:()=>100,getHeight:()=>100,getCRS:()=>crs,
  readRasters:async({window:[c0,r0,c1,r1]})=>[Uint16Array.from({length:(c1-c0)*(r1-r0)},(_,i)=>c0+i%(c1-c0)===50?0:1000+c0+i%(c1-c0))]});
const item=(id,href,band={scale:0.0001,offset:-0.1})=>({id,datetime:'2025-01-06T02:22:00Z',bbox:null,platform:'sentinel-2b',
  files:[{key:'swir16',host:'h',href,type:null,roles:['data'],...band}]});
const READER={format:'cog-utm',projection:'utm',layers:{swir16:{label:'B11',variable:'swir16',column:'swir16',unit:'reflectance'}},
  scale:1,fill:0,unit:'reflectance',quality:{default:'all-cells',rules:['all-cells'],note:''}};
/** An area 400 m by 300 m inside the file, from its corners in the zone taken back to longitude and latitude. */
const area=()=>{const ring=pointsInGrid([[281010,1618990],[281410,1618990],[281410,1618690],[281010,1618690],[281010,1618990]],ZONE,true);
  return {type:'Polygon',coordinates:[ring]};};

test('a UTM file is read over the area\'s box in its own grid, at its own 20 m cells',async()=>{
  const read=await readSatelliteRaster([item('S2B_51PTS','a')],READER,'swir16',area(),async()=>file(),null);
  assert.equal(read.crs,'EPSG:32651');
  assert.deepEqual(read.resolution,[20,-20]);
  assert.equal(read.counts.metres,true);
  // The box in the zone is 281010 to 281410 by 1618690 to 1618990, to within the edges' curvature: columns 50 to 71.
  assert.equal(read.origin[0],281000);
  assert.ok(read.width>=20&&read.width<=22,`about 20 columns, read ${read.width}`);
  assert.ok(read.height>=15&&read.height<=17,`about 15 rows, read ${read.height}`);
});

test('each stored value is times the file\'s stated scale plus its offset; the fill is no value',async()=>{
  const read=await readSatelliteRaster([item('S2B_51PTS','a')],READER,'swir16',area(),async()=>file(),null);
  // Column 51 stores 1051: 1051 × 0.0001 − 0.1 = 0.0051. Column 50 stores 0, the fill.
  assert.ok(Number.isNaN(read.values[0]),'column 50 holds the fill, so no value');
  assert.ok(Math.abs(read.values[1]-0.0051)<1e-6,`0.0051, read ${read.values[1]}`);
  // A file whose item states no offset (a baseline before 04.00) is read with the scale alone.
  const older=await readSatelliteRaster([item('S2A_old','a',{scale:0.0001})],READER,'swir16',area(),async()=>file(),null);
  assert.ok(Math.abs(older.values[1]-0.1051)<1e-6,`0.1051, read ${older.values[1]}`);
});

test('files in two UTM zones are refused, naming both; a file not in UTM is refused',async()=>{
  const files={a:file(),b:file('EPSG:32652')};
  await assert.rejects(readSatelliteRaster([item('A','a'),item('B','b')],READER,'swir16',area(),async u=>files[u],null),
    /B is in EPSG:32652, A in EPSG:32651.*resampling, which is not built/);
  await assert.rejects(readSatelliteRaster([item('A','a')],READER,'swir16',area(),async()=>file('EPSG:3035'),null),/not WGS84 UTM/);
});

test('Sentinel-2 L2A has a reader: B11 in its UTM zone, the fill 0, no token',()=>{
  const reader=gridReaderFor({route:{id:'sentinel2-reflectance'}});
  assert.ok(reader,'a reader is built');
  assert.equal(reader.format,'cog-utm');
  assert.equal(reader.projection,'utm');
  assert.equal(reader.layers.swir16?.variable,'swir16');
  assert.equal(reader.fill,0);
  assert.equal(reader.token,undefined,'Earth Search\'s files are open to read');
});

test('a reader with no token fetches none',async()=>{
  let fetched=0;
  assert.equal(await tokenFor(undefined,async()=>{fetched++;throw new Error('no');}),null);
  assert.equal(fetched,0);
});

test('Sample a raster sends UTM files through Raster input; it does not read them into a sinusoid',async()=>{
  await assert.rejects(readGridFiles([item('A','a')],READER,'swir16','all-cells',[{kind:'point',lon:121,lat:14.6,id:'p'}],async()=>file()),
    /Raster input/);
});
