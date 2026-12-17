/** ANIMATED OPENING DIALOG (v0.2, 2026-12-16): launches once when Fieldwork is opened for the first time
 *  in a browser, and once whenever a newer version is loaded (including after accepting a service-worker
 *  update). Pure inline SVG + CSS entrance animation with a 24-hour valley horizon cycle (static under
 *  prefers-reduced-motion).
 *
 *  The banner depicts the field where public-health work happens — shaded hills and valley, dense stick-tree
 *  forest groves, branching village roads, multi-scale perspective houses with a designated Health Post,
 *  field vehicles and mobile clinic vans, villagers and health workers walking the roads, a 24-hour sun and
 *  yellow crescent moon sky cycle, and horizon satellites (with a crisp light outline at night) — behind
 *  Fieldwork's 5-node F emblem. */

export const SEEN_VERSION_KEY='fieldwork-seen-version-v1';

export type OpeningMode='first'|'update'|null;

export interface OpeningDecision {
  mode:OpeningMode;
  previousVersion:string|null;
}

export interface UpdateHighlight {
  title:string;
  detail:string;
}

export interface OpeningDialogOptions {
  version:string;
  mode:'first'|'update';
  previousVersion?:string|null;
  esc:(v:string)=>string;
  onOpenExamples:()=>void;
  onNewProject:()=>void;
  onOpenChangelog:()=>void;
  /** WHETHER THE FIRST-VISIT DIALOG OFFERS A WAY IN -- a worked example, a new project -- or only says what Fieldwork
   *  is and closes. **False unless the dialog opened by itself**, which is the whole of the rule.
   *
   *  The practitioner, 2026-12-17: *"Maybe the friendly dialog should not have those buttons in the first place."*
   *  They are the right on-ramp for somebody who has never been here and has nothing to lose. They are the wrong thing
   *  in a dialog a person summoned from the mark or from Help, over a canvas they are working on: an informational
   *  dialog with two state-changing actions in it. Neither action loses work today -- `openWorkflow` saves first and
   *  the project dialog asks -- so this is the shape of it and not a measured defect, which is why it is said here.
   *
   *  Only `maybeOpenOpeningDialog` passes it, so a caller that has not thought about it gets the quiet dialog. The
   *  update mode has never offered a way in and is untouched. */
  offerAWayIn?:boolean;
  storage?:Pick<Storage,'getItem'|'setItem'>|null;
}

export type BannerTheme='light'|'dark'|'contrast';

export interface FieldBannerFrameOptions {
  t?:number;
  cycleTime?:number;
  theme?:BannerTheme;
}

const RECOVERY_OR_PLAYBACK=/(?:^|[?&])(?:playback=1|reset-cache=1|forget-datasets|forget-everything)(?:=|&|$)/;

/** Decide whether the opening dialog should open automatically for this load. */
export function decideOpeningMode(
  currentVersion:string,
  seenVersion:string|null,
  search='',
):OpeningDecision{
  const params=new URLSearchParams(search);
  const forced=params.get('welcome');
  if(forced==='1'||forced==='first')return {mode:'first',previousVersion:seenVersion};
  if(forced==='update')return {mode:'update',previousVersion:seenVersion};
  if(RECOVERY_OR_PLAYBACK.test(search))return {mode:null,previousVersion:seenVersion};
  const seen=seenVersion?.trim()||null;
  if(!seen)return {mode:'first',previousVersion:null};
  if(seen!==currentVersion)return {mode:'update',previousVersion:seen};
  return {mode:null,previousVersion:seen};
}

function stripInlineMarkdown(text:string):string{
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
    .replace(/\*\*([^*]+)\*\*/g,'$1')
    .replace(/\*([^*]+)\*/g,'$1')
    .replace(/`([^`]+)`/g,'$1')
    .replace(/\s+/g,' ')
    .trim();
}

/** Extract concise `{title, detail}` highlights from a CHANGELOG.md release section. */
export function extractUpdateHighlights(markdown:string,limit=4):UpdateHighlight[]{
  const items:UpdateHighlight[]=[];
  const lines=markdown.split(/\r?\n/);
  let current='';
  const flush=()=>{
    if(!current)return;
    const raw=current.trim();
    current='';
    if(!raw)return;
    const bold=raw.match(/^\*\*([^*]+)\*\*\s*(.*)$/);
    if(bold){
      const title=stripInlineMarkdown(bold[1]!).replace(/[.:]+$/,'');
      const detail=stripInlineMarkdown(bold[2]!);
      if(title)items.push({title,detail:detail||title});
      return;
    }
    const clean=stripInlineMarkdown(raw);
    const dot=clean.indexOf('. ');
    if(dot>0&&dot<90){
      items.push({title:clean.slice(0,dot),detail:clean.slice(dot+2)});
    }else if(clean){
      items.push({title:clean,detail:''});
    }
  };
  for(const line of lines){
    if(/^\s*[-*]\s+/.test(line)){
      flush();
      current=line.replace(/^\s*[-*]\s+/,'');
    }else if(/^\s+\S/.test(line)&&current){
      current+=' '+line.trim();
    }else if(!line.trim()){
      flush();
    }
  }
  flush();
  return items.slice(0,limit);
}

const FIRST_PILLARS:readonly {title:string;detail:string}[]=[
  {
    title:'Runs on this browser',
    detail:'Data, geometry, and reasoning stay in your browser — works offline once loaded.',
  },
  {
    title:'Connect your data inputs, process and outputs to answer questions',
    detail:'Compose your problem-solving steps on the canvas and link them with lines so data flows from input to map, chart, or write-up — each step keeping its own receipt.',
  },
  {
    title:'Share learning with your co-workers',
    detail:'Back up an investigation as a private file only the people you choose can open, or work on a shared project together so your team can check, learn from, and build on each workflow.',
  },
];

function stickTree(x:number,y:number,s:number,color:string,variant:number):string{
  const h=15*s,top=y-h;
  if(variant%3===0){
    return `<g stroke="${color}" stroke-width="${(1.15*Math.sqrt(s)).toFixed(2)}" stroke-linecap="round" fill="none">`
      +`<path d="M${x.toFixed(1)} ${y.toFixed(1)} V${(top+2.5*s).toFixed(1)} `
      +`M${x.toFixed(1)} ${(y-6.5*s).toFixed(1)} L${(x-3.6*s).toFixed(1)} ${(y-11.2*s).toFixed(1)} `
      +`M${x.toFixed(1)} ${(y-8.0*s).toFixed(1)} L${(x+3.4*s).toFixed(1)} ${(y-12.2*s).toFixed(1)} `
      +`M${(x-1.8*s).toFixed(1)} ${(y-9.0*s).toFixed(1)} L${(x-0.3*s).toFixed(1)} ${(top+0.5*s).toFixed(1)}"/></g>`;
  }
  const w1=4.2*s,w2=3.2*s,w3=2.0*s;
  return `<g stroke="${color}" stroke-width="${(1.08*Math.sqrt(s)).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" fill="none">`
    +`<path d="M${x.toFixed(1)} ${y.toFixed(1)} V${top.toFixed(1)} `
    +`M${(x-w1).toFixed(1)} ${(y-4.2*s).toFixed(1)} L${x.toFixed(1)} ${(y-7.4*s).toFixed(1)} L${(x+w1).toFixed(1)} ${(y-4.2*s).toFixed(1)} `
    +`M${(x-w2).toFixed(1)} ${(y-7.8*s).toFixed(1)} L${x.toFixed(1)} ${(y-10.8*s).toFixed(1)} L${(x+w2).toFixed(1)} ${(y-7.8*s).toFixed(1)} `
    +`M${(x-w3).toFixed(1)} ${(y-11.2*s).toFixed(1)} L${x.toFixed(1)} ${(y-13.6*s).toFixed(1)} L${(x+w3).toFixed(1)} ${(y-11.2*s).toFixed(1)}"/></g>`;
}

interface HouseSpec {x:number;y:number;s:number;w?:number;h?:number;roofColor:string;chimney?:boolean;flip?:boolean;winFill?:string}

function villageHouse({x,y,s,w=18,h=11,roofColor,chimney=false,flip=false,winFill='var(--od-window)'}:HouseSpec):string{
  const W=w*s,H=h*s,sideW=7.5*s,ridgeH=6.8*s,dx=flip?-1:1;
  const x0=x-W/2,x1=x+W/2,y0=y-H;
  const sx=flip?x0-sideW:x1+sideW,rx=flip?x-sideW*0.88:x+sideW*0.88,ry=y0-ridgeH;
  const sideWall=flip
    ?`M${x0.toFixed(1)} ${y.toFixed(1)} L${sx.toFixed(1)} ${(y-1.5*s).toFixed(1)} V${(y0-1.5*s).toFixed(1)} L${x0.toFixed(1)} ${y0.toFixed(1)} Z`
    :`M${x1.toFixed(1)} ${y.toFixed(1)} L${sx.toFixed(1)} ${(y-1.5*s).toFixed(1)} V${(y0-1.5*s).toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} Z`;
  const roofSide=flip
    ?`M${(x0-1.2*s).toFixed(1)} ${(y0+0.6*s).toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${rx.toFixed(1)} ${(ry-1.2*s).toFixed(1)} L${(sx-1.0*s).toFixed(1)} ${(y0-1.0*s).toFixed(1)} Z`
    :`M${(x1+1.2*s).toFixed(1)} ${(y0+0.6*s).toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${rx.toFixed(1)} ${(ry-1.2*s).toFixed(1)} L${(sx+1.0*s).toFixed(1)} ${(y0-1.0*s).toFixed(1)} Z`;
  const roofFront=`M${(x0-1.5*s).toFixed(1)} ${(y0+0.8*s).toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${(x1+1.5*s).toFixed(1)} ${(y0+0.8*s).toFixed(1)}`;
  const door=s>=0.72
    ?`<rect x="${(x-1.9*s).toFixed(1)}" y="${(y-5.4*s).toFixed(1)}" width="${(3.8*s).toFixed(1)}" height="${(5.4*s).toFixed(1)}" rx="${(0.5*s).toFixed(1)}" fill="${roofColor}" opacity="0.72"/>`:'';
  const wins=s>=0.6
    ?`<rect class="od-win-rect" x="${(x0+2.6*s).toFixed(1)}" y="${(y0+2.8*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(2.6*s).toFixed(1)}" rx="0.4" fill="${winFill}"/>`
      +`<rect class="od-win-rect" x="${(x1-5.2*s).toFixed(1)}" y="${(y0+2.8*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(2.6*s).toFixed(1)}" rx="0.4" fill="${winFill}"/>`
    :`<rect class="od-win-rect" x="${(x-1.2*s).toFixed(1)}" y="${(y0+3.0*s).toFixed(1)}" width="${(2.4*s).toFixed(1)}" height="${(2.4*s).toFixed(1)}" fill="${winFill}"/>`;
  const sideWin=s>=0.85
    ?`<rect class="od-win-rect" x="${(flip?sx+2.2*s:x1+2.2*s).toFixed(1)}" y="${(y0+2.2*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(2.6*s).toFixed(1)}" fill="${winFill}" opacity="0.88"/>`:'';
  const chim=chimney
    ?`<rect x="${(x+dx*3.4*s).toFixed(1)}" y="${(ry-1.6*s).toFixed(1)}" width="${(2.2*s).toFixed(1)}" height="${(4.2*s).toFixed(1)}" fill="${roofColor}"/>`:'';
  return `<g>${chim}`
    +`<path d="${sideWall}" fill="var(--od-house-shade)" stroke="${roofColor}" stroke-width="${(0.85*Math.sqrt(s)).toFixed(2)}" stroke-linejoin="round"/>${sideWin}`
    +`<path d="M${x0.toFixed(1)} ${y.toFixed(1)} V${y0.toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} V${y.toFixed(1)} Z" fill="var(--od-house-wall)" stroke="${roofColor}" stroke-width="${(0.95*Math.sqrt(s)).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="${roofSide}" fill="${roofColor}" stroke="${roofColor}" stroke-width="${(0.8*Math.sqrt(s)).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="${roofFront}" fill="none" stroke="${roofColor}" stroke-width="${(1.7*Math.sqrt(s)).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`
    +`${door}${wins}</g>`;
}

function healthPost(x:number,y:number,s=0.96,winFill='var(--od-window)'):string{
  const W=32*s,H=14.5*s,sideW=10*s,ridgeH=7.5*s;
  const x0=x-W/2,x1=x+W/2,y0=y-H,sx=x1+sideW,rx=x+sideW*0.85,ry=y0-ridgeH;
  return `<g>`
    +`<path d="M${x1.toFixed(1)} ${y.toFixed(1)} L${sx.toFixed(1)} ${(y-1.8*s).toFixed(1)} V${(y0-1.8*s).toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} Z" fill="var(--od-house-shade)" stroke="var(--od-clinic-roof)" stroke-width="${(0.95*s).toFixed(2)}" stroke-linejoin="round"/>`
    +`<rect class="od-win-rect" x="${(x1+2.4*s).toFixed(1)}" y="${(y0+3.2*s).toFixed(1)}" width="${(3.2*s).toFixed(1)}" height="${(3.4*s).toFixed(1)}" rx="0.4" fill="${winFill}"/>`
    +`<rect class="od-win-rect" x="${(x1+6.4*s).toFixed(1)}" y="${(y0+2.5*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(3.2*s).toFixed(1)}" rx="0.4" fill="${winFill}"/>`
    +`<path d="M${x0.toFixed(1)} ${y.toFixed(1)} V${y0.toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} V${y.toFixed(1)} Z" fill="var(--od-house-wall)" stroke="var(--od-clinic-roof)" stroke-width="${(1.15*s).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="M${(x1+1.4*s).toFixed(1)} ${(y0+0.8*s).toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${rx.toFixed(1)} ${(ry-1.4*s).toFixed(1)} L${(sx+1.2*s).toFixed(1)} ${(y0-1.0*s).toFixed(1)} Z" fill="var(--od-clinic-roof)" stroke="var(--od-clinic-roof)" stroke-width="${(0.9*s).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="M${(x0-1.8*s).toFixed(1)} ${(y0+0.9*s).toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${(x1+1.8*s).toFixed(1)} ${(y0+0.9*s).toFixed(1)}" fill="none" stroke="var(--od-clinic-roof)" stroke-width="${(2.0*s).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`
    +`<path d="M${(x-6.0*s).toFixed(1)} ${(y-7.2*s).toFixed(1)} H${(x+6.0*s).toFixed(1)}" stroke="var(--od-clinic-roof)" stroke-width="${(1.4*s).toFixed(2)}" stroke-linecap="round"/>`
    +`<rect x="${(x-4.2*s).toFixed(1)}" y="${(y-6.6*s).toFixed(1)}" width="${(8.4*s).toFixed(1)}" height="${(6.6*s).toFixed(1)}" rx="0.6" fill="var(--od-clinic-roof)" opacity="0.82"/>`
    +`<line x1="${x.toFixed(1)}" y1="${(y-6.6*s).toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--od-house-wall)" stroke-width="${(0.75*s).toFixed(2)}"/>`
    +`<rect x="${(x-6.0*s).toFixed(1)}" y="${y.toFixed(1)}" width="${(12.0*s).toFixed(1)}" height="${(1.8*s).toFixed(1)}" rx="0.4" fill="var(--od-house-shade)" stroke="var(--od-clinic-roof)" stroke-width="0.6"/>`
    +`<rect class="od-win-rect" x="${(x0+2.8*s).toFixed(1)}" y="${(y0+4.4*s).toFixed(1)}" width="${(4.4*s).toFixed(1)}" height="${(3.8*s).toFixed(1)}" rx="0.5" fill="${winFill}"/>`
    +`<rect class="od-win-rect" x="${(x1-7.2*s).toFixed(1)}" y="${(y0+4.4*s).toFixed(1)}" width="${(4.4*s).toFixed(1)}" height="${(3.8*s).toFixed(1)}" rx="0.5" fill="${winFill}"/>`
    +`<rect x="${(x-5.2*s).toFixed(1)}" y="${(ry+2.0*s).toFixed(1)}" width="${(10.4*s).toFixed(1)}" height="${(7.2*s).toFixed(1)}" rx="${(1.4*s).toFixed(1)}" fill="var(--od-clinic-badge)" stroke="var(--od-clinic-roof)" stroke-width="${(0.95*s).toFixed(2)}"/>`
    +`<path d="M${x.toFixed(1)} ${(ry+3.4*s).toFixed(1)} V${(ry+7.8*s).toFixed(1)} M${(x-2.2*s).toFixed(1)} ${(ry+5.6*s).toFixed(1)} H${(x+2.2*s).toFixed(1)}" stroke="var(--od-clinic-cross)" stroke-width="${(1.9*s).toFixed(2)}" stroke-linecap="round"/>`
    +`<line x1="${(x0-4.5*s).toFixed(1)}" y1="${(y+1.2*s).toFixed(1)}" x2="${(x0-4.5*s).toFixed(1)}" y2="${(y-8.2*s).toFixed(1)}" stroke="var(--od-clinic-roof)" stroke-width="${(1.1*s).toFixed(2)}" stroke-linecap="round"/>`
    +`<rect x="${(x0-7.6*s).toFixed(1)}" y="${(y-11.4*s).toFixed(1)}" width="${(6.2*s).toFixed(1)}" height="${(5.4*s).toFixed(1)}" rx="1" fill="var(--od-clinic-badge)" stroke="var(--od-clinic-roof)" stroke-width="${(0.9*s).toFixed(2)}"/>`
    +`<path d="M${(x0-4.5*s).toFixed(1)} ${(y-10.1*s).toFixed(1)} V${(y-7.3*s).toFixed(1)} M${(x0-5.9*s).toFixed(1)} ${(y-8.7*s).toFixed(1)} H${(x0-3.1*s).toFixed(1)}" stroke="var(--od-clinic-cross)" stroke-width="${(1.35*s).toFixed(2)}" stroke-linecap="round"/>`
    +`</g>`;
}

function staticPerson(x:number,y:number,s:number,pose:'stand'|'clipboard'='stand',accent=false):string{
  const col=accent?'var(--od-person-accent)':'var(--od-person)';
  const headR=1.65*s,neckY=y-8.2*s,hipY=y-4.0*s,sw=(1.35*Math.sqrt(s)).toFixed(2);
  const legs=`M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x-1.0*s).toFixed(1)} ${y.toFixed(1)} M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x+1.0*s).toFixed(1)} ${y.toFixed(1)}`;
  const arms=pose==='clipboard'
    ?`M${x.toFixed(1)} ${(neckY+1.2*s).toFixed(1)} L${(x+2.8*s).toFixed(1)} ${(neckY+2.6*s).toFixed(1)} M${x.toFixed(1)} ${(neckY+1.2*s).toFixed(1)} L${(x-1.6*s).toFixed(1)} ${(neckY+3.4*s).toFixed(1)}`
    :`M${x.toFixed(1)} ${(neckY+1.1*s).toFixed(1)} L${(x-1.9*s).toFixed(1)} ${(neckY+3.6*s).toFixed(1)} M${x.toFixed(1)} ${(neckY+1.1*s).toFixed(1)} L${(x+2.0*s).toFixed(1)} ${(neckY+3.4*s).toFixed(1)}`;
  const board=pose==='clipboard'
    ?`<rect x="${(x+2.4*s).toFixed(1)}" y="${(neckY+1.3*s).toFixed(1)}" width="${(1.8*s).toFixed(1)}" height="${(2.4*s).toFixed(1)}" rx="0.3" fill="var(--od-house-wall)" stroke="${col}" stroke-width="${(0.65*Math.sqrt(s)).toFixed(2)}"/>`:'';
  return `<g stroke="${col}" stroke-width="${sw}" stroke-linecap="round" fill="none">`
    +`<circle cx="${x.toFixed(1)}" cy="${(neckY-headR*1.05).toFixed(1)}" r="${headR.toFixed(2)}" fill="${col}" stroke="none"/>`
    +`<path d="M${x.toFixed(1)} ${neckY.toFixed(1)} V${hipY.toFixed(1)} ${legs} ${arms}"/>${board}</g>`;
}

type Pt=readonly [number,number];
type CubicSeg=readonly [Pt,Pt,Pt,Pt];

const ROAD_RIDGE:readonly CubicSeg[]=[
  [[106,96],[144,104],[184,108],[224,109]],
  [[224,109],[266,110],[310,106],[362,103]],
];
const ROAD_VALLEY:readonly CubicSeg[]=[
  [[52,124],[102,126],[158,131],[248,131]],
  [[248,131],[296,131],[356,128],[444,130]],
];
const ROAD_SPUR_LEFT:readonly CubicSeg[]=[
  [[224,148],[186,151],[142,158],[92,166]],
];
const ROAD_AVENUE:readonly CubicSeg[]=[
  [[251,112],[253,121],[250,130],[244,141]],
  [[244,141],[237,152],[226,161],[218,170]],
];

function evalCubic(seg:CubicSeg,t:number):{x:number;y:number;dx:number;dy:number}{
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=seg;
  const mt=1-t,mt2=mt*mt,t2=t*t;
  const x=mt2*mt*x0+3*mt2*t*x1+3*mt*t2*x2+t2*t*x3;
  const y=mt2*mt*y0+3*mt2*t*y1+3*mt*t2*y2+t2*t*y3;
  const dx=3*mt2*(x1-x0)+6*mt*t*(x2-x1)+3*t2*(x3-x2);
  const dy=3*mt2*(y1-y0)+6*mt*t*(y2-y1)+3*t2*(y3-y2);
  return {x,y,dx,dy};
}

function sampleRoad(chain:readonly CubicSeg[],u:number,reverse=false):{x:number;y:number;slopeDeg:number;dir:1|-1}{
  const clamped=Math.max(0,Math.min(0.999999,reverse?1-u:u));
  const scaled=clamped*chain.length;
  const idx=Math.min(chain.length-1,Math.floor(scaled));
  const localT=scaled-idx;
  const p=evalCubic(chain[idx]!,localT);
  const dx=reverse?-p.dx:p.dx;
  const dy=reverse?-p.dy:p.dy;
  const dir:1|-1=dx>=0?1:-1;
  const rawSlope=Math.max(-12,Math.min(12,Math.atan2(dy,Math.abs(dx)||1)*(180/Math.PI)));
  return {x:p.x,y:p.y,slopeDeg:dir===1?rawSlope:-rawSlope,dir};
}

function renderSun(x:number,y:number,rotDeg:number,opacity=1):string{
  let rays='';
  for(let i=0;i<8;i++){
    const a=((i*45+rotDeg)*Math.PI)/180;
    const x1=x+Math.cos(a)*9.8,y1=y+Math.sin(a)*9.8;
    const x2=x+Math.cos(a)*12.6,y2=y+Math.sin(a)*12.6;
    rays+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--od-sun)" stroke-width="1.25" stroke-linecap="round"/>`;
  }
  return `<g class="od-sun" opacity="${opacity.toFixed(2)}">`
    +`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="var(--od-sun-halo)"/>`
    +`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.2" fill="var(--od-sun)"/>`
    +`${rays}</g>`;
}

function renderMoon(x:number,y:number,opacity=1):string{
  return `<g class="od-moon" transform="translate(${x.toFixed(1)},${y.toFixed(1)})" opacity="${opacity.toFixed(2)}">`
    +`<circle cx="0.6" cy="-0.6" r="15" fill="var(--od-moon-halo)"/>`
    +`<circle cx="0.4" cy="-0.5" r="9.5" fill="var(--od-moon-halo)"/>`
    +`<path d="M 2.8 -7.6 A 7.8 7.8 0 1 0 8.0 4.2 A 6.1 6.1 0 1 1 2.8 -7.6 Z" fill="var(--od-moon)" stroke="var(--od-moon-rim)" stroke-width="0.85" stroke-linejoin="round"/>`
    +`</g>`;
}

function renderSatellite(u:number,yPeak:number,yEnds:number,dir:1|-1,scale:number,glintPhase:number,nightOutline:boolean):string{
  const t=dir===1?u:1-u;
  const x=-22+t*544;
  const parabola=4*t*(1-t);
  const y=yEnds-parabola*(yEnds-yPeak);
  const dydt=-4*(1-2*t)*(yEnds-yPeak);
  const dxdt=544;
  const angle=Math.atan2(dydt*dir,dxdt*dir)*(180/Math.PI);
  const glint=0.45+0.55*Math.pow(Math.max(0,Math.sin(glintPhase)),4);

  const tTrail1=Math.max(0,Math.min(1,t-dir*0.095));
  const tTrail2=Math.max(0,Math.min(1,t-dir*0.048));
  const xT1=-22+tTrail1*544,yT1=yEnds-4*tTrail1*(1-tTrail1)*(yEnds-yPeak);
  const xT2=-22+tTrail2*544,yT2=yEnds-4*tTrail2*(1-tTrail2)*(yEnds-yPeak);

  const trackColor=nightOutline?'rgba(236, 252, 245, 0.58)':'var(--od-sat-track)';
  const outlineColor=nightOutline?'#eefcf6':'var(--od-sat-bus)';
  const outlineW=nightOutline?'1.05':'0.65';
  const wingFill=nightOutline?'#5cc4a7':'var(--od-sat-wing)';
  const busFill=nightOutline?'#326e5d':'var(--od-sat-bus)';
  const nightHalo=nightOutline?`<ellipse cx="0" cy="0" rx="14.5" ry="5.5" fill="#e8fcf4" opacity="0.16"/>`:'';

  return `<g class="od-satellite${nightOutline?' od-satellite-night':''}">`
    +`<path d="M ${xT1.toFixed(1)} ${yT1.toFixed(1)} Q ${xT2.toFixed(1)} ${yT2.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}" stroke="${trackColor}" stroke-width="${nightOutline?'1.1':'0.95'}" stroke-dasharray="2.4 2.6" fill="none"/>`
    +`<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(dir===1?angle:angle-180).toFixed(1)}) scale(${scale})">`
    +nightHalo
    +`<line x1="-4.0" y1="0" x2="4.0" y2="0" stroke="${outlineColor}" stroke-width="${nightOutline?'1.35':'0.9'}"/>`
    +`<rect x="-12.0" y="-1.7" width="8.2" height="3.4" rx="0.55" fill="${wingFill}" stroke="${outlineColor}" stroke-width="${outlineW}"/>`
    +`<line x1="-7.9" y1="-1.7" x2="-7.9" y2="1.7" stroke="${outlineColor}" stroke-width="0.65"/>`
    +`<rect x="3.8" y="-1.7" width="8.2" height="3.4" rx="0.55" fill="${wingFill}" stroke="${outlineColor}" stroke-width="${outlineW}"/>`
    +`<line x1="7.9" y1="-1.7" x2="7.9" y2="1.7" stroke="${outlineColor}" stroke-width="0.65"/>`
    +`<rect x="-2.6" y="-2.4" width="5.2" height="4.8" rx="0.9" fill="${busFill}" stroke="${outlineColor}" stroke-width="${outlineW}"/>`
    +`<path d="M -1.6 2.5 Q 0 4.3 1.6 2.5" stroke="${outlineColor}" stroke-width="${nightOutline?'1.05':'0.85'}" fill="none"/>`
    +`<line x1="0" y1="2.4" x2="0" y2="4.7" stroke="${outlineColor}" stroke-width="${nightOutline?'1.0':'0.75'}"/>`
    +`<circle cx="1.2" cy="-0.8" r="${(0.95+glint*0.75).toFixed(2)}" fill="${nightOutline?'#fff5b8':'var(--od-sat-glint)'}" opacity="${glint.toFixed(2)}"/>`
    +`</g></g>`;
}

interface CarSpec {
  x:number;y:number;dir:1|-1;slopeDeg:number;s:number;
  kind:'suv'|'alt'|'van';headlights:boolean;wheelRot:number;uid:string;
}

function renderCar({x,y,dir,slopeDeg,s,kind,headlights,wheelRot,uid}:CarSpec):string{
  const isVan=kind==='van';
  const fill=isVan?'var(--od-car-van)':(kind==='alt'?'var(--od-car-alt)':'var(--od-car-body)');
  const stroke=isVan?'var(--od-clinic-roof)':fill;
  const beam=headlights?`<polygon class="od-headlight" points="8.8,-2.8 27,-7.2 27,1.4 8.8,-0.8" fill="url(#headlight-${uid})"/>`:'';
  const body=isVan
    ?`<path d="M -8.6 -1.4 V -6.8 Q -8.6 -8.4 -7.0 -8.4 H 3.2 L 6.8 -5.0 L 8.4 -4.4 V -1.4 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.95" stroke-linejoin="round"/>`
      +`<line x1="-8.2" y1="-3.6" x2="8.1" y2="-3.6" stroke="var(--od-clinic-roof)" stroke-width="0.9"/>`
      +`<rect x="1.8" y="-7.4" width="3.8" height="2.4" rx="0.4" fill="var(--od-window)"/>`
      +`<path d="M -3.5 -6.9 V -4.5 M -4.7 -5.7 H -2.3" stroke="var(--od-clinic-cross)" stroke-width="1.15" stroke-linecap="round"/>`
    :`<path d="M -8.2 -1.4 V -4.6 L -5.4 -4.9 L -3.4 -7.8 H 2.8 L 5.2 -4.8 L 8.2 -4.1 V -1.4 Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round"/>`
      +`<path d="M -2.8 -7.1 H 2.2 L 4.0 -4.9 H -4.4 Z" fill="var(--od-house-wall)" opacity="0.88"/>`
      +`<line x1="-3.6" y1="-8.4" x2="2.6" y2="-8.4" stroke="${stroke}" stroke-width="0.75" stroke-linecap="round"/>`;
  const spokeA=(wheelRot%360).toFixed(0);
  return `<g class="od-car" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${slopeDeg.toFixed(1)}) scale(${(dir*s).toFixed(3)},${s.toFixed(3)})">`
    +beam+body
    +`<g transform="translate(-4.8,-1.4) rotate(${spokeA})"><circle r="1.85" fill="var(--od-wheel)"/><circle r="0.65" fill="var(--od-house-wall)"/></g>`
    +`<g transform="translate(4.8,-1.4) rotate(${spokeA})"><circle r="1.85" fill="var(--od-wheel)"/><circle r="0.65" fill="var(--od-house-wall)"/></g>`
    +`</g>`;
}

interface WalkerSpec {
  x:number;y:number;dir:1|-1;s:number;phase:number;accent?:boolean;clipboard?:boolean;
}

function renderWalker({x,y,dir,s,phase,accent=false,clipboard=false}:WalkerSpec):string{
  const col=accent?'var(--od-person-accent)':'var(--od-person)';
  const swing=Math.sin(phase);
  const bob=Math.abs(Math.cos(phase))*0.42*s;
  const headR=1.65*s,neckY=-8.2*s-bob,hipY=-4.0*s-bob;
  const sw=(1.35*Math.sqrt(s)).toFixed(2);
  const foot1X=(swing*2.35*s).toFixed(2),foot1Y=(-Math.max(0,-swing)*0.45*s).toFixed(2);
  const foot2X=(-swing*2.35*s).toFixed(2),foot2Y=(-Math.max(0,swing)*0.45*s).toFixed(2);
  const arm1X=(-swing*2.0*s).toFixed(2);
  const arm2X=clipboard?(2.7*s).toFixed(2):(swing*2.0*s).toFixed(2);
  const armY=(neckY+3.5*s).toFixed(2),shY=(neckY+1.1*s).toFixed(2);
  const board=clipboard
    ?`<rect x="${(2.3*s).toFixed(2)}" y="${(neckY+1.2*s).toFixed(2)}" width="${(1.8*s).toFixed(2)}" height="${(2.4*s).toFixed(2)}" rx="0.3" fill="var(--od-house-wall)" stroke="${col}" stroke-width="${(0.65*Math.sqrt(s)).toFixed(2)}"/>`:'';
  return `<g class="od-walker" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${dir},1)" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" fill="none">`
    +`<circle cx="0" cy="${(neckY-headR*1.05).toFixed(2)}" r="${headR.toFixed(2)}" fill="${col}" stroke="none"/>`
    +`<path d="M 0 ${neckY.toFixed(2)} V ${hipY.toFixed(2)} M 0 ${hipY.toFixed(2)} L ${foot1X} ${foot1Y} M 0 ${hipY.toFixed(2)} L ${foot2X} ${foot2Y} M 0 ${shY} L ${arm1X} ${armY} M 0 ${shY} L ${arm2X} ${(clipboard?neckY+2.5*s:neckY+3.5*s).toFixed(2)}"/>`
    +`${board}</g>`;
}

interface DynamicFrame {
  duskOpacity:number;
  nightOpacity:number;
  washOpacity:number;
  starOpacities:number[];
  isNightLights:boolean;
  celestialHtml:string;
  satellitesHtml:string;
  ridgeTrafficHtml:string;
  valleyTrafficHtml:string;
  walkersHtml:string;
}

const STARS:readonly (readonly [number,number,number])[]=[
  [28,16,0.9],[62,26,0.7],[96,14,1.05],[138,22,0.8],[174,12,0.95],[198,28,0.7],
  [304,14,0.9],[336,25,1.1],[374,13,0.75],[414,22,0.95],[452,15,1.0],[482,27,0.8],
];

function computeBannerFrame(uid:string,t:number,cycleTime:number,theme:BannerTheme):DynamicFrame{
  const c=((cycleTime%1)+1)%1;
  let nightAmt=0,duskAmt=0;
  if(c>=0.45&&c<0.60){
    const k=(c-0.45)/0.15;
    duskAmt=Math.sin(k*Math.PI)*0.36;
    nightAmt=Math.max(0,(c-0.50)/0.10)*0.72;
  }else if(c>=0.60&&c<0.88){
    nightAmt=0.72;
  }else if(c>=0.88){
    const k=(c-0.88)/0.12;
    nightAmt=(1-k)*0.72;
    duskAmt=Math.sin(k*Math.PI)*0.28;
  }else if(c<0.08){
    duskAmt=(1-c/0.08)*0.18;
  }
  if(theme==='contrast'){nightAmt=0;duskAmt=0;}

  const isNightLights=nightAmt>0.20||theme==='dark';
  const isNightSatellite=(nightAmt>0.18||theme==='dark')&&theme!=='contrast';

  const starBase=theme==='dark'?Math.max(0.55,nightAmt*1.3):Math.max(0,(nightAmt-0.15)*1.45);
  const starOpacities=STARS.map((_,idx)=>starBase*(0.55+0.45*Math.sin(t*2.1+idx*1.7)));

  let celestialHtml='';
  if(c<=0.56){
    const u=c/0.56;
    const sx=44+u*412;
    const sy=68-4*u*(1-u)*50;
    const op=u<0.08?u/0.08:(u>0.90?(1-u)/0.10:1);
    celestialHtml+=renderSun(sx,sy,t*5,Math.max(0,Math.min(1,op)));
  }
  if(c>=0.48||c<=0.06){
    const raw=c>=0.48?(c-0.48)/0.58:(c+0.52)/0.58;
    const u=Math.max(0,Math.min(1,raw));
    const mx=54+u*392;
    const my=66-4*u*(1-u)*46;
    const op=u<0.10?u/0.10:(u>0.90?(1-u)/0.10:1);
    celestialHtml+=renderMoon(mx,my,Math.max(0,Math.min(1,op)));
  }

  const uSat1=((t*0.048)+0.16)%1;
  const uSat2=((t*0.036)+0.62)%1;
  const satellitesHtml=renderSatellite(uSat1,11,44,1,0.92,t*2.4,isNightSatellite)
    +renderSatellite(uSat2,18,48,-1,0.76,t*1.9+1.4,isNightSatellite);

  const uRidge=((t*0.038)+0.25)%1;
  const pRidge=sampleRoad(ROAD_RIDGE,uRidge,false);
  const ridgeTrafficHtml=renderCar({
    x:pRidge.x,y:pRidge.y-0.6,dir:pRidge.dir,slopeDeg:pRidge.slopeDeg,
    s:0.46,kind:'alt',headlights:isNightLights,wheelRot:t*220,uid,
  });

  const uVan=((t*0.052)+0.18)%1;
  const pVan=sampleRoad(ROAD_VALLEY,uVan,false);
  let valleyTrafficHtml=renderCar({
    x:pVan.x,y:pVan.y+0.8,dir:pVan.dir,slopeDeg:pVan.slopeDeg,
    s:0.82,kind:'van',headlights:isNightLights,wheelRot:t*260,uid,
  });
  if(nightAmt<0.55){
    const uSuv=((t*0.044)+0.64)%1;
    const pSuv=sampleRoad(ROAD_VALLEY,uSuv,true);
    valleyTrafficHtml+=renderCar({
      x:pSuv.x,y:pSuv.y-0.6,dir:pSuv.dir,slopeDeg:pSuv.slopeDeg,
      s:0.76,kind:'suv',headlights:isNightLights,wheelRot:t*240,uid,
    });
  }

  const w1u=0.22+((t*0.018)%0.34);
  const w1p=sampleRoad(ROAD_VALLEY,w1u,false);
  const w2u=0.60+((t*0.015+0.11)%0.28);
  const w2p=sampleRoad(ROAD_VALLEY,w2u,false);
  const w3u=(t*0.026+0.42)%1;
  const w3p=sampleRoad(ROAD_AVENUE,w3u,true);
  const w3s=0.60+(1-w3u)*0.52;
  const w4u=(t*0.022+0.20)%1;
  const w4p=sampleRoad(ROAD_SPUR_LEFT,w4u,false);
  const w4s=0.94+w4u*0.20;

  const walkersHtml=[
    renderWalker({x:w1p.x,y:w1p.y+1.8,dir:1,s:0.80,phase:t*5.6}),
    renderWalker({x:w2p.x,y:w2p.y+1.7,dir:1,s:0.82,phase:t*5.2+1.3,accent:true,clipboard:true}),
    renderWalker({x:w3p.x-2.2,y:w3p.y,dir:1,s:w3s,phase:t*5.8+2.1}),
    renderWalker({x:w4p.x,y:w4p.y+1.4,dir:-1,s:w4s,phase:t*5.4+0.7,accent:true,clipboard:true}),
  ].join('');

  return {
    duskOpacity:duskAmt,
    nightOpacity:theme==='dark'?nightAmt*0.45:nightAmt,
    washOpacity:theme==='dark'?nightAmt*0.20:nightAmt*0.34,
    starOpacities,
    isNightLights,
    celestialHtml,
    satellitesHtml,
    ridgeTrafficHtml,
    valleyTrafficHtml,
    walkersHtml,
  };
}

const MID_TREES:readonly [number,number,number][]=[
  [6,90,0.78],[15,87,0.82],[25,84,0.74],[34,82,0.84],[44,81,0.76],[53,83,0.74],[63,84,0.80],
  [72,87,0.72],[81,89,0.78],[91,92,0.70],[14,99,0.84],[24,96,0.80],[34,94,0.82],[45,96,0.76],
  [56,98,0.78],[67,100,0.74],[8,108,0.86],[20,106,0.82],[32,105,0.80],[44,107,0.76],
  [148,96,0.66],[158,99,0.64],[168,102,0.62],[204,102,0.60],[214,104,0.58],
  [324,101,0.62],[334,98,0.66],[344,95,0.70],[356,92,0.74],[368,89,0.76],[380,86,0.80],
  [392,84,0.76],[404,83,0.84],[416,83,0.78],[428,85,0.82],[440,87,0.76],[452,89,0.84],
  [464,91,0.78],[476,93,0.82],[488,95,0.80],[438,97,0.80],[452,100,0.84],[466,102,0.84],[480,104,0.86],[493,106,0.86],
];

const NEAR_TREES:readonly [number,number,number][]=[
  [8,144,1.16],[20,138,1.08],[34,146,1.12],[14,158,1.26],[28,164,1.20],[48,154,1.04],
  [452,144,1.06],[466,138,1.14],[480,146,1.22],[493,156,1.28],[468,162,1.18],[440,158,1.04],
];

/** Pure SVG markup for the shaded valley, stick-tree forest, village roads, Health Post, 24-hour horizon, and Fieldwork 5-node F emblem. */
export function fieldBannerSvg(uid='od',opts:FieldBannerFrameOptions={}):string{
  const theme=opts.theme??'light';
  const t=opts.t??0;
  const cycleTime=opts.cycleTime??(theme==='dark'?0.66:0.38);
  const frame=computeBannerFrame(uid,t,cycleTime,theme);
  const winFill=frame.isNightLights?'var(--od-window-lit)':'var(--od-window)';

  const midTrees=MID_TREES.map((tr,i)=>stickTree(tr[0],tr[1],tr[2],'var(--od-tree-mid)',i+1)).join('');
  const nearTrees=NEAR_TREES.map((tr,i)=>stickTree(tr[0],tr[1],tr[2],'var(--od-tree-near)',i+2)).join('');

  const bgVillage=[
    villageHouse({x:112,y:92,s:0.56,w:16,h:10,roofColor:'var(--od-roof-far)',winFill}),
    villageHouse({x:127,y:95,s:0.54,w:15,h:9,roofColor:'var(--od-roof-warm)',flip:true,winFill}),
    villageHouse({x:184,y:105,s:0.58,w:16,h:10,roofColor:'var(--od-roof-far)',winFill}),
    villageHouse({x:244,y:104,s:0.56,w:16,h:10,roofColor:'var(--od-roof-warm)',flip:true,winFill}),
    villageHouse({x:294,y:103,s:0.58,w:16,h:10,roofColor:'var(--od-roof-far)',winFill}),
    villageHouse({x:356,y:99,s:0.60,w:17,h:10,roofColor:'var(--od-roof-warm)',flip:true,winFill}),
  ].join('');

  const midVillage=[
    villageHouse({x:74,y:118,s:0.80,w:18,h:11,roofColor:'var(--od-roof-mid)',chimney:true,winFill}),
    villageHouse({x:102,y:115,s:0.76,w:16,h:10,roofColor:'var(--od-roof-warm)',flip:true,winFill}),
    villageHouse({x:132,y:121,s:0.84,w:20,h:11,roofColor:'var(--od-roof-mid)',winFill}),
    villageHouse({x:164,y:125,s:0.78,w:16,h:10,roofColor:'var(--od-roof-mid)',flip:true,winFill}),
    villageHouse({x:208,y:123,s:0.78,w:17,h:10,roofColor:'var(--od-roof-warm)',winFill}),
    healthPost(296,126,0.96,winFill),
    villageHouse({x:368,y:118,s:0.78,w:17,h:10,roofColor:'var(--od-roof-mid)',flip:true,winFill}),
    villageHouse({x:398,y:121,s:0.84,w:19,h:11,roofColor:'var(--od-roof-warm)',chimney:true,winFill}),
    villageHouse({x:428,y:125,s:0.76,w:16,h:10,roofColor:'var(--od-roof-mid)',winFill}),
  ].join('');

  const fgVillage=[
    villageHouse({x:88,y:152,s:1.15,w:22,h:13,roofColor:'var(--od-roof-near)',chimney:true,winFill}),
    villageHouse({x:132,y:159,s:1.02,w:19,h:11,roofColor:'var(--od-roof-warm)',flip:true,winFill}),
    villageHouse({x:404,y:152,s:1.15,w:22,h:13,roofColor:'var(--od-roof-near)',chimney:true,flip:true,winFill}),
    villageHouse({x:362,y:159,s:1.00,w:18,h:11,roofColor:'var(--od-roof-mid)',winFill}),
  ].join('');

  const clinicGreeters=[
    staticPerson(278,128,0.82,'stand',false),
    staticPerson(286,128,0.84,'clipboard',true),
  ].join('');

  const starsHtml=STARS.map(([sx,sy,sr],idx)=>
    `<circle class="od-star" cx="${sx}" cy="${sy}" r="${sr}" fill="#fff7d6" opacity="${(frame.starOpacities[idx]??0).toFixed(2)}"/>`,
  ).join('');

  const lx=223,ly=17;
  const logo=`<g class="od-fade" style="--d:.20s">`
    +`<rect x="${lx-5}" y="${ly-5}" width="64" height="64" rx="18" fill="var(--od-halo)"/>`
    +`<rect x="${lx-5}" y="${ly-5}" width="64" height="64" rx="18" fill="none" stroke="var(--line)" stroke-width="1"/>`
    +`</g><g transform="translate(${lx},${ly}) scale(1.35)">`
    +`<rect width="40" height="40" rx="10.74" fill="var(--accent)"/>`
    +`<g fill="none" stroke="var(--accent-contrast)" stroke-width="2.55" stroke-linecap="round" stroke-linejoin="round">`
    +`<path class="od-mark-path" d="M11.8 29.2 V10.8 H29.2 M11.8 20 H23.6"/>`
    +`<circle class="od-mark-dot" style="--d:.76s" cx="11.8" cy="10.8" r="3.05" fill="var(--accent)" stroke-width="2.35"/>`
    +`<circle class="od-mark-dot" style="--d:.84s" cx="11.8" cy="20" r="3.05" fill="var(--accent)" stroke-width="2.35"/>`
    +`<circle class="od-mark-dot" style="--d:.92s" cx="11.8" cy="29.2" r="3.05" fill="var(--accent)" stroke-width="2.35"/>`
    +`<circle class="od-mark-dot" style="--d:.98s" cx="29.2" cy="10.8" r="3.35" fill="var(--accent-contrast)" stroke="none"/>`
    +`<circle class="od-mark-dot" style="--d:1.05s" cx="23.6" cy="20" r="3.35" fill="var(--accent-contrast)" stroke="none"/>`
    +`</g></g>`;

  return `<svg class="od-banner-svg" viewBox="0 0 500 168" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">`
    +`<defs>`
    +`<linearGradient id="sky-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--od-sky-top)"/><stop offset="100%" stop-color="var(--od-sky-bot)"/></linearGradient>`
    +`<linearGradient id="h1-${uid}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0%" stop-color="var(--od-hill-1a)"/><stop offset="100%" stop-color="var(--od-hill-1b)"/></linearGradient>`
    +`<linearGradient id="h2-${uid}" x1="0.1" y1="0" x2="0.7" y2="1"><stop offset="0%" stop-color="var(--od-hill-2a)"/><stop offset="100%" stop-color="var(--od-hill-2b)"/></linearGradient>`
    +`<linearGradient id="h3-${uid}" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0%" stop-color="var(--od-hill-3a)"/><stop offset="100%" stop-color="var(--od-hill-3b)"/></linearGradient>`
    +`<linearGradient id="h4-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--od-hill-4a)"/><stop offset="100%" stop-color="var(--od-hill-4b)"/></linearGradient>`
    +`<linearGradient id="headlight-${uid}" x1="0" y1="0.5" x2="1" y2="0.5"><stop offset="0%" stop-color="#ffe79e" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffe79e" stop-opacity="0"/></linearGradient>`
    +`</defs>`
    +`<rect width="500" height="168" fill="url(#sky-${uid})"/>`
    +`<rect id="od-sky-dusk-${uid}" width="500" height="168" fill="#e59856" opacity="${frame.duskOpacity.toFixed(3)}"/>`
    +`<rect id="od-sky-night-${uid}" width="500" height="168" fill="#0d1b1a" opacity="${frame.nightOpacity.toFixed(3)}"/>`
    +`<g id="od-stars-${uid}">${starsHtml}</g>`
    +`<g id="od-celestial-${uid}" class="od-fade" style="--d:.16s">${frame.celestialHtml}</g>`
    +`<g id="od-satellites-${uid}" class="od-fade" style="--d:.24s">${frame.satellitesHtml}</g>`
    +`<g class="od-hill" style="--d:.04s">`
    +`<path d="M -8 70 C 44 36, 104 40, 166 66 C 206 83, 234 89, 252 90 C 274 88, 306 79, 350 56 C 404 28, 452 38, 508 60 L 508 172 L -8 172 Z" fill="url(#h1-${uid})"/>`
    +`<path d="M 70 46 C 112 48, 148 60, 180 74 L 142 84 C 110 66, 88 54, 70 46 Z" fill="var(--od-hill-1b)" opacity="0.6"/>`
    +`<path d="M 412 40 C 446 42, 476 50, 508 60 L 508 82 C 474 68, 444 52, 412 40 Z" fill="var(--od-hill-1b)" opacity="0.6"/>`
    +`<path class="od-draw" style="--len:580;--d:.08s" d="M -8 70 C 44 36, 104 40, 166 66 C 206 83, 234 89, 252 90 C 274 88, 306 79, 350 56 C 404 28, 452 38, 508 60" stroke="var(--od-ridge-stroke)" stroke-width="1"/>`
    +`</g>`
    +`<g class="od-hill" style="--d:.14s">`
    +`<path d="M -8 92 C 58 70, 134 76, 206 98 C 228 104, 244 105, 260 103 C 290 100, 348 70, 422 72 C 458 73, 484 82, 508 88 L 508 172 L -8 172 Z" fill="url(#h2-${uid})"/>`
    +`<path class="od-draw" style="--len:580;--d:.18s" d="M -8 92 C 58 70, 134 76, 206 98 C 228 104, 244 105, 260 103 C 290 100, 348 70, 422 72 C 458 73, 484 82, 508 88" stroke="var(--od-ridge-stroke)" stroke-width="1"/>`
    +`</g>`
    +`<g class="od-draw" style="--len:400;--d:.30s" fill="none" stroke-linecap="round">`
    +`<path d="M 106 96 C 144 104, 184 108, 224 109 C 266 110, 310 106, 362 103" stroke="var(--od-road-mid)" stroke-width="2.6"/>`
    +`<path d="M 106 96 C 144 104, 184 108, 224 109 C 266 110, 310 106, 362 103" stroke="var(--od-road-edge)" stroke-width="0.65" stroke-dasharray="3 3"/>`
    +`</g>`
    +`<g id="od-ridge-traffic-${uid}" class="od-fade" style="--d:.45s">${frame.ridgeTrafficHtml}</g>`
    +`<g class="od-settle" style="--d:.40s">${bgVillage}</g>`
    +`<g class="od-fade" style="--d:.32s">${midTrees}</g>`
    +`<g class="od-hill" style="--d:.22s">`
    +`<path d="M -8 118 C 72 102, 166 108, 250 116 C 334 124, 422 100, 508 116 L 508 172 L -8 172 Z" fill="url(#h3-${uid})"/>`
    +`<path class="od-draw" style="--len:520;--d:.30s" d="M 8 124 C 92 112, 174 118, 254 124 C 334 130, 418 114, 494 124" stroke="var(--od-ridge-stroke)" stroke-width="0.85" stroke-dasharray="4 4"/>`
    +`</g>`
    +`<g class="od-hill" style="--d:.30s">`
    +`<path d="M -8 144 C 82 134, 172 142, 256 146 C 344 150, 426 134, 508 144 L 508 172 L -8 172 Z" fill="url(#h4-${uid})" opacity="0.52"/>`
    +`</g>`
    +`<g class="od-fade" style="--d:.36s">`
    +`<path d="M 250 109 C 254 116, 252 123, 244 131 C 234 141, 218 153, 206 172 L 262 172 C 264 155, 266 143, 264 132 C 262 123, 256 116, 254 109 Z" fill="var(--od-road)"/>`
    +`<path class="od-draw" style="--len:140;--d:.38s" d="M 250 109 C 254 116, 252 123, 244 131 C 234 141, 218 153, 206 172" stroke="var(--od-road-edge)" stroke-width="0.9"/>`
    +`<path class="od-draw" style="--len:140;--d:.40s" d="M 254 109 C 256 116, 262 123, 264 132 C 266 143, 264 155, 262 172" stroke="var(--od-road-edge)" stroke-width="0.9"/>`
    +`<path class="od-draw" style="--len:120;--d:.46s" d="M 252 113 C 254 121, 252 130, 247 141 C 242 152, 236 161, 233 171" stroke="var(--od-road-center)" stroke-width="0.85" stroke-dasharray="4 4"/>`
    +`<path class="od-draw" style="--len:460;--d:.42s" d="M 52 124 C 102 126, 158 131, 248 131 C 296 131, 356 128, 444 130" stroke="var(--od-road)" stroke-width="4.4" stroke-linecap="round"/>`
    +`<path class="od-draw" style="--len:460;--d:.44s" d="M 52 124 C 102 126, 158 131, 248 131 C 296 131, 356 128, 444 130" stroke="var(--od-road-edge)" stroke-width="0.85" stroke-dasharray="3 3" stroke-linecap="round"/>`
    +`<path class="od-draw" style="--len:240;--d:.48s" d="M 224 148 C 186 151, 142 158, 92 166" stroke="var(--od-road)" stroke-width="4.8" stroke-linecap="round"/>`
    +`<path class="od-draw" style="--len:240;--d:.50s" d="M 224 148 C 186 151, 142 158, 92 166" stroke="var(--od-road-edge)" stroke-width="0.9" stroke-dasharray="3 3" stroke-linecap="round"/>`
    +`<path class="od-draw" style="--len:280;--d:.50s" d="M 262 146 C 304 147, 344 154, 398 164 M 298 131 C 314 140, 326 152, 336 172" stroke="var(--od-road)" stroke-width="4.4" stroke-linecap="round"/>`
    +`<path class="od-draw" style="--len:280;--d:.52s" d="M 262 146 C 304 147, 344 154, 398 164 M 298 131 C 314 140, 326 152, 336 172" stroke="var(--od-road-edge)" stroke-width="0.9" stroke-dasharray="3 3" stroke-linecap="round"/>`
    +`</g>`
    +`<g class="od-settle" style="--d:.54s">${midVillage}${clinicGreeters}</g>`
    +`<g id="od-valley-traffic-${uid}" class="od-fade" style="--d:.62s">${frame.valleyTrafficHtml}</g>`
    +`<g id="od-walkers-${uid}" class="od-settle" style="--d:.78s">${frame.walkersHtml}</g>`
    +`<g class="od-settle" style="--d:.66s">${fgVillage}</g>`
    +`<g class="od-fade" style="--d:.72s">${nearTrees}</g>`
    +`<rect id="od-terrain-wash-${uid}" width="500" height="168" fill="#091614" opacity="${frame.washOpacity.toFixed(3)}" pointer-events="none"/>`
    +logo
    +`</svg>`;
}

function detectBannerTheme():BannerTheme{
  if(typeof document==='undefined')return 'light';
  const explicit=document.documentElement.dataset.theme;
  if(explicit==='dark'||explicit==='contrast'||explicit==='light')return explicit;
  if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-color-scheme: dark)').matches)return 'dark';
  return 'light';
}

function startBannerAnimation(dialog:HTMLDialogElement,uid:string,initialTheme:BannerTheme):()=>void{
  if(typeof window==='undefined'||typeof requestAnimationFrame==='undefined')return ()=>{};
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return ()=>{};

  const duskEl=dialog.querySelector<SVGRectElement>(`#od-sky-dusk-${uid}`);
  const nightEl=dialog.querySelector<SVGRectElement>(`#od-sky-night-${uid}`);
  const washEl=dialog.querySelector<SVGRectElement>(`#od-terrain-wash-${uid}`);
  const starEls=Array.from(dialog.querySelectorAll<SVGCircleElement>(`#od-stars-${uid} .od-star`));
  const winEls=Array.from(dialog.querySelectorAll<SVGRectElement>('.od-win-rect'));
  const celEl=dialog.querySelector<SVGGElement>(`#od-celestial-${uid}`);
  const satEl=dialog.querySelector<SVGGElement>(`#od-satellites-${uid}`);
  const ridgeEl=dialog.querySelector<SVGGElement>(`#od-ridge-traffic-${uid}`);
  const valleyEl=dialog.querySelector<SVGGElement>(`#od-valley-traffic-${uid}`);
  const walkersEl=dialog.querySelector<SVGGElement>(`#od-walkers-${uid}`);

  let simSeconds=0;
  let cycleTime=initialTheme==='dark'?0.66:0.38;
  let lastLitState:boolean|null=null;
  let lastTs=performance.now();
  let rafId=0;
  let stopped=false;

  const tick=(now:number)=>{
    if(stopped||!dialog.isConnected)return;
    const dt=Math.min(0.08,Math.max(0,(now-lastTs)/1000));
    lastTs=now;
    simSeconds+=dt;
    cycleTime=(cycleTime+dt/22)%1;

    const theme=detectBannerTheme();
    const frame=computeBannerFrame(uid,simSeconds,cycleTime,theme);

    duskEl?.setAttribute('opacity',frame.duskOpacity.toFixed(3));
    nightEl?.setAttribute('opacity',frame.nightOpacity.toFixed(3));
    washEl?.setAttribute('opacity',frame.washOpacity.toFixed(3));

    for(let i=0;i<starEls.length;i++){
      starEls[i]!.setAttribute('opacity',(frame.starOpacities[i]??0).toFixed(2));
    }
    if(frame.isNightLights!==lastLitState){
      lastLitState=frame.isNightLights;
      const fill=frame.isNightLights?'var(--od-window-lit)':'var(--od-window)';
      for(const w of winEls)w.setAttribute('fill',fill);
    }
    if(celEl)celEl.innerHTML=frame.celestialHtml;
    if(satEl)satEl.innerHTML=frame.satellitesHtml;
    if(ridgeEl)ridgeEl.innerHTML=frame.ridgeTrafficHtml;
    if(valleyEl)valleyEl.innerHTML=frame.valleyTrafficHtml;
    if(walkersEl)walkersEl.innerHTML=frame.walkersHtml;

    rafId=requestAnimationFrame(tick);
  };

  rafId=requestAnimationFrame(tick);
  return ()=>{
    stopped=true;
    cancelAnimationFrame(rafId);
  };
}

interface ChangelogRelease {version:string;date:string;markdown:string}

async function loadUpdateHighlights(version:string):Promise<UpdateHighlight[]>{
  try{
    const response=await fetch('./build/changelog.json');
    if(!response.ok)return [];
    const data=await response.json() as {releases?:ChangelogRelease[]};
    const releases=data.releases??[];
    const exact=releases.find(r=>r.version===version)??releases[0];
    if(!exact?.markdown)return [];
    return extractUpdateHighlights(exact.markdown,4);
  }catch{
    return [];
  }
}

function recordSeen(version:string,storage:Pick<Storage,'getItem'|'setItem'>|null):void{
  try{storage?.setItem(SEEN_VERSION_KEY,version);}catch{/* storage unavailable */}
}

let uidCounter=0;

/** Open the animated Fieldwork opening dialog in either first-visit or update mode. */
export async function openOpeningDialog(opts:OpeningDialogOptions):Promise<void>{
  document.getElementById('opening-dialog')?.remove();
  const storage=opts.storage===undefined?(typeof localStorage!=='undefined'?localStorage:null):opts.storage;
  const {version,mode,previousVersion,esc}=opts;
  const wayIn=mode==='first'&&opts.offerAWayIn===true;
  const highlights=mode==='update'?await loadUpdateHighlights(version):[];
  const uid=`od${++uidCounter}`;
  const initialTheme=detectBannerTheme();

  const dialog=document.createElement('dialog');
  dialog.id='opening-dialog';
  dialog.className='opening-dialog';
  dialog.dataset.openingMode=mode;
  dialog.setAttribute('aria-labelledby','opening-dialog-title');

  const bodyHtml=mode==='first'
    ?`<div class="od-body">`
      +`<div class="od-settle" style="--d:.48s">`
        +`<div class="od-meta-row"><span class="od-eyebrow">Semantic GIS Studio · v${esc(version)} PROTOTYPE</span><span class="od-pill">First visit</span></div>`
        +`<h2 id="opening-dialog-title" class="od-title" tabindex="-1">Welcome to Fieldwork</h2>`
        +`<p class="od-lead">Your practice and learning laboratory for your field workflows.</p>`
      +`</div>`
      +`<div class="od-rule" aria-hidden="true"></div>`
      +`<ol class="od-pillars">`
        +FIRST_PILLARS.map((p,i)=>
          `<li class="od-pillar od-settle" style="--d:${(0.66+i*0.1).toFixed(2)}s">`
            +`<span class="od-pillar-num" aria-hidden="true">${i+1}</span>`
            +`<div><strong>${esc(p.title)}</strong><p>${esc(p.detail)}</p></div>`
          +`</li>`).join('')
      +`</ol>`
      +`<div class="od-actions od-settle" style="--d:1.02s">`
        +(wayIn
          ?`<div class="od-actions-main">`
            +`<button type="button" id="od-continue" class="button">Continue to studio</button>`
            +`<button type="button" id="od-examples" class="button">Open worked example</button>`
          +`</div>`
          +`<button type="button" id="od-new-project" class="text-button">New project →</button>`
          // SUMMONED: one button, and it says what it does. "Continue to studio" is wrong words for somebody
          // already standing in the studio, who opened this to read it.
          :`<div class="od-actions-main">`
            +`<button type="button" id="od-continue" class="button">Close</button>`
          +`</div>`)
      +`</div>`
    +`</div>`
    :`<div class="od-body">`
      +`<div class="od-settle" style="--d:.48s">`
        +`<div class="od-meta-row"><span class="od-eyebrow">New version loaded</span>`
          +`<span class="od-pill od-pill-accent">${previousVersion?`v${esc(previousVersion)} → `:''}v${esc(version)} PROTOTYPE</span></div>`
        +`<h2 id="opening-dialog-title" class="od-title" tabindex="-1">What changed in Fieldwork</h2>`
        +`<p class="od-lead">Your local projects and saved workflows are untouched.${highlights.length?' Highlights in this release:':''}</p>`
      +`</div>`
      +`<div class="od-rule" aria-hidden="true"></div>`
      +(highlights.length
        ?`<ul class="od-updates">`
          +highlights.map((h,i)=>
            `<li class="od-update-item od-settle" style="--d:${(0.64+i*0.09).toFixed(2)}s">`
              +`<strong>${esc(h.title)}</strong>${h.detail?`<p>${esc(h.detail)}</p>`:''}`
            +`</li>`).join('')
          +`</ul>`
        :`<p class="od-settle od-fallback" style="--d:.64s">Fieldwork v${esc(version)} is ready in this browser. Open the full release notes to review every change.</p>`)
      +`<div class="od-actions od-settle" style="--d:1.06s">`
        +`<div class="od-actions-main">`
          +`<button type="button" id="od-continue" class="button">Continue to v${esc(version)}</button>`
          +`<button type="button" id="od-changelog" class="button">Full release notes</button>`
        +`</div>`
        +`<span class="od-once-note">Shown once per version</span>`
      +`</div>`
    +`</div>`;

  dialog.innerHTML=`<div class="od-banner">${fieldBannerSvg(uid,{theme:initialTheme})}`
    +`<button type="button" id="od-close" class="icon-button od-close" aria-label="Close opening dialog">×</button></div>`
    +bodyHtml;

  document.body.append(dialog);
  const stopAnimation=startBannerAnimation(dialog,uid,initialTheme);

  const finish=(after?:()=>void)=>{
    stopAnimation();
    recordSeen(version,storage);
    if(dialog.open)dialog.close();
    dialog.remove();
    after?.();
  };

  dialog.addEventListener('cancel',event=>{event.preventDefault();finish();});
  dialog.addEventListener('click',event=>{if(event.target===dialog)finish();});
  dialog.querySelector<HTMLButtonElement>('#od-close')?.addEventListener('click',()=>finish());
  dialog.querySelector<HTMLButtonElement>('#od-continue')?.addEventListener('click',()=>finish());
  dialog.querySelector<HTMLButtonElement>('#od-examples')?.addEventListener('click',()=>finish(opts.onOpenExamples));
  dialog.querySelector<HTMLButtonElement>('#od-new-project')?.addEventListener('click',()=>finish(opts.onNewProject));
  dialog.querySelector<HTMLButtonElement>('#od-changelog')?.addEventListener('click',()=>finish(opts.onOpenChangelog));

  dialog.showModal();
  dialog.querySelector<HTMLButtonElement>('#od-continue')?.focus();
}

/** Check storage and URL parameters at startup, and launch the opening dialog if appropriate. */
export function maybeOpenOpeningDialog(
  opts:Omit<OpeningDialogOptions,'mode'|'previousVersion'>&{search?:string},
):Promise<OpeningMode>{
  const storage=opts.storage===undefined?(typeof localStorage!=='undefined'?localStorage:null):opts.storage;
  let seen:string|null=null;
  try{seen=storage?.getItem(SEEN_VERSION_KEY)??null;}catch{seen=null;}
  const search=opts.search??(typeof location!=='undefined'?location.search:'');
  const decision=decideOpeningMode(opts.version,seen,search);
  if(!decision.mode)return Promise.resolve(null);
  // IT OPENED BY ITSELF, so this is the one occasion that offers a way in.
  return openOpeningDialog({...opts,mode:decision.mode,previousVersion:decision.previousVersion,storage,offerAWayIn:true})
    .then(()=>decision.mode);
}
