import {isRecord} from './guards.js';
import {escapeHtml as esc} from './inspector-kit.js';
import {isDay,storyDateSaid,type StoryIcon} from './story-map.js';

/** A STORY MAP WRITTEN AS STORYMAPJS'S AND TIMELINEJS'S JSON, AND READ BACK (experiment 253; the practitioner,
 *  2026-12-11: "Yes interchange"). Fieldwork draws its own story map; these are the files Knight Lab's two tools read,
 *  so a story can be carried to them, and one made there carried here. Each format holds less than a story map: what a
 *  file cannot hold is listed, so the person sees it before the file is saved. The fields are those the two formats
 *  document (StoryMapJS: storymap/templates/advanced.html; TimelineJS3: website/docs/json-format.njk). Neither library
 *  is run here, so whether each draws these files as intended is not established by this module. */

/** A STORY, as both formats can be written from and read into. Text is HTML, as both formats take it. */
export interface StoryDoc {
  title:string;
  subtitle?:string;
  byline?:string;
  introduction?:string;
  conclusion?:string;
  about?:string;
  credits?:string;
  /** The works cited, as HTML. */
  references?:string;
  chapters:StoryDocChapter[];
}
export interface StoryDocChapter {
  heading:string;
  text:string;
  date?:string;
  dateEnd?:string;
  /** The view's centre, longitude and latitude, and its zoom: absent for a chapter with no map. */
  center?:[number,number];
  zoom?:number;
  legs:{name:string;mode:string;icon:StoryIcon}[];
  /** Whether the chapter's map draws the workflow's layers, which neither format can hold. */
  layers:boolean;
  /** Whether the chapter shows a chart or a table, which neither format can hold. */
  figure?:boolean;
}
/** WHAT NEITHER FORMAT HOLDS: a chapter's chart or table (PR #42's review: left out without a word). */
const figuresLost=(doc:StoryDoc,lost:string[])=>{
  const named=doc.chapters.filter(c=>c.figure).map(c=>c.heading);
  if(named.length)lost.push(`A chart or table in ${plural(named.length,'chapter','chapters')} is not carried: ${listed(named)}.`);
};
export interface Written {json:Record<string,unknown>; lost:string[]}

/** A NUMBER AS A FILE SAYS IT: a number, or a numeral in words. A blank, null or false is no number (PR #42's review:
 *  `Number('')` is 0, and a slide with no place was read as standing at 0° 0′). */
const numberIn=(v:unknown):number|undefined=>{
  const n=typeof v==='number'?v:typeof v==='string'&&v.trim()&&!Number.isNaN(Number(v))?Number(v):NaN;
  return Number.isFinite(n)?n:undefined;
};
const listed=(names:readonly string[])=>names.map(n=>`“${n}”`).join(', ');
const plural=(n:number,one:string,many:string)=>`${n} ${n===1?one:many}`;
/** What Fieldwork keeps beside a format's own fields, so a file it wrote reads back whole. A tool that does not know the
 *  key is expected to leave it alone; that StoryMapJS and TimelineJS do is not established. */
const PART='fieldwork';

// --- StoryMapJS -----------------------------------------------------------------------------------------------------

/** One overview slide (title, subtitle, byline, introduction), then a slide per chapter at its view, then a slide each
 *  for the conclusion, the data and methods, and the sources, at the last place shown. */
export function toStoryMapJS(doc:StoryDoc):Written{
  const lost:string[]=[];
  const withLayers=doc.chapters.filter(c=>c.layers).length;
  if(withLayers)lost.push(`The workflow's layers: StoryMapJS shows one place for each slide, so the lines, areas and points `
    +`drawn in ${plural(withLayers,'chapter','chapters')} are not carried.`);
  const noMap=doc.chapters.filter(c=>!c.center).map(c=>c.heading);
  if(noMap.length)lost.push(`${plural(noMap.length,'chapter has','chapters have')} no map, and stand${noMap.length===1?'s':''} `
    +`where the chapter before stood: ${listed(noMap)}.`);
  const legs=doc.chapters.reduce((n,c)=>n+c.legs.length,0);
  if(legs)lost.push(`${plural(legs,'leg','legs')}: StoryMapJS draws a straight line from one slide to the next, not along a leg's road, and plays no icon along it.`);
  figuresLost(doc,lost);
  const dated=doc.chapters.filter(c=>c.date).length;
  if(dated)lost.push(`${plural(dated,'chapter’s date is','chapters’ dates are')} written into the text: StoryMapJS has no date strip.`);
  const first=doc.chapters.find(c=>c.center);
  let at=first?{center:first.center!,zoom:first.zoom??5}:{center:[0,0] as [number,number],zoom:2};
  const slide=(headline:string,text:string,extra:Record<string,unknown>)=>({
    location:{lon:at.center[0],lat:at.center[1],zoom:at.zoom,line:true},text:{headline,text},...extra});
  const cover=[doc.subtitle?`<p><strong>${esc(doc.subtitle)}</strong></p>`:'',doc.byline?`<p>${esc(doc.byline)}</p>`:'',doc.introduction??''].join('');
  const slides:Record<string,unknown>[]=[{type:'overview',text:{headline:doc.title,text:cover},
    [PART]:{part:'overview',...(doc.subtitle?{subtitle:doc.subtitle}:{}),...(doc.byline?{byline:doc.byline}:{}),...(doc.introduction?{introduction:doc.introduction}:{})}}];
  for(const c of doc.chapters){
    if(c.center)at={center:c.center,zoom:c.zoom??at.zoom};
    const when=c.date?`<p><em>${esc(storyDateSaid(c.date,c.dateEnd))}</em></p>`:'';
    slides.push(slide(c.heading,when+c.text,{[PART]:{part:'chapter',text:c.text,...(c.date?{date:c.date}:{}),...(c.dateEnd?{dateEnd:c.dateEnd}:{})}}));
  }
  for(const [part,headline,text] of [['conclusion','Conclusion',doc.conclusion],['about','About the data and methods',doc.about],
    ['credits','Sources and credits',doc.credits],['references','Works cited',doc.references]] as const)
    if(text)slides.push(slide(headline,text,{[PART]:{part}}));
  return {json:{storymap:{language:'en',map_type:'osm:standard',calculate_zoom:false,slides}},lost};
}

/** A StoryMapJS file: the overview is the title and introduction; every other slide a chapter, unless Fieldwork wrote
 *  it as another part. A slide's place is kept as its view; nothing a file does not say is made up. */
export function fromStoryMapJS(raw:unknown):StoryDoc{
  const sm=isRecord(raw)&&isRecord(raw.storymap)?raw.storymap:undefined;
  if(!sm||!Array.isArray(sm.slides))throw new Error('This is not a StoryMapJS file: it has no storymap with slides.');
  const doc:StoryDoc={title:'',chapters:[]};
  for(const s of sm.slides as unknown[]){
    if(!isRecord(s))continue;
    const text=isRecord(s.text)?s.text:{},headline=typeof text.headline==='string'?text.headline:'',html=typeof text.text==='string'?text.text:'';
    const mine=isRecord(s[PART])?s[PART]:undefined,part=mine?.part;
    if(s.type==='overview'){
      doc.title=headline;
      if(mine){for(const k of ['subtitle','byline','introduction'] as const)if(typeof mine[k]==='string')doc[k]=mine[k] as string;}
      else if(html)doc.introduction=html;
      continue;
    }
    if(part==='conclusion'||part==='about'||part==='credits'||part==='references'){doc[part]=html;continue;}
    const loc=isRecord(s.location)?s.location:undefined;
    const lon=numberIn(loc?.lon),lat=numberIn(loc?.lat),zoom=numberIn(loc?.zoom);
    // A PLACE ON THE EARTH, and an end only after a start (PR #42's review).
    const placed=lon!==undefined&&lat!==undefined&&Math.abs(lon)<=180&&Math.abs(lat)<=90;
    const date=isDay(mine?.date)?mine!.date as string:undefined;
    const dateEnd=date&&isDay(mine?.dateEnd)&&(mine!.dateEnd as string)>date?mine!.dateEnd as string:undefined;
    doc.chapters.push({heading:headline,text:typeof mine?.text==='string'?mine.text:html,
      ...(date?{date}:{}),...(dateEnd?{dateEnd}:{}),
      ...(placed?{center:[lon,lat] as [number,number]}:{}),
      ...(placed&&zoom!==undefined?{zoom}:{}),legs:[],layers:false});
  }
  return doc;
}

// --- TimelineJS -----------------------------------------------------------------------------------------------------

const dateOf=(iso:string)=>{const [y,m,d]=iso.split('-').map(Number);return {year:y!,month:m!,day:d!};};

/** A title slide (title, subtitle, byline, introduction), and an event for each dated chapter, by its date. */
export function toTimelineJS(doc:StoryDoc):Written{
  const lost:string[]=[];
  const undated=doc.chapters.filter(c=>!c.date).map(c=>c.heading);
  if(undated.length)lost.push(`${plural(undated.length,'chapter has','chapters have')} no date, and TimelineJS places every event by its date, `
    +`so ${undated.length===1?'it is':'they are'} left out: ${listed(undated)}.`);
  // A MAP WITH NO PLACE TO CENTRE IT IS STILL A MAP LEFT OUT (PR #42's review).
  if(doc.chapters.some(c=>c.center||c.layers))lost.push('The maps: TimelineJS has no map, so no chapter’s view or layers are carried.');
  figuresLost(doc,lost);
  const rest=([['conclusion',doc.conclusion],['about the data and methods',doc.about],['sources and credits',doc.credits],['works cited',doc.references]] as const).filter(([,t])=>t).map(([n])=>n);
  if(rest.length)lost.push(`The ${rest.join(', ')}: TimelineJS has a title and dated events only.`);
  const cover=[doc.subtitle?`<p><strong>${esc(doc.subtitle)}</strong></p>`:'',doc.byline?`<p>${esc(doc.byline)}</p>`:'',doc.introduction??''].join('');
  return {json:{title:{text:{headline:doc.title,text:cover},[PART]:{...(doc.subtitle?{subtitle:doc.subtitle}:{}),...(doc.byline?{byline:doc.byline}:{}),
      ...(doc.introduction?{introduction:doc.introduction}:{})}},
    events:doc.chapters.filter(c=>c.date).map(c=>({start_date:dateOf(c.date!),...(c.dateEnd?{end_date:dateOf(c.dateEnd)}:{}),
      text:{headline:c.heading,text:c.text}}))},lost};
}

const isoOf=(d:unknown):string|undefined=>{
  if(!isRecord(d))return undefined;
  // A YEAR ALONE IS A DATE TimelineJS takes, its month and day blank (PR #42's review): blank is the first, not month 0.
  const part=(v:unknown)=>v===undefined||v===null||(typeof v==='string'&&!v.trim())?1:numberIn(v);
  const y=numberIn(d.year),m=part(d.month),day=part(d.day);
  if(y===undefined||m===undefined||day===undefined||!Number.isInteger(y)||y<0||y>9999||!Number.isInteger(m)||!Number.isInteger(day))return undefined;
  const iso=`${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  return isDay(iso)?iso:undefined;
};
/** A TimelineJS file: its title, and each event a chapter with its dates, in the order of their dates. */
export function fromTimelineJS(raw:unknown):StoryDoc{
  if(!isRecord(raw)||!Array.isArray(raw.events))throw new Error('This is not a TimelineJS file: it has no events.');
  const title=isRecord(raw.title)?raw.title:{},t=isRecord(title.text)?title.text:{},mine=isRecord(title[PART])?title[PART]:undefined;
  const doc:StoryDoc={title:typeof t.headline==='string'?t.headline:'',chapters:[]};
  if(mine){for(const k of ['subtitle','byline','introduction'] as const)if(typeof mine[k]==='string')doc[k]=mine[k] as string;}
  else if(typeof t.text==='string'&&t.text)doc.introduction=t.text;
  const events=(raw.events as unknown[]).flatMap(e=>{
    if(!isRecord(e))return [];
    const text=isRecord(e.text)?e.text:{},date=isoOf(e.start_date),dateEnd=isoOf(e.end_date);
    return [{heading:typeof text.headline==='string'?text.headline:'',text:typeof text.text==='string'?text.text:'',
      ...(date?{date}:{}),...(date&&dateEnd&&dateEnd>date?{dateEnd}:{}),legs:[],layers:false} as StoryDocChapter];
  });
  doc.chapters=events.sort((a,b)=>(a.date??'').localeCompare(b.date??''));
  return doc;
}
