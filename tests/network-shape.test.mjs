import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shapeAsNetwork,networkFacts} from '../build/network-shape.js';

/** SHAPE AS A NETWORK (experiment 241): the two shapes a table comes in, each counted as stated, every row accounted for.
 *  The figures for the small tables are worked by hand here; the lab holds the same to networkx. */
const table=(keys,rows)=>({kind:'data-table',keys,valueField:'',rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,r[i]??''])),value:null})),
  rowCount:rows.length,missingValueCount:0});
const byPair=links=>Object.fromEntries(links.rows.map(r=>[`${r.key.source}-${r.key.target}`,Number(r.key.weight)]));
const byNode=(nodes,column)=>Object.fromEntries(nodes.rows.map(r=>[r.key.id,r.key[column]]));

const papers=table(['author','paper'],[['a','p1'],['b','p1'],['c','p1'],['a','p2'],['b','p2'],['d','p3'],['a','p1']]);

test('a membership table counted fully: each shared group adds 1, a member twice in one group counted once',()=>{
  const {links,nodes,counts}=shapeAsNetwork(papers,{shape:'membership',member:'author',group:'paper',gives:'links'});
  assert.deepEqual(byPair(links),{'a-b':2,'a-c':1,'b-c':1});
  assert.equal(counts.components,2);assert.equal(counts.isolated,1);assert.equal(counts.groups,3);
  assert.deepEqual(byNode(nodes,'degree'),{a:'2',b:'2',c:'2',d:'0'});
  assert.deepEqual(byNode(nodes,'groups'),{a:'2',b:'2',c:'1',d:'1'});
});

test('counted fractionally: a group of n gives each of its pairs 1/(n-1)',()=>{
  const {links,nodes}=shapeAsNetwork(papers,{shape:'membership',member:'author',group:'paper',counting:'fractional',gives:'nodes'});
  assert.deepEqual(byPair(links),{'a-b':1.5,'a-c':0.5,'b-c':0.5});
  assert.deepEqual(byNode(nodes,'strength'),{a:'2',b:'2',c:'1',d:'0'});
});

test('a member with no identifier is joined by its name, or left out, as declared, and each is counted',()=>{
  const t=table(['orcid','author','paper'],[['0000-1','Ann','p1'],['','Bo','p1'],['','Bo','p2'],['0000-1','Ann B.','p2'],['','','p2']]);
  const kept=shapeAsNetwork(t,{shape:'membership',member:'orcid',name:'author',group:'paper',gives:'links'});
  assert.deepEqual(byPair(kept.links),{'0000-1-Bo':2});
  assert.equal(kept.counts.byIdentifier,1);assert.equal(kept.counts.byName,1);assert.equal(kept.counts.leftOut,1);
  assert.match(kept.sentence,/1 node compared by orcid, 1 by author where orcid was empty/);
  const out=shapeAsNetwork(t,{shape:'membership',member:'orcid',name:'author',group:'paper',noIdentifier:'leave-out',gives:'links'});
  assert.equal(out.counts.links,0);assert.equal(out.counts.leftOut,3);
});

/** A SECOND IDENTIFIER, WHERE THE FIRST IS EMPTY (2026-12-04): an author by ORCID, else by OpenAlex's ID, else by name.
 *  OpenAlex gives an author's ORCID with its ID, so one author is not split between the two within its answers. */
test('a member with no identifier is compared by a second identifier where given, then by its name, each counted',()=>{
  const t=table(['orcid','openalex','author','paper'],[['0000-1','A1','Ann','p1'],['','A2','Bo','p1'],['','A2','Bo M.','p2'],
    ['0000-1','A1','Ann B.','p2'],['','','Cy','p2'],['','','','p2']]);
  const r=shapeAsNetwork(t,{shape:'membership',member:'orcid',thenBy:'openalex',name:'author',group:'paper',gives:'nodes',layout:'none'});
  assert.deepEqual(byNode(r.nodes,'compared_by'),{'0000-1':'orcid',A2:'openalex',Cy:'author'});
  assert.deepEqual(byNode(r.nodes,'degree'),{'0000-1':'2',A2:'2',Cy:'2'});
  assert.deepEqual([r.counts.byIdentifier,r.counts.bySecond,r.counts.byName,r.counts.leftOut],[1,1,1,1]);
  assert.match(r.sentence,/1 node compared by orcid, 1 by openalex where orcid was empty, 1 by author where both were empty/);
  const links=shapeAsNetwork(t,{shape:'membership',member:'orcid',thenBy:'openalex',name:'author',group:'paper',gives:'links'});
  assert.deepEqual(byPair(links.links),{'0000-1-A2':2,'0000-1-Cy':1,'A2-Cy':1});
  assert.throws(()=>shapeAsNetwork(t,{shape:'membership',member:'orcid',thenBy:'ror',group:'paper',gives:'links'}),/no column named ror/);
});

test('a link table: one link per pair, weights added, an empty end counted, undirected unless declared',()=>{
  const t=table(['from','to','n'],[['x','y','2'],['y','x','3'],['x','z','1'],['z',''],['w','w','1']]);
  const undirected=shapeAsNetwork(t,{shape:'links',from:'from',to:'to',weight:'n',gives:'links'});
  assert.deepEqual(byPair(undirected.links),{'x-y':5,'x-z':1,'w-w':1});
  assert.equal(undirected.counts.rowsWithoutLink,1);assert.equal(undirected.counts.selfLinks,1);
  assert.deepEqual(byNode(undirected.nodes,'degree'),{x:'2',y:'1',z:'1',w:'2'});
  const directed=shapeAsNetwork(t,{shape:'links',from:'from',to:'to',weight:'n',directed:true,gives:'nodes'});
  assert.deepEqual(byPair(directed.links),{'x-y':2,'y-x':3,'x-z':1,'w-w':1});
  assert.deepEqual(byNode(directed.nodes,'out_degree'),{x:'2',y:'1',z:'0',w:'1'});
});

test('the same table and seed give the same positions; a column the table lacks is refused, named',()=>{
  const a=shapeAsNetwork(papers,{shape:'membership',member:'author',group:'paper',gives:'nodes',seed:5});
  const b=shapeAsNetwork(papers,{shape:'membership',member:'author',group:'paper',gives:'nodes',seed:5});
  assert.deepEqual(a.nodes.rows,b.nodes.rows);
  assert.throws(()=>shapeAsNetwork(papers,{shape:'links',from:'author',to:'nope',gives:'links'}),/no column named nope/);
});

test('nodes asked for with no layout are counted and carry no positions',()=>{
  const {nodes,sentence}=shapeAsNetwork(papers,{shape:'membership',member:'author',group:'paper',gives:'nodes',layout:'none'});
  assert.ok(!nodes.keys.includes('x')&&!nodes.keys.includes('y'));
  assert.deepEqual(byNode(nodes,'degree'),{a:'2',b:'2',c:'2',d:'0'});
  assert.match(sentence,/no positions, as asked/);
});

test('Hagelloch, 1861: who infected whom as a link table, every case a node and every named infector a link',()=>{
  const cases=JSON.parse(readFileSync(new URL('../examples/hagelloch-1861/cases.json',import.meta.url)));
  const rows=(cases.features??cases).map(f=>f.properties??f);
  const t=table(['case_ID','infector'],rows.map(r=>[String(r.case_ID??''),r.infector==null?'':String(r.infector)]));
  const {counts,nodes}=shapeAsNetwork(t,{shape:'links',from:'infector',to:'case_ID',directed:true,gives:'nodes'});
  const named=rows.filter(r=>r.infector!=null&&String(r.infector).trim()!=='');
  assert.equal(counts.links,new Set(named.map(r=>`${r.infector}>${r.case_ID}`)).size);
  assert.equal(counts.rowsWithoutLink,rows.length-named.length);
  assert.equal(counts.nodes,new Set(rows.flatMap(r=>[String(r.case_ID),...(r.infector==null||String(r.infector).trim()===''?[]:[String(r.infector)])])).size);
  // Each case has at most one recorded source, so a case's arriving links are 0 or 1.
  assert.ok(nodes.rows.every(r=>Number(r.key.in_degree)<=1));
});

test('the facts hold every count the sentence says: a membership network\'s groups too (found 2026-12-05)',()=>{
  /* The literature example's network said "18,222 groups" while its facts held no group count, so the sentence gave a
   * number found in no result of the step (validate:sentence-numbers). */
  const s={shape:'membership',member:'author',group:'paper',gives:'links'};
  const {counts,sentence}=shapeAsNetwork(papers,s);
  assert.match(sentence,/; 3 groups/);
  assert.match(networkFacts('<urn:x>',s,counts),/fw:groupCount "3"\^\^xsd:integer/);
  // A links table has no groups, and its facts say none.
  const pairs=table(['from','to'],[['a','b']]);
  const l={shape:'links',from:'from',to:'to',gives:'links'};
  assert.doesNotMatch(networkFacts('<urn:x>',l,shapeAsNetwork(pairs,l).counts),/groupCount/);
});
