import test from 'node:test';
import assert from 'node:assert/strict';
import {waitsFor} from '../build/run-waits.js';

/** A NETWORK BUILT FROM A LINE LAYER IS NOT WAITING FOR A DOWNLOAD (2026-12-07). Run workflows skipped the street-networks
 *  example's Albert Nile workflow, saying "its street network is downloaded first": its Street network is built from the
 *  river's lines when the workflow runs, so it holds no nodes until then. Run alone, the workflow ran. */
const flow=(params)=>({schema:'fieldwork/workflow/1',name:'River',nodes:[
  {id:'net',type:'network_input',x:0,y:0,params:{label:'The river, as a network',...params}}],edges:[]});
const empty={nodes:[],edges:[],source:'built from the line layer when the workflow runs'};

test('a network built from lines when the workflow runs does not wait',()=>{
  assert.equal(waitsFor(flow({inputMethod:'lines',data:empty})),null);
});

test('a network to be downloaded, not yet downloaded, still waits',()=>{
  assert.equal(waitsFor(flow({data:{nodes:[],edges:[]}})),'its street network is downloaded first');
});
