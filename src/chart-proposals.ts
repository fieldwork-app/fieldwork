/** WHICH FORMS SUIT WHAT ARRIVED, question first (experiment 210, the proposer). The practitioner, 2026-11-13: *"It would
 *  also be useful to have potential chart type candidates appear on the dropdown, as we discussed in experiment 210."*
 *
 *  Rules over the shape of what arrived, each with the question it answers and its reason. No model: the rule and its
 *  sentence are the teaching. Only the forms Chart draws today are offered; a proposal is not a choice, so nothing is
 *  drawn until the practitioner picks one. The kinds are read from the values, except where a source declared a
 *  column's measurement scale (experiment 211), which is read first. */
import type {DataTable} from './data-table.js';
import type {Scale} from './column-metadata.js';
/** What the sources declared each column to be (experiment 211), read before the values. */
type Scales=Record<string,{scale?:Scale}>;

import {pointProposals,isPointForm} from './chart-points.js';
export type ChartForm='bars'|'pyramid'|'tree'|'flow'|'curve'|'stacked'|'series'|import('./chart-points.js').PointForm;
export interface ChartProposal {form:ChartForm; question:string; name:string; because:string; fits:boolean}

/** EACH FORM'S NAME, as Draw lists it. The proposals below use these names, and a test holds them to it. */
export const CHART_FORM_NAMES:Record<ChartForm,string>={bars:'Bars',curve:'Epidemic curve',stacked:'Stacked epidemic curve',
  series:'Series together',tree:'Transmission tree',flow:'PRISMA 2020 flow diagram',pyramid:'Population pyramid',dots:'Every value through time',
  strip:'Range of each',heatmap:'Heat map',xy:'Two numbers against each other',band:'Middle line and its range'};
/** THE FORM A CHART IS DRAWN AS, from its settings, as the run draws it: a form drawing every row whatever arrived; a
 *  case series otherwise a curve unless stacked or drawn together; any other table bars unless another form is chosen. */
export const chartFormOf=(params:{figure?:string},fromCaseSeries:boolean):ChartForm=>isPointForm(params.figure)?params.figure
  :fromCaseSeries?(params.figure==='stacked'||params.figure==='series'?params.figure:'curve')
  :(params.figure==='tree'||params.figure==='flow'||params.figure==='pyramid'||params.figure==='series'?params.figure:'bars');
/** THE NAME OF WHAT IS DRAWN, for a reader who sees the figure without its Inspector (the practitioner, 2026-12-06, of the
 *  gallery: "It lacks the name and type of chart"). Bars drawn as dots or a line say so; bars carrying an interval are an
 *  estimate with its interval, which is what Chart draws for them. */
export function chartFormName(params:{figure?:string;mark?:string},fromCaseSeries:boolean,drawn?:{interval?:boolean}):string{
  const form=chartFormOf(params,fromCaseSeries);
  if(form==='bars'&&drawn?.interval)return 'An estimate with its interval';
  const name=CHART_FORM_NAMES[form];
  if(form!=='bars'&&form!=='curve')return name;
  return params.mark==='line'?`${name}, drawn as a line`:params.mark==='point'?`${name}, drawn as dots`:name;
}
export type ChartArrival=
  |{kind:'series'; splitBy?:string}
  |{kind:'polygons'}
  |{kind:'table'; table:Pick<DataTable,'keys'|'rows'|'primaryKey'>; scales?:Scales};

const DATE=/^\d{4}-\d{2}-\d{2}$/;
const BAND=/^(\d+(\.\d+)?|\d+\s*[-–]\s*\d+|\d+\s*\+|<\s*\d+)$/;

/** The non-empty values of one column, as written. */
const valuesOf=(table:Pick<DataTable,'rows'>,column:string)=>
  table.rows.map(r=>(r.key[column]??'').trim()).filter(v=>v!=='');

/** A column dating each row: every value it holds is a day. */
function dateColumn(table:Pick<DataTable,'keys'|'rows'>):string|undefined{
  return table.keys.find(c=>{const v=valuesOf(table,c);return v.length>0&&v.every(x=>DATE.test(x));});
}

/** A case and its source: one column names rows (its values mostly distinct), another names values of the first, apart
 *  from at most one word written where none is recorded. */
function caseAndSource(table:Pick<DataTable,'keys'|'rows'>):{id:string;parent:string}|undefined{
  for(const id of table.keys){
    const ids=valuesOf(table,id);if(ids.length<2)continue;
    const named=new Set(ids);if(named.size<ids.length*0.5)continue;
    for(const parent of table.keys){
      if(parent===id)continue;
      const sources=valuesOf(table,parent);if(!sources.length)continue;
      const found=sources.filter(s=>named.has(s)).length;
      const other=new Set(sources.filter(s=>!named.has(s)));
      if(found>=sources.length*0.5&&other.size<=1)return {id,parent};
    }
  }
  return undefined;
}

/** Two groups across bands: a column of ages or bands, and one with two values. A column declared as categories in no
 *  order is never the bands, whatever its values look like; one declared ordered is, whatever they look like. */
function bandsByTwo(table:Pick<DataTable,'keys'|'rows'>,scales:Scales={}):{bands:string;two:string;declared:boolean}|undefined{
  const declared=table.keys.find(c=>scales[c]?.scale==='ordinal'&&new Set(valuesOf(table,c)).size>=3);
  const bands=declared??table.keys.find(c=>scales[c]?.scale!=='nominal'&&(()=>{const v=valuesOf(table,c);return new Set(v).size>=3&&v.every(x=>BAND.test(x));})());
  if(!bands)return undefined;
  const two=table.keys.find(c=>c!==bands&&new Set(valuesOf(table,c)).size===2);
  return two?{bands,two,declared:!!declared}:undefined;
}

export function proposeChartForms(arrived:ChartArrival):ChartProposal[]{
  if(arrived.kind==='series')return [
    {form:'curve',question:'How did it unfold over time?',name:'Epidemic curve',because:'a count for each period',fits:true},
    {form:'stacked',question:'When, and of which kind?',name:'Stacked epidemic curve',
      because:arrived.splitBy?`the series is split by ${arrived.splitBy}`:'needs a series split by a column, in Cases by period',
      fits:!!arrived.splitBy},
    {form:'series',question:'How do the kinds move together?',name:'Series together',
      because:arrived.splitBy?`one line for each value of ${arrived.splitBy}, on one scale`:'needs a series split by a column, in Cases by period',
      fits:!!arrived.splitBy}];
  if(arrived.kind==='polygons')return [
    {form:'bars',question:'How do the areas differ?',name:'Bars',because:'one bar for each area, as tall as its count or total',fits:true}];
  const table=arrived.table as Pick<DataTable,'keys'|'rows'|'primaryKey'>;
  const tree=caseAndSource(table),date=dateColumn(table),pyramid=bandsByTwo(table,arrived.scales);
  // THE PRISMA 2020 FLOW (0.225): a table naming each box of the flow by its route, stage, box and reason, as Appraisal
  // summaries gives it. Read by its columns, so a flow written by hand is offered it too.
  const flow=['route','stage','box','reason'].every(k=>table.keys.includes(k));
  return [
    {form:'tree',question:'Who infected whom?',name:'Transmission tree',
      because:tree&&date?`${tree.parent} holds values of ${tree.id}, in the same table, and ${date} dates each row`
        :'needs a column naming each case, one naming its source, and a date',fits:!!(tree&&date)},
    {form:'pyramid',question:'How are two groups spread across ages?',name:'Population pyramid',
      because:pyramid?`${pyramid.bands} in ${pyramid.declared?'its declared order':'bands'}, the two values of ${pyramid.two} back to back`
        :'needs a column of ages or bands, and one with two values',fits:!!pyramid},
    {form:'series',question:'How do several series move together?',name:'Series together',
      because:date&&table.keys.length>1?`${date} along the bottom, one series for each value of another column, on one scale`
        :'needs a date column and another column whose values are the series',fits:!!date&&table.keys.length>1},
    ...pointProposals(table),
    {form:'flow',question:'How did the works pass through the review?',name:'PRISMA 2020 flow diagram',
      because:flow?'route, stage, box and reason name each box of the flow':'needs the columns route, stage, box and reason, as Appraisal summaries gives for The PRISMA 2020 flow',fits:flow},
    {form:'bars',question:'How do groups differ?',name:'Bars',because:'one bar for each category, as tall as its number',fits:true}];
}

/** Those that fit, first, keeping each group's own order. */
export const proposalOrder=(proposals:readonly ChartProposal[])=>[...proposals.filter(p=>p.fits),...proposals.filter(p=>!p.fits)];
