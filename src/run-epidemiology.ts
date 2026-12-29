/** WHAT EACH STEP COMPUTES: the outbreak and study steps: the scan, chains, study design, two-by-two, regression,
 *  rates and series. Moved out of `executeWorkflow` on 2026-11-25 (code review), one function per step type, each
 *  given the run's context rather than reaching into the executor. The text of each step is as it stood in the
 *  switch; a step that ended there now returns its value. */
import {detectSentence,detectTable} from './aberration.js';
import {caseSeries,caseSeriesFromTable,isCyclicPeriod,latestPeriodReading,periodWord,seriesChart,seriesReceipt,seriesTable} from './case-series.js';
import {rateEquationNote,rateTwoByTwoEquationNote,replayEquationNote,scanEquationNote,twoByTwoEquationNote} from './equations.js';
import {computeExposures} from './exposure-table.js';
import {computeRate,designColumns,fromPoints,fromTable,fromWideTable,rateChart,rateReceipt,rateTable,readReference} from './rate.js';
import {dispersionFindings,exposureColumnsOf,fitEachExposureStepwise,fitRegression,rowsWithResiduals,regressionReceipt,regressionSentence,regressionsReceipt,regressionsSentence,regressionsTable,regressionTable,rowsOf,specFrom} from './regression.js';
import type {DisplayValue,Receipt} from './results.js';
import {runDetail} from './run-progress.js';
import {computeSpaceTimeReplay,computeSpaceTimeScan,replayValue,scanValue} from './space-time-scan.js';
import {contradictionSentences,designQuestions,refinementLimitations,refinementSentences} from './study-design-questions.js';
import {type DeclaredDesign,DESIGN_LICENCES,boxedMeasures,includedMeasures,rateRatioDesignSentence,rateRatioMeasure,readUndeclared,readUnderDesign,regressionMeasure,studyDesignReceipt,studyDesignSentence,plannedSample} from './study-design.js';
import {impactOf,trendOf} from './two-by-two-impact.js';
import {computeRateTwoByTwo,readRatesUndeclared,readRatesUnderDesign} from './two-by-two-rates.js';
import {computeTwoByTwo,rateTwoByTwoReceipt,rateTwoByTwoSentence,twoByTwoReceipt,type TwoByTwoResult,twoByTwoSentence} from './two-by-two.js';
import type {WorkflowNode} from './types.js';
import type {StepContext} from './core.js';
import {TYPES} from './core.js';

export async function runSpaceTimeScan(ctx:StepContext<'space_time_scan'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  let value:unknown;
  // DETECT (experiment 200): the scan runs in a worker; a date column is named, never guessed.
  if(!node.params.dateField)throw new Error(`Choose, in Configure…, the column holding each case's date for "${node.params.label}".`);
  const {runDetail}=await import('./run-progress.js');
  // THE PROGRESS PANEL (the practitioner, 2026-11-10: "That may need a progress bar"): 999 shuffles by day take seconds.
  const cases={type:'FeatureCollection',features:inputs.points.features} as never;
  const source=workflow.edges.find(e=>e.to===node.id&&e.port==='points')!.from;
  if(node.params.replay){
    const replay=await computeSpaceTimeReplay(cases,node.params,
      (done,of)=>runDetail({nodeId:node.id,label:node.params.label||'Space-time scan',done,of,what:'the days',verb:'Scanning'}))
      .finally(()=>runDetail(null));
    const made=replayValue(replay,node,runId,source);value=made.value as never;receipts.push(made.receipt as never);
    const note=replayEquationNote(replay,node.id,node.params.dateField);machined[node.id]=[note];withNote(receipts,runId,node.id,[note]);return value;
  }
  const scanned=await computeSpaceTimeScan(cases,node.params,
    (done,of)=>runDetail({nodeId:node.id,label:node.params.label||'Space-time scan',done,of,what:'the dates',verb:'Shuffling'}))
    .finally(()=>runDetail(null));
  const made=scanValue(scanned,node,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='points')!.from);
  value=made.value as never;receipts.push(made.receipt as never);const scanNote=scanEquationNote(scanned,node.id,node.params.dateField,node.params);
  if(scanNote){machined[node.id]=[scanNote];withNote(receipts,runId,node.id,[scanNote]);}
  return value;
}

export async function runTransmissionChains(ctx:StepContext<'transmission_chains'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote}=ctx;
  let value:unknown;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table of cases: this step follows each case to its chain.');
  const p=node.params;
  if(!p.id||!p.parent)throw new Error('Name the case id and infected-by columns in this step\u2019s Configure\u2026');
  const {transmissionChains,chainsFacts}=await import('./transmission-chains.js');
  const result=transmissionChains(table,{id:p.id,parent:p.parent,...(p.none?{none:p.none}:{}),...(p.date?{date:p.date}:{})});
  value=result.table as unknown as DisplayValue;
  const facts=chainsFacts(`<urn:fieldwork:run:${runId}:step:${node.id}>`,{id:p.id,parent:p.parent},result);
  receipts.push({nodeId:node.id,kind:'computation',method:result.sentence,facts,rules:'',input:facts,conclusions:[]});
  // WHAT A CHAIN HERE IS, in the write-up beside the method: the record's links, not proven infections.
  machined[node.id]=[{kind:'machined',id:`${node.id}:what-a-chain-is`,section:'Methods',fn:'limitation',nodeId:node.id,
    text:`A chain in "${p.label||'Transmission chains'}" follows the source each case's record names. It is the record's `
      +`chain: a recorded link is not a proven infection, and a case with no source recorded starts a chain of its own.`}];
  withNote(receipts,runId,node.id,machined[node.id]!);
  return value;
}

/** WHAT X6 SAYS, GIVEN WHAT THE DATA DECLARE (src/study-design-survey.ts). The answers as printed, with X6's left out
 *  where the steps it governs would make its sentence or its limitation false; the Methods sentences for the steps
 *  under the design; and a limitation for each step whose intervals are not adjusted where X6 says the design is in
 *  the data. Unasked, unanswered, or governing no estimating step: the answers as they are. */
async function samplingDesignRead(node:WorkflowNode<'study_design'>,workflow:StepContext<'study_design'>['workflow']):Promise<{
    answers:WorkflowNode<'study_design'>['params']['answers'];sentences:string[];limitations:string[]}>{
  const answers=node.params.answers,answer=answers?.X6;
  const unchanged={answers,sentences:[],limitations:[]};
  if(!answer||!designQuestions(node.params).some(q=>q.id==='X6'))return unchanged;
  const {designReach,notAdjustedLimitations,underDesignSentences}=await import('./study-design-survey.js');
  const reach=designReach(workflow,node.id);
  if(!reach.length)return unchanged;
  const covered=reach.some(r=>!r.notAdjusted),yes=answer.option==='X6.1',own=yes&&!!answer.fills?.method?.trim();
  const {X6:_left,...others}=answers!;
  if(covered)return {answers:own?answers:others,sentences:own?[]:underDesignSentences(reach),limitations:notAdjustedLimitations(reach)};
  return yes?{answers:own?answers:others,sentences:[],limitations:notAdjustedLimitations(reach)}:unchanged;
}

export async function runStudyDesign(ctx:StepContext<'study_design'>):Promise<unknown>{
  const {machined,node,receipts,runId,withNote}=ctx;
  let value:unknown;
  const sentence=studyDesignSentence(node as WorkflowNode<'study_design'>);
  const contradictions=contradictionSentences(node.params);
  value={kind:'study-design',...(contradictions.length?{contradictions,issuedBy:node.id}:{}),
    design:node.params.design,period:node.params.period,
    unitOfAnalysis:node.params.unitOfAnalysis
      ||DESIGN_LICENCES[node.params.design].unitOfAnalysis,
    licence:DESIGN_LICENCES[node.params.design],sentence,
    included:includedMeasures(node.params),
    withheld:boxedMeasures(node.params.design,node.params.answers)
      .filter(name=>!includedMeasures(node.params).includes(name)),
    ...(node.params.answers?{answers:node.params.answers}:{})} as unknown as DisplayValue;
  // STAGE 2 WRITES ITSELF INTO METHODS, one sentence per answer. No answers, no note.
  // HOW MANY TO STUDY (2026-12-15): its sentence, every input beside the answer, after the answers'.
  const planned=plannedSample(node.params)?.sentence;
  // X6 READ AGAINST THE DATA (0.237): the steps this declaration governs, and whether their tables declare a design.
  const {answers:read,sentences:underDesign,limitations:notAdjusted}=await samplingDesignRead(node,ctx.workflow);
  const shown={...node.params,answers:read};
  const refined=[...refinementSentences(shown),...underDesign,...(planned?[planned]:[])];
  // A CONTRADICTION ALONE WRITES THE NOTE TOO: the design's sentence carries it, and Methods says it first.
  if(refined.length||contradictions.length){
    machined[node.id]=[{kind:'machined',id:`${node.id}:design`,section:'Methods',fn:'method',
      nodeId:node.id,text:[sentence,...refined].join(' ')}];
  }
  // AND WHAT THE ANSWERS CARRY, as a limitation (experiment 261's 1b). A second note, not a longer first one: Methods
  // says what was done, and this says what it does not support, and a write-up puts them in different places.
  //
  // IN DISCUSSION, because Limitations is a FUNCTION here and not a section -- `notes.ts` records that in IMRAD it is
  // a subsection of Discussion, and that a note filed under a section named `Limitations` is DROPPED by `readNotes`
  // rather than coerced. 261's section 1b calls it "a Limitations entry", which is the function.
  const limits=[...refinementLimitations(shown),...notAdjusted];
  if(limits.length){
    (machined[node.id]??=[]).push({kind:'machined',id:`${node.id}:design-limits`,section:'Discussion',
      fn:'limitation',nodeId:node.id,text:limits.join(' ')});
  }
  const declared=studyDesignReceipt(node as WorkflowNode<'study_design'>,runId);
  receipts.push(declared as unknown as Receipt);
  if(machined[node.id])withNote(receipts,runId,node.id,machined[node.id]!);
  return value;
}

export async function runTwoByTwo(ctx:StepContext<'two_by_two'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  let value:unknown;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: this step reads four cells of one.');
  // STEP 3: A DECLARED DESIGN DECIDES WHAT IS REPORTED. An absent one keeps every measure
  // under a neutral name, because an undeclared design is not a cohort.
  const connected=inputs.design as unknown as DeclaredDesign|undefined;
  const declaredDesign=connected;
  const read=(found:TwoByTwoResult)=>
    declaredDesign?readUnderDesign(found,declaredDesign):readUndeclared(found);
  // THE SURVEY'S DESIGN, as Describe columns… declared it upstream (data-2): weighted figures beside the unweighted ones,
  // or why none are estimated, said on every path.
  const {declaredUpstream,designOf}=await import('./column-metadata.js');
  const {designDeclared,surveyNotEstimated,twoByTwoSurvey,UNDER_DESIGN}=await import('./two-by-two-survey.js');
  const survey=designOf(declaredUpstream(workflow.nodes,workflow.edges,node.id));
  const surveyDeclared=designDeclared(survey);
  const notUnderSurvey=surveyDeclared?surveyNotEstimated(node.params):undefined;
  const saidNot=notUnderSurvey?` ${notUnderSurvey}`:'';
  // THE RATE LAYOUT: events and units at risk per group, and the rate ratio. The design is read BEFORE the
  // computation, so a rate ratio the design cannot support is never computed and then hidden. Experiment 161,
  // step 6; the Rate ratio widget it replaces read only a Rate step's result.
  if(node.params.unitsAtRiskValue!==undefined){
    rateRatioMeasure(declaredDesign);
    const computed=computeRateTwoByTwo(table,node.params);
    const result=declaredDesign?readRatesUnderDesign(computed,declaredDesign.design):readRatesUndeclared(computed);
    const cell=(exposure:string,outcome:string,count:number)=>
      ({key:{[node.params.exposureColumn]:exposure,[node.params.outcomeColumn]:outcome},value:count});
    const {exposed,unexposed,caseValue}=node.params,units=result.request.unitsAtRiskValue;
    value={kind:'data-table',keys:[node.params.exposureColumn,node.params.outcomeColumn],
      valueField:table.valueField,...(table.unit?{unit:table.unit}:{}),
      rows:[cell(exposed,caseValue,result.cells.exposedEvents),
        cell(exposed,units,result.cells.exposedUnitsAtRisk),
        cell(unexposed,caseValue,result.cells.unexposedEvents),
        cell(unexposed,units,result.cells.unexposedUnitsAtRisk)],
      rowCount:4,missingValueCount:0,twoByTwo:result,
      ...(declaredDesign?{design:{...declaredDesign,sentence:rateRatioDesignSentence(declaredDesign)}}:{}),
      sentence:rateTwoByTwoSentence(result)
        +(declaredDesign?` ${rateRatioDesignSentence(declaredDesign)}`:'')+saidNot} as unknown as DisplayValue;
    receipts.push(rateTwoByTwoReceipt(node,result,runId,
      workflow.edges.find(e=>e.to===node.id&&e.port==='records')!.from) as unknown as Receipt);
    machined[node.id]=[rateTwoByTwoEquationNote(result,node.id)];
    withNote(receipts,runId,node.id,machined[node.id]);
    return value;
  }
  if((node.params.exposureColumns?.length??0)>1){
    const several=computeExposures(table,node.params,node.params.exposureColumns!,read);
    value={...several.table,sentence:several.sentence
      +(declaredDesign?` ${declaredDesign.sentence}`:'')+saidNot} as unknown as DisplayValue;
    receipts.push({nodeId:node.id,kind:'computation',method:several.sentence,
      exposures:several.rows.map(row=>row.column),
      unreadable:several.rows.filter(row=>!row.result).map(row=>row.column)} as unknown as Receipt);
    // THE KERNEL'S ARITHMETIC, ONCE, IN SYMBOLS. The practitioner, 2026-11-03: the two-by-two
    // "should emit the kernel computations for the study design in the notes", and with many
    // exposures "best to present the notes as a table". The numbers are not retyped: the table
    // this step emits is drawn where a Table output describes it, which machines its own note.
    const first=several.rows.find(row=>row.result);
    machined[node.id]=[
      ...(first?.result?[twoByTwoEquationNote(first.result,node.id,true)]:[]),
      {kind:'machined',id:`${node.id}:comparisons`,section:'Methods',
        fn:'limitation',nodeId:node.id,text:several.sentence}];
    withNote(receipts,runId,node.id,machined[node.id]);
    return value;
  }
  const computed=computeTwoByTwo(table,node.params);
  // THE SHARE OF CASES EXPOSED AND THE FRACTIONS (fepi-2), read after the design so they name the ratio it reports; and
  // the trend over scored levels, where the practitioner scored them.
  const readAs=read(computed);
  // EACH MEASURE UNDER THE DESIGN SITS AFTER ITS UNWEIGHTED ONE, which stays the lead estimate.
  const weighted=surveyDeclared&&!notUnderSurvey?twoByTwoSurvey(table,node.params,readAs,survey):undefined;
  const placed=new Set<string>();
  const estimates=weighted?readAs.estimates.flatMap(e=>[e,...weighted.estimates.filter(w=>w.name===e.name+UNDER_DESIGN&&!placed.has(w.name)&&placed.add(w.name))]):readAs.estimates;
  const result={...readAs,estimates,impact:impactOf(readAs),
    ...(weighted?{survey:weighted}:{}),...(notUnderSurvey?{surveyNotEstimated:notUnderSurvey}:{}),
    ...(node.params.trendScores?.length?{trend:trendOf(table,node.params,node.params.trendScores)}:{})};
  // THE COUNTS ARE THE VALUE AND THE ESTIMATES RIDE ON IT, the arrangement `rate_ratio`
  // settled on 2026-10-26 after one row holding 8.40 showed the summary and hid the thing
  // a reader checks it against. An epidemiologist reads the cells first.
  const cell=(exposure:string,outcome:string,count:number)=>
    ({key:{[node.params.exposureColumn]:exposure,[node.params.outcomeColumn]:outcome},value:count});
  const {exposed,unexposed,caseValue,nonCaseValue}=node.params;
  value={kind:'data-table',keys:[node.params.exposureColumn,node.params.outcomeColumn],
    ...(node.params.rowsAreSubjects?{valueField:'rows'}
      :{valueField:table.valueField,...(table.unit?{unit:table.unit}:{})}),
    rows:[cell(exposed,caseValue,result.cells.exposedCases),
      cell(exposed,nonCaseValue,result.cells.exposedNonCases),
      cell(unexposed,caseValue,result.cells.unexposedCases),
      cell(unexposed,nonCaseValue,result.cells.unexposedNonCases)],
    // THE SENTENCE WAS WRITTEN AND NEVER ATTACHED. `twoByTwoSentence` has existed since
    // this step was built, for the reason `rateRatioSentence` exists -- "the figure, the
    // table and the receipt cannot word the same finding three ways" -- and `rate_ratio`
    // puts its own on the value, where `app.ts` renders it as the result statement. This
    // one did not, so the step with three estimates was the one that stated none of them
    // on screen. Found 2026-10-31; experiment 153.
    // THE DECLARED DESIGN TRAVELS WITH THE RESULT where one is connected, so the figure
    // and the receipt can state it.
    rowCount:4,missingValueCount:0,twoByTwo:result,
    ...(declaredDesign?{design:declaredDesign}:{}),
    sentence:twoByTwoSentence(result)
      +(declaredDesign?` ${declaredDesign.sentence}`:'')+(weighted?` ${weighted.sentence}`:saidNot)} as unknown as DisplayValue;
  receipts.push(twoByTwoReceipt(node,result,runId,
    workflow.edges.find(e=>e.to===node.id&&e.port==='records')!.from));
  machined[node.id]=[twoByTwoEquationNote(result,node.id)];
  withNote(receipts,runId,node.id,machined[node.id]);
  return value;
}

export async function runRegression(ctx:StepContext<'regression'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow,markDrawn}=ctx;
  let value:unknown;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: a regression reads the rows of one.');
  // WHAT THE DECLARED DESIGN LICENSES, read from the declaration the two-by-two reads (experiment 176): a rate
  // ratio under cohort and ecological designs, an odds ratio wherever the two-by-two allows one. A run-time check,
  // before the fit, so a measure the design cannot support is never computed and then hidden.
  const declared=inputs.design as unknown as DeclaredDesign|undefined;
  // A model with no exposure gives a mean or a rate, which no design renames: there is no comparison to license.
  const licensed=node.params.noExposure?null:regressionMeasure(declared,node.params.family);
  const source=workflow.edges.find(e=>e.to===node.id&&e.port==='records')!.from;
  const designed=!!declared;
  // THE SURVEY'S DESIGN, as Describe columns… declared it upstream (data-2): carried into the fit for this run only.
  const {declaredUpstream,designOf}=await import('./column-metadata.js');
  const params={...node.params,survey:designOf(declaredUpstream(workflow.nodes,workflow.edges,node.id))};
  // ONE MODEL PER EXPOSURE COLUMN (experiment 185), each on its own rows, in one table.
  if(exposureColumnsOf(params).length>1&&params.gives==='rows')
    throw new Error('Rows with their residuals are given for one model: choose one exposure column, or give the estimates.');
  if(exposureColumnsOf(params).length>1){
    const label=params.label||TYPES.regression.title;
    const models=await fitEachExposureStepwise(rowsOf(table,params.order),params,table.columnShifts,licensed,async(k,of)=>{
      runDetail({nodeId:node.id,label,done:k,of,what:'models',verb:'Fitting'});
      await new Promise(resolve=>setTimeout(resolve,0));markDrawn();});
    const sentence=regressionsSentence(models,params)+(designed?` ${declared!.sentence}`:'');
    const found=dispersionFindings(models,params);
    value={...regressionsTable(models,table.columns),sentence,...(found.length?{findings:found}:{})} as unknown as DisplayValue;
    receipts.push(regressionsReceipt(node,models,params,runId,source,designed,sentence) as unknown as Receipt);
    return value;
  }
  const rows=rowsOf(table,params.order);
  const fitted=fitRegression(rows,specFrom(params));
  const result=licensed?{...fitted,measure:licensed}:fitted;
  // EACH ROW WITH ITS FITTED VALUE AND RESIDUAL (experiment 247), in place of the estimates; the sentence still says what
  // was fitted.
  if(params.gives==='rows'){
    const sentence=regressionSentence(result,params)+' Each row is given its fitted value and residual.'
      +(declared?` ${declared.sentence}`:'');
    value={...rowsWithResiduals(table,rows,result,params.outcome,params.family,specFrom(params)),sentence} as unknown as DisplayValue;
    receipts.push({...regressionReceipt(node,result,params,runId,source,designed),method:sentence} as unknown as Receipt);
    return value;
  }
  const sentence=regressionSentence(result,params)
    +(declared?` ${declared.sentence}`:'');
  const found=dispersionFindings([{column:params.noExposure?params.outcome:params.exposure.column,result}],params);
  value={...regressionTable(result,table.columns),sentence,...(found.length?{findings:found}:{})} as unknown as DisplayValue;
  receipts.push({...regressionReceipt(node,result,params,runId,
    workflow.edges.find(e=>e.to===node.id&&e.port==='records')!.from,!!declared),
    method:sentence} as unknown as Receipt);
  return value;
}

export async function runDetectUnusualCounts(ctx:StepContext<'detect_unusual_counts'>):Promise<unknown>{
  const {inputs,node,receipts}=ctx;
  let value:unknown;
  const table=inputs.records as unknown as import('./data-table.js').DataTable|undefined;
  if(table?.kind!=='data-table')throw new Error('Connect a table of counts per period, such as Cases by period gives.');
  if(!node.params.timeField)throw new Error(`Choose, in Configure…, the column holding each period for "${node.params.label}".`);
  const found=detectTable(table,node.params),sentence=detectSentence(found,node.params);
  value={...found.table,sentence} as unknown as DisplayValue;
  receipts.push({nodeId:node.id,kind:'computation',method:sentence,facts:'',input:'',rules:'',conclusions:[]} as unknown as Receipt);
  return value;
}

export async function runRate(ctx:StepContext<'rate'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  let value:unknown;
  // THE SURVEY'S DESIGN, as Describe columns… declared it upstream (data-2): its columns are read with the counts.
  const {declaredUpstream,designOf}=await import('./column-metadata.js');
  const design=node.params.source==='points'?undefined:designOf(declaredUpstream(workflow.nodes,workflow.edges,node.id));
  const records=node.params.source==='table'
  ?node.params.tableForm==='wide'
    ?fromWideTable(inputs.records as unknown as import('./data-table.js').DataTable,[node.params.numeratorField,node.params.denominatorField,node.params.groupBy??'',node.params.unresolvedField??'',node.params.standardize?node.params.stratumField??'':'',...designColumns(design)])
    :fromTable(inputs.records as unknown as import('./data-table.js').DataTable,node.params.measureKey||'measure')
  :fromPoints(inputs.records);
  // A REFERENCE CONNECTED BUT NOT USED would leave a reader thinking the rates were standardized.
  if(inputs.reference&&!node.params.standardize)throw new Error(`A reference table is connected to "${node.params.label}" but no standardization is chosen: choose direct or indirect in Configure…, or disconnect it.`);
  const reference=node.params.standardize?readReference(inputs.reference,node.params):undefined;
  const result=computeRate(records,node.params,reference,design);value={...rateTable(result),chart:rateChart(result)} as unknown as DisplayValue;receipts.push(rateReceipt(node,result,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='records')!.from));
  const rateNote=rateEquationNote(result,node.id);
  if(rateNote){machined[node.id]=[rateNote];withNote(receipts,runId,node.id,[rateNote]);}
  return value;
}

export async function runTimeToEvent(ctx:StepContext<'time_to_event'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  const {timeToEvent,timeToEventTable,timeToEventReceipt,timeToEventWords}=await import('./time-to-event.js');
  const p=node.params;
  const result=timeToEvent(inputs.records as unknown as import('./data-table.js').DataTable,{startField:p.startField??'',...(p.endField?{endField:p.endField}:{}),
    eventField:p.eventField??'',eventValues:p.eventValues??[],...(p.followUpEnds?{followUpEnds:p.followUpEnds}:{}),
    ...(p.groupBy?{groupBy:p.groupBy}:{}),...(p.riskAtDays?.length?{riskAtDays:p.riskAtDays}:{})});
  receipts.push(timeToEventReceipt(node,result,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='records')!.from));
  return {...timeToEventTable(result),notes:timeToEventWords(result)} as unknown as DisplayValue;
}

export async function runCaseSeries(ctx:StepContext<'case_series'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  let value:unknown;
  const series=node.params.source==='table'?caseSeriesFromTable(inputs.cases,{dateField:node.params.dateField,dateKind:node.params.dateKind,period:node.params.period,days:node.params.days,splitBy:node.params.splitBy??null,rowAsCase:!!node.params.rowAsCase,caseId:node.params.caseId??null,endField:node.params.rowAsCase?node.params.endField??null:null,openUntil:node.params.openUntil??null,unitField:node.params.unitField??null}):caseSeries(inputs.points,{dateField:node.params.dateField,dateKind:node.params.dateKind,period:node.params.period,days:node.params.days,weightField:node.params.weightField,splitBy:node.params.splitBy,unitField:node.params.unitField??null});
  // REPORTING COMPLETENESS (fepi-4), against the register where one is connected, before the table is made, so the
  // table, the chart and the receipt all carry it.
  if(series.reporting){
    const {reportingCompleteness,registerUnits}=await import('./reporting-completeness.js');
    const register=(inputs as {register?:import('./data-table.js').DataTable}).register;
    if(register&&!node.params.registerColumn?.trim())throw new Error(`Choose, in Configure…, the register's column naming the units that should report, for "${node.params.label}".`);
    series.completeness=reportingCompleteness(series.reporting.periods,{unitField:series.reporting.unitField,unitlessRecords:series.reporting.unitlessRecords,
      ...(node.params.completenessTarget!==undefined?{target:node.params.completenessTarget}:{}),
      ...(register?{register:{column:node.params.registerColumn!.trim(),units:registerUnits(register,node.params.registerColumn!.trim())}}:{})});
  }
  // A RECORD COUNTED ONCE IS COUNTED AS WHAT IT IS (0.231 item 7), where the records are said; a weighted count is in its unit.
  const record=node.params.source==='table'?(node.params.rowAsCase?(inputs.cases as {record?:{one:string;many:string}}|undefined)?.record:undefined)
    :series.weightField?undefined:(inputs.points as {record?:{one:string;many:string}}|undefined)?.record;
  if(record)series.record=record;
  // WHETHER THE LATEST PERIOD IS COMPLETE, AS THE DESIGN DECLARES IT (S4; 0.234 item 4). An incomplete last bar reads
  // as a decline, and until this was wired the question was asked, answered, and invisible to the step that draws the
  // curve. Read by the same walk upstream as the counting question, so one declaration is found one way.
  const {latestPeriodDeclaredFor}=await import('./study-design.js');
  const declared=latestPeriodDeclaredFor(workflow,node.id);
  // NOT OF A FOLDED CYCLE (Gemini's review of PR #64, 2026-12-18): counted by weekday or by month of the year, the
  // last bucket is Sunday or December, which every week and every year fall into. Marking it still-being-reported
  // said the wrong thing about the figure and wrote a limitation about a period that has no end to wait for.
  const chronological=!isCyclicPeriod(series.period);
  if(declared&&chronological)series.latestPeriod=declared.latest;
  value={...seriesTable(series),chart:seriesChart(series)} as unknown as DisplayValue;receipts.push(seriesReceipt(node,series,runId,workflow.edges.find(e=>e.to===node.id&&(e.port==='points'||e.port==='cases'))!.from));
  // SAID, NEVER DROPPED. The bar stays and keeps its count: a period that is still filling is a fact about reporting,
  // not a reason to hide a number (`diagnose-never-refuse-data`). No nowcast is offered, because no method for one has
  // been decided -- S4.2 names "nowcast with its uncertainty shown or censored out", and choosing between those is the
  // practitioner's, not this step's.
  // ACROSS EVERY GROUP, AND ONLY A FALL IT MEASURED: see `latestPeriodReading` (Gemini's review of PR #64).
  const last=latestPeriodReading(series);
  const fell=!!last?.fell;
  // A PERIOD BELOW THE COMPLETENESS TARGET IS A LIMITATION OF THE CURVE (fepi-4), written as the latest period's is.
  if(series.completeness?.periods.some(p=>p.belowTarget)){
    const {completenessSentence}=await import('./reporting-completeness.js');
    const note={kind:'machined',id:`${node.id}:reporting-completeness`,section:'Methods',fn:'limitation',nodeId:node.id,
      text:`In "${node.params.label||'Cases by period'}": ${completenessSentence(series.completeness,periodWord(series))}`};
    machined[node.id]=[...(machined[node.id]??[]),note as never];withNote(receipts,runId,node.id,[note as never]);
  }
  if(declared&&chronological&&declared.latest!=='complete'&&last){
    const label=node.params.label||'Cases by period';
    const word=periodWord(node.params);
    machined[node.id]=[...(machined[node.id]??[]),{kind:'machined',id:`${node.id}:the-latest-period`,section:'Methods',fn:'limitation',nodeId:node.id,
      text:declared.latest==='incomplete'
        ?`In "${label}", the last ${word}, ${last.label}, is still being reported. Its count of ${last.count} is a count `
          +`so far and not a total, so `+(fell
            ?`the fall at the end of this series is reporting delay and not a fall in cases.`
            :`it will only rise as reports arrive, and the shape at the end of this series is not yet its shape.`)
        :`In "${label}", whether the last ${word}, ${last.label}, is completely reported is not stated, so no decline `
          +`at the end of this series is claimed from it.`} as never];
    withNote(receipts,runId,node.id,machined[node.id]!.filter(n=>(n as {id:string}).id.endsWith(':the-latest-period')));
  }
  return value;
}

/** CLUSTERED BEYOND CHANCE, OVER AREAS (experiment 247): the polygon layer tested in the kernel; the layer handed on with
 *  each area's figures and label, the receipt, and a note on what a cluster is not. */
export async function runSpatialAutocorrelation(ctx:StepContext<'spatial_autocorrelation'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  const layer=inputs.polygons as unknown as import('./catchments.js').Polygons|undefined;
  if(!layer?.features?.length)throw new Error('Connect a polygon layer whose areas carry the value to test, such as Join a table to the study area.');
  const {spatialAutocorrelation,autocorrelationLayer,autocorrelationReceipt,SHUFFLES}=await import('./spatial-autocorrelation.js');
  const p=node.params;
  const result=spatialAutocorrelation(layer,{measure:p.measure??'value',...(p.valueField?{valueField:p.valueField}:{}),
    ...(p.eventsField?{eventsField:p.eventsField}:{}),...(p.populationField?{populationField:p.populationField}:{}),
    shuffles:p.shuffles??SHUFFLES,seed:p.seed??1,...(p.islands?{islands:p.islands}:{}),...(p.multiplicity&&p.multiplicity!=='none'?{multiplicity:p.multiplicity}:{})});
  const receipt=autocorrelationReceipt(node,result,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='polygons')?.from??'');
  const {autocorrelationSentence}=await import('./spatial-autocorrelation.js');
  receipts.push({...receipt,method:`${autocorrelationSentence(result)} ${receipt.method}`} as Receipt);
  machined[node.id]=[{kind:'machined',id:`${node.id}:what-a-cluster-is-not`,section:'Methods',fn:'limitation',nodeId:node.id,
    text:`In "${p.label||'Spatial autocorrelation'}", areas were tested for being alike their neighbours. Alike is not caused: `
      +`neighbouring areas share weather, height, coast and services. Each area's label is one of ${result.areas} tests, and the `
      +`answer depends on the areas used: other boundaries over the same ground can give another pattern.`} as never];
  withNote(receipts,runId,node.id,machined[node.id]!);
  return autocorrelationLayer(layer,result,p.label||'Spatial autocorrelation') as unknown as DisplayValue;
}

/** POOL ESTIMATES ACROSS STUDIES (experiment 245): one record per study from the table, pooled in the kernel; the table of
 *  studies and pools with its interval declared, the receipt, and a note on what a pooled estimate is not. */
export async function runPoolEstimates(ctx:StepContext<'pool_estimates'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  const table=inputs.studies as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table of studies: one row per study, with its events and its total.');
  const {poolEstimates,poolTable,poolSentence,poolReceipt}=await import('./pool-estimates.js');
  const p=node.params;
  const result=poolEstimates(rowsOf(table as never) as Record<string,unknown>[],{studyField:p.studyField??'',eventsField:p.eventsField??'',
    totalField:p.totalField??'',...(p.groupBy?{groupBy:p.groupBy}:{}),estimator:p.estimator??'paule-mandel',hartungKnapp:p.hartungKnapp??true,
    ...(p.model==='binomial-normal'?{model:p.model}:{})});
  const receipt=poolReceipt(node,result,runId,workflow.edges.find(e=>e.to===node.id&&e.port==='studies')?.from??'');
  receipts.push({...receipt,method:`${poolSentence(result)} ${receipt.method}`} as Receipt);
  machined[node.id]=[{kind:'machined',id:`${node.id}:what-pooling-is-not`,section:'Methods',fn:'limitation',nodeId:node.id,
    text:`In "${p.label||'Pool estimates across studies'}", the studies were pooled with a random effect on the logit scale${p.model==='binomial-normal'?', by the binomial-normal model':''}. `
      +`A total of ${p.eventsField} over ${p.totalField} across the studies would be a crude proportion, with no variance `
      +`between studies, and is not the same estimate.`} as never];
  withNote(receipts,runId,node.id,machined[node.id]!);
  return poolTable(result) as unknown as DisplayValue;
}
