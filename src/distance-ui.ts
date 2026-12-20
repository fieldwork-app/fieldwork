/** MEASURE DISTANCE, ON THE STANDARD (experiment 186), out of app.ts (2026-11-26): its sentence, its Inspector, and
 *  Configure… with the unit and the conditions a candidate must meet. What it reads of the application comes through
 *  DistanceKit. */
import type {PointCollection,StatedTime,Workflow,WorkflowNode} from './types.js';
import {pairCount,pairsOverLimit} from './distance-matrix.js';
import {escapeHtml as esc} from './html-escape.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import type {DataTable} from './data-table.js';
import {openConfigDialog} from './config-dialog.js';
import {TYPES,nearestPlaces} from './core.js';
import {satisfies} from './nearest-neighbour.js';
import {previewDrawing} from './spatial-walkthroughs.js';
import type {Position} from './types.js';
import type {Network} from './catchments.js';
import {roadSpeedsWords,DRIVEN_CLASSES,engineSpeedKmh,isSpeed,speedsChanged} from './road-speeds.js';
import {nearestAlongStreets} from './street-routes.js';

export interface DistanceKit extends StepKit {
  /** The points on one of the step's input ports, where they resolve. */ layerOn:(nodeId:string,port:string)=>PointCollection|undefined;
  /** The table of distances the last run made. */ made:(nodeId:string)=>DataTable|undefined;
  /** The street network on the step's network port, where its source holds one. */ networkOn:(nodeId:string)=>Network|undefined;
}

function getNode(w:Workflow,id:string):WorkflowNode<'measure_distance'>{
  const node=w.nodes.find(n=>n.id===id);
  if(!node||node.type!=='measure_distance')throw new Error(`Expected a measure_distance step called ${id}.`);
  return node as WorkflowNode<'measure_distance'>;
}

/** A speed in metres a minute, as kilometres an hour, which is how a speed is read. */
const kmh=(mPerMin:number)=>+(mPerMin*60/1000).toFixed(2);

/** WHAT MEASURE DISTANCE MEASURES, in one sentence. */
export function distanceSentence(w:Workflow,n:WorkflowNode<'measure_distance'>):string{
  const from=(port:string)=>{const e=w.edges.find(x=>x.to===n.id&&x.port===port);const up=e&&w.nodes.find(m=>m.id===e.from);
    return up?(up.params.label||TYPES[up.type].title):'';};
  const narrowed=(n.params.candidateFilter??[]).filter(c=>c.field.trim())
    .map(c=>`whose ${c.field} is ${c.comparator==='in'?'':'not '}one of ${c.values.join(', ')||'nothing yet'}`).join(' and ');
  const streets=from('network'),speed=n.params.speedMPerMin;
  const named=n.params.named;
  if(n.params.every)return `For each point of ${from('points')||'the points connected'}, the straight-line distance to every one of `
    +`${from('candidates')||'the candidates connected'}${narrowed?`, among those ${narrowed}`:''}, in ${n.params.unit}: one row a pair, a table.`;
  return `For each point of ${from('points')||'the points connected'}, the ${streets?`distance along the streets of ${streets}`:'straight-line distance'} to `
    +(named?`the one of ${from('candidates')||'the candidates connected'} it names, its ${named.pointColumn} matched to their ${named.candidateColumn}`
      :`the nearest of ${from('candidates')||'the candidates connected'}`)
    +`${narrowed?`, among those ${narrowed}`:''}, in ${n.params.unit}`
    +(streets?(speed?`, and the minutes at ${kmh(speed)} km an hour.`:'. Set a speed for the minutes.')
      +(speedsChanged(n.params.roadSpeedsKmh)?' D2\u2019s time is at speeds set here for some road classes.':'')
      :n.params.statedTime?`, and ${statedWords(n.params.statedTime)}.`:'.');
}
/** A stated time in words, for the sentence: the figure, its range, and where it comes from. */
function statedWords(s:StatedTime):string{
  const range=typeof s.low==='number'&&typeof s.high==='number'?` (${s.low} to ${s.high})`:'';
  return (s.by==='time'?`${s.central} minutes${range} for each line`:`the minutes at ${s.central} km an hour${range}`)
    +(s.source.trim()?`, from ${s.source.trim()}`:', with no source given');
}
/** THE STATED TIME'S FIELDS (0.229 item 1), for a leg no street network times: none, a speed or a time. */
function statedFields(s:StatedTime|undefined):string{
  const num=(id:string,label:string,v:number|undefined)=>`<div class="field"><label class="field-label" for="${id}">${label}</label>`
    +`<input id="${id}" type="number" min="0" step="any" value="${typeof v==='number'?v:''}"></div>`;
  const what=s?.by==='speed'?'km an hour':'minutes';
  return `<div class="field"><label class="field-label" for="distance-stated">Time for each line</label><select id="distance-stated">`
    +`<option value=""${s?'':' selected'}>No time</option><option value="speed"${s?.by==='speed'?' selected':''}>At a stated speed</option>`
    +`<option value="time"${s?.by==='time'?' selected':''}>A stated time</option></select>`
    +'<p class="description">For a leg with no streets, such as a flight or a crossing by boat.</p></div>'
    +(s?num('distance-stated-central',`Central, ${what}`,s.central)+num('distance-stated-low',`Low, ${what} (optional)`,s.low)
      +num('distance-stated-high',`High, ${what} (optional)`,s.high)
      +`<div class="field"><label class="field-label" for="distance-stated-source">Where the figure comes from</label>`
      +`<input id="distance-stated-source" value="${esc(s.source)}"></div>`:'');
}

/** WHAT MEASURE DISTANCE WOULD MEASURE, over the points and candidates connected (2026-11-25).
 *
 *  Its Preview restated `distanceSentence(draft)`, which is built from the node's params: it named the conditions
 *  being edited and never said what they kept. The whole point of a condition is how many candidates survive it, and
 *  that number was available only by running the workflow and reading the receipt.
 *
 *  This runs `nearestPlaces`, the function the run calls, so the eligible count moves as a condition is typed. The
 *  sentence stays above it, because it says what the step is FOR, which a column of numbers does not. */
function distancePreview(kit:DistanceKit,node:WorkflowNode<'measure_distance'>,draft:WorkflowNode<'measure_distance'>['params']):string{
  const said=`<p class="muted">${esc(distanceSentence(kit.workflow(),{...node,params:draft}))}</p>`;
  const points=kit.layerOn(node.id,'points'),candidates=kit.layerOn(node.id,'candidates');
  // CONNECTED, BUT MADE BY A STEP (2026-12-20): "Connect the candidates" was said of candidates a donut had moved, which
  // were connected; a step's output is not held for a dialog, so it is said to be waiting, not missing.
  const wired=(port:string)=>kit.workflow().edges.some(e=>e.to===node.id&&e.port===port);
  const missing=[!points?'points':'',!candidates?'candidates':''].filter(Boolean);
  if(!points||!candidates){
    const loose=missing.filter(p=>!wired(p)),made=missing.filter(p=>wired(p));
    return said+`<p class="muted">${loose.length?`Connect the ${loose.join(' and the ')}, and what this step would measure is counted here.`
      :`The ${made.join(' and the ')} come from a step whose points this dialog does not hold, so nothing is counted before the run; the Result counts what it measured.`}</p>`;
  }
  // EVERY CANDIDATE (2026-12-20): how many rows it makes, before it runs; it grows as points times candidates.
  if(draft.every){
    const kept=candidates.features.filter(f=>satisfies(f.properties,draft.candidateFilter)).length,rows=pairCount(points.features.length,kept);
    // PAST THE TABLE LIMIT, said here in the words the run refuses with (2026-12-20).
    const over=pairsOverLimit(points.features.length,kept);
    if(over)return said+`<p class="notice" data-pairs-over>${over}</p>`;
    return said+`<p class="standard-result"><strong>${rows.toLocaleString('en-US')} rows</strong>: ${points.features.length.toLocaleString('en-US')} points `
      +`times ${kept.toLocaleString('en-US')} candidates, one row a pair.</p>`;
  }
  // NAMED ONCE BOTH COLUMNS ARE CHOSEN; until then the preview measures to the nearest.
  draft={...draft,named:draft.named?.pointColumn&&draft.named.candidateColumn?draft.named:undefined};
  // ALONG THE STREETS where the network is on this device (0.215): the run's own search, and its routes drawn.
  const network=kit.workflow().edges.some(e=>e.to===node.id&&e.port==='network')?kit.networkOn(node.id):undefined;
  const streets=network?nearestAlongStreets(points,candidates,network,{unit:draft.unit,candidateFilter:draft.candidateFilter,speedMPerMin:draft.speedMPerMin,named:draft.named,roadSpeedsKmh:draft.roadSpeedsKmh}):undefined;
  const {rows,candidateCount,eligibleCount}=streets??nearestPlaces(points,candidates,draft.unit,draft.candidateFilter,draft.named);
  const measured=(rows as {distance:number|null}[]).filter(r=>typeof r.distance==='number')
    .map(r=>r.distance as number).sort((a:number,b:number)=>a-b);
  const n=(v:number)=>v.toLocaleString('en-US');
  const d=(v:number)=>`${v.toLocaleString('en-US',{maximumFractionDigits:v<10?2:0})} ${draft.unit==='metres'?'m':'km'}`;
  // DRAWN (2026-11-28): each point joined to the candidate it would be measured to, the candidates a condition keeps
  // drawn strong and the ones it leaves out faint, so narrowing is seen moving the lines. Listed by the preview audit's
  // re-review of 2026-11-27 as numbers with no reason recorded for not drawing.
  const kept=new Set(candidates.features.filter(f=>f.geometry&&satisfies(f.properties,draft.candidateFilter)));
  const lines=streets
    ?streets.routes.features.map(f=>{const c=f.geometry.coordinates as Position[];return {kind:'result' as const,rings:[[[...c,...c.slice(0,-1).reverse()]]]};})
    :(rows as {coordinates:Position|null;center:{coordinates:Position}|null}[])
      .filter(r=>r.coordinates&&r.center).map(r=>({kind:'result' as const,rings:[[[r.coordinates!,r.center!.coordinates,r.coordinates!]]]}));
  const drawing=previewDrawing([
    ...lines,
    ...candidates.features.filter(f=>f.geometry).map(f=>({kind:kept.has(f)?'look' as const:'gone' as const,point:f.geometry!.coordinates as Position})),
    ...points.features.filter(f=>f.geometry).map(f=>({kind:'input' as const,point:f.geometry!.coordinates as Position}))],
    streets?'Each point\u2019s route along the streets to its nearest candidate':'Each point joined to the nearest candidate it would be measured to',undefined,
    {result:streets?'Line: the route from a point to its nearest eligible candidate':'Line: from a point to its nearest eligible candidate',look:'Strong: an eligible candidate',
      gone:'Faint: a candidate the conditions leave out',input:'Open circle: a point measured from'});
  // THE CONDITIONS' OWN NUMBER FIRST, because it is the setting on the screen. Stated even where nothing is
  // narrowed, so adding the first condition changes a number already in view rather than making one appear.
  return drawing+said
    +`<p class="standard-result"><strong>${n(eligibleCount)}</strong> of ${n(candidateCount)} `
    +`candidate${candidateCount===1?'':'s'} eligible`
    +(eligibleCount===candidateCount?' (no condition narrows them)':'')+'.</p>'
    +(measured.length
      ?`<p class="standard-result">Nearest <strong>${esc(d(measured[0]!))}</strong>, `
        +`median ${esc(d(measured[Math.floor(measured.length/2)]!))}, `
        +`furthest ${esc(d(measured[measured.length-1]!))}, over ${n(measured.length)} point`
        +`${measured.length===1?'':'s'}.</p>`
      :'')
    // A POINT WITH NO DISTANCE IS THE FINDING: no coordinates of its own, or no eligible candidate left to measure
    // to -- which a condition can cause, and which a table of distances shows only as a gap.
    +(rows.length>measured.length
      ?`<p class="profile-flag">${n(rows.length-measured.length)} of ${n(rows.length)} points get no distance: `
        +`${esc(!eligibleCount?'no candidate is eligible':draft.named?'no coordinates of their own, or no eligible candidate with the name they give'+(streets?.unreached?', or none reached along the streets':''):streets?.unreached?'no coordinates of their own, or no candidate reached along the streets':'no coordinates of their own')}.</p>`
      :'')
    // A NETWORK CONNECTED BUT NOT ON THIS DEVICE YET: the lines above are straight, and the run will follow the streets.
    +(kit.workflow().edges.some(e=>e.to===node.id&&e.port==='network')&&!streets
      ?'<p class="muted">The street network is not read yet, so these lines are straight. The run measures along the streets.</p>':'');
}

/** WHICH CANDIDATE (0.217): the nearest, or the one each point names, a column of the points matched to a column of the
 *  candidates. The columns offered are those the connected layers carry; before they are read, none is. */
function whichCandidate(kit:DistanceKit,nodeId:string,draft:WorkflowNode<'measure_distance'>['params']):string{
  const columns=(layer:ReturnType<DistanceKit['layerOn']>)=>[...new Set((layer?.features??[]).flatMap(f=>Object.keys(f.properties??{})))];
  const pick=(id:string,label:string,list:string[],now:string)=>`<div class="field"><label class="field-label" for="${id}">${label}</label>`
    +`<select id="${id}"><option value=""${now?'':' selected'}>Choose a column</option>`
    +list.map(c=>`<option value="${esc(c)}"${c===now?' selected':''}>${esc(c)}</option>`).join('')+'</select></div>';
  const named=draft.named,every=!!draft.every;
  return `<div class="field"><label class="field-label" for="distance-which">Which candidate</label><select id="distance-which">`
    +`<option value="nearest"${named||every?'':' selected'}>The nearest</option><option value="named"${named?' selected':''}>The one each point names</option>`
    +`<option value="every"${every?' selected':''}>Every candidate: a table, one row a pair</option></select></div>`
    +(named?pick('distance-point-column','The point names it in',columns(kit.layerOn(nodeId,'points')),named.pointColumn)
      +pick('distance-candidate-column','The candidate\u2019s name is in',columns(kit.layerOn(nodeId,'candidates')),named.candidateColumn):'');
}

/** SPEEDS FOR D2'S TIME (0.229; the practitioner, 2026-12-13: "Yes to editable speed as option but we put default first,
 *  max speed if available and indicate so if used in default"). Offered where the network connected has driving times:
 *  the engine's speeds first, or a speed set for each road class. */
export function roadSpeedFields(set:Record<string,number>|undefined):string{
  const classes=[...DRIVEN_CLASSES,'other'];
  return `<div class="field"><label class="field-label" for="distance-road-speeds">Speeds for D2\u2019s time</label><select id="distance-road-speeds">`
    +`<option value=""${set?'':' selected'}>The street engine\u2019s speeds</option><option value="set"${set?' selected':''}>Speeds set here, by road class</option></select>`
    +'<p class="description">A road with a speed posted on it in OpenStreetMap keeps that speed either way. Traffic signals add 2 seconds each. Private roads, rest areas and service areas are driven.</p></div>'
    +(set?'<div data-road-speed-fields>'+classes.map(c=>`<div class="field"><label class="field-label" for="distance-road-speed-${c}">`
      +`${c==='other'?'Any other road':c.replace(/_/g,' ')}, km an hour</label><input id="distance-road-speed-${c}" data-road-speed="${c}" type="number" min="1" step="any" value="${isSpeed(set[c])?set[c]:engineSpeedKmh(c)}"></div>`).join('')+'</div>':'');
}

/** MEASURE DISTANCE'S CONFIGURATION DIALOG (experiment 186): the unit, and the conditions a candidate must meet, on a
 *  draft written by Apply. A condition names the candidate's own attribute and the values to match. */
function openDistanceConfig(kit:DistanceKit,nodeId:string){
  const node=getNode(kit.workflow(),nodeId);
  type Draft=WorkflowNode<'measure_distance'>['params'];
  openConfigDialog<Draft>({
    id:'distance-config',widget:'Measure distance',step:node.params.label||TYPES.measure_distance.title,draft:structuredClone(node.params),
    sections:draft=>{
      const conditions=draft.candidateFilter??[];
      const streets=kit.workflow().edges.some(e=>e.to===nodeId&&e.port==='network');
      const settings=`<div class="field"><label class="field-label" for="distance-unit">Distances in</label><select id="distance-unit">`
        +(['kilometres','metres'] as const).map(u=>`<option value="${u}"${draft.unit===u?' selected':''}>${u}</option>`).join('')+'</select></div>'
        +(streets?`<div class="field"><label class="field-label" for="distance-speed">Speed, km an hour</label>`
          +`<input id="distance-speed" type="number" min="0.1" step="any" value="${draft.speedMPerMin?kmh(draft.speedMPerMin):''}">`
          +'<p class="description">One speed over the whole route, so the minutes are the distance at that speed. Leave it empty for distances only.</p></div>'
          +(kit.networkOn(nodeId)?.edges.some(e=>typeof e.driveS==='number')?roadSpeedFields(draft.roadSpeedsKmh):'')
          :statedFields(draft.statedTime))
        +whichCandidate(kit,nodeId,draft)
        +'<h4 class="field-label">Eligible candidates</h4>'
        +(conditions.length?'<p class="description">An attribute of the candidates, then the values to match, separated by commas. A candidate without that attribute does not match.</p>'
          :'<p class="description">Every candidate is eligible. Add a condition to narrow the search by the candidates’ own attributes.</p>')
        +conditions.map((c,i)=>`<div class="field"><label class="field-label" for="filter-field-${i}">Condition ${i+1}: attribute</label>`
          +`<input id="filter-field-${i}" data-filter-field="${i}" value="${esc(c.field)}">`
          +`<label class="field-label" for="filter-comparator-${i}">Keep candidates whose value</label><select id="filter-comparator-${i}" data-filter-comparator="${i}">`
          +`<option value="in"${c.comparator==='in'?' selected':''}>is one of</option><option value="notIn"${c.comparator==='notIn'?' selected':''}>is not one of</option></select>`
          +`<label class="field-label" for="filter-values-${i}">Values, separated by commas</label><input id="filter-values-${i}" data-filter-values="${i}" value="${esc(c.values.map(String).join(', '))}">`
          +`<button type="button" class="button small" data-filter-remove="${i}">Remove condition</button></div>`).join('')
        +'<button type="button" id="filter-add" class="button small">Add a condition</button>';
      return {settings,preview:distancePreview(kit,node,draft)};
    },
    wire:(root,draft,redraw)=>{
      const list=()=>draft.candidateFilter??(draft.candidateFilter=[]);
      root.querySelector<HTMLSelectElement>('#distance-unit')?.addEventListener('change',e=>{draft.unit=(e.target as HTMLSelectElement).value as Draft['unit'];redraw();});
      root.querySelector<HTMLInputElement>('#distance-speed')?.addEventListener('change',e=>{const v=Number((e.target as HTMLInputElement).value);
        if((e.target as HTMLInputElement).value.trim()&&Number.isFinite(v)&&v>0)draft.speedMPerMin=v*1000/60;else delete draft.speedMPerMin;redraw();});
      root.querySelector<HTMLSelectElement>('#distance-stated')?.addEventListener('change',e=>{const by=(e.target as HTMLSelectElement).value;
        if(by==='speed'||by==='time')draft.statedTime={...(draft.statedTime??{central:0,source:''}),by};else delete draft.statedTime;redraw();});
      for(const k of ['central','low','high'] as const)root.querySelector<HTMLInputElement>(`#distance-stated-${k}`)?.addEventListener('change',e=>{
        const s=draft.statedTime!,raw=(e.target as HTMLInputElement).value.trim(),v=Number(raw);
        if(raw&&Number.isFinite(v)&&v>0)s[k]=v;else if(k==='central')s.central=0;else delete s[k];redraw();});
      root.querySelector<HTMLInputElement>('#distance-stated-source')?.addEventListener('change',e=>{draft.statedTime!.source=(e.target as HTMLInputElement).value;redraw();});
      root.querySelector<HTMLSelectElement>('#distance-road-speeds')?.addEventListener('change',e=>{
        if((e.target as HTMLSelectElement).value==='set')draft.roadSpeedsKmh={};else delete draft.roadSpeedsKmh;redraw();});
      root.querySelectorAll<HTMLInputElement>('[data-road-speed]').forEach(el=>el.addEventListener('change',()=>{
        const c=el.dataset.roadSpeed!,v=Number(el.value),set=draft.roadSpeedsKmh!;
        if(el.value.trim()&&Number.isFinite(v)&&v>0&&v!==engineSpeedKmh(c))set[c]=v;else delete set[c];redraw();}));
      root.querySelector<HTMLSelectElement>('#distance-which')?.addEventListener('change',e=>{
        const v=(e.target as HTMLSelectElement).value;
        if(v==='named')draft.named={pointColumn:'',candidateColumn:''};else delete draft.named;
        if(v==='every')draft.every=true;else delete draft.every;redraw();});
      root.querySelector<HTMLSelectElement>('#distance-point-column')?.addEventListener('change',e=>{draft.named!.pointColumn=(e.target as HTMLSelectElement).value;redraw();});
      root.querySelector<HTMLSelectElement>('#distance-candidate-column')?.addEventListener('change',e=>{draft.named!.candidateColumn=(e.target as HTMLSelectElement).value;redraw();});
      root.querySelector('#filter-add')?.addEventListener('click',()=>{list().push({field:'',comparator:'in',values:[]});redraw();});
      root.querySelectorAll<HTMLButtonElement>('[data-filter-remove]').forEach(b=>b.addEventListener('click',()=>{
        list().splice(Number(b.dataset.filterRemove),1);if(!list().length)delete draft.candidateFilter;redraw();}));
      root.querySelectorAll<HTMLInputElement>('[data-filter-field]').forEach(el=>el.addEventListener('change',()=>{list()[Number(el.dataset.filterField)]!.field=el.value.trim();redraw();}));
      root.querySelectorAll<HTMLSelectElement>('[data-filter-comparator]').forEach(el=>el.addEventListener('change',()=>{list()[Number(el.dataset.filterComparator)]!.comparator=el.value as 'in'|'notIn';redraw();}));
      root.querySelectorAll<HTMLInputElement>('[data-filter-values]').forEach(el=>el.addEventListener('change',()=>{
        list()[Number(el.dataset.filterValues)]!.values=el.value.split(',').map(v=>v.trim()).filter(Boolean);redraw();}));
    },
    apply:draft=>{kit.change(w=>{getNode(w,nodeId).params=draft;});},
  },esc);
}

/** MEASURE DISTANCE'S INSPECTOR (experiment 186). Its result is read as a table by Relate, Select rows and Table. */
export const distanceInspector:OwnInspector<'measure_distance'>={
  markup:(n,kitIn)=>{
    const kit=kitIn as DistanceKit,measured=kit.made(n.id),why=kit.unfinished(n.id);
    return kit.section('Label',`<div class="field"><label class="field-label" for="distance-label">Label</label><input id="distance-label" maxlength="60" value="${esc(n.params.label||TYPES.measure_distance.title)}"></div>`)
      +kit.section('Inputs',kit.inputs(n,{points:'Points to measure from',candidates:n.params.every?'Candidates, each measured to every point':'Candidates, the nearest of which is found',network:'Street network, to measure along its streets (optional)'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(distanceSentence(kit.workflow(),n))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why?`The last run could not compute this step: ${why}`
        :measured&&n.params.every?`${measured.rowCount.toLocaleString()} pairs measured, one row each; ${measured.missingValueCount.toLocaleString()} with no distance, for want of coordinates. A table step after it reads point, candidate and ${n.params.unit}.`:measured?`${measured.rowCount.toLocaleString()} point${measured.rowCount===1?'':'s'} measured; ${measured.missingValueCount.toLocaleString()} with no nearest candidate. A table step after it reads point_id, nearest_id and each candidate's attributes as nearest_<attribute>${measured.keys.includes('d2')?', and d1, d2 and d3, the legs along the streets'+(measured.keys.includes('minutes')?', and minutes':''):measured.keys.includes('minutes')?', and minutes, as stated'+(measured.keys.includes('minutes_low')?', with minutes_low and minutes_high':''):''}${measured.keys.includes('d2_minutes')?', and d2_minutes, the time along the streets, with d2_at_posted_speed, the part of d2 timed at a speed posted on the road':''}.`:'Not run yet.')}</p>`
        +(measured?.keys.includes('d2_minutes')?`<p class="standard-result" data-road-speeds-said>D2's time is the speed posted on each road where OpenStreetMap has one, otherwise its class speed: ${esc(roadSpeedsWords(n.params.roadSpeedsKmh))}. Traffic signals add 2 seconds each. Private roads, rest areas and service areas are driven.</p>`:''));
  },
  wire:(n,kitIn,root)=>{
    const kit=kitIn as DistanceKit;
    root.querySelector('#configure-step')?.addEventListener('click',()=>openDistanceConfig(kit,n.id));
    root.querySelector<HTMLInputElement>('#distance-label')?.addEventListener('change',e=>kit.change(w=>{const v=(e.target as HTMLInputElement).value.trim();
      const p=getNode(w,n.id).params;if(v&&v!==TYPES.measure_distance.title)p.label=v;else delete p.label;}));
  },
};
