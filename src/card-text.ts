/** A CARD'S TEXT, FITTED TO THE CARD (the practitioner, 2026-12-04, of the Salmonella example's line list: "The sheer
 *  number of columns made the widget long"). Chosen that day: the names that fit in two lines of the card, then how many
 *  more; every name is in the card's hover box and in the Inspector. Measured with the card's own width and font, from a
 *  card drawn off screen once, so "fit" is what the canvas shows. */
const LINES=2;
let probe:{context:CanvasRenderingContext2D;width:number}|null|undefined;
function measure():typeof probe{
  if(probe!==undefined)return probe;
  if(typeof document==='undefined'||!document.body)return probe=null;
  const card=document.createElement('div');card.className='node';card.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden';
  const line=document.createElement('div');line.className='node-subtitle';line.textContent='x';card.append(line);document.body.append(card);
  // Read before the card is taken away: a detached element's computed style is empty, and the canvas then measured in
  // its own 10 px default, so three lines were taken for two.
  const style=getComputedStyle(line),width=line.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
  const font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  card.remove();
  const context=document.createElement('canvas').getContext('2d');
  if(!context||!(width>0))return probe=null;
  context.font=font;
  // Kept only once the card's own font is there: measured in the fallback font, three lines were taken for two. A font is
  // fetched only when something asks for it, so it is asked for here, and the cards are drawn again when it comes.
  const measured={context,width};
  if(!document.fonts||document.fonts.check(context.font))probe=measured;
  // A font that cannot be fetched leaves the card in the fallback, so the fallback's measure is kept.
  else if(!loading){loading=true;document.fonts.load(context.font).then(()=>{probe=undefined;redraw?.();},()=>{probe=measured;});}
  return measured;
}
let loading=false,redraw:(()=>void)|undefined;
/** What draws the cards again once their font has come. */
export function refitWhenFontsLoad(again:()=>void):void{redraw=again;}
/** How many lines the browser would wrap `text` into, breaking at spaces. */
function lines(text:string,{context,width}:{context:CanvasRenderingContext2D;width:number}):number{
  let count=1,line='';
  for(const word of text.split(' ')){
    const next=line?`${line} ${word}`:word;
    if(line&&context.measureText(next).width>width){count++;line=word;}else line=next;
  }
  return count;
}
/** The names, then `tail`, in at most two lines of a card: as many names as fit, then "and N more". */
export function fittedNames(names:readonly string[],tail:string,head='',noun='columns'):{text:string;full?:string}{
  const full=`${head}${names.join(', ')}${tail}`;
  const m=measure();
  if(!m||lines(full,m)<=LINES)return {text:full};
  let low=0,high=names.length-1;
  const said=(k:number)=>`${head}${k?`${names.slice(0,k).join(', ')} and ${names.length-k} more`:`${names.length} ${noun}`}${tail}`;
  while(low<high){const mid=Math.ceil((low+high)/2);if(lines(said(mid),m)<=LINES)low=mid;else high=mid-1;}
  return {text:said(low),full};
}
