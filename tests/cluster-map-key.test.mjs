/** A CLUSTER MAP'S KEY (2026-12-09), found by running the Brazil example's seventh workflow by hand: dengue per person,
 *  five labels. The fifth label was printed over the key's line beneath it, and "not distinguishable from chance", most
 *  of the state, was a strong blue. The practitioner: *"Yes to dengue's map key"*: no finding pale grey, the four labels
 *  clearly different, and nothing in the key over anything else. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonSvg,polygonPanelsSvg} from '../build/catchment-output.js';
import {autocorrelationLayer,CLUSTER_COLOURS,CLUSTER_WORDS,NOT_DISTINGUISHABLE} from '../build/spatial-autocorrelation.js';

const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const square=(id,x)=>({id,name:id,geometry:{type:'Polygon',coordinates:[[[x,0],[x+1,0],[x+1,1],[x,1],[x,0]]]},properties:{}});
const labels=[CLUSTER_WORDS[1],CLUSTER_WORDS[2],CLUSTER_WORDS[3],CLUSTER_WORDS[4],NOT_DISTINGUISHABLE];
const layer={kind:'regions',features:labels.map((_,i)=>square(`A${i}`,i)),sites:[],layerName:'Municipalities'};
const result={options:{measure:'rate',eventsField:'casos',populationField:'pop',shuffles:999,seed:1},areas:5,links:4,islands:[],excluded:[],
  global:{i:.3,expected:-.25,p:.001,meanShuffled:0,sdShuffled:.1,z:3},
  local:labels.map((cluster,i)=>({id:`A${i}`,name:`A${i}`,localI:.1,p:.01,quadrant:1,cluster})),counts:{}};
const drawn=autocorrelationLayer(layer,result,'Dengue per person against its neighbours');
const fills=svg=>Object.fromEntries([...svg.matchAll(/<path data-catchment="([^"]*)"[^>]*?fill="(#[0-9a-f]{6})"/gi)].map(m=>[m[1],m[2].toLowerCase()]));
/** Each key text's baseline, by what it is: the class labels and the line under them. */
const keyTexts=svg=>[...svg.matchAll(/<text data-plot-key="(class|line)"[^>]*?y="([\d.]+)"[^>]*>([^<]*)</g)].map(m=>({kind:m[1],y:Number(m[2]),text:m[3]}));

test('each label in its own colour: no finding pale grey, high among high red, low among low blue',()=>{
  const f=fills(polygonSvg(drawn,esc));
  assert.equal(f.A4,CLUSTER_COLOURS[NOT_DISTINGUISHABLE]);
  assert.equal(f.A0,'#d7191c');
  assert.equal(f.A2,'#2c7bb6');
  assert.equal(new Set(Object.values(f)).size,5,'five labels, five colours');
});

test('the key lists the labels in the order the colours are stated, whatever order the areas come in',()=>{
  const said=keyTexts(polygonSvg(drawn,esc)).filter(t=>t.kind==='class').map(t=>t.text);
  assert.deepEqual(said,Object.keys(CLUSTER_COLOURS).filter(l=>labels.includes(l)));
});

for(const [name,draw] of [['one map',()=>polygonSvg(drawn,esc)],
  ['panels',()=>polygonPanelsSvg({...drawn,features:drawn.features.map(f=>({...f,layerName:'2024'}))},[{layer:'2024'}],'column',esc)]])
test(`five labels and the key's line do not overlap, on ${name}`,()=>{
  const texts=keyTexts(draw());
  const line=texts.find(t=>t.kind==='line'),rows=[...new Set(texts.filter(t=>t.kind==='class').map(t=>t.y))];
  assert.ok(line,'the key has its line');
  assert.equal(rows.length,3,'five labels, two to a row');
  // 14 px text: a baseline less than 16 px above the next one's is printed over it.
  for(const y of rows)assert.ok(line.y-y>=16,`a row at ${y} is clear of the line at ${line.y}`);
});
