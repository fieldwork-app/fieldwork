/** THE RECORDS POINT DATA HANDS ON, one reading for the run and for Data quality (fepi-1 follow-up, 0.237): the file's
 *  records, or a connected table's, repaired as declared, then edited by hand (experiment 214), then each attribute
 *  whose date form is declared and accepted read as year-month-day. A value that does not fit is a finding and is
 *  handed on as written, as Tabular data's is; the records the step holds are not changed. */
import {applyFeatureEdits,editsAt,type EditEntry} from './cell-edits.js';
import {applyRepairs} from './column-profile.js';
import type {ColumnRepair} from './types.js';
import type {ColumnDeclarations} from './column-metadata.js';
import {confirmedDateForms,readDeclaredDates,unreadDateSaid,type ColumnDateForm} from './date-forms.js';

type Feature={id?:string|number;properties?:Record<string,unknown>};
export interface PointsFinding {kind:'unreadable-value';column:string;rows:number[];value:string;dateForm:ColumnDateForm;text:string}

export function pointsHandedOn<F extends Feature>(params:{data?:{features?:readonly F[]};repairs?:ColumnRepair[];edits?:EditEntry[];columns?:ColumnDeclarations},
  from?:readonly F[]):{features:F[];edited:ReturnType<typeof applyFeatureEdits<F>>;findings:PointsFinding[]}{
  const edited=applyFeatureEdits(applyRepairs((from??params.data?.features??[]) as F[],params.repairs??[]),editsAt(params.edits??[]));
  const present=[...new Set(edited.features.flatMap(f=>Object.keys(f.properties??{})))];
  const declared=confirmedDateForms(params.columns,present);
  if(!declared.length)return {features:edited.features,edited,findings:[]};
  const {records,unread}=readDeclaredDates(edited.features.map(f=>f.properties??{}),declared);
  const features=edited.features.map((f,i)=>records[i]===(f.properties??{})?f:{...f,properties:records[i]});
  return {features,edited,findings:unread.map(u=>({kind:'unreadable-value',column:u.column,rows:u.rows,value:u.value,dateForm:u.form,text:unreadDateSaid(u)}))};
}
