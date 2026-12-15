/** THE FOCUS INSET ON A STORY MAP'S LIVE MAP (the practitioner, 2026-12-14: "That sea level story map needs a zoom inset
 *  of Manila and its tide gauge and facilities. That inset is an art piece in the science. It's not just about showing
 *  a map but answering why"). The static figure composed it (map-inset.ts) and the story map drew the whole extent
 *  alone, Manila's 75 hospitals a blot in one corner. Drawn the figure's way: a ring on the map round the part, the part
 *  enlarged in a circular frame in a corner, the two joined along their outer tangents, the part's name and its scale bar
 *  beside the frame on the side away from the lines. The frame is a second map of the same layers, fitted to the part and still. */
import L from 'leaflet';
import {outerTangents,niceMetres,focusBox,FOCUS_LIMIT,type InsetSettings,type Corner} from './map-inset.js';

type Box=[number,number,number,number];
export interface StoryInset {settings:InsetSettings; name?:string}

const metresLabel=(m:number)=>m>=1000?`${(m/1000).toLocaleString('en')} km`:`${m.toLocaleString('en')} m`;

/** Draws the inset over `host`, beside `map`; `mountPart` mounts the same layers in the element it is given and hands
 *  back its map. Returns what removes it. */
export function mountStoryInset(host:HTMLElement,map:L.Map,inset:StoryInset,mountPart:(el:HTMLElement,onMap:(m:L.Map)=>void)=>(()=>void)|void):()=>void{
  const {settings}=inset;
  const box=focusBox(settings.box as Box) as Box;
  let corner:Corner=settings.corner??'se';
  const layer=document.createElement('div');layer.className='story-inset';layer.dataset.storyInset=corner;
  const lines=document.createElementNS('http://www.w3.org/2000/svg','svg');lines.classList.add('story-inset-lines');lines.setAttribute('aria-hidden','true');
  const block=document.createElement('div');block.className=`story-inset-block story-inset-${corner}`;
  const name=document.createElement('div');name.className='story-inset-name';name.dataset.insetName='';
  if(inset.name?.trim())name.textContent=inset.name.trim();else name.hidden=true;
  const frame=document.createElement('div');frame.className='story-inset-frame';frame.dataset.insetFrame='';
  frame.setAttribute('role','img');frame.setAttribute('aria-label',`${inset.name?.trim()||'The part'} enlarged`);
  const bar=document.createElement('div');bar.className='story-inset-scale';bar.dataset.insetScale='';
  block.append(name,frame,bar);layer.append(lines,block);host.append(layer);
  let part:L.Map|undefined;
  const bounds=L.latLngBounds([box[1],box[0]],[box[3],box[2]]);
  /** THE FRAME'S SIZE, as the figure's, before the part is mounted in it (a map mounted with no size has nowhere to fit): a third or half of the map's width, held to FOCUS_LIMIT of its shorter side. */
  const size=()=>{const w=host.clientWidth,h=host.clientHeight;
    const d=Math.round(Math.min(w*(settings.size==='half'?0.5:1/3),FOCUS_LIMIT*Math.min(w,h)));
    block.style.width=`${d}px`;frame.style.width=frame.style.height=`${d}px`;};
  size();
  // A PICTURE HOLDS NOTHING TO OPERATE (PR #59's re-review, 2026-12-15): the frame is role img, and the map mounted in it,
  // its markers among them, was reached by Tab (WCAG 4.1.2). Mounted inert: still drawn, never focused nor read twice.
  const inner=document.createElement('div');inner.className='story-inset-part';inner.inert=true;frame.append(inner);
  const disposePart=mountPart(inner,m=>{part=m;});
  const still=(m:L.Map)=>{for(const h of [m.dragging,m.touchZoom,m.doubleClickZoom,m.scrollWheelZoom,m.boxZoom,m.keyboard])h?.disable();
    m.zoomControl?.remove();m.attributionControl?.remove();};
  /** THE CORNER, where none was chosen: the one covering neither the ring nor the map's own controls, nearest the ring,
   *  as the figure places its frame clear of what it draws. */
  const place=()=>{
    if(!settings.corner){
      const r=host.getBoundingClientRect(),w=block.offsetWidth,h=block.offsetHeight,pad=12;
      const sw=map.latLngToContainerPoint(L.latLng(box[1],box[0])),ne=map.latLngToContainerPoint(L.latLng(box[3],box[2]));
      const ring={x:(sw.x+ne.x)/2,y:(sw.y+ne.y)/2,r:Math.max(Math.abs(ne.x-sw.x),Math.abs(sw.y-ne.y))/2};
      const controls=[...host.querySelectorAll<HTMLElement>('.leaflet-control')].map(c=>{const b=c.getBoundingClientRect();
        return {x:b.left-r.left,y:b.top-r.top,w:b.width,h:b.height};});
      const overlap=(a:{x:number;y:number;w:number;h:number},b:typeof a)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
      let best=Infinity;
      for(const c of ['ne','nw','se','sw'] as Corner[]){
        const f={x:c.endsWith('e')?r.width-pad-w:pad,y:c.startsWith('n')?pad:r.height-pad-h,w,h};
        const near=Math.hypot(Math.max(f.x-ring.x,0,ring.x-f.x-f.w),Math.max(f.y-ring.y,0,ring.y-f.y-f.h));
        const cost=(near<ring.r?1e9:0)+controls.reduce((t,k)=>t+overlap(f,k),0)*10+near;
        if(cost<best){best=cost;corner=c;}}
    }
    block.className=`story-inset-block story-inset-${corner}`;layer.dataset.storyInset=corner;};
  const fitPart=()=>{if(!part)return;part.invalidateSize();part.fitBounds(bounds,{padding:[0,0],animate:false});};
  /** The ring, the tangents and the scale, from where the map and the frame stand now. */
  const draw=()=>{
    const r=host.getBoundingClientRect(),f=frame.getBoundingClientRect();
    lines.setAttribute('width',String(r.width));lines.setAttribute('height',String(r.height));lines.setAttribute('viewBox',`0 0 ${r.width} ${r.height}`);
    const sw=map.latLngToContainerPoint(L.latLng(box[1],box[0])),ne=map.latLngToContainerPoint(L.latLng(box[3],box[2]));
    const mapBox=map.getContainer().getBoundingClientRect(),ox=mapBox.left-r.left,oy=mapBox.top-r.top;
    const ring={x:ox+(sw.x+ne.x)/2,y:oy+(sw.y+ne.y)/2,r:Math.max(Math.min(Math.abs(ne.x-sw.x),Math.abs(sw.y-ne.y))/2,9)};
    const big={x:f.left-r.left+f.width/2,y:f.top-r.top+f.height/2,r:f.width/2};
    // A RING AS LARGE AS THE FRAME, or off the map, enlarges nothing: the lines are left out, the frame kept.
    const shown=ring.r<big.r*0.9&&ring.x>ox&&ring.y>oy&&ring.x<ox+mapBox.width&&ring.y<oy+mapBox.height;
    lines.innerHTML=shown?`<circle data-inset-box cx="${ring.x}" cy="${ring.y}" r="${ring.r}" fill="none" stroke="#1f2a24" stroke-width="2"/>`
      +outerTangents(ring,big).map(([x1,y1,x2,y2])=>`<line data-inset-line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f2a24" stroke-width="1.5"/>`).join(''):'';
    if(part){const c=part.getCenter(),mpp=40075016.686*Math.cos(c.lat*Math.PI/180)/(256*2**part.getZoom());
      const metres=niceMetres(mpp*f.width/4),length=metres/mpp;
      bar.innerHTML=`<span class="story-inset-scale-label">${metresLabel(metres)}</span><span class="story-inset-scale-bar" style="width:${Math.round(length)}px"></span>`;}
  };
  // REMOVED IS REMOVED: the first frame is cancelled with the rest, and nothing queued draws on a map already gone
  // (PR #59's review, 2026-12-15: removed in the frame it was made, it threw).
  let raf=0,gone=false;const later=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(!gone)draw();});};
  const ready=()=>{if(gone)return;if(part)still(part);size();place();fitPart();draw();};
  const first=requestAnimationFrame(ready);
  map.on('move zoom resize viewreset',later);
  const settled=()=>{place();later();};map.on('moveend',settled);
  const resized=new ResizeObserver(()=>{size();place();fitPart();later();});resized.observe(host);
  return ()=>{gone=true;map.off('move zoom resize viewreset',later);map.off('moveend',settled);resized.disconnect();cancelAnimationFrame(first);cancelAnimationFrame(raf);disposePart?.();layer.remove();};
}
