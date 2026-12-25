import test from 'node:test';
import assert from 'node:assert/strict';
import {areaTotals,areaTotalsReceipt} from '../build/raster-areas.js';

// gis-4 (2026-12-25): over areas, a cell can count by the share of it the area covers, instead of whole by its centre.
// A 4 x 4 grid of 1-degree cells from (0, 4) to (4, 0), values 1 to 16 by row, one cell (row 1, column 1) no data.
const grid={metadata:{origin:[0,4],resolution:[1,-1],width:4,height:4,noData:-9999,crs:'EPSG:4326'},
  values:[1,2,3,4, 5,-9999,7,8, 9,10,11,12, 13,14,15,16]};
const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
const params={label:'Totals',attribute:'total',valueUnit:'',over:'areas'};
const close=(a,b,what)=>assert.ok(Math.abs(a-b)<1e-9,`${what}: ${a} against ${b}`);

test('an area holding no cell centre still gets the share of the cells it covers',async()=>{
  // 0.4° by 0.4° in the corner of the cell of value 7 (row 1, column 2, centre 2.5, 2.5): no centre inside it.
  const small=[{id:'s',geometry:box(2.0,2.0,2.4,2.4)}];
  const centre=await areaTotals(small,grid,params);
  assert.equal(centre.value.features[0].properties.total,null);
  const covered=await areaTotals(small,grid,{...params,cellWeight:'covered'});
  const p=covered.value.features[0].properties;
  close(p.total,0.16*7,'total');
  close(p.cells_covered,0.16,'cells covered');
  assert.equal(p.cells,1);
  assert.equal(covered.counts.empty,0);
});

test('an area across cells takes each by its share, a no-data cell adds nothing, and the statistics are weighted',async()=>{
  // From (0.5, 1.5) to (2.5, 3.5): a quarter of the cells of 1, 3, 9 and 11, half of 2, 5, 7 and 10, and the no-data cell
  // whole. Every centre is on or inside the outline, so the centre rule took all nine whole.
  const across=[{id:'a',geometry:box(0.5,0.5+1,2.5,3.5)}];
  const r=await areaTotals(across,grid,{...params,cellWeight:'covered',cellStatistics:true});
  const p=r.value.features[0].properties;
  const total=0.25*(1+3+9+11)+0.5*(2+5+7+10);
  close(p.total,total,'total');
  close(p.cells_covered,0.25*4+0.5*4,'cells covered');
  assert.equal(p.cells,8);
  assert.equal(p.cells_no_data,1);
  close(p.cell_mean,total/3,'weighted mean');
  const squares=0.25*(1+9+81+121)+0.5*(4+25+49+100);
  close(p.cell_sd,Math.sqrt(squares/3-(total/3)**2),'weighted standard deviation');
  assert.equal(p.cell_min,1);assert.equal(p.cell_max,11);
  // No weighted median is given.
  assert.equal(p.cell_median,null);
});

test('the whole grid and cells beyond it: the covered total equals the centre total where every cell is whole',async()=>{
  const whole=[{id:'w',geometry:box(0,0,4,4)}];
  const a=await areaTotals(whole,grid,params),b=await areaTotals(whole,grid,{...params,cellWeight:'covered'});
  assert.equal(b.value.features[0].properties.total,a.value.features[0].properties.total);
  // Half a cell beyond the east edge counts as outside, as the centre rule counts a cell beyond the window.
  const east=await areaTotals([{id:'e',geometry:box(3.5,3,4.5,4)}],grid,{...params,cellWeight:'covered'});
  const e=east.value.features[0].properties;
  close(e.total,0.5*4,'total');assert.equal(e.cells_outside_raster,1);
});

test('a hole takes its share away, whichever way the file winds its rings',async()=>{
  const holed={type:'Polygon',coordinates:[[[0,0],[0,4],[4,4],[4,0],[0,0]],[[0.25,3.25],[0.75,3.25],[0.75,3.75],[0.25,3.75],[0.25,3.25]]]};
  const r=await areaTotals([{id:'h',geometry:holed}],grid,{...params,cellWeight:'covered'});
  close(r.value.features[0].properties.total,130-0.25*1,'total');
});

test('the sentence and the receipt say how each cell counted',async()=>{
  const node={id:'n',type:'sample_raster',params:{...params,cellWeight:'covered'}};
  const r=await areaTotals([{id:'s',geometry:box(2.0,2.0,2.4,2.4)}],grid,node.params);
  assert.match(r.sentence,/by the share of it the area covers/);
  assert.doesNotMatch(r.sentence,/counted whole/);
  const receipt=areaTotalsReceipt(node,r.counts,'run','raster');
  assert.match(receipt.facts,/fw:cellRule "share of the cell the area covers/);
});
