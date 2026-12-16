/** HOW MANY TO STUDY, in Study design's dialog (the practitioner, 2026-12-15: "Can we also add a sample size calculator
 *  perhaps in study design widget?"; "Agree with study design based approach").
 *
 *  A fold on the dialog's first page, under the design, so the calculation offered follows the design as it is chosen
 *  and a design with none says so. Every input is typed; the answer is worked out as it is typed and shown with the
 *  sentence the Methods note will carry, so the number is never seen without its assumptions. */
import {SAMPLE_SIZES_FOR,SAMPLE_SIZE_WORDS,sampleSize,sampleSizeSentence,underSampling,type SampleSizeKind,type SampleSizeParams,
  type SurveyInputs,type TwoGroupInputs} from './sample-size.js';
import {samplingOf,type Sampling} from './study-design-questions.js';
import type {Escape,ParamsByType} from './types.js';

type DesignParams=ParamsByType['study_design'];

/** Why a design is offered no calculation. */
const NONE_BECAUSE:Record<string,string>={
  'ecological':'An ecological study counts groups already defined, so how many to sample is not the question it asks.',
  'case-series':'A case series has no comparison group, so there is no difference to have the power to detect.',
  'diagnostic-accuracy':'The calculation for a diagnostic accuracy study, for a sensitivity within a margin, is not built.'};

/** A calculation's first inputs: the conventions a reader expects, each shown and changeable; what only the study can
 *  know (the population, the baseline, the effect) left blank, so nothing is assumed for it. */
export function startingInputs(kind:SampleSizeKind):SampleSizeParams{
  if(kind==='survey')return {kind,inputs:{population:Number.NaN,expectedPercent:Number.NaN,marginPercent:5,designEffect:1,clusters:1,confidencePercent:95}};
  return {kind,inputs:{confidencePercent:95,powerPercent:80,ratio:1,baselinePercent:Number.NaN,
    effect:{kind:kind==='case-control'?'odds ratio':'risk ratio',value:Number.NaN}}};
}

/** The calculation a design may hold: the one kept where the design offers it, else none. */
export const offeredFor=(params:DesignParams):SampleSizeParams|undefined=>
  params.sampleSize&&(SAMPLE_SIZES_FOR[params.design]??[]).includes(params.sampleSize.kind)?params.sampleSize:undefined;

const FIELDS:Record<SampleSizeKind,[string,string,string][]>={
  'survey':[['population','Population size','A whole number'],['expectedPercent','Expected frequency, %','The proportion you expect to find'],
    ['marginPercent','Margin of error, %','Plus or minus, in percentage points'],['designEffect','Design effect','1 for a simple random sample'],
    ['clusters','Clusters','1 for no clusters'],['confidencePercent','Confidence level, %','Two-sided']],
  'two-groups':[['confidencePercent','Confidence level, %','Two-sided'],['powerPercent','Power, %','The chance of detecting the effect if it is there'],
    ['ratio','Unexposed for each exposed','1 for groups of equal size'],['baselinePercent','Outcome among the unexposed, %','From earlier studies or a pilot']],
  'case-control':[['confidencePercent','Confidence level, %','Two-sided'],['powerPercent','Power, %','The chance of detecting the effect if it is there'],
    ['ratio','Controls for each case','1 for one control a case'],['baselinePercent','Exposure among controls, %','From earlier studies or a pilot']],
};
const shown=(v:number)=>Number.isFinite(v)?String(v):'';

/** WHAT HOW THE SAMPLE WAS DRAWN DOES TO A SURVEY'S INPUTS, said where they are typed (the practitioner, 2026-12-15:
 *  "Do we also need to add sampling design?"; "Yes"). The question is among the design's later pages, so before it is
 *  answered the note points to it, and the two inputs it would set are typed. */
const SAMPLING_NOTE:Record<Sampling|'unanswered',string>={
  unanswered:'How was the sample drawn, among this design’s questions, sets the design effect and the clusters.',
  simple:'A simple random or systematic sample, from How was the sample drawn: no design effect and no clusters.',
  stratified:'A stratified sample, from How was the sample drawn: no clusters, and a design effect that can be below 1.',
  clustered:'A cluster or multistage sample, from How was the sample drawn: state its design effect, usually above 1, from an earlier survey of the same kind.',
  convenience:'A convenience sample, from How was the sample drawn, describes itself only: this many gives the margin only if the sample had been drawn at random.'};
const SET_BY:Record<Sampling,string[]>={simple:['designEffect','clusters'],stratified:['clusters'],clustered:[],convenience:[]};

/** The result, or why there is none, with its sentence. */
export function sampleSizeResultMarkup(params:SampleSizeParams,esc:Escape):string{
  try{
    const result=sampleSize(params);
    const table=result.kind==='survey'
      ?`<p class="standard-result"><strong>${result.total.toLocaleString('en-US')}</strong> in all`
        +(params.kind==='survey'&&params.inputs.clusters>1?`, ${result.perCluster.toLocaleString('en-US')} in each cluster`:'')+'</p>'
        // MORE THAN THE POPULATION HOLDS, SAID WHERE THE NUMBER IS (PR #60 review, 2026-12-16): the design effect
        // multiplies after the finite population correction, so a population of 300 can be asked for 337.
        +(result.beyondPopulation&&params.kind==='survey'
          ?`<p class="notice" data-sample-beyond-population>That is more than the ${params.inputs.population.toLocaleString('en-US')} `
            +`this population holds: ask everyone, use fewer clusters, or accept a wider margin.</p>`:'')
      :`<table class="design-sample-table"><thead><tr><th scope="col">Method</th><th scope="col">${params.kind==='case-control'?'Cases':'Exposed'}</th>`
        +`<th scope="col">${params.kind==='case-control'?'Controls':'Unexposed'}</th><th scope="col">Total</th></tr></thead><tbody>`
        +result.methods.map(m=>`<tr><th scope="row">${esc(m.method)}</th><td>${m.first.toLocaleString('en-US')}</td>`
          +`<td>${m.second.toLocaleString('en-US')}</td><td>${m.total.toLocaleString('en-US')}</td></tr>`).join('')+'</tbody></table>';
    return table+`<p class="description" data-sample-sentence>${esc(sampleSizeSentence(params,result))}</p>`;
  }catch(error){
    return `<p class="description" data-sample-missing>${esc(error instanceof Error?error.message:String(error))}</p>`;
  }
}

export function sampleSizeMarkup(params:DesignParams,esc:Escape):string{
  const kinds=SAMPLE_SIZES_FOR[params.design]??[],held=offeredFor(params),sampling=samplingOf(params.answers);
  const set=held?.kind==='survey'&&sampling?SET_BY[sampling]:[];
  const body=!kinds.length?`<p class="description">${esc(NONE_BECAUSE[params.design]??'No calculation is offered for this design.')}</p>`
    :`<div class="field"><label class="field-label" for="design-sample-kind">Calculation</label><select id="design-sample-kind" data-sample-kind>`
      +`<option value="">None</option>`+kinds.map(k=>`<option value="kind:${k}" ${held?.kind===k?'selected':''}>${esc(SAMPLE_SIZE_WORDS[k])}</option>`).join('')+'</select></div>'
      +(held?.kind==='survey'?`<p class="description" data-sample-sampling>${esc(SAMPLING_NOTE[sampling??'unanswered'])}</p>`:'')
      +(held?FIELDS[held.kind].filter(([key])=>!set.includes(key)).map(([key,label,help])=>`<div class="field"><label class="field-label" for="sample-${key}">${esc(label)}</label>`
        +`<input id="sample-${key}" type="number" step="any" inputmode="decimal" data-sample-input="${key}" `
        +`value="${esc(shown((held.inputs as unknown as Record<string,number>)[key]!))}"><p class="muted">${esc(help)}</p></div>`).join('')
        +(held.kind==='survey'?'':(()=>{const e=(held.inputs as TwoGroupInputs).effect;
          return `<div class="field"><label class="field-label" for="sample-effect-kind">The effect to detect, as</label>`
            +`<select id="sample-effect-kind" data-sample-effect-kind>`
            // A CASE-CONTROL STUDY IS NOT OFFERED A RISK RATIO (PR #60 review, 2026-12-16): it measures exposure
            // among cases against controls, which is an odds ratio.
            +(held.kind==='case-control'?['odds ratio','percent'] as const:['risk ratio','odds ratio','percent'] as const)
              .map(k=>`<option value="${k}" ${e.kind===k?'selected':''}>`
              +`${k==='percent'?(held.kind==='case-control'?'% of cases exposed':'% among the exposed'):k}</option>`).join('')+'</select></div>'
            +`<div class="field"><label class="field-label" for="sample-effect">Its value</label>`
            +`<input id="sample-effect" type="number" step="any" inputmode="decimal" data-sample-effect value="${esc(shown(e.value))}"></div>`;})())
        +`<div data-sample-result>${sampleSizeResultMarkup(underSampling(held,sampling),esc)}</div>`:'');
  return `<details class="design-sample-size" data-sample-size ${held?'open':''}><summary class="field-label">How many to study</summary>${body}</details>`;
}

/** The fold's controls into the draft. A choice of calculation redraws; a number shows its answer in place, so the box
 *  keeps its focus while it is typed in. */
export function wireSampleSize(dialog:HTMLElement,current:DesignParams,apply:(next:DesignParams)=>void,esc:Escape):void{
  dialog.querySelector<HTMLSelectElement>('[data-sample-kind]')?.addEventListener('change',e=>{
    // "kind:" so an option is never taken for a design's own value, which "case-control" is too.
    const v=(e.target as HTMLSelectElement).value.replace(/^kind:/,'') as SampleSizeKind|'';
    const {sampleSize:_old,...rest}=current;
    apply(v?{...rest,sampleSize:startingInputs(v)}:rest);});
  const held=()=>offeredFor(current);
  const show=()=>{const at=dialog.querySelector('[data-sample-result]'),h=held();
    if(at&&h)at.innerHTML=sampleSizeResultMarkup(underSampling(h,samplingOf(current.answers)),esc);};
  const num=(v:string)=>v.trim()===''?Number.NaN:Number(v);
  dialog.querySelectorAll<HTMLInputElement>('[data-sample-input]').forEach(box=>box.addEventListener('input',()=>{
    const h=held();if(!h)return;
    (h.inputs as unknown as Record<string,number>)[box.dataset.sampleInput!]=num(box.value);show();}));
  dialog.querySelector<HTMLSelectElement>('[data-sample-effect-kind]')?.addEventListener('change',e=>{
    const h=held();if(!h||h.kind==='survey')return;
    h.inputs.effect={kind:(e.target as HTMLSelectElement).value as TwoGroupInputs['effect']['kind'],value:h.inputs.effect.value};show();});
  dialog.querySelector<HTMLInputElement>('[data-sample-effect]')?.addEventListener('input',e=>{
    const h=held();if(!h||h.kind==='survey')return;
    h.inputs.effect={...h.inputs.effect,value:num((e.target as HTMLInputElement).value)};show();});
}
export type {SurveyInputs};
