import test from 'node:test';
import assert from 'node:assert/strict';
import * as read from '../build/satellite-read.js';

/** A SATELLITE READ COUNTS EVERY REQUEST (the independent review of 2026-12-02, worker-12). Its cost came from the
 *  browser's resource timings, whose buffer holds 250 entries by default; a read past 250 range requests was reported as
 *  250, and its bytes short. The read is synchronous, so the buffer cannot be emptied while it runs. */
const browserTimings=()=>{
  let size=250;const entries=[];
  return {
    setResourceTimingBufferSize:n=>{size=n;},
    clearResourceTimings:()=>{entries.length=0;},
    getEntriesByType:type=>type==='resource'?[...entries]:[],
    request:(name,bytes)=>{if(entries.length<size)entries.push({name,encodedBodySize:bytes,transferSize:bytes});},
  };
};

test('600 range requests are counted as 600, and their bytes',()=>{
  assert.equal(typeof read.keepEveryTiming,'function','nothing raises the buffer past 250');
  const perf=browserTimings();
  read.keepEveryTiming(perf);
  for(let i=0;i<600;i++)perf.request('https://data.test/s5p.nc?part='+i,1000);
  perf.request('https://elsewhere.test/other',5);
  assert.deepEqual(read.readCost(perf,'https://data.test/s5p.nc?sig=x'),{requests:600,bytes:600000});
});

test('one file\'s cost is not counted again in the next',()=>{
  const perf=browserTimings();read.keepEveryTiming(perf);
  perf.request('https://data.test/a.nc',10);
  assert.deepEqual(read.readCost(perf,'https://data.test/a.nc'),{requests:1,bytes:10});
  perf.request('https://data.test/a.nc',10);
  assert.deepEqual(read.readCost(perf,'https://data.test/a.nc'),{requests:1,bytes:10});
});
