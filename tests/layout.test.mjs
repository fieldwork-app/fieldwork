import test from 'node:test';
import assert from 'node:assert/strict';
import {tidyLayout,depths,alreadyTidy,freeSpot,DEFAULT_NODE_SIZE,COLUMN_WIDTH,ROW_HEIGHT,ORIGIN} from '../build/layout.js';

const graph=(nodes,edges)=>({schema:'fieldwork/workflow/1',
  nodes:nodes.map(([id,x=0,y=0])=>({id,type:'point_input',x,y,params:{label:id}})),
  edges:edges.map(([from,to],i)=>({id:`e${i}`,from,to,port:'points'}))});

test('a node never sits left of something that feeds it',()=>{
  // Longest path, not shortest: d is fed by c, so it must be right of c even though a
  // reaches it directly as well.
  const d=depths(graph([['a'],['b'],['c'],['dd']],[['a','b'],['b','c'],['c','dd'],['a','dd']]));
  assert.equal(d.get('a'),0);assert.equal(d.get('b'),1);
  assert.equal(d.get('c'),2);assert.equal(d.get('dd'),3,'not 1, which the short path would give');
});

test('columns are the order of work and rows keep the arrangement already made',()=>{
  const w=graph([['a',0,500],['b',0,100],['out',0,0]],[['a','out'],['b','out']]);
  const at=tidyLayout(w);
  assert.equal(at.get('b').x,ORIGIN.x,'both sources share the first column');
  assert.equal(at.get('a').x,ORIGIN.x);
  assert.equal(at.get('out').x,ORIGIN.x+COLUMN_WIDTH);
  assert.equal(at.get('b').y,ORIGIN.y,'b was above a and stays above it');
  assert.equal(at.get('a').y,ORIGIN.y+ROW_HEIGHT);
});

test('a tidy canvas reports that it is already tidy',()=>{
  const w=graph([['a'],['b']],[['a','b']]);
  assert.equal(alreadyTidy(w),false);
  for(const node of w.nodes)Object.assign(node,tidyLayout(w).get(node.id));
  assert.equal(alreadyTidy(w),true);
});

test('every node is placed, including ones nothing connects',()=>{
  const w=graph([['a'],['lonely'],['b']],[['a','b']]);
  const at=tidyLayout(w);
  assert.equal(at.size,3);
  assert.equal(at.get('lonely').x,ORIGIN.x,'an unconnected node is a source');
});

test('a malformed cyclic graph is laid out rather than looping forever',()=>{
  // validateWorkflow rejects cycles, so this cannot arrive from the application; the guard
  // exists so that a hand-edited file cannot hang the canvas.
  const w=graph([['a'],['b']],[['a','b'],['b','a']]);
  const at=tidyLayout(w);
  assert.equal(at.size,2);
});

test('rows stack by measured height, so tall nodes do not overlap; unknown heights keep the fixed step',async()=>{
  const {tidyLayout,ROW_GAP}=await import('../build/layout.js');
  const w={nodes:[{id:'a',x:0,y:0},{id:'b',x:0,y:10},{id:'c',x:0,y:20}],edges:[]};
  const at=tidyLayout(w,new Map([['a',260],['b',120]]));
  assert.equal(at.get("b").y-at.get("a").y,260+ROW_GAP);
  assert.equal(at.get('c').y-at.get('b').y,120+ROW_GAP);
  const fixed=tidyLayout(w);
  assert.equal(fixed.get('b').y-fixed.get('a').y,ROW_HEIGHT);
});

/** A NEW NODE CLEAR OF THE OTHERS (2026-11-28): three added from the library in a row had landed on one another. */
const overlap=(a,b,s=DEFAULT_NODE_SIZE)=>a.x<b.x+s.width&&b.x<a.x+s.width&&a.y<b.y+s.height&&b.y<a.y+s.height;
test('three nodes added in a row land clear of one another',()=>{
  const nodes=[];
  for(let i=0;i<3;i++){const at=freeSpot(nodes,{x:180,y:90});nodes.push({id:`n${i}`,...at});}
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)assert.ok(!overlap(nodes[i],nodes[j]),`${i} and ${j} overlap`);
  assert.deepEqual({x:nodes[0].x,y:nodes[0].y},{x:180,y:90},'the first takes the place asked for');
});
test('a measured tall node is cleared by its height, not the default',()=>{
  const at=freeSpot([{id:'tall',x:180,y:90}],{x:180,y:90},new Map([['tall',{width:260,height:400}]]));
  assert.ok(at.y>=90+400||at.x>=180+260,JSON.stringify(at));
});
test('a free place is taken where it is asked for',()=>{
  assert.deepEqual(freeSpot([{id:'far',x:2000,y:2000}],{x:180,y:90}),{x:180,y:90});
});

test('a free place on screen is taken before one out of sight',()=>{
  const view={x:1000,y:500,width:900,height:600};
  const at=freeSpot([{id:'a',x:1030,y:530}],{x:180,y:90},new Map(),undefined,view);
  assert.ok(at.x>=view.x&&at.y>=view.y&&at.x+260<=view.x+view.width&&at.y+150<=view.y+view.height,JSON.stringify(at));
  assert.ok(!(at.x<1030+260&&1030<at.x+260&&at.y<530+150&&530<at.y+150),'and clear of the node there');
});

// AT THE CENTRE OF THE VIEW (the practitioner, 2026-12-05: "When I add a new widget it always goes to the top left. I
// would prefer for it to go at the center of the canvas where I am looking.").
test('a new node is placed at the centre of the view when the centre is free',()=>{
  const view={x:1000,y:500,width:900,height:600};
  const at=freeSpot([],{x:180,y:90},new Map(),undefined,view);
  const {width,height}=DEFAULT_NODE_SIZE;
  assert.deepEqual(at,{x:Math.round(1000+450-width/2),y:Math.round(500+300-height/2)});
});
test('with the centre taken, the free place nearest the centre, not the top left',()=>{
  const view={x:0,y:0,width:1200,height:800};
  const {width,height}=DEFAULT_NODE_SIZE;
  const centred={x:600-width/2,y:400-height/2};
  const at=freeSpot([{id:'c',...centred}],{x:180,y:90},new Map(),undefined,view);
  const d=(p)=>Math.hypot(p.x+width/2-600,p.y+height/2-400);
  assert.ok(!(at.x<centred.x+width&&centred.x<at.x+width&&at.y<centred.y+height&&centred.y<at.y+height),'clear of the node there');
  assert.ok(d(at)<d({x:30,y:30}),`nearer the centre than the top left: ${JSON.stringify(at)}`);
  assert.ok(d(at)<=Math.max(width,height)+60,`beside the centre: ${JSON.stringify(at)}`);
});

/** OUTPUTS ON THE RIGHT (the practitioner, 2026-12-12: "The canvas reading should generally go left to right from input
 *  to process then outputs"). A step that feeds nothing is placed in the last column of the steps it is connected to, so
 *  a Map of the input itself is not left among the processing. Measured on the worked examples' 137 workflows the same
 *  day: tidied, 54 of 248 outputs sat left of a processing step. */
test('an output sits in the last column of the steps it is connected to',()=>{
  const w=graph([['in'],['early map'],['count'],['rate'],['table']],
    [['in','early map'],['in','count'],['count','rate'],['rate','table']]);
  const at=tidyLayout(w);
  assert.equal(at.get('early map').x,at.get('table').x,'the early map is with the other output, not beside the input');
  assert.equal(at.get('table').x,ORIGIN.x+3*COLUMN_WIDTH);
  assert.equal(at.get('count').x,ORIGIN.x+COLUMN_WIDTH,'a processing step keeps its depth');
});
test('an output of a separate group of steps keeps to its own group',()=>{
  const w=graph([['a'],['a out'],['b'],['b1'],['b2'],['b out']],[['a','a out'],['b','b1'],['b1','b2'],['b2','b out']]);
  const at=tidyLayout(w);
  assert.equal(at.get('a out').x,ORIGIN.x+COLUMN_WIDTH,'not pushed to the other group\'s last column');
  assert.equal(at.get('b out').x,ORIGIN.x+3*COLUMN_WIDTH);
});

/** FEWER CROSSINGS (the practitioner, 2026-12-12: "Yes to crossing reduction"). Each column is ordered by where the
 *  steps it connects to sit, sweeping left and right, and the order with fewest crossings kept; the arrangement already
 *  made stands where nothing is gained. Crossings are what the research finds matters most in reading a graph
 *  (docs/audits/canvas-hygiene.md). */
const crossingsOf=(w,at)=>{const c=id=>({x:at.get(id).x,y:at.get(id).y});let n=0;
  const o=(p,q,r)=>Math.sign((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x));
  for(let i=0;i<w.edges.length;i++)for(let j=i+1;j<w.edges.length;j++){const a=w.edges[i],b=w.edges[j];
    if(new Set([a.from,a.to,b.from,b.to]).size<4)continue;
    const [p,q,r,s]=[c(a.from),c(a.to),c(b.from),c(b.to)];if(o(p,q,r)*o(p,q,s)<0&&o(r,s,p)*o(r,s,q)<0)n++;}
  return n;};
test('two pairs drawn crossed are laid out uncrossed',()=>{
  // a feeds the lower step, b the upper, as drawn: their wires cross.
  const w=graph([['a',0,0],['b',0,200],['a1',300,200],['b1',300,0]],[['a','a1'],['b','b1']]);
  const at=tidyLayout(w);
  assert.equal(crossingsOf(w,at),0);
});
test('a canvas with nothing to gain keeps its arrangement',()=>{
  const w=graph([['b',0,0],['a',0,200],['b1',300,0],['a1',300,200]],[['a','a1'],['b','b1']]);
  const at=tidyLayout(w);
  assert.ok(at.get('b').y<at.get('a').y,'b stays above a');
});
test('a second Tidy changes nothing',()=>{
  const w=graph([['s1',0,0],['s2',0,100],['s3',0,200],['p1',300,0],['p2',300,100],['p3',300,200],['o1',600,0],['o2',600,100]],
    [['s1','p3'],['s2','p1'],['s3','p2'],['p1','o2'],['p2','o1'],['p3','o1'],['s1','o2']]);
  const once=tidyLayout(w);for(const n of w.nodes)Object.assign(n,once.get(n.id));
  assert.equal(alreadyTidy(w),true);
});
