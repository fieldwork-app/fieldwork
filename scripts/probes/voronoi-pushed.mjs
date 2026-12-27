// Usage: node scripts/probes/voronoi-pushed.mjs
// Voronoi catchments' 50 km and 100 sites, pushed in the browser (0.237 item 34). Both raised in the code the page
// loads; the tree untouched. Timed over extents to 1,200 km (the UTM guard's reach) and sites to 2,000.
import {readFileSync,readdirSync} from 'node:fs';
const ROOT=new URL('../../',import.meta.url).pathname,B=new URL('../../../boundaries/',import.meta.url).pathname;
const {chromium}=await import(ROOT+'node_modules/playwright/index.mjs');
// The built file that holds a message: chunk names change with every build.
const chunkWith=text=>readdirSync(ROOT+'build/chunks').filter(f=>f.endsWith('.js')).find(f=>readFileSync(ROOT+'build/chunks/'+f,'utf8').includes(text));
const browser=await chromium.launch({args:['--enable-precise-memory-info']});
const context=await browser.newContext({serviceWorkers:'block'});
await context.addInitScript(()=>{try{localStorage.setItem('fieldwork-seen-version-v1','0.237.0');}catch{}});
await context.route(`**/build/chunks/${chunkWith('reporting extent must be under 50 km across')}`,async route=>{const res=await route.fetch();
  route.fulfill({response:res,body:(await res.text()).replace('>5e4)throw','>5e12)throw').replace('function ue(e,t=100)','function ue(e,t=1e9)')});});
const page=await context.newPage();
await page.goto((process.env.BASE||'http://127.0.0.1:4198')+'/?example=blank');await page.waitForSelector('html[data-ready]',{timeout:120000});
for(const km of [50,200,600,1200])for(const n of [100,500,2000,5000,10000]){
  const r=await page.evaluate(async({km,n})=>{
    const {voronoi}=await import('/build/catchments.js');
    let s=7;const rnd=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
    const lat0=3.5,lon0=27,dlat=km/111,dlon=km/(111.32*Math.cos(lat0*Math.PI/180));
    const area={type:'Polygon',coordinates:[[[lon0-dlon/2,lat0-dlat/2],[lon0+dlon/2,lat0-dlat/2],[lon0+dlon/2,lat0+dlat/2],[lon0-dlon/2,lat0+dlat/2],[lon0-dlon/2,lat0-dlat/2]]]};
    const features=Array.from({length:n},(_,i)=>({type:'Feature',id:`s${i}`,properties:{name:`s${i}`},
      geometry:{type:'Point',coordinates:[lon0+(rnd()-.5)*dlon,lat0+(rnd()-.5)*dlat]}}));
    const t=performance.now();let out,err;
    try{out=voronoi({type:'FeatureCollection',features},area,35,'north');}catch(e){err=String(e.message).slice(0,160);}
    return {ms:Math.round(performance.now()-t),cells:out?.features.length,err};
  },{km,n});
  console.log(JSON.stringify({km,sites:n,...r}));
}
await browser.close();
