import test from 'node:test';
import assert from 'node:assert/strict';
import {spatialAutocorrelation,autocorrelationLayer,autocorrelationSentence,autocorrelationReceipt,queenNeighbours,NOT_DISTINGUISHABLE,LEFT_OUT,LEFT_OUT_ALONE,CLUSTER_COLOURS,COLUMNS} from '../build/spatial-autocorrelation.js';
import {adjustedP} from '../build/multiplicity.js';

/** A 4 by 4 grid of unit squares, and one square far to the east that touches nothing. The values in the assertions are
 *  esda 2.10.0's on the same layer: libpysal 4.15.1's Queen.from_dataframe, its island given its nearest by
 *  KNN.from_dataframe(k=1) and attach_islands, rows standardised; Moran, Moran_Local and Moran_Rate with no shuffles. */
const square=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]]});
const Y=[1,2,2,3, 2,3,4,5, 3,5,6,7, 4,6,8,9, 2];
const E=[3,5,4,6, 5,8,9,12, 7,10,14,15, 9,13,18,20, 4],B=[100,120,90,110, 100,130,95,105, 120,100,110,90, 100,105,115,100, 80];
const cells=[...Array.from({length:16},(_,i)=>square(i%4,Math.floor(i/4))),square(10,1)];
const layer=(extra={})=>({features:cells.map((geometry,i)=>({id:`a${i}`,name:`Area ${i}`,geometry,
  properties:{y:Y[i],events:E[i],people:B[i],...(extra[i]??{})}})),sites:[]});
const LOCAL=[1.130895601483837,0.7539586645469,0.3431478537360892,0.12909379968203502,0.5896343402225757,0.252066772655008,
  0.004769475357710654,-0.0330683624801272,0.05341812400635932,0.037201907790143075,0.5317965023847376,1.0999046104928458,
  -0.018653948065712772,0.31287758346581873,1.6361208267090623,2.4209856915739274,-0.3141494435612083];
const QUADRANT=[3,3,3,3,3,3,3,4,3,1,1,1,2,1,1,1,2];

test('neighbours share a vertex, and the island is joined to its nearest both ways, as libpysal joins them',()=>{
  const {lists,islands}=queenNeighbours(cells.map(g=>[g.coordinates]));
  assert.deepEqual(islands,[16]);
  assert.deepEqual(lists[3],[2,6,7]);
  assert.deepEqual(lists[7],[2,3,6,10,11,16]);
  assert.deepEqual(lists[16],[7]);
});

test('Moran\'s I and each area\'s local Moran agree with esda on the grid',()=>{
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.equal(r.areas,17);
  assert.ok(Math.abs(r.global.i-0.5581250000000001)<1e-12,String(r.global.i));
  assert.ok(Math.abs(r.global.expected+1/16)<1e-15);
  r.local.forEach((a,i)=>{assert.ok(Math.abs(a.localI-LOCAL[i])<1e-12,`${i} ${a.localI}`);assert.equal(a.quadrant,QUADRANT[i]);});
  assert.deepEqual(r.islands,['Area 16']);
  // No shuffles, no p-values: nothing is labelled.
  assert.ok(r.local.every(a=>a.cluster===NOT_DISTINGUISHABLE));
});

test('the layer\'s z and two-tailed p are by formula under randomization, as ArcGIS states them, and agree with esda',()=>{
  // esda 2.10.0 on the same grid: VI_rand, z_rand and p_rand (two-tailed by default). The practitioner, 2026-12-11:
  // "Follow ArcGIS convention"; and "State layer's shuffle p beside formula p".
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.ok(Math.abs(r.global.variance-0.01918393220284218)<1e-14,String(r.global.variance));
  assert.ok(Math.abs(r.global.z-4.480850459822753)<1e-12,String(r.global.z));
  assert.ok(Math.abs(r.global.p-7.434619078828186e-06)<1e-11,String(r.global.p));
  const rated=spatialAutocorrelation(layer(),{measure:'rate',eventsField:'events',populationField:'people',shuffles:0,seed:1});
  assert.ok(Math.abs(rated.global.z-4.443788160853826)<1e-12,String(rated.global.z));
  assert.ok(Math.abs(rated.global.p-8.838863640156596e-06)<1e-11,String(rated.global.p));
});

test('a z in the band of p < 0.10 is stated with its two-tailed p, and the shuffles\' p beside it',()=>{
  // Seven squares in a row, alternating: esda's z_rand -1.818, p_rand 0.069. Before, z and p were the shuffles', and
  // the band and the p beside it could disagree (PR #42's review).
  const row={features:[3,7,1,8,2,9,4].map((y,i)=>({id:`r${i}`,name:`Row ${i}`,geometry:square(i,0),properties:{y}})),sites:[]};
  const r=spatialAutocorrelation(row,{measure:'value',valueField:'y',shuffles:999,seed:3});
  assert.ok(Math.abs(r.global.z- -1.8180852414173285)<1e-12,String(r.global.z));
  assert.ok(Math.abs(r.global.p-0.06905110535618361)<1e-7,String(r.global.p));
  const said=autocorrelationLayer(row,r,'Spatial autocorrelation').method;
  assert.match(said,/z = -1\.82, p = 0\.069 \(two-tailed, by formula under randomization, as ArcGIS states it\); p = 0\.\d{3} from 999 shuffles \(one-sided, as esda counts it\)/);
  const three=spatialAutocorrelation({features:[1,5,2].map((y,i)=>({id:`t${i}`,name:`T ${i}`,geometry:square(i,0),properties:{y}})),sites:[]},
    {measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.ok(Number.isNaN(three.global.z)&&Number.isNaN(three.global.p));
  assert.match(autocorrelationLayer({features:[],sites:[]},three,'x').method,/z not computed by formula: it needs four areas or more; no shuffles/);
});

test('a rate is standardised by Assunção and Reis first, as esda\'s Moran_Rate does',()=>{
  const r=spatialAutocorrelation(layer(),{measure:'rate',eventsField:'events',populationField:'people',shuffles:0,seed:1});
  assert.ok(Math.abs(r.global.i-0.5505514907564426)<1e-12,String(r.global.i));
});

test('the same seed repeats the p-values, and a gradient this strong is rarely matched by shuffling',()=>{
  const a=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:999,seed:42});
  const b=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:999,seed:42});
  assert.deepEqual(a.local.map(x=>x.p),b.local.map(x=>x.p));
  assert.equal(a.global.pShuffled,b.global.pShuffled);
  assert.ok(a.global.pShuffled<0.01,String(a.global.pShuffled));
  assert.ok(a.local.some(x=>x.cluster==='High among high'));
});

test('parts with one id are one area, and an area with no value is left out and said, its outline kept',()=>{
  const l=layer({5:{y:''}});
  // Area 0 in two parts: the second a sliver beside it, carrying the same id.
  l.features.push({id:'a0',name:'Area 0',geometry:square(-1,0),properties:{y:1}});
  const r=spatialAutocorrelation(l,{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.equal(r.areas,16);
  assert.deepEqual(r.excluded,[{name:'Area 5',why:'no y'}]);
  const out=autocorrelationLayer(l,r,'Spatial autocorrelation');
  assert.equal(out.features.length,18);
  assert.equal(out.features[5].category,LEFT_OUT);
  assert.equal(out.features[17].properties.local_moran_i,out.features[0].properties.local_moran_i);
});

test('a layer of one value throughout, or too few areas, is refused with the reason',()=>{
  const flat={features:cells.slice(0,4).map((geometry,i)=>({id:String(i),name:String(i),geometry,properties:{y:2}})),sites:[]};
  assert.throws(()=>spatialAutocorrelation(flat,{measure:'value',valueField:'y',shuffles:0,seed:1}),/same y/);
  const two={features:cells.slice(0,2).map((geometry,i)=>({id:String(i),name:String(i),geometry,properties:{y:i}})),sites:[]};
  assert.throws(()=>spatialAutocorrelation(two,{measure:'value',valueField:'y',shuffles:0,seed:1}),/three areas/);
});

test('a shuffle equal to the observed lag counts as at least as extreme, whatever the rounding (lab check 63)',()=>{
  // Area 0 (value 1) has neighbours 2, 2 and 3: a lag sum of 7. Of the 560 ways to draw 3 of the other 16 values, 22
  // sum to 7 or less, 18 of them exactly 7; area 15 (value 9, neighbours 6, 7, 8) is matched by 2 draws, both ties. Summed
  // in another order, a tie came out a rounding error above or below and was counted on either side.
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:19999,seed:7});
  const p=id=>r.local.find(a=>a.id===id).p;
  assert.ok(Math.abs(p('a0')-22/560)<0.006,`a0 ${p('a0')}, exactly ${22/560}`);
  assert.ok(Math.abs(p('a15')-2/560)<0.002,`a15 ${p('a15')}, exactly ${2/560}`);
});

test('a variance under randomization of zero leaves z by formula not computed, and says why without counting areas',()=>{
  // Gemini's review of PR #43 (2026-12-11): on a 2 by 2 grid every area borders every other, and V[I] is exactly zero
  // over values 1 to 4; the kernel kept a rounding residual near 2e-16 and stated a z and p = 1.000 from it. And where
  // there are four areas or more, "it needs four areas or more" is not why.
  const grid={features:[1,2,3,4].map((y,i)=>({id:`g${i}`,name:`G ${i}`,geometry:square(i%2,Math.floor(i/2)),properties:{y}})),sites:[]};
  const r=spatialAutocorrelation(grid,{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.ok(Number.isNaN(r.global.variance),String(r.global.variance));
  assert.ok(Number.isNaN(r.global.z)&&Number.isNaN(r.global.p),`${r.global.z} ${r.global.p}`);
  const said=autocorrelationLayer(grid,r,'x').method;
  assert.doesNotMatch(said,/needs four areas or more/);
  assert.match(said,/z not computed by formula: its variance under randomization is zero/);
});

test('islands left out, when asked: the island is listed as left out and the grid is tested alone, as esda tests it',()=>{
  // stat-9 (statistical rigor audit), the practitioner 2026-12-19: "Add". esda 2.10.0 on the 4 x 4 grid without the
  // island, libpysal's queen neighbours, rows standardised: I, EI, VI_rand, z_rand, p_rand, and the first local I.
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:0,seed:1,islands:'leave-out'});
  assert.equal(r.areas,16);
  assert.deepEqual(r.islands,[]);
  assert.deepEqual(r.excluded,[{name:'Area 16',why:'no shared border, and islands are left out'}]);
  assert.ok(Math.abs(r.global.i-0.6143603465851173)<1e-12,String(r.global.i));
  assert.ok(Math.abs(r.global.expected+1/15)<1e-15);
  assert.ok(Math.abs(r.global.variance-0.017090075750599912)<1e-14,String(r.global.variance));
  assert.ok(Math.abs(r.global.z-5.209455647825479)<1e-12,String(r.global.z));
  assert.ok(Math.abs(r.local[0].localI-1.264334862385321)<1e-12,String(r.local[0].localI));
  assert.match(autocorrelationSentence(r),/Left out: Area 16 \(no shared border, and islands are left out\)\./);
  assert.doesNotMatch(autocorrelationSentence(r),/given the nearest/);
  const receipt=autocorrelationReceipt({id:'n'},r,'run','src');
  assert.match(receipt.facts,/fw:neighbourRule "queen contiguity, an area with none left out"/);
  assert.match(receipt.method,/an area with none left out/);
  // The island keeps its outline and is drawn as left out for the reason it was: it has a value, so not "no value".
  const out=autocorrelationLayer(layer(),r,'x');
  assert.equal(out.features[16].category,LEFT_OUT_ALONE);
  assert.equal(out.features[16].properties.cluster,LEFT_OUT_ALONE);
  assert.equal(CLUSTER_COLOURS[LEFT_OUT_ALONE],CLUSTER_COLOURS[LEFT_OUT]);
  assert.notEqual(LEFT_OUT_ALONE,LEFT_OUT);
});

test('the island rule defaults to the nearest, as set for 0.219, and the receipt says so',()=>{
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.deepEqual(r.islands,['Area 16']);
  assert.match(autocorrelationReceipt({id:'n'},r,'run','src').facts,/fw:neighbourRule "queen contiguity, the nearest by centroid for an area with none"/);
  assert.throws(()=>spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:0,seed:1,islands:'drop'}),/islands/);
});

/** ADJUSTED FOR THE NUMBER OF AREAS (audit finding stat-3; the practitioner, 2026-12-19, yes to the options). q is each
 *  area's shuffled p adjusted over the areas tested, by the method tests/multiplicity.test.mjs checks against statsmodels'
 *  multipletests; the label is read from q, and the layer, the sentence and the receipt say which. */
test('each area\'s p adjusted by Holm or Benjamini-Hochberg: the label is read from q, and the layer, sentence and receipt say so',()=>{
  const base={measure:'value',valueField:'y',shuffles:999,seed:42};
  const none=spatialAutocorrelation(layer(),base);
  const p=none.local.map(a=>a.p);
  assert.deepEqual(none.local.map(a=>a.q),p,'unadjusted, q is p');
  for(const method of ['holm','fdr']){
    const r=spatialAutocorrelation(layer(),{...base,multiplicity:method});
    assert.deepEqual(r.local.map(a=>a.p),p,'the shuffles are the same');
    assert.deepEqual(r.local.map(a=>a.q),adjustedP(p,method));
    for(const a of r.local)assert.equal(a.cluster!==NOT_DISTINGUISHABLE,a.q<0.05,`${a.name}: q ${a.q}, ${a.cluster}`);
    const out=autocorrelationLayer(layer(),r,'ac');
    assert.equal(out.features[0].properties[COLUMNS.q],r.local[0].q);
    const facts=autocorrelationReceipt({id:'n'},r,'run','src').facts;
    assert.match(facts,new RegExp(`fw:multipleComparisonAdjustment "${method==='holm'?'Holm':'Benjamini-Hochberg'}"`));
    assert.match(autocorrelationSentence(r),method==='holm'?/by Holm's method/:/by Benjamini and Hochberg's method/);
    assert.match(autocorrelationSentence(r),/q < 0\.05/);
  }
  assert.ok(!(COLUMNS.q in autocorrelationLayer(layer(),none,'ac').features[0].properties),'no q column when nothing is adjusted');
  assert.match(autocorrelationReceipt({id:'n'},none,'run','src').facts,/fw:multipleComparisonAdjustment "none"/);
  assert.throws(()=>spatialAutocorrelation(layer(),{...base,multiplicity:'bonferroni'}),/Holm/);
});

test('where the shuffles leave no adjusted value below 0.05, the sentence says so and that more shuffles would let one',()=>{
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:99,seed:42,multiplicity:'holm'});
  // 17 areas, the floor 1/100: Holm's least q is 17/100.
  assert.ok(r.local.every(a=>a.cluster===NOT_DISTINGUISHABLE));
  assert.match(autocorrelationSentence(r),/With 99 shuffles no p is below 0\.010, so no adjusted value can fall below 0\.05; more shuffles would let one\./);
});
