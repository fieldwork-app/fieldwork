/** MORAN'S I AGAINST CHANCE, DRAWN (the practitioner, 2026-12-10, of an ArcGIS report: "We should add this type of
 *  diagram for Moran's I in the Brazil dengue example"; asked, a bell curve with the shuffles named, beside its map).
 *  A bell curve of z, the bands at ±1.65, ±1.96 and ±2.58 shaded from the cluster map's colours, and the run's z
 *  marked; a z beyond the drawn scale is marked at its edge with its value. The curve is a normal approximation of the
 *  shuffles: p is counted from the shuffles themselves and is said beside it, never read off the curve. */
export interface MoranCurveInput {i:number;expected:number;z:number;p:number;shuffles:number}
/** The bands, from dispersed to clustered: where each starts in z, its colour, and what it says. */
export const MORAN_BANDS:readonly {from:number;to:number;colour:string;said:string}[]=[
  {from:-Infinity,to:-2.58,colour:'#2c7bb6',said:'Dispersed, p < 0.01'},
  {from:-2.58,to:-1.96,colour:'#74add1',said:'Dispersed, p < 0.05'},
  {from:-1.96,to:-1.65,colour:'#abd9e9',said:'Dispersed, p < 0.10'},
  {from:-1.65,to:1.65,colour:'#e6e6e6',said:'Not distinguishable from chance'},
  {from:1.65,to:1.96,colour:'#fdae61',said:'Clustered, p < 0.10'},
  {from:1.96,to:2.58,colour:'#f46d43',said:'Clustered, p < 0.05'},
  {from:2.58,to:Infinity,colour:'#d7191c',said:'Clustered, p < 0.01'}];
/** Which band a z falls in, by its size, so -1.96 and 1.96 fall in bands of the same strength; a z at a critical value
 *  is in the stronger band. No band for a z not computed: it is not "not distinguishable from chance" (PR #42 review). */
export const moranBand=(z:number)=>{
  if(Number.isNaN(z))return undefined;
  const a=Math.abs(z),step=a>=2.58?3:a>=1.96?2:a>=1.65?1:0;
  return MORAN_BANDS[step===0?3:z<0?3-step:3+step]!;};

export function moranCurveSvg(r:MoranCurveInput,esc:(s:unknown)=>string):string{
  const W=640,H=300,left=40,right=W-40,base=200,top=40,span=4;
  const x=(z:number)=>left+(Math.max(-span,Math.min(span,z))+span)/(2*span)*(right-left);
  const pdf=(z:number)=>Math.exp(-z*z/2);
  const y=(z:number)=>base-pdf(z)*(base-top);
  const path=(a:number,b:number)=>{const pts:string[]=[];const n=60;
    for(let k=0;k<=n;k++){const z=a+(b-a)*k/n;pts.push(`${x(z).toFixed(1)},${y(z).toFixed(1)}`);}
    return `M${x(a).toFixed(1)},${base} L${pts.join(' L')} L${x(b).toFixed(1)},${base} Z`;};
  const bands=MORAN_BANDS.map(b=>`<path d="${path(Math.max(-span,b.from),Math.min(span,b.to))}" fill="${b.colour}" stroke="#fff" stroke-width="1"/>`).join('');
  const outline=`<path d="${path(-span,span).replace(/ Z$/,'').replace(/^M[^L]+L/,'M')}" fill="none" stroke="#1a1a1a" stroke-width="1.5"/>`;
  const ticks=[-2.58,-1.96,-1.65,0,1.65,1.96,2.58].map(t=>`<line x1="${x(t)}" x2="${x(t)}" y1="${base}" y2="${base+6}" stroke="#1a1a1a"/>`
    +(Math.abs(t)===1.96||t===0?`<text x="${x(t)}" y="${base+22}" text-anchor="middle">${t}</text>`:'')).join('');
  const beyond=Math.abs(r.z)>span,at=x(r.z),band=moranBand(r.z);
  const fixed=(v:number,d:number)=>Number.isFinite(v)?v.toFixed(d):'not computed';
  const marker=Number.isFinite(r.z)?`<line x1="${at}" x2="${at}" y1="${top-8}" y2="${base}" stroke="#1a1a1a" stroke-width="2.5" stroke-dasharray="${beyond?'6 4':'none'}"/>`
    +`<text x="${at}" y="${top-14}" text-anchor="${r.z>span/2?'end':r.z<-span/2?'start':'middle'}" font-weight="600">z = ${fixed(r.z,2)}${beyond?(r.z>0?', beyond the scale →':' ← beyond the scale'):''}</text>`:'';
  const pSaid=!(r.shuffles>0)?'p not computed: no shuffles':`${r.p<=1/(r.shuffles+1)+1e-12?`p ≤ ${fixed(1/(r.shuffles+1),3)}`:`p = ${fixed(r.p,3)}`} from ${r.shuffles} shuffles`;
  const words=`Moran's I ${fixed(r.i,3)} (${fixed(r.expected,3)} expected with no pattern), z ${fixed(r.z,2)}: ${band?`${band.said.toLowerCase()} on the curve`:'not placed on the curve'}; ${pSaid}.`;
  return `<figure class="moran-curve"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(words)}" font-family="system-ui,sans-serif" font-size="15" fill="#1a1a1a">`
    +bands+outline+`<line x1="${left}" x2="${right}" y1="${base}" y2="${base}" stroke="#1a1a1a"/>`+ticks
    +`<text x="${x(-3.2)}" y="${base+44}" text-anchor="middle">Dispersed</text>`
    +`<text x="${x(0)}" y="${base+44}" text-anchor="middle">Not distinguishable from chance</text>`
    +`<text x="${x(3.2)}" y="${base+44}" text-anchor="middle">Clustered</text>`
    +`<text x="${(left+right)/2}" y="${base+70}" text-anchor="middle" fill="#3a3a3a">z, how far Moran's I is from the shuffles' mean, in their standard deviations</text>`
    +marker+`</svg>`
    +`<figcaption>${esc(words)} The curve is a normal approximation of the shuffles; p is counted from the shuffles themselves.</figcaption>`
    +`<ul class="moran-key">${MORAN_BANDS.map(b=>`<li><span style="background:${b.colour}"></span>${esc(b.said)}</li>`).join('')}</ul></figure>`;
}
