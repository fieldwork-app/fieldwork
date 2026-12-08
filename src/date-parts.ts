/** PARTS OF A DATE (2026-12-08, TODO 0.221 (d)): what a rule can take from a date to write as a column. Epi weeks follow
 *  the MMWR rule: a week runs Sunday to Saturday, and week 1 of a year is the first such week whose Wednesday falls in
 *  that year, so the epi year is the year of the week's Wednesday, and the week number counts weeks from there. Months
 *  and weekdays are named and numbered as Cases by period names and numbers them: the weekday 1 for Monday to 7 for
 *  Sunday. ISO weeks are not offered: none was asked for. */
import {WEEKDAYS,MONTHS} from './case-series.js';

export const DATE_PARTS=['epi-week','epi-year','month','month-name','weekday','weekday-name'] as const;
export type DatePart=typeof DATE_PARTS[number];
/** The words for each part, in the rule editor and in what a step says. */
export const DATE_PART_WORDS:Record<DatePart,string>={'epi-week':'epi week','epi-year':'epi year','month':'month number',
  'month-name':'month name','weekday':'weekday number','weekday-name':'weekday name'};
/** A NUMBER'S UNIT, declared on the column so a step after reads it as a number of weeks or a year. A name has none. */
export const DATE_PART_UNITS:Partial<Record<DatePart,string>>={'epi-week':'week','epi-year':'year','month':'month','weekday':'weekday'};
export const isNamePart=(part:DatePart)=>part==='month-name'||part==='weekday-name';

/** The part of a date given as days since 1970-01-01 (UTC). */
export function datePartOf(day:number,part:DatePart):number|string{
  const date=new Date(day*86400000);
  switch(part){
    case 'month':return date.getUTCMonth()+1;
    case 'month-name':return MONTHS[date.getUTCMonth()]!;
    case 'weekday':return (date.getUTCDay()+6)%7+1;
    case 'weekday-name':return WEEKDAYS[(date.getUTCDay()+6)%7]!;
    default:{
      // THE WEEK'S WEDNESDAY decides its year; the week's number counts from that year's first Wednesday.
      const wednesday=day-date.getUTCDay()+3;
      const year=new Date(wednesday*86400000).getUTCFullYear();
      if(part==='epi-year')return year;
      const first=Date.UTC(year,0,1)/86400000;
      return Math.floor((wednesday-first)/7)+1;
    }
  }
}
