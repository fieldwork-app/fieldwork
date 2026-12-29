import {isLinesPort} from './map-lines.js';
import {readClassValues} from './class-values.js';
import {wordsHint} from './figure-words.js';
/** MAP: ITS INSPECTOR AND ITS CONFIGURE DIALOG, out of app.ts (2026-11-19; the practitioner: "We can be opportunistic
 *  again with app.ts like we did with widgets"). The standard sections (experiment 186) are drawn here from the kit;
 *  the workflow is read through it and changed only through its `change`. The last run is read through `result`. */
import {outlineDrawing,AREA_BORDER_CHOICES} from './outline-style.js';
import type {Workflow,WorkflowNode,BasemapChoice} from './types.js';
import type {WorkflowRun,Output} from './results.js';
import type {InspectorKit} from './inspector-kit.js';
import {withoutLeftOutAreas,mapStudyAreas} from './map-output.js';
import {TYPES,nodeInputs,outputOf,portAccepts} from './core.js';
import {openConfigDialog} from './config-dialog.js';
import {errorMessage,required} from './guards.js';
import {mountCatchmentMap,mountDensityLayers,basemapOptions,BASEMAP_OPTIONS} from './catchment-map.js';
import {densityImage} from './raster-image.js';
import {rasterMapPlan} from './raster-map-plan.js';
import type {DrawnDensity,PanelScale} from './raster-panels.js';
import {basemapAvailable,basemapOf} from './basemaps.js';
import {FOCUS_LIMIT,boxAroundArea,insetBoxOf,type Box,type Corner} from './map-inset.js';
import {staticMapFrame} from './static-map.js';
import {polygonMapBounds} from './catchment-output.js';
import {isRasterPort} from './raster-panels.js';
import {isPolygonPort} from './polygon-layers.js';
import {isPointPort,MAX_POINT_LAYERS,LABEL_CEILING,layerOrigins} from './point-layers.js';
import {mapLayerList,membersOfPolygons,LAYER_LABEL_LIMIT} from './map-layer-list.js';
import {withMapShading,LAYER_SHAPES,resolveLayerSymbol,type LayerShape,FIGURE_PALETTE,MARK_RADIUS_MIN,MARK_RADIUS_MAX} from './presentation.js';
import {TILE_DEFAULT_MAX_ZOOM,TILE_MAX_ZOOMS,TILE_SOURCE,drawnBounds,importTiles} from './tile-extract.js';
import {DEFAULT_FIGURE_SECTIONS,figureSection,type FigureSection} from './notes.js';
import {partsTable} from './map-parts-table.js';
import {STORY_ICONS,STORY_ICON_WORDS,columnValues,iconForWord,legsInOrder,lineColumns,type StoryIcon,type StoryJourney} from './story-map.js';

/** What Map is given beyond the kit every widget has. */
export interface MapKit extends InspectorKit {
  /** The last run, to read; null before one. */
  result:()=>WorkflowRun|null;
  /** A change that is presentation only: the run stays current. */
  change:(edit:(w:Workflow)=>void,options?:{spatial?:boolean})=>void;
  /** Redraw the figures in Results. */
  renderResults:()=>void;
  /** Connect `from` to the map on `port`, as every step's input lists do. */
  connect:(w:Workflow,from:string,to:string,port:string)=>void;
  /** The categories an Apply ruleset step gives its points. */
  ruleCategories:(node:WorkflowNode)=>string[];
  /** The view on a Leaflet map as an inset's box, or why not. */
  insetBoxFrom:(map:import('leaflet').Map,shown:Output)=>[number,number,number,number]|string;
  /** How wide the workflow's places are, in km, for which basemaps are offered. */
  spanKm:()=>number|undefined;
  /** Where an output's figure goes in the write-up. */
  writeUpSelect:(n:WorkflowNode<'map_output'>)=>string;
  /** THE STORY MAP'S JOURNEY (experiment 253), while the project writes towards a story map: the lines this workflow's
   *  chapters draw in the last run, and the journey kept. Null otherwise. */
  story:()=>{lines:StoryLine[];journey?:StoryJourney;writable:boolean}|null;
  /** Keeps the journey with the project's story, and says so where it could not be kept. */
  writeJourney:(journey:StoryJourney|undefined)=>boolean;
}
type StoryLine={properties?:Record<string,unknown>|null;geometry?:{type:string;coordinates:unknown}|null};

let ctx:MapKit;
const esc=(value:unknown)=>ctx.esc(value);
const LAYER_COLOUR_NAMES=['blue','vermillion','bluish green','orange','reddish purple','sky blue'];
const layerDefaultColour=(index:number)=>FIGURE_PALETTE[index%FIGURE_PALETTE.length]!;
function getNode<K extends 'map_output'>(w:Workflow,id:string,type:K):WorkflowNode<K>{
  const node=required(w.nodes.find(n=>n.id===id));if(node.type!==type)throw new Error('Step type changed while editing');return node as WorkflowNode<K>;
}

/** WHICH ATTRIBUTE NAMES A PART, from what the last run drew. Interactive only: the static figure names
 *  no parts. */
function frameCaptionControl(n:WorkflowNode<'map_output'>):string{
  if(n.params.presentation!=='interactive')return '';
  const framed=ctx.result()?.outputs.find(o=>o.nodeId===n.id)?.polygons as {frames?:string[]}|undefined;
  if(!framed?.frames?.length)return '';
  return `<label class="field-label" for="map-frame-caption">What a frame is</label>`
    +`<input id="map-frame-caption" maxlength="60" value="${esc(n.params.frameCaption??'')}" placeholder="e.g. Birth cohort">`
    +`<p class="description">${framed.frames.length} frames, ${esc(framed.frames[0]!)} to ${esc(framed.frames.at(-1)!)}, shown as the data names them.</p>`;
}
function partLabelControl(n:WorkflowNode<'map_output'>):string{
  if(n.params.presentation!=='interactive')return '';
  const features=ctx.result()?.outputs.find(o=>o.nodeId===n.id)?.polygons?.features??[];
  const names=[...new Set(features.flatMap(f=>Object.keys((f as {properties?:object}).properties??{})))];
  if(!names.length)return '';
  return `<label class="field-label" for="map-part-label">Label parts with</label>`
    +`<select id="map-part-label"><option value="">The key they are joined on</option>`
    +names.map(name=>`<option value="${esc(name)}" ${n.params.partLabel===name?'selected':''}>${esc(name)}</option>`).join('')
    +`</select>`;
}
/** THE ONE-TIME IMPORT, on the interactive map only. The boundary is what the map draws, so it needs
 *  a run first. Experiment 163. */
function tileImportControls(p:WorkflowNode<'map_output'>['params']):string{
  if(p.presentation!=='interactive')return '';
  const held=p.tileExtract;
  return `<div data-tile-import><label class="field-label" for="map-tile-zoom">Import tiles up to zoom</label>
    <select id="map-tile-zoom">${TILE_MAX_ZOOMS.map(z=>`<option value="${z}" ${(held?.maxZoom??TILE_DEFAULT_MAX_ZOOM)===z?'selected':''}>${z}</option>`).join('')}</select>
    <button id="map-import-tiles" class="button">Import tiles</button>
    <p id="map-tile-status" class="description">${held?.digest
      ?`${held.tiles} tiles, ${(Number(held.bytes)/1048576).toFixed(1)} MB, from the OpenStreetMap build of ${esc(held.built||'an unstated date')}. The project keeps this description, not the tiles.`
      :'Fetches the tiles under this map once, while connected, and keeps them on this device.'}</p></div>`;
}
/** THE BASEMAP, its own group in Configure… (the practitioner, 2026-11-10: "This left side needs subsections"). */
function mapBasemapControls(n:WorkflowNode<'map_output'>){
  const p=n.params;
  return `<span class="inspector-section">Basemap</span>
    <label class="field-label" for="map-basemap">Basemap</label><select id="map-basemap">${basemapOptions(p.basemap,p.presentation==='interactive'?'interactive':'plot',ctx.spanKm())}</select>
    <p class="description">Layer 0, under everything the workflow produced. ${p.presentation==='interactive'
      ?'Choosing an online basemap sends the area viewed to its provider. An OpenStreetMap extract (PMTiles) is imported once below and kept on this device.'
      :'OpenStreetMap and OpenTopoMap are fetched once and drawn into the figure itself, with their credit; the area viewed is sent to the provider. Vector styles and PMTiles are offered on the interactive map.'}</p>
    ${tileImportControls(p)}`;
}
/** THE COUNTRY OUTLINE (0.216), where a study area carries one: drawn to suit the basemap and the presentation. The
 *  practitioner, 2026-12-05: "The choice selected by the user depends on basemap used, and whether map is static or
 *  interactive." */
function mapOutlineSection(n:WorkflowNode<'map_output'>){
  const drawn=ctx.result()?.outputs.find(o=>o.nodeId===n.id) as {contextOutline?:unknown}|undefined;
  const carried=drawn?.contextOutline||ctx.workflow().nodes.some(w=>w.type==='study_area'&&(w.params as {countryOutline?:unknown}).countryOutline);
  if(!carried)return '';
  const o=outlineDrawing(n.params.outlineStyle),s=n.params.outlineStyle??{};
  const select=(id:string,label:string,value:string,options:[string,string][])=>
    `<label class="field-label" for="${id}">${label}</label><select id="${id}">`
    +options.map(([v,w])=>`<option value="${v}"${v===value?' selected':''}>${w}</option>`).join('')+'</select>';
  return `<span class="inspector-section">Country outline</span>`
    +select('map-outline-line','Line',s.line??'dashed',[['dashed','Dashed'],['solid','Solid'],['dotted','Dotted']])
    +select('map-outline-width','Thickness',s.width??'thin',[['thin','Thin'],['medium','Medium'],['thick','Thick']])
    +`<label class="field-label" for="map-outline-colour">Colour</label><input id="map-outline-colour" type="color" value="${esc(o.colour)}">`
    +`<label><input id="map-outline-shade" type="checkbox"${s.shade?' checked':''}> Shade the country</label>`;
}
/** WHAT THE FIGURE SAYS: title, subtitle, key and note. */
function mapTextControls(n:WorkflowNode<'map_output'>){
  const p=n.params;
  return `<span class="inspector-section">Title, key and note</span>
    <label class="field-label" for="map-title">Map title</label><input id="map-title" maxlength="120" value="${esc(p.mapTitle||'')}" placeholder="Default: results tab name">
    <label class="field-label" for="map-subtitle">Subtitle / context</label><input id="map-subtitle" maxlength="280" value="${esc(p.mapSubtitle||'')}" placeholder="What this map shows, in your words">
    ${wordsHint(esc)}
    <label><input id="map-legend-toggle" type="checkbox" ${p.showLegend!==false?'checked':''}> Show map key</label>
    <label><input id="map-halo-toggle" type="checkbox" ${p.markHalo!==false?'checked':''}> Dark outline on point symbols</label>
    <label class="field-label" for="map-source-note">Source / method note</label><textarea spellcheck="true" id="map-source-note" maxlength="500" rows="3" placeholder="Default: No source · CRS84, and the method">${esc(p.mapSourceNote||'')}</textarea>
    ${partLabelControl(n)}
    ${frameCaptionControl(n)}
    `;
}
/** One bordered group per heading, so each label is read with the controls it belongs to. */
function groupSections(first:string,html:string):string{
  const parts=html.split('<span class="inspector-section">'),head=parts.shift()!;
  const box=(title:string,body:string)=>`<section class="config-group"><h3 class="config-group-title">${title}</h3>${body}</section>`;
  return (head.trim()?box(first,head):'')+parts.map(part=>{const end=part.indexOf('</span>');return box(part.slice(0,end),part.slice(end+7));}).join('');
}
/** MAP'S CONFIGURATION DIALOG (experiment 186): every setting of the figure on a draft, written by Apply. All of them are
 *  presentation, so Apply leaves the run current and redraws the figure; turning a reasoning map into a table or a chart
 *  changes the step itself, and is applied as an ordinary change. */
export function openMapConfig(nodeId:string){
  const node=getNode(ctx.workflow(),nodeId,'map_output');
  type Draft=WorkflowNode<'map_output'>['params']&{view?:'map'|'table'|'bars'};
  let note='';
  // THE JOURNEY, drafted beside the Map's own settings and kept with the project's story on Apply (experiment 253).
  const story=ctx.story();
  let journey:StoryJourney|undefined=story?.journey?structuredClone(story.journey):undefined;
  const journeyBefore=JSON.stringify(journey??null);
  // THE WAY OF TRAVELLING CHOSEN BEFORE THE ORDER IS KEPT TOO (PR #42's review): a journey needs both, and the one chosen
  // first was lost when the dialog drew again.
  let modeHeld=journey?.mode??'';
  openConfigDialog<Draft>({
    id:'map-config',spatialReference:true,widget:'Map',step:node.params.label||TYPES.map_output.title,draft:structuredClone(node.params),
    sections:draft=>({settings:mapSettings({...node,params:draft})+(story?groupSections('Story map',mapStorySection(story,journey,modeHeld)):''),
      // THE MAP ITSELF, AS IT WILL LOOK (the practitioner, 2026-11-10: "the Preview is empty. I think it's helpful to be
      // able to preview the map esp if updating mark size and viewing PM Tiles"). The last run, drawn with the draft.
      preview:ctx.result()?.outputs.some(o=>o.nodeId===nodeId)
        ?'<div id="map-config-preview" class="map-config-preview"></div><p class="muted">The last run, drawn with the settings above. Apply keeps them; nothing is run again.</p>'
        :'<p class="muted">Run the workflow to preview this map here. It is drawn in Results when the workflow runs.</p>',
      ...(note?{message:{tone:'warning' as const,text:note}}:{})}),
    wire:(root,draft,redraw)=>{
      const on=(selector:string,fn:(el:HTMLInputElement&HTMLSelectElement&HTMLTextAreaElement)=>void)=>
        root.querySelectorAll<HTMLInputElement&HTMLSelectElement&HTMLTextAreaElement>(selector).forEach(el=>el.addEventListener('change',()=>{note='';fn(el);redraw();}));
      disposePreview?.();disposePreview=undefined;
      const previewHost=root.querySelector<HTMLElement>('#map-config-preview');
      const drawn=ctx.result()?.outputs.find(o=>o.nodeId===nodeId);
      if(previewHost&&drawn){
        // The symbols re-resolved from the DRAFT, as renderMap re-resolves them from the live node.
        const layerSymbols=Object.fromEntries((drawn.pointLayers||[]).map((layer,index)=>
          [layer.sourceNodeId,resolveLayerSymbol(index,draft.layerSymbols?.[layer.sourceNodeId])]));
        const shown=withoutLeftOutAreas({...drawn,layerSymbols,markHalo:draft.markHalo!==false,outlineStyle:draft.outlineStyle,areaBorders:draft.areaBorders} as typeof drawn,draft.leftOutAreas);
        // THE RASTERS, as Results draws them on one map (2026-11-22, the practitioner: "On the Map configure dialog, the other
        // layers and raster do not show up"): the polygon map below drew the first area's outline and none of the cells.
        const panels=(shown as {rasterPanels?:DrawnDensity[]}).rasterPanels;
        if(panels?.length){
          const held=(shown as {panelScales?:PanelScale[]}).panelScales;
          const scales:PanelScale[]=held?.length?held:[{mode:'density',label:'people per km²',ramp:'YlOrRd',classes:'quantile',noun:'people',
            breaks:(shown as {densityBreaks?:number[]}).densityBreaks??[],layers:panels.map(p=>p.layer)}];
          // AS MANAGE LAYERS SETS IT: order, names, groups and what is shown.
          const plan=rasterMapPlan(shown,{...node,params:draft},ctx.workflow().edges,id=>ctx.workflow().nodes.find(n=>n.id===id)?.params.label);
          let cancelledRaster=false;
          const frame=requestAnimationFrame(()=>{if(cancelledRaster||!previewHost.isConnected)return;
            try{const dispose=mountDensityLayers(previewHost,plan.map(l=>l.kind==='raster'?{...l,image:densityImage(l.panel,scales[l.panel.scale]??scales[0]!)}:l),
              basemapOf(draft.basemap));disposePreview=()=>{cancelledRaster=true;dispose();};}
            catch(error){previewHost.textContent=`The preview could not be drawn: ${errorMessage(error)}`;}});
          disposePreview=()=>{cancelledRaster=true;cancelAnimationFrame(frame);};
        }else{
        // One frame later: Leaflet fits the map to its box, and the box has no size until the dialog has laid it out.
        let cancelled=false;
        const frame=requestAnimationFrame(()=>{if(cancelled||!previewHost.isConnected)return;
          try{const dispose=mountCatchmentMap(previewHost,shown.polygons?{...shown,polygons:previewPolygons(shown.polygons,draft)}:shown,shown.contextPoints,esc,
            basemapOf(draft.basemap),undefined,`preview-${nodeId}`,draft.tileExtract,draft.partLabel,draft.frameCaption,{svgOnly:true,onMap:m=>{previewMap=m;}});
            disposePreview=()=>{cancelled=true;previewMap=undefined;dispose();};}
          catch(error){previewHost.textContent=`The preview could not be drawn: ${errorMessage(error)}`;}});
        disposePreview=()=>{cancelled=true;cancelAnimationFrame(frame);};
        }
      }
      // THE INSET PICKED ON THE PREVIEW (Map's manual, History: the inset), for a map shown as a static figure, which cannot be zoomed.
      root.querySelector('[data-inset-from-preview]')?.addEventListener('click',()=>{
        const drawnNow=ctx.result()?.outputs.find(o=>o.nodeId===nodeId);
        if(!previewMap||!drawnNow?.boundary){note='Run the workflow to preview the map, then zoom the preview to the part.';redraw();return;}
        const picked=ctx.insetBoxFrom(previewMap,drawnNow);
        if(typeof picked==='string')note=picked;else{note='';draft.inset={...(draft.inset??{}),box:picked};}
        redraw();});
      // THE INSET CENTRED ON THE STUDY AREA (the practitioner, 2026-12-10: "The center of the inset can be the centroid of the
      // study area"): its centroid at the middle, the whole area inside. Any map with a study area, nothing to zoom.
      root.querySelector('[data-inset-from-area]')?.addEventListener('click',()=>{
        const drawnNow=ctx.result()?.outputs.find(o=>o.nodeId===nodeId),area=drawnNow?.boundary;
        if(!area||(area.type!=='Polygon'&&area.type!=='MultiPolygon')){note='Run the workflow with a study area connected to centre the inset on it.';redraw();return;}
        const picked=insetBoxOf(boxAroundArea(area as Parameters<typeof boxAroundArea>[0]),(polygonMapBounds(drawnNow)??staticMapFrame(drawnNow).bounds) as Box);
        if(typeof picked==='string')note=picked==='This view shows nearly the whole map. Zoom in to the part to enlarge.'
          ?'The study area is nearly the whole map, so an inset of it would repeat the map.':picked;
        else{note='';draft.inset={...(draft.inset??{}),box:picked};}
        redraw();});
      // THE INSET (Map's manual, History: the inset): its box is kept; which frame is large, the corner and the width are chosen here.
      // THE STORY MAP'S JOURNEY: the two columns, an icon for each way of travelling, a leg reversed.
      const journeyOf=():StoryJourney|undefined=>{
        const order=root.querySelector<HTMLSelectElement>('#story-order')?.value??'',mode=root.querySelector<HTMLSelectElement>('#story-mode')?.value??'';
        modeHeld=mode;
        if(!order)return undefined;
        return {order,mode,icons:journey?.mode===mode?journey.icons:{},...(journey?.order===order&&journey.reversed?.length?{reversed:journey.reversed}:{})};};
      on('#story-order',()=>{journey=journeyOf();});
      on('#story-mode',()=>{journey=journeyOf();});
      on('[data-story-icon-for]',el=>{if(!journey)return;journey={...journey,icons:{...journey.icons,[el.dataset.storyIconFor!]:el.value as StoryIcon}};});
      on('[data-story-reverse]',el=>{if(!journey)return;const leg=el.dataset.storyReverse!,now=new Set(journey.reversed??[]);
        if(el.checked)now.add(leg);else now.delete(leg);
        const {reversed:_,...rest}=journey;void _;journey=now.size?{...rest,reversed:[...now]}:rest;});
      on('[data-map-area]',el=>{const area=el.dataset.mapArea!,out=new Set(draft.leftOutAreas??[]);
        if(el.checked)out.delete(area);else out.add(area);
        const all=mapStudyAreas(ctx.workflow(),nodeId);
        if(all.length&&all.every(a=>out.has(a))){note='Keep at least one study area on the map.';out.delete(area);}
        if(out.size)draft.leftOutAreas=[...out];else delete draft.leftOutAreas;});
      on('#map-inset-arrange',el=>{if(!draft.inset)return;if(!el.value){delete draft.inset;return;}draft.inset={...draft.inset,arrange:el.value as 'inset'|'locator'};});
      on('#map-inset-corner',el=>{if(!draft.inset)return;const next={...draft.inset};if(el.value)next.corner=el.value as Corner;else delete next.corner;draft.inset=next;});
      on('#map-inset-size',el=>{if(!draft.inset)return;draft.inset={...draft.inset,size:el.value as 'third'|'half'};});
      // ARRANGE (Map's manual, History: panels): panels for every layer the last run drew, in that order, until some are left out.
      on('#map-arrange',el=>{
        if(!el.value){delete draft.arrangement;return;}
        const layers=drawnPolygonLayers(nodeId);
        draft.arrangement={grid:el.value as 'row'|'grid'|'column',panels:draft.arrangement?.panels?.length?draft.arrangement.panels:layers.map(layer=>({layer}))};});
      on('[data-panel-include]',el=>{if(!draft.arrangement)return;const layer=el.dataset.panelInclude!;
        const order=[...new Set([...drawnPolygonLayers(nodeId),...draft.arrangement.panels.map(p=>p.layer)])];
        const held=new Map(draft.arrangement.panels.map(p=>[p.layer,p]));
        if(el.checked)held.set(layer,held.get(layer)??{layer});else held.delete(layer);
        const panels=order.filter(l=>held.has(l)).map(l=>held.get(l)!);
        if(panels.length)draft.arrangement={...draft.arrangement,panels};else delete draft.arrangement;});
      on('[data-panel-title]',el=>{const panel=draft.arrangement?.panels.find(p=>p.layer===el.dataset.panelTitle);
        if(panel){const t=el.value.trim();if(t)panel.title=t;else delete panel.title;}});
      const shade=(key:'show'|'ramp'|'classes'|'relief',value:string)=>{const next={...(draft.rasterShading??{})} as Record<string,string>;
        if(value)next[key]=value;else delete next[key];
        if(Object.keys(next).length)draft.rasterShading=next as NonNullable<Draft['rasterShading']>;else delete draft.rasterShading;};
      on('#map-borders',el=>{const v=el.value;if(v==='very-thin'||v==='medium'||v==='thick')draft.areaBorders=v;else delete draft.areaBorders;});
      on('#polygon-ramp',el=>{const v=el.value;if(v==='YlOrRd'||v==='viridis'||v==='Blues')draft.polygonRamp=v;else delete draft.polygonRamp;});
      on('#polygon-classes',el=>{const v=el.value,held=draft.polygonClasses;
        if(v==='equal')draft.polygonClasses={by:'equal'};
        else if(v==='at')draft.polygonClasses={by:'at',at:held?.by==='at'?held.at:[]};
        else if(v==='diverging')draft.polygonClasses={by:'diverging',centre:held?.by==='diverging'?held.centre:0};
        else delete draft.polygonClasses;});
      on('#polygon-classes-at',el=>{draft.polygonClasses={by:'at',at:readClassValues(el.value)};});
      on('#polygon-centre',el=>{const v=Number(el.value);draft.polygonClasses={by:'diverging',centre:el.value.trim()&&Number.isFinite(v)?v:0};});
      on('#polygon-shading',el=>{const v=el.value;if(v==='each'||v==='plain')draft.shadeFeatures=v;else delete draft.shadeFeatures;});
      on('#line-arrows',el=>{const v=el.value;if(v==='all'||v==='none')draft.lineArrows=v;else delete draft.lineArrows;});
      on('#raster-show',el=>shade('show',el.value));on('#raster-ramp',el=>shade('ramp',el.value));on('#raster-classes',el=>shade('classes',el.value));on('#raster-relief',el=>shade('relief',el.value));
      on('#polygon-presentation',el=>{
        draft.presentation=el.value==='interactive'?'interactive':'plot';
        // A BASEMAP THE NEW PRESENTATION CANNOT DRAW is set to none, and the person told, as the Inspector did.
        const held=draft.basemap;
        if(held&&held!=='none'&&!basemapAvailable(held,draft.presentation)){
          const name=BASEMAP_OPTIONS.find(o=>o.value===held)?.label||held;draft.basemap='none';
          note=`${name} is drawn from vector tiles, which a static figure cannot bake in, so this map now has no basemap. `
            +'OpenStreetMap and OpenTopoMap are fetched once and drawn into the figure, and are offered here; the vector styles are offered on the interactive map.';}});
      on('#output-section',el=>{const chosen=el.value as FigureSection|'none';
        if(chosen===DEFAULT_FIGURE_SECTIONS.map_output)delete draft.section;else draft.section=chosen;});
      const perSource=(key:'pinClassField'|'labelField',source:string,value:string)=>{
        const held={...(draft[key]||{})};if(value)held[source]=value;else delete held[source];
        if(Object.keys(held).length)draft[key]=held;else delete draft[key];};
      on('[data-pin-class]',el=>perSource('pinClassField',el.dataset.pinClass!,el.value));
      on('[data-mark-label]',el=>perSource('labelField',el.dataset.markLabel!,el.value));
      const perLink=(source:string,key:'column'|'matches',value:string)=>{
        const held={...(draft.linkField||{})},entry={column:held[source]?.column??'',matches:held[source]?.matches??'',[key]:value};
        // No column, no lines: the entry goes, whatever "found by" held.
        if(entry.column)held[source]=entry;else delete held[source];
        if(Object.keys(held).length)draft.linkField=held;else delete draft.linkField;};
      on('[data-link-column]',el=>perLink(el.dataset.linkColumn!,'column',el.value));
      on('[data-link-matches]',el=>perLink(el.dataset.linkMatches!,'matches',el.value));
      on('[data-layer-mark]',el=>{const source=el.dataset.layerMark!,mark=el.value as LayerShape|'';
        const held={...(draft.layerSymbols||{})};
        // An empty choice REMOVES the entry: a mark somebody chose and one the layer's position gave it differ.
        if(mark)held[source]={...held[source],mark};else delete held[source];draft.layerSymbols=held;});
      on('[data-layer-colour]',el=>{const source=el.dataset.layerColour!,held={...(draft.layerSymbols||{})};
        // Default REMOVES the choice, as for the mark: a colour chosen and one the layer's position gave differ.
        if(el.value)held[source]={...held[source],colour:el.value};
        else if(held[source]){const {colour:_dropped,...rest}=held[source]!;held[source]=rest;}
        draft.layerSymbols=held;});
      // SIZE OR COLOUR, one at a time: a coloured layer draws every mark one size, so choosing one clears the other.
      on('[data-layer-size-by]',el=>{const source=el.dataset.layerSizeBy!,held={...(draft.layerSymbols||{})};
        if(el.value){const {colourBy:_c,...rest}=held[source]??{};held[source]={...rest,sizeBy:el.value};
          const other=root.querySelector<HTMLSelectElement>(`[data-layer-colour-by="${CSS.escape(source)}"]`);if(other)other.value='';}
        else if(held[source]){const {sizeBy:_dropped,...rest}=held[source]!;held[source]=rest;}
        draft.layerSymbols=held;});
      on('[data-layer-colour-by]',el=>{const source=el.dataset.layerColourBy!,held={...(draft.layerSymbols||{})};
        if(el.value){const {sizeBy:_s,...rest}=held[source]??{};held[source]={...rest,colourBy:el.value};
          const other=root.querySelector<HTMLSelectElement>(`[data-layer-size-by="${CSS.escape(source)}"]`);if(other)other.value='';}
        else if(held[source]){const {colourBy:_dropped,...rest}=held[source]!;held[source]=rest;}
        draft.layerSymbols=held;});
      on('[data-layer-size]',el=>{const source=el.dataset.layerSize!;
        draft.layerSymbols={...(draft.layerSymbols||{}),[source]:{...draft.layerSymbols?.[source],size:Number(el.value)}};});
      for(const [selector,key] of [['#map-title','mapTitle'],['#map-subtitle','mapSubtitle'],['#map-source-note','mapSourceNote']] as const)
        on(selector,el=>{draft[key]=el.value.trim();});
      on('#map-legend-toggle',el=>{draft.showLegend=el.checked;});
      on('#map-halo-toggle',el=>{draft.markHalo=el.checked;});
      on('#map-outline-line',el=>{draft.outlineStyle={...draft.outlineStyle,line:el.value as 'dashed'};});
      on('#map-outline-width',el=>{draft.outlineStyle={...draft.outlineStyle,width:el.value as 'thin'};});
      on('#map-outline-colour',el=>{draft.outlineStyle={...draft.outlineStyle,colour:el.value};});
      on('#map-outline-shade',el=>{draft.outlineStyle={...draft.outlineStyle,shade:el.checked};});
      on('#map-basemap',el=>{draft.basemap=el.value as BasemapChoice;});
      on('#map-frame-caption',el=>{const v=el.value.trim();if(v)draft.frameCaption=v;else delete draft.frameCaption;});
      on('#map-part-label',el=>{if(el.value)draft.partLabel=el.value;else delete draft.partLabel;});
      // PMTILES, IN CONFIGURE (the practitioner, 2026-11-10: "the PM tiles download is on the Inspector panel. Shouldn't
      // this be on the Configure dialog?"). The tiles are kept on this device as they arrive; what the step holds is
      // their description, which reaches the step on Apply, with the basemap set to them.
      root.querySelector<HTMLButtonElement>('#map-import-tiles')?.addEventListener('click',async()=>{
        const button=root.querySelector<HTMLButtonElement>('#map-import-tiles')!,say=root.querySelector('#map-tile-status')!;
        const drawn=drawnBounds(ctx.result()?.outputs.find(o=>o.nodeId===nodeId));
        if(!drawn){say.textContent='Run the workflow first: the boundary is what this map draws, and nothing has been drawn yet.';return;}
        const pad=(low:number,high:number)=>high-low<0.02?[(low+high)/2-0.01,(low+high)/2+0.01]:[low,high];
        // An extent across 180° (west greater than east, gis-8) is wide by construction and is not padded.
        const [west,east]=drawn[0]>drawn[2]?[drawn[0],drawn[2]]:pad(drawn[0],drawn[2]),[south,north]=pad(drawn[1],drawn[3]);
        say.textContent='Reading the archive\u2026';button.disabled=true;
        try{
          const spec=await importTiles({source:TILE_SOURCE,bounds:[west!,south!,east!,north!],minZoom:0,
            maxZoom:Number(root.querySelector<HTMLSelectElement>('#map-tile-zoom')!.value)},
            (done,total)=>{say.textContent=`Importing tiles: ${done} of ${total}`;});
          draft.tileExtract=spec;draft.basemap='tile-extract';
          note=`${spec.tiles} tiles imported and kept on this device. Apply to use them as this map's basemap.`;redraw();
        }catch(error){button.disabled=false;say.textContent=`The tiles could not be imported: ${error instanceof Error?error.message:'unknown error'}.`;}
      });
    },
    beforeRedraw:()=>{disposePreview?.();disposePreview=undefined;},
    apply:draft=>{
      if(story?.writable&&JSON.stringify(journey??null)!==journeyBefore)ctx.writeJourney(journey);
      const {view,...params}=draft;
      if(view&&view!=='map'){ctx.change(w=>{const index=w.nodes.findIndex(x=>x.id===nodeId);
        w.nodes[index]={...w.nodes[index]!,type:'output',params:{label:params.label,view}} as never;});return;}
      // THE LAYERS AS THE STEP HOLDS THEM NOW: Manage layers… owns them, and may have been applied from inside this dialog
      // after its draft was taken. Written from the draft, a layer switched off there came back on (found 2026-12-24, cfg-2).
      ctx.change(w=>{const held=getNode(w,nodeId,'map_output').params;
        const {layers:_layers,layerGroups:_groups,...rest}=params;void _layers;void _groups;
        getNode(w,nodeId,'map_output').params={...rest,...(held.layers?{layers:held.layers}:{}),...(held.layerGroups?{layerGroups:held.layerGroups}:{})};},{spatial:false});
      ctx.renderResults();
    },
  },esc);
}
let disposePreview:(()=>void)|undefined;let previewMap:import('leaflet').Map|undefined;
/** THE STORY MAP, IN THE MAP'S CONFIGURE… (experiment 253; the practitioner, 2026-12-10: "The configuration for the story
 *  map is not in the map configuration dialog", and "what is c1, c2, etc?"). Each leg by its own name, with its order,
 *  how it was travelled, its icon and the way it plays. */
function mapStorySection(story:NonNullable<ReturnType<MapKit['story']>>,journey:StoryJourney|undefined,modeHeld=''):string{
  const {lines}=story,columns=lineColumns(lines),dis=story.writable?'':' disabled';
  if(!columns.length)return `<p class="muted">The chapters in this workflow draw no lines, so the story map plays no journey. `
    +`A step that measures distances, marked as a chapter, draws them.</p>`;
  const options=(chosen:string|undefined)=>`<option value="">Choose a column</option>`
    +columns.map(c=>`<option value="${esc(c)}"${c===chosen?' selected':''}>${esc(c)}</option>`).join('');
  const iconOf=(mode:string):StoryIcon=>journey?.icons[mode]??iconForWord(mode);
  const legs=journey?legsInOrder(lines,journey):[];
  return `<p>The chapters in this workflow draw ${lines.length} line${lines.length===1?'':'s'}. Each is a leg of the journey: `
    +`choose the column that puts the legs in order and the one that says how each was travelled.</p>`
    +`<div class="field"><label class="field-label" for="story-order">Order of the legs</label><select id="story-order"${dis}>${options(journey?.order)}</select></div>`
    +`<div class="field"><label class="field-label" for="story-mode">How each leg was travelled</label><select id="story-mode"${dis}>${options(journey?.mode??modeHeld)}</select></div>`
    +(journey?.mode?`<p class="muted">An icon for each way of travelling, guessed from its word until you choose.</p>`
      +columnValues(lines,journey.mode).map(v=>`<label class="story-icon-choice"><span>${esc(v)}</span><select data-story-icon-for="${esc(v)}"${dis}>`
        +STORY_ICONS.map(i=>`<option value="${i}"${i===iconOf(v)?' selected':''}>${esc(STORY_ICON_WORDS[i])}</option>`).join('')+`</select></label>`).join(''):'')
    +(legs.length?`<table class="story-legs-table" data-story-legs><caption class="muted">The legs, in the order they play. Reverse plays a leg from its end.</caption>`
      +`<thead><tr><th scope="col">Leg</th><th scope="col">Order</th><th scope="col">Travelled by</th><th scope="col">Icon</th><th scope="col">Plays</th></tr></thead><tbody>`
      +legs.map(l=>{const back=!!journey?.reversed?.includes(l.order);
        return `<tr data-story-leg-row="${esc(l.order)}"><th scope="row">${esc(l.name||l.order)}</th><td>${esc(l.order)}</td><td>${esc(l.mode||'—')}</td>`
          +`<td>${esc(STORY_ICON_WORDS[iconOf(l.mode)])}</td><td><label><input type="checkbox" data-story-reverse="${esc(l.order)}"${back?' checked':''}${dis}> `
          +`Reverse</label> <span class="muted">${back?'end to start':'start to end'}</span></td></tr>`;}).join('')+`</tbody></table>`
      :journey?'<p class="muted">No line has a value in the order column, so no leg plays.</p>':'')
    +(story.writable?'':'<p class="muted">This project is shown, not changed, on this device.</p>');
}
/** ARRANGE: ONE MAP, OR PANELS SIDE BY SIDE (Map's manual, History: panels). The practitioner, 2026-11-13: "We should have the capability
 *  to arrange the maps in the Configure dialog." The panels are the polygon layers the last run drew, by name. */
const drawnPolygonLayers=(nodeId:string):string[]=>{
  const out=ctx.result()?.outputs.find(o=>o.nodeId===nodeId);
  // AND THE RASTERS, each a panel of grid cells (Map's manual, History: panels).
  const rasters=((out as {rasterPanels?:{layer:string}[]}|undefined)?.rasterPanels??[]).map(p=>p.layer);
  return [...new Set([...rasters,...(out?.polygons?.features??[]).map(f=>f.layerName).filter((x):x is string=>!!x)])];
};
/** AN INSET (Map's manual, History: the inset): picked on the interactive map in Results; here, which frame is large, where it goes, how big. */
function mapInsetSection(n:WorkflowNode<'map_output'>):string{
  const i=n.params.inset;
  const pick=`<div class="inspector-actions"><button class="button small" type="button" data-inset-from-area>Centre the inset on the study area</button>`
    +`<button class="button small" type="button" data-inset-from-preview>Use the preview\u2019s view as the inset</button></div>`;
  if(!i)return `<span class="inspector-section">Inset</span><p class="muted">No inset. Centre one on the study area, or zoom the preview below, or the interactive `
    +`map in Results, to the part to enlarge, and use that view as the inset.</p>`+pick;
  const opt=(v:string,label:string,at:string)=>`<option value="${v}" ${v===at?'selected':''}>${label}</option>`;
  return `<span class="inspector-section">Inset</span>`
    +`<div class="field"><label class="field-label" for="map-inset-arrange">Show</label><select id="map-inset-arrange">`
    +opt('inset','Focus inset: the part enlarged in a circle, on the whole map',i.arrange??'inset')
    +opt('locator','Overview inset: the whole map small in a square, on the part',i.arrange??'inset')
    +opt('','No inset',i.arrange??'inset')+`</select></div>`
    +`<div class="field"><label class="field-label" for="map-inset-corner">Where it goes</label><select id="map-inset-corner">`
    +opt('','Where it covers nothing the map shows',i.corner??'')+opt('ne','Top right',i.corner??'')+opt('nw','Top left',i.corner??'')
    +opt('se','Bottom right',i.corner??'')+opt('sw','Bottom left',i.corner??'')+`</select>`
    +`<p class="muted">An inset never covers the boundary, the marks or the north arrow. A corner you choose is used where it is clear; otherwise the inset goes to the nearest clear place, or below the map.</p></div>`
    +`<div class="field"><label class="field-label" for="map-inset-size">Its size</label><select id="map-inset-size">`
    +opt('third','A third of the figure\u2019s width',i.size??'third')+opt('half','Half the figure\u2019s width',i.size??'third')+`</select>`
    // SAID, NOT DONE SILENTLY: the limit that can hold a circle under the size chosen.
    +((i.arrange??'inset')==='inset'?`<p class="muted">A focus circle is never more than ${Math.round(FOCUS_LIMIT*100)}% of the map\u2019s shorter side, so on a wide or short map it may be drawn smaller than chosen.</p>`:'')
    +`</div>`+pick;
}
/** RASTER PANELS, SHOWN AS CHOSEN (2026-11-17; the practitioner: "I can't seem to find how Map output enables rendering of pop
 *  density as YlOrRd hues"). Each left at its first option, the rasters' stated units decide. */
/** WHETHER EACH POLYGON GETS ITS OWN HUE (2026-11-23). Offered only where polygon layers are wired, as the point
 *  symbols are: a control for a layer that does not exist is a setting nobody can check against the picture. The
 *  practitioner, of four provinces drawn in four colours under one mine pin: *"polygons can be data bearing but the
 *  polygon can be just context for the points."* Shading by a value is not this control's business and is never
 *  suppressed by it, so a table joined to the study area is drawn as the data it is. */
function mapPolygonSection(n:WorkflowNode<'map_output'>):string{
  if(!ctx.workflow().edges.some(e=>e.to===n.id&&isPolygonPort(e.port)))return '';
  const held=n.params.shadeFeatures??'';
  return '<span class="inspector-section">Polygons</span>'
    +'<div class="field"><label class="field-label" for="polygon-shading">A colour for each polygon</label>'
    +'<select id="polygon-shading">'
    +([['','Where no points or lines are drawn over them'],['each','Always'],['plain','Never']] as [string,string][])
      .map(([v,t])=>`<option value="${v}" ${held===v?'selected':''}>${t}</option>`).join('')
    +'</select><small>A colour each says these are different things, which is what a reader needs where the polygons '
    +'are the subject. Where points or lines are drawn over them the polygons are the ground those stand on or cross, '
    +'and they are '
    +'drawn in one wash, named in the layer list and in their popups. A layer carrying a value keeps its classes either way.</small></div>'
    // THE COLOURS A VALUE IS SHADED IN (2026-12-09): the practitioner, on the Brazil example's ground temperature, *"does
    // not offer options for color hue for example YlOrRd"*. The rasters' two, with YlGnBu kept as the default.
    +'<div class="field"><label class="field-label" for="polygon-ramp">Colours for a value</label><select id="polygon-ramp">'
    // BLUES (2026-12-10), for water and depth. Left at the first, a layer that asks for its own colours keeps them.
    +([['','Yellow to blue (YlGnBu), or the layer\u2019s own'],['YlOrRd','Yellow to red (YlOrRd)'],['viridis','Viridis'],['Blues','Blues']] as [string,string][])
      .map(([v,t])=>`<option value="${v}" ${(n.params.polygonRamp??'')===v?'selected':''}>${t}</option>`).join('')
    +'</select></div>'+polygonClassesField(n);
}
/** THE POLYGONS AS THE DRAFT WOULD SHADE THEM (0.231): its colours and classes, so the preview changes as they do. Classes
 *  come only from the Map, so the draft's are the layer's; colours a layer asks for itself are kept where none is chosen. */
function previewPolygons(polygons:import('./catchments.js').Polygons,draft:WorkflowNode<'map_output'>['params']):import('./catchments.js').Polygons{
  // THE DEFAULT PUT BACK IS THE DEFAULT SHOWN (PR #59's re-review, 2026-12-15): the colours chosen on the last run stayed.
  return withMapShading(polygons,draft);
}
/** HOW A VALUE IS CLASSED (0.231 items 2 and 4, experiment 256): quantiles, as before; equal steps; at values given, such
 *  as WHO's 10% line; or diverging at a value, for a change either side of 0. */
function polygonClassesField(n:WorkflowNode<'map_output'>):string{
  const c=n.params.polygonClasses,by=c?.by??'';
  const say=(v:number)=>v.toLocaleString('en',{maximumFractionDigits:6,useGrouping:false});
  return '<div class="field"><label class="field-label" for="polygon-classes">Classes for a value</label><select id="polygon-classes">'
    +([['','Quantiles: about as many areas in each'],['equal','Equal steps from lowest to highest'],['at','At values I give'],
      ['diverging','Diverging at a value: blue below, red above (RdBu, colour-blind safe)']] as [string,string][])
      .map(([v,t])=>`<option value="${v}" ${by===v?'selected':''}>${t}</option>`).join('')+'</select>'
    +(c?.by==='at'?'<label class="field-label" for="polygon-classes-at">At</label>'
      +`<input id="polygon-classes-at" type="text" inputmode="decimal" value="${c.at.map(say).join(', ')}" placeholder="10, or 5, 10">`
      +`<small>${c.at.length?'A value at one is in the class above it.':'Give one value or more, separated by commas: 1,000 is one value. Until then the classes are quantiles.'}</small>`:'')
    +(c?.by==='diverging'?'<label class="field-label" for="polygon-centre">Centre</label>'
      +`<input id="polygon-centre" type="number" step="any" value="${say(c.centre)}">`
      +'<small>The neutral class holds it. The colours replace those chosen above.</small>':'')
    +'</div>';
}
/** THE BOUNDARIES (2026-12-08): the study area's outline and the borders between polygons, one thickness for both, on
 *  every map that draws either. The practitioner: *"Yes do that"*, to the choice reaching maps with no polygon layer. */
function mapBoundariesSection(n:WorkflowNode<'map_output'>):string{
  if(!ctx.workflow().edges.some(e=>e.to===n.id&&(e.port==='area'||isPolygonPort(e.port))))return '';
  return '<span class="inspector-section">Boundaries</span>'
    +'<div class="field"><label class="field-label" for="map-borders">Line thickness</label>'
    +'<select id="map-borders">'
    +AREA_BORDER_CHOICES.map(([v,t])=>`<option value="${v}" ${(n.params.areaBorders??'thin')===v?'selected':''}>${t}</option>`).join('')
    +'</select><small>For the study area and the borders between polygons. Very thin lets a small area, such as a small '
    +'country on a world map, show its colour.</small></div>';
}
/** WHETHER THE LINES SHOW WHICH WAY THEY RUN (2026-11-24; the practitioner: *"include an option to mark the
 *  direction by placing an arrow head on the line"*). Offered only where a line layer is wired, as the polygon and
 *  point controls are. Off by default: a flow is defined by its direction, a border and a river reach are not, and
 *  the same renderer draws both. */
function mapLinesSection(n:WorkflowNode<'map_output'>):string{
  if(!ctx.workflow().edges.some(e=>e.to===n.id&&isLinesPort(e.port)))return '';
  return '<span class="inspector-section">Lines</span>'
    +'<div class="field"><label class="field-label" for="line-arrows">An arrowhead showing which way each line runs</label>'
    +'<select id="line-arrows">'
    +([['','Where the lines were drawn by hand'],['all','Always'],['none','Never']] as [string,string][])
      .map(([v,t])=>`<option value="${v}" ${(n.params.lineArrows??'')===v?'selected':''}>${t}</option>`).join('')
    +'</select><small>A line runs in the direction it was clicked or read, so a flow from A to B is not the same '
    +'line as one from B to A, and the Line layer step reverses one drawn the wrong way round. A line you drew has '
    +'the direction you chose by clicking, so it is marked; the order of positions in a published track or a '
    +'computed border is an artefact of the file, and asserting a direction there would claim something nobody '
    +'decided.</small></div>';
}
function mapRasterSection(n:WorkflowNode<'map_output'>):string{
  if(!ctx.workflow().edges.some(e=>e.to===n.id&&isRasterPort(e.port)))return '';
  const r=n.params.rasterShading??{};
  const select=(id:string,label:string,options:[string,string][],held:string|undefined)=>`<div class="field"><label class="field-label" for="${id}">${label}</label>`
    +`<select id="${id}">${options.map(([v,t])=>`<option value="${v}" ${(held??'')===v?'selected':''}>${t}</option>`).join('')}</select></div>`;
  return `<span class="inspector-section">Rasters</span>`
    +select('raster-show','Each cell shows',[['','From the raster\u2019s unit: a count per km², or the value'],['per-km2','A count, per km²'],['cell-value','The cell\u2019s value']],r.show)
    +select('raster-ramp','Colours',[['','From what is shown: yellow to red for a count, viridis for a value'],['YlOrRd','Yellow to red (YlOrRd)'],['viridis','Viridis']],r.ramp)
    +select('raster-classes','Classes',[['','Quantiles: about as many cells in each'],['equal','Equal steps from lowest to highest']],r.classes==='equal'?'equal':'')
    // RELIEF FOR ONE RASTER (2026-12-10): heights drawn as hillshade. Panels and rasters on one map are not shaded.
    +(ctx.workflow().edges.filter(e=>e.to===n.id&&isRasterPort(e.port)).length===1
      ?select('raster-relief','Relief',[['','None: colours alone'],['under','Hillshade under the colours'],['hillshade','Hillshade alone, in grey']],r.relief)
        +`<p class="muted">Hillshade reads the cells as heights in metres, lit from the north-west.</p>`:'')
    +`<p class="muted">Rasters in the same unit share one scale and one key, on one map or in panels.</p>`;
}
/** EACH STUDY AREA, a checkbox: unchecked, it is left out of the map (2026-11-22). */
function mapStudyAreasSection(n:WorkflowNode<'map_output'>):string{
  const areas=mapStudyAreas(ctx.workflow(),n.id);if(areas.length<2)return '';
  const out=new Set(n.params.leftOutAreas??[]);
  return `<span class="inspector-section">Study areas</span><div class="map-study-areas" data-map-study-areas>`
    +areas.map(a=>`<label><input type="checkbox" data-map-area="${esc(a)}" ${out.has(a)?'':'checked'}> ${esc(a)}</label>`).join('')
    +`</div><p class="muted">Unchecked, a study area is left out of this map, the figure and the write-up; its layer keeps it.</p>`;
}
function mapArrangeSection(n:WorkflowNode<'map_output'>):string{
  const names=drawnPolygonLayers(n.id),a=n.params.arrangement;
  const layers=[...new Set([...names,...(a?.panels??[]).map(p=>p.layer)])];
  if(layers.length<2&&!a)return `<span class="inspector-section">Arrange</span><p class="muted">One map. Connect two or more polygon `
    +`layers or rasters and run the workflow to put them in panels side by side, on one scale.</p>`;
  const grid=a?.grid??'';
  return `<span class="inspector-section">Arrange</span><div class="field"><label class="field-label" for="map-arrange">Arrange</label>`
    +`<select id="map-arrange"><option value="" ${grid===''?'selected':''}>One map, the layers over each other</option>`
    +`<option value="row" ${grid==='row'?'selected':''}>Panels in one row</option>`
    +`<option value="grid" ${grid==='grid'?'selected':''}>Panels two by two</option>`
    +`<option value="column" ${grid==='column'?'selected':''}>Panels in one column</option></select></div>`
    +(!a&&ctx.workflow().edges.filter(e=>e.to===n.id&&isRasterPort(e.port)).length>1
      ?`<p class="muted">The rasters are drawn over one frame, in the order of the inputs; where two overlap, the later is drawn on top, and the map says how many cells.</p>`:'')
    +(a?`<p class="muted">One panel per layer, every panel on one scale and one key. A panel shows its layer only.</p>`
      +`<div class="map-panels" data-map-panels>`+layers.map((layer,i)=>{const panel=a.panels.find(p=>p.layer===layer);
        return `<div class="map-panel-row"><label><input type="checkbox" data-panel-include="${esc(layer)}" ${panel?'checked':''}> ${esc(layer)}</label>`
          +`<input type="text" maxlength="120" aria-label="Title of the panel for ${esc(layer)}" data-panel-title="${esc(layer)}" value="${esc(panel?.title??'')}" placeholder="${esc(layer)}" ${panel?'':'disabled'}>`
          +(names.includes(layer)?'':' <span class="muted">not drawn in the last run</span>')+`</div>`;void i;}).join('')+`</div>`:'');
}
/** MAP'S SETTINGS, for its configuration dialog (experiments 186): the presentation, where its figure goes in the
 *  write-up, each point layer's class, mark name and symbol, and the standalone figure. Built from a draft, so the same
 *  markup serves the dialog's every redraw and nothing reaches the step before Apply. */
function mapSettings(n:WorkflowNode<'map_output'>):string{return groupSections('Presentation',mapSettingsFlat(n));}
function mapSettingsFlat(n:WorkflowNode<'map_output'>):string{
  return ''
    +`<div class="field"><label class="field-label" for="polygon-presentation">Presentation</label><select id="polygon-presentation"><option value="plot" ${n.params.presentation!=='interactive'?'selected':''}>Static plot (SVG)</option><option value="interactive" ${n.params.presentation==='interactive'?'selected':''}>Interactive map</option></select></div>`
    +ctx.writeUpSelect(n)
    // Shown when decisions are wired, as before: a reasoning result reads as a map, a table or
      // a chart, and this switches which. It used to be gated on the map being in decisions MODE.
      // A SYMBOL PER LAYER, chosen or left to the default. The practitioner, 2026-10-20: "So each
      // potential point layer in the map gets a configurable/selectable symbol." Only the point
      // layers actually wired are offered, because a control for a layer that does not exist is
      // a setting nobody can check against the picture.
      +mapBasemapControls(n)+mapOutlineSection(n)+mapBoundariesSection(n)+mapStudyAreasSection(n)+mapArrangeSection(n)+mapPolygonSection(n)+mapLinesSection(n)+mapRasterSection(n)+(n.params.arrangement?'':mapInsetSection(n))+`<span class="inspector-section">Layers</span>`
      +`<p class="muted">Order, name and group the layers.</p>`
      +`<button class="button" data-manage-layers="${esc(n.id)}">Manage layers</button>`
      +(()=>{
        // THE LAYERS THE MAP DREW, not the nodes plugged into it. Reported 2026-11-23, three symptoms with one
        // cause: the mark radius sliders were crossed, the slider for a clipped layer changed nothing, and the Pin
        // class picker offered nothing for it. Every control here was keyed by `edge.from` -- the node WIRED to the
        // map -- while the drawing keys its symbols by the identity the data carries, which a clip passes through
        // from the input behind it. The two disagree exactly when a step sits in between, so a slider wrote
        // `layerSymbols[clip-id]` that nothing read, and the defaults each list resolved BY POSITION landed on
        // different layers. The records a pin class is chosen from are the origin's too, which is why a clipped
        // layer offered none: a clip stores no records, and the input behind it holds them all.
        //
        // This is the third surface to keep its own notion of what a layer is (the stack and the classes were the
        // first two, the same morning). Layers come from the run; the edges are the fallback for a map that has
        // not run, where there is nothing drawn to read.
        const drawnLayers=ctx.result()?.outputs.find(o=>o.nodeId===n.id)?.pointLayers;
        const sources=(drawnLayers?.length
          ?drawnLayers.map(layer=>({id:layer.sourceNodeId,label:layer.label,
            node:ctx.workflow().nodes.find(x=>x.id===layer.sourceNodeId)}))
          :ctx.workflow().edges.filter(edge=>edge.to===n.id&&isPointPort(edge.port))
            .map(edge=>ctx.workflow().nodes.find(node=>node.id===edge.from))
            .filter(Boolean).map(node=>({id:node!.id,label:node!.params.label||TYPES[node!.type].title,node:node!}))
        ) as {id:string;label:string;node?:WorkflowNode}[];
        if(!sources.length)return '';
        // THE PIN CLASS, per layer. The practitioner, 2026-10-29: *"I should be able to name pins
        // to classes ... So the pins get classified when they get onto the map."* The attribute is
        // nominated, never guessed from a property name -- the same rule the polygon layer's
        // naming property follows -- so the offer is the keys the records actually carry.
        const classPicker=sources.map(source=>{
          // A RULES STEP stores no points: it hands on the points it read, with what its rules concluded. Both are offered,
          // so a map can be coloured by a rule's category (2026-11-08, the rules worked example's clinics).
          const held=source.node;
          const read=held?.type==='apply_ruleset'
            ?ctx.workflow().nodes.find(m=>m.id===ctx.workflow().edges.find(e=>e.to===held.id)?.from):held;
          const records=(read?.params as {data?:{features?:{properties?:Record<string,unknown>}[]}}|undefined)
            ?.data?.features??[];
          // WHAT THE STEP GAVE OUT AT THE LAST RUN, where it computes its points (experiment 192): Find health facilities
          // from a list keeps a register in its params, and the facilities it matched carry other columns.
          const ran=ctx.result()?.pointColumns?.[source.id]?.map(c=>c.attribute)??[];
          const kept=ran.length&&!['point_input','places','centers'].includes(held?.type??'')?[]:records.flatMap(f=>Object.keys(f.properties??{}));
          const keys=[...new Set([...kept,...ran,...(held?ctx.ruleCategories(held):[])])]
            .filter(key=>!['name','capturedAt'].includes(key)).sort();
          if(!keys.length)return '';
          const chosen=n.params.pinClassField?.[source.id]||'';
          return `<div class="field"><label class="field-label" for="pin-class-${esc(source.id)}">`
            +`Pin class for ${esc(source.label)}</label>`
            +`<select id="pin-class-${esc(source.id)}" data-pin-class="${esc(source.id)}">`
            +`<option value="">Not classed \u00b7 one mark for the layer</option>`
            +keys.map(key=>`<option value="${esc(key)}" ${chosen===key?'selected':''}>`
              +`${esc(key)}</option>`).join('')
            +`</select></div>`;
        }).join('');
        // WHICH PROPERTY NAMES EACH MARK. Offered per layer beside the pin class, because it is
        // the same kind of decision: a property the practitioner nominates, never one inferred
        // from being called `name`. A layer with more drawn marks than the ceiling says so here
        // rather than being silently left unnamed on the figure.
        const labelPicker=sources.map(source=>{
          const records=(source.node?.params as {data?:{features?:{properties?:Record<string,unknown>}[]}}|undefined)?.data?.features||[];
          const keys=[...new Set(records.flatMap(f=>Object.keys(f.properties??{})))].sort();
          if(!keys.length)return '';
          const chosen=n.params.labelField?.[source.id]||'';
          const over=records.length>LABEL_CEILING;
          return `<div class="field"><label class="field-label" for="mark-label-${esc(source.id)}">`
            +`Name each mark of ${esc(source.label)}</label>`
            +`<select id="mark-label-${esc(source.id)}" data-mark-label="${esc(source.id)}">`
            +`<option value="">Not named \u00b7 the key says which layer</option>`
            +keys.map(key=>`<option value="${esc(key)}" ${chosen===key?'selected':''}>`
              +`${esc(key)}</option>`).join('')
            +`</select>`
            +(over?`<p class="muted">${records.length.toLocaleString()} records, over the `
              +`${LABEL_CEILING} a figure can name legibly \u2014 this layer is drawn unnamed `
              +`whatever is chosen here.</p>`:'')
            +`</div>`;
        }).join('');
        const named=labelPicker
          ?`<span class="inspector-section">Mark names</span>`
            +`<p class="muted">The property that prints beside each mark on the figure. Nominated `
            +`rather than guessed, and left off by default: a key naming the layer is enough for `
            +`most maps, and a handful of named marks is what a publication figure wants.</p>`
            +labelPicker
          :'';
        const classed=classPicker
          ?`<span class="inspector-section">Pin class</span>`
            +`<p class="muted">What each record IS, drawn with a mark of its own and named in the `
            +`key. A layer is where records came from; a class is what they are.</p>`+classPicker
          :'';

        // A LINE TO THE RECORD EACH ONE NAMES (experiment 200, step 4): two columns per layer, both nominated. The
        // first holds the named record's id; the second is the column that id is found in. Neither is guessed.
        const linkPicker=sources.map(source=>{
          const records=(source.node?.params as {data?:{features?:{properties?:Record<string,unknown>}[]}}|undefined)?.data?.features||[];
          const ran=ctx.result()?.pointColumns?.[source.id]?.map(c=>c.attribute)??[];
          const keys=[...new Set([...records.flatMap(f=>Object.keys(f.properties??{})),...ran])].sort();
          if(!keys.length)return '';
          const held=n.params.linkField?.[source.id],name=esc(source.label);
          const select=(id:string,data:string,value:string,none:string)=>`<select id="${id}-${esc(source.id)}" ${data}="${esc(source.id)}">`
            +`<option value="">${none}</option>`+keys.map(key=>`<option value="${esc(key)}" ${value===key?'selected':''}>${esc(key)}</option>`).join('')+`</select>`;
          return `<div class="field"><label class="field-label" for="link-column-${esc(source.id)}">Line to the record named in, for ${name}</label>`
            +select('link-column','data-link-column',held?.column||'','No lines')
            +`<label class="field-label" for="link-matches-${esc(source.id)}">Found by</label>`
            +select('link-matches','data-link-matches',held?.matches||'','Choose the column holding each record’s id')
            +(held?.column&&!held.matches?`<p class="muted">Choose the column the ids in ${esc(held.column)} are found in. Until then, Run says so.</p>`:'')
            +`</div>`;
        }).join('');
        const linked=linkPicker
          ?`<span class="inspector-section">Lines between records</span>`
            +``+linkPicker
          :'';
        const chosen=n.params.layerSymbols||{};
        return classed+named+linked+`<span class="inspector-section">Layer symbols</span>`

          +sources.map((source,index)=>{
            const held=chosen[source.id],resolved=resolveLayerSymbol(index,held);
            // THE COLOUR (the practitioner, 2026-11-11: cases on a black-and-white sheet "should be colored differently").
            // A colour held that is not one of the six, set by an example, stays offered as it is rather than lost.
            const held_colour=held?.colour,named=FIGURE_PALETTE.findIndex(c=>c.toLowerCase()===held_colour?.toLowerCase());
            const colourName=(c:string)=>{const i=FIGURE_PALETTE.findIndex(x=>x.toLowerCase()===c.toLowerCase());return i<0?c:LAYER_COLOUR_NAMES[i]!;};
            return `<div class="field"><span class="field-label">${esc(source.label)}</span>`
              +`<label class="field-label" for="layer-colour-${esc(source.id)}">Colour</label>`
              +`<select id="layer-colour-${esc(source.id)}" data-layer-colour="${esc(source.id)}">`
              +`<option value="">Default \u00b7 ${esc(colourName(layerDefaultColour(index)))}</option>`
              +FIGURE_PALETTE.map((c,i)=>`<option value="${c}" ${named===i?'selected':''}>${LAYER_COLOUR_NAMES[i]}</option>`).join('')
              +(held_colour&&named<0?`<option value="${esc(held_colour)}" selected>as set, ${esc(held_colour)}</option>`:'')
              +`</select>`
              +`<label class="field-label" for="layer-mark-${esc(source.id)}">Mark</label>`
              +`<select id="layer-mark-${esc(source.id)}" data-layer-mark="${esc(source.id)}">`
              +`<option value="">Default \u00b7 ${esc(resolved.shape)}</option>`
              +LAYER_SHAPES.map(shape=>`<option value="${shape}" ${held?.mark===shape?'selected':''}>${shape}</option>`).join('')
              +`</select>`
              // SIZE BESIDE THE MARK IT SIZES. Density is a property of the data: eight pumps
              // across a borough want a mark a reader can find, and 250 addresses in four streets
              // want one small enough to leave gaps between them. One default cannot serve both,
              // and this figure holds both.
              +`<label class="field-label" for="layer-size-${esc(source.id)}">Mark radius</label>`
              +`<input id="layer-size-${esc(source.id)}" data-layer-size="${esc(source.id)}" type="range"`
              +` min="${MARK_RADIUS_MIN}" max="${MARK_RADIUS_MAX}" step="0.5" value="${resolved.size}">`
              +`<small>${resolved.size} units${held?.size===undefined?' (default)':''}. Smaller separates dense points; larger finds sparse ones.</small>`
              // PROPORTIONAL SYMBOLS (experiment 210): an attribute that is a number on most of the layer's records may set
              // each mark's area. Offered only where the layer's records are held here, as Point data's are.
              +(()=>{
                // A LAYER MADE AT RUN TIME, as Point data from a table is, has its records in the map's last run, not in its
                // step (2026-11-12, MERS's hospitals sized by their cases).
                const held_features=(source.node?.params as {data?:{features?:{properties?:Record<string,unknown>}[]}}|undefined)?.data?.features??[];
                const features=held_features.length?held_features
                  :((ctx.result()?.outputs.find(o=>o.nodeId===n.id) as {rows?:{sourceNodeId?:string|null;attributes?:Record<string,unknown>}[]}|undefined)?.rows??[])
                    .filter(r=>r.sourceNodeId===source.id).map(r=>({properties:r.attributes}));
                const keys=[...new Set(features.flatMap(f=>Object.keys(f.properties??{})))]
                  .filter(k=>features.filter(f=>Number.isFinite(Number(f.properties?.[k]))&&f.properties?.[k]!==''&&f.properties?.[k]!==null).length>=features.length*0.9&&!/^(id|fid|lat|lon|lng|latitude|longitude|x|y)$/i.test(k));
                if(!keys.length)return '';
                return `<label class="field-label" for="layer-size-by-${esc(source.id)}">Size by</label>`
                  +`<select id="layer-size-by-${esc(source.id)}" data-layer-size-by="${esc(source.id)}"><option value="">Same size for every mark</option>`
                  +keys.map(k=>`<option value="${esc(k)}" ${held?.sizeBy===k?'selected':''}>${esc(k)}, the area of each mark in proportion</option>`).join('')
                  +`</select><small>The largest value takes three times the radius above; a mark's area is its share of that.</small>`
                  +`<label class="field-label" for="layer-colour-by-${esc(source.id)}">Colour by</label>`
                  +`<select id="layer-colour-by-${esc(source.id)}" data-layer-colour-by="${esc(source.id)}"><option value="">One colour for every mark</option>`
                  +keys.map(k=>`<option value="${esc(k)}" ${held?.colourBy===k?'selected':''}>${esc(k)}, in five classes from light to dark</option>`).join('')
                  +`</select><small>Every mark one size, so none hides another; the key gives each class's range. Replaces Size by.</small>`;
              })()
              +`</div>`;
          }).join('');
      })()
    +mapTextControls(n);
}
/** THE INSPECTOR'S ONE SENTENCE for Map (experiment 186). */
function mapSentence(n:WorkflowNode<'map_output'>):string{
  const layers=ctx.workflow().edges.filter(e=>e.to===n.id).map(e=>ctx.workflow().nodes.find(x=>x.id===e.from)).filter(Boolean)
    .map(x=>x!.params.label||TYPES[x!.type].title);
  const classed=Object.keys(n.params.pinClassField??{}).length;
  const drawn=ctx.result()?.outputs.find(o=>o.nodeId===n.id)?.polygons;
  const tabled=drawn&&!n.params.arrangement?partsTable(drawn.features as never):null;
  return layers.length
    ?`Draws ${layers.join(', ')} as ${n.params.presentation==='interactive'?'an interactive map':'a static figure'}`
      +`${basemapOf(n.params.basemap)!=='none'?`, over ${BASEMAP_OPTIONS.find(o=>o.value===basemapOf(n.params.basemap))?.label??basemapOf(n.params.basemap)}`:''}`
      +`${classed?`, ${classed} layer${classed===1?'':'s'} classed`:''}`
      +`${Object.entries(n.params.linkField??{}).map(([,l])=>`, with a line to each record named in ${l.column}`).join('')}`
      +`${tabled?`, with a table of the ${tabled.rows.length.toLocaleString('en')} places' attributes under it in Results`:''}; in the write-up under ${figureSection(n.params,n.type)}.`
    :'Draws what it is given: connect a layer under Inputs.';
}

/** MAP'S STANDARD INSPECTOR (experiment 186). */
export const mapInspector={
  markup(n:WorkflowNode<'map_output'>,kit:MapKit):string{
    ctx=kit;
    // THE STANDARD INSPECTOR (experiment 186): the name, which is the Results tab's; the layers it is given, as its own
    // input lists; one sentence and Configure…, where its symbols, classes, presentation and figure are set; and what the
    // last run drew. A map was touched for Sierra Leone (0.65.0): touched widgets move to the standard, always.
    const wiredPorts=nodeInputs(n).filter(([port])=>ctx.workflow().edges.some(e=>e.to===n.id&&e.port===port));
    let content='';
    let inputs=`<span class="inspector-section">Layers</span>`
      +`<p class="description">Connect what you want drawn. ${wiredPorts.length?`${wiredPorts.length} layer source${wiredPorts.length===1?'':'s'} connected; the map draws what it is given, ground first.`:'Nothing is connected yet, so this map has nothing to draw.'}</p>`
      // One picker per layer the map draws, and one more to add another -- rather than a control
      // for every port the contract declares. The practitioner's direction, 2026-10-15.
      +nodeInputs(n).map(([port,type])=>{
        if(!ctx.workflow().edges.some(e=>e.to===n.id&&e.port===port))return '';
        const sources=ctx.workflow().nodes.filter(x=>x.id!==n.id&&outputOf(x)===type);
        // NAMED AS THE CANVAS NAMES THEM (2026-11-13): "polygons_2" was shown as it is stored.
        const several=(kind:string)=>nodeInputs(n).filter(([p])=>new RegExp(`^${kind}(_\\d+)?$`).test(p)).length>1;
        const number=port.includes('_')?port.split('_')[1]:'1';
        const named=port==='area'?'Study area':port==='ground'?'Ground (map image)':/^raster/.test(port)?(several('raster')?`Raster ${number}`:'Raster'):port==='network'?'Street network'
          :port==='context'?'Context points':/^polygons/.test(port)?(several('polygons')?`Areas ${number}`:'Areas')
          :/^points/.test(port)?(several('points')?`Points ${number}`:'Points'):port;
        return `<div class="field"><label class="field-label" for="map-${port}">${esc(named)}</label>`
          +`<select id="map-${port}" data-map-port="${port}"><option value="">Not connected</option>`
          +sources.map(x=>`<option value="${esc(x.id)}" ${ctx.workflow().edges.some(e=>e.to===n.id&&e.port===port&&e.from===x.id)?'selected':''}>${esc(x.params.label||TYPES[x.type].title)}</option>`).join('')
          +`</select></div>`;
      }).join('')
      +(()=>{
        // The configurable one. It lists every result on the canvas this map could draw, whatever
        // type it is, and binds to the right port when chosen -- the Inspector half of the one
        // port on the node.
        const ports=nodeInputs(n).map(([,type])=>type);
        const candidates=ctx.workflow().nodes.filter(x=>x.id!==n.id&&ports.some(type=>portAccepts(type,outputOf(x))));
        if(!candidates.length)return '';
        return `<div class="field"><label class="field-label" for="map-add-layer">Add a layer</label>`
          +`<select id="map-add-layer"><option value="">Choose a result to draw…</option>`
          +candidates.map(x=>`<option value="${esc(x.id)}">${esc(x.params.label||TYPES[x.type].title)} · ${esc(String(outputOf(x)))}</option>`).join('')
          +`</select><small>Any result this map can draw. The layer is connected to the port its type belongs to; a second point layer gets a slot of its own.</small></div>`;
      })();
    inputs+=`<div class="inspector-actions"><button id="add-point-input" class="button small" ${(n.params.pointInputCount??1)>=MAX_POINT_LAYERS?'disabled':''}>＋ Add point input</button><button id="remove-point-input" class="button small" ${(n.params.pointInputCount??1)<=1?'disabled':''}>Remove last input</button></div><p class="muted">One study boundary, and up to ${MAX_POINT_LAYERS} point layers. Each added port needs a source.</p>`;
    content+=ctx.section('Label',ctx.name('map-label',n.params.label));
    content+=ctx.section('Inputs','<div data-own-inputs></div>'+inputs
      +`<div class="inspector-actions"><button class="button" data-manage-layers="${esc(n.id)}">Manage layers\u2026</button></div>`);
    content+=ctx.section('Settings',`<p class="standard-sentence">${esc(mapSentence(n))}</p>`
      +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure\u2026</button></div>');
    const drawn=ctx.result()?.outputs.find(o=>o.nodeId===n.id);
    const why=ctx.result()?.unfinished?.find(u=>u.nodeId===n.id)?.message;
    content+=ctx.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why?`The last run could not compute this step: ${why}`
      :drawn?`Drawn in Results, under "${n.params.label||'Map'}".`:'Not run yet.')}</p>`);
    return content;
  },
  wire(n:WorkflowNode<'map_output'>,kit:MapKit,root:ParentNode):void{
    ctx=kit;
    root.querySelector('#configure-step')?.addEventListener('click',()=>{ctx=kit;openMapConfig(n.id);});
    root.querySelector<HTMLSelectElement>('#map-add-layer')?.addEventListener('change',e=>{
      const chosen=(e.currentTarget as HTMLSelectElement).value;
      if(chosen)ctx.change(w=>ctx.connect(w,chosen,n.id,'layer'));
    });
  },
};

/** MANAGE LAYERS…, IN THE STANDARD DIALOG (cfg-2, 0.237; in app.ts until then). Ports receive; layers are displayed, and
 *  they do not correspond one to one: everything the map can draw is listed, bottom of the stack first, to order, group
 *  and switch off without disconnecting. Each change was written to the step the moment it was made; the practitioner,
 *  2026-12-24: "Full move so behaviors are consistent". Now the layers and groups are a draft until Apply, which writes
 *  them as one change, presentation only, as Map's own Configure does. A layer's name is not edited here (the
 *  practitioner, 2026-10-29): it is changed where it comes from. */
type LayerDraft={layers:NonNullable<WorkflowNode<'map_output'>['params']['layers']>;layerGroups:NonNullable<WorkflowNode<'map_output'>['params']['layerGroups']>};
const KIND_WORD:Record<string,string>={AreaLayer:'study area',PointsLayer:'points',
  PolygonsLayer:'polygons',RasterLayer:'raster',NetworkLayer:'street network',LinesLayer:'lines',BasemapLayer:'basemap'};
export function openLayerManager(nodeId:string):void{
  const node=getNode(ctx.workflow(),nodeId,'map_output'),esc=ctx.esc;
  let note='';
  const listOf=(d:LayerDraft)=>{const w=ctx.workflow(),out=ctx.result()?.outputs.find(o=>o.nodeId===nodeId);
    const drafted={...node,params:{...node.params,layers:d.layers,layerGroups:d.layerGroups}} as WorkflowNode<'map_output'>;
    return mapLayerList(drafted,w.edges,id=>w.nodes.find(n=>n.id===id)?.params.label,
      out?.polygons?[{port:'polygons',members:membersOfPolygons(out.polygons)}]:[],layerOrigins(out?.pointLayers));};
  const rowsOf=(d:LayerDraft)=>{const list=listOf(d);
    const rows=list.length?list.map((layer,index)=>
      `<div class="layer-row" role="listitem" data-layer-row="${esc(layer.id)}">`
      +`<span class="layer-row-move">`
      +`<button type="button" class="icon-button" id="layer-move-${esc(layer.id)}-up" data-layer-move="${esc(layer.id)}" data-direction="up" aria-label="Draw ${esc(layer.label)} lower" ${index===0?'disabled':''}>↑</button>`
      +`<button type="button" class="icon-button" id="layer-move-${esc(layer.id)}-down" data-layer-move="${esc(layer.id)}" data-direction="down" aria-label="Draw ${esc(layer.label)} higher" ${index===list.length-1?'disabled':''}>↓</button>`
      +`</span>`
      +`<label class="layer-row-visible"><input type="checkbox" id="layer-visible-${esc(layer.id)}" data-layer-visible="${esc(layer.id)}" ${layer.drawn?'checked':''}><span class="visually-hidden">Draw ${esc(layer.label)}</span></label>`
      +`<span class="layer-row-label" data-layer-label="${esc(layer.id)}">${esc(layer.label)}</span>`
      +`<select class="layer-row-group" id="layer-group-${esc(layer.id)}" data-layer-group="${esc(layer.id)}" aria-label="Group for ${esc(layer.label)}">`
        +`<option value="">No group</option>`
        +d.layerGroups.map(group=>`<option value="${esc(group.id)}" ${layer.group?.id===group.id?'selected':''}>${esc(group.label)}</option>`).join('')
        +`</select>`
      +`<span class="muted layer-row-kind">${esc(KIND_WORD[layer.kind]||layer.kind)}${layer.parts?` · ${layer.parts.toLocaleString('en-US')}${layer.origin==='within'?' parts':''}`:''}<br><span class="layer-row-origin">${layer.origin==='within'?'named by the data':'named by the widget'}</span></span>`
      +`</div>`).join('')
      :'<p class="muted">Nothing is connected to this map yet, so it has no layers to manage.</p>';
    // WHAT IS REFUSED IS SAID HERE, and it is never a combination of kinds.
    const drawn=list.filter(l=>l.drawn);
    const said=note||(!list.length?'Connect a study area, points, polygons, lines, a raster or a street network.'
      :!drawn.length?'Every layer is switched off, so this map has nothing to draw. Switch one back on.'
      :`Drawn bottom to top: ${drawn.map(l=>l.label).join(' → ')}.`+(drawn.length<list.length?` ${list.length-drawn.length} switched off, still connected.`:''));
    return `<div id="layer-dialog-rows" role="list">${rows}</div><p class="notice" id="layer-dialog-note">${esc(said)}</p>`;};
  const edit=(d:LayerDraft,id:string,patch:{group?:string;drawn?:boolean})=>{
    const next:Record<string,unknown>={...d.layers[id],...patch};
    // A setting that says nothing is removed rather than stored empty, so a layer cleared behaves as one never touched.
    if(typeof next.group==='string'&&!next.group.trim())delete next.group;
    if(next.drawn===true)delete next.drawn;
    if(Object.keys(next).length)d.layers[id]=next as LayerDraft['layers'][string];else delete d.layers[id];};
  openConfigDialog<LayerDraft>({id:'layer-dialog',widget:'Manage layers',step:node.params.label||TYPES.map_output.title,
    draft:{layers:structuredClone(node.params.layers??{}),layerGroups:structuredClone(node.params.layerGroups??[])},
    sections:d=>({settings:'<p class="description">Ports receive; layers are displayed, and they do not correspond one to one. Everything this map can draw is listed here, bottom of the stack first. Order them, group the ones that belong together, and switch one off without disconnecting it. A layer is named by the widget or the data it came from: rename it there.</p>'
      +rowsOf(d),
      act:{heading:'Groups and defaults',body:'<div class="inspector-actions layer-group-declare"><input id="layer-group-name" maxlength="60" placeholder="Name a group of layers" aria-label="Name a group of layers">'
        +'<button type="button" id="layer-dialog-declare" class="button">Declare group</button>'
        +'<button type="button" id="layer-dialog-reset" class="button">Reset to defaults</button></div>'}}),
    wire:(root,d,redraw)=>{
      root.querySelector('#layer-dialog-rows')?.addEventListener('change',event=>{
        const target=event.target as HTMLInputElement,id=target.getAttribute('data-layer-visible');note='';
        if(id){edit(d,id,{drawn:target.checked});redraw();return;}
        const grouped=target.getAttribute('data-layer-group');
        if(grouped){edit(d,grouped,{group:target.value});redraw();}});
      root.querySelectorAll<HTMLButtonElement>('[data-layer-move]').forEach(button=>button.onclick=()=>{
        const id=button.dataset.layerMove!,up=button.dataset.direction==='up',list=listOf(d);
        const at=list.findIndex(l=>l.id===id),swap=up?at-1:at+1;
        if(at<0||swap<0||swap>=list.length)return;
        // THE WHOLE STACK IS WRITTEN, not the two that moved: a position is relative.
        const next=[...list];[next[at],next[swap]]=[next[swap]!,next[at]!];
        next.forEach((layer,index)=>{d.layers[layer.id]={...d.layers[layer.id],index};});note='';redraw();});
      const name=root.querySelector<HTMLInputElement>('#layer-group-name')!;
      root.querySelector<HTMLButtonElement>('#layer-dialog-declare')!.onclick=()=>{
        // DECLARED FIRST, JOINED AFTER: a group exists with a name and a position before any layer is in it.
        const label=name.value.trim();
        if(!label){note='A group needs a name before layers can be added to it.';redraw();name.focus();return;}
        d.layerGroups=[...d.layerGroups,{id:`group-${Date.now().toString(36)}-${d.layerGroups.length}`,label:label.slice(0,LAYER_LABEL_LIMIT),index:d.layerGroups.length}];
        note='';redraw();};
      root.querySelector<HTMLButtonElement>('#layer-dialog-reset')!.onclick=()=>{d.layers={};d.layerGroups=[];note='';redraw();};
    },
    apply:d=>{ctx.change(w=>{const p=getNode(w,nodeId,'map_output').params;
      if(Object.keys(d.layers).length)p.layers=d.layers;else delete p.layers;
      if(d.layerGroups.length)p.layerGroups=d.layerGroups;else delete p.layerGroups;},{spatial:false});
      ctx.renderResults();},
  },ctx.esc);
}
