import test from 'node:test';
import assert from 'node:assert/strict';
import {networkVegaSvg} from '../build/network-vega.js';

/** EVERY LINK IN ONE PATH (0.220; experiment 244 measured the co-authors network, 2,472 nodes and 26,007 links, at 5.0 MB
 *  of SVG as nodes and links). Each link was its own element, about 170 bytes with its stroke written out each time; drawn
 *  as one path, each link is a move and a line, and every link is still there. The network here is the co-authors' size. */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const n=2472,m=26007;
const nodes=Array.from({length:n},(_,i)=>({id:`a${i}`,label:`Author ${i}`,x:rnd()*1000,y:rnd()*800,degree:0,component:'c'}));
const links=Array.from({length:m},()=>{const s=Math.floor(rnd()*n),t=(s+1+Math.floor(rnd()*30))%n;nodes[s].degree++;nodes[t].degree++;
  return {source:`a${s}`,target:`a${t}`,weight:1};});

test('nodes and links draws its links as one path, one move and one line per link',async()=>{
  const svg=await networkVegaSvg({directed:false,form:'node-link',notDrawn:0,sentence:'',tables:{},nodes,links});
  const group=svg.match(/<g class="mark-path[^]*?<\/g>/)[0];
  const paths=group.match(/<path [^>]*>/g);
  assert.equal(paths.length,1,'one path for every link');
  const d=paths[0].match(/ d="([^"]*)"/)[1];
  assert.equal(d.match(/M/g).length,m,'a move for each link');
  assert.equal(d.match(/L/g).length,m,'a line for each link');
  console.log(`SVG ${(svg.length/1e6).toFixed(2)} MB for ${n} nodes and ${m} links`);
});
