import test from 'node:test';
import assert from 'node:assert/strict';
import * as picture from '../build/geotiff-picture.js';

/** A PICTURE SAYS WHAT IT CANNOT DRAW (the independent review of 2026-12-02, parser-9). A georeferenced picture's window
 *  was decoded with no word on its size, so a part too large for the browser failed as an allocation error; and a pixel
 *  naming a colour past a short palette was drawn black, said nowhere. */
test('a window too large to hold is said in pixels and megabytes, with what to do',()=>{
  // Past any typed array's length: Node on macOS reserved 3 TB without complaint, so the size refused everywhere is used.
  assert.equal(typeof picture.holdPicture,'function','no size is said before decoding');
  assert.throws(()=>picture.holdPicture([0,0,100_000_000,100_000_000],'sheet.tif'),
    err=>/sheet\.tif/.test(err.message)&&/100,000,000 by 100,000,000 pixels/.test(err.message)&&/smaller study area/.test(err.message));
  assert.equal(picture.holdPicture([10,10,20,30],'sheet.tif').length,10*20*3);
});

test('pixels past a short palette are counted, not drawn black unsaid',()=>{
  assert.equal(typeof picture.paletteRgb,'function','a palette is read with no count of what it lacks');
  // Two colours, 16-bit levels: red, then blue. Index 5 names a colour the palette does not hold.
  const levels=[0xFF00,0x0000, 0x0000,0x0000, 0x0000,0xFF00];
  const out=new Uint8Array(3*3);
  const past=picture.paletteRgb(levels,[0,1,5],out);
  assert.equal(past,1);
  assert.deepEqual([...out],[255,0,0, 0,0,255, 0,0,0]);
});
