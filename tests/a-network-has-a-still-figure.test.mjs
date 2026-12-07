import test from 'node:test';
import assert from 'node:assert/strict';
import {networkSvg} from '../build/network-svg.js';
import {figureFor} from '../build/write-up-figures.js';

/** NETWORK, THE STILL FIGURE (experiment 244, 2026-12-07: "We should also include Network outputs"). The canvas cannot go
 *  into the Notes, a draft or a gallery; the same nodes and links are drawn as an SVG from the same two tables. */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const node=(id,x,y,degree,label=id)=>({id,label,x,y,degree,component:'1'});
const star={nodes:[node('hub',0,0,3,'Hub'),node('a',-100,0,1),node('b',100,0,1),node('c',0,100,1)],
  links:[{source:'hub',target:'a',weight:1},{source:'hub',target:'b',weight:1},{source:'hub',target:'c',weight:1}],
  notDrawn:0,directed:false,sentence:'4 nodes and 3 links drawn',tables:{}};

test('each node and each link is drawn, the most linked node largest',()=>{
  const svg=networkSvg(star,esc,'A star');
  assert.equal((svg.match(/<circle /g)||[]).length,4);
  assert.equal((svg.match(/<line /g)||[]).length,3);
  const radii=[...svg.matchAll(/<circle [^>]*r="([\d.]+)"><title>([^<:]+)/g)].map(m=>[m[2],Number(m[1])]);
  assert.equal(radii.find(([n])=>n==='Hub')[1],Math.max(...radii.map(([,r])=>r)));
  assert.match(svg,/>A star</);
  assert.match(svg,/>Every node is named\.</);
  assert.doesNotMatch(svg,/>4 nodes and 3 links drawn/,'the sentence is the caption, not repeated in the figure');
});

test('names at 14 px, and a name that would cover another is left to the table',()=>{
  const crowded={...star,nodes:[node('x',0,0,2,'A long name here'),node('y',1,0,1,'Another long name'),node('z',300,0,1,'Far')],
    links:[{source:'x',target:'y',weight:1},{source:'x',target:'z',weight:1}],sentence:'3 nodes and 2 links drawn'};
  const svg=networkSvg(crowded,esc,'');
  assert.match(svg,/font-size="14"/);
  assert.match(svg,/>A long name here</,'the most linked is named');
  assert.doesNotMatch(svg,/>Another long name</,'its neighbour, on top of it, is not');
  assert.match(svg,/2 of 3 named, the most linked first/);
});

test('a directed network draws its arrows',()=>{
  assert.match(networkSvg({...star,directed:true},esc,''),/marker-end="url\(#network-arrow\)"/);
});

test('the Notes draw a Network step as a network',()=>{
  const run={outputs:[{nodeId:'n',view:'bars',kind:'network',label:'Co-authors',graph:star}]};
  const figure=figureFor('n',run,esc);
  assert.match(figure,/data-figure="network"/);
  assert.match(figure,/<svg [^>]*class="network-still"/);
});

