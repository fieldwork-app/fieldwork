import test from 'node:test';
import assert from 'node:assert/strict';
import {shapeAsNetwork} from '../build/network-shape.js';
import {networkFigure,networkGraphml,networkElements} from '../build/network-figure.js';

/** A NODE'S ID IS ONE NODE (Gemini on PR #21, 2026-12-05). Shape as a network keeps a member compared by its identifier
 *  apart from one compared by a second identifier or its name, then wrote both with the same id: the figure drew one
 *  and laid the other's links on it. A primary id spelled like the internal prefix ("second:A2") was merged with the
 *  member it named. GraphML wrote edges to nodes the file did not hold, and Cytoscape's edge ids could be a node's. */
const table=(keys,rows)=>({kind:'data-table',keys,valueField:'',rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,r[i]??''])),value:null})),
  rowCount:rows.length,missingValueCount:0});

test('a member by identifier and another by name, spelled the same, are two nodes with two ids',()=>{
  const t=table(['orcid','author','paper'],[['Alice','Alice A.','p1'],['','Alice','p1'],['Bo','Bo','p1']]);
  const {nodes,links}=shapeAsNetwork(t,{shape:'membership',member:'orcid',name:'author',group:'paper',gives:'nodes',layout:'none'});
  const ids=nodes.rows.map(r=>r.key.id);
  assert.equal(ids.length,3);assert.equal(new Set(ids).size,3,`ids: ${ids}`);
  assert.ok(ids.includes('Alice'),'the identifier keeps its own spelling');
  const figure=networkFigure(nodes,shapeAsNetwork(t,{shape:'membership',member:'orcid',name:'author',group:'paper',gives:'links'}).links);
  assert.equal(figure.nodes.length,3);assert.equal(figure.links.length,3);assert.equal(figure.notDrawn,0);
  void links;
});

test('an identifier spelled like the prefix is not the member it names',()=>{
  const t=table(['orcid','openalex','paper'],[['second:A2','','p1'],['','A2','p1']]);
  const r=shapeAsNetwork(t,{shape:'membership',member:'orcid',thenBy:'openalex',group:'paper',gives:'nodes',layout:'none'});
  assert.equal(r.counts.nodes,2);
});

test('GraphML holds each node once and only edges between nodes it holds',()=>{
  const nodes=table(['id','degree'],[['a','1'],['b','1'],['a','1']]);
  const links=table(['source','target','weight'],[['a','b','1'],['a','z','1']]);
  const xml=networkGraphml(networkFigure(nodes,links));
  const held=[...xml.matchAll(/<node id="([^"]*)"/g)].map(m=>m[1]);
  assert.deepEqual(held,['a','b']);
  for(const [,s,t] of xml.matchAll(/<edge [^>]*source="([^"]*)" target="([^"]*)"/g))assert.ok(held.includes(s)&&held.includes(t),`${s}-${t}`);
  assert.match(xml,/1 link naming a node the nodes table does not hold is not in this file/);
});

test('no edge takes a node\'s id in the drawing',()=>{
  const nodes=table(['id','degree'],[['link-0','1'],['b','1']]);
  const links=table(['source','target','weight'],[['link-0','b','1']]);
  const ids=networkElements(networkFigure(nodes,links)).map(e=>e.data.id).filter(Boolean);
  assert.equal(new Set(ids).size,ids.length,`ids: ${ids}`);
});
