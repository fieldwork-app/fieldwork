#!/usr/bin/env node
/** THE GATE'S CHECKS, RUN AT ONCE (the practitioner, 2026-12-03: "How can we make the gate more efficient?", then "Yes to
 *  1-3"; the gating audit). The validators and unit tests read the tree and write nothing in check mode, so none waits
 *  for another: each is started as a processor is free, the slowest first, and the gate waits for the slowest alone.
 *  Measured 2026-12-04 on the 14-core machine: 139 s one after another; see the gating audit for the run at once.
 *
 *  node scripts/run-checks.mjs <npm script> [<npm script> ...]
 *
 *  Each is run as package.json spells it, without npm's own start-up. Each one's output is kept and shown when it
 *  fails, whole; a pass is one line with its time. Every check runs to its end, so one failure does not hide another;
 *  the exit is 1 if any failed. */
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {delimiter,join} from 'node:path';

const root=new URL('..',import.meta.url).pathname;
const scripts=JSON.parse(readFileSync(join(root,'package.json'),'utf8')).scripts;
const names=process.argv.slice(2);
if(!names.length)throw new Error('Name the package.json scripts to run.');
for(const name of names)if(!scripts[name])throw new Error(`package.json has no script "${name}".`);
const env={...process.env,PATH:[join(root,'node_modules','.bin'),process.env.PATH].join(delimiter)};
const free=Math.max(1,availableParallelism());

const started=Date.now(),failed=[];let next=0,running=0,total=0;
const seconds=ms=>`${(ms/1000).toFixed(1)} s`;
await new Promise(done=>{
  const start=()=>{
    while(running<free&&next<names.length){
      const name=names[next++],t=Date.now(),output=[];running++;
      const child=spawn('sh',['-c',scripts[name]],{cwd:root,env});
      child.stdout.on('data',d=>output.push(d));child.stderr.on('data',d=>output.push(d));
      child.on('close',code=>{
        running--;total+=Date.now()-t;
        if(code===0)console.log(`  ok    ${seconds(Date.now()-t).padStart(7)}  ${name}`);
        else{failed.push(name);console.log(`  FAIL  ${seconds(Date.now()-t).padStart(7)}  ${name}\n${Buffer.concat(output).toString()}`);}
        if(next<names.length)start();else if(!running)done();
      });
    }
  };
  start();
});
console.log(`${names.length} checks in ${seconds(Date.now()-started)} (${seconds(total)} one after another), ${free} at once`
  +(failed.length?`; failed: ${failed.join(', ')}`:''));
process.exitCode=failed.length?1:0;
