/** PICTURES SHOWN FROM OBJECT URLS, NOT AS TEXT IN THE PAGE (0.218).
 *
 *  A map figure carries its pictures inside its SVG as base64 `data:` URIs, which is right for a figure saved or sent on
 *  its own. Shown in the page, every one of those characters is HTML to parse: South London's draft held the
 *  high-resolution scan of Snow's Map 2 in two figures, twice each, and parsed 124 MB of HTML on every open and redraw,
 *  2 to 3 s on a laptop and past 15 s on Verify on WebKit. The scan stays at full resolution (it is there to be read
 *  when zoomed); here each picture becomes one object URL, made once and reused for as long as the page is open. */
const made=new Map<string,string>();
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

export function withObjectUrls(html:string):string{
  return html.replace(DATA_IMAGE,(whole,type:string,base64:string)=>{
    let url=made.get(whole);
    if(!url){url=URL.createObjectURL(new Blob([bytesOf(base64)],{type}));made.set(whole,url);}
    return url;});
}
