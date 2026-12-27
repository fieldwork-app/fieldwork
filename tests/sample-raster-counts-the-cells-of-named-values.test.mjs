/** THE CELLS OF ONE KIND, COUNTED OVER AN AREA (0.237, gis-4's family; the practitioner, 2026-12-27: "Values I name").
 *  Sample a raster totalled values over areas, so a class raster's water could only be counted by clipping it first and
 *  reading the `cells` column beside a total that meant nothing. Now the values named in Configure… are counted in each
 *  area, by the same rule the total uses (a cell's centre inside or on the area, or by the share the area covers), with
 *  each value's share of the cells that have one. No data is counted apart, as for the total. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {areaTotals} from '../build/raster-areas.js';

// 4 x 4 cells of 1 degree from (0, 4) to (4, 0): classes by row, one cell (row 1, column 1) no data.
const grid={metadata:{origin:[0,4],resolution:[1,-1],width:4,height:4,noData:-9999,crs:'EPSG:4326'},
  values:[6,6,4,0, 6,-9999,5,4, 0,6,6,4, 4,4,6,6]};
const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
const params={label:'Water',attribute:'total',valueUnit:'',over:'areas',countValues:[6,4]};
const close=(a,b,what)=>assert.ok(Math.abs(a-b)<1e-9,`${what}: ${a} against ${b}`);

for(const cellStatistics of [false,true])
  test(`each named value is counted over the whole grid, with its share of the cells with a value${cellStatistics?', read in passes':''}`,async()=>{
    const r=await areaTotals([{id:'all',geometry:box(0,0,4,4)}],grid,{...params,cellStatistics});
    const p=r.value.features[0].properties;
    assert.equal(p.cells,15);assert.equal(p.cells_no_data,1);
    assert.equal(p.cells_6,7);assert.equal(p.cells_4,5);
    close(p.share_6,7/15,'share of 6');close(p.share_4,5/15,'share of 4');
    assert.match(r.sentence,/The cells of value 6 and 4 are counted in each area, with each one’s share of the cells with a value\./);
  });

test('by the centre rule, the cells counted are the cells the total takes',async()=>{
  // Rows are taken half-open (kernel/src/cells.rs): a centre line on the area's top edge is in, on its bottom edge out,
  // so this box takes rows 0 and 1, columns 0 to 2: three 6s, one 4, and the no-data cell.
  const p=(await areaTotals([{id:'a',geometry:box(0.5,1.5,2.5,3.5)}],grid,params)).value.features[0].properties;
  assert.equal(p.cells,5);assert.equal(p.cells_no_data,1);
  assert.equal(p.cells_6,3);assert.equal(p.cells_4,1);
});

test('by share, each cell counts by the share of it the area covers',async()=>{
  // Corners a quarter, edges a half, the middle (no data) whole: 6 at two corners and three edges, 4 at one corner.
  const p=(await areaTotals([{id:'a',geometry:box(0.5,1.5,2.5,3.5)}],grid,{...params,cellWeight:'covered'})).value.features[0].properties;
  close(p.cells_6,0.25*2+0.5*3,'cells of 6 by share');close(p.cells_4,0.25,'cells of 4 by share');
  close(p.share_6,2/3,'share of 6, of the 3 whole-cell equivalents with a value');
});

test('a value no cell holds is counted as none, and an area with no cell with a value has no share',async()=>{
  const r=await areaTotals([{id:'all',geometry:box(0,0,4,4)},{id:'off',geometry:box(10,10,11,11)}],grid,{...params,countValues:[9]});
  assert.equal(r.value.features[0].properties.cells_9,0);
  assert.equal(r.value.features[0].properties.share_9,0);
  assert.equal(r.value.features[1].properties.share_9,null);
});

test('the values counted are numbers, each named once, and as many as are named',async()=>{
  const {validateSampleNode}=await import('../build/sample-raster.js');
  const node=countValues=>({id:'s',type:'sample_raster',params:{...params,countValues}});
  assert.throws(()=>validateSampleNode(node([6,'water'])),/must be numbers/);
  assert.throws(()=>validateSampleNode(node([6,Number.NaN])),/must be numbers/);
  assert.throws(()=>validateSampleNode(node([6,4,6])),/value 6 is named twice/);
  validateSampleNode(node(Array.from({length:300},(_,i)=>i)));
});

test('the step says which values it counts',async()=>{
  const {sampleSentence}=await import('../build/sample-raster-ui.js');
  assert.match(sampleSentence({id:'s',type:'sample_raster',params}),/counts the cells of value 6, 4 in each area/);
  assert.doesNotMatch(sampleSentence({id:'s',type:'sample_raster',params:{...params,countValues:undefined}}),/counts the cells/);
});
