import {test,expect} from './fixtures.mjs';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';

/* A CANVAS REDRAW AFTER ITS MAP IS GONE (0.217 gate). "Cannot read properties of undefined (reading 'clearRect')" on the
 * study area dialog: Leaflet's canvas renderer drew after its map was removed. Shown here with Leaflet itself: a redraw
 * reaching a removed renderer throws unguarded, and does nothing guarded. */
const guard=(await build({absWorkingDir:process.cwd(),entryPoints:['src/leaflet-canvas-guard.ts'],bundle:true,write:false,
  format:'iife',globalName:'FieldworkGuard'})).outputFiles[0].text;
const leaflet=readFileSync('node_modules/leaflet/dist/leaflet.js','utf8');

const lateRedraw=()=>{const host=document.createElement('div');host.style.cssText='width:200px;height:200px';document.body.append(host);
  const map=window.L.map(host,{center:[0,0],zoom:3});const renderer=window.L.canvas();
  window.L.polygon([[0,0],[1,1],[1,0]],{renderer}).addTo(map);map.remove();
  try{renderer._redraw();return 'drew nothing';}catch(error){return String(error.message);}};

test('a redraw reaching a canvas renderer whose map is gone throws, and with the guard draws nothing',async({page})=>{
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({content:leaflet});
  expect(await page.evaluate(lateRedraw)).toMatch(/clearRect/);
  await page.addScriptTag({content:guard});
  await page.evaluate(()=>window.FieldworkGuard.guardCanvasRedraw(window.L));
  expect(await page.evaluate(lateRedraw)).toBe('drew nothing');
});
