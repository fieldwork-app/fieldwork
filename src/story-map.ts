import {isRecord} from './guards.js';

/** A STORY MAP (experiment 251; the practitioner, 2026-12-10): the project's narrative scrolling on the left and a live
 *  map on the right, one section per step the practitioner marks. This module holds what is kept and the arithmetic;
 *  src/story-map-view.ts draws it. Nothing here knows about any one example: the order of a journey's legs and how
 *  each was travelled are columns the practitioner chooses. */

export const STORY_MAP='story-map';

/** HOW A LEG WAS TRAVELLED, as an icon drawn in the page. */
export const STORY_ICONS=['plane','boat','bus','car','foot','none'] as const;
export type StoryIcon=typeof STORY_ICONS[number];
export const STORY_ICON_WORDS:Record<StoryIcon,string>={plane:'Plane',boat:'Boat',bus:'Bus',car:'Car',foot:'On foot',none:'No icon'};

/** ONE SECTION: a marked step, its note, the legs it plays and when it happened. A step marked twice is two marks. */
export interface StoryMark {
  id:string;
  workflow:string;
  node:string;
  /** The section's heading as the practitioner writes it; absent, the step's own name. */
  title?:string;
  /** The authored note that is this section's text, by id. */
  note?:string;
  /** The values of the order column this section plays; absent, every leg the step draws; empty, none (PR #42's review:
   *  unticking the last leg was kept as every leg). */
  legs?:string[];
  /** A date or the first of a range, as ISO yyyy-mm-dd. */
  date?:string;
  dateEnd?:string;
  /** The view kept with Use this view, else fitted to the section's layers. */
  view?:StoryView;
}
/** THE JOURNEY: which column orders the legs, which says how each was travelled, and the icon for each of its values.
 *  `reversed` names the legs, by their order value, played from their last point to their first (experiment 253: the
 *  practitioner found the direction fixed and unseen). */
export interface StoryJourney {order:string; mode:string; icons:Record<string,StoryIcon>; reversed?:string[]}
/** EXPLORE'S OWN NOTES (the practitioner, 2026-12-12: the Explore part to show *"the under the hood process for
 *  creating the routes ... how we assembled the workflow"*): authored notes, by id, in the order shown, and the view each
 *  keeps with Use this view. EACH NOTE IS A STOP OF THE STORY, not a way out of it (the practitioner, the same day: *"it
 *  should be done within story map as part of the flow of the story map, not outside of it"*): the build playback it
 *  offered closed the story map, and is gone, with the workflow it was kept under. */
export interface StoryView {lat:number;lng:number;zoom:number}
export interface StoryExplore {notes:string[]; views?:Record<string,StoryView>}
export interface Story {marks:StoryMark[]; journey?:StoryJourney; explore?:StoryExplore}

const ISO_DAY=/^\d{4}-\d{2}-\d{2}$/;
/** A DAY THE CALENDAR HAS: 2026-02-30 parses, as 2 March, and is not one (PR #42's review). */
export const isDay=(v:unknown):v is string=>{
  if(typeof v!=='string'||!ISO_DAY.test(v))return false;
  const [y,m,d]=v.split('-').map(Number) as [number,number,number],t=new Date(Date.UTC(y,m-1,d));
  return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;
};
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);

/** Read as the gallery's marks are: a mark that cannot be read, or one in a workflow the project does not list, is
 *  dropped, never coerced. */
export function readStory(raw:unknown,workflows:readonly string[]):Story|undefined{
  if(!isRecord(raw))return undefined;
  const seen=new Set<string>();
  const marks:StoryMark[]=(Array.isArray(raw.marks)?raw.marks:[]).flatMap((m:unknown):StoryMark[]=>{
    if(!isRecord(m)||typeof m.id!=='string'||!m.id||seen.has(m.id)||typeof m.workflow!=='string'||!workflows.includes(m.workflow)
      ||typeof m.node!=='string'||!m.node)return [];
    seen.add(m.id);
    const legs=Array.isArray(m.legs)?[...new Set((m.legs as unknown[]).filter((l):l is string=>typeof l==='string'&&!!l))]:undefined;
    const v=isRecord(m.view)&&finite(m.view.lat)&&finite(m.view.lng)&&finite(m.view.zoom)
      ?{lat:m.view.lat,lng:m.view.lng,zoom:m.view.zoom}:undefined;
    const date=isDay(m.date)?m.date:undefined;
    const dateEnd=date&&isDay(m.dateEnd)&&m.dateEnd>date?m.dateEnd:undefined;
    return [{id:m.id,workflow:m.workflow,node:m.node,...(typeof m.title==='string'&&m.title.trim()?{title:m.title.trim()}:{}),...(typeof m.note==='string'&&m.note?{note:m.note}:{}),
      ...(legs?{legs}:{}),...(date?{date}:{}),...(dateEnd?{dateEnd}:{}),...(v?{view:v}:{})}];
  });
  const j=raw.journey;
  const journey:StoryJourney|undefined=isRecord(j)&&typeof j.order==='string'&&j.order&&typeof j.mode==='string'
    ?{order:j.order,mode:j.mode,icons:Object.fromEntries(Object.entries(isRecord(j.icons)?j.icons:{})
      .filter((e):e is [string,StoryIcon]=>(STORY_ICONS as readonly unknown[]).includes(e[1]))),
      ...(()=>{const r=Array.isArray(j.reversed)?[...new Set((j.reversed as unknown[]).filter((v):v is string=>typeof v==='string'&&!!v))]:[];
        return r.length?{reversed:r}:{};})()}:undefined;
  const x=raw.explore;
  const exploreNotes=isRecord(x)&&Array.isArray(x.notes)?[...new Set((x.notes as unknown[]).filter((n):n is string=>typeof n==='string'&&!!n))]:[];
  const views=Object.fromEntries(Object.entries(isRecord(x)&&isRecord(x.views)?x.views:{}).flatMap(([id,v])=>
    exploreNotes.includes(id)&&isRecord(v)&&finite(v.lat)&&finite(v.lng)&&finite(v.zoom)?[[id,{lat:v.lat,lng:v.lng,zoom:v.zoom}]]:[]));
  const explore:StoryExplore|undefined=exploreNotes.length?{notes:exploreNotes,...(Object.keys(views).length?{views}:{})}:undefined;
  if(!marks.length&&!journey&&!explore)return undefined;
  return {marks,...(journey?{journey}:{}),...(explore?{explore}:{})};
}

/** WHERE A NEW MARK GOES: after the marks built before it ([202]: the build order), the project's workflows in their
 *  order and each workflow's steps in theirs. A mark moved since keeps its place; the new one goes after the last mark
 *  that comes before it in build order. */
export function insertInBuildOrder(marks:readonly StoryMark[],mark:StoryMark,rank:(m:StoryMark)=>number):StoryMark[]{
  const mine=rank(mark);
  let at=0;
  marks.forEach((m,i)=>{if(rank(m)<=mine)at=i+1;});
  return [...marks.slice(0,at),mark,...marks.slice(at)];
}
/** An id moved up (-1) or down (+1) in a list; at either end nothing moves. */
export function moveId(ids:readonly string[],id:string,by:-1|1):string[]{
  const at=ids.indexOf(id),to=at+by;
  if(at<0||to<0||to>=ids.length)return [...ids];
  const out=[...ids];[out[at],out[to]]=[out[to]!,out[at]!];
  return out;
}
/** Moving a section up (-1) or down (+1); at either end nothing moves. */
export function moveMark(marks:readonly StoryMark[],id:string,by:-1|1):StoryMark[]{
  const at=marks.findIndex(m=>m.id===id),to=at+by;
  if(at<0||to<0||to>=marks.length)return [...marks];
  const out=[...marks];[out[at],out[to]]=[out[to]!,out[at]!];
  return out;
}

/** A LEG: one line feature, its place in the journey and how it was travelled. */
export interface StoryLeg {order:string; mode:string; name:string; path:[number,number][]}
type LineLike={properties?:Record<string,unknown>|null;geometry?:{type:string;coordinates:unknown}|null};
const said=(v:unknown)=>v===undefined||v===null?'':String(v);
/** The parts of a line as one path, longitude and latitude, as GeoJSON holds them. */
function pathOf(g:LineLike['geometry']):[number,number][]{
  if(!g)return [];
  if(g.type==='LineString')return (g.coordinates as [number,number][]).filter(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1]));
  if(g.type==='MultiLineString')return (g.coordinates as [number,number][][]).flat().filter(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1]));
  return [];
}
/** THE LEGS, IN THE ORDER COLUMN'S ORDER: numbers as numbers and words in reading order (c1-2 before c1-10). A line
 *  with no value in the order column is not a leg of the journey and is left out; with `only`, the values a section
 *  plays, none where it is empty. */
export function legsInOrder(features:readonly LineLike[],journey:Pick<StoryJourney,'order'|'mode'|'reversed'>,only?:readonly string[]):StoryLeg[]{
  const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  return features.flatMap(f=>{
    const order=said(f.properties?.[journey.order]).trim(),path=pathOf(f.geometry);
    if(!order||path.length<2||(only&&!only.includes(order)))return [];
    return [{order,mode:said(f.properties?.[journey.mode]).trim(),name:said(f.properties?.name),
      path:journey.reversed?.includes(order)?[...path].reverse():path}];
  }).sort((a,b)=>collator.compare(a.order,b.order));
}
/** The columns a set of lines carries, for Configure… to offer, in the order first met. */
export function lineColumns(features:readonly LineLike[]):string[]{
  const out:string[]=[];
  for(const f of features)for(const k of Object.keys(f.properties??{}))if(!out.includes(k))out.push(k);
  return out;
}
/** The values a column holds across the lines, once each, in reading order. */
export function columnValues(features:readonly LineLike[],column:string):string[]{
  const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  return [...new Set(features.map(f=>said(f.properties?.[column]).trim()).filter(Boolean))].sort(collator.compare);
}

/** A POINT PART OF THE WAY ALONG A PATH, measured on the screen's plane the path was projected to, so the icon moves
 *  at an even pace as drawn. Returns the point and how much of the path lies behind it, for drawing the line as far as
 *  the icon has gone. `t` below 0 or above 1 is held to the ends. */
export function pointAlong(path:readonly (readonly [number,number])[],t:number):{at:[number,number];behind:[number,number][]}{
  if(!path.length)throw new Error('A path with no points has nowhere along it.');
  const first=path[0]!;
  if(path.length===1||!(t>0))return {at:[first[0],first[1]],behind:[[first[0],first[1]]]};
  const lengths=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i]![0],p[1]-path[i]![1]));
  const total=lengths.reduce((a,b)=>a+b,0);
  if(t>=1||total===0){const last=path[path.length-1]!;return {at:[last[0],last[1]],behind:path.map(p=>[p[0],p[1]] as [number,number])};}
  let left=t*total;
  const behind:[number,number][]=[[first[0],first[1]]];
  for(let i=0;i<lengths.length;i++){
    const a=path[i]!,b=path[i+1]!,len=lengths[i]!;
    if(left<=len){
      const f=len?left/len:0,at:[number,number]=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
      behind.push(at);return {at,behind};
    }
    left-=len;behind.push([b[0],b[1]]);
  }
  const last=path[path.length-1]!;return {at:[last[0],last[1]],behind};
}

/** HOW LONG A LEG TAKES TO PLAY: by its length on the screen, so a short road leg is not as slow as a long flight,
 *  between one and four seconds. */
export const playMilliseconds=(pixels:number)=>Math.round(Math.min(4000,Math.max(1000,pixels*6)));

/** THE ICONS, drawn in the page: nothing is fetched. Each 28 px, dark on a white disc, so it reads over any basemap. */
export function iconSvg(icon:StoryIcon):string{
  const glyph:Record<StoryIcon,string>={
    plane:'<path d="M14 5l2 0 1.2 6.5 6.3 3v1.8l-6.4-1.6-.8 4.8 2 1.6v1.4l-3.3-.9-3.3.9v-1.4l2-1.6-.8-4.8-6.4 1.6v-1.8l6.3-3z"/>',
    boat:'<path d="M7 17h14l-2.4 4H9.4z"/><path d="M13.5 6v10h-5z"/><path d="M14.5 8l4.5 8h-4.5z"/>',
    bus:'<rect x="8" y="6" width="12" height="14" rx="2"/><rect x="9.5" y="8" width="9" height="5" fill="#fff"/><circle cx="11" cy="17" r="1.2" fill="#fff"/><circle cx="17" cy="17" r="1.2" fill="#fff"/><rect x="9.5" y="20" width="2" height="2"/><rect x="16.5" y="20" width="2" height="2"/>',
    car:'<path d="M8 15l1.6-4.5h8.8L20 15v4.5H8z"/><rect x="10.8" y="11.8" width="6.4" height="2.6" fill="#fff"/><circle cx="10.6" cy="19.8" r="1.6"/><circle cx="17.4" cy="19.8" r="1.6"/>',
    foot:'<circle cx="14" cy="7" r="2"/><path d="M12.5 10h3l1.5 5-1.5.5-1-3v3.5l2 5.5-1.6.6-2.4-5.6-1 5.6h-1.7l1.2-7v-3l-1.5 2.4-1.4-.8z"/>',
    none:'<circle cx="14" cy="14" r="4"/>'};
  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">`
    +`<circle cx="14" cy="14" r="13" fill="#fff" stroke="#1a1a1a" stroke-width="1.5"/><g fill="#1a1a1a">${glyph[icon]}</g></svg>`;
}
/** AN ICON GUESSED FROM A VALUE'S OWN WORD, before anyone chooses: air or flight a plane, boat or ferry a boat, bus a
 *  bus, road or car a car, walk or foot on foot. Anything else has none until chosen in Configure…. */
export function iconForWord(value:string):StoryIcon{
  const v=value.toLowerCase();
  if(/\b(air|plane|flight|fly|flew|aircraft)\b/.test(v))return 'plane';
  if(/\b(boat|ferry|ship|canoe|lake|river|water)\b/.test(v))return 'boat';
  if(/\bbus\b/.test(v))return 'bus';
  if(/\b(road|car|drive|driving|taxi|motor|vehicle)\b/.test(v))return 'car';
  if(/\b(foot|walk|walking|on foot)\b/.test(v))return 'foot';
  return 'none';
}
/** A day as a reader says it: 15 May 2026, or 17–18 May 2026. */
export function storyDateSaid(date?:string,dateEnd?:string):string{
  if(!date)return '';
  const day=(d:string)=>new Date(`${d}T00:00:00Z`);
  const fmt=(d:Date,o:Intl.DateTimeFormatOptions)=>d.toLocaleDateString('en-GB',{timeZone:'UTC',...o});
  const a=day(date);
  if(!dateEnd)return fmt(a,{day:'numeric',month:'long',year:'numeric'});
  const b=day(dateEnd);
  if(a.getUTCFullYear()===b.getUTCFullYear()&&a.getUTCMonth()===b.getUTCMonth())
    return `${a.getUTCDate()}–${fmt(b,{day:'numeric',month:'long',year:'numeric'})}`;
  // ACROSS A NEW YEAR, BOTH YEARS (PR #42's review): "28 December – 3 January 2026" put the first day in the wrong year.
  const first=a.getUTCFullYear()===b.getUTCFullYear()?fmt(a,{day:'numeric',month:'long'}):fmt(a,{day:'numeric',month:'long',year:'numeric'});
  return `${first} – ${fmt(b,{day:'numeric',month:'long',year:'numeric'})}`;
}
/** THE GROUND THE INTRODUCTION AND THE CONCLUSION ARE SHOWN OVER: every chapter's, together. A chapter that keeps a
 *  chapter's ground is what it draws, whether or not it keeps a view with Use this view: a kept view says where that
 *  chapter looks from and nothing about how much it holds, so standing a chapter in by its view's centre shrank the
 *  introduction to the distance between those centres. The West Africa Ebola story map (the practitioner, 2026-12-16)
 *  opened 3 km above one district: its three map chapters keep views within 0.3 degrees of each other while each draws
 *  Guinea, Liberia and Sierra Leone. A chapter that draws no ground is still placed by the view it keeps. */
export function groundAcross(sections:readonly {view?:{lat:number;lng:number};focus:readonly (readonly [number,number])[]}[])
  :[number,number][]{
  return sections.flatMap(s=>s.focus.length?s.focus.map(p=>[p[0],p[1]] as [number,number])
    :s.view?[[s.view.lng,s.view.lat] as [number,number]]:[]);
}
/** THE MIDDLE OF A CHAPTER'S GROUND, and the zoom that holds it on a map about 800 px wide. Folded, not spread: a
 *  chapter drawing a province's boundary or a long road holds more points than `Math.max(...)` takes as arguments
 *  (PR #42's review, 2026-12-11). */
export function placeOf(focus:readonly (readonly [number,number])[]):{center:[number,number];zoom:number}|undefined{
  if(!focus.length)return undefined;
  let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
  for(const [x,y] of focus){if(x<west)west=x;if(x>east)east=x;if(y<south)south=y;if(y>north)north=y;}
  const span=Math.max(east-west,north-south,1e-4);
  return {center:[+((east+west)/2).toFixed(6),+((north+south)/2).toFixed(6)],
    zoom:Math.max(1,Math.min(16,Math.floor(Math.log2(360*800/256/span))-1))};
}
type Shape={type:string;coordinates:unknown}|null|undefined;
type Ground={boundary?:Shape;polygons?:{features:readonly {geometry?:Shape}[]}|null;raster?:{boundary?:Shape}|null;
  network?:{nodes:readonly {coordinates:readonly number[]}[]}|null};
/** Every position in a geometry's coordinates, however deeply nested. */
function positionsIn(coordinates:unknown,out:[number,number][]):void{
  if(!Array.isArray(coordinates))return;
  if(typeof coordinates[0]==='number'&&typeof coordinates[1]==='number'){
    if(Number.isFinite(coordinates[0])&&Number.isFinite(coordinates[1]))out.push([coordinates[0],coordinates[1]]);return;}
  for(const c of coordinates)positionsIn(c,out);
}
/** THE GROUND A CHAPTER'S MAP DRAWS, for a chapter whose step draws no line or point of its own (PR #42's review): the
 *  study area, else its areas, else the raster's boundary, else the street network. Before, such a chapter was fitted
 *  only where the marked step was the Map itself, and elsewhere had no view and no place in StoryMapJS. */
export function groundOf(layers:Ground|undefined):[number,number][]{
  const out:[number,number][]=[];
  if(!layers)return out;
  positionsIn(layers.boundary?.coordinates,out);
  if(!out.length)for(const f of layers.polygons?.features??[])positionsIn(f.geometry?.coordinates,out);
  if(!out.length)positionsIn(layers.raster?.boundary?.coordinates,out);
  if(!out.length)for(const n of layers.network?.nodes??[])positionsIn(n.coordinates,out);
  return out;
}
