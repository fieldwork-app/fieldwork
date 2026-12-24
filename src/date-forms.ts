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
  'day month-name year':'Day, month name, year, such as 18-Mar-2026',
  'excel-serial':'Excel serial number, such as 46099',
  'dhis2-week':'DHIS2 week, such as 2026W12, read as its first day'};

export type DateRead={iso:string}|{unreadable:string}|{blank:true};

const pad=(n:number)=>String(n).padStart(2,'0');
const isoOf=(y:number,m:number,d:number)=>`${String(y).padStart(4,'0')}-${pad(m)}-${pad(d)}`;
const exists=(y:number,m:number,d:number)=>{const t=new Date(Date.UTC(y,m-1,d));
  return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
const ISO=/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?$/;
const MONTHS=['january','february','march','april','may','june','july','august','september','october','november','december'];
/** A month by its English name or its first three letters, in any case. */
const monthNamed=(word:string)=>{const w=word.toLowerCase();
  const i=MONTHS.findIndex(m=>m===w||(w.length===3&&m.startsWith(w))||(w==='sept'&&m==='september'));return i<0?undefined:i+1;};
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
  if(ISO.test(text))return {iso:text.replace(' ','T').slice(0,16)};
  if(form==='excel-serial'){
    // EXCEL'S 1900 SYSTEM: serial 1 is 1900-01-01, and 60 is the 29 February 1900 Excel keeps from Lotus 1-2-3, a day
    // that never was; from 61 the days run from 1899-12-30. A fraction is the time of day.
    if(!/^\d+(?:\.\d+)?$/.test(text))return {unreadable:`"${text}" is not an Excel serial number`};
    const n=Number(text),day=Math.floor(n);
    if(day<1)return {unreadable:`"${text}" is before Excel's first day, 1900-01-01`};
    if(day===60)return {unreadable:`"${text}" is 29 February 1900, a day Excel counts and the calendar does not`};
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
    const m=/^(\d{1,2})[-\s/.]([A-Za-z]+)\.?[-\s/.](\d{2}|\d{4})$/.exec(datePart!);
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
