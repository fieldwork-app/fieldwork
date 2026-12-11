/** THE PRISMA 2020 FLOW (the practitioner, 2026-12-10: "Yes in this batch", of the flow diagram the review in experiment 245
 *  found missing). Three parts, kept together:
 *
 *  - `flowTable`: the flow as a table, one row per box of PRISMA 2020's flow diagram, made by Appraisal summaries from the
 *    decisions Appraise works holds and the identification counts Find literature carries with its table.
 *  - `flowOf`: any table with the columns route, stage, box and reason, read back box by box. A flow written by hand reads
 *    the same as one made here.
 *  - `flowSvg`: the diagram, as Chart output draws it.
 *
 *  THE BOXES ARE PRISMA 2020'S (Page and others 2021, BMJ 2021;372:n71, CC BY 4.0; the flow diagram template for new
 *  reviews that searched databases, registers and other sources). Where Fieldwork counts something the template has no box
 *  for, works not yet screened and reports awaiting assessment, it is its own row, drawn only where there are any, and never
 *  folded into an exclusion. Studies are not counted: Fieldwork does not link reports to studies, so the last box counts
 *  reports of included studies, as the template's second line does. */
import type {DataTable} from './data-table.js';
import {prismaCounts,type Decision} from './appraise-works.js';

export const ROUTE_DATABASES='Databases and registers',ROUTE_OTHER='Other methods';
export const FLOW_KEYS=['route','stage','box','reason'] as const;

/** WHAT THE SEARCH CARRIES TO THE FLOW (Find literature, 0.225): what each source sent, the works left once the same DOI
 *  from several sources was counted once, and each work a person added by hand, with where they found it. */
export interface Identification {
  sources:{name:string;received:number}[];
  afterDuplicates:number;
  added:{work:string;via:string}[];
}

type Row=[route:string,stage:string,box:string,reason:string,n:number];

/** One route's boxes, from screening to its reports assessed and excluded. `screening` false: the template's other-methods
 *  route, which starts at reports sought; it gains the screening boxes only where a work in it was screened out or is not
 *  yet screened, so nothing it holds goes uncounted. */
function routeRows(route:string,decisions:readonly Decision[],works:readonly string[],screening:boolean):Row[]{
  const c=prismaCounts(decisions,works);
  const rows:Row[]=[];
  if(screening||c.excludedTitleAbstract||c.notScreened){
    rows.push([route,'Screening','Records screened','',c.screened]);
    if(c.notScreened)rows.push([route,'Screening','Records not yet screened','',c.notScreened]);
    rows.push([route,'Screening','Records excluded','',c.excludedTitleAbstract]);
  }
  rows.push([route,'Screening','Reports sought for retrieval','',c.soughtForRetrieval],
    [route,'Screening','Reports not retrieved','',c.notRetrieved]);
  if(c.awaitingFullText)rows.push([route,'Screening','Reports awaiting assessment','',c.awaitingFullText]);
  rows.push([route,'Screening','Reports assessed for eligibility','',c.assessedFullText],
    [route,'Screening','Reports excluded','',c.excludedFullText]);
  const reasons=[...c.excludedFor].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  for(const [reason,n] of reasons)rows.push([route,'Screening','Reports excluded',reason,n]);
  return rows;
}

/** THE FLOW AS A TABLE. `works`: every work appraised, whatever Appraise works gives on; `identification` absent where the
 *  works did not come from Find literature, and then the works are the records identified, with no source named. */
export function flowTable(decisions:readonly Decision[],works:readonly string[],identification?:Identification):{table:DataTable;sentence:string}{
  const byHand=new Map((identification?.added??[]).map(a=>[a.work,a.via]));
  const searched=works.filter(w=>!byHand.has(w)),other=works.filter(w=>byHand.has(w));
  const rows:Row[]=[];
  if(identification){
    for(const s of identification.sources)rows.push([ROUTE_DATABASES,'Identification','Records identified',s.name,s.received]);
    const received=identification.sources.reduce((n,s)=>n+s.received,0);
    rows.push([ROUTE_DATABASES,'Identification','Duplicate records removed','',Math.max(0,received-identification.afterDuplicates)]);
  }else rows.push([ROUTE_DATABASES,'Identification','Records identified','',searched.length]);
  rows.push(...routeRows(ROUTE_DATABASES,decisions,searched,true));
  if(other.length){
    const via=new Map<string,number>();for(const w of other){const v=byHand.get(w)!;via.set(v,(via.get(v)??0)+1);}
    for(const [v,n] of via)rows.push([ROUTE_OTHER,'Identification','Records identified',v,n]);
    rows.push(...routeRows(ROUTE_OTHER,decisions,other,false));
  }
  const all=prismaCounts(decisions,works);
  rows.push(['','Included','Reports of included studies','',all.included]);
  const table:DataTable={kind:'data-table',keys:[...FLOW_KEYS],valueField:'n',
    rows:rows.map(([route,stage,box,reason,n])=>({key:{route,stage,box,reason},value:n})),rowCount:rows.length,missingValueCount:0,
    record:{one:'box of the flow',many:'boxes of the flow'},
    columns:{
      route:{label:'Route',origin:'practitioner',confirmed:false,description:'How the records were found: databases and registers searched, or other methods, such as works added by hand.'},
      stage:{label:'Stage',origin:'practitioner',confirmed:false,description:'Identification, Screening or Included, as PRISMA 2020 names them.'},
      box:{label:'Box',origin:'practitioner',confirmed:false,description:'The box of the PRISMA 2020 flow diagram.'},
      reason:{label:'Reason',origin:'practitioner',confirmed:false,description:'The source a record came from, or the reason a report was excluded; empty for the box’s total.'},
      n:{label:'n',unit:'records or reports',origin:'practitioner',confirmed:false,description:'How many records or reports are in the box.'}}};
  const n=(x:number)=>x.toLocaleString('en');
  const sentence=`The flow of ${n(works.length)} works through PRISMA 2020's stages, one row per box: `
    +`${n(all.screened)} screened, ${n(all.excludedTitleAbstract)} excluded on title and abstract, ${n(all.soughtForRetrieval)} reports sought, `
    +`${n(all.notRetrieved)} not retrieved, ${n(all.assessedFullText)} assessed, ${n(all.excludedFullText)} excluded, ${n(all.included)} included`
    +(all.notScreened?`; ${n(all.notScreened)} not yet screened`:'')+(all.awaitingFullText?`; ${n(all.awaitingFullText)} awaiting assessment`:'')+'. '
    +(identification?'Records identified are what each source sent; duplicates are the same DOI from more than one source, counted once. '
      :'The works did not come from Find literature, so no source is named and no duplicates are counted. ')
    +(other.length?`${n(other.length)} work${other.length===1?' was':'s were'} added by hand, and ${other.length===1?'is':'are'} counted under other methods. `:'')
    +'A report excluded for two reasons is counted under each, so the reasons can add up to more than the reports excluded. '
    +'Studies are not counted: the last box counts reports.';
  return {table,sentence};
}

/** ONE ROUTE, READ BACK. */
export interface FlowRoute {name:string;identified:[string,number][];duplicates?:number;boxes:Map<string,number>;excludedFor:[string,number][]}
export interface Flow {routes:FlowRoute[];included:number}

/** A FLOW TABLE, READ BOX BY BOX. Refused by name where the columns are not there. */
export function flowOf(t:DataTable|null|undefined):Flow{
  if(!t||!FLOW_KEYS.every(k=>t.keys?.includes(k)))
    throw new Error('A flow diagram is drawn from a table with the columns route, stage, box and reason, as Appraisal summaries gives for The PRISMA 2020 flow.');
  const routes=new Map<string,FlowRoute>();let included=0;
  for(const r of t.rows){
    const route=String(r.key.route??''),box=String(r.key.box??''),reason=String(r.key.reason??''),n=Number(r.value??0)||0;
    if(String(r.key.stage)==='Included'){included+=n;continue;}
    const at:FlowRoute=routes.get(route)??{name:route,identified:[],boxes:new Map<string,number>(),excludedFor:[]};routes.set(route,at);
    if(box==='Records identified')at.identified.push([reason||'Records',n] as [string,number]);
    else if(box==='Duplicate records removed')at.duplicates=n;
    else if(box==='Reports excluded'&&reason)at.excludedFor.push([reason,n] as [string,number]);
    else at.boxes.set(box,n);
  }
  return {routes:[...routes.values()],included};
}

/** THE DIAGRAM, as SVG, every style written on it so a download or a write-up draws it the same. Text at 15 px, titles 17:
 *  the practitioner reads at 14 and over. Each route is a column of boxes with the ones leaving it to its right; stages are
 *  bands down the left; the routes meet at the reports included. */
export function flowSvg(f:Flow,esc:(s:string)=>string,title='',note=''):string{
  const font=15,line=21,pad=10,boxW=360,sideW=330,gap=36,band=34,left=16+band+12;
  const n=(x:number)=>`(n = ${x.toLocaleString('en')})`;
  const wrap=(s:string,width:number)=>{const max=Math.floor((width-2*pad)/(font*0.52));const out:string[]=[];let cur='';
    for(const word of s.replace(/\(n = ([^)]*)\)/g,'(n\u00a0=\u00a0$1)').split(' ')){if(cur&&(cur+' '+word).length>max){out.push(cur);cur=word;}else cur=cur?cur+' '+word:word;}
    if(cur)out.push(cur);return out.map(l=>l.replace(/\u00a0/g,' '));};
  const routeW=boxW+gap+sideW+gap;
  type Box={x:number;y:number;w:number;h:number;lines:string[]};
  const parts:string[]=[];
  const draw=(b:Box,strong=false)=>{
    parts.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="4" fill="#ffffff" stroke="#3b3b3b" stroke-width="${strong?2:1.5}"/>`);
    b.lines.forEach((l,i)=>parts.push(`<text x="${b.x+pad}" y="${b.y+pad+font+i*line}" font-size="${font}" fill="#1a1a1a" font-family="system-ui, sans-serif">${esc(l)}</text>`));};
  const box=(x:number,y:number,w:number,said:string[]):Box=>{const lines=said.flatMap(s=>wrap(s,w));return {x,y,w,h:lines.length*line+2*pad-4,lines};};
  const arrow=(x1:number,y1:number,x2:number,y2:number,via?:[number,number])=>parts.push(
    `<path d="M${x1} ${y1}${via?`L${via[0]} ${via[1]}`:''}L${x2} ${y2}" fill="none" stroke="#3b3b3b" stroke-width="1.5" marker-end="url(#flow-arrow)"/>`);
  const top=(title?44:12)+(f.routes.length>1?36:0);
  // THE ROWS, laid out once for every route so boxes of a stage sit level across routes.
  type Step={main:string[];side?:string[]};
  const stepsOf=(r:FlowRoute):Step[]=>{const b=(k:string)=>r.boxes.get(k);const steps:Step[]=[];
    steps.push({main:['Records identified from:',...r.identified.map(([s,v])=>`${s} ${n(v)}`)],
      side:r.duplicates!==undefined?['Records removed before screening:',`Duplicate records removed ${n(r.duplicates)}`]:undefined});
    if(b('Records screened')!==undefined)steps.push({main:[`Records screened ${n(b('Records screened')!)}`,
      ...(b('Records not yet screened')?[`Records not yet screened ${n(b('Records not yet screened')!)}`]:[])],
      side:[`Records excluded ${n(b('Records excluded')??0)}`]});
    else steps.push({main:[]});
    steps.push({main:[`Reports sought for retrieval ${n(b('Reports sought for retrieval')??0)}`,
      ...(b('Reports awaiting assessment')?[`Reports awaiting assessment ${n(b('Reports awaiting assessment')!)}`]:[])],
      side:[`Reports not retrieved ${n(b('Reports not retrieved')??0)}`]});
    steps.push({main:[`Reports assessed for eligibility ${n(b('Reports assessed for eligibility')??0)}`],
      side:[`Reports excluded ${n(b('Reports excluded')??0)}`,...r.excludedFor.map(([why,v])=>`${why} ${n(v)}`)]});
    return steps;};
  const all=f.routes.map(stepsOf);
  const heights=[0,1,2,3].map(i=>Math.max(0,...all.map(s=>{const st=s[i];if(!st)return 0;
    return Math.max(st.main.length?box(0,0,boxW,st.main).h:0,st.side?box(0,0,sideW,st.side).h:0);})));
  // A BAND HOLDS ITS WORD UPRIGHT, so Identification's row is at least as tall as the word is long; Screening spans three.
  const upright=(word:string)=>word.length*font*0.62+16;
  heights[0]=Math.max(heights[0],upright('Identification'));
  const rowY:number[]=[];let y=top;for(const h of heights){rowY.push(y);y+=h+(h?gap:0);}
  const bottom:{x:number;y:number}[]=[];
  f.routes.forEach((r,ri)=>{const x0=left+ri*routeW;
    if(f.routes.length>1)parts.push(`<text x="${x0}" y="${top-14}" font-size="17" font-weight="600" fill="#1a1a1a" font-family="system-ui, sans-serif">${esc(r.name)}</text>`);
    let above:Box|undefined;
    all[ri].forEach((st,i)=>{if(!st.main.length)return;
      const m=box(x0,rowY[i],boxW,st.main);draw(m);
      if(above)arrow(x0+boxW/2,above.y+above.h,x0+boxW/2,m.y-2);
      // THE ARROW MEETS BOTH BOXES (PR #42 review): at the middle of the shorter, which both span, as each starts at the row's top.
      if(st.side){const s=box(x0+boxW+gap,rowY[i],sideW,st.side);draw(s);const ay=m.y+Math.min(m.h,s.h)/2;arrow(x0+boxW,ay,s.x-2,ay);}
      above=m;});
    if(above)bottom.push({x:x0+boxW/2,y:above.y+above.h});});
  const incY=y;
  const inc=box(left,incY,boxW,[`Reports of included studies ${n(f.included)}`]);draw(inc,true);
  bottom.forEach((b,i)=>i===0?arrow(b.x,b.y,b.x,inc.y-2):arrow(b.x,b.y,inc.x+inc.w+2,inc.y+inc.h/2,[b.x,inc.y+inc.h/2]));
  // THE INCLUDED BAND holds its word upright, so it is at least as tall as the word is long.
  const incBand=Math.max(inc.h,upright('Included'));
  // THE SOURCE OR METHOD NOTE, under the diagram, wrapped to its width (PR #42 review: the dialog offered it, and it
  // was never drawn). At least as wide as the included box, which a flow with no route still draws (PR #42 review), and
  // the width set before the note is wrapped to it, less its margins (second review: with no route it wrapped to 10 px).
  const width=Math.max(left+boxW+16,left+f.routes.length*routeW-gap+16);
  const noteLines=note.trim()?wrap(note.trim(),width-32):[];
  const noteY=inc.y+incBand+16;
  noteLines.forEach((l,i)=>parts.push(`<text x="16" y="${noteY+font+i*line}" font-size="${font}" fill="#3a3a3a" font-family="system-ui, sans-serif">${esc(l)}</text>`));
  const height=noteY+(noteLines.length?noteLines.length*line+8:0);
  // THE STAGES, bands down the left, each beside the rows it holds.
  const stageBand=(name:string,y1:number,y2:number)=>{if(y2<=y1)return;const cx=16+band/2,cy=(y1+y2)/2;
    parts.unshift(`<rect x="16" y="${y1}" width="${band}" height="${y2-y1}" rx="4" fill="#dbe7f3" stroke="#3b3b3b" stroke-width="1"/>`
      +`<text x="${cx}" y="${cy}" font-size="${font}" font-weight="600" fill="#1a1a1a" font-family="system-ui, sans-serif" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${cx} ${cy})">${esc(name)}</text>`);};
  stageBand('Identification',rowY[0],rowY[0]+heights[0]);
  const lastScreen=heights.reduce((at,h,i)=>h?i:at,1);
  stageBand('Screening',rowY[1],rowY[lastScreen]+heights[lastScreen]);
  stageBand('Included',inc.y,inc.y+incBand);
  const said=`PRISMA 2020 flow diagram: ${f.routes.map(r=>`${r.name}, ${r.identified.reduce((s,[,v])=>s+v,0).toLocaleString('en')} records identified`).join('; ')}; `
    +`${f.included.toLocaleString('en')} ${f.included===1?'report':'reports'} of included studies.`;
  return `<svg class="prisma-flow" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-label="${esc(said)}" xmlns="http://www.w3.org/2000/svg">`
    +'<defs><marker id="flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
    +'<path d="M0 0L10 5L0 10z" fill="#3b3b3b"/></marker></defs>'
    +`<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>`
    +(title?`<text x="16" y="28" font-size="17" font-weight="600" fill="#1a1a1a" font-family="system-ui, sans-serif">${esc(title)}</text>`:'')
    +parts.join('')+'</svg>';
}

/** WHAT THE DIAGRAM SAYS, for Results and the write-up, as a transmission tree says what it drew. */
export function flowSentence(f:Flow):string{
  const ids=f.routes.map(r=>`${r.name.toLowerCase()}, ${r.identified.reduce((s,[,v])=>s+v,0).toLocaleString('en')} records identified`);
  return `The PRISMA 2020 flow diagram: ${ids.join('; ')}; ${f.included.toLocaleString('en')} ${f.included===1?'report':'reports'} of included studies.`;
}

/** THE FLOW IN APPRAISE WORKS' DIALOG (0.225): each stage, and what left it, filled in as the decisions are made. The
 *  same counts as the diagram, in PRISMA 2020's words; the diagram itself is Appraisal summaries' with Chart output. */
export function flowSteps(c:ReturnType<typeof prismaCounts>):string{
  const n=(x:number)=>x.toLocaleString('en');
  const step=(main:string,count:number,out?:[string,number],extra='')=>`<li><span class="appraise-flow-main">${main} <b>${n(count)}</b>${extra}</span>`
    +(out?`<span class="appraise-flow-out">→ ${out[0]} <b>${n(out[1])}</b></span>`:'')+'</li>';
  return `<ol class="appraise-flow" data-appraise-counts aria-label="The flow of works so far">`
    +`<li><span class="appraise-flow-main"><b>${n(c.works)}</b> works${c.notScreened?`, <b>${n(c.notScreened)}</b> not yet screened`:''}</span></li>`
    +step('Records screened',c.screened,['Records excluded',c.excludedTitleAbstract])
    +step('Reports sought for retrieval',c.soughtForRetrieval,['Reports not retrieved',c.notRetrieved],
      c.awaitingFullText?`, <b>${n(c.awaitingFullText)}</b> awaiting assessment`:'')
    +step('Reports assessed for eligibility',c.assessedFullText,['Reports excluded',c.excludedFullText])
    +step('Reports included',c.included)+'</ol>';
}
