/** A COLUMN RENAMED IS RENAMED WHERE IT IS READ (PR #59's review, 2026-12-15). Detection's measures and a count named for
 *  what it counts changed a column's name, and only the steps wired straight to them were told: a chart after Select
 *  rows kept the old name and drew nothing. The steps fed are followed past those that hand their rows on unchanged. */

type Node={id:string;type:string;params:unknown};
type Flow={nodes:Node[];edges:{from:string;to:string}[]};

/** The steps that hand their rows on as they were given them, so a column's name is the same after them. */
export const PASS_THROUGH:ReadonlySet<string>=new Set(['select_rows','one_row_per_value','relate_table','append_rows','apply_ruleset','transmission_chains']);

/** Every step fed by `fromId`, through the steps that pass its rows on; each once. */
export function stepsFed(workflow:Flow,fromId:string):Node[]{
  const seen=new Set<string>([fromId]),out:Node[]=[],queue=[fromId];
  while(queue.length){
    const at=queue.shift()!;
    for(const e of workflow.edges)if(e.from===at&&!seen.has(e.to)){
      seen.add(e.to);const n=workflow.nodes.find(x=>x.id===e.to);if(!n)continue;
      out.push(n);if(PASS_THROUGH.has(n.type))queue.push(n.id);}
  }
  return out;
}

/** A name of a step's own, kept clear of the table's other columns: a taken name gets a number after it. */
export const clearOf=(base:string,taken:readonly (string|undefined|null)[])=>{let n=base;for(let i=2;taken.includes(n);i++)n=`${base} ${i}`;return n;};

/** In each step `steps`, a column saved as `before` is read as `after`: the fields that hold a column of a table. Select
 *  rows' values are renamed only where it selects on `keyColumn`, the column whose values were renamed. */
export function renameColumnIn(steps:readonly Node[],renamed:(name:unknown)=>unknown,options:{valuesOf?:string}={}):void{
  for(const step of steps){
    const p=step.params as Record<string,unknown>|undefined;if(!p)continue;
    if(step.type==='chart_output'){
      const marks=p.seriesMarks as Record<string,unknown>|undefined;
      if(marks)p.seriesMarks=Object.fromEntries(Object.entries(marks).map(([k,v])=>[String(renamed(k)),v]));
      const signals=p.signals as {from?:unknown;on?:unknown}|undefined;
      if(signals){signals.from=renamed(signals.from);signals.on=renamed(signals.on);}
      if(Array.isArray(p.panelColumns))p.panelColumns=p.panelColumns.map(renamed);
      const points=p.points as Record<string,unknown>|undefined;
      if(points)for(const [k,v] of Object.entries(points))if(typeof v==='string')points[k]=renamed(v);
    }
    if(step.type==='rate'){p.numeratorField=renamed(p.numeratorField);p.denominatorField=renamed(p.denominatorField);}
    if(step.type==='select_rows'&&options.valuesOf!==undefined&&p.keyColumn===options.valuesOf&&Array.isArray(p.values))p.values=p.values.map(renamed);
  }
}

type Record_={one:string;many:string}|undefined;
/** THE NAME A COUNTING STEP GIVES ITS COUNT, from what one row is: Cases by period's "cases" and Group table's "rows"
 *  where nothing is said, kept clear of the step's key columns (a row said to be a "period" is not counted as one). */
export function countNameOf(step:Node,record:Record_):string|undefined{
  const p=step.params as Record<string,unknown>;
  if(step.type==='case_series'){
    const counted=p.source==='table'?!!p.rowAsCase:!p.weightField;
    return clearOf(counted?record?.many??'cases':'cases',['period',p.splitBy as string|undefined]);
  }
  if(step.type==='group_table'&&p.aggregate==='count')return clearOf(record?.many??'rows',(p.by as string[]|undefined)??[]);
  return undefined;
}

/** WHAT ONE ROW IS, CHANGED on the step `inputId`: each count named for it is renamed in the steps it feeds. */
export function renameCountsDownstream(workflow:Flow,inputId:string,before:Record_,after:Record_):void{
  for(const step of stepsFed(workflow,inputId)){
    const was=countNameOf(step,before),now=countNameOf(step,after);
    if(!was||!now||was===now)continue;
    renameColumnIn(stepsFed(workflow,step.id),name=>name===was?now:name);
  }
}
