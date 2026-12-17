import L from 'leaflet';
import {mountCatchmentMap,type MapLayers} from './catchment-map.js';
import {mountStoryInset,type StoryInset} from './story-inset.js';
import type {BasemapChoice} from './basemaps.js';
import type {Escape,PointCollection} from './types.js';
import {groundAcross,iconForWord,iconSvg,legsInOrder,placeOf,playMilliseconds,pointAlong,
  storyDateSaid,type StoryIcon,type StoryJourney,type StoryLeg,type StoryMark} from './story-map.js';
import {toStoryMapJS,toTimelineJS,type StoryDoc} from './story-interchange.js';
import type {TileExtractSpec} from './tile-extract.js';

/** A STORY MAP, DRAWN (experiment 251): the narrative scrolls on the left, one chapter per marked step, and the map on
 *  the right moves to each chapter's view and plays the legs that chapter tells, an icon moving along each leg's own
 *  line. Under reduced motion each leg is drawn whole with its icon at its end, and nothing moves.
 *
 *  ITS PARTS (experiment 253; the practitioner, 2026-12-10: "I like your suggested parts", and yes to Explore): a cover
 *  (title, subtitle, byline), the introduction over the whole map, the chapters, the conclusion, Explore with every leg
 *  drawn and the map left to the reader, about the data and methods, and the sources and credits. A part is written in
 *  place, as a publication's are; one with nothing written is shown only where it can be written. A chapter is what 251
 *  called a section (the practitioner, 2026-12-10: "Yes chapter is the word"). */
/** The story map's written parts, by the key each is kept under. */
export const STORY_PARTS=[['role:storyIntroduction','Introduction'],['role:conclusion','Conclusion'],
  ['role:storyAbout','About the data and methods'],['role:storyCredits','Sources and credits']] as const;
/** THE KEYS A PART WAS KEPT UNDER BEFORE, read where the part's own key holds nothing: a publication's title and
 *  closing. Shown in the story map, and so also what its editor opens on (PR #42's review: it opened empty). */
export const STORY_PART_FALLBACKS:Readonly<Record<string,readonly string[]>>={'role:title':['title'],'role:conclusion':['closing']};

/** THE MAP A SECTION SHOWS: a Map step's layers from the run kept for the write-up, by the Map's id. Its offline tile
 *  extract with it, so a story map draws the same basemap the Map does where there is no connection. */
export interface StoryMapOf {key:string; layers:MapLayers; context?:PointCollection; basemap:BasemapChoice; tileExtract?:TileExtractSpec;
  /** The map's focus inset, as its figure draws it (2026-12-14): drawn on the live map too. */
  inset?:StoryInset}
/** WHERE A STORY MAP WAS, to be drawn again there: the chapter or part shown, how far the narrative had scrolled and the
 *  control that had focus (PR #42's review: Move up, Use this view and Cancel drew it again at the introduction, with
 *  focus lost to the page). */
export interface StoryPlace {stop?:string; scroll?:number; focus?:string}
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
  /** What is written for the story map's parts, by key (`role:title`, `role:storyIntroduction`...), as HTML. */
  parts:Readonly<Record<string,string>>;
  /** True where the parts can be written here: each has a Write button the draft's own editor answers. */
  writable:boolean;
  sections:StorySection[];
  journey?:StoryJourney;
  esc:Escape;
  /** Absent for a project this device cannot write to: a shipped example is shown, not changed. */
  write?:{move:(id:string,by:-1|1)=>void; useView:(id:string,view:{lat:number;lng:number;zoom:number})=>void;
    /** Explore's notes: one added, moved, taken out, or given the map's view. */
    explore?:{add:(note:string)=>void; move:(note:string,by:-1|1)=>void; remove:(note:string)=>void;
      useView:(note:string,view:{lat:number;lng:number;zoom:number})=>void}};
  /** EXPLORE, IN THE STORY (2026-12-12): authored notes, each a stop of its own with its picture, the map moved to the
   *  view it keeps; and, where it can be written, the notes to choose from. */
  explore?:{notes:{id:string;html:string;figure?:string;view?:{lat:number;lng:number;zoom:number}}[];
    offer?:{id:string;label:string}[]};
  /** Saves a file the person names; absent, nothing is offered to save. */
  save?:(name:string,json:unknown)=>void;
  /** The works cited, as the publication lists them; absent or empty, no Works cited part. */
  references?:string;
  /** Where to draw it: the place it was before it was drawn again. */
  at?:StoryPlace;
}
/** A focused control, said so the same control can be found once the story map is drawn again. */
function focusSaid(el:Element|null,host:HTMLElement):string|undefined{
  if(!el||!host.contains(el))return undefined;
  const q=(v:string)=>JSON.stringify(v);
  const section=el.closest<HTMLElement>('[data-story-section]')?.dataset.storySection;
  const h=el as HTMLElement;
  if(h.dataset.pubWrite!==undefined)return `[data-pub-write=${q(h.dataset.pubWrite)}]`;
  if(section&&h.dataset.storyMove!==undefined)return `[data-story-section=${q(section)}] [data-story-move=${q(h.dataset.storyMove)}]`;
  if(section&&h.dataset.storyView!==undefined)return `[data-story-section=${q(section)}] [data-story-view]`;
  const note=el.closest<HTMLElement>('[data-story-explore-note]')?.dataset.storyExploreNote;
  if(note&&h.dataset.storyExploreMove!==undefined)return `[data-story-explore-note=${q(note)}] [data-story-explore-move=${q(h.dataset.storyExploreMove)}]`;
  if(note&&h.dataset.storyView!==undefined)return `[data-story-explore-note=${q(note)}] [data-story-view]`;
  if(note&&h.dataset.storyExploreNote!==undefined)return `[data-story-explore-note=${q(note)}]`;
  if(h.dataset.storySave!==undefined)return `[data-story-save=${q(h.dataset.storySave)}]`;
  if(h.dataset.storyGo!==undefined)return `[data-story-go=${q(h.dataset.storyGo)}]`;
  if(h.dataset.storyPause!==undefined)return '[data-story-pause]';
  if(h.dataset.storyStop!==undefined)return `[data-story-stop=${q(h.dataset.storyStop)}]`;
  return undefined;
}
/** Where a story map drawn in `host` stands now. */
export function storyPlaceOf(host:HTMLElement|null|undefined):StoryPlace|undefined{
  const map=host?.querySelector<HTMLElement>('[data-story-map]');
  if(!host||!map)return undefined;
  const focus=focusSaid(document.activeElement,host);
  return {...(map.dataset.storyActive?{stop:map.dataset.storyActive}:{}),
    scroll:host.querySelector<HTMLElement>('[data-story-narrative]')?.scrollTop??0,...(focus?{focus}:{})};
}

const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountStoryMap(host:HTMLElement,input:StoryInput):()=>void{
  const {esc,sections}=input;
  const dated=sections.filter(s=>s.mark.date).sort((a,b)=>a.mark.date!.localeCompare(b.mark.date!));
  const tools=(s:StorySection,i:number)=>input.write?`<div class="story-tools" role="group" aria-label="Arrange this chapter">`
    +`<button type="button" class="text-button" data-story-move="-1"${i===0?' disabled':''}>Move up</button>`
    +`<button type="button" class="text-button" data-story-move="1"${i===sections.length-1?' disabled':''}>Move down</button>`
    +`<button type="button" class="button small" data-story-view aria-pressed="${!!s.mark.view}">Use this view</button></div>`:'';
  /** EXPLORE'S NOTES, each a stop of the story with its picture: reached by scrolling as a chapter is, the map moving to
   *  the view it keeps. Where the story can be written, each can be moved, given the map's view, or taken out. */
  const exploreNotes=input.explore?.notes??[];
  const exploreStops=()=>{
    const x=input.explore,w=input.write?.explore;if(!x)return '';
    return x.notes.map((n,i)=>`<section class="story-section story-explore-stop" data-story-stop="explore:${esc(n.id)}" data-story-explore-note="${esc(n.id)}"`
      +` tabindex="0" aria-label="Explore, ${i+1} of ${x.notes.length}">`
      +`<p class="story-chapter">Explore · ${i+1} of ${x.notes.length}</p>`
      +`<div class="story-text">${n.html}</div>`+(n.figure??'')
      +(w?`<div class="story-tools" role="group" aria-label="Arrange this note">`
        +`<button type="button" class="text-button" data-story-explore-move="-1"${i===0?' disabled':''}>Move up</button>`
        +`<button type="button" class="text-button" data-story-explore-move="1"${i===x.notes.length-1?' disabled':''}>Move down</button>`
        +`<button type="button" class="button small" data-story-view aria-pressed="${!!n.view}">Use this view</button>`
        +`<button type="button" class="text-button" data-story-explore-remove>Take out of Explore</button></div>`:'')
      +`</section>`).join('');
  };
  const exploreAdd=()=>{
    const x=input.explore,w=input.write?.explore;
    return w&&x?.offer?.length?`<div class="field"><label class="field-label" for="story-explore-add">Add a note to Explore</label>`
      +`<select id="story-explore-add" data-story-explore-add><option value="">Choose a note…</option>`
      +x.offer.map(o=>`<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('')+`</select></div>`:'';
  };
  /** A WRITTEN PART: its text, or, where it can be written, an invitation to; elsewhere nothing. The draft's own editor
   *  answers Write, so a part is written here as a publication's is. */
  const written=(key:string)=>input.parts[key]?.trim()??'';
  const write=(key:string,label:string)=>input.writable
    ?`<button type="button" class="text-button story-write" data-pub-write="${esc(key)}">${written(key)?'Edit':'Write'} ${esc(label.toLowerCase())}</button>`:'';
  const part=(key:string,label:string,id:string,extra='')=>written(key)||input.writable
    ?`<section class="story-part" data-story-stop="${id}" data-story-part="${id}" tabindex="0" aria-labelledby="story-p-${id}">`
      +`<h2 id="story-p-${id}">${esc(label)}</h2>`
      +(written(key)?`<div class="story-text" data-pub-part="${esc(key)}">${written(key)}</div>`
        :`<p class="story-unwritten" data-pub-part="${esc(key)}">Not written yet.</p>`)+extra+write(key,label)+`</section>`:'';
  const title=written('role:title')||esc(input.title),subtitle=written('role:storySubtitle');
  const [intro,conclusion,about,credits]=STORY_PARTS;
  host.innerHTML=`<div class="story-map" data-story-map>`
    +`<a class="story-skip" href="#story-stage">Skip to the map</a>`
    +`<div class="story-narrative" data-story-narrative><header class="story-head"><p class="story-kicker">Story map</p>`
    +`<h1 data-pub-part="role:title">${title}</h1>`+write('role:title','Title')
    +(subtitle?`<p class="story-subtitle" data-pub-part="role:storySubtitle">${subtitle}</p>`
      :input.writable?`<p class="story-unwritten" data-pub-part="role:storySubtitle">No subtitle yet.</p>`:'')+write('role:storySubtitle','Subtitle')
    +(input.byline?`<p class="story-byline">${esc(input.byline)}</p>`:'')
    +(input.save&&sections.length?`<p class="story-save"><button type="button" class="button small" data-story-save="storymapjs">Save as StoryMapJS…</button>`
      +`<button type="button" class="button small" data-story-save="timelinejs">Save as TimelineJS…</button></p>`:'')
    +(sections.length?'':`<p class="story-empty">No step is a chapter yet. Mark a step with <strong>In the story map</strong> in its Inspector.</p>`)
    +`</header>`
    +part(intro[0],intro[1],'introduction')
    +sections.map((s,i)=>`<section class="story-section" data-story-stop="${esc(s.mark.id)}" data-story-section="${esc(s.mark.id)}" tabindex="0" aria-labelledby="story-h-${i}">`
      +`<p class="story-chapter">Chapter ${i+1} of ${sections.length}</p>`
      +(s.mark.date?`<p class="story-date">${esc(storyDateSaid(s.mark.date,s.mark.dateEnd))}</p>`:'')
      +`<h2 id="story-h-${i}">${esc(s.heading)}</h2>`
      +(s.html?`<div class="story-text">${s.html}</div>`:`<p class="story-unwritten">No story note is written for this chapter yet.</p>`)
      +(s.figure?`<figure class="story-figure">${s.figure}</figure>`:'')
      // PRINTED WHERE THE MAP CHANGES: a static figure is the whole map, so the chapters after it that show the same map
      // would print it again, unchanged.
      +(s.print&&s.map&&sections.slice(0,i).reverse().find(p=>p.map)?.map?.key!==s.map.key?`<figure class="story-print" aria-hidden="true">${s.print}</figure>`:'')+tools(s,i)+`</section>`).join('')
    +part(conclusion[0],conclusion[1],'conclusion')
    // EXPLORE, the martini glass's open end (Segel and Heer 2010): every leg drawn, the map left to the reader.
    +(sections.length?`<section class="story-part" data-story-stop="explore" data-story-part="explore" tabindex="0" aria-labelledby="story-p-explore">`
      +`<h2 id="story-p-explore">Explore</h2><p class="story-text">Every chapter’s journey is on the map. Zoom and move it to look round`
      +(exploreNotes.length?`, or read on: what lies behind it, place by place.`:'.')+`</p>`+exploreAdd()+`</section>`+exploreStops():'')
    +part(about[0],about[1],'about')+part(credits[0],credits[1],'credits')
    // WORKS CITED, as the publication lists them (PR #42's review: the outline declared it and nothing drew it, so a
    // chapter's [1] pointed at nothing). Assembled from what is cited, so never written here.
    +(input.references?`<section class="story-part" data-story-stop="references" data-story-part="references" tabindex="0" aria-labelledby="story-p-references">`
      +`<h2 id="story-p-references">Works cited</h2><div class="story-text story-references">${input.references}</div></section>`:'')
    +`<div class="story-end" aria-hidden="true"></div></div>`
    +`<div class="story-stage" id="story-stage" tabindex="-1" role="region" aria-label="Map">`
    // PAUSE (WCAG 2.2.2; the practitioner, 2026-12-11): a chapter's legs can move for longer than five seconds, so the
    // movement can be held where it is and played on.
    +(input.journey?`<div class="story-controls"><button type="button" class="button small" data-story-pause aria-pressed="false">Pause the journey</button></div>`:'')
    +`<div class="story-map-host" data-story-map-host></div>`
    +(dated.length?`<div class="story-strip" role="group" aria-label="Chapters by date">${dated.map(s=>
      `<button type="button" class="story-day" data-story-go="${esc(s.mark.id)}">${esc(storyDateSaid(s.mark.date,s.mark.dateEnd))}`
        +`<span>${esc(s.heading)}</span></button>`).join('')}</div>`:'')
    +`<p class="story-status" role="status" data-story-status></p></div></div>`;
  const narrative=host.querySelector<HTMLElement>('[data-story-narrative]')!;
  const mapHost=host.querySelector<HTMLElement>('[data-story-map-host]')!;
  const status=host.querySelector<HTMLElement>('[data-story-status]')!;
  // VIEW LARGER (2026-12-13): the narrative column is ~340 px wide, so detailed diagrams and charts shrink to a small
  // thumbnail. Every non-missing figure gets an accessible View larger button and click-to-enlarge modal dialog.
  for(const fig of narrative.querySelectorAll<HTMLElement>('figure.notes-image:not(.is-missing), figure.story-figure')){
    if(!fig.querySelector('img, svg, table'))continue;
    fig.classList.add('story-zoomable');
    const cap=(fig.querySelector('figcaption')?.textContent||'').trim();
    const btn=document.createElement('button');
    btn.type='button';btn.className='text-button story-enlarge';btn.dataset.storyEnlarge='';
    btn.textContent='View larger';
    if(cap)btn.setAttribute('aria-label',`View larger: ${cap.slice(0,120)}`);
    fig.append(btn);
  }
  const openZoom=(fig:HTMLElement,opener:HTMLElement)=>{
    const visual=fig.querySelector<HTMLElement>('img, svg, table');
    if(!visual)return;
    host.querySelector<HTMLDialogElement>('dialog.story-zoom-dialog')?.close();
    const clone=visual.cloneNode(true) as HTMLElement;
    if(clone.tagName.toLowerCase()==='img')clone.removeAttribute('loading');
    const cap=(fig.querySelector('figcaption')?.textContent||'').trim();
    const isGraphic=clone.tagName.toLowerCase()==='img'||clone.tagName.toLowerCase()==='svg';
    const dialog=document.createElement('dialog');
    dialog.className='story-zoom-dialog';
    dialog.setAttribute('aria-labelledby','story-zoom-title');
    dialog.innerHTML=`<div class="story-zoom-wrap"><div class="story-zoom-head">`
      +`<h3 id="story-zoom-title">Enlarged figure</h3>`
      +`<div class="story-zoom-actions">`
      +(isGraphic?`<button type="button" class="button small" data-story-zoom-actual aria-pressed="false">Actual size</button>`:'')
      +`<button type="button" class="button small" data-story-zoom-close>Close</button></div></div>`
      +`<div class="story-zoom-stage" data-story-zoom-stage tabindex="0" role="region" aria-label="Enlarged figure"></div>`
      +(cap?`<p class="story-zoom-caption">${esc(cap)}</p>`:'')
      +`</div>`;
    dialog.querySelector('[data-story-zoom-stage]')!.append(clone);
    host.append(dialog);
    // ESCAPE CLOSES THIS DIALOG ONLY, and focus returns to the button that opened it (WCAG 2.4.3).
    dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
    const close=()=>{if(dialog.open)dialog.close();};
    dialog.addEventListener('close',()=>{dialog.remove();opener.focus();});
    dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
    dialog.querySelector('[data-story-zoom-close]')!.addEventListener('click',close);
    const actualBtn=dialog.querySelector<HTMLButtonElement>('[data-story-zoom-actual]');
    if(actualBtn){
      let actual=false;
      actualBtn.addEventListener('click',()=>{
        actual=!actual;
        dialog.classList.toggle('is-actual',actual);
        actualBtn.setAttribute('aria-pressed',String(actual));
        actualBtn.textContent=actual?'Fit to window':'Actual size';
      });
    }
    dialog.showModal();
  };
  let map:L.Map|undefined,shownKey:string|undefined,dispose:(()=>void)|undefined,played:L.LayerGroup|undefined;
  let active='',playing=0,paused=false;
  /** The legs held while paused, each waiting to ask for its next frame; woken when played on, and when another chapter
   *  is shown, so a held leg finishes and its chapter lets go. */
  const held=new Set<()=>void>();
  const wake=()=>{const all=[...held];held.clear();for(const go of all)go();};
  const mount=(of:StoryMapOf)=>{
    if(shownKey===of.key&&map)return;
    dispose?.();mapHost.innerHTML='';map=undefined;
    const inner=document.createElement('div');inner.className='story-map-inner';mapHost.append(inner);
    dispose=mountCatchmentMap(inner,of.layers.polygons?{...of.layers,polygons:of.layers.polygons}:of.layers,of.context,esc,of.basemap,
      undefined,`story:${of.key}`,of.tileExtract,undefined,undefined,{onMap:m=>{map=m;}});
    // THE PART ENLARGED (2026-12-14): the same layers again, in the inset's frame, without a remembered view.
    const shown=map as L.Map|undefined;
    if(shown&&of.inset){const whole=dispose,layers=of.layers.polygons?{...of.layers,polygons:of.layers.polygons}:of.layers;
      const undo=mountStoryInset(shown.getContainer(),shown,of.inset,(el,onMap)=>mountCatchmentMap(el,layers,of.context,esc,of.basemap,
        undefined,undefined,of.tileExtract,undefined,undefined,{onMap}));
      dispose=()=>{undo();whole?.();};}
    shownKey=of.key;
    played=map?L.layerGroup().addTo(map):undefined;
  };
  const fit=(focus:readonly [number,number][],then:()=>void)=>{
    if(!map){then();return;}
    const m=map,quiet=still();
    let done=false;const go=()=>{if(done)return;done=true;then();};
    m.once('moveend',()=>setTimeout(go,quiet?0:120));setTimeout(go,quiet?60:1600);
    if(focus.length){const b=L.latLngBounds(focus.map(([x,y])=>L.latLng(y,x)));
      // A MAP WITH NO SIZE YET (drawn before its view is shown) cannot be flown: Leaflet's flight divides by its size.
      const sized=m.getSize().x>0&&m.getSize().y>0;
      if(quiet||!sized)m.fitBounds(b,{padding:[32,32],animate:false});else m.flyToBounds(b,{padding:[32,32],duration:.9});return;}
    go();
  };
  /** The view: kept with Use this view, else fitted to the chapter's layers. */
  const view=(s:StorySection,then:()=>void)=>{
    if(map&&s.mark.view){const m=map,quiet=still();
      let done=false;const go=()=>{if(done)return;done=true;then();};
      m.once('moveend',()=>setTimeout(go,quiet?0:120));setTimeout(go,quiet?60:1600);
      const at=L.latLng(s.mark.view.lat,s.mark.view.lng);
      if(quiet||!(m.getSize().x>0&&m.getSize().y>0))m.setView(at,s.mark.view.zoom,{animate:false});else m.flyTo(at,s.mark.view.zoom,{duration:.9});return;}
    fit(s.focus,then);
  };
  const iconOf=(leg:StoryLeg):StoryIcon=>input.journey?.icons[leg.mode]??iconForWord(leg.mode);
  /** ONE LEG: the line drawn behind the icon as it moves, or whole at once under reduced motion or `whole`. */
  const playLeg=(leg:StoryLeg,ticket:number,whole=false):Promise<void>=>new Promise(resolve=>{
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
    if(whole||still()){finish();return;}
    const zoom=m.getZoom(),px=latlngs.map(ll=>{const p=m.project(ll,zoom);return [p.x,p.y] as [number,number];});
    const length=px.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-px[i]![0],p[1]-px[i]![1]),0);
    const ms=playMilliseconds(length);
    let start=performance.now();
    const frame=(now:number)=>{
      if(ticket!==playing){finish();return;}
      // HELD WHILE PAUSED: no frame is asked for until it is played on (PR #42's review: a paused leg asked for one
      // sixty times a second), and the time paused is added to the start, so the leg goes on from where it stood.
      if(paused){const at=now;held.add(()=>requestAnimationFrame(t=>{start+=t-at;frame(t);}));return;}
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
  const everywhere=groundAcross(sections.map(s=>({...(s.mark.view?{view:s.mark.view}:{}),focus:s.focus})));
  const firstMap=sections.find(s=>s.map)?.map,lastMap=[...sections].reverse().find(s=>s.map)?.map;
  const mark=(id:string)=>{
    active=id;
    for(const el of host.querySelectorAll<HTMLElement>('[data-story-stop]'))el.classList.toggle('active',el.dataset.storyStop===id);
    for(const b of host.querySelectorAll<HTMLElement>('[data-story-go]'))b.setAttribute('aria-current',String(b.dataset.storyGo===id));
    host.querySelector<HTMLElement>('[data-story-map]')!.dataset.storyActive=id;
  };
  /** A CHAPTER: its map, its view, its legs played in order. */
  const chapter=(s:StorySection)=>{
    const ticket=++playing;wake();mark(s.mark.id);
    if(s.map)mount(s.map);
    played?.clearLayers();
    const legs=legsOf(s);
    status.textContent=legs.length?`${s.heading}: ${legs.map(l=>`${l.name||l.order}${l.mode?`, ${l.mode}`:''}`).join('; ')}.`:s.heading;
    view(s,async()=>{
      for(const leg of legs){if(ticket!==playing)return;await playLeg(leg,ticket);}
      if(ticket===playing)mapHost.dataset.storyPlayed=s.mark.id;
    });
  };
  /** A PART: the introduction and the conclusion over every chapter's ground; Explore with every leg drawn whole, the
   *  map left to the reader; the data and the sources leave the map as it is. */
  const partShown=(id:string)=>{
    const ticket=++playing;wake();mark(id);
    if(id==='about'||id==='credits'||id==='references'){
      status.textContent=id==='about'?'About the data and methods':id==='credits'?'Sources and credits':'Works cited';return;}
    const of=id==='introduction'?firstMap:lastMap;if(of)mount(of);
    played?.clearLayers();
    // EACH LEG ONCE: a leg told in its own chapter and again in one of both journeys is one leg.
    const legs=id==='explore'?sections.flatMap(legsOf).filter((l,i,all)=>all.findIndex(x=>x.order===l.order)===i):[];
    status.textContent=id==='explore'?`Explore: every chapter’s journey, ${legs.length} leg${legs.length===1?'':'s'}.`
      :id==='introduction'?'Introduction':'Conclusion';
    fit(everywhere,async()=>{
      for(const leg of legs){if(ticket!==playing)return;await playLeg(leg,ticket,true);}
      if(ticket===playing)mapHost.dataset.storyPlayed=id;
    });
  };
  /** AN EXPLORE NOTE: every leg drawn whole, as Explore shows them, and the map at the note's view, else over every
   *  chapter's ground. */
  const exploreShown=(id:string)=>{
    const ticket=++playing;wake();mark(id);
    const note=exploreNotes.find(n=>`explore:${n.id}`===id);
    if(lastMap)mount(lastMap);
    played?.clearLayers();
    const legs=sections.flatMap(legsOf).filter((l,i,all)=>all.findIndex(x=>x.order===l.order)===i);
    const n=exploreNotes.findIndex(x=>`explore:${x.id}`===id)+1;
    status.textContent=`Explore, ${n} of ${exploreNotes.length}.`;
    const draw=async()=>{for(const leg of legs){if(ticket!==playing)return;await playLeg(leg,ticket,true);}
      if(ticket===playing)mapHost.dataset.storyPlayed=id;};
    if(map&&note?.view){const m=map,quiet=still(),v=note.view;
      let done=false;const go=()=>{if(done)return;done=true;void draw();};
      m.once('moveend',()=>setTimeout(go,quiet?0:120));setTimeout(go,quiet?60:1600);
      if(quiet||!(m.getSize().x>0&&m.getSize().y>0))m.setView(L.latLng(v.lat,v.lng),v.zoom,{animate:false});
      else m.flyTo(L.latLng(v.lat,v.lng),v.zoom,{duration:.9});return;}
    fit(everywhere,()=>void draw());
  };
  const activate=(id:string)=>{
    if(!id||id===active)return;
    const s=sections.find(x=>x.mark.id===id);
    if(s)chapter(s);else if(id.startsWith('explore:'))exploreShown(id);else partShown(id);
  };
  // THE CHAPTER OR PART AT THE MIDDLE OF THE NARRATIVE IS THE ONE SHOWN, as it scrolls and as Tab reaches it.
  const stopEls=[...host.querySelectorAll<HTMLElement>('[data-story-stop]')];
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    const seen=entries.filter(e=>e.isIntersecting).map(e=>stopEls.indexOf(e.target as HTMLElement)).filter(i=>i>=0);
    if(seen.length)activate(stopEls[Math.min(...seen)]!.dataset.storyStop!);
  },{root:narrative,rootMargin:'-45% 0px -45% 0px'}):undefined;
  for(const el of stopEls)observer?.observe(el);
  // EXPLORE'S CHOICES, on the narrative, which is drawn anew with each mount.
  narrative.addEventListener('change',event=>{
    const el=event.target as HTMLSelectElement,explore=input.write?.explore;if(!explore)return;
    if(el.matches('[data-story-explore-add]')&&el.value)explore.add(el.value);
  });
  host.addEventListener('focusin',event=>{const el=(event.target as HTMLElement).closest<HTMLElement>('[data-story-stop]');
    if(el)activate(el.dataset.storyStop!);});
  host.addEventListener('click',event=>{
    const target=event.target as HTMLElement;
    const go=target.closest<HTMLElement>('[data-story-go]')?.dataset.storyGo;
    if(go){const el=stopEls.find(e=>e.dataset.storyStop===go);
      el?.scrollIntoView({behavior:still()?'auto':'smooth',block:'center'});if(el){el.focus({preventScroll:true});activate(go);}return;}
    const pause=target.closest<HTMLButtonElement>('[data-story-pause]');
    if(pause){paused=!paused;pause.setAttribute('aria-pressed',String(paused));
      pause.textContent=paused?'Play the journey':'Pause the journey';mapHost.dataset.storyPaused=String(paused);
      if(!paused)wake();return;}
    const saving=target.closest<HTMLElement>('[data-story-save]')?.dataset.storySave;
    if(saving==='storymapjs'||saving==='timelinejs'){offerSave(saving);return;}
    const enlargeBtn=target.closest<HTMLButtonElement>('[data-story-enlarge]');
    if(enlargeBtn){const fig=enlargeBtn.closest<HTMLElement>('figure.story-zoomable');if(fig)openZoom(fig,enlargeBtn);return;}
    const zoomFig=target.closest<HTMLElement>('figure.story-zoomable');
    if(zoomFig&&target.closest('img, svg')){
      const btn=zoomFig.querySelector<HTMLButtonElement>('[data-story-enlarge]');
      openZoom(zoomFig,btn??zoomFig);return;}
    const exploreNote=target.closest<HTMLElement>('[data-story-explore-note]')?.dataset.storyExploreNote,explore=input.write?.explore;
    if(exploreNote&&explore){
      const by=target.closest<HTMLElement>('[data-story-explore-move]')?.dataset.storyExploreMove;
      if(by){explore.move(exploreNote,Number(by) as -1|1);return;}
      if(target.closest('[data-story-explore-remove]')){explore.remove(exploreNote);return;}
      if(target.closest('[data-story-view]')&&map){const c=map.getCenter();
        explore.useView(exploreNote,{lat:+c.lat.toFixed(6),lng:+c.lng.toFixed(6),zoom:map.getZoom()});return;}}
    const id=target.closest<HTMLElement>('[data-story-section]')?.dataset.storySection;
    const move=target.closest<HTMLElement>('[data-story-move]')?.dataset.storyMove;
    if(id&&move&&input.write){input.write.move(id,Number(move) as -1|1);return;}
    if(id&&target.closest('[data-story-view]')&&input.write&&map){const c=map.getCenter();
      input.write.useView(id,{lat:+c.lat.toFixed(6),lng:+c.lng.toFixed(6),zoom:map.getZoom()});}
  });
  /** THE STORY AS THE TWO FORMATS READ IT (experiment 253): each chapter at its kept view, or the middle of its ground
   *  at a zoom that holds it. */
  const doc=():StoryDoc=>({title:written('role:title')?textOf(written('role:title')):input.title,
    ...(subtitle?{subtitle:textOf(subtitle)}:{}),...(input.byline?{byline:input.byline}:{}),
    ...(written(intro[0])?{introduction:written(intro[0])}:{}),...(written(conclusion[0])?{conclusion:written(conclusion[0])}:{}),
    ...(written(about[0])?{about:written(about[0])}:{}),...(written(credits[0])?{credits:written(credits[0])}:{}),
    ...(input.references?{references:input.references}:{}),
    chapters:sections.map(s=>{const place=s.mark.view?{center:[s.mark.view.lng,s.mark.view.lat] as [number,number],zoom:s.mark.view.zoom}:placeOf(s.focus);
      return {heading:s.heading,text:s.html,...(s.mark.date?{date:s.mark.date}:{}),...(s.mark.dateEnd?{dateEnd:s.mark.dateEnd}:{}),
        ...(s.map&&place?place:{}),legs:legsOf(s).map(l=>({name:l.name||l.order,mode:l.mode,icon:iconOf(l)})),layers:!!s.map,...(s.figure?{figure:true}:{})};})});
  const offerSave=(format:'storymapjs'|'timelinejs')=>{
    if(!input.save)return;
    const name=format==='storymapjs'?'StoryMapJS':'TimelineJS';
    const {json,lost}=format==='storymapjs'?toStoryMapJS(doc()):toTimelineJS(doc());
    const dialog=document.createElement('dialog');dialog.className='story-save-dialog';dialog.setAttribute('aria-labelledby','story-save-title');
    dialog.innerHTML=`<div class="dlg"><div class="dlg-head"><h3 id="story-save-title">Save as ${name}</h3></div><div class="dlg-body">`
      +`<p>A file ${name} opens. It holds less than this story map:</p>`
      +(lost.length?`<ul data-story-lost>${lost.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`:'<p>Nothing is left out.</p>')
      +`</div><div class="dlg-actions"><button type="button" class="button primary" data-story-save-file>Save the file</button>`
      +`<button type="button" class="button" data-story-save-cancel>Cancel</button></div></div>`;
    host.append(dialog);
    // ESCAPE CLOSES THIS DIALOG ONLY, and focus returns to the button that opened it (WCAG 2.4.3; found by the story map's
    // conformance audit, 2026-12-11: Escape reached the draft's own handler and closed the whole story map).
    const opener=host.querySelector<HTMLButtonElement>(`[data-story-save="${format}"]`);
    dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
    const close=()=>{dialog.close();dialog.remove();};
    dialog.addEventListener('close',()=>{dialog.remove();opener?.focus();});
    dialog.querySelector('[data-story-save-cancel]')!.addEventListener('click',close);
    dialog.querySelector('[data-story-save-file]')!.addEventListener('click',()=>{close();input.save!(`${slug(input.title)}-${format}.json`,json);});
    dialog.showModal();
  };
  // THE FIRST CHAPTER OR PART SHOWN AT ONCE, before anything is scrolled: a frame later, once the view holding the map is
  // shown and the map has its size.
  // DRAWN AGAIN WHERE IT WAS (PR #42's review): the chapter shown, the narrative's scroll and the control in focus.
  const at=input.at,again=at?.stop&&stopEls.some(e=>e.dataset.storyStop===at.stop)?at.stop:undefined;
  if(at?.scroll)narrative.scrollTop=at.scroll;
  let gone=false;
  const first=requestAnimationFrame(()=>{
    if(gone)return;
    if(stopEls.length&&(!active||again))activate(again??stopEls[0]!.dataset.storyStop!);
    if(at?.focus){const el=host.querySelector<HTMLElement>(at.focus);
      // A control disabled now (Move up, at the top) hands focus to its chapter.
      const to=el&&!(el as HTMLButtonElement).disabled?el:el?.closest<HTMLElement>('[data-story-stop]');
      to?.focus();}});
  return ()=>{gone=true;cancelAnimationFrame(first);playing++;wake();observer?.disconnect();dispose?.();host.innerHTML='';};
}
/** Written HTML as plain words, for a format's plain fields. */
const textOf=(html:string)=>{const d=document.createElement('div');d.innerHTML=html;return (d.textContent??'').trim();};
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'story';
