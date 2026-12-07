/** NETWORK, THE STILL FIGURE (experiment 244, 2026-12-07: *"We should also include Network outputs"*). The canvas on
 *  screen cannot go into the Notes, a draft or a gallery, so the same drawing is made as an SVG from the same two tables:
 *  each node where the nodes table places it, sized by its degree as on the canvas, each link between the nodes it names.
 *  It computes nothing the canvas does not. Names are printed at 14 px, most linked first, wherever one fits without
 *  covering another; the rest are in the tables, which download beside it. */
import type {NetworkFigure} from './network-figure.js';

type Escape=(s:string)=>string;
/** The canvas's own colours (network-figure.ts falls back to these when the page names none). */
const INK='#1a1a1a',NODE='#1f6f5c',LINK='#6b6b6b',SURFACE='#ffffff';
const WIDTH=640,MARGIN=24,FONT=14;
/** Room around the drawing: at the sides for half a name, below for the largest node and the name under it. */
const SIDE=48,BELOW=MARGIN+12+FONT+6;

export function networkSvg(figure:NetworkFigure,esc:Escape,title:string):string{
  const nodes=figure.nodes;
  const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
  const [x0,x1,y0,y1]=nodes.length?[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]:[0,0,0,0];
  const spanX=x1-x0,spanY=y1-y0,inner=WIDTH-2*SIDE;
  // As wide as the page allows, as tall as the layout's own shape; a layout with no extent sits in the middle.
  const scale=spanX>0||spanY>0?Math.min(inner/(spanX||spanY),(inner*0.75)/(spanY||spanX)):1;
  const plotH=Math.max(120,Math.round((spanY||0)*scale)+MARGIN+BELOW);
  const offX=SIDE+(inner-spanX*scale)/2,offY=MARGIN+(plotH-MARGIN-BELOW-spanY*scale)/2;
  const at=new Map(nodes.map(n=>[n.id,{x:offX+(n.x-x0)*scale,y:offY+(n.y-y0)*scale}]));
  const most=Math.max(1,...nodes.map(n=>n.degree));
  const radius=(degree:number)=>4+8*Math.sqrt(degree/most);
  const r=(v:number)=>Math.round(v*10)/10;
  const arrow=figure.directed?' marker-end="url(#network-arrow)"':'';
  const links=figure.links.map(l=>{
    const a=at.get(l.source)!,b=at.get(l.target)!;
    if(!figure.directed)return `<line x1="${r(a.x)}" y1="${r(a.y)}" x2="${r(b.x)}" y2="${r(b.y)}"/>`;
    // An arrow stops at the edge of the node it points to, so its head is seen.
    const target=nodes.find(n=>n.id===l.target)!,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,stop=radius(target.degree)+1;
    return `<line x1="${r(a.x)}" y1="${r(a.y)}" x2="${r(b.x-dx/d*stop)}" y2="${r(b.y-dy/d*stop)}"${arrow}/>`;
  }).join('');
  const dots=nodes.map(n=>{const p=at.get(n.id)!;
    return `<circle cx="${r(p.x)}" cy="${r(p.y)}" r="${r(radius(n.degree))}"><title>${esc(n.label)}: ${n.degree} link${n.degree===1?'':'s'}</title></circle>`;}).join('');
  // NAMES WHERE THEY FIT, most linked first: a name is printed under its node unless it would cover a name already
  // printed or run off the figure. The width of a name is estimated, not measured, as no font is at hand to measure it.
  const placed:{x0:number;x1:number;y0:number;y1:number}[]=[];
  const names:string[]=[];
  for(const n of [...nodes].sort((a,b)=>b.degree-a.degree||a.label.localeCompare(b.label))){
    const p=at.get(n.id)!,w=n.label.length*FONT*0.56,top=p.y+radius(n.degree)+2;
    const box={x0:p.x-w/2-2,x1:p.x+w/2+2,y0:top,y1:top+FONT+2};
    if(box.x0<0||box.x1>WIDTH||box.y1>plotH)continue;
    if(placed.some(o=>box.x0<o.x1&&o.x0<box.x1&&box.y0<o.y1&&o.y0<box.y1))continue;
    placed.push(box);
    names.push(`<text x="${r(p.x)}" y="${r(top+FONT-2)}">${esc(n.label)}</text>`);
  }
  const named=names.length;
  // The sentence itself is the figure's note, printed as its caption, so only what the drawing leaves out is said here.
  const key=`${named===nodes.length?'Every node is named.':`${named.toLocaleString('en')} of ${nodes.length.toLocaleString('en')} named, the most linked first, where a name fits; every node is in the nodes table.`}`;
  const keyLines=wrap(key,Math.floor((WIDTH-2*MARGIN)/(FONT*0.52)));
  const top=title?36:8,height=top+plotH+keyLines.length*(FONT+6)+12;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="network-still" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${esc(figure.sentence)}">`
    +`<rect width="${WIDTH}" height="${height}" fill="${SURFACE}"/>`
    +(figure.directed?`<defs><marker id="network-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${LINK}"/></marker></defs>`:'')
    +(title?`<text x="${MARGIN}" y="26" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="${INK}">${esc(title)}</text>`:'')
    +`<g transform="translate(0,${top})">`
    +`<g stroke="${LINK}" stroke-width="1.5" stroke-opacity="0.7">${links}</g>`
    +`<g fill="${NODE}" stroke="${SURFACE}" stroke-width="1.5">${dots}</g>`
    +`<g font-family="system-ui, sans-serif" font-size="${FONT}" fill="${INK}" text-anchor="middle" stroke="${SURFACE}" stroke-width="3" paint-order="stroke">${names.join('')}</g>`
    +`</g>`
    +keyLines.map((line,i)=>`<text x="${MARGIN}" y="${top+plotH+FONT+4+i*(FONT+6)}" font-family="system-ui, sans-serif" font-size="${FONT}" fill="#4a4a4a">${esc(line)}</text>`).join('')
    +`</svg>`;
}

const wrap=(text:string,width:number)=>{
  const lines:string[]=[];let line='';
  for(const word of text.split(' ')){
    if(line&&(line+' '+word).length>width){lines.push(line);line=word;}else line=line?line+' '+word:word;
  }
  if(line)lines.push(line);
  return lines;
};
