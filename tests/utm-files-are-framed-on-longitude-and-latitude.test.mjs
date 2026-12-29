import test from 'node:test';
import assert from 'node:assert/strict';
import proj4 from 'proj4';
import * as tiles from '../build/raster-tiles.js';

/** gis-2 (decided 2026-12-25: every raster step reads a UTM raster). The file chooser draws each file where it lies and
 *  frames them with the study area. A UTM file's bounds are eastings and northings, so the frame and each file's box are
 *  taken from its box on longitude and latitude. Two Sentinel-2-sized files in zone 51 north, by Manila, side by side;
 *  a study area inside the first. */
const utm=proj4('EPSG:4326','+proj=utm +zone=51 +datum=WGS84 +units=m +no_defs');
const file=(x0,y0,x1,y1)=>({width:(x1-x0)/20,height:(y1-y0)/20,bands:1,origin:[x0,y1],resolution:[20,-20],bounds:[x0,y0,x1,y1],
  crs:'EPSG:32651',rasterType:'PixelIsArea',noData:0});
const a=file(270000,1610000,280000,1620000),b=file(280000,1610000,290000,1620000);
const [w,s]=utm.inverse([272000,1612000]),[e,n]=utm.inverse([278000,1618000]);
const area={type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]};
const near=v=>v>120&&v<122;

test('the frame around a UTM file and the study area is in degrees, and both files lie in it',()=>{
  const frame=tiles.tileFrame([{metadata:a,reaches:true},{metadata:b,reaches:false}],area);
  assert.ok(near(frame[0])&&near(frame[2])&&frame[1]>14&&frame[3]<15,`${frame}`);
  assert.ok(tiles.inTileFrame(a,frame)&&tiles.inTileFrame(b,frame));
});

test('each file’s box on the ground is where proj4 puts its corners',()=>{
  const box=tiles.tileLonLatBounds(b);
  const [sw0,sw1]=utm.inverse([280000,1610000]),[ne0,ne1]=utm.inverse([290000,1620000]);
  // The box holds both corners; its west edge is the file's west edge, which bends, so it is at most the corner's.
  assert.ok(box[0]<=sw0+1e-9&&box[1]<=sw1+1e-9&&box[2]>=ne0-1e-9&&box[3]>=ne1-1e-9,`${box}`);
  assert.ok(box[2]-box[0]<0.1&&box[3]-box[1]<0.1);
});

test('the extent drawn takes in the study area and both files, in degrees',()=>{
  const [W,S,E,N]=tiles.tilesExtent([a,b],area);
  assert.ok(W<=w&&E>=e&&S<=s&&N>=n);
  assert.ok(near(W)&&near(E),`${W}, ${E}`);
});
