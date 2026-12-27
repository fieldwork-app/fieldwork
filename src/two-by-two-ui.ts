/** TWO-BY-TWO, IN THE STANDARD DIALOG (experiment 186, 2026-11-14; the practitioner: "If we touch 2x2 we have to
 *  standardize"). The Inspector says in one sentence what is compared; the layout, the columns and values that make
 *  a, b, c and d, the exposures and the interval level are here, with the four cells as the preview, and nothing reaches
 *  the workflow until Apply. It replaces the mapping dialog of experiment 153 and the fields that sat in the Inspector
 *  beside it: one place to map the table, which still shows the cells while they are mapped. The controls keep the ids
 *  they had in the Inspector, so a manual names the same control in its new place. */
import type {DataTable} from './data-table.js';
import type {Escape,ParamsByType} from './types.js';
import {openConfigDialog} from './config-dialog.js';
import {cellsMarkup} from './two-by-two-mapping.js';

type Params=ParamsByType['two_by_two'];
export interface TwoByTwoDraft {
  layout:'cases'|'rates'; rowsAreSubjects:boolean;
  exposureColumn:string; exposures:string[]; exposed:string; unexposed:string;
  outcomeColumn:string; caseValue:string; nonCaseValue:string; unitsAtRiskValue:string;
  level:90|95|99;
  /** '' for none. */
  stratumColumn:string;
  /** '' for none: a line list's matched sets. */
  matchColumn:string;
  /** Each level of the exposure column scored for the trend, as typed; a blank leaves the level out (fepi-2). */
  trendScores:Record<string,string>;
  /** The population's vaccine coverage, %, as typed; '' for none (the screening method, 0.236). */
  coverage:string;
}

export function twoByTwoDraftOf(p:Params):TwoByTwoDraft{
  return {layout:p.unitsAtRiskValue!==undefined?'rates':'cases',rowsAreSubjects:!!p.rowsAreSubjects,
    exposureColumn:p.exposureColumn,exposures:[...(p.exposureColumns??(p.exposureColumn?[p.exposureColumn]:[]))],
    exposed:p.exposed,unexposed:p.unexposed,outcomeColumn:p.outcomeColumn,caseValue:p.caseValue,
    nonCaseValue:p.nonCaseValue,unitsAtRiskValue:p.unitsAtRiskValue??'',level:p.level,stratumColumn:p.stratumColumn??'',matchColumn:p.matchColumn??'',
    trendScores:Object.fromEntries((p.trendScores??[]).map(t=>[t.value,String(t.score)])),
    coverage:p.populationCoverage===undefined?'':String(p.populationCoverage)};
}

export function applyTwoByTwoDraft(p:Params,d:TwoByTwoDraft):void{
  const rates=d.layout==='rates',list=!rates&&d.rowsAreSubjects;
  p.exposureColumn=list?(d.exposures[0]??''):d.exposureColumn;
  if(list&&d.exposures.length>1)p.exposureColumns=[...d.exposures];else delete p.exposureColumns;
  p.exposed=d.exposed;p.unexposed=d.unexposed;p.outcomeColumn=d.outcomeColumn;p.caseValue=d.caseValue;p.level=d.level;
  if(rates){p.unitsAtRiskValue=d.unitsAtRiskValue;delete p.rowsAreSubjects;}
  else{delete p.unitsAtRiskValue;p.nonCaseValue=d.nonCaseValue;if(d.rowsAreSubjects)p.rowsAreSubjects=true;else delete p.rowsAreSubjects;}
  // ONE TABLE PER VALUE OF A THIRD COLUMN, for cases and non-cases (experiment 237, step 2), and for every exposure of a
  // screen (fepi-2): the other foods stratified by the vehicle is the screen's own second question.
  const matched=list&&d.exposures.length<=1&&!!d.matchColumn;
  if(matched)p.matchColumn=d.matchColumn;else delete p.matchColumn;
  if(!rates&&!matched&&d.stratumColumn)p.stratumColumn=d.stratumColumn;else delete p.stratumColumn;
  // ORDERED LEVELS OF ONE EXPOSURE, scored (fepi-2): two or more, or none at all.
  const scores=trendScoresOf(d);
  if(scores.length>=2)p.trendScores=scores;else delete p.trendScores;
  // THE POPULATION'S COVERAGE, for one exposure of cases and non-cases: a number, or none.
  const coverage=d.coverage?.trim()?Number(d.coverage):NaN;
  if(!rates&&!(list&&d.exposures.length>1)&&!(list&&!!d.matchColumn)&&Number.isFinite(coverage))p.populationCoverage=coverage;else delete p.populationCoverage;
}

/** The levels scored for a trend, in the order the draft holds them; only where one exposure is compared and its
 *  table is cases and non-cases. A score that is not a number is not a score. */
export function trendScoresOf(d:TwoByTwoDraft):{value:string;score:number}[]{
  const rates=d.layout==='rates',list=!rates&&d.rowsAreSubjects;
  if(rates||(list&&d.exposures.length>1)||(list&&d.matchColumn))return [];
  return Object.entries(d.trendScores).filter(([,t])=>t.trim()!==''&&Number.isFinite(Number(t))).map(([value,t])=>({value,score:Number(t)}));
}

/** THE INSPECTOR'S ONE SENTENCE. */
export function twoByTwoSettingsSentence(p:Params,design?:{weight?:string;stratum?:string;cluster?:string}):string{
  const rates=p.unitsAtRiskValue!==undefined;
  const exposures=p.exposureColumns?.length?p.exposureColumns:[p.exposureColumn].filter(Boolean);
  if(!exposures.length||!p.exposed||!p.unexposed||!p.outcomeColumn||!p.caseValue||!(rates?p.unitsAtRiskValue:p.nonCaseValue))
    return 'Map the table onto the two-by-two, in Configure…';
  const of=exposures.length>1?`${exposures.length} exposures (${exposures.join(', ')})`:exposures[0];
  return rates
    ?`${p.caseValue} per ${p.unitsAtRiskValue} in ${p.outcomeColumn}, ${p.exposed} against ${p.unexposed} in ${of}; ${p.level}% intervals`+underDesign(p,design)+'.'
    :`${p.caseValue} against ${p.nonCaseValue} in ${p.outcomeColumn}, ${p.exposed} against ${p.unexposed} in ${of}, `
      +`${p.rowsAreSubjects?'each row one subject':'each row a count'}`
      +`${p.stratumColumn?`, stratified by ${p.stratumColumn}`:''}${p.matchColumn?`, matched by the sets of ${p.matchColumn}`:''}`
      +`${p.trendScores?.length?`, a trend over ${p.trendScores.length} scored levels`:''}`
      +`${p.populationCoverage!==undefined?`, vaccine effectiveness by the screening method at ${p.populationCoverage}% coverage`:''}; ${p.level}% intervals`
      +underDesign(p,design)+'.';
}
/** THE DESIGN DESCRIBE COLUMNS… DECLARED (data-2): the measures under it, or that this layout is not estimated under it. */
function underDesign(p:Params,design:{weight?:string;stratum?:string;cluster?:string}|undefined):string{
  const named=[design?.weight&&`weight ${design.weight}`,design?.stratum&&`stratum ${design.stratum}`,design?.cluster&&`cluster ${design.cluster}`].filter(Boolean);
  if(!named.length)return '';
  const one=p.unitsAtRiskValue===undefined&&p.rowsAreSubjects&&!p.stratumColumn&&!p.matchColumn&&(p.exposureColumns?.length??1)<=1;
  return one?`, and under the survey’s declared design (${named.join(', ')})`:'; the table declares a survey’s design, and this layout is not estimated under it';
}

export interface TwoByTwoConfigView {
  step:string; sourceLabel:string;
  /** Each column of the table coming in, with the values it holds. */
  values:Record<string,readonly string[]>;
  /** The columns a line list offers as exposures, for the groups chosen. */
  exposuresOffered:(d:TwoByTwoDraft)=>string[];
  table?:DataTable|undefined;
  initial:TwoByTwoDraft;
  apply:(d:TwoByTwoDraft)=>void;
}

export function openTwoByTwoConfig(view:TwoByTwoConfigView,esc:Escape):void{
  const columns=Object.keys(view.values);
  openConfigDialog<TwoByTwoDraft>({
    id:'two-by-two-config',widget:'Two-by-two table',step:view.step,draft:view.initial,
    sections:d=>{
      const rates=d.layout==='rates',list=!rates&&d.rowsAreSubjects;
      const offered=list?view.exposuresOffered(d):[];
      const exposureColumn=list?(d.exposures[0]??offered[0]??''):d.exposureColumn;
      const column=(id:string,key:'exposureColumn'|'outcomeColumn',label:string)=>
        `<div class="field"><label class="field-label" for="${id}">${label}</label><select id="${id}" data-mapping="${key}">`
        +`<option value="">${columns.length?'Choose a column…':'Connect a table first'}</option>`
        +columns.map(c=>`<option value="${esc(c)}"${d[key]===c?' selected':''}>${esc(c)}</option>`).join('')+'</select></div>';
      const value=(id:string,key:'exposed'|'unexposed'|'caseValue'|'nonCaseValue'|'unitsAtRiskValue',label:string,from:string)=>{
        const held=view.values[from]??[];
        return `<div class="field"><label class="field-label" for="${id}">${label}</label>`
          +(held.length
            ?`<select id="${id}" data-mapping="${key}"><option value="">Choose a value…</option>`
              +held.map(v=>`<option value="${esc(v)}"${d[key]===v?' selected':''}>${esc(v)}</option>`).join('')+'</select>'
            :`<input id="${id}" data-mapping="${key}" maxlength="120" value="${esc(d[key])}">`)+'</div>';
      };
      const settings=`<p class="description">Compares two groups in <strong>${esc(view.sourceLabel)}</strong>. The table must `
        +(rates?'already be totalled: one row per group for the events and one for the units at risk.</p>'
          :d.rowsAreSubjects?'hold one row per subject, as a line list does.</p>'
          :'already be totalled: one row per combination of the exposure and the outcome.</p>')
        +(d.rowsAreSubjects?''
          :`<div class="field"><label class="field-label" for="twobytwo-layout">The outcome column holds</label>`
            +`<select id="twobytwo-layout"><option value="cases"${rates?'':' selected'}>cases and non-cases</option>`
            +`<option value="rates"${rates?' selected':''}>events and units at risk</option></select></div>`)
        +(rates?'':`<label class="check"><input type="checkbox" id="twobytwo-rows"${d.rowsAreSubjects?' checked':''}> Each row is one subject, as in a line list</label>`)
        +'<div class="mapping-grid">'
        +(list?'':column('twobytwo-exposure','exposureColumn','Exposure column'))
        +value('twobytwo-exposed','exposed','Exposed',exposureColumn)
        +value('twobytwo-unexposed','unexposed','Unexposed',exposureColumn)
        +column('twobytwo-outcome','outcomeColumn','Outcome column')
        +(rates?value('twobytwo-case','caseValue','Events',d.outcomeColumn)+value('twobytwo-units','unitsAtRiskValue','Units at risk',d.outcomeColumn)
          :value('twobytwo-case','caseValue','Case',d.outcomeColumn)+value('twobytwo-noncase','nonCaseValue','Non-case',d.outcomeColumn))
        +'</div>'
        +(list
          ?`<fieldset class="field exposure-list"><legend class="field-label">Exposures to compare</legend>`
            +(offered.length?offered.map(c=>`<label class="check"><input type="checkbox" data-twobytwo-exposure="${esc(c)}"${d.exposures.includes(c)?' checked':''}> ${esc(c)}</label>`).join('')
              :'<p class="muted">Choose the outcome column, and the columns holding the exposed and unexposed values are offered.</p>')
            +'</fieldset>':'')
        +(list&&d.exposures.length<=1
          ?`<div class="field"><label class="field-label" for="twobytwo-match">Matched sets (optional)</label><select id="twobytwo-match">`
            +`<option value="">Not matched</option>`
            +columns.filter(c=>c!==exposureColumn&&c!==d.outcomeColumn).map(c=>`<option value="${esc(c)}"${d.matchColumn===c?' selected':''}>${esc(c)}</option>`).join('')
            +'</select></div>':'')
        +(rates||(list&&d.matchColumn&&d.exposures.length<=1)?''
          :`<div class="field"><label class="field-label" for="twobytwo-stratum">Stratify by (optional)</label><select id="twobytwo-stratum">`
            +`<option value="">No strata: one table</option>`
            +columns.filter(c=>c!==exposureColumn&&c!==d.outcomeColumn).map(c=>`<option value="${esc(c)}"${d.stratumColumn===c?' selected':''}>${esc(c)}</option>`).join('')
            +'</select></div>')
        +(rates||(list&&d.exposures.length>1)||(list&&d.matchColumn)||!(view.values[exposureColumn]??[]).length?''
          :`<fieldset class="field twobytwo-trend"><legend class="field-label">Dose-response (optional)</legend>`
            +`<p class="muted">Give each ordered level of ${esc(exposureColumn)} a score, such as 0, 1, 2, 3 for servings, and the chi-square for trend is computed over them. Leave a level blank to leave it out.</p>`
            +(view.values[exposureColumn]??[]).map((v,i)=>`<div class="field"><label class="field-label" for="twobytwo-score-${i}">${esc(v)}</label>`
              +`<input id="twobytwo-score-${i}" type="number" step="any" data-twobytwo-score="${esc(v)}" value="${esc(d.trendScores[v]??'')}"></div>`).join('')
            +'</fieldset>')
        // FARRINGTON'S SCREENING METHOD (0.236): the population's coverage, which no table of cases holds.
        +(rates||(list&&d.exposures.length>1)||(list&&d.matchColumn)?''
          :`<div class="field"><label class="field-label" for="twobytwo-coverage">Vaccine coverage in the population, % (optional, for the screening method)</label>`
            +`<input id="twobytwo-coverage" type="number" min="0" max="100" step="any" value="${esc(d.coverage??'')}">`
            +`<p class="muted">Where ${esc(exposureColumn||'the exposure')} is vaccination and ${esc(d.exposed||'the exposed value')} is vaccinated: the share of the population the cases came from that is vaccinated.</p></div>`)
        +`<div class="field"><label class="field-label" for="twobytwo-level">Interval level</label><select id="twobytwo-level">`
        +[90,95,99].map(l=>`<option value="${l}"${d.level===l?' selected':''}>${l}%</option>`).join('')+'</select></div>';
      const request={label:'',exposureColumn,exposed:d.exposed,unexposed:d.unexposed,outcomeColumn:d.outcomeColumn,
        caseValue:d.caseValue,nonCaseValue:d.nonCaseValue,level:d.level,...(rates?{unitsAtRiskValue:d.unitsAtRiskValue}:{}),
        ...(d.rowsAreSubjects&&!rates?{rowsAreSubjects:true}:{}),...(!rates&&d.stratumColumn&&!(list&&d.matchColumn&&d.exposures.length<=1)?{stratumColumn:d.stratumColumn}:{}),...(list&&d.matchColumn&&d.exposures.length<=1?{matchColumn:d.matchColumn}:{})} as Params;
      const preview=(view.table?'':'<p class="muted">Run the workflow once the table is connected, and the cells these settings make are counted here.</p>')
        +cellsMarkup(view.table,request,esc)
        +(list&&d.exposures.length>1?`<p class="muted">The cells of ${esc(d.exposures[0]!)}; each of the ${d.exposures.length} exposures is its own two-by-two.</p>`:'');
      return {settings,preview};
    },
    wire:(root,d,redraw)=>{
      root.querySelector<HTMLSelectElement>('#twobytwo-layout')?.addEventListener('change',e=>{
        d.layout=(e.target as HTMLSelectElement).value==='rates'?'rates':'cases';if(d.layout==='rates')d.rowsAreSubjects=false;redraw();});
      root.querySelector<HTMLInputElement>('#twobytwo-rows')?.addEventListener('change',e=>{
        d.rowsAreSubjects=(e.target as HTMLInputElement).checked;
        if(d.rowsAreSubjects&&!d.exposures.length&&d.exposureColumn)d.exposures=[d.exposureColumn];redraw();});
      root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-mapping]').forEach(el=>el.addEventListener('change',()=>{
        const key=el.dataset.mapping as 'exposureColumn'|'outcomeColumn'|'exposed'|'unexposed'|'caseValue'|'nonCaseValue'|'unitsAtRiskValue';
        d[key]=el.value.trim();
        // A NEW COLUMN DROPS THE VALUES CHOSEN FROM THE OLD ONE: they name values it may not hold.
        if(key==='exposureColumn'){d.exposed='';d.unexposed='';d.trendScores={};}
        if(key==='outcomeColumn'){d.caseValue='';d.nonCaseValue='';d.unitsAtRiskValue='';}
        redraw();}));
      // THE EXPOSURES IN THE ORDER TICKED: those already kept, then any newly ticked in the order shown.
      root.querySelectorAll<HTMLInputElement>('[data-twobytwo-exposure]').forEach(el=>el.addEventListener('change',()=>{
        const now=[...root.querySelectorAll<HTMLInputElement>('[data-twobytwo-exposure]')].filter(b=>b.checked).map(b=>b.dataset.twobytwoExposure!);
        d.exposures=[...d.exposures.filter(c=>now.includes(c)),...now.filter(c=>!d.exposures.includes(c))];redraw();}));
      root.querySelector<HTMLSelectElement>('#twobytwo-match')?.addEventListener('change',e=>{
        d.matchColumn=(e.target as HTMLSelectElement).value;if(d.matchColumn)d.stratumColumn='';redraw();});
      root.querySelector<HTMLSelectElement>('#twobytwo-stratum')?.addEventListener('change',e=>{
        d.stratumColumn=(e.target as HTMLSelectElement).value;redraw();});
      // A SCORE IS KEPT AS TYPED and read as a number on Apply; the input keeps its focus, so no redraw.
      root.querySelectorAll<HTMLInputElement>('[data-twobytwo-score]').forEach(el=>el.addEventListener('input',()=>{
        d.trendScores={...d.trendScores,[el.dataset.twobytwoScore!]:el.value};}));
      root.querySelector<HTMLInputElement>('#twobytwo-coverage')?.addEventListener('input',e=>{d.coverage=(e.target as HTMLInputElement).value;});
      root.querySelector<HTMLSelectElement>('#twobytwo-level')?.addEventListener('change',e=>{
        d.level=Number((e.target as HTMLSelectElement).value) as 90|95|99;redraw();});
    },
    apply:view.apply,
  },esc);
}
