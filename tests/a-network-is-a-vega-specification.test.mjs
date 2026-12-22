import test from 'node:test';
import assert from 'node:assert/strict';
import {networkVegaSpec,networkOrder,recordedNetworkSpec} from '../build/network-vega.js';
import {figureFor} from '../build/write-up-figures.js';

/** NETWORK AS A VEGA SPECIFICATION (the practitioner, 2026-12-07: "Is it possible for network visualization to be
 *  configured like Vega lite with declarative JSON?", then "0.219"). Three forms, drawn from the two tables and computing
 *  nothing they do not hold; the receipt records the specification with its data named, not copied. */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const node=(id,x,y,degree,component='1',label=id)=>({id,label,x,y,degree,component});
const star={nodes:[node('hub',0,0,3,'1','Hub'),node('a',-100,0,1),node('b',100,0,1),node('c',0,100,1),node('lone',500,500,0,'2')],
  links:[{source:'hub',target:'a',weight:1},{source:'hub',target:'b',weight:2},{source:'c',target:'hub',weight:1}],
  notDrawn:0,directed:false,sentence:'5 nodes and 3 links drawn',tables:{}};
const marks=(spec,type)=>spec.marks.filter(m=>m.type===type);

test('nodes and links: each node where the nodes table places it, sized by degree, names placed most linked first',async()=>{
  const spec=networkVegaSpec(star,{title:'A star'});
  assert.deepEqual(spec.data[0].values.map(n=>[n.id,n.x,n.y]),star.nodes.map(n=>[n.id,n.x,n.y]));
  assert.equal(spec.scales.find(s=>s.name==='size').type,'sqrt');
  assert.equal(marks(spec,'symbol').find(m=>m.name==='dots').encode.update.size.field,'degree');
  // Placed unseen 3 px larger, so names keep clear of each other (TODO item 43), and drawn at 14 px where placed.
  const [placed,names]=marks(spec,'text');
  assert.equal(placed.transform[0].type,'label');
  assert.deepEqual(placed.transform[0].sort,{field:'datum.degree',order:'descending'});
  assert.equal(placed.encode.update.fontSize.value,17);
  assert.equal(placed.encode.update.fillOpacity.value,0);
  assert.equal(names.from.data,placed.name);
  assert.equal(names.encode.update.fontSize.value,14);
  assert.equal(spec.title.text,'A star');
  assert.equal(marks(spec,'symbol').length,1,'no arrows on an undirected network');
  const vega=await import('vega');
  assert.doesNotThrow(()=>vega.parse(spec));
});

test('a directed network draws an arrow on each link',()=>{
  const arrows=marks(networkVegaSpec({...star,directed:true}),'symbol').filter(m=>m.from.data==='links');
  assert.equal(arrows.length,1);
  assert.equal(arrows[0].encode.update.shape.value,'triangle-right');
});

test('the matrix and the arc diagram order nodes by connected group, then degree, then name',()=>{
  assert.deepEqual(networkOrder(star),['hub','a','b','c','lone']);
});

test('the matrix: a cell for each link both ways when undirected, its source on the row',async()=>{
  const spec=networkVegaSpec(star,{form:'matrix'});
  assert.equal(spec.data.find(d=>d.name==='links').values.length,6);
  const rect=marks(spec,'rect')[0].encode.update;
  assert.equal(rect.y.field,'source');assert.equal(rect.x.field,'target');
  assert.ok(spec.legends?.length,'weights that differ get a legend');
  const vega=await import('vega');
  const view=new vega.View(vega.parse(spec),{renderer:'none'});
  const svg=await view.toSVG();view.finalize();
  assert.match(svg,/>Hub</,'rows and columns named by the nodes\' names');
});

test('the arc diagram: the nodes along a line in that order, each link a half-circle above it',()=>{
  const spec=networkVegaSpec(star,{form:'arc'});
  assert.deepEqual(spec.data[0].values.sort((p,q)=>p.i-q.i).map(n=>n.id),networkOrder(star));
  assert.match(spec.data[1].transform.at(-1).expr,/A'\+abs/);
});

test('the receipt\'s specification names its data and leaves the values out',()=>{
  const recorded=recordedNetworkSpec(networkVegaSpec(star));
  // A set made from another names its source and holds no values (review of 0.220).
  assert.ok(recorded.data.every(d=>d.source?!('values' in d):typeof d.values==='string'));
  assert.doesNotMatch(JSON.stringify(recorded.data),/"hub"/);
});

test('the Notes draw a network from its specification, and say so while it is drawn',()=>{
  const run={outputs:[{nodeId:'n',view:'bars',kind:'network',label:'Co-authors',graph:star}]};
  assert.match(figureFor('n',run,esc),/data-figure="network"[^]*Drawing the network/);
  assert.match(figureFor('n',{...run,networkSvg:()=>'<svg class="drawn"></svg>'},esc),/<svg class="drawn">/);
});
