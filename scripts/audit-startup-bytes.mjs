// WHAT LOADS WHEN THE PAGE OPENS (docs/audits/which-steps-follow-an-input.md): the application built as build.mjs builds it,
// into a temporary folder, then app.js and the chunks it imports statically, by source module.
// node scripts/audit-startup-bytes.mjs [startup.json]
import {build} from 'esbuild';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
const src=readFileSync('build.mjs','utf8');
const entries=JSON.parse(src.match(/const entries=(\[[^\]]*\])/)[1].replaceAll("'",'"'));
const out=mkdtempSync(join(tmpdir(),'fieldwork-startup-'));
const r=await build({entryPoints:entries.map(n=>'src/'+n+(n==='canvas'?'.tsx':'.ts')),bundle:true,splitting:true,format:'esm',outdir:out,entryNames:'[name]',chunkNames:'chunks/[name]-[hash]',minify:true,metafile:true,loader:{'.png':'dataurl'},define:{'process.env.NODE_ENV':'"production"'},legalComments:'none',logLevel:'error'});
const outs=r.metafile.outputs,key=p=>Object.keys(outs).find(k=>k.endsWith(p));
const eager=new Set(),lazy=new Set();
const walk=(k,set,kinds)=>{if(set.has(k))return;set.add(k);for(const i of outs[k].imports)if(kinds.includes(i.kind)&&outs[i.path])walk(i.path,set,kinds);};
walk(key('/app.js'),eager,['import-statement']);
walk(key('/app.js'),lazy,['import-statement','dynamic-import']);
const by={};let eagerBytes=0;
for(const k of eager){eagerBytes+=outs[k].bytes;for(const [m,v] of Object.entries(outs[k].inputs))by[m]=(by[m]??0)+v.bytesInOutput;}
let lazyBytes=0;for(const k of lazy)if(!eager.has(k))lazyBytes+=outs[k].bytes;
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({eagerBytes,eagerFiles:eager.size,lazyBytes,lazyFiles:lazy.size-eager.size,by},null,1));
console.log('at startup',(eagerBytes/1e6).toFixed(2),'MB in',eager.size,'files; loaded on use',(lazyBytes/1e6).toFixed(2),'MB in',lazy.size-eager.size);
import {rmSync} from 'node:fs';
rmSync(out,{recursive:true,force:true});
