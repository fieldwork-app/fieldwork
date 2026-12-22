/** THE TREE SUMMARISED AND THE TREE WHOLE (0.236 item 2; the practitioner, 2026-12-21, "Yes to 1 and 3", on the Makona
 *  tree drawn 0.45 px a tip in the charts example's gallery). A summary collapses clades until the rows fit, accounts for
 *  every tip once, and draws a mixed clade mixed; the whole tree is drawn with rows its tip marks do not overlap across,
 *  and an axis in the tree's unit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAuspiceJson,parseNewick,phyloTreeSvg,summaryCollapse} from '../build/phylo-tree.js';
import {SUMMARY_ROWS,SUMMARY_ROW_PX,WHOLE_ROW_PX} from '../build/phylo-tree-page.js';

/** A caterpillar of balanced clades: 1,610 tips, as the Makona tree has, each named with its country. */
function bigTree(){
  let id=0;const countries=['Sierra Leone','Guinea','Liberia'];
  const clade=(n,depth)=>n===1?`T${id}_${countries[id++%3].replace(' ','_')}:0.0004`
    :`(${clade(Math.ceil(n/2),depth+1)},${clade(Math.floor(n/2),depth+1)}):0.0002`;
  return parseNewick(`(${clade(1000,0)},${clade(610,0)});`,{branchUnit:'substitutions/site'});
}
const groupsOf=tree=>Object.fromEntries(tree.nodes.filter(n=>n.isTip).map(n=>[n.name,n.name.replace(/^T\d+[ _]/,'').replace(/_/g,' ')]));

test('a tree whose tips do not fit is summarised within the rows, every tip in exactly one row',()=>{
  const tree=bigTree();
  assert.equal(tree.summary.tipCount,1610);
  const collapsed=summaryCollapse(tree,SUMMARY_ROWS);
  assert.ok(collapsed.size>0);
  // Every tip is under exactly one collapsed clade or visible on its own, and the rows are within the limit.
  const under=new Map();
  for(const i of collapsed){const walk=j=>{const n=tree.nodes[j];if(n.isTip)under.set(j,(under.get(j)??0)+1);else n.children.forEach(walk);};walk(i);}
  assert.ok([...under.values()].every(v=>v===1),'no tip under two collapsed clades');
  const loose=tree.nodes.filter(n=>n.isTip&&!under.has(n.index)).length;
  assert.ok(collapsed.size+loose<=SUMMARY_ROWS,`${collapsed.size+loose} rows`);
  assert.equal(under.size+loose,1610);
});

test('a tree that fits is not collapsed',()=>{
  const tree=parseNewick('((A:1,B:1):1,(C:1,D:1):1);');
  assert.equal(summaryCollapse(tree,SUMMARY_ROWS).size,0);
});

test('the summary draws each wedge divided among its countries, its counts adding up to the tree',()=>{
  const tree=bigTree();
  const svg=phyloTreeSvg(tree,{tipGroups:groupsOf(tree),groupTitle:'country',collapsed:summaryCollapse(tree,SUMMARY_ROWS),rowPx:SUMMARY_ROW_PX});
  const titles=[...svg.matchAll(/<g class="phylo-wedge"[^>]*><title>([\d,]+) tips: ([^<]*)<\/title>/g)];
  assert.ok(titles.length>0);
  // The key names the three countries; every tip is in a wedge or drawn on its own (a tip mark carries its name).
  assert.equal((svg.match(/<circle [^>]*r="5"/g)??[]).length,3);
  const total=titles.reduce((t,m)=>t+Number(m[1].replace(/,/g,'')),0)+(svg.match(/<circle [^>]*><title>/g)??[]).length;
  assert.equal(total,1610);
  // A mixed clade is drawn in more than one colour: three countries in turn, so every wedge of three or more is mixed.
  const mixed=[...svg.matchAll(/<g class="phylo-wedge"[^>]*>(.*?)<\/g>/gs)].filter(m=>(m[1].match(/<polygon /g)??[]).length>1);
  assert.ok(mixed.length>0,'mixed wedges are drawn in their parts');
  // Its tip counts are 14 px text, and nothing in the figure is smaller.
  assert.ok([...svg.matchAll(/font-size="(\d+)"/g)].every(m=>Number(m[1])>=14));
});

test('the whole tree draws every tip with rows its marks do not overlap across, and an axis in its unit',()=>{
  const tree=bigTree();
  const svg=phyloTreeSvg(tree,{rowPx:WHOLE_ROW_PX,axis:true,pressable:true});
  const tips=[...svg.matchAll(/<circle cx="[\d.]+" cy="([\d.]+)" r="([\d.]+)"/g)].map(m=>[Number(m[1]),Number(m[2])]);
  assert.equal(tips.length,1610);
  const ys=tips.map(t=>t[0]).sort((a,b)=>a-b);
  const gap=Math.min(...ys.slice(1).map((y,i)=>y-ys[i]));
  assert.ok(gap>=2*tips[0][1]-0.11,`rows ${gap} px apart, tips ${tips[0][1]} px in radius`);
  assert.match(svg,/Distance from the root, substitutions\/site/);
  assert.ok((svg.match(/class="phylo-node" data-clade=/g)??[]).length>1000,'the clades can be pressed');
});

test('a tree in years with dated tips has its axis on the calendar, from the tips\u2019 dates',()=>{
  // Root at 2014.0: each tip's date less its distance from the root, as a BEAST tree in Auspice JSON gives them.
  const tip=(name,div,date)=>({name,node_attrs:{div,num_date:{value:date}}});
  const doc=(dates)=>({tree:{name:'root',node_attrs:{div:0},children:[{name:'n1',node_attrs:{div:0.25},children:[tip('A',0.5,dates[0]),tip('B',0.75,dates[1])]},tip('C',1,dates[2])]}});
  const svg=phyloTreeSvg(parseAuspiceJson(doc([2014.5,2014.75,2015]),{branchUnit:'years'}),{rowPx:WHOLE_ROW_PX,axis:true});
  assert.match(svg,/the root at Jan 2014/);
  assert.match(svg,/>Jul 2014</);
  assert.doesNotMatch(svg,/Distance from the root/);
  // Tips that put the root at dates a year apart: their branch lengths are not time, and no calendar is drawn.
  const off=phyloTreeSvg(parseAuspiceJson(doc([2014.5,2015.75,2015]),{branchUnit:'years'}),{rowPx:WHOLE_ROW_PX,axis:true});
  assert.match(off,/Distance from the root, years/);
  // Undated, the axis is its distance from the root.
  assert.match(phyloTreeSvg(parseNewick('((A:0.25,B:0.5):0.25,C:1.0);',{branchUnit:'years'}),{rowPx:WHOLE_ROW_PX,axis:true}),/Distance from the root, years/);
});
