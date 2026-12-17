/** WHERE THE ZOOM CONTROL SITS, as arithmetic (the practitioner, 2026-12-16: *"keep that zoom and layout control
 *  floating so it does not disappear."*). The browser test holds the real layout at three window sizes; this holds
 *  the rule, including the two ways it could go wrong without a window to show it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {footerOffset} from '../build/canvas-footer-pin.js';

const margin=12,footerHeight=34;

test('a canvas that fits leaves the control where the stylesheet puts it',()=>{
  // Canvas 400 tall, starting 100 down a 900 window: its own bottom is in view, so nothing moves.
  assert.equal(footerOffset({canvasTop:100,canvasHeight:400,footerHeight,viewportHeight:900,margin}),
    400-34-12);
});

test('a canvas running past the fold puts the control at the foot of what is visible',()=>{
  // The measured case: the canvas starts 229 down and runs 510 tall, so its bottom is 739 on a 720 window.
  const top=footerOffset({canvasTop:229,canvasHeight:510,footerHeight,viewportHeight:720,margin});
  assert.equal(top,720-229-34-12);
  // Which is to say the control's bottom lands a margin above the window's bottom, not below it.
  assert.equal(229+top+footerHeight,720-12);
});

test('the control never leaves the canvas through its ceiling',()=>{
  // A canvas only just in view at the bottom of the window: the foot of what is visible is above the canvas's own
  // top, so the control stops at the top margin instead of being pushed out through it.
  assert.equal(footerOffset({canvasTop:380,canvasHeight:510,footerHeight,viewportHeight:400,margin}),margin);
});

test('a canvas scrolled off the top takes the control with it',()=>{
  // Nothing holds the control in the window: the canvas has gone upwards, and the control goes with it rather than
  // floating over whatever is on screen now. This is the same rule as the stylesheet's, which is the point.
  assert.equal(footerOffset({canvasTop:-480,canvasHeight:510,footerHeight,viewportHeight:400,margin}),510-34-12);
});

test('the control never sits below where the stylesheet would have it',()=>{
  // A tall window and a short canvas: the window's bottom is far below the canvas's, and the control stays home.
  assert.equal(footerOffset({canvasTop:50,canvasHeight:300,footerHeight,viewportHeight:2000,margin}),300-34-12);
});
