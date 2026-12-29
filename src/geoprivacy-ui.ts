/** THE TWO GEOPRIVACY STEPS ON THE STANDARD (experiment 186), 2026-11-22: Move points in a donut and Aggregate points to H3
 *  cells, moved out of app.ts by the rule for any widget touched. Name, Inputs, Settings in one sentence with Configure…,
 *  Result. Both are teaching transformations: each sentence says it is no anonymity guarantee. */
import {heldWaterLevel,heldWaterRead,heldWaterWords} from './held-water.js';
import {nearbyMetres} from './earth.js';
import type {WorkflowNode} from './types.js';
import type {InspectorKit,OwnInspector} from './inspector-kit.js';
import type {AreaStepKit} from './area-steps-ui.js';
import {openConfigDialog} from './config-dialog.js';
import {validatePrivacyNode,moveDonut,moveDonutBounded,keptSentence,aggregateHex,spatialK} from './geoprivacy.js';
import type {Boundary} from './types.js';
import {errorMessage} from './guards.js';
import {SHOW_ME,showMeIn} from './table-walkthrough.js';
import {donutWalkthrough,h3Walkthrough,previewDrawing,classedScale,donutDrawing} from './spatial-walkthroughs.js';
import {latLngToCell} from 'h3-js';

const sentence=(kit:InspectorKit,text:string)=>`<p class="standard-sentence">${kit.esc(text)}</p>`;
const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button></div>';

/** WHAT THE STEP WOULD MAKE OF THE POINTS IT HAS, computed with the step's OWN functions (2026-11-24).
 *
 *  Five Configure dialogs offered "Show me how it works" and nothing else under Preview, so the section was a
 *  heading and a button. The practitioner met four of them in turn -- Voronoi catchments, Convex hull, Move points
 *  in a donut, Aggregate points to H3 cells -- each time: *"This one also has no Preview."*
 *
 *  A made-up example explains the method; it says nothing about THIS workflow's points. These run `moveDonut` and
 *  `aggregateHex` on the points actually connected, so the Preview cannot show something the step would not do --
 *  the rule `relate-walkthrough.ts` already states for its last step.
 *
 *  SAID WHERE THERE IS NOTHING TO COMPUTE, rather than left blank: an empty Preview reads as a broken dialog, which
 *  is the objection `area-steps-ui.ts` records under "SAID, NOT SWALLOWED". */
const waitingForPoints='<p class="muted">Connect the points, and what this step would make of them is counted here.</p>';
/** The points arriving on a port, as a collection the step's own functions take: the source's own records where it
 *  holds them, and otherwise every placed feature on the port, a layer an upstream step COMPUTED included. */
const pointsOn=(kit:InspectorKit,nodeId:string):import('./types.js').PointCollection|null=>{
  // THE WHOLE LAYER, held or computed (2026-11-28; Gemini's review of PR #65, note 4, 2026-12-21): the picker's
  // features stop at 500, so a larger layer was counted, and would have been drawn, from its first 500 points. The
  // source's own records were read whole from that day; a layer an upstream step COMPUTED still came through the
  // picker, and now comes through `pointFeaturesOn`, which cuts nothing off.
  const records=(kit as AreaStepKit).recordsOn(nodeId,'points');
  const own=records?.features.filter(f=>f.geometry&&Array.isArray(f.geometry.coordinates));
  if(own?.length)return {type:'FeatureCollection',features:own};
  const features=(kit as AreaStepKit).pointFeaturesOn(nodeId,'points');
  const placed=features.filter(f=>f.geometry&&Array.isArray(f.geometry.coordinates));
  if(!placed.length)return null;
  return {type:'FeatureCollection',features:placed.map((f,i)=>({type:'Feature',id:`p${i+1}`,
    properties:{name:f.name},geometry:f.geometry}))} as unknown as import('./types.js').PointCollection;
};
const where=(f:{geometry?:unknown})=>(f.geometry as {coordinates:import('./types.js').Position}).coordinates;
const previewFailed=(kit:InspectorKit,error:unknown)=>
  `<p class="muted">This cannot be previewed yet: ${kit.esc(error instanceof Error?error.message:String(error))}</p>`;

/** BOTH DRAWS, SIDE BY SIDE (TODO item 21's plan (b), 2026-12-20): how many moved points would have their own original
 *  as the nearest, and the median count of originals at least as near, under each, so the choice is seen in its effect.
 *  Counted on these points with this seed; it counts points, not the people living around them. */
function kCompared(kit:InspectorKit,input:import('./types.js').PointCollection,params:WorkflowNode<'donut_geomask'>['params']):string{
  const located=input.features.filter(f=>f.geometry);
  if(located.length!==input.features.length||located.length<2)return '';
  const of=(radialDraw:'distance'|'area')=>spatialK(input,moveDonut(input,{...params,radialDraw}))!;
  const rows=(['distance','area'] as const).map(d=>{const k=of(d);
    return `<tr><th scope="row">${d==='area'?'Even over the ring\u2019s area':'Even over the distance'}${(params.radialDraw??'distance')===d?' (chosen)':''}</th>`
      +`<td>${k.ownNearest.toLocaleString('en')} of ${k.count.toLocaleString('en')}</td><td>${k.median.toLocaleString('en')}</td></tr>`;}).join('');
  return `<table class="preview-table donut-k"><caption>Matching each moved point to its nearest original, with this seed</caption>`
    +`<thead><tr><th scope="col">How the distance is drawn</th><th scope="col">Nearest original is its own</th><th scope="col">Originals at least as near, median</th></tr></thead>`
    +`<tbody>${rows}</tbody></table>`;
}
/** THE BOUNDARY AND THE WATER CONNECTED, as the run reads them (TODO item 41, 2026-12-20): undefined where neither is
 *  connected; 'waiting' where one is connected and its polygons are not on the device yet. */
type Bounds={within:Boundary[];water:Boundary[];both:boolean}|'waiting'|undefined;
/** THE LAKES HELD FOR A PICKED STUDY AREA (TODO item 42): its level and units where the boundaries repository holds water
 *  for them and no water is connected, as the run decides it. */
function heldFor(kit:InspectorKit,n:WorkflowNode):{boundaryID:string;units:string[]}|undefined{
  const edges=kit.workflow().edges.filter(e=>e.to===n.id);
  if(edges.some(e=>e.port==='water'))return undefined;
  const area=kit.workflow().nodes.find(x=>x.id===edges.find(e=>e.port==='area')?.from);
  const b=area?.type==='study_area'?(area.params as {boundary?:{boundaryID?:string;unitID?:string}}).boundary:undefined;
  return b?.boundaryID&&heldWaterLevel(b.boundaryID)?{boundaryID:b.boundaryID,units:(b.unitID??'').split(' ').filter(Boolean)}:undefined;
}
function boundsOn(kit:InspectorKit,n:WorkflowNode,useHeld=true):Bounds{
  const k=kit as AreaStepKit,edges=kit.workflow().edges.filter(e=>e.to===n.id);
  const from=(port:string)=>edges.find(e=>e.port===port)?.from;
  const [area,polygons,water]=[from('area'),from('polygons'),from('water')];
  if(!area&&!polygons&&!water)return undefined;
  const shapes=(id:string):Boundary[]|undefined=>{
    const node=kit.workflow().nodes.find(x=>x.id===id),held=(node?.params as {data?:{features?:{geometry?:{type:string}}[]}}|undefined)?.data?.features;
    const features=held?.length?held:k.computedLayer?.(id)?.features;
    return features?.map(f=>f.geometry).filter((g):g is Boundary=>g?.type==='Polygon'||g?.type==='MultiPolygon');};
  const areaShape=area?((k.current()?k.output(area)?.boundary:undefined)??(kit.workflow().nodes.find(x=>x.id===area)?.params as {geometry?:Boundary}|undefined)?.geometry):undefined;
  const within=area?(areaShape?[areaShape]:undefined):polygons?shapes(polygons):[];
  // THE HELD LAKES ONCE READ, so the preview after a run draws with the water the run used; before, it waits for them.
  const held=useHeld?heldFor(kit,n):undefined,read=held?heldWaterRead(held.boundaryID,held.units):undefined;
  const wet=water?shapes(water):held?(read===undefined?undefined:read?.shapes??[]):[];
  if(!within||!wet)return 'waiting';
  return {within,water:wet,both:!!area&&!!polygons};
}
/** THE RUN'S OWN MOVES, DRAWN, opened from the Result in a full-window dialog: in the Inspector's width its labels
 *  shrank to a few pixels (2026-12-20). The points the step was given and the ones it made, paired in order. */
const DRAW_BUTTON='<div class="inspector-actions"><button type="button" class="button" id="donut-draw-moves">Draw the moves</button></div>';
/** WHETHER THERE IS A DRAWING TO OPEN, without drawing it (Gemini's review of PR #65, note 4): the Inspector asked by
 *  building the whole drawing -- a ring, two arrows and two dots for every point -- and then throwing it away, on every
 *  render. It asks the same questions donutDrawing asks before it draws, and the drawing is built once, on the click. */
function canDrawMoves(kit:InspectorKit,n:WorkflowNode<'donut_geomask'>):boolean{
  const k=kit as AreaStepKit;if(!k.current())return false;
  const input=pointsOn(kit,n.id),made=k.computedLayer?.(n.id)?.features;
  if(!input||!made?.length)return false;
  return input.features.length>0&&input.features.length===made.length;
}
function resultDrawing(kit:InspectorKit,n:WorkflowNode<'donut_geomask'>):string{
  const k=kit as AreaStepKit;if(!k.current())return '';
  const input=pointsOn(kit,n.id),made=k.computedLayer?.(n.id)?.features;
  if(!input||!made?.length)return '';
  return donutDrawing(input.features.map(f=>where(f)),made.map(f=>where(f as {geometry?:unknown})),n.params);
}
function donutPreview(kit:InspectorKit,n:WorkflowNode,params:WorkflowNode<'donut_geomask'>['params']):string{
  const input=pointsOn(kit,n.id);
  if(!input)return waitingForPoints+SHOW_ME;
  const bounds=boundsOn(kit,n,(params as {heldWater?:false}).heldWater!==false);
  if(bounds==='waiting')return '<p class="muted">The boundary or the water arrives when the workflow runs, and what this step would make of the points is shown here then.</p>'+SHOW_ME;
  if(bounds?.both)return '<p class="notice">Connect a study area or a polygon layer to keep the points within, not both.</p>'+SHOW_ME;
  try{
    const before=input.features;
    // ONE RULE FOR THE PREVIEW AND THE RUN: the bounded move where a boundary or water is connected, as the runner does.
    const bounded=bounds?moveDonutBounded(input,params,bounds.within,bounds.water):undefined;
    const moved=bounded?bounded.collection:moveDonut(input,params);
    // MEASURED, NOT PROMISED: the ring is what the settings ask for, and this is how far the points actually went.
    const metres=moved.features.map((f,i)=>{
      const a=before[i]?.geometry?.coordinates as [number,number]|undefined,b=f.geometry?.coordinates as [number,number]|undefined;
      if(!a||!b)return 0;
      return nearbyMetres(a,b);
    }).filter(d=>d>0).sort((x,y)=>x-y);
    if(!metres.length)return waitingForPoints+SHOW_ME;
    const at=(q:number)=>metres[Math.min(metres.length-1,Math.floor(q*metres.length))]!;
    const m=(v:number)=>`${Math.round(v).toLocaleString('en')} m`;
    // DRAWN AS NB01's MAP (2026-12-20): every move a faint arrow, three in full with their band, bearing and distance.
    const drawing=donutDrawing(before.map(f=>where(f)),moved.features.map(f=>where(f)),params);
    return drawing+`<p class="standard-result"><strong>${moved.features.length.toLocaleString('en')} points would move.</strong> `
      +`Nearest ${kit.esc(m(at(0)))}, middle ${kit.esc(m(at(0.5)))}, furthest ${kit.esc(m(metres[metres.length-1]!))}, `
      +`with this seed. Each keeps a new name and id, and nothing else of the record.</p>`
      +(bounded?`<p class="standard-result">${kit.esc(keptSentence(bounded))}</p>`:'')+(bounded?'':kCompared(kit,input,params))+SHOW_ME;
  }catch(error){return previewFailed(kit,error)+SHOW_ME;}
}

function hexPreview(kit:InspectorKit,n:WorkflowNode,params:WorkflowNode<'aggregate_points_to_h3_cell'>['params']):string{
  const input=pointsOn(kit,n.id);
  if(!input)return waitingForPoints+SHOW_ME;
  try{
    const features=input.features;
    const cells=aggregateHex(input,params);
    const kept=cells.features.length;
    const held=cells.features.reduce((t,f)=>t+(f.count??0),0);
    const left=features.length-held;
    // DRAWN (2026-11-28), as Show me how ends: the cells kept, shaded by their count on Map's scale, and the points in
    // the cells left out, faint. Listed by the re-review of 2026-11-27 as numbers with no reason for not drawing.
    const keptCells=new Set(cells.features.map(f=>String(f.id)));
    const out=features.filter(f=>{const [lon,lat]=where(f);return !keptCells.has(latLngToCell(lat,lon,params.resolution));});
    const scaled=classedScale(cells.features);
    const drawing=cells.features.length||out.length?previewDrawing([
      ...cells.features.map(f=>({kind:'result' as const,rings:[(f.geometry as {coordinates:import('./types.js').Position[][]}).coordinates],...(scaled?{fill:scaled.fill(f)}:{})})),
      ...out.map(f=>({kind:'gone' as const,point:where(f)}))],
      'The cells this step would keep, shaded by their count, and the points left out',
      scaled?{title:cells.valueName??'Points in the cell',entries:scaled.scale}:undefined,
      {gone:'Faint: a point in a cell left out'}):'';
    // THE POINTS LEFT OUT ARE THE FINDING. A minimum occupancy is a disclosure control, and how much it withholds is
    // the thing to judge before applying it -- not after a run.
    return drawing+`<p class="standard-result"><strong>${kept.toLocaleString('en')} cells would be shown</strong>, `
      +`holding ${held.toLocaleString('en')} of ${features.length.toLocaleString('en')} points. `
      +(left>0?`${left.toLocaleString('en')} ${left===1?'point falls':'points fall'} in cells with fewer than `
        +`${params.minOccupancy.toLocaleString('en')}, and ${left===1?'is':'are'} left out.`
        :'Every point is in a cell that meets the minimum.')+'</p>'+SHOW_ME;
  }catch(error){return previewFailed(kit,error)+SHOW_ME;}
}
const notRun='<p class="notice">Not run yet, or changed since the last run.</p>';
const row=(kit:InspectorKit,label:string,value:string)=>`<div class="detail-row"><span>${kit.esc(label)}</span><strong>${kit.esc(value)}</strong></div>`;
const nodeIn=<T extends WorkflowNode['type']>(kit:InspectorKit,n:WorkflowNode<T>)=>kit.workflow().nodes.find(x=>x.id===n.id) as WorkflowNode<T>|undefined;
const kept=(kit:InspectorKit,n:WorkflowNode)=>(kit as AreaStepKit).summary(n.id)?.features;
/** HOW FAR THEY MOVED, as the run's receipt states it (2026-11-30, from Compare point sets, retired): only this step can
 *  pair each moved point with its own original. */
const moved=(kit:InspectorKit,n:WorkflowNode)=>{
  const band=(kit as AreaStepKit).method?.(n.id)?.match(/Each point moved ([\d.]+) to ([\d.]+) m, median ([\d.]+) m/);
  const k=(kit as AreaStepKit).method?.(n.id)?.match(/Nearest original its own: (\d+) of (\d+) moved points; originals at least as near, median (\d+)/);
  return (band?row(kit,'How far they moved',`${band[1]} to ${band[2]} m, median ${band[3]} m`):'')
    +(k?row(kit,'Nearest original is its own',`${Number(k[1]).toLocaleString('en')} of ${Number(k[2]).toLocaleString('en')} points`)
      +row(kit,'Originals at least as near, median',k[3]!):'');};
/** What the connected boundary and water do, in the Settings sentence. */
const keptSaid=(kit:InspectorKit,n:WorkflowNode)=>{const ports=new Set(kit.workflow().edges.filter(e=>e.to===n.id).map(e=>e.port));
  const within=ports.has('area')||ports.has('polygons'),held=(n.params as {heldWater?:false}).heldWater!==false&&!!heldFor(kit,n);
  const water=ports.has('water')||held;
  return within||water?`drawn again until it lands ${within?'inside the polygon it started in':''}${within&&water?' and ':''}`
    +`${water?(held?'out of the lakes the boundaries repository holds for the study area':'out of the water'):''}, `:'';};
/** WHAT THE BOUNDARY DID, as the run's receipt states it: how many were kept inside, and the points that were not. */
const keptResult=(kit:InspectorKit,n:WorkflowNode)=>{
  const said=(kit as AreaStepKit).method?.(n.id)?.match(/Kept inside: [^]*$/)?.[0];
  if(!said)return '';
  const [kept,water]=said.split(/ (?=Kept out of water: )/);
  const [first,...rest]=kept!.split(/(?<=\.) (?=Not inside|Ring reaches)/);
  return row(kit,'Kept inside',first!.replace(/^Kept inside: /,'').replace(/\.$/,''))
    +(rest.length?`<p class="notice" data-not-kept>${kit.esc(rest.join(' '))}</p>`:'')
    +(water?`<p class="muted" data-held-water>${kit.esc(water)}</p>`:'');};
const NOTEBOOKS='<p class="muted">Calibrating a mask to a stated risk is not done here. The <a href="https://git.cdc.gov/jupyterlite/2026-Map-Encryption-Library" target="_blank" rel="noopener noreferrer">geoprivacy notebooks</a> go further.</p>';
function refusal(check:()=>void):{blocked?:boolean;message?:{tone:'refusal';text:string}}{
  try{check();return {};}catch(error){return {blocked:true,message:{tone:'refusal',text:errorMessage(error)}};}
}
const field=(kit:InspectorKit,id:string,label:string,value:string,min:number,max:number,hint='')=>
  `<div class="field"><label class="field-label" for="${id}">${label}</label><input id="${id}" type="number" min="${min}" max="${max}" step="1" value="${kit.esc(value)}">${hint?`<small>${hint}</small>`:''}</div>`;

interface DonutDraft {innerM:string;outerM:string;seed:string;radialDraw:'distance'|'area';drawMoves:boolean;heldWater:boolean}
/** HOW THE DISTANCE IS DRAWN, said plainly (gis-7, TODO item 21, 2026-12-20). Unset is even over the distance, the draw
 *  every saved workflow used, so it is offered beside the even-over-area one and not replaced by it. */
const DRAWS={distance:'Even over the distance: more points end up near the inner edge',
  area:'Even over the ring\u2019s area: points spread evenly across the ring'} as const;
const drawSaid=(d:'distance'|'area'|undefined)=>d==='area'?'spread evenly over the ring\u2019s area':'drawn evenly over the distance, so more land near the inner edge';
export const donutInspector:OwnInspector<'donut_geomask'>={
  markup:(n,kit)=>{const p=n.params,out=kept(kit,n);
    return kit.section('Label',kit.name('donut-label',p.label||'Move points in a donut'))
      +kit.section('Inputs',kit.inputs(n,{points:'The points to move',area:'Keep within: a study area (optional)',polygons:'Keep within: a polygon layer (optional)',water:'Keep out of water: a polygon layer (optional)'}))
      +kit.section('Settings',sentence(kit,`Moves each point in a random direction, between ${p.innerM.toLocaleString('en')} and ${p.outerM.toLocaleString('en')} m from where it was, `
        +`${drawSaid(p.radialDraw)}, `
        +keptSaid(kit,n)
        +'and gives it a new name and id; nothing else of the record is carried. A teaching transformation, not a privacy guarantee.'
        +(p.drawMoves?' Its drawing of the moves goes in the notes and the gallery: it shows where every point was.':''))+configure)
      +kit.section('Result',out!==undefined?row(kit,'Points moved',Number(out).toLocaleString('en'))+moved(kit,n)+keptResult(kit,n)+(canDrawMoves(kit,n)?DRAW_BUTTON:''):notRun);},
  wire:(n,kit,root)=>{
    root.querySelector('#donut-draw-moves')?.addEventListener('click',()=>{
      const node=nodeIn(kit,n);if(!node)return;const drawing=resultDrawing(kit,node);if(!drawing)return;
      openConfigDialog<Record<string,never>>({id:'donut-moves-dialog',widget:'Where the points were moved',step:node.params.label||'',draft:{},
        readOnly:true,wide:true,report:true,sections:()=>({settings:drawing}),wire:()=>{},apply:()=>{}},kit.esc);
    });
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=nodeIn(kit,n);if(!node)return;const p=node.params;
      const params=(d:DonutDraft)=>{const {heldWater:_,...rest}=p;
        return {...rest,innerM:Number(d.innerM),outerM:Number(d.outerM),seed:Number(d.seed),radialDraw:d.radialDraw,drawMoves:d.drawMoves,
          ...(d.heldWater?{}:{heldWater:false as const})};};
      const held=heldFor(kit,node);
      openConfigDialog<DonutDraft>({id:'donut-dialog',widget:'Move points in a donut',step:p.label||'',
        draft:{innerM:String(p.innerM),outerM:String(p.outerM),seed:String(p.seed),radialDraw:p.radialDraw??'distance',drawMoves:p.drawMoves===true,
          heldWater:p.heldWater!==false},
        sections:d=>({settings:field(kit,'donut-inner','Least distance moved (metres)',d.innerM,0,5000)
          +field(kit,'donut-outer','Most distance moved (metres)',d.outerM,1,5000)
          +`<div class="field"><label class="field-label" for="donut-draw">How the distance is drawn</label><select id="donut-draw">${
            (['distance','area'] as const).map(v=>`<option value="${v}"${d.radialDraw===v?' selected':''}>${DRAWS[v]}</option>`).join('')}</select></div>`
          +field(kit,'donut-seed','Seed',d.seed,0,4294967295,'The same seed moves the same points the same way, so a run can be repeated. Predictable, so not for real protection.')
          +`<div class="field"><label class="check"><input type="checkbox" id="donut-draw-in-notes"${d.drawMoves?' checked':''}> Put the drawing of the moves in the notes and the gallery</label>`
          +'<small>It shows where every point was. Leave it off for points that must stay private.</small></div>'
          +(held?`<div class="field"><label class="check"><input type="checkbox" id="donut-held-water"${d.heldWater?' checked':''}> Keep the points out of the lakes held for the study area</label>`
            +`<small>${kit.esc((()=>{const r=heldWaterRead(held.boundaryID,held.units);return r?heldWaterWords(r):'Read from the boundaries repository when the workflow runs.';})())}</small></div>`:'')
          +NOTEBOOKS,preview:donutPreview(kit,n,params(d)),
          ...refusal(()=>validatePrivacyNode({...node,params:params(d)}))}),
        wire:(r,d,redraw)=>{
          for(const [id,key] of [['donut-inner','innerM'],['donut-outer','outerM'],['donut-seed','seed']] as const)
            r.querySelector<HTMLInputElement>(`#${id}`)!.onchange=e=>{d[key]=(e.target as HTMLInputElement).value;redraw();};
          r.querySelector<HTMLSelectElement>('#donut-draw')!.onchange=e=>{d.radialDraw=(e.target as HTMLSelectElement).value==='area'?'area':'distance';redraw();};
          r.querySelector<HTMLInputElement>('#donut-draw-in-notes')!.onchange=e=>{d.drawMoves=(e.target as HTMLInputElement).checked;redraw();};
          r.querySelector<HTMLInputElement>('#donut-held-water')?.addEventListener('change',e=>{d.heldWater=(e.target as HTMLInputElement).checked;redraw();});
          showMeIn(r,kit.esc,()=>donutWalkthrough(Number(d.innerM),Number(d.outerM),Number(d.seed),d.radialDraw));},
        apply:d=>kit.change(w=>{const t=w.nodes.find(x=>x.id===n.id);if(t?.type==='donut_geomask'){Object.assign(t.params,params(d));if(!t.params.drawMoves)delete t.params.drawMoves;
          if(d.heldWater)delete t.params.heldWater;}}),
      },kit.esc);
    });
  },
};

interface HexDraft {resolution:string;minOccupancy:string}
export const h3Inspector:OwnInspector<'aggregate_points_to_h3_cell'>={
  markup:(n,kit)=>{const p=n.params,out=kept(kit,n);
    return kit.section('Label',kit.name('h3-label',p.label||'Aggregate points to H3 cells'))
      +kit.section('Inputs',kit.inputs(n,{points:'The points to count'}))
      +kit.section('Settings',sentence(kit,`Counts the points in each H3 cell at resolution ${p.resolution}, and leaves out any cell holding fewer than ${p.minOccupancy}. `
        +'It counts locations, not what they carry. A teaching transformation, not a privacy guarantee.')+configure)
      +kit.section('Result',out!==undefined?row(kit,'Cells kept',Number(out).toLocaleString('en')):notRun);},
  wire:(n,kit,root)=>{
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=nodeIn(kit,n);if(!node)return;const p=node.params;
      const params=(d:HexDraft)=>({...p,resolution:Number(d.resolution),minOccupancy:Number(d.minOccupancy)});
      openConfigDialog<HexDraft>({id:'h3-dialog',widget:'Aggregate points to H3 cells',step:p.label||'',
        draft:{resolution:String(p.resolution),minOccupancy:String(p.minOccupancy)},
        sections:d=>({settings:field(kit,'h3-resolution','H3 resolution (0 coarsest, 15 finest)',d.resolution,0,15,'Resolution 9 cells are about 0.1 km², resolution 7 about 5 km².')
          +field(kit,'h3-min','Fewest points a cell must hold to be shown',d.minOccupancy,2,100,'A cell with fewer is left out. Holding many points does not by itself make a cell safe to share.')
          +NOTEBOOKS,preview:hexPreview(kit,n,params(d)),
          ...refusal(()=>validatePrivacyNode({...node,params:params(d)}))}),
        wire:(r,d,redraw)=>{
          for(const [id,key] of [['h3-resolution','resolution'],['h3-min','minOccupancy']] as const)
            r.querySelector<HTMLInputElement>(`#${id}`)!.onchange=e=>{d[key]=(e.target as HTMLInputElement).value;redraw();};
          showMeIn(r,kit.esc,()=>h3Walkthrough(Number(d.resolution),Number(d.minOccupancy)));},
        apply:d=>kit.change(w=>{const t=w.nodes.find(x=>x.id===n.id);if(t?.type==='aggregate_points_to_h3_cell')Object.assign(t.params,params(d));}),
      },kit.esc);
    });
  },
};

export const GEOPRIVACY_INSPECTORS={donut_geomask:donutInspector,aggregate_points_to_h3_cell:h3Inspector} as const;
