import test from 'node:test';
import assert from 'node:assert/strict';
import {hillshadeOf,shadeColour,LIGHT} from '../build/relief.js';

/** A latitude-longitude grid of heights in metres, `cell` degrees a side, its north-west corner at (west, north). */
const grid=(width,height,height_at,{west=30,north=0,cell=0.001}={})=>{
  const values=new Float32Array(width*height);
  for(let r=0;r<height;r++)for(let c=0;c<width;c++)values[r*width+c]=height_at(c,r);
  return {metadata:{width,height,origin:[west,north],resolution:[cell,-cell],crs:'EPSG:4326',bytesPerPixel:4,
    bounds:[west,north-height*cell,west+width*cell,north]},values};
};
const at=(relief,c,r)=>relief.shade[r*relief.width+c];

test('flat ground is shaded as the light\'s height says: 255 times the sine of its altitude', async()=>{
  const relief=await hillshadeOf(grid(6,6,()=>120));
  assert.equal(relief.width,6);assert.equal(relief.height,6);
  assert.deepEqual([relief.azimuth,relief.altitude],[LIGHT.azimuth,LIGHT.altitude]);
  const flat=Math.round(255*Math.sin(LIGHT.altitude*Math.PI/180));
  for(const v of relief.shade)assert.ok(Math.abs(v-flat)<=1,`${v} against ${flat}`);
});

test('a ridge running north to south: the face toward the north-west light is the brighter', async()=>{
  // Rising 30 m a cell to column 5, falling after it.
  const relief=await hillshadeOf(grid(11,8,c=>1000-30*Math.abs(c-5)));
  assert.ok(at(relief,2,4)>at(relief,8,4),`west face ${at(relief,2,4)}, east face ${at(relief,8,4)}`);
});

test('the cell is measured in metres: one degree of longitude is shorter at 60° than at the equator', async()=>{
  // The same fall a cell, eastward, faces away from the light; where the cells are narrower the slope is steeper and darker.
  const rise=(c)=>1000-20*c;
  const equator=await hillshadeOf(grid(8,8,rise,{north:0.004}));
  const sixty=await hillshadeOf(grid(8,8,rise,{north:60.004}));
  assert.ok(at(sixty,4,4)<at(equator,4,4),`at 60°: ${at(sixty,4,4)}, at the equator: ${at(equator,4,4)}`);
});

test('a cell with no height is not shaded', async()=>{
  const relief=await hillshadeOf(grid(6,6,(c,r)=>c===3&&r===3?NaN:100));
  assert.equal(at(relief,3,3),0);
  assert.ok(at(relief,0,0)>0);
});

test('a window wider than the drawn image is shaded at the image\'s size, as it is drawn', async()=>{
  const relief=await hillshadeOf(grid(300,40,c=>c),100);
  assert.equal(relief.width,100);assert.equal(relief.height,Math.ceil(40/3));
});

test('a colour under hillshade is multiplied by the shade; hillshade alone is grey', ()=>{
  assert.deepEqual(shadeColour([200,100,50],255,'under'),[200,100,50]);
  assert.deepEqual(shadeColour([200,100,50],128,'under'),[100,50,25]);
  assert.deepEqual(shadeColour(undefined,90,'hillshade'),[90,90,90]);
  assert.equal(shadeColour([200,100,50],0,'under'),undefined);
});
