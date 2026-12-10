import L from 'leaflet';
import {mountCatchmentMap,type MapLayers} from './catchment-map.js';
import type {BasemapChoice} from './basemaps.js';
import type {Escape,PointCollection} from './types.js';
import {STORY_ICONS,STORY_ICON_WORDS,columnValues,iconForWord,iconSvg,legsInOrder,lineColumns,playMilliseconds,pointAlong,
  storyDateSaid,type StoryIcon,type StoryJourney,type StoryLeg,type StoryMark} from './story-map.js';

/** A STORY MAP, DRAWN (experiment 251): the narrative scrolls on the left, one section per marked step, and the map on
 *  the right moves to each section's view and plays the legs that section tells, an icon moving along each leg's own
 *  line. Under reduced motion each leg is drawn whole with its icon at its end, and nothing moves. */

/** THE MAP A SECTION SHOWS: a Map step's layers from the run kept for the write-up, by the Map's id. */
export interface StoryMapOf {key:string; layers:MapLayers; context?:PointCollection; basemap:BasemapChoice}
export interface StorySection {
  mark:StoryMark;
  heading:string;
  /** The note's text as HTML, or nothing where none is written yet. */
  html:string;
  /** A figure that is not a map (a chart, a table), drawn in the narrative. */
  figure?:string;
  map?:StoryMapOf;
  /** The lines the section's step draws, from which its legs are taken. */
  lines:{properties?:Record<string,unknown>|null;geometry?:{type:string;coordinates:unknown}|null}[];
  /** The section's map as a static figure, for print: a moving map does not print. */
  print?:string;
  /** Where to fit the view, longitude and latitude, when no view is kept. */
  focus:[number,number][];
}
export interface StoryInput {
  title:string;
  byline:string;
  sections:StorySection[];
  journey?:StoryJourney;
  esc:Escape;
  /** Absent for a project this device cannot write to: a shipped example is shown, not changed. */
  write?:{move:(id:string,by:-1|1)=>void; useView:(id:string,view:{lat:number;lng:number;zoom:number})=>void;
    journey:(journey:StoryJourney|undefined)=>void};
}

const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountStoryMap(host:HTMLElement,input:StoryInput):()=>void{
  const {esc,sections}=input;
  const dated=sections.filter(s=>s.mark.date).sort((a,b)=>a.mark.date!.localeCompare(b.mark.date!));
  const tools=(s:StorySection,i:number)=>input.write?`<div class="story-tools" role="group" aria-label="Arrange this section">`
    +`<button type="button" class="text-button" data-story-move="-1"${i===0?' disabled':''}>Move up</button>`
    +`<button type="button" class="text-button" data-story-move="1"${i===sections.length-1?' disabled':''}>Move down</button>`
    +`<button type="button" class="button small" data-story-view aria-pressed="${!!s.mark.view}">Use this view</button></div>`:'';
  host.innerHTML=`<div class="story-map" data-story-map>`
    +`<a class="story-skip" href="#story-stage">Skip to the map</a>`
    +`<div class="story-narrative" data-story-narrative><header class="story-head"><p class="story-kicker">Story map</p>`
    +`<h1>${esc(input.title)}</h1>${input.byline?`<p class="story-byline">${esc(input.byline)}</p>`:''}`
    +(input.write?`<p><button type="button" class="button primary small" data-story-configure>Configure…</button></p>`:'')
    +(sections.length?'':`<p class="story-empty">No step is marked for the story map yet. Mark a step with <strong>In the story map</strong> in its Inspector.</p>`)
    +`</header>`
    +sections.map((s,i)=>`<section class="story-section" data-story-section="${esc(s.mark.id)}" tabindex="0" aria-labelledby="story-h-${i}">`
      +(s.mark.date?`<p class="story-date">${esc(storyDateSaid(s.mark.date,s.mark.dateEnd))}</p>`:'')
      +`<h2 id="story-h-${i}">${esc(s.heading)}</h2>`
      +(s.html?`<div class="story-text">${s.html}</div>`:`<p class="story-unwritten">No story note is written for this section yet.</p>`)
      +(s.figure?`<figure class="story-figure">${s.figure}</figure>`:'')
      // PRINTED WHERE THE MAP CHANGES: a static figure is the whole map, so the sections after it that show the same map
      // would print it again, unchanged.
      +(s.print&&s.map&&sections.slice(0,i).reverse().find(p=>p.map)?.map?.key!==s.map.key?`<figure class="story-print" aria-hidden="true">${s.print}</figure>`:'')+tools(s,i)+`</section>`).join('')
    +`<div class="story-end" aria-hidden="true"></div></div>`
    +`<div class="story-stage" id="story-stage" tabindex="-1" aria-label="Map"><div class="story-map-host" data-story-map-host></div>`
    +(dated.length?`<div class="story-strip" role="group" aria-label="Sections by date">${dated.map(s=>
      `<button type="button" class="story-day" data-story-go="${esc(s.mark.id)}">${esc(storyDateSaid(s.mark.date,s.mark.dateEnd))}`
        +`<span>${esc(s.heading)}</span></button>`).join('')}</div>`:'')
    +`<p class="story-status" role="status" data-story-status></p></div></div>`;
  const narrative=host.querySelector<HTMLElement>('[data-story-narrative]')!;
  const mapHost=host.querySelector<HTMLElement>('[data-story-map-host]')!;
  const status=host.querySelector<HTMLElement>('[data-story-status]')!;
  let map:L.Map|undefined,shownKey:string|undefined,dispose:(()=>void)|undefined,played:L.LayerGroup|undefined;
  let active=-1,playing=0;
  const mount=(of:StoryMapOf)=>{
    if(shownKey===of.key&&map)return;
    dispose?.();mapHost.innerHTML='';map=undefined;
    const inner=document.createElement('div');inner.className='story-map-inner';mapHost.append(inner);
    dispose=mountCatchmentMap(inner,of.layers.polygons?{...of.layers,polygons:of.layers.polygons}:of.layers,of.context,esc,of.basemap,
      undefined,`story:${of.key}`,undefined,undefined,undefined,{onMap:m=>{map=m;}});
    shownKey=of.key;
    played=map?L.layerGroup().addTo(map):undefined;
  };
  /** The view: kept with Use this view, else fitted to the section's layers. */
  const view=(s:StorySection,then:()=>void)=>{
    if(!map){then();return;}
    const m=map,quiet=still();
    let done=false;const go=()=>{if(done)return;done=true;then();};
    m.once('moveend',()=>setTimeout(go,quiet?0:120));setTimeout(go,quiet?60:1600);
    if(s.mark.view){const at=L.latLng(s.mark.view.lat,s.mark.view.lng);
      if(quiet)m.setView(at,s.mark.view.zoom,{animate:false});else m.flyTo(at,s.mark.view.zoom,{duration:.9});return;}
    if(s.focus.length){const b=L.latLngBounds(s.focus.map(([x,y])=>L.latLng(y,x)));
      if(quiet)m.fitBounds(b,{padding:[32,32],animate:false});else m.flyToBounds(b,{padding:[32,32],duration:.9});return;}
    go();
  };
  const iconOf=(leg:StoryLeg):StoryIcon=>input.journey?.icons[leg.mode]??iconForWord(leg.mode);
  /** ONE LEG: the line drawn behind the icon as it moves, or whole at once under reduced motion. */
  const playLeg=(leg:StoryLeg,ticket:number):Promise<void>=>new Promise(resolve=>{
    if(!map||!played){resolve();return;}
    const m=map,group=played,icon=iconOf(leg);
    const latlngs=leg.path.map(([x,y])=>L.latLng(y,x));
    const line=L.polyline([latlngs[0]!],{color:'#1a1a1a',weight:4,opacity:.9,dashArray:icon==='plane'||icon==='boat'?'8 8':undefined}).addTo(group);
    const marker=L.marker(latlngs[0]!,{icon:L.divIcon({className:'story-icon',html:iconSvg(icon),iconSize:[28,28],iconAnchor:[14,14]}),
      keyboard:false,interactive:false}).addTo(group);
    const el=()=>marker.getElement();
    const at=(ll:L.LatLng)=>{marker.setLatLng(ll);const e=el();if(e){e.dataset.storyIcon=icon;e.dataset.storyLeg=leg.order;
      e.dataset.at=`${ll.lng.toFixed(6)},${ll.lat.toFixed(6)}`;}};
    const finish=()=>{line.setLatLngs(latlngs);at(latlngs[latlngs.length-1]!);
      const e=el();if(e)e.dataset.storyDone='true';resolve();};
    at(latlngs[0]!);
    if(still()){finish();return;}
    const zoom=m.getZoom(),px=latlngs.map(ll=>{const p=m.project(ll,zoom);return [p.x,p.y] as [number,number];});
    const length=px.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-px[i]![0],p[1]-px[i]![1]),0);
    const ms=playMilliseconds(length),start=performance.now();
    const frame=(now:number)=>{
      if(ticket!==playing){finish();return;}
      const t=Math.min(1,(now-start)/ms);
      if(t>=1){finish();return;}
      const {at:p,behind}=pointAlong(px,t);
      line.setLatLngs(behind.map(q=>m.unproject(L.point(q[0],q[1]),zoom)));
      at(m.unproject(L.point(p[0],p[1]),zoom));
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  const legsOf=(s:StorySection)=>input.journey?legsInOrder(s.lines,input.journey,s.mark.legs):[];
  const activate=(i:number)=>{
    if(i===active||i<0||i>=sections.length)return;
    active=i;const s=sections[i]!;const ticket=++playing;
    for(const [j,el] of host.querySelectorAll<HTMLElement>('[data-story-section]').entries())el.classList.toggle('active',j===i);
    for(const b of host.querySelectorAll<HTMLElement>('[data-story-go]'))b.setAttribute('aria-current',String(b.dataset.storyGo===s.mark.id));
    host.querySelector<HTMLElement>('[data-story-map]')!.dataset.storyActive=s.mark.id;
    if(s.map)mount(s.map);
    played?.clearLayers();
    const legs=legsOf(s);
    status.textContent=legs.length?`${s.heading}: ${legs.map(l=>`${l.name||l.order}${l.mode?`, ${l.mode}`:''}`).join('; ')}.`:s.heading;
    view(s,async()=>{
      for(const leg of legs){if(ticket!==playing)return;await playLeg(leg,ticket);}
      if(ticket===playing)mapHost.dataset.storyPlayed=s.mark.id;
    });
  };
  // THE SECTION AT THE MIDDLE OF THE NARRATIVE IS THE ONE SHOWN, as it scrolls and as Tab reaches it.
  const sectionEls=[...host.querySelectorAll<HTMLElement>('[data-story-section]')];
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    const seen=entries.filter(e=>e.isIntersecting).map(e=>sectionEls.indexOf(e.target as HTMLElement)).filter(i=>i>=0);
    if(seen.length)activate(Math.min(...seen));
  },{root:narrative,rootMargin:'-45% 0px -45% 0px'}):undefined;
  for(const el of sectionEls)observer?.observe(el);
  host.addEventListener('focusin',event=>{const el=(event.target as HTMLElement).closest<HTMLElement>('[data-story-section]');
    if(el)activate(sectionEls.indexOf(el));});
  host.addEventListener('click',event=>{
    const target=event.target as HTMLElement;
    const go=target.closest<HTMLElement>('[data-story-go]')?.dataset.storyGo;
    if(go){const el=sectionEls.find(e=>e.dataset.storySection===go);
      el?.scrollIntoView({behavior:still()?'auto':'smooth',block:'center'});if(el){el.focus({preventScroll:true});activate(sectionEls.indexOf(el));}return;}
    const id=target.closest<HTMLElement>('[data-story-section]')?.dataset.storySection;
    const move=target.closest<HTMLElement>('[data-story-move]')?.dataset.storyMove;
    if(id&&move&&input.write){input.write.move(id,Number(move) as -1|1);return;}
    if(id&&target.closest('[data-story-view]')&&input.write&&map){const c=map.getCenter();
      input.write.useView(id,{lat:+c.lat.toFixed(6),lng:+c.lng.toFixed(6),zoom:map.getZoom()});return;}
    if(target.closest('[data-story-configure]')&&input.write)configure();
  });
  /** CONFIGURE…: the column that orders the legs, the one that says how each was travelled, and an icon for each value. */
  const configure=()=>{
    const all=sections.flatMap(s=>s.lines),columns=lineColumns(all);
    const j=input.journey;
    const dialog=document.createElement('dialog');dialog.className='story-configure';dialog.setAttribute('aria-labelledby','story-configure-title');
    const options=(chosen:string|undefined)=>`<option value="">Choose a column</option>`
      +columns.map(c=>`<option value="${esc(c)}"${c===chosen?' selected':''}>${esc(c)}</option>`).join('');
    const icons=(mode:string)=>mode?columnValues(all,mode).map(v=>{const now=j?.mode===mode?j.icons[v]??iconForWord(v):iconForWord(v);
      return `<label class="story-icon-choice"><span>${esc(v)}</span><select data-story-icon-for="${esc(v)}">`
        +STORY_ICONS.map(i=>`<option value="${i}"${i===now?' selected':''}>${esc(STORY_ICON_WORDS[i])}</option>`).join('')+`</select></label>`;}).join(''):'';
    dialog.innerHTML=`<div class="dlg"><div class="dlg-head"><h3 id="story-configure-title">The journey</h3></div><div class="dlg-body">`
      +(columns.length?`<p>The marked steps draw ${all.length} line${all.length===1?'':'s'}. Choose which column puts the legs in order and which says how each was travelled.</p>`
        +`<label class="story-field">Order of the legs <select data-story-order>${options(j?.order)}</select></label>`
        +`<label class="story-field">How each leg was travelled <select data-story-mode>${options(j?.mode)}</select></label>`
        +`<div data-story-icons>${icons(j?.mode??'')}</div>`
        :`<p>The marked steps draw no lines, so there is no journey to play. Mark a step that measures distances, or a Map that draws them.</p>`)
      +`</div><div class="dlg-actions"><button type="button" class="button primary" data-story-save${columns.length?'':' disabled'}>Save</button>`
      +(j?`<button type="button" class="button" data-story-clear>Play nothing</button>`:'')
      +`<button type="button" class="button" data-story-cancel>Cancel</button></div></div>`;
    host.append(dialog);
    const modeSel=dialog.querySelector<HTMLSelectElement>('[data-story-mode]');
    modeSel?.addEventListener('change',()=>{dialog.querySelector('[data-story-icons]')!.innerHTML=icons(modeSel.value);});
    const close=()=>{dialog.close();dialog.remove();};
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.querySelector('[data-story-cancel]')!.addEventListener('click',close);
    dialog.querySelector('[data-story-clear]')?.addEventListener('click',()=>{close();input.write!.journey(undefined);});
    dialog.querySelector('[data-story-save]')!.addEventListener('click',()=>{
      const order=dialog.querySelector<HTMLSelectElement>('[data-story-order]')!.value,mode=modeSel!.value;
      if(!order){dialog.querySelector<HTMLSelectElement>('[data-story-order]')!.focus();return;}
      const chosen:Record<string,StoryIcon>={};
      for(const s of dialog.querySelectorAll<HTMLSelectElement>('[data-story-icon-for]'))chosen[s.dataset.storyIconFor!]=s.value as StoryIcon;
      close();input.write!.journey({order,mode,icons:chosen});
    });
    dialog.showModal();
  };
  // THE FIRST SECTION SHOWN AT ONCE, before anything is scrolled.
  if(sections.length)activate(0);
  return ()=>{playing++;observer?.disconnect();dispose?.();host.innerHTML='';};
}
