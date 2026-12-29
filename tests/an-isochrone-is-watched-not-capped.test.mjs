/** THE ISOCHRONE'S LIMITS REMOVED, AND A LONG ONE WATCHED (0.238 item 13, 2026-12-29; the practitioner: "Yes"). Its 10
 *  sites and its 45 s for the whole run were chosen; with the corridor widened in the kernel a site is 0.09 s in
 *  Chromium over 40,000 junctions, flat in the count. Both failed first on 0.10.3. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[`src/${entry}`],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const cm=await bundle('catchments.ts'),ex=await bundle('catchment-executor.ts');
const at=(x,y)=>[29.2+x/111320,-1.68+y/110574];
const nodes=[],edges=[];
for(let r=0;r<6;r++)for(let c=0;c<6;c++){nodes.push({id:`n${r}_${c}`,coordinates:at(c*80,r*80)});
  if(c)edges.push({from:`n${r}_${c-1}`,to:`n${r}_${c}`,lengthM:80},{from:`n${r}_${c}`,to:`n${r}_${c-1}`,lengthM:80});
  if(r)edges.push({from:`n${r-1}_${c}`,to:`n${r}_${c}`,lengthM:80},{from:`n${r}_${c}`,to:`n${r-1}_${c}`,lengthM:80});}
const network={source:'grid',travelMode:'walking',nodes,edges};
const sites=n=>({type:'FeatureCollection',features:Array.from({length:n},(_,i)=>({type:'Feature',id:'s'+i,properties:{name:'Site '+i},
  geometry:{type:'Point',coordinates:at(40+(i%5)*80,40+Math.floor(i/5)*80)}}))});
const params={label:'walk',zone:35,hemisphere:'south',minutes:2,speedMPerMin:75,bufferM:10,maxSnapM:100,direction:'outbound'};

test('an isochrone takes more than ten sites',()=>{
  const out=cm.isochrone(sites(11),network,params);
  assert.equal(out.features.length,11);
});

test('a run past 45 seconds is not cut off, and says how far it has got',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  // A worker that has loaded, reports two of three sites, and is still at work a minute later.
  let worker;
  globalThis.Worker=class{constructor(){worker=this;this.terminated=false;}
    postMessage(){queueMicrotask(()=>{this.onmessage({data:{loaded:true}});this.onmessage({data:{alive:true,done:2,total:3}});});}
    terminate(){this.terminated=true;}};
  try{
    const seen=[];let settled='';
    const run=ex.computeIsochrone(sites(3),network,params,undefined,(d,n)=>seen.push(`${d}/${n}`));
    run.then(()=>settled='resolved',e=>settled='rejected: '+e.message);
    await new Promise(r=>setImmediate(r));
    t.mock.timers.tick(60_000);
    await new Promise(r=>setImmediate(r));
    assert.equal(settled,'','still running after a minute');
    assert.equal(worker.terminated,false);
    assert.deepEqual(seen,['2/3']);
    worker.onmessage({data:{value:{type:'FeatureCollection',features:[]}}});
    await run;
  }finally{delete globalThis.Worker;}
});

test('a stopped run ends its worker',async()=>{
  let worker;
  globalThis.Worker=class{constructor(){worker=this;}postMessage(){queueMicrotask(()=>this.onmessage({data:{loaded:true}}));}terminate(){this.terminated=true;}};
  try{
    const stop=new AbortController();
    const run=ex.computeIsochrone(sites(3),network,params,stop.signal);
    await new Promise(r=>setImmediate(r));
    stop.abort();
    await assert.rejects(run,/No longer wanted/);
    assert.equal(worker.terminated,true);
  }finally{delete globalThis.Worker;}
});
