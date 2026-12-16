import test from 'node:test';
import assert from 'node:assert/strict';
import {figureFor,figureKindFor} from '../build/write-up-figures.js';
import {galleryTakes,phyloTreeVisual} from '../build/publication.js';
import {parseNewick} from '../build/phylo-tree.js';
import {readGalleryMarks} from '../build/project.js';
import {TARGETS} from '../build/outline.js';
import {computeTwoByTwo} from '../build/two-by-two.js';

/** WHAT A GALLERY TAKES, MARKED WITHOUT DRAWING (experiment 244; the practitioner, 2026-12-06: Gallery under Writing
 *  towards marks what can be harvested, within a project and across projects). The marks are worked out by
 *  `figureKindFor`, which draws nothing; the gallery lays out what `figureFor` draws. The two must name the same kind. */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const bins=[{key:'a',label:'A',count:3},{key:'b',label:'B',count:5}];
const table={kind:'data-table',keys:['group'],valueField:'n',rows:[{key:{group:'A'},value:3}],rowCount:1,missingValueCount:0};
// Snow's Table IX, two of its companies compared, as tests/a-two-by-two-shows-its-letters-and-margins.test.mjs builds it.
const tbt=computeTwoByTwo({kind:'data-table',keys:['water','outcome'],valueField:'people',unit:'people',rowCount:4,missingValueCount:0,rows:[
  {key:{water:'S',outcome:'d'},value:844},{key:{water:'S',outcome:'s'},value:166810},
  {key:{water:'L',outcome:'d'},value:18},{key:{water:'L',outcome:'s'},value:19115}]},
  {exposureColumn:'water',outcomeColumn:'outcome',exposed:'S',unexposed:'L',caseValue:'d',nonCaseValue:'s',level:95});
const RUNS={
  'classic bars':{outputs:[{nodeId:'s',view:'bars',chart:{field:'count',caption:'c',total:8,bins}}]},
  'a chart drawn as on screen':{outputs:[{nodeId:'s',view:'bars',chart:{field:'count',caption:'c',total:0,bins:[],points:{form:'dots',rows:[]}}}],
    chartSvg:()=>'<svg></svg>',drawn:true},
  'a map':{outputs:[{nodeId:'s',view:'map'}],mapSvg:()=>'<svg></svg>'},
  'a map not yet drawn':{outputs:[{nodeId:'s',view:'map'}]},
  'a table':{tables:{s:table},outputs:[{nodeId:'s',view:'table'}]},
  'a two-by-two':{tables:{s:{...table,twoByTwo:tbt}},outputs:[{nodeId:'s',view:'table'}]},
  'a network':{outputs:[{nodeId:'s',view:'bars',kind:'network',label:'Co-authors',graph:{nodes:[{id:'a',label:'A',x:0,y:0,degree:1,component:'1'},
    {id:'b',label:'B',x:10,y:5,degree:1,component:'1'}],links:[{source:'a',target:'b',weight:1}],notDrawn:0,directed:false,
    sentence:'2 nodes and 1 link drawn',tables:{}}}]},
  'nothing published':{outputs:[]},
};
for(const [name,{drawn,...run}] of Object.entries(RUNS)){
  test(`${name}: the mark and the figure agree`,()=>{
    let drawnKind=null;
    try{drawnKind=/data-figure="([a-z-]+)"/.exec(figureFor('s',run,esc)??'')?.[1]??null;}catch{drawnKind='(threw)';}
    const kind=figureKindFor('s',run,esc,()=>!!drawn);
    assert.equal(kind,drawnKind);
    assert.equal(galleryTakes(kind),galleryTakes(drawnKind));
  });
}

test('the gallery takes charts, maps, networks and phylogenetic trees',()=>{
  assert.deepEqual(['chart','map','network','tree','table','two-by-two',null,undefined].map(galleryTakes),[true,true,true,true,false,false,false,false]);
});

test('phyloTreeVisual renders a gallery SVG figure for Phylogenetic tree steps',()=>{
  const tree=parseNewick('((TipA:0.002,TipB:0.004):0.001,TipC:0.005);',{branchUnit:'substitutions/site'});
  const vis=phyloTreeVisual({id:'t1',params:{label:'Outbreak tree',data:tree}},'w1','Does the phylogeny tick?',esc);
  assert.ok(vis);
  assert.match(vis.figure,/data-figure="tree"/);
  assert.match(vis.figure,/<svg/);
  assert.match(vis.caption,/3 tips/);
});

test('a project keeps the marks of the workflows it lists, and drops what cannot be read',()=>{
  const raw={'p/w1':[{node:'a',figure:'chart',label:'Deaths'},{node:'b',figure:'table'},{node:'',figure:'map'},{node:'c',figure:'image'},{node:'d',figure:'network'},{node:'e',figure:'tree'}],
    'p/gone':[{node:'x',figure:'map'}],'p/w2':'not a list'};
  assert.deepEqual(readGalleryMarks(raw,['p/w1','p/w2']),{'p/w1':[{node:'a',figure:'chart',label:'Deaths'},{node:'c',figure:'image'},{node:'d',figure:'network'},{node:'e',figure:'tree'}]});
  assert.deepEqual(readGalleryMarks(null,['p/w1']),{});
});

test('Gallery is offered under Writing towards',()=>{
  assert.ok(TARGETS.some(t=>t.id==='gallery'&&t.label==='Gallery'));
});
