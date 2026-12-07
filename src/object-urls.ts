/** PICTURES SHOWN FROM OBJECT URLS, NOT AS TEXT IN THE PAGE (0.218).
 *
 *  A map figure carries its pictures inside its SVG as base64 `data:` URIs, which is right for a figure saved or sent on
 *  its own. Shown in the page, every one of those characters is HTML to parse: South London's draft held the
 *  high-resolution scan of Snow's Map 2 in two figures, twice each, and parsed 124 MB of HTML on every open and redraw,
 *  2 to 3 s on a laptop and past 15 s on Verify on WebKit. The scan stays at full resolution (it is there to be read
 *  when zoomed); here each picture becomes one object URL, made once and reused while the draft is open. */
/** EACH SURFACE HOLDS ITS OWN (review of PR #24, 2026-12-07): the Notes tab and the draft show the same pictures from one
 *  object URL, and a picture is let go only when no surface shows it. Closing the draft released every one. */
export type ObjectUrlHolder='draft'|'notes';
const made=new Map<string,{url:string;holders:Set<ObjectUrlHolder>}>();
const DATA_IMAGE=/data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/gi;

/** The browser's own decoder where it has one (Chromium 140, Safari 18.2): measured on the scan, the loop below took
 *  most of a first open. */
const native=(Uint8Array as unknown as {fromBase64?:(text:string)=>Uint8Array<ArrayBuffer>}).fromBase64;
function bytesOf(base64:string):Uint8Array<ArrayBuffer>{
  if(native)return native(base64);
  const text=atob(base64),bytes=new Uint8Array(text.length);
  for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
  return bytes;
}

/** A picture that does not decode is left as it was (review of PR #24): one malformed picture in a note stopped the
 *  whole draft from drawing. */
export function withObjectUrls(html:string,holder:ObjectUrlHolder='draft'):string{
  return html.replace(DATA_IMAGE,(whole,type:string,base64:string)=>{
    let held=made.get(whole);
    if(!held){let url:string;try{url=URL.createObjectURL(new Blob([bytesOf(base64)],{type}));}catch{return whole;}
      held={url,holders:new Set()};made.set(whole,held);}
    held.holders.add(holder);
    return held.url;});
}

/** WHEN THE DRAFT CLOSES, OR NOTES IS DRAWN AGAIN (review of PR #24). Each picture was held, with its text, for as long
 *  as the page was open, across projects; now only while a surface shows it. `still` names the object URLs the holder
 *  shows after a redraw. */
export function releaseObjectUrls(holder:ObjectUrlHolder='draft',still:ReadonlySet<string>=new Set()):void{
  for(const [whole,held] of made){
    if(!held.holders.has(holder)||still.has(held.url))continue;
    held.holders.delete(holder);
    if(!held.holders.size){URL.revokeObjectURL(held.url);made.delete(whole);}
  }
}

/** The object URLs a piece of HTML shows. */
export const objectUrlsIn=(html:string):Set<string>=>new Set(html.match(/blob:[^"' )<>]+/g)??[]);
