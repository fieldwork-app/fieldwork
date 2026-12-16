/** ANIMATED OPENING DIALOG (v0.1, 2026-12-15): launches once when Fieldwork is opened for the first time
 *  in a browser, and once whenever a newer version is loaded (including after accepting a service-worker
 *  update). Pure inline SVG + CSS animation (~1.6 s single-pass settle; static under prefers-reduced-motion).
 *
 *  The banner depicts the field where public-health work happens — shaded hills and valley, dense stick-tree
 *  forest groves, branching village roads, multi-scale perspective houses with a designated Health Post, and
 *  people walking the field — behind Fieldwork's emblem. */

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
  storage?:Pick<Storage,'getItem'|'setItem'>|null;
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

interface HouseSpec {x:number;y:number;s:number;w?:number;h?:number;roofColor:string;chimney?:boolean;flip?:boolean}

function villageHouse({x,y,s,w=18,h=11,roofColor,chimney=false,flip=false}:HouseSpec):string{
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
    ?`<rect x="${(x0+2.6*s).toFixed(1)}" y="${(y0+2.8*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(2.6*s).toFixed(1)}" rx="0.4" fill="var(--od-window)"/>`
      +`<rect x="${(x1-5.2*s).toFixed(1)}" y="${(y0+2.8*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(2.6*s).toFixed(1)}" rx="0.4" fill="var(--od-window)"/>`
    :`<rect x="${(x-1.2*s).toFixed(1)}" y="${(y0+3.0*s).toFixed(1)}" width="${(2.4*s).toFixed(1)}" height="${(2.4*s).toFixed(1)}" fill="var(--od-window)"/>`;
  const sideWin=s>=0.85
    ?`<rect x="${(flip?sx+2.2*s:x1+2.2*s).toFixed(1)}" y="${(y0+2.2*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(2.6*s).toFixed(1)}" fill="var(--od-window)" opacity="0.88"/>`:'';
  const chim=chimney
    ?`<rect x="${(x+dx*3.4*s).toFixed(1)}" y="${(ry-1.6*s).toFixed(1)}" width="${(2.2*s).toFixed(1)}" height="${(4.2*s).toFixed(1)}" fill="${roofColor}"/>`:'';
  return `<g>${chim}`
    +`<path d="${sideWall}" fill="var(--od-house-shade)" stroke="${roofColor}" stroke-width="${(0.85*Math.sqrt(s)).toFixed(2)}" stroke-linejoin="round"/>${sideWin}`
    +`<path d="M${x0.toFixed(1)} ${y.toFixed(1)} V${y0.toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} V${y.toFixed(1)} Z" fill="var(--od-house-wall)" stroke="${roofColor}" stroke-width="${(0.95*Math.sqrt(s)).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="${roofSide}" fill="${roofColor}" stroke="${roofColor}" stroke-width="${(0.8*Math.sqrt(s)).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="${roofFront}" fill="none" stroke="${roofColor}" stroke-width="${(1.7*Math.sqrt(s)).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`
    +`${door}${wins}</g>`;
}

function healthPost(x:number,y:number,s=0.96):string{
  const W=32*s,H=14.5*s,sideW=10*s,ridgeH=7.5*s;
  const x0=x-W/2,x1=x+W/2,y0=y-H,sx=x1+sideW,rx=x+sideW*0.85,ry=y0-ridgeH;
  return `<g>`
    +`<path d="M${x1.toFixed(1)} ${y.toFixed(1)} L${sx.toFixed(1)} ${(y-1.8*s).toFixed(1)} V${(y0-1.8*s).toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} Z" fill="var(--od-house-shade)" stroke="var(--od-clinic-roof)" stroke-width="${(0.95*s).toFixed(2)}" stroke-linejoin="round"/>`
    +`<rect x="${(x1+2.4*s).toFixed(1)}" y="${(y0+3.2*s).toFixed(1)}" width="${(3.2*s).toFixed(1)}" height="${(3.4*s).toFixed(1)}" rx="0.4" fill="var(--od-window)"/>`
    +`<rect x="${(x1+6.4*s).toFixed(1)}" y="${(y0+2.5*s).toFixed(1)}" width="${(2.6*s).toFixed(1)}" height="${(3.2*s).toFixed(1)}" rx="0.4" fill="var(--od-window)"/>`
    +`<path d="M${x0.toFixed(1)} ${y.toFixed(1)} V${y0.toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} V${y.toFixed(1)} Z" fill="var(--od-house-wall)" stroke="var(--od-clinic-roof)" stroke-width="${(1.15*s).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="M${(x1+1.4*s).toFixed(1)} ${(y0+0.8*s).toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${rx.toFixed(1)} ${(ry-1.4*s).toFixed(1)} L${(sx+1.2*s).toFixed(1)} ${(y0-1.0*s).toFixed(1)} Z" fill="var(--od-clinic-roof)" stroke="var(--od-clinic-roof)" stroke-width="${(0.9*s).toFixed(2)}" stroke-linejoin="round"/>`
    +`<path d="M${(x0-1.8*s).toFixed(1)} ${(y0+0.9*s).toFixed(1)} L${x.toFixed(1)} ${ry.toFixed(1)} L${(x1+1.8*s).toFixed(1)} ${(y0+0.9*s).toFixed(1)}" fill="none" stroke="var(--od-clinic-roof)" stroke-width="${(2.0*s).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`
    +`<path d="M${(x-6.0*s).toFixed(1)} ${(y-7.2*s).toFixed(1)} H${(x+6.0*s).toFixed(1)}" stroke="var(--od-clinic-roof)" stroke-width="${(1.4*s).toFixed(2)}" stroke-linecap="round"/>`
    +`<rect x="${(x-4.2*s).toFixed(1)}" y="${(y-6.6*s).toFixed(1)}" width="${(8.4*s).toFixed(1)}" height="${(6.6*s).toFixed(1)}" rx="0.6" fill="var(--od-clinic-roof)" opacity="0.82"/>`
    +`<line x1="${x.toFixed(1)}" y1="${(y-6.6*s).toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--od-house-wall)" stroke-width="${(0.75*s).toFixed(2)}"/>`
    +`<rect x="${(x-6.0*s).toFixed(1)}" y="${y.toFixed(1)}" width="${(12.0*s).toFixed(1)}" height="${(1.8*s).toFixed(1)}" rx="0.4" fill="var(--od-house-shade)" stroke="var(--od-clinic-roof)" stroke-width="0.6"/>`
    +`<rect x="${(x0+2.8*s).toFixed(1)}" y="${(y0+4.4*s).toFixed(1)}" width="${(4.4*s).toFixed(1)}" height="${(3.8*s).toFixed(1)}" rx="0.5" fill="var(--od-window)"/>`
    +`<rect x="${(x1-7.2*s).toFixed(1)}" y="${(y0+4.4*s).toFixed(1)}" width="${(4.4*s).toFixed(1)}" height="${(3.8*s).toFixed(1)}" rx="0.5" fill="var(--od-window)"/>`
    +`<rect x="${(x-5.2*s).toFixed(1)}" y="${(ry+2.0*s).toFixed(1)}" width="${(10.4*s).toFixed(1)}" height="${(7.2*s).toFixed(1)}" rx="${(1.4*s).toFixed(1)}" fill="var(--od-clinic-badge)" stroke="var(--od-clinic-roof)" stroke-width="${(0.95*s).toFixed(2)}"/>`
    +`<path d="M${x.toFixed(1)} ${(ry+3.4*s).toFixed(1)} V${(ry+7.8*s).toFixed(1)} M${(x-2.2*s).toFixed(1)} ${(ry+5.6*s).toFixed(1)} H${(x+2.2*s).toFixed(1)}" stroke="var(--od-clinic-cross)" stroke-width="${(1.9*s).toFixed(2)}" stroke-linecap="round"/>`
    +`<line x1="${(x0-4.5*s).toFixed(1)}" y1="${(y+1.2*s).toFixed(1)}" x2="${(x0-4.5*s).toFixed(1)}" y2="${(y-8.2*s).toFixed(1)}" stroke="var(--od-clinic-roof)" stroke-width="${(1.1*s).toFixed(2)}" stroke-linecap="round"/>`
    +`<rect x="${(x0-7.6*s).toFixed(1)}" y="${(y-11.4*s).toFixed(1)}" width="${(6.2*s).toFixed(1)}" height="${(5.4*s).toFixed(1)}" rx="1" fill="var(--od-clinic-badge)" stroke="var(--od-clinic-roof)" stroke-width="${(0.9*s).toFixed(2)}"/>`
    +`<path d="M${(x0-4.5*s).toFixed(1)} ${(y-10.1*s).toFixed(1)} V${(y-7.3*s).toFixed(1)} M${(x0-5.9*s).toFixed(1)} ${(y-8.7*s).toFixed(1)} H${(x0-3.1*s).toFixed(1)}" stroke="var(--od-clinic-cross)" stroke-width="${(1.35*s).toFixed(2)}" stroke-linecap="round"/>`
    +`</g>`;
}

function person(x:number,y:number,s:number,pose:'walk'|'walk-left'|'stand'|'clipboard'='walk',accent=false):string{
  const col=accent?'var(--od-person-accent)':'var(--od-person)';
  const headR=1.65*s,neckY=y-8.2*s,hipY=y-4.0*s,sw=(1.35*Math.sqrt(s)).toFixed(2);
  const legs=pose==='stand'
    ?`M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x-1.0*s).toFixed(1)} ${y.toFixed(1)} M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x+1.0*s).toFixed(1)} ${y.toFixed(1)}`
    :pose==='walk-left'
    ?`M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x-2.1*s).toFixed(1)} ${y.toFixed(1)} M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x+1.7*s).toFixed(1)} ${(y-0.3*s).toFixed(1)}`
    :`M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x-1.7*s).toFixed(1)} ${(y-0.3*s).toFixed(1)} M${x.toFixed(1)} ${hipY.toFixed(1)} L${(x+2.2*s).toFixed(1)} ${y.toFixed(1)}`;
  const arms=pose==='clipboard'
    ?`M${x.toFixed(1)} ${(neckY+1.2*s).toFixed(1)} L${(x+2.8*s).toFixed(1)} ${(neckY+2.6*s).toFixed(1)} M${x.toFixed(1)} ${(neckY+1.2*s).toFixed(1)} L${(x-1.6*s).toFixed(1)} ${(neckY+3.4*s).toFixed(1)}`
    :`M${x.toFixed(1)} ${(neckY+1.1*s).toFixed(1)} L${(x-1.9*s).toFixed(1)} ${(neckY+3.6*s).toFixed(1)} M${x.toFixed(1)} ${(neckY+1.1*s).toFixed(1)} L${(x+2.0*s).toFixed(1)} ${(neckY+3.4*s).toFixed(1)}`;
  const board=pose==='clipboard'
    ?`<rect x="${(x+2.4*s).toFixed(1)}" y="${(neckY+1.3*s).toFixed(1)}" width="${(1.8*s).toFixed(1)}" height="${(2.4*s).toFixed(1)}" rx="0.3" fill="var(--od-house-wall)" stroke="${col}" stroke-width="${(0.65*Math.sqrt(s)).toFixed(2)}"/>`:'';
  return `<g stroke="${col}" stroke-width="${sw}" stroke-linecap="round" fill="none">`
    +`<circle cx="${x.toFixed(1)}" cy="${(neckY-headR*1.05).toFixed(1)}" r="${headR.toFixed(2)}" fill="${col}" stroke="none"/>`
    +`<path d="M${x.toFixed(1)} ${neckY.toFixed(1)} V${hipY.toFixed(1)} ${legs} ${arms}"/>${board}</g>`;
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

/** Pure SVG markup for the shaded valley, stick-tree forest, village roads, Health Post, and Fieldwork emblem. */
export function fieldBannerSvg(uid='od'):string{
  const midTrees=MID_TREES.map((t,i)=>stickTree(t[0],t[1],t[2],'var(--od-tree-mid)',i+1)).join('');
  const nearTrees=NEAR_TREES.map((t,i)=>stickTree(t[0],t[1],t[2],'var(--od-tree-near)',i+2)).join('');

  const bgVillage=[
    villageHouse({x:112,y:92,s:0.56,w:16,h:10,roofColor:'var(--od-roof-far)'}),
    villageHouse({x:127,y:95,s:0.54,w:15,h:9,roofColor:'var(--od-roof-warm)',flip:true}),
    villageHouse({x:184,y:105,s:0.58,w:16,h:10,roofColor:'var(--od-roof-far)'}),
    villageHouse({x:244,y:104,s:0.56,w:16,h:10,roofColor:'var(--od-roof-warm)',flip:true}),
    villageHouse({x:294,y:103,s:0.58,w:16,h:10,roofColor:'var(--od-roof-far)'}),
    villageHouse({x:356,y:99,s:0.60,w:17,h:10,roofColor:'var(--od-roof-warm)',flip:true}),
  ].join('');

  const midVillage=[
    villageHouse({x:74,y:118,s:0.80,w:18,h:11,roofColor:'var(--od-roof-mid)',chimney:true}),
    villageHouse({x:102,y:115,s:0.76,w:16,h:10,roofColor:'var(--od-roof-warm)',flip:true}),
    villageHouse({x:132,y:121,s:0.84,w:20,h:11,roofColor:'var(--od-roof-mid)'}),
    villageHouse({x:164,y:125,s:0.78,w:16,h:10,roofColor:'var(--od-roof-mid)',flip:true}),
    villageHouse({x:208,y:123,s:0.78,w:17,h:10,roofColor:'var(--od-roof-warm)'}),
    healthPost(296,126,0.96),
    villageHouse({x:368,y:118,s:0.78,w:17,h:10,roofColor:'var(--od-roof-mid)',flip:true}),
    villageHouse({x:398,y:121,s:0.84,w:19,h:11,roofColor:'var(--od-roof-warm)',chimney:true}),
    villageHouse({x:428,y:125,s:0.76,w:16,h:10,roofColor:'var(--od-roof-mid)'}),
  ].join('');

  const fgVillage=[
    villageHouse({x:88,y:152,s:1.15,w:22,h:13,roofColor:'var(--od-roof-near)',chimney:true}),
    villageHouse({x:132,y:159,s:1.02,w:19,h:11,roofColor:'var(--od-roof-warm)',flip:true}),
    villageHouse({x:404,y:152,s:1.15,w:22,h:13,roofColor:'var(--od-roof-near)',chimney:true,flip:true}),
    villageHouse({x:362,y:159,s:1.00,w:18,h:11,roofColor:'var(--od-roof-mid)'}),
  ].join('');

  const people=[
    person(256,108,0.56,'walk-left'),
    person(277,131,0.84,'stand'),
    person(285,132,0.86,'clipboard',true),
    person(186,132,0.80,'walk'),
    person(222,156,1.12,'clipboard',true),
    person(235,158,1.08,'walk-left'),
    person(334,157,1.04,'walk'),
  ].join('');

  const lx=223,ly=17;
  const logo=`<g class="od-fade" style="--d:.20s">`
    +`<rect x="${lx-5}" y="${ly-5}" width="64" height="64" rx="18" fill="var(--od-halo)"/>`
    +`<rect x="${lx-5}" y="${ly-5}" width="64" height="64" rx="18" fill="none" stroke="var(--line)" stroke-width="1"/>`
    +`</g><g transform="translate(${lx},${ly})">`
    +`<rect width="54" height="54" rx="14.5" fill="var(--accent)"/>`
    +`<g fill="none" stroke="var(--accent-contrast)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">`
    +`<path class="od-mark-path" d="M14.8 36.4 V17.6 H39.2 M14.8 27 H32.4 M32.4 27 V36.4"/>`
    +`<circle class="od-mark-dot" style="--d:.86s" cx="14.8" cy="17.6" r="4" fill="var(--accent)"/>`
    +`<circle class="od-mark-dot" style="--d:.96s" cx="39.2" cy="17.6" r="4" fill="var(--accent)"/>`
    +`<circle class="od-mark-dot" style="--d:1.06s" cx="32.4" cy="36.4" r="4" fill="var(--accent)"/>`
    +`</g></g>`;

  return `<svg class="od-banner-svg" viewBox="0 0 500 168" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">`
    +`<defs>`
    +`<linearGradient id="sky-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--od-sky-top)"/><stop offset="100%" stop-color="var(--od-sky-bot)"/></linearGradient>`
    +`<linearGradient id="h1-${uid}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0%" stop-color="var(--od-hill-1a)"/><stop offset="100%" stop-color="var(--od-hill-1b)"/></linearGradient>`
    +`<linearGradient id="h2-${uid}" x1="0.1" y1="0" x2="0.7" y2="1"><stop offset="0%" stop-color="var(--od-hill-2a)"/><stop offset="100%" stop-color="var(--od-hill-2b)"/></linearGradient>`
    +`<linearGradient id="h3-${uid}" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0%" stop-color="var(--od-hill-3a)"/><stop offset="100%" stop-color="var(--od-hill-3b)"/></linearGradient>`
    +`<linearGradient id="h4-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--od-hill-4a)"/><stop offset="100%" stop-color="var(--od-hill-4b)"/></linearGradient>`
    +`</defs>`
    +`<rect width="500" height="168" fill="url(#sky-${uid})"/>`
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
    +`<g class="od-settle" style="--d:.54s">${midVillage}</g>`
    +`<g class="od-settle" style="--d:.66s">${fgVillage}</g>`
    +`<g class="od-fade" style="--d:.72s">${nearTrees}</g>`
    +`<g class="od-settle" style="--d:.84s">${people}</g>`
    +logo
    +`</svg>`;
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
  const highlights=mode==='update'?await loadUpdateHighlights(version):[];
  const uid=`od${++uidCounter}`;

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
        +`<div class="od-actions-main">`
          +`<button type="button" id="od-continue" class="button">Continue to studio</button>`
          +`<button type="button" id="od-examples" class="button">Open worked example</button>`
        +`</div>`
        +`<button type="button" id="od-new-project" class="text-button">New project →</button>`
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

  dialog.innerHTML=`<div class="od-banner">${fieldBannerSvg(uid)}`
    +`<button type="button" id="od-close" class="icon-button od-close" aria-label="Close opening dialog">×</button></div>`
    +bodyHtml;

  document.body.append(dialog);

  const finish=(after?:()=>void)=>{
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
  return openOpeningDialog({...opts,mode:decision.mode,previousVersion:decision.previousVersion,storage})
    .then(()=>decision.mode);
}
