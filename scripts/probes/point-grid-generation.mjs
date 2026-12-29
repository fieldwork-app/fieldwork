// Usage: node scripts/probes/point-grid-generation.mjs 1000,250
// Point grid's 10,000 cells, pushed in the browser (0.237 item 34; the practitioner: "For 2 measure").
// Uncapped copies of gridPoints over real boundaries, as written (one kernel call per cell) and batched.
import {readFileSync,readdirSync} from 'node:fs';
const ROOT=new URL('../../',import.meta.url).pathname,B=new URL('../../../boundaries/',import.meta.url).pathname;
const {chromium}=await import(ROOT+'node_modules/playwright/index.mjs');
// The built file that holds a message: chunk names change with every build.
const chunkWith=text=>readdirSync(ROOT+'build/chunks').filter(f=>f.endsWith('.js')).find(f=>readFileSync(ROOT+'build/chunks/'+f,'utf8').includes(text));

const cases=[['Rwamagana district','RWA/ADM2','Rwamagana'],['Western Province, Rwanda','RWA/ADM1','Western Province'],
  ['Sierra Leone','SLE/ADM0','Republic of Sierra Leone'],['Upper Uele, DRC','COD/ADM1','Upper Uele']];
const load=(dir,name)=>{const rows=readFileSync(B+dir+'/units.csv','utf8').trim().split('\n').map(l=>l.split(','));
  const h=rows[0],r=rows.find(x=>x[h.indexOf('shapeName')]===name);const part=r[h.indexOf('part')];
  const g=JSON.parse(readFileSync(`${B}${dir}/parts/${part}`,'utf8'));
  const f=g.type==='FeatureCollection'?g.features.find(x=>x.properties.shapeName===name)??g.features[0]:g.type==='Feature'?g:{geometry:g};
  return {geometry:f.geometry,km2:+r[h.indexOf('area_km2')],vertices:+r[h.indexOf('vertices')]};};
const spacings=(process.argv[2]??'1000,250').split(',').map(Number);
const browser=await chromium.launch({args:['--enable-precise-memory-info']});
const page=await browser.newPage();
await page.goto((process.env.BASE||'http://127.0.0.1:4198')+'/');
await page.waitForSelector('html[data-ready]',{timeout:120000});
for(const [label,dir,name] of cases){
  const {geometry,km2,vertices}=load(dir,name);
  for(const spacing of spacings){
    for(const mode of ['batched','as written']){
      const r=await page.evaluate(async ({geometry,spacing,mode})=>{
        const {pointRelation,pointRelations}=await import('/build/spatial-predicates.js');
        const {metresEast,metresNorth}=await import('/build/earth.js');
        const pts=geometry.type==='MultiPolygon'?geometry.coordinates.flat(2):geometry.coordinates.flat();
        let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const [x,y] of pts){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
        const dy=spacing/metresNorth((y0+y1)/2),dx=spacing/metresEast((y0+y1)/2);
        const cells=Math.ceil((x1-x0)/dx)*Math.ceil((y1-y0)/dy);
        if(mode==='as written'&&cells>400000)return {cells,skipped:true};
        const heap0=performance.memory.usedJSHeapSize,t0=performance.now();
        const out=[];
        if(mode==='batched'){
          const cand=[];for(let y=y0+dy/2;y<y1;y+=dy)for(let x=x0+dx/2;x<x1;x+=dx)cand.push([x,y]);
          const rel=pointRelations(cand,geometry);
          cand.forEach((p,i)=>{if(rel[i]!=='Outside')out.push({id:`sample-${out.length+1}`,name:`Sample ${out.length+1}`,coordinates:p});});
        }else{
          for(let y=y0+dy/2;y<y1;y+=dy)for(let x=x0+dx/2;x<x1;x+=dx){
            if(pointRelation([x,y],geometry)==='Outside')continue;
            out.push({id:`sample-${out.length+1}`,name:`Sample ${out.length+1}`,coordinates:[x,y]});}
        }
        const ms=performance.now()-t0,heap=performance.memory.usedJSHeapSize-heap0;
        return {cells,points:out.length,ms:Math.round(ms),heapMB:+(heap/1e6).toFixed(1)};
      },{geometry,spacing,mode});
      console.log(JSON.stringify({label,km2,vertices,spacing,mode,...r}));
    }
  }
}
await browser.close();
