import test from 'node:test';
import assert from 'node:assert/strict';
import {networkNeeds} from '../build/network-needs.js';

/** WHAT NEEDS A CONNECTION (the practitioner, 2026-12-20): data already fetched need none; an online basemap does. */
const wf=(nodes,edges=[])=>({name:'w',nodes,edges});
const table=(params)=>({id:'t',type:'table_input',x:0,y:0,params:{label:'Cases',keys:[],valueField:'',data:{columns:[],rows:[]},...params}});
const map=(params)=>({id:'m',type:'map_output',x:0,y:0,params:{label:'Map',...params}});
const none=()=>false;

test('a table fetched from a URL needs a connection until its rows or a device copy are here',()=>{
  const remote={url:'https://zenodo.org/records/1/files/cases.csv'};
  assert.deepEqual(networkNeeds(wf([table({remote})]),{held:none}).map(n=>n.why),['its table is fetched from zenodo.org']);
  assert.deepEqual(networkNeeds(wf([table({remote})]),{held:u=>u===remote.url}),[],'a copy on this device');
  assert.deepEqual(networkNeeds(wf([table({remote,data:{columns:['a'],rows:[{a:1}]}})]),{held:none}),[],'rows in the step');
  assert.deepEqual(networkNeeds(wf([table({})]),{held:none}),[],'a table typed or read from a file');
});

test('a map needs a connection for an online basemap, and not for none, Natural Earth or imported tiles',()=>{
  assert.equal(networkNeeds(wf([map({})]),{held:none}).length,1,'unset is OpenStreetMap');
  assert.match(networkNeeds(wf([map({basemap:'topo',presentation:'interactive'})]),{held:none})[0].why,/fetched as the map is drawn/);
  assert.match(networkNeeds(wf([map({basemap:'osm',presentation:'plot'})]),{held:none})[0].why,/not drawn on this device before/);
  for(const basemap of ['none','natural-earth-110m','tile-extract'])
    assert.deepEqual(networkNeeds(wf([map({basemap})]),{held:none}),[],basemap);
});

test('a street network not downloaded, satellite files and an unplaced offered image need a connection',()=>{
  const net=(inputMethod,nodes)=>({id:'n',type:'network_input',x:0,y:0,params:{label:'Streets',inputMethod,data:{nodes,edges:[]}}});
  assert.equal(networkNeeds(wf([net('osm',[])]),{held:none}).length,1);
  assert.equal(networkNeeds(wf([net('osm',[{id:'a'}])]),{held:none}).length,0,'downloaded');
  assert.equal(networkNeeds(wf([net('lines',[])]),{held:none}).length,0,'built from a line layer at run');
  assert.equal(networkNeeds(wf([net('overture',[])]),{held:none}).length,1,'Overture is fetched');
  // ONLY WHAT IS FETCHED (Gemini's review of PR #65, note 4). A GraphML or JSON file, a published .osm.pbf extract and
  // Microsoft's road detections are all files the practitioner chooses on this device, so a step waiting for one needs
  // no connection at all; it was reported as "not downloaded yet", which named a download that never happens.
  for(const method of ['file','extract','detections'])
    assert.deepEqual(networkNeeds(wf([net(method,[])]),{held:none}),[],method);
  const raster={id:'r',type:'raster_input',x:0,y:0,params:{label:'Sea surface',source:'satellite-files'}};
  assert.match(networkNeeds(wf([raster]),{held:none})[0].why,/Planetary Computer/);
  const image=(image)=>({id:'i',type:'map_image_input',x:0,y:0,params:{label:'Map 2',offered:{url:'https://example.org/map.tif',filename:'m',credit:'c'},image}});
  assert.equal(networkNeeds(wf([image(undefined)]),{held:none}).length,1);
  assert.equal(networkNeeds(wf([image({width:10,height:10})]),{held:none}).length,0,'placed');
});

test('Sample a raster needs a connection for a raster streamed from a URL, not for one kept whole',()=>{
  const r=(asset)=>({id:'r',type:'raster_input',x:0,y:0,params:{label:'Population',asset}});
  const s={id:'s',type:'sample_raster',x:0,y:0,params:{label:'Sample',attribute:'v',valueUnit:''}};
  const e=[{id:'e',from:'r',to:'s',port:'raster'}];
  assert.match(networkNeeds(wf([r({streamed:true,source:{url:'https://data.worldpop.org/x.tif'}}),s],e),{held:none})[0].why,/data\.worldpop\.org/);
  assert.deepEqual(networkNeeds(wf([r({source:{url:'https://data.worldpop.org/x.tif'}}),s],e),{held:none}),[]);
});
