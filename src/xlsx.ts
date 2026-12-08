/** AN EXCEL WORKBOOK'S SHEETS AS TABLES, for reading a data dictionary. Experiment 172.
 *
 *  The practitioner, 2026-11-04: *"data dictionary could be CSV, Stata or Excel."* The Salmonella example's codebook is
 *  `Codebook_Luczynska_et_al_2022.xlsx`. A workbook is a zip of XML: each sheet's cells, and the strings they share.
 *  Values are read as text, as written; formulas give their cached value; formatting is ignored. Read here without a
 *  library and without a DOM, so it runs wherever the table dialog does. */
import {strFromU8} from 'fflate';
import {unzipBounded,unlessTooLarge} from './zip-bounded.js';

/** `headerRow` is the sheet's row number the headers were read from; `above` holds the rows over it, as written. */
export interface Sheet {name:string; headers:string[]; rows:string[][]; headerRow?:number; above?:string[][]}

const decode=(text:string)=>text.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'")
  .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
  .replace(/&amp;/g,'&');
/** All the text runs in an element, joined: a rich-text string is several `<t>` runs. */
const textOf=(xml:string)=>[...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>decode(m[1]!)).join('');
/** Column letters to a zero-based index: A is 0, Z 25, AA 26. */
const columnIndex=(letters:string)=>[...letters].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
/** XFD, the last column Excel has: a cell named past it is not Excel's, and would set the table's width (P7). */
const LAST_COLUMN=16_383;
/** A NAMESPACE PREFIX ON EVERY TAG (2026-12-08): Microsoft Planner writes `<x:row>`, `<x:c>`, `<x:v>`. The prefix says
 *  nothing the reader needs, so it is dropped from tag names; attributes such as `r:id` keep theirs. */
const unprefixed=(xml:string)=>xml.replace(/<(\/?)[A-Za-z_][\w.-]*:(?=[A-Za-z_])/g,'<$1');
/** Excel's built-in number formats that are dates or times: 14–22 and 45–47. */
const BUILT_IN_DATES=new Set([14,15,16,17,18,19,20,21,22,45,46,47]);
/** A format code is a date or time when, outside quoted text, escapes and [brackets], it names a day, month, year, hour
 *  or second. `[$-en]M/d/yyyy;@` is one; `0.00%` and `@` are not. */
const isDateCode=(code:string)=>/[dmyhs]/i.test(code.replace(/"[^"]*"|\\.|\[[^\]]*\]/g,''));
const pad=(n:number)=>String(n).padStart(2,'0');
/** A DATE CELL READ AS ISO, WITH ITS TIME OF DAY (the practitioner, 2026-12-07: *"FW should keep time of day."*). The cell
 *  holds days since the workbook's epoch and the fraction of a day; the format only decides what Excel shows. A whole
 *  day is `2025-08-20`, one with a time `2025-08-20T15:00`, with seconds where it has them. No zone: it is the clock
 *  time the file wrote. In the 1900 system Excel counts a 29 February 1900 that never was: serials before it are a
 *  day early against the calendar, and 60 itself is no date, so it is read as written. */
function excelDate(serial:number,date1904:boolean):string|undefined{
  if(!Number.isFinite(serial)||serial<0)return undefined;
  const whole=Math.floor(serial);
  if(!date1904&&whole===60)return undefined;
  let seconds=Math.round((serial-whole)*86_400),days=whole;
  if(seconds===86_400){days+=1;seconds=0;}
  const epoch=date1904?Date.UTC(1904,0,1):!date1904&&whole<60?Date.UTC(1899,11,31):Date.UTC(1899,11,30);
  const at=new Date(epoch+days*86_400_000);
  const date=`${at.getUTCFullYear()}-${pad(at.getUTCMonth()+1)}-${pad(at.getUTCDate())}`;
  if(!seconds)return date;
  const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),sec=seconds%60;
  return `${date}T${pad(h)}:${pad(m)}${sec?`:${pad(sec)}`:''}`;
}

export function readXlsx(bytes:Uint8Array):Sheet[]{
  let files:Record<string,Uint8Array>;
  try{files=unzipBounded(bytes);}catch(e){throw unlessTooLarge(e,'This is not an Excel workbook (.xlsx). An older .xls file needs saving as .xlsx or CSV first.');}
  const read=(path:string)=>files[path]?unprefixed(strFromU8(files[path]!)):undefined;
  const workbook=read('xl/workbook.xml');
  if(!workbook)throw new Error('This zip is not an Excel workbook: it has no xl/workbook.xml.');
  const shared=[...(read('xl/sharedStrings.xml')??'').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>textOf(m[1]!));
  const date1904=/<workbookPr\b[^>]*\bdate1904="(1|true)"/.test(workbook);
  // Which cell styles show a date: each style names a number format, built in or written in styles.xml.
  const styles=read('xl/styles.xml')??'';
  const codes=new Map([...styles.matchAll(/<numFmt\b[^>]*>/g)].map(m=>[Number(/numFmtId="(\d+)"/.exec(m[0])?.[1]),decode(/formatCode="([^"]*)"/.exec(m[0])?.[1]??'')]));
  const xfs=/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1]??'';
  const dateStyles=[...xfs.matchAll(/<xf\b[^>]*>/g)].map(m=>{const id=Number(/numFmtId="(\d+)"/.exec(m[0])?.[1]??0);
    return codes.has(id)?isDateCode(codes.get(id)!):BUILT_IN_DATES.has(id);});
  // Sheet names in workbook order, and the file each one lives in.
  const rels=new Map([...(read('xl/_rels/workbook.xml.rels')??'').matchAll(/<Relationship\b[^>]*>/g)].map(m=>{
    const id=/Id="([^"]+)"/.exec(m[0])?.[1],target=/Target="([^"]+)"/.exec(m[0])?.[1];
    return [id,target?.replace(/^\/?(xl\/)?/,'xl/')];}));
  const sheets=[...workbook.matchAll(/<sheet\b[^>]*>/g)].map(m=>({name:decode(/name="([^"]*)"/.exec(m[0])?.[1]??''),
    path:rels.get(/r:id="([^"]+)"/.exec(m[0])?.[1])}));
  return sheets.filter(s=>s.path&&files[s.path]).map(({name,path})=>{
    // Rows and cells go where their address puts them; one written without an address follows the one before it.
    const grid:string[][]=[];
    for(const row of read(path!)!.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)){
      const cells:string[]=[];let next=0;
      for(const cell of row[2]!.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
        const attrs=cell[1]!,body=cell[2]??'';
        const address=/\br="([A-Z]+)(\d+)"/.exec(attrs),at=address?columnIndex(address[1]!):next;
        if(at>LAST_COLUMN)throw new Error(`Sheet "${name}" has a cell at ${address?`${address[1]}${address[2]}`:`column ${at+1}`}, past XFD, the last column Excel has: the workbook is damaged.`);
        next=at+1;
        const type=/\bt="([^"]+)"/.exec(attrs)?.[1],style=Number(/\bs="(\d+)"/.exec(attrs)?.[1]??0);
        const value=/<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
        const date=(type===undefined||type==='n')&&value!==undefined&&value.trim()!==''&&dateStyles[style]?excelDate(Number(value),date1904):undefined;
        cells[at]=date??(type==='s'?shared[Number(value)]??'':type==='inlineStr'?textOf(body):value===undefined?'':decode(value));
      }
      const number=Number(/\br="(\d+)"/.exec(row[1]!)?.[1]??grid.length+1);
      grid[Math.max(number-1,grid.length)]=Array.from(cells,c=>c??'');
    }
    // A row Excel did not write is an empty row (a hole in the grid until filled here).
    const written=Array.from(grid,r=>r??[]),width=Math.max(0,...written.map(r=>r.length));
    const filled=written.map(r=>Array.from({length:width},(_,i)=>(r[i]??'').trim()));
    // THE HEADER UNDER A BLOCK OF DETAILS (2026-12-08): Planner writes the plan's name, owner and dates above its table,
    // then an empty row, then the header on row 9. The header is the first row after the last empty row above the
    // sheet's widest row, when that row holds names and the block above is at most half as wide; otherwise it is the
    // first row, as before. The rows above are kept.
    const count=(r:string[])=>r.filter(Boolean).length,widest=Math.max(0,...filled.map(count));
    const first=filled.findIndex(r=>count(r)===widest);
    let start=0;
    for(let i=0;i<first;i++)if(!count(filled[i]!))start=i+1;
    while(start<filled.length&&!count(filled[start]!))start++;
    // Only a block of details moves it: every row above at most half as wide as the header, and a header of names, not
    // numbers. A table with an empty row inside it keeps its first row.
    const header=filled[start]??[],named=header.every(c=>!c||!Number.isFinite(Number(c))&&!/^\d{4}-\d\d-\d\d/.test(c));
    if(start&&(!named||filled.slice(0,start).some(r=>count(r)*2>count(header)))){start=0;while(start<filled.length&&!count(filled[start]!))start++;}
    const [headers=[],...rows]=filled.slice(start);
    const above=filled.slice(0,start).filter(r=>r.some(Boolean)).map(r=>r.slice(0,Math.max(...r.map((c,i)=>c?i+1:0))));
    return {name,headers,rows:rows.filter(r=>r.some(Boolean)),headerRow:start+1,above};
  });
}
