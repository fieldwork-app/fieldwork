/** MORAN'S I AGAINST CHANCE, DRAWN (the practitioner, 2026-12-10, of an ArcGIS report: "We should add this type of
 *  diagram for Moran's I in the Brazil dengue example"). Asked, a bell curve with the shuffles named, beside its map:
 *  the bands at ±1.65, ±1.96 and ±2.58, the run's z marked, and p said as the shuffles count it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {moranCurveSvg,moranBand,MORAN_BANDS} from '../build/moran-curve.js';
import {autocorrelationLayer,CLUSTER_COLOURS,NOT_DISTINGUISHABLE} from '../build/spatial-autocorrelation.js';
import {figureFor} from '../build/write-up-figures.js';

const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

test('a z falls in the band its critical values say, from dispersed to clustered', () => {
  assert.equal(moranBand(-3).said,'Dispersed, p < 0.01');
  assert.equal(moranBand(-2).said,'Dispersed, p < 0.05');
  assert.equal(moranBand(-1.7).said,'Dispersed, p < 0.10');
  assert.equal(moranBand(0).said,'Not distinguishable from chance');
  assert.equal(moranBand(1.65).said,'Clustered, p < 0.10');
  assert.equal(moranBand(2.1).said,'Clustered, p < 0.05');
  assert.equal(moranBand(10.86).said,'Clustered, p < 0.01');
  // The middle the cluster map's own pale grey, the ends its red and blue.
  assert.equal(MORAN_BANDS[3].colour,CLUSTER_COLOURS[NOT_DISTINGUISHABLE]);
  assert.equal(MORAN_BANDS[0].colour,'#2c7bb6');assert.equal(MORAN_BANDS[6].colour,'#d7191c');
});

test('the curve marks z, says a z beyond its scale, and says p as the shuffles count it', () => {
  const far=moranCurveSvg({i:.376,expected:-.011,z:10.86,p:.001,shuffles:999},esc);
  assert.match(far,/z = 10\.86, beyond the scale/);
  assert.match(far,/p ≤ 0\.001 from 999 shuffles/);
  assert.match(far,/normal approximation of the shuffles/);
  assert.match(far,/role="img" aria-label="Moran's I 0\.376/);
  for(const b of MORAN_BANDS)assert.ok(far.includes(esc(b.said)),`the key names ${b.said}`);
  const near=moranCurveSvg({i:.08,expected:-.011,z:2.1,p:.031,shuffles:999},esc);
  assert.match(near,/z = 2\.10</);
  assert.doesNotMatch(near,/beyond the scale/);
  assert.match(near,/p = 0\.031 from 999 shuffles/);
  // Text in the figure at 14 px or more.
  for(const m of far.matchAll(/font-size="(\d+)"/g))assert.ok(Number(m[1])>=14);
});

test('the layer Spatial autocorrelation hands on carries its I, z and p, and its map’s figure draws the curve', () => {
  const square=(id,x)=>({id,name:id,geometry:{type:'Polygon',coordinates:[[[x,0],[x+1,0],[x+1,1],[x,1],[x,0]]]},properties:{}});
  const layer={kind:'regions',features:[square('A',0),square('B',1)],sites:[]};
  const result={options:{measure:'value',valueField:'v',shuffles:999,seed:1},areas:2,links:1,islands:[],excluded:[],
    global:{i:.3,expected:-1,variance:.25,z:2.6,p:.0093,pShuffled:.002,meanShuffled:-1,sdShuffled:.5,zShuffled:2.6},
    local:[{id:'A',name:'A',localI:.1,p:.5,quadrant:1,cluster:NOT_DISTINGUISHABLE},{id:'B',name:'B',localI:.1,p:.5,quadrant:1,cluster:NOT_DISTINGUISHABLE}],counts:{}};
  const drawn=autocorrelationLayer(layer,result,'Tested');
  assert.deepEqual(drawn.moran,{areas:2,i:.3,expected:-1,z:2.6,p:.0093,pShuffled:.002,shuffles:999});
  const run={outputs:[{nodeId:'map',label:'Map',view:'map',polygons:drawn}],mapSvg:()=>'<svg data-drawn></svg>'};
  const figure=figureFor('map',run,esc);
  assert.match(figure,/<svg data-drawn><\/svg>/);
  assert.match(figure,/class="moran-curve"/);
  assert.match(figure,/z = 2\.60/);
  // A map of a layer no test made has no curve.
  const plain=figureFor('map',{outputs:[{nodeId:'map',label:'Map',view:'map',polygons:layer}],mapSvg:()=>'<svg></svg>'},esc);
  assert.doesNotMatch(plain,/moran-curve/);
});

// PR #42 review: a z not computed was said to be "not distinguishable from chance"; an infinite z fell to the middle; and
// -1.96 and +1.96 fell in bands of different strength.
test('a z not computed is said as not computed, never as chance; the bands are the same on both sides', () => {
  assert.equal(moranBand(NaN),undefined);
  const none=moranCurveSvg({i:.1,expected:-.011,z:NaN,p:NaN,shuffles:0},esc);
  assert.doesNotMatch(none,/not distinguishable from chance on the curve/i);
  assert.match(none,/z not computed/);
  assert.match(none,/p not computed: no shuffles/);
  assert.equal(moranBand(Infinity).said,'Clustered, p < 0.01');
  assert.equal(moranBand(-Infinity).said,'Dispersed, p < 0.01');
  for(const t of [1.65,1.96,2.58])assert.equal(moranBand(-t).said.replace('Dispersed','Clustered'),moranBand(t).said,`±${t}`);
});

test('the curve says the formula\'s two-tailed p for its z, and the shuffles\' one-sided p beside it, as ArcGIS states z', () => {
  // The chain esda gives z_rand -1.818, p_rand 0.069: in the band of p < 0.10, and the p says so (2026-12-11).
  const svg=moranCurveSvg({i:-.892,expected:-.167,z:-1.818,p:.069,pShuffled:.041,shuffles:999},esc);
  assert.match(svg,/z -1\.82: dispersed, p &lt; 0\.10 on the curve; p = 0\.069, two-tailed by formula; p = 0\.041 from 999 shuffles, one-sided\./);
  assert.match(svg,/in standard deviations under randomization/);
  // A run kept from before, which carries no pShuffled, is said as it was computed.
  assert.match(moranCurveSvg({i:.08,expected:-.011,z:2.1,p:.031,shuffles:999},esc),/p = 0\.031 from 999 shuffles\./);
});

test('the curve says why p by formula was not computed, by how many areas there were', () => {
  // Gemini's review of PR #43 (2026-12-11): "it needs four areas or more" was said beside "over 5 areas".
  const base={i:.1,expected:-.25,z:NaN,p:NaN,pShuffled:.2,shuffles:99};
  assert.match(moranCurveSvg({...base,areas:3},esc),/p not computed by formula: it needs four areas or more/);
  assert.match(moranCurveSvg({...base,areas:5},esc),/p not computed by formula: its variance under randomization is zero/);
  assert.doesNotMatch(moranCurveSvg({...base,areas:5},esc),/four areas/);
});

test('the curve legend draws each band swatch as an SVG rect so PDF export keeps its colours', () => {
  const html=moranCurveSvg({i:-.067,expected:-.018,z:-.54,p:.587,pShuffled:.326,shuffles:999},esc);
  const key=html.slice(html.indexOf('<ul class="moran-key">'));
  for(const b of MORAN_BANDS){
    assert.ok(key.includes(`fill="${b.colour}"`),`legend swatch uses SVG fill for ${b.said}`);
  }
  assert.doesNotMatch(key,/style="background:/,'legend avoids CSS background swatches stripped on PDF export');
});
