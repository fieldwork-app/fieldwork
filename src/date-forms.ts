/** A DATE IN ITS COLUMN'S DECLARED FORM (fepi-1, second half, 0.237; the practitioner, 2026-12-24: "Agree with plan").
 *  Field line lists arrive with dates written 03/04/2026, 18-Mar-2026, as Excel's serial numbers, or as DHIS2 week ids,
 *  and every step reads year-month-day. The form is declared for the column in Describe columns…, never guessed:
 *  03/04/2026 is 3 April or 4 March, and only the person who knows the file can say which. A cell that does not fit
 *  the declared form is unreadable, with the reason, and is never read some other way. A cell already written
 *  year-month-day is read as it is, in every form: it is not ambiguous, and Excel's own date cells arrive that way. */

export const COLUMN_DATE_FORMS=['day/month/year','month/day/year','day month-name year','excel-serial','dhis2-week'] as const;
export type ColumnDateForm=typeof COLUMN_DATE_FORMS[number];
/** Each form in the words Describe columns… offers, with an example. */
export const COLUMN_DATE_FORM_WORDS:Record<ColumnDateForm,string>={
  'day/month/year':'Day/month/year, such as 18/03/2026',
  'month/day/year':'Month/day/year, such as 03/18/2026',
  'day month-name year':'Day, month name, year, such as 18-Mar-2026 or 18 mars 2026 (English, French, Spanish or Portuguese)',
  'excel-serial':'Excel serial number, such as 46099',
  'dhis2-week':'DHIS2 week, such as 2026W12, read as its first day'};

export type DateRead={iso:string}|{unreadable:string}|{blank:true};

const pad=(n:number)=>String(n).padStart(2,'0');
const isoOf=(y:number,m:number,d:number)=>`${String(y).padStart(4,'0')}-${pad(m)}-${pad(d)}`;
const exists=(y:number,m:number,d:number)=>{const t=new Date(Date.UTC(y,m-1,d));
  return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
const ISO=/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?$/;
/** EACH MONTH'S NAMES IN ENGLISH, FRENCH, SPANISH AND PORTUGUESE (fepi-1 follow-up, 0.237), written without accents and
 *  in lower case, as a cell is compared once its accents are taken off: full names and the abbreviations each language
 *  writes. No name stands for two months across the four; the unit test holds that. A name in another language is
 *  unreadable, never matched to the nearest. */
export const MONTH_NAMES:readonly (readonly string[])[]=[
  ['january','jan','janvier','janv','enero','ene','janeiro'],
  ['february','feb','fevrier','fevr','fev','febrero','fevereiro'],
  ['march','mar','mars','marzo','marco'],
  ['april','apr','avril','avr','abril','abr'],
  ['may','mai','mayo','maio'],
  ['june','jun','juin','junio','junho'],
  ['july','jul','juillet','juil','julio','julho'],
  ['august','aug','aout','agosto','ago'],
  ['september','sep','sept','septembre','septiembre','setiembre','setembro','set'],
  ['october','oct','octobre','octubre','outubro','out'],
  ['november','nov','novembre','noviembre','novembro'],
  ['december','dec','decembre','diciembre','dic','dezembro','dez']];
const MONTH_OF=new Map(MONTH_NAMES.flatMap((names,i)=>names.map(name=>[name,i+1] as const)));
/** A month by one of its names, in any case, accents optional. */
const monthNamed=(word:string)=>MONTH_OF.get(word.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase());
/** A time of day after the date, 24-hour: `14:05` or `14:05:30`, kept to the minute as Cases by period reads it. */
function timeOf(text:string|undefined):{hm:string}|{bad:true}|undefined{
  if(text===undefined)return undefined;
  const m=/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(text);
  if(!m||+m[1]!>23||+m[2]!>59||(m[3]!==undefined&&+m[3]>59))return {bad:true};
  return {hm:`${pad(+m[1]!)}:${m[2]}`};
}
const WEEK_STARTS:Record<string,number>={'':1,Sun:0,Sat:6};

export function readDateIn(raw:unknown,form:ColumnDateForm):DateRead{
  const text=raw===null||raw===undefined?'':String(raw).trim();
  if(!text)return {blank:true};
  // ALREADY YEAR-MONTH-DAY, READ AS IT IS WHERE IT IS A DAY (Gemini's review of validation-lab PR #35, 2026-12-24): its
  // shape alone let 2026-02-30 and 25:99 through as dates.
  if(ISO.test(text)){
    const [y,mo,d]=[+text.slice(0,4),+text.slice(5,7),+text.slice(8,10)];
    if(!exists(y,mo,d))return {unreadable:`"${text}" is not a day`};
    const time=timeOf(text.length>10?text.slice(11):undefined);
    if(time&&'bad' in time)return {unreadable:`"${text}" has a time that is not hh:mm`};
    return {iso:text.slice(0,10)+(time&&'hm' in time?`T${time.hm}`:'')};
  }
  if(form==='excel-serial'){
    // EXCEL'S 1900 SYSTEM: serial 1 is 1900-01-01, and 60 is the 29 February 1900 Excel keeps from Lotus 1-2-3, a day
    // that never was; from 61 the days run from 1899-12-30. A fraction is the time of day.
    if(!/^\d+(?:\.\d+)?$/.test(text))return {unreadable:`"${text}" is not an Excel serial number`};
    const n=Number(text),day=Math.floor(n);
    if(day<1)return {unreadable:`"${text}" is before Excel's first day, 1900-01-01`};
    if(day===60)return {unreadable:`"${text}" is 29 February 1900, a day Excel counts and the calendar does not`};
    // EXCEL'S LAST DAY is 9999-12-31, serial 2,958,465 (PR #69's review): past it a mistyped 20260318 read as the year
    // 57369, and a larger number threw instead of being listed.
    if(day>2_958_465)return {unreadable:`"${text}" is after Excel's last day, 9999-12-31`};
    // To the nearest minute, so 0.99999 is the next day's midnight and not 23:60.
    const minutes=Math.round((n-day)*1440),t=Date.UTC(1899,11,day<60?31:30)+day*86_400_000+minutes*60_000;
    const iso=new Date(t).toISOString();
    return minutes%1440===0?{iso:iso.slice(0,10)}:{iso:iso.slice(0,16)};
  }
  if(form==='dhis2-week'){
    // A DHIS2 WEEK ID, as Cases by period writes it: 2026W12, 2026SunW12, 2026SatW12. Week 1 is the first week holding
    // four or more days of the year; the week is read as its first day.
    const m=/^(\d{4})(Sun|Sat)?W(\d{1,2})$/.exec(text);
    if(!m)return {unreadable:`"${text}" is not a DHIS2 week, such as 2026W12`};
    const year=+m[1]!,start=WEEK_STARTS[m[2]??'']!,week=+m[3]!;
    // Week 1 holds 4 January, whatever day the week starts on: a week holding it has four or more days of the year,
    // and the week before has three or fewer. Its first day is the start day on or before 4 January.
    const jan4=new Date(Date.UTC(year,0,4)),firstDay=new Date(jan4);
    firstDay.setUTCDate(4-(jan4.getUTCDay()-start+7)%7);
    const day=new Date(firstDay);day.setUTCDate(firstDay.getUTCDate()+(week-1)*7);
    // The week must be the year's: its fourth day in that year.
    const fourth=new Date(day);fourth.setUTCDate(day.getUTCDate()+3);
    if(week<1||fourth.getUTCFullYear()!==year)return {unreadable:`"${text}": ${year} has no week ${week} of that kind`};
    return {iso:day.toISOString().slice(0,10)};
  }
  const [datePart,timePart,...rest]=text.split(/\s+(?=\d{1,2}:)/);
  const time=timeOf(timePart);
  if(rest.length||(time&&'bad' in time))return {unreadable:`"${text}" has a time that is not hh:mm`};
  let y:number,mo:number,d:number;
  if(form==='day month-name year'){
    const m=/^(\d{1,2})[-\s/.](\p{L}+)\.?[-\s/.](\d{2}|\d{4})$/u.exec(datePart!);
    const month=m?monthNamed(m[2]!):undefined;
    if(!m||!month)return {unreadable:`"${text}" is not day month-name year`};
    if(m[3]!.length===2)return {unreadable:`"${text}" has a two-digit year`};
    [d,mo,y]=[+m[1]!,month,+m[3]!];
  }else{
    const m=/^(\d{1,2})([/.-])(\d{1,2})\2(\d{2}|\d{4})$/.exec(datePart!);
    if(!m)return {unreadable:`"${text}" is not ${form}`};
    if(m[4]!.length===2)return {unreadable:`"${text}" has a two-digit year`};
    const [a,b]=[+m[1]!,+m[3]!];
    [d,mo]=form==='day/month/year'?[a,b]:[b,a];
    y=+m[4]!;
  }
  if(!exists(y,mo,d))return {unreadable:`"${text}" is not a day written ${form}`};
  return {iso:isoOf(y,mo,d)+(time&&'hm' in time?`T${time.hm}`:'')};
}

/** A value that did not fit its column's declared form, gathered: one per column and value, with the rows (from 1). */
export interface DateUnread {column:string;value:string;why:string;form:ColumnDateForm;rows:number[]}
/** THE DECLARED COLUMNS OF EACH RECORD READ, the one reading Tabular data's rows and Point data's records share: a date
 *  that fits becomes year-month-day, a value that does not is left as written and gathered, a blank stays blank. Each
 *  record is copied before it is changed, and only where a column is declared. */
export function readDeclaredDates<R extends Record<string,unknown>>(records:readonly R[],declared:readonly (readonly [string,ColumnDateForm])[]):{records:R[];unread:DateUnread[]}{
  if(!declared.length)return {records:records as R[],unread:[]};
  const unread=new Map<string,DateUnread>();
  const out=records.map((record,i)=>{
    let copy:R|undefined;
    for(const [column,form] of declared){
      const raw=record[column],read=readDateIn(raw,form);
      if('iso' in read){if(read.iso!==raw){copy??={...record};(copy as Record<string,unknown>)[column]=read.iso;}}
      else if('unreadable' in read){
        const value=String(raw),at=`${column}\u0000${value}`,held=unread.get(at);
        if(held)held.rows.push(i+1);else unread.set(at,{column,value,why:read.unreadable,form,rows:[i+1]});
      }
    }
    return copy??record;
  });
  return {records:out,unread:[...unread.values()]};
}
/** The finding's words: the reason as the reader says it, without the value it begins with. */
export const unreadDateSaid=(u:DateUnread)=>`${JSON.stringify(u.value)} in ${u.column} ${u.why.replace(/^"[^"]*"\s*/,'')}: handed on as written, not read as a date.`;
/** The columns whose form is declared and accepted, among those present. */
export const confirmedDateForms=(columns:Record<string,{dateForm?:ColumnDateForm;confirmed:boolean}>|undefined,present:readonly string[])=>
  Object.entries(columns??{}).filter(([column,meta])=>meta.dateForm&&meta.confirmed&&present.includes(column)).map(([column,meta])=>[column,meta.dateForm!] as const);
