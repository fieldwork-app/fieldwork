import type {RelateShape,MeasureShare,RelateRequest,ShiftColumn,RelateOutcome} from './relate-table.js';
import {relateTable,rateMultiplier,machinedNotes,matchWords,isNumberLabel,relateShape,decisionMatches,relateAtShifts,proposeRelateKeys} from './relate-table.js';
import {columnMatches,columnMatchesMarkup} from './column-matches.js';
import {PREVIEW_ROWS} from './long-tables.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import {DEFAULT_SPELLING_THRESHOLD,type SpellingSettings} from './spelling-match.js';
import type {DataTable} from './data-table.js';
import {relateTableSql} from './sql-equivalent.js';
import {sqlConfigTab,wireSqlRun} from './sql-run-tab.js';
import {normaliseName} from './deduplicate-points.js';
import type {ParamsByType} from './types.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup,wideFrame,wireTablePages,type ColumnRoles} from './data-table-ui.js';
import {recordsSaid} from './data-table.js';
import {openWalkthrough} from './table-walkthrough.js';
import {relateWalkthrough} from './relate-walkthrough.js';
import type {Escape} from './types.js';

/** DECIDING A JOIN, with the consequence in front of you.
 *
 *  The practitioner, 2026-10-28: *"I expect the views to show up in a Quick Look dialog modal
 *  where the user can make a decision about the type of join. The modal dialog should also show
 *  the preview of the joined tables depending on the type of join selected and a Finalize button
 *  after the selection. The choice should be reflected in the receipts."*
 *
 *  THE SAME DEVICE THE TABLE IMPORT USES, and for the same reason they gave for that one: *"We
 *  have to have validation that the conversion from long to wide happened correctly so we have to
 *  see the before and after. What if the quick look dialog could do that and if the after preview
 *  looks OK to the user he can commit."* A join is the other place where the application does
 *  something consequential to the practitioner's data and then hands it on.
 *
 *  WHY THERE ARE TWO CONTROLS AND NOT ONE. How keys are compared decides WHICH rows match; the
 *  join decides what happens to the rest. They multiply: tightening the comparison turns matched
 *  rows into unmatched ones, and the join then decides whether those vanish or are kept. Showing
 *  one without the other would let a practitioner fix a symptom and miss its cause -- nine of
 *  Snow's sub-districts differ from the published boundaries by a single comma, and the right
 *  answer there is to fold punctuation, not to decide what to do with nine dropped rows.
 *
 *  AND THE EFFECT REACHES THE NUMBERS. Per variable, the share an inner join retains, because
 *  that is what the practitioner is actually deciding about: for any two variables a rate of one
 *  over the other is multiplied by exactly the ratio of their shares. Where the shares differ,
 *  the dropped rows are not a random sample of the thing being measured, and that is the finding
 *  a complete-case analysis assumes away. */

const pct=(share:number|null)=>share===null?'—':`${(share*100).toFixed(1)}%`;
const count=(n:number)=>n.toLocaleString();

/** The three segments, sized by DISTINCT KEYS rather than rows: a long table holds several rows
 *  per subject, so counting rows would say that nine unmatched sub-districts are eighteen
 *  unmatched things. A segment that exists is never thinner than a sliver, because "a few" and
 *  "none" are the difference the bar is drawn to show. */
function overlapBar(shape:RelateShape,esc:Escape,leftLabel:string,rightLabel:string):string{
  const {leftOnly,matched,rightOnly}=shape.overlap;
  const total=leftOnly+matched+rightOnly||1;
  const seg=(n:number,kind:string,label:string)=>n
    ? `<div class="overlap-seg overlap-${kind}" style="flex:0 0 ${Math.max(n/total*100,7)}%">`
      +`<span>${esc(label)}</span><strong>${count(n)}</strong></div>`
    : '';
  return `<div class="overlap-bar" role="img" aria-label="${esc(`${matched} keys in both, `
      +`${leftOnly} only in ${leftLabel}, ${rightOnly} only in ${rightLabel}`)}">`
    +seg(leftOnly,'left',`only in ${leftLabel}`)
    +seg(matched,'both','in both')
    +seg(rightOnly,'right',`only in ${rightLabel}`)
    +'</div>';
}

/** WHAT THE JOIN DOES TO EACH NUMERIC VARIABLE. The share is the column a practitioner reads;
 *  the totals are there so they can check it against their own file. */
function sharesTable(shares:MeasureShare[],esc:Escape):string{
  return '<table class="relate-shares"><thead><tr><th>Variable</th>'
    +'<th title="Total over every row the first table offered">All</th>'
    +'<th title="Total over the rows that matched">Matched</th>'
    +'<th>Retained</th></tr></thead><tbody>'
    +shares.map(s=>`<tr><th scope="row">${esc(s.measure)}</th>`
      +`<td>${count(s.all)}</td><td>${count(s.related)}</td>`
      +`<td${s.share!==null&&s.share<1?' class="profile-flag"':''}>${pct(s.share)}</td></tr>`).join('')
    +'</tbody></table>';
}

/** THE KEY, COUNTED: "sub_districts" for one key column, "site and date combinations" for several, since a plural
 *  on the last name of "site and date" would count dates (2026-11-05). */
export const keyNoun=(on:string,n:number)=>on.includes(' and ')?`${on} combination${n===1?'':'s'}`:`${on}${n===1?'':'s'}`;


type RelateParams=ParamsByType['relate_table'];

/** WHAT THE DIALOG EDITS: every setting of the step, as the person sees them. A shift is a list here even when it
 *  holds one: the step stores one shift as `shiftDays` and several as `shifts`, and that is the store's business. */
export interface RelateDraft {
  on:string; alsoOn:string[]; bring:string; normalisation:'exact'|'fuzzy';
  /** As typed: the name the brought column is written under, empty for its own name (experiment 200). */
  bringAs:string;
  /** More columns of the second table, brought from the same matched row (2026-12-08). */
  alsoBring:string[];
  /** The second table's key column, empty where it is named as the first's. */
  rightOn:string;
  /** One row per match where a key matches several rows (2026-11-12); otherwise the step stops and names the key. */
  several:boolean;
  /** ALLOWING FOR SPELLING (experiment 193): the words to drop and the threshold as typed, and the names decided. */
  spelling:boolean; dropWords:string; threshold:string; spellingDecisions:Record<string,string>;
  within:{date:string;start:string;end:string};
  /** As typed, so a half-written number is not lost on a redraw. */
  shifts:string[];
  /** Empty until the person chooses: a join with unmatched rows does not run on a default nobody picked. */
  decision:'drop'|'keep'|'empty'|''; label:string; reason:string;
}

export function relateDraftOf(p:RelateParams):RelateDraft{
  const shifts=(p.shifts?.length??0)>1?p.shifts!:p.shiftDays?[p.shiftDays]:[];
  return {on:p.on??'',alsoOn:[...(p.alsoOn??[])],bring:p.bring??'',bringAs:p.bringAs??'',alsoBring:[...(p.alsoBring??[])],normalisation:p.normalisation??'fuzzy',
    rightOn:p.rightOn??'',several:p.several==='each',spelling:!!p.spelling,dropWords:(p.spelling?.dropWords??[]).join(', '),
    threshold:String(p.spelling?.threshold??DEFAULT_SPELLING_THRESHOLD),spellingDecisions:{...(p.spelling?.decisions??{})},
    within:{date:p.within?.date??'',start:p.within?.start??'',end:p.within?.end??''},
    shifts:shifts.map(String),
    decision:p.unmatched?.decision??'',label:p.unmatched?.label??'',reason:p.unmatched?.reason??''};
}

/** The shifts as numbers, or why they are not. Empty boxes are ignored, so "+ Add a shift" never leaves a refusal. */
export function draftShifts(draft:RelateDraft):{shifts:number[];problem?:string}{
  const typed=draft.shifts.map(s=>s.trim()).filter(Boolean);
  const shifts=typed.map(Number);
  const bad=typed.find((_,i)=>!Number.isInteger(shifts[i]));
  if(bad!==undefined)return {shifts:[],problem:`A shift is a whole number of days; "${bad}" is not.`};
  const twice=shifts.find((d,i)=>shifts.indexOf(d)!==i);
  if(twice!==undefined)return {shifts,problem:`The shift ${twice} days is listed twice.`};
  if(shifts.length>1&&!(draft.within.date&&draft.within.start&&draft.within.end))
    return {shifts,problem:'Several shifts need a date matched to a period: choose the date and the period first.'};
  return {shifts};
}

/** THE SPELLING SETTINGS a draft holds, or why its threshold is not one. Words are split at commas. */
export function draftSpelling(draft:RelateDraft):{spelling?:SpellingSettings;problem?:string}{
  if(!draft.spelling)return {};
  const threshold=Number(draft.threshold.trim());
  if(!draft.threshold.trim()||!Number.isFinite(threshold)||threshold<0.5||threshold>1)
    return {problem:`The spelling allowed is a similarity from 0.5 to 1; "${draft.threshold}" is not. ${DEFAULT_SPELLING_THRESHOLD} is the default.`};
  return {spelling:{dropWords:draft.dropWords.split(',').map(w=>w.trim()).filter(Boolean),threshold,decisions:{...draft.spellingDecisions}}};
}

/** The request the planner reads, from a draft. */
export function requestOf(draft:RelateDraft,{measureKey}:{measureKey?:string}={}):RelateRequest{
  const within=draft.within.date&&draft.within.start&&draft.within.end?{within:{...draft.within}}:{};
  const {shifts}=draftShifts(draft);
  return {on:draft.on,...(draft.alsoOn.length?{alsoOn:draft.alsoOn}:{}),...within,
    ...(shifts.length===1&&shifts[0]!==0?{shiftDays:shifts[0]}:{}),bring:draft.bring,...(draft.bringAs.trim()&&draft.bringAs.trim()!==draft.bring?{bringAs:draft.bringAs.trim()}:{}),
    ...(draft.alsoBring.length?{alsoBring:[...draft.alsoBring]}:{}),normalisation:draft.normalisation,
    ...(draft.rightOn&&draft.rightOn!==draft.on?{rightOn:draft.rightOn}:{}),
    ...(draft.several?{several:'each' as const}:{}),
    ...(()=>{const {spelling}=draftSpelling(draft);return spelling?{spelling}:{};})(),
    ...(measureKey?{measureKey}:{}),
    ...(draft.decision==='keep'?{unmatched:{decision:'keep' as const,label:draft.label,signature:''}}
      :draft.decision==='empty'?{unmatched:{decision:'empty' as const,signature:''}}:{})};
}

/** WHAT APPLY WRITES. `signature` is the gap's, where the join could be planned and left rows unmatched; without one
 *  the decision already stored stays, because nothing here could see what it was about. */
export function applyRelateDraft(p:RelateParams,draft:RelateDraft,plan?:{signature:string;gaps:number}):void{
  p.on=draft.on; p.bring=draft.bring; p.normalisation=draft.normalisation;
  if(draft.bringAs.trim()&&draft.bringAs.trim()!==draft.bring)p.bringAs=draft.bringAs.trim();else delete p.bringAs;
  if(draft.alsoBring.length)p.alsoBring=[...draft.alsoBring];else delete p.alsoBring;
  if(draft.rightOn&&draft.rightOn!==draft.on)p.rightOn=draft.rightOn;else delete p.rightOn;
  if(draft.several)p.several='each';else delete p.several;
  const {spelling}=draftSpelling(draft);
  if(spelling)p.spelling=spelling;else delete p.spelling;
  if(draft.alsoOn.length)p.alsoOn=[...draft.alsoOn];else delete p.alsoOn;
  if(draft.within.date&&draft.within.start&&draft.within.end)p.within={...draft.within};else delete p.within;
  const {shifts}=draftShifts(draft);
  delete p.shifts; delete p.shiftDays;
  if(shifts.length>1)p.shifts=shifts;
  else if(shifts.length===1&&shifts[0]!==0)p.shiftDays=shifts[0];
  if(shifts.length>1||(plan&&!plan.gaps)){delete p.unmatched;return;}
  if(plan&&!draft.decision){delete p.unmatched;return;}
  if(plan)p.unmatched={decision:draft.decision as 'drop'|'keep'|'empty',signature:plan.signature,
    ...(draft.decision==='keep'?{label:draft.label.trim()}:{}),...(draft.reason.trim()?{reason:draft.reason.trim()}:{})};
}

const signed=(d:number)=>`${d>0?'+':d<0?'\u2212':''}${Math.abs(d)}`;

/** THE INSPECTOR'S ONE SENTENCE: what the step will do with the settings it holds. */
export function relateSentence(p:RelateParams,right:string):string{
  if(!p.on||!p.bring)return 'Not set up yet: choose what to match on and what to bring across.';
  const keys=[p.on+(p.rightOn?` to ${p.rightOn}`:''),...(p.alsoOn??[])].join(' and ');
  const shifts=(p.shifts?.length??0)>1?p.shifts!:p.shiftDays?[p.shiftDays]:[];
  const brought=[p.bring,...(p.alsoBring??[])];
  return `Brings ${brought.length>1?`${brought.slice(0,-1).join(', ')} and ${brought.at(-1)}`:p.bring} from ${right}, matched on ${keys}`
    +(p.spelling?`, allowing for spelling to ${p.spelling.threshold}`
      +(p.spelling.dropWords.length?` with ${p.spelling.dropWords.map(w=>`\u201c${w}\u201d`).join(', ')} dropped`:''):'')
    +(p.within?`, with ${p.within.date} inside ${p.within.start} to ${p.within.end}`:'')
    +(shifts.length>1?`, at ${shifts.length} shifts (${shifts.map(signed).join(', ')} days)`
      :shifts.length?`, shifted ${signed(shifts[0]!)} days`:'')
    +'.';
}

export interface RelateConfigView {
  step:string;
  leftLabel:string; rightLabel:string;
  /** Which step feeds each side, by id. Equal means one step on both sides: a self-join, one table to the query. */
  leftSource?:string; rightSource?:string;
  /** Columns each table declares, known before a run. */
  hereColumns:string[]; thereColumns:string[];
  /** The second table's value column, which can be brought too. */
  relatedValue?:string;
  /** The second table read from a wide file, before a run: its melt key and the file's columns that reach it. */
  thereWide?:{key:string;columns:string[]};
  measureKey?:string;
  /** The two tables, where they can be resolved without a run; absent means the preview waits for one. */
  left?:DataTable; right?:DataTable;
  plan:(request:RelateRequest)=>RelateShape|{refusal:string};
  planShifts:(request:RelateRequest,shifts:number[])=>{table:DataTable;columns:ShiftColumn[]}|{refusal:string};
  initial:RelateDraft;
  apply:(draft:RelateDraft,plan?:{signature:string;gaps:number})=>void;
}

/** RELATE'S SETTINGS, PREVIEW AND DECISIONS, in the standard dialog (experiment 186).
 *
 *  What used to be split between the Inspector (which columns, the period, the shift) and the join dialog (how keys
 *  compare, what happens to unmatched rows) is one dialog, because they multiply: a different key or shift changes
 *  which rows match, and so what there is to decide. The preview is the join this draft would make. */

/** THE COLUMNS A TABLE CAN BE MATCHED ON: its columns less a wide file's melt key, which names the file's columns. */
export function matchable(columns:readonly string[],table?:Pick<DataTable,'keys'|'wide'>):string[]{
  const made=table?.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  return columns.filter(c=>c!==made);
}

export function openRelateConfig(view:RelateConfigView,esc:Escape):void{
  // THE KEYS PROPOSED FROM THEIR VALUES where none is chosen yet (2026-11-22): the pair of columns that links most.
  let proposed:{on:string;rightOn?:string;text:string;warning?:boolean}|undefined;
  // The hand match being written: kept across redraws, never part of the draft until Match.
  let matchName='',matchValue='',matchProblem='';
  const matches=view.left&&view.right?columnMatches(view.left,view.right,view.initial.normalisation):[];
  if(!view.initial.on&&view.left&&view.right){
    const found=proposeRelateKeys(view.left,view.right,view.initial.normalisation);
    if(found.proposal){const p=found.proposal;
      view={...view,initial:{...view.initial,on:p.on,rightOn:p.rightOn===p.on?'':p.rightOn}};
      proposed={on:p.on,rightOn:p.rightOn===p.on?'':p.rightOn,text:`Proposed from the values: "${p.on}"${p.rightOn===p.on?' in both tables':` with the second table's "${p.rightOn}"`}, `
        +`which links ${p.linked} of the first table's ${p.leftDistinct} ${p.leftDistinct===1?'key':'keys'} to the second's ${p.rightDistinct}. Choose another column if these are not the same things.`};}
    else if(found.codesAndNames)proposed={on:'',warning:true,text:`No column of one table holds the values of a column of the other. `
      +`${found.codesAndNames.codes[0]!.toUpperCase()+found.codesAndNames.codes.slice(1)} looks like codes and ${found.codesAndNames.names} like names: `
      +'relating them needs a table that holds both, related first.'};
  }
  // Which pair the multiplier is stated for: a reading aid, not a setting, so it is not in the draft.
  let numerator='',denominator='';
  // The table the preview last drew, so its pages can turn.
  let shown:{table:DataTable;options:{pageSize:number;roles?:ColumnRoles}}|undefined;
  // WHAT THE AS SQL TAB LAST SHOWED, so Run it can execute exactly the query on screen against the tables it names.
  let ranOn:ReturnType<typeof sqlConfigTab>['run'];
  const select=(id:string,label:string,options:string[],current:string,empty:string,{optional=false}={})=>
    `<div class="field"><label class="field-label" for="${id}">${esc(label)}</label>`
    +`<select id="${id}"${options.length?'':' disabled'}>`
    +(options.length?`<option value="">${optional?'Not used':'Choose a column\u2026'}</option>`:`<option value="">${esc(empty)}</option>`)
    +options.map(c=>`<option value="${esc(c)}"${c===current?' selected':''}>${esc(c)}</option>`).join('')
    +'</select></div>';

  openConfigDialog<RelateDraft>({
    id:'relate-config',widget:'Relate a column from another table',step:view.step,draft:view.initial,
    sections:draft=>{
      // THE FILES' OWN COLUMNS TO MATCH ON (the table widgets audit, 2026-12-08): a wide table's melt key holds its column
      // names, not values of a column, so it is not offered to match on, here or there.
      const here=matchable(view.hereColumns,view.left),there=matchable(view.thereColumns,view.right??(view.thereWide?{keys:[view.thereWide.key],wide:{measureKey:view.thereWide.key,subjectKeys:[]}}:undefined));
      const shared=here.filter(c=>there.includes(c));
      const keysOn=[draft.on,...draft.alsoOn];
      // THE SECOND TABLE'S KEY: the one chosen, or the column named as the first's where there is one.
      const rightOn=draft.rightOn||(there.includes(draft.on)?draft.on:'');
      // A WIDE SECOND TABLE'S OWN COLUMNS (2026-11-30, group C): brought each by its name; the melt's key and the bare
      // value, a mix of every column, are not offered.
      // BEFORE A RUN, FROM THE FILE'S OWN SETTINGS (2026-12-09): the run's table is not there yet, and the melt's key
      // and the bare value were offered in place of the file's columns.
      const made=view.right?.wide&&view.right.keys.includes(view.right.wide.measureKey)?view.right.wide.measureKey:view.right?undefined:view.thereWide?.key;
      const fileColumns=!made?[]:view.right?[...new Set(view.right.rows.map(r=>String(r.key[made]??'')))]:view.thereWide!.columns;
      const bringable=(made?[...there.filter(c=>c!==made),...fileColumns]
        :[...there,...(view.relatedValue&&!there.includes(view.relatedValue)?[view.relatedValue]:[])])
        // A column the first table has too is offered (experiment 200): brought under the name given in Bring it in as,
        // and refused, saying so, without one. Relating a table to itself brings nothing else.
        .filter(c=>!keysOn.includes(c)&&(draft.spelling||c!==rightOn));
      // A WIDE FILE'S COLUMNS TOO (table-4, 0.228 item 6), each brought as a number beside the first.
      const alsoBringable=[...there.filter(c=>c!==made),...fileColumns].filter(c=>c!==draft.bring&&c!==rightOn&&!keysOn.includes(c));
      const {shifts,problem:shiftProblem}=draftShifts(draft);
      const {problem:spellingProblem}=draftSpelling(draft);

      // SETTINGS.
      const settings=`<p class="description">Brings a column from <strong>${esc(view.rightLabel)}</strong> onto the rows of `
        +`<strong>${esc(view.leftLabel)}</strong>, matching a column of each.</p>`
        // SHOWN ON A MADE-UP EXAMPLE (experiment 223), with the choices made below, before they are applied.
        +'<p><button class="button" id="relate-show-me" data-show-me>Show me how it works</button></p>'
        +select('relate-on','Matched on, in the first table',here,draft.on,'Connect both tables first')
        +(proposed&&(proposed.warning||draft.on===proposed.on)?`<p class="notice${proposed.warning?' notice-warning':''}" data-relate-proposed>${esc(proposed.text)}</p>`:'')
        +select('relate-right-on','The same, in the second table',there,rightOn,'Connect both tables first')
        +columnMatchesMarkup(matches,{firstLabel:view.leftLabel,secondLabel:view.rightLabel,pick:'Match on these'},esc)
        +(draft.on&&shared.length>1
          ?`<fieldset class="field" id="relate-also"><legend class="field-label">And also matched on</legend>`
            +shared.filter(c=>c!==draft.on).map(c=>`<label class="check"><input type="checkbox" value="${esc(c)}"`
              +`${draft.alsoOn.includes(c)?' checked':''}> ${esc(c)}</label>`).join('')
            +'</fieldset>'
          :'')
        +select('relate-bring','Bring across',bringable,draft.bring,'Connect both tables first')
        +`<div class="field"><label class="field-label" for="relate-bring-as">Bring it in as</label>`
          +`<input id="relate-bring-as" value="${esc(draft.bringAs)}" placeholder="${esc(draft.bring||'its own name')}">`
          +'<p class="muted">Needed where the first table already has a column of that name, as when a table is related to itself.</p></div>'
        // MORE COLUMNS FROM THE SAME ROW (2026-12-08), each under its own name: the second table's columns, not its value.
        +(draft.bring&&alsoBringable.length
          ?`<fieldset class="field" id="relate-also-bring"><legend class="field-label">And also bring</legend>`
            +alsoBringable.map(c=>`<label class="check"><input type="checkbox" value="${esc(c)}"`
              +`${draft.alsoBring.includes(c)?' checked':''}> ${esc(c)}</label>`).join('')
            +'</fieldset>'
          :'')
        +'<div class="field"><label class="field-label" for="relate-compare">Compare keys</label><select id="relate-compare">'
        +`<option value="fuzzy"${draft.normalisation==='fuzzy'?' selected':''}>Folding punctuation and case</option>`
        +`<option value="exact"${!draft.spelling&&draft.normalisation==='exact'?' selected':''}>Exactly, after trimming</option>`
        +`<option value="spelling"${draft.spelling?' selected':''}>Allowing for spelling, and dropping words</option></select></div>`
        +'<div class="field"><label class="field-label" for="relate-several">Where a key matches several rows</label><select id="relate-several">'
        +`<option value="stop"${draft.several?'':' selected'}>Stop, and say which key</option>`
        +`<option value="each"${draft.several?' selected':''}>Keep one row per match</option></select></div>`
        +(draft.spelling
          ?`<div class="field"><label class="field-label" for="relate-drop-words">Words to drop, separated by commas</label>`
            +`<input id="relate-drop-words" value="${esc(draft.dropWords)}" placeholder="for example District"></div>`
            +`<div class="field"><label class="field-label" for="relate-threshold">Spelling allowed: similarity at least (0.5 to 1)</label>`
            +`<input id="relate-threshold" inputmode="decimal" value="${esc(draft.threshold)}"></div>`
            +`<p class="muted">${DEFAULT_SPELLING_THRESHOLD} to start. Higher allows fewer differences; 1 allows none.</p>`
          :'')
        +'<h4>A date within a period <span class="muted">· optional</span></h4>'
        +''
        +select('relate-within-date','Date, in the first table',here,draft.within.date,'Connect the first table',{optional:true})
        +select('relate-within-start','Period start, in the second',there,draft.within.start,'Connect the second table',{optional:true})
        +select('relate-within-end','Period end, in the second',there,draft.within.end,'Connect the second table',{optional:true})
        +'<h4>Shifts, in days <span class="muted">· optional</span></h4>'
        +'<p class="muted">Each shift moves the date that many days before matching; two or more shifts bring one column each.</p>'
        +'<div id="relate-shifts">'
        +draft.shifts.map((s,i)=>`<div class="config-list-row"><label class="field-label" for="relate-shift-${i}">Shift ${i+1}</label>`
          +`<input id="relate-shift-${i}" data-shift="${i}" inputmode="numeric" value="${esc(s)}">`
          +`<button class="button small danger" data-drop-shift="${i}" aria-label="Remove shift ${i+1}">Remove</button></div>`).join('')
        +`<button class="button small" id="relate-shift-add">+ Add a shift</button></div>`;

      // THE AS SQL TAB IS ALWAYS THERE (Gemini's review of PR #64, 2026-12-18). Every early return below omitted
      // `tabs`, so the tab the Inspector tells the practitioner to open vanished whenever the settings were not yet
      // complete -- unlike select-ui, group-ui and append-ui, which always build theirs and let `ready` say why it
      // cannot run yet. Built not-ready here and rebuilt, ready, once there is a join to show.
      // `make` is never called where `ready` is false, and the tab then explains itself through `sqlSectionBody`.
      const notReady=()=>{
        const {tab,run}=sqlConfigTab(esc,{ready:false,inputs:'the inputs',make:()=>({notShown:''}),tables:[]});
        ranOn=run;return [tab];};
      if(!draft.on||!draft.bring)
        return {settings,preview:'<p class="muted">Choose what to match on and what to bring across to see the join.</p>',tabs:notReady()};
      if(shiftProblem)return {settings,message:{tone:'refusal',text:shiftProblem},blocked:true,tabs:notReady()};
      if(spellingProblem)return {settings,message:{tone:'refusal',text:spellingProblem},blocked:true,tabs:notReady()};
      if(!rightOn)return {settings,preview:'<p class="muted">Choose the column of the second table that holds the same names.</p>',tabs:notReady()};
      if(!view.left||!view.right)
        return {settings,preview:'<p class="muted">Run the workflow once both tables are connected, and the join is shown here before it is applied.</p>',
          decisions:'<p class="muted">Whether any rows go unmatched is known once both tables are there.</p>',tabs:notReady()};

      const request=requestOf(draft,{measureKey:view.measureKey});
      // SEVERAL SHIFTS: one column each, every row kept, the empties counted per shift. Nothing is dropped, so there
      // is nothing to decide about unmatched rows.
      if(shifts.length>1){
        const planned=view.planShifts(request,shifts);
        if('refusal' in planned)return {settings,message:{tone:'refusal',text:planned.refusal},blocked:true};
        const preview='<table class="relate-shares"><thead><tr><th>Column</th><th>Shift</th><th>Matched</th><th>Empty</th></tr></thead><tbody>'
          +planned.columns.map(c=>`<tr><th scope="row">${esc(c.column)}</th><td>${esc(signed(c.shiftDays))} d</td>`
            +`<td>${count(c.matched)}</td><td${c.empty?' class="profile-flag"':''}>${count(c.empty)}</td></tr>`).join('')
          +'</tbody></table>'
          +`<p class="muted">${count(planned.table.rowCount)} rows, every one kept. This is the table the next step reads.</p>`
          +`<div class="relate-preview">${(()=>{shown={table:planned.table,options:{pageSize:PREVIEW_ROWS,
            roles:Object.fromEntries([...keysOn.filter(Boolean).map(k=>[k,'key'] as const),...planned.columns.map(c=>[c.column,'brought'] as const)])}};
            return dataTableMarkup(shown.table,esc,shown.options);})()}</div>`;
        return {settings,preview,decisions:'<p>Every row is kept. A row with no value at a shift has that column '
          +'left empty, and the empties are counted above; a model on a column leaves out only the rows empty in it.</p>'};
      }

      const planned=view.plan(request);
      if('refusal' in planned)return {settings,message:{tone:'refusal',text:planned.refusal},blocked:true};
      const shape=planned,gaps=shape.overlap.gaps,on=keysOn.filter(Boolean).join(' and ');
      const names=shape.shares.map(s=>s.measure);
      if(!names.includes(numerator))numerator=names[0]??'';
      if(!names.includes(denominator))denominator=names[1]??names[0]??'';
      const multiplier=names.length>1?rateMultiplier(shape.shares,numerator,denominator):null;
      const keeping=(draft.decision==='keep'||draft.decision==='empty')&&gaps.length>0;
      const table=keeping&&shape.previews.keep?shape.previews.keep:shape.previews.drop;

      // PREVIEW: the shape, its effect on the numbers, the Methods note it would machine, and the table.
      const names_=shape.matches??[];
      const spelled=names_.length
        ?`<h4>Each name, and how it matched</h4><table class="relate-shares" id="relate-spellings"><thead><tr><th>${esc(draft.on)}</th>`
          +`<th>Compared as</th><th>${esc(rightOn)}</th><th>How</th></tr></thead><tbody>`
          +names_.map(({name,compared,match})=>`<tr><th scope="row">${esc(name)}</th><td>${esc(compared)}</td><td>${esc(match.value??'')}</td>`
            +`<td${match.outcome==='spelling'||match.outcome==='ambiguous'||match.outcome==='none'?' class="profile-flag"':''}>${esc(matchWords(match))}</td></tr>`).join('')
          +'</tbody></table>'
        :'';
      const preview=overlapBar(shape,esc,view.leftLabel,view.rightLabel)+spelled
        +(gaps.length
          ?`<p>Not in ${esc(view.rightLabel)}: `+gaps.slice(0,12).map(g=>`<strong>${esc(g.key)}</strong> (${g.rows} row${g.rows===1?'':'s'})`).join(', ')
            +(gaps.length>12?`, and ${gaps.length-12} more`:'')+'.</p>'
          :`<p>Every ${esc(on)} in ${esc(view.leftLabel)} was found in ${esc(view.rightLabel)}. No row is left out.</p>`)
        +(names.length?'<h4>Effect on the numeric variables</h4>'+sharesTable(shape.shares,esc):'')
        +(names.length>1
          ?'<div class="relate-row"><label class="field-label" for="relate-rate-num">A rate of</label><select id="relate-rate-num">'
            +names.map(n=>`<option value="${esc(n)}"${n===numerator?' selected':''}>${esc(n)}</option>`).join('')
            +'</select><label class="field-label" for="relate-rate-den">over</label><select id="relate-rate-den">'
            +names.map(n=>`<option value="${esc(n)}"${n===denominator?' selected':''}>${esc(n)}</option>`).join('')+'</select></div>'
            +(multiplier===null||numerator===denominator?'<p class="muted">Pick two different variables to see what dropping does to a rate of one over the other.</p>'
              :multiplier===1?`<p>Both keep the same share, so a rate of ${esc(numerator)} over ${esc(denominator)} is unchanged. Dropping costs precision here, not the estimate.</p>`
              :`<div class="notice notice-warning">Dropping multiplies a rate of <strong>${esc(numerator)}</strong> over <strong>${esc(denominator)}</strong> by `
                +`<strong>${multiplier.toFixed(4)}</strong>: it comes out at ${(multiplier*100).toFixed(1)}% of its value over the whole table. `
                +'The two variables do not drop in step, so the rows that did not match are not a random sample of what you are measuring.</div>')
          :'')
        +'<h4>Methods note, machined from this join</h4><div class="machined-note">'
        +machinedNotes({on,bring:draft.bring,normalisation:draft.normalisation,overlap:shape.overlap,shares:shape.shares,
          ...(gaps.length&&draft.decision?{declared:{decision:draft.decision,...(draft.decision==='keep'?{label:draft.label.trim()}:{}),
            ...(draft.reason.trim()?{reason:draft.reason.trim()}:{})}}:{})},
          {left:view.leftLabel,right:view.rightLabel}).map(note=>`<p>${esc(note.text)}</p>`).join('')+'</div>'
        +`<h4>${keeping?'The table \u00b7 every row kept':'The table \u00b7 matched rows only'}</h4>`
        // THE RECORDS THE NEXT STEP READS (table-5): a table held melted is counted by its records, not its rows.
        +`<p class="muted">${esc(recordsSaid(table))}. This is the table the next step reads.</p>`
        +(wideFrame(table)?'':`<p class="muted">This table has ${table.keys.length} key columns, so it is shown as stored, one value per row.</p>`)
        +`<div class="relate-preview">${(()=>{shown={table,options:{pageSize:PREVIEW_ROWS,
          roles:{...Object.fromEntries(keysOn.filter(Boolean).map(k=>[k,'key'])),[draft.bringAs.trim()||draft.bring]:'brought',...Object.fromEntries(draft.alsoBring.map(c=>[c,'brought']))} as ColumnRoles}};return dataTableMarkup(table,esc,shown.options);})()}</div>`;

      // DECISIONS: what happens to the rows that did not match, which the step will not decide.
      const undecided=names_.filter(({name,match})=>match.outcome==='ambiguous'||draft.spellingDecisions[name]);
      const choose=undecided.length
        ?`<h4>Names matching could not settle</h4><p>Two or more names of ${esc(view.rightLabel)} are as close; choose one, or none. `
          +'A name left undecided is unmatched.</p>'
          +undecided.map(({name,match},i)=>`<div class="field"><label class="field-label" for="relate-decide-${i}">${esc(name)}</label>`
            +`<select id="relate-decide-${i}" data-spelling-decide="${esc(name)}"><option value="">Not decided</option>`
            +`<option value="none"${draft.spellingDecisions[name]==='none'?' selected':''}>None of these</option>`
            +match.candidates.map(c=>`<option value="${esc(c.value)}"${draft.spellingDecisions[name]===c.value?' selected':''}>`
              +`${esc(c.value)} \u00b7 ${c.score.toFixed(2)}</option>`).join('')
            // A value matched by hand, which no spelling came close to.
            +(draft.spellingDecisions[name]&&draft.spellingDecisions[name]!=='none'&&!match.candidates.some(c=>c.value===draft.spellingDecisions[name])
              ?`<option value="${esc(draft.spellingDecisions[name]!)}" selected>${esc(draft.spellingDecisions[name]!)} \u00b7 matched by hand</option>`:'')
            +'</select></div>').join('')
        :'';
      // A NAME NOT FOUND, MATCHED BY HAND (2026-12-08): a former name ("Burma") is no spelling of today's ("Myanmar"), so
      // no threshold finds it. One row, a name and the value it means, so a join with thousands not found stays usable.
      const notFound=names_.filter(({name,match})=>match.outcome==='none'&&!draft.spellingDecisions[name]).map(({name})=>name);
      const rightColumn=draft.rightOn||draft.on;
      const byHand=notFound.length&&view.right
        ?`<h4>Names not found</h4><p>A name no spelling of ${esc(view.rightLabel)} comes close to, such as a former name, can be matched by hand.</p>`
          +'<div class="relate-row"><label class="field-label" for="relate-match-name">Name</label><select id="relate-match-name">'
          +notFound.map(n=>`<option value="${esc(n)}"${n===matchName?' selected':''}>${esc(n)}</option>`).join('')+'</select>'
          +`<label class="field-label" for="relate-match-value">is, in ${esc(view.rightLabel)}</label>`
          +`<input id="relate-match-value" list="relate-match-values" value="${esc(matchValue)}">`
          +`<datalist id="relate-match-values">${[...new Set(view.right.rows.map(r=>String(r.key[rightColumn]??'')).filter(Boolean))]
            .map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist>`
          +'<button type="button" class="button" id="relate-match-add">Match</button></div>'
          +(matchProblem?`<p class="notice notice-warning">${esc(matchProblem)}</p>`:'')
        :'';
      const decisions=choose+byHand+(gaps.length
        ?`<p>${count(gaps.length)} ${esc(keyNoun(on,gaps.length))} in ${esc(view.leftLabel)} ${gaps.length===1?'has':'have'} no row in `
          +`${esc(view.rightLabel)}. Dropping them and keeping them give different totals, so this step does not choose.</p>`
          +`<label class="check"><input type="radio" name="relate-decision" value="drop"${draft.decision==='drop'?' checked':''}> `
          +`Drop them: keep the ${count(shape.overlap.matched)} matched ${esc(keyNoun(on,shape.overlap.matched))}</label>`
          +`<label class="check"><input type="radio" name="relate-decision" value="keep"${draft.decision==='keep'?' checked':''}> `
          +'Keep them under a category I name: every row stays</label>'
          +(draft.decision==='keep'
            ?'<div class="field"><label class="field-label" for="relate-join-label">Name for the category</label>'
              +`<input id="relate-join-label" maxlength="60" value="${esc(draft.label)}" placeholder="for example Supply not recorded"></div>`
              +(isNumberLabel(draft.label)?'<p>A number is written as that number, and counted. Use one only where no match '
                +'means none, as for a child nobody names as infector.</p>':'')
            :'')
          +`<label class="check"><input type="radio" name="relate-decision" value="empty"${draft.decision==='empty'?' checked':''}> `
          +'Keep them with the value left empty: every row stays</label>'
          +(draft.decision?'':'<p class="standard-state"><strong>Not decided yet.</strong> The run refuses this join until you choose.</p>')
          +'<div class="field"><label class="field-label" for="relate-join-reason">Why (recorded in the evidence)</label>'
          +`<input id="relate-join-reason" maxlength="200" value="${esc(draft.reason)}"></div>`
        :'<p>Nothing to decide: no row is left out.</p>');
      const blocked=keeping&&!!shape.labelRefusal;
      // AS SQL, A TAB OF ITS OWN (the practitioner, 2026-12-17: *"I am thinking more in the same configure dialog but a
      // tab"*). It was an Inspector section, in a 400-wide rail where a fourteen-line query with fifteen quoted column
      // names wraps mid-identifier. Here it has the width to be read, and a Run it that executes it on this step's own
      // tables -- the learning and the validation the practitioner asked this surface to carry.
      // THE PARAMS THE STEP WOULD HOLD IF APPLY WERE PRESSED, so the query shown is the query this join amounts to
      // as it now stands -- including the decision about unmatched rows, which is what turns JOIN into LEFT JOIN.
      const asStep={...requestOf(draft,{measureKey:view.measureKey}),label:view.step??'',
        ...(draft.decision?{unmatched:{decision:draft.decision,...(draft.label?{label:draft.label}:{}),
          ...(draft.reason?{reason:draft.reason}:{}),signature:shape.signature}}:{})} as ParamsByType['relate_table'];
      // A SELF-JOIN NAMES ONE TABLE ONCE: Hagelloch's join has the same table on both sides, and handing `queryTables`
      // the same name twice would be two tables of one name.
      // ONE STEP ON BOTH SIDES is one table to the query. Where the ids are not known the labels decide, as they did
      // before: the two sides of a join whose feeding steps cannot be told apart are at least told apart by name.
      const sameSource=view.leftSource&&view.rightSource?view.leftSource===view.rightSource
        :view.rightLabel===view.leftLabel;
      const {tab,run}=sqlConfigTab(esc,{ready:true,made:shown?.table,inputs:'the inputs',
        make:()=>relateTableSql(asStep,view.left!,view.right!,view.leftLabel,view.rightLabel,relateTable,normaliseName),
        // THE SAME STEP, NOT THE SAME NAME (Gemini's review of PR #64, 2026-12-18). Two distinct upstream steps that
        // happen to share a label -- two untitled "Tabular data" nodes -- were folded into one here, which slipped past
        // sqlConfigTab's duplicate-name guard and ran a self-join on the left table for both sides.
        // AND NOT THE SAME OBJECT EITHER, which was the first fix and the gate refused it: the two sides of
        // Hagelloch's genuine self-join are resolved separately, so one step's table is two objects, the guard read
        // two tables of one name and Run it was held back from the one example that exercises it. Which STEP feeds
        // each side is the question, and the ids answer it.
        tables:[{name:view.leftLabel,table:view.left!},
          ...(sameSource?[]:[{name:view.rightLabel,table:view.right!}])]});
      ranOn=run;
      return {settings,preview,decisions,tabs:[tab],
        ...(blocked?{message:{tone:'refusal' as const,text:shape.labelRefusal!},blocked}:{})};
    },
    wire:(root,draft,redraw)=>{
      if(shown)wireTablePages(root.querySelector<HTMLElement>('.relate-preview'),shown.table,esc,shown.options);
      if(ranOn)wireSqlRun(root,{...ranOn,esc});
      const showMe=root.querySelector<HTMLButtonElement>('#relate-show-me');
      if(showMe)showMe.onclick=()=>openWalkthrough(relateWalkthrough({normalisation:draft.normalisation,spelling:draft.spelling,
        several:draft.several,decision:draft.decision,label:draft.label}),esc,showMe);
      const on=(id:string,fn:(el:HTMLSelectElement)=>void)=>{const el=root.querySelector<HTMLSelectElement>(`#${id}`);if(el)el.onchange=()=>{fn(el);redraw();};};
      on('relate-on',el=>{draft.on=el.value;draft.alsoOn=draft.alsoOn.filter(c=>c!==el.value);
        // A SECOND-TABLE COLUMN THAT ONLY CAME FROM THE PROPOSAL goes when another first-table column is chosen, back to the
        // column of the same name (gate 254: Brazil's manual chose its own key and kept the proposed "period_start").
        if(proposed?.rightOn&&draft.rightOn===proposed.rightOn&&el.value!==proposed.on)draft.rightOn='';});
      // A PAIR CHOSEN FROM THE COLUMNS WHOSE VALUES MATCH: both boxes set at once.
      root.querySelectorAll<HTMLButtonElement>('[data-column-match]').forEach(b=>b.onclick=()=>{
        const [first,second]=b.dataset.columnMatch!.split('\u001f');if(!first||!second)return;
        draft.on=first;draft.rightOn=second===first?'':second;draft.alsoOn=draft.alsoOn.filter(c=>c!==first);redraw();});
      on('relate-right-on',el=>{draft.rightOn=el.value===draft.on?'':el.value;});
      on('relate-bring',el=>{draft.bring=el.value;draft.alsoBring=draft.alsoBring.filter(c=>c!==el.value);});
      on('relate-several',el=>{draft.several=el.value==='each';});
      on('relate-compare',el=>{draft.spelling=el.value==='spelling';draft.normalisation=el.value==='exact'?'exact':'fuzzy';});
      const typed=(id:string,fn:(v:string)=>void)=>{const el=root.querySelector<HTMLInputElement>(`#${id}`);
        if(el){el.oninput=()=>fn(el.value);el.onchange=()=>{fn(el.value);redraw();};}};
      typed('relate-bring-as',v=>{draft.bringAs=v;});
      typed('relate-drop-words',v=>{draft.dropWords=v;});
      typed('relate-threshold',v=>{draft.threshold=v;});
      const matchSelect=root.querySelector<HTMLSelectElement>('#relate-match-name'),matchInput=root.querySelector<HTMLInputElement>('#relate-match-value');
      if(matchSelect)matchSelect.onchange=()=>{matchName=matchSelect.value;};
      if(matchInput)matchInput.oninput=()=>{matchValue=matchInput.value;};
      const matchAdd=root.querySelector<HTMLButtonElement>('#relate-match-add');
      if(matchAdd&&matchSelect&&matchInput)matchAdd.onclick=()=>{
        const name=matchSelect.value,value=matchInput.value.trim(),column=draft.rightOn||draft.on;
        const held=new Set(view.right?.rows.map(r=>String(r.key[column]??''))??[]);
        if(!held.has(value)){matchName=name;matchValue=value;matchProblem=`"${value}" is not a name in ${view.rightLabel}'s ${column}. Choose one it holds.`;redraw();return;}
        draft.spellingDecisions[name]=value;matchName='';matchValue='';matchProblem='';redraw();};
      root.querySelectorAll<HTMLSelectElement>('[data-spelling-decide]').forEach(el=>el.onchange=()=>{
        const name=el.dataset.spellingDecide!;
        if(el.value)draft.spellingDecisions[name]=el.value;else delete draft.spellingDecisions[name];redraw();});
      on('relate-within-date',el=>{draft.within.date=el.value;});
      on('relate-within-start',el=>{draft.within.start=el.value;});
      on('relate-within-end',el=>{draft.within.end=el.value;});
      on('relate-rate-num',el=>{numerator=el.value;});
      on('relate-rate-den',el=>{denominator=el.value;});
      root.querySelectorAll<HTMLInputElement>('#relate-also-bring input').forEach(box=>box.onchange=()=>{
        draft.alsoBring=[...root.querySelectorAll<HTMLInputElement>('#relate-also-bring input:checked')].map(b=>b.value);redraw();});
      root.querySelectorAll<HTMLInputElement>('#relate-also input').forEach(box=>box.onchange=()=>{
        draft.alsoOn=[...root.querySelectorAll<HTMLInputElement>('#relate-also input:checked')].map(b=>b.value);redraw();});
      root.querySelectorAll<HTMLInputElement>('[data-shift]').forEach(box=>{
        const i=Number(box.dataset.shift);
        box.oninput=()=>{draft.shifts[i]=box.value;};
        box.onchange=()=>{draft.shifts[i]=box.value;redraw();};
      });
      root.querySelectorAll<HTMLButtonElement>('[data-drop-shift]').forEach(b=>b.onclick=()=>{
        draft.shifts.splice(Number(b.dataset.dropShift),1);redraw();});
      const add=root.querySelector<HTMLButtonElement>('#relate-shift-add');
      if(add)add.onclick=()=>{draft.shifts.push('');redraw();
        root.ownerDocument.getElementById(`relate-shift-${draft.shifts.length-1}`)?.focus();};
      root.querySelectorAll<HTMLInputElement>('[name="relate-decision"]').forEach(r=>r.onchange=()=>{
        if(r.checked){draft.decision=r.value==='keep'?'keep':r.value==='empty'?'empty':'drop';redraw();}});
      const label=root.querySelector<HTMLInputElement>('#relate-join-label');
      // Redrawn on change, not on every keystroke, so the preview does not rebuild under the typist.
      if(label){label.oninput=()=>{draft.label=label.value;};label.onchange=()=>{draft.label=label.value;redraw();};}
      const reason=root.querySelector<HTMLInputElement>('#relate-join-reason');
      if(reason){reason.oninput=()=>{draft.reason=reason.value;};reason.onchange=()=>{draft.reason=reason.value;redraw();};}
    },
    apply:draft=>{
      const {shifts}=draftShifts(draft);
      let plan:{signature:string;gaps:number}|undefined;
      if(shifts.length<2&&draft.on&&draft.bring&&view.left&&view.right){
        const planned=view.plan(requestOf(draft,{measureKey:view.measureKey}));
        if(!('refusal' in planned))plan={signature:planned.signature,gaps:planned.overlap.gaps.length};
      }
      view.apply(draft,plan);
    },
  },esc);
}

/** WHAT RELATE'S INSPECTOR IS GIVEN (2026-11-20, moved out of app.ts when touched for its message on no match). */
export interface RelateKit extends StepKit {
  /** What the step feeding a port is called, or `fallback`. */
  sourceName:(nodeId:string,port:string,fallback:string)=>string;
  /** WHICH step feeds a port, by id: two steps can share a label, and one step feeding both sides is a self-join. */
  sourceId?:(nodeId:string,port:string)=>string|undefined;
  /** What the last run related, and the columns it brought at each shift. */
  relation:(nodeId:string)=>RelateOutcome|undefined;
  shifted:(nodeId:string)=>ShiftColumn[]|undefined;
  /** The key columns reaching a port, read up the workflow without a run. */
  keyColumns:(nodeId:string,port:string)=>string[];
  /** The value column the step feeding a port declares, without a run. */
  valueOn:(nodeId:string,port:string)=>string|undefined;
  /** A wide file reaching a port, without a run: its melt key and the file's columns that get this far. */
  wideOn:(nodeId:string,port:string)=>{key:string;columns:string[]}|undefined;
}
const errorText=(error:unknown)=>error instanceof Error?error.message:String(error);
/** RELATE'S INSPECTOR, out of app.ts (experiment 186's standard): what the step is called, what feeds it, one sentence
 *  of what it will do, what the last run gave. Every setting, the preview of the join and the decision about unmatched
 *  rows are in the configuration dialog, which nothing changes the workflow from until Apply. */
export const relateInspector:OwnInspector<'relate_table'>={
  markup:(n,kit)=>{const k=kit as RelateKit,p=n.params,esc=kit.esc;
    const left=k.sourceName(n.id,'records','the first table'),right=k.sourceName(n.id,'related','the second table');
    let html=kit.section('Label',kit.name('relate-label',p.label||'Relate a column from another table'))
      +kit.section('Inputs',kit.inputs(n,{records:'Table being added to',related:'Table read from'}));
    // WHETHER A DECISION IS OUTSTANDING, which the sentence alone cannot say. Planned from the tables where they can
    // be resolved without a run, as the dialog's preview is.
    const joinLeft=k.tableOn(n.id,'records'),joinRight=k.tableOn(n.id,'related');
    let state='';
    if(joinLeft&&joinRight&&p.on&&p.bring&&!((p.shifts?.length??0)>1)){
      try{
        const planned=relateShape(joinLeft,joinRight,{on:p.on,...(p.alsoOn?.length?{alsoOn:p.alsoOn}:{}),
          ...(p.within?{within:p.within}:{}),...(p.shiftDays?{shiftDays:p.shiftDays}:{}),bring:p.bring,...(p.alsoBring?.length?{alsoBring:p.alsoBring}:{}),
          ...(p.normalisation?{normalisation:p.normalisation}:{}),...(p.measureKey?{measureKey:p.measureKey}:{}),
          ...(p.rightOn?{rightOn:p.rightOn}:{}),...(p.spelling?{spelling:p.spelling}:{})});
        const gaps=planned.overlap.gaps.length;
        const decided=p.unmatched&&decisionMatches(p.unmatched.signature,planned)?p.unmatched:undefined;
        state=!gaps?''
          :decided?`<p class="standard-state">Decided: ${decided.decision==='drop'?'drop the unmatched rows'
              :decided.decision==='empty'?'keep them with the value left empty'
              :`keep them as “${esc(decided.label??'')}”`}${decided.reason?` — ${esc(decided.reason)}`:''}.</p>`
          :`<div class="notice notice-warning">This join needs a decision before it can run: ${gaps} `
            +`${esc(keyNoun([p.on,...(p.alsoOn??[])].join(' and '),gaps))} in ${esc(left)} ${gaps===1?'has':'have'} `
            +`no row in ${esc(right)}. Decide what happens to them in Configure…</div>`;
      }catch(error){state=`<div class="notice notice-warning">${esc(errorText(error))}</div>`;}
    }
    html+=kit.section('Settings',`<p class="standard-sentence">${esc(relateSentence(p,right))}</p>${state}`
      +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>');
    // RESULT: one line, what came out and what was left out, counted.
    const relation=k.relation(n.id),shifted=k.shifted(n.id),why=k.unfinished(n.id);
    const line=relation
      ?`${relation.related.toLocaleString()} of ${relation.offered.toLocaleString()} rows related`
        +(relation.dropped?`; ${relation.dropped.toLocaleString()} dropped, with no ${relation.on} in ${right}: `
          +relation.gaps.map(g=>g.key).join(', '):'. No row was dropped')+'.'
      :shifted
        ?`${shifted.length} columns brought, every row kept. Empty: `
          +shifted.map(c=>`${c.column} ${c.empty.toLocaleString()}`).join(', ')+'.'
        :why?`The last run could not compute this step: ${why}`
        :'Not run yet.';
    return html+kit.section('Result',`<p class="standard-result${relation?.dropped||why?' standard-result-warning':''}">${esc(line)}</p>`
      +'<div data-standard-result></div>')
      // THE SQL THE STEP AMOUNTS TO MOVED TO CONFIGURE (the practitioner, 2026-12-17: *"I think the AS SQL should be in
      // Configure dialog, as a tab"*). It was printed here, in a rail about 400 wide, where a fourteen-line query with
      // fifteen quoted column names wraps mid-identifier and cannot be read. One home, and a pointer to it: a query
      // shown in two places is a query that will differ in one of them.
      +kit.section('As SQL','<p class="muted">The query this step amounts to is under <strong>Configure…</strong>, '
        +'in its <strong>As SQL</strong> tab, where it can be read at full width and run on these tables.</p>');},
  wire:(n,kit,root)=>{const k=kit as RelateKit;
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=kit.workflow().nodes.find(x=>x.id===n.id);
      if(node?.type!=='relate_table')return;
      const p=node.params,left=k.tableOn(n.id,'records'),right=k.tableOn(n.id,'related');
      // Before a run, from the second table's own settings: a count's column is "rows" (found 2026-11-09, Hagelloch's
      // secondary cases, where the fallback read the step above the count and offered nothing to bring).
      const relatedValue=right?.valueField??k.valueOn(n.id,'related');
      openRelateConfig({
        step:p.label||k.title('relate_table'),
        leftLabel:k.sourceName(n.id,'records','the first table'),
        rightLabel:k.sourceName(n.id,'related','the second table'),
        ...(k.sourceId?{leftSource:k.sourceId(n.id,'records'),rightSource:k.sourceId(n.id,'related')}:{}),
        hereColumns:k.keyColumns(n.id,'records'),thereColumns:k.keyColumns(n.id,'related'),
        ...(relatedValue?{relatedValue}:{}),...(p.measureKey?{measureKey:p.measureKey}:{}),
        ...(!right&&k.wideOn(n.id,'related')?{thereWide:k.wideOn(n.id,'related')!}:{}),
        ...(left?{left}:{}),...(right?{right}:{}),
        plan:request=>{try{return relateShape(left!,right!,request);}catch(error){return {refusal:errorText(error)};}},
        planShifts:(request,shifts)=>{try{return relateAtShifts(left!,right!,request,shifts);}catch(error){return {refusal:errorText(error)};}},
        initial:relateDraftOf(p),
        apply:(draft,plan)=>k.keep(w=>{const t=w.nodes.find(x=>x.id===n.id);if(t?.type==='relate_table')applyRelateDraft(t.params,draft,plan);}),
      },kit.esc);
    });
  },
};
