/** REPORTING COMPLETENESS, PER PERIOD (fepi-4, 0.236). A weekly count that drops because facilities stopped reporting reads
 *  as control: 42 cases then 18 is not a fall when completeness fell from 95% to 48% at the same time. This puts the
 *  number of units that reported beside every period, names the silent ones, and says which periods fall below the
 *  target -- never withholding a count (`diagnose-never-refuse-data`).
 *
 *  WHAT "REPORTED" CAN MEAN HERE. A unit has reported in a period where at least one of its records falls in that period.
 *  That holds where every report leaves a row: a table of counts per unit and period, whose 0 is a zero report and whose
 *  missing row is silence; or a feed of every visit, where a working facility has rows every week. It does not hold for
 *  a list of cases alone, where a facility with no case in a week leaves no row either; the sentence says so.
 *
 *  THE EXPECTED UNITS (the practitioner, 2026-12-22): a connected register of the units that should report, as IDSR
 *  defines completeness; without one, the units seen anywhere in the series, which cannot see a unit that never reported,
 *  so completeness is then an upper bound and said to be one. */
import type {DataTable} from './data-table.js';

/** WHO's IDSR target for completeness, the figure the field epidemiology audit cites; the practitioner may set another. */
export const IDSR_COMPLETENESS_TARGET=80;

export interface PeriodCompleteness {
  key:string; label:string; expected:number; reported:number;
  /** reported over expected, as a percentage; null where nothing is expected. */
  completeness:number|null;
  /** The expected units with no record in this period, in order. */
  silent:string[];
  belowTarget:boolean;
}
export interface ReportingCompleteness {
  unitField:string;
  /** Where the expected units came from. */
  expectedFrom:'register'|'series';
  registerColumn?:string;
  expectedUnits:number;
  target:number;
  periods:PeriodCompleteness[];
  /** Units with records that the register does not list: counted nowhere in the completeness, named here. */
  notInRegister:string[];
  /** Records with no unit: they count as cases, and as no unit's report. */
  unitlessRecords:number;
}

/** The units a register lists, in its column: a key column or its value column, blanks left out. */
export function registerUnits(register:DataTable,column:string):string[]{
  if(register?.kind!=='data-table')throw new Error('Connect a table listing the units that should report.');
  const isKey=register.keys.includes(column);
  if(!isKey&&register.valueField!==column)
    throw new Error(`The register has no "${column}" column. Its columns are: ${[...register.keys,register.valueField].join(', ')}.`);
  const units=new Set<string>();
  for(const row of register.rows){const v=String((isKey?row.key[column]:row.value)??'').trim();if(v)units.add(v);}
  if(!units.size)throw new Error(`The register's "${column}" column names no unit.`);
  return [...units].sort((a,b)=>a.localeCompare(b));
}

/** Each period's completeness from the units that reported in it. Periods in order, as the series has them. */
export function reportingCompleteness(reported:{key:string;label:string;units:string[]}[],o:{unitField:string;unitlessRecords:number;
  target?:number;register?:{column:string;units:string[]}}):ReportingCompleteness{
  const target=o.target??IDSR_COMPLETENESS_TARGET;
  if(!(target>=0&&target<=100))throw new Error('State the completeness target as a percentage from 0 to 100.');
  const seen=new Set(reported.flatMap(p=>p.units));
  const expected=o.register?o.register.units:[...seen].sort((a,b)=>a.localeCompare(b));
  const listed=new Set(expected);
  const periods=reported.map(({key,label,units})=>{
    const here=new Set(units),count=expected.filter(u=>here.has(u)).length;
    const completeness=expected.length?count/expected.length*100:null;
    return {key,label,expected:expected.length,reported:count,completeness,silent:expected.filter(u=>!here.has(u)),
      belowTarget:completeness!==null&&completeness<target};
  });
  return {unitField:o.unitField,expectedFrom:o.register?'register':'series',...(o.register?{registerColumn:o.register.column}:{}),
    expectedUnits:expected.length,target,periods,notInRegister:o.register?[...seen].filter(u=>!listed.has(u)).sort((a,b)=>a.localeCompare(b)):[],
    unitlessRecords:o.unitlessRecords};
}

const pct=(v:number)=>`${v.toLocaleString('en-US',{maximumFractionDigits:1})}%`;
const named=(units:string[],most=5)=>units.length<=most?units.join(', '):`${units.slice(0,most).join(', ')} and ${units.length-most} more`;

/** IN WORDS, beside the table: what was expected, which periods fall below the target and who was silent, and what
 *  "reported" can mean for these records. */
export function completenessSentence(c:ReportingCompleteness,period:string):string{
  const from=c.expectedFrom==='register'
    ?`${c.expectedUnits} units the register lists in ${c.registerColumn}`
    :`the ${c.expectedUnits} units seen anywhere in the series, so a unit that never reported is not counted and each figure is an upper bound`;
  const low=c.periods.filter(p=>p.belowTarget);
  const shares=c.periods.map(p=>p.completeness).filter((v):v is number=>v!==null);
  const range=!shares.length?'no figure':Math.min(...shares)===Math.max(...shares)?pct(shares[0]!)
    :`from ${pct(Math.min(...shares))} to ${pct(Math.max(...shares))}`;
  return `Reporting completeness by ${period}, a unit reporting where it has a record in the ${period}: ${range} of ${from}. `
    +(low.length
      ?`Below the ${pct(c.target)} target in ${low.length} of ${c.periods.length}: `
        +low.slice(0,6).map(p=>`${p.label} ${pct(p.completeness!)}${p.silent.length?` (silent: ${named(p.silent,3)})`:''}`).join('; ')
        +(low.length>6?`; and ${low.length-6} more`:'')+'. A count in such a period may be low because units did not report. '
      :`Every ${period} meets the ${pct(c.target)} target. `)
    +(c.notInRegister.length?`${c.notInRegister.length} unit${c.notInRegister.length===1?'':'s'} with records ${c.notInRegister.length===1?'is':'are'} not in the register: ${named(c.notInRegister)}. `:'')
    +(c.unitlessRecords?`${c.unitlessRecords} record${c.unitlessRecords===1?' has':'s have'} no ${c.unitField} and count${c.unitlessRecords===1?'s':''} as no unit's report. `:'')
    +'In a list of cases alone, a unit with no case in a period has no record either, so it reads as silent here.';
}
