import {metresEast,metresNorth,nearbyMetres} from './earth.js';
import {drawableGrid} from './raster-drawable.js';
import {MAX_IMAGE_SIDE} from './raster-panels.js';
import {cellSizeSaid} from './raster-crs.js';
import type {WorkflowNode,AreaParams,Boundary,BoundaryProvenance,Position} from './types.js';
import {SPATIAL_REFERENCE,openConfigDialog} from './config-dialog.js';
import {element} from './dom.js';
import {errorMessage} from './guards.js';
import {escapeProse as esc} from './prose.js';
import type {SiblingArea} from './project.js';
type DrawnParams=Extract<AreaParams,{source:'drawn'}>;
type DrawTool='pan'|'bbox'|'polygon'|'circle';
import L from 'leaflet';
import {guardCanvasRedraw} from './leaflet-canvas-guard.js';
guardCanvasRedraw(L);
import 'leaflet/dist/leaflet.css';
/** MapLibre's stylesheet, linked eagerly even though its renderer loads on demand.
 *
 *  esbuild emits the CSS of a DYNAMIC import as a chunk stylesheet -- build/chunks/maplibre-gl-*.css
 *  -- under a content-hashed name that nothing links: index.html loads four stylesheets and that is
 *  not one of them. Leaflet's CSS works only because it rides in this module's bundle, which IS
 *  linked. Without it .maplibregl-canvas-container stays position:static and an OpenFreeMap
 *  basemap draws NOTHING while its status line reads "online" -- found by screenshotting both
 *  basemaps on 2026-10-17: OpenStreetMap returned 228,590 bytes of detail, Liberty 24,041 bytes of
 *  flat colour.
 *
 *  83 KB, against the renderer's 1,035,119. Linking the small half eagerly is what makes the
 *  on-demand half work at all, and a hashed chunk href resolved by hand would break on the next
 *  content change. */
import 'maplibre-gl/dist/maplibre-gl.css';
import {bboxPolygon,validateDrawnGeometry,validatePublishedGeometry,isAsPublished,geometryBounds,studyAreaN3,boundaryFingerprint,geometryByReference} from './study-area.js';
import type {RasterGrid} from './raster.js';
import {clipRaster,rasterOverhang,overhangSentence} from './raster.js';
import {rasterImage} from './raster-ui.js';
import type {RasterClipOptions,RasterMaskMethod} from './raster-mask.js';
import {dimensionedBox,circleAround} from './area-buffer.js';
import {countriesMarkup,wireCountries,type CountriesDraft} from './area-countries-ui.js';
import {countriesOfArea} from './area-countries.js';
import {countryName,countryOfArea} from './boundary-source.js';
import {levelName} from './figure-words.js';

/** A text preview a browser can lay out.
 *
 *  A published jurisdiction is megabytes of text: North Kivu pretty-prints to about 1 MB of
 *  GeoJSON and 370 kB of N3, and this dialog put BOTH into the DOM on every refresh. The
 *  assignment is fast -- 3 ms measured -- and the LAYOUT is not: the dialog kept resizing, the
 *  Apply button kept moving, and it could not be pressed for about seven seconds after a boundary
 *  landed. Measured 2026-10-20, which is what the practitioner reported as a hang.
 *
 *  So the panel shows the head of it and says what it is not showing. The whole thing is on the
 *  node, in the export and in the N3 tab; this is a preview and now says so. */
/** How many vertex handles this dialog will build.
 *
 *  Measured 2026-10-20: each is a Leaflet marker, a div and a set of listeners, and a published
 *  jurisdiction carries thousands -- North Kivu 16,548 -- which freezes the interface for seconds
 *  in Chromium and kills the page in WebKit. Four hundred is comfortably more than anybody draws
 *  by hand and far below where the cost shows. */
const HANDLE_LIMIT=400;
/** What `newStudyArea()` names an area nobody has named. */
const DEFAULT_AREA_LABEL='My study area';
const PREVIEW_LINES=60,PREVIEW_LINE_CHARS=400;
/** A PREVIEW CUT BY CHARACTERS AS WELL AS LINES (2026-11-20). WKT is written on a few very long lines, so sixty lines
 *  of DR Congo's 26 provinces were 4,319,834 characters, and laying them out held the dialog for two seconds. */
function preview(text:string,what:string):string{
  const out:string[]=[];let at=0,cut=false;
  while(at<text.length&&out.length<PREVIEW_LINES){
    const end=text.indexOf('\n',at),stop=end<0?text.length:end,line=text.slice(at,Math.min(stop,at+PREVIEW_LINE_CHARS));
    if(stop-at>PREVIEW_LINE_CHARS){out.push(line+' \u2026');cut=true;}else out.push(line);
    at=end<0?text.length:end+1;
  }
  if(!cut&&at>=text.length)return text;
  return out.join('\n')+`\n\u2026 ${what} continue, ${(text.length/1e6).toFixed(1)} MB in all. `
    +'The whole of it is kept on the widget and in every export.';
}
/** The rings of a Polygon or a MultiPolygon, as parts. */
const partsOf=(g:Boundary):Position[][][]=>g.type==='MultiPolygon'?g.coordinates as Position[][][]:[g.coordinates as Position[][]];
/** A few vertices of the shape, pretty-printed, and how many there are, without pretty-printing all of it. */
function geometryPreview(g:Boundary):string{
  const parts=partsOf(g);
  const vertices=parts.reduce((n,rings)=>n+rings.reduce((m,r)=>m+r.length-1,0),0);
  if(vertices<=40)return JSON.stringify(g,null,2);
  const first=parts[0]![0]!.slice(0,12);
  const head={type:g.type,coordinates:g.type==='MultiPolygon'?[[first]]:[first]};
  return JSON.stringify(head,null,2).split('\n').slice(0,-3).join('\n')
    +`\n      \u2026 the first 12 of ${vertices.toLocaleString('en')} vertices in ${parts.length.toLocaleString('en')} part${parts.length===1?'':'s'}, `
    +`${(JSON.stringify(g).length/1e6).toFixed(1)} MB in all. The whole of it is kept on the widget and in every export.`;
}
/** Parts, vertices and interior rings, counted for a Polygon and a MultiPolygon alike. Until 2026-11-20 a MultiPolygon's
 *  parts were counted as interior rings and its vertices as none: DR Congo's provinces read "0 vertices · 39 interior
 *  rings". */
function shapeCounts(g:Boundary):{parts:number;vertices:number;holes:number}{
  const parts=partsOf(g);
  return {parts:parts.length,vertices:parts.reduce((n,rings)=>n+rings.reduce((m,r)=>m+r.length-1,0),0),
    holes:parts.reduce((n,rings)=>n+rings.length-1,0)};
}
/** WHAT A STUDY AREA STATES BESIDE ITS SHAPE: the countries it lies in and what its units are called. Set in this dialog
 *  since 2026-12-04 (the practitioner: one Configure… on Study area); a clip boundary has neither. */
export interface AreaStated {countries:string[]; unitName?:string}
/** THE EDITOR'S BODY: the map and its tools beside the draft (moved out of index.html with cfg-2, 0.237). */
const AREA_BODY=`<div class="area-editor-layout"><section class="area-map-column">
      <div class="area-tools" aria-label="Drawing tools"><button class="button small" data-draw="pan" aria-pressed="true">Move map</button><button id="draw-bbox" class="button small" data-draw="bbox" aria-pressed="false">▭ Bounding box</button><button id="draw-polygon" class="button small" data-draw="polygon" aria-pressed="false">⬡ Polygon</button><button type="button" class="button small" data-draw="circle" aria-pressed="false">◍ Point and radius</button><label id="area-radius-control" class="area-radius" hidden>Radius <input id="area-radius" type="range" min="250" max="20000" step="250" value="5000"><output id="area-radius-value">5,000 m</output></label><button id="area-finish" class="button small" disabled>Finish polygon</button><button id="area-undo-point" class="button small" disabled>Undo point</button><button id="area-clear" class="button small">Clear draft</button></div>
      <div id="area-map" aria-label="Online map for selecting a study area"></div>
      <div class="area-map-footer"><label><input id="area-online" type="checkbox" checked> Online basemap</label><span id="area-tile-status" role="status"></span><button id="area-fit" class="text-button">Fit selection</button></div>
      <p id="area-feedback" class="area-feedback" role="status"></p>
    </section><aside class="area-draft">
      <p id="area-summary" class="muted">No area selected</p>
      <details id="area-boundary-source"><summary>Use an administrative boundary</summary>
      <p class="muted">Boundaries from geoBoundaries, chosen by name. The level is checked before anything is downloaded, so you can see how large it is first. Licence and year come from the source and differ by country and level.</p>
      <div class="area-bounds"><label>Country<input id="area-iso" list="area-iso-options" placeholder="Start typing a country" autocomplete="off"></label><datalist id="area-iso-options"></datalist><label>Level<select id="area-adm"><option>ADM0</option><option>ADM1</option><option selected>ADM2</option><option>ADM3</option><option>ADM4</option><option>ADM5</option></select></label></div>
      <button type="button" class="button small" id="area-boundary-check">Check this level</button>
      <p id="area-boundary-status" role="status" class="muted"></p>
      
    </details><details id="area-file-source"><summary>Use a boundary file you already have</summary>
      <p class="muted">A file of polygons from this device: GeoJSON, a GeoPackage, KML, KMZ or a zipped Shapefile with its .prj. Each feature becomes a unit you can select, exactly as a downloaded level does, and the names are kept so a figure can later be matched to the boundary it belongs to. Nothing is uploaded. Fieldwork cannot know this file&rsquo;s terms, so its provenance names the file and records the licence as not stated.</p>
      <label class="field-label" for="area-file-name-key">Property holding each boundary&rsquo;s name</label><input id="area-file-name-key" value="name" maxlength="60" placeholder="name">
      <input id="area-file-input" type="file" accept=".json,.geojson,.gpkg,.kml,.kmz,.zip,application/json,application/geo+json,application/geopackage+sqlite3,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/zip" aria-label="Choose a boundary file…" hidden>
      <button type="button" class="button small" id="area-file-pick">Choose a boundary file…</button>
      <div id="area-file-layer-row" hidden><label class="field-label" for="area-file-layer">Which layer</label><select id="area-file-layer"></select></div>
      <p id="area-file-status" role="status" class="muted"></p>
    </details><div id="area-boundary-units" hidden><label class="field-label" for="area-boundary-pick">Units</label><select id="area-boundary-pick" multiple size="6" aria-label="Boundary units"></select><p class="muted" id="area-boundary-terms"></p><label class="check" id="area-country-row" hidden><input type="checkbox" id="area-country-outline"> Include the country outline, for context</label><button type="button" class="button small" id="area-boundary-use">Use the selected units</button> <button type="button" class="button small" id="area-boundary-add" hidden>Add to the area</button></div><div id="area-held" hidden><span class="field-label">In the area</span><div id="area-held-list" class="area-held-list"></div><button type="button" class="button small" id="area-boundary-remove">Remove the ticked units</button></div><details><summary>Enter bounding coordinates</summary><div class="area-bounds"><label>West<input id="area-west" type="number" step="any" aria-label="West longitude"></label><label>South<input id="area-south" type="number" step="any" aria-label="South latitude"></label><label>East<input id="area-east" type="number" step="any" aria-label="East longitude"></label><label>North<input id="area-north" type="number" step="any" aria-label="North latitude"></label></div><button id="area-use-bounds" class="button small">Use these bounds</button></details>
      <span class="inspector-section">Coordinate reference system</span><div id="area-crs"></div>
      <span class="inspector-section">N3 draft · not yet evaluated</span><pre id="area-n3"></pre>
      <details><summary>GeoJSON coordinates</summary><pre id="area-geojson"></pre></details>
      <p class="muted">The widget validates the shape. The rule derives readiness from those facts. A valid shape does not establish an appropriate study design.</p>
    </aside></div>`;

export function openStudyAreaEditor(node:WorkflowNode<'study_area'>,onApply:(params:DrawnParams,options?:RasterClipOptions,stated?:AreaStated)=>void|boolean,context:{boundary?:Boundary;point?:{coordinates:Position|null;name:string};raster?:RasterGrid;clip?:boolean;clipOptions?:RasterClipOptions;
  /** THE STUDY AREAS OF THE OTHER WORKFLOWS OF THIS PROJECT, handed in rather than looked up.
   *
   *  This module holds no import from `project.ts` or from storage and does not gain one here: the
   *  caller knows which project is open and which workflows are saved, and this draws a map. The
   *  type is imported for its shape alone. Absent or empty means the disclosure is not built --
   *  "absent rather than empty", the rule the palette's own sharing group already follows, because
   *  a source offering nothing advertises sharing before there is anything to share. */
  areas?:readonly SiblingArea[];
  /** Why a refused save was refused, in the caller's words. "Retry Apply" is not advice when the
   *  store is full: the retry fails identically, and what the practitioner needs is the size and
   *  what to do about it. */
  refusal?:(fallback:string)=>string}={}){
  const clipOptions:RasterClipOptions={method:context.clipOptions?.method||'cell-center',marginPixels:context.clipOptions?.marginPixels||0};
  // IN THE STANDARD DIALOG (cfg-2, 0.237): its own frame until then, a 32 px close, Cancel that discarded a drawn area
  // without asking, and its own Apply. The practitioner, 2026-12-24: "Full move so behaviors are consistent". The body is
  // built once (a Leaflet map lives in it) and set up once the dialog is on screen, so the map has a size to draw at.
  // Apply is disabled until the area is valid; Cancel, × and Escape ask before discarding a changed area.
  let ready=false,teardown:(()=>void)|null=null,applying:(()=>Promise<boolean>)|null=null;
  let tell:{draft:{changed:boolean};redraw:()=>void}|null=null;
  const setReady=(v:boolean)=>{if(ready===v)return;ready=v;tell?.redraw();};
  openConfigDialog<{changed:boolean}>({id:'area-dialog',widget:context.clip?'Clip raster':'Study area',
    step:node.params.label||'',bodyOnce:true,draft:{changed:false},
    sections:()=>({settings:AREA_BODY,blocked:!ready}),
    wire:(root,draft,redraw)=>{tell={draft,redraw};const dialog=root.closest('dialog') as HTMLDialogElement;queueMicrotask(()=>editor(dialog));},
    beforeRedraw:()=>{teardown?.();teardown=null;},
    apply:()=>{},applyAsync:async()=>applying?applying():false,
  },value=>esc(String(value??"")));
  function editor(dialog:HTMLDialogElement){
  const $=<S extends string>(s:S)=>element(s,dialog);
  // CHANGED SINCE IT OPENED: the area as it would be applied, what it states, and how a raster is clipped.
  let held='';
  const snapshot=()=>JSON.stringify({area:currentParams(),about:aboutDraft,clip:clipOptions});
  const changed=()=>{if(!held||!tell)return;const now=snapshot()!==held;if(tell.draft.changed!==now){tell.draft.changed=now;tell.redraw();}};
  let geometry:Boundary|null=node.params.source==='drawn'&&node.params.geometry?structuredClone(node.params.geometry):null,selectionMode:DrawnParams['selectionMode']=node.params.source==='drawn'?node.params.selectionMode:'polygon';
  let tool:DrawTool='pan',centre:Position|null=null,vertices:Position[]=[],firstCorner:Position|null=null,down:L.LeafletMouseEvent|null=null,ignoreClickUntil=0,map:L.Map,loaded=0,failed=0;
  // THE STEP IS NAMED IN THE INSPECTOR, NOT HERE (the practitioner, 2026-12-21: *"Apply label should be standard on all
  // widgets no exceptions"*). This dialog carried a second field for the same name, captioned for the area and
  // recaptioned for the clipped raster, while both widgets already offer the standard Apply label form.
  // The name is still read, because the map draws it on the area and the receipt carries it; it is no longer typed
  // twice. It cannot change while the dialog is open, so nothing here refreshes on it.
  let areaLabel=node.params.label||DEFAULT_AREA_LABEL;
  const draftLabel=dialog.querySelector('.area-draft .inspector-section')!;
  if(context.clip)draftLabel.textContent='Cutline geometry · draft';
  // EVERY SOURCE STARTS CLOSED. The dialog is built once and reused, so a section opened last time stayed open, and
  // the click that opens it closed it instead: found 2026-11-06 following the Brazil manual's second study area.
  dialog.querySelectorAll('details').forEach(d=>{d.open=false;});
  const boundsDetails=$('#area-west').closest('details')!;
  if(context.raster)boundsDetails.open=true;
  $('#area-online').checked=!context.raster&&navigator.onLine;
  $('#area-crs').innerHTML=SPATIAL_REFERENCE;
  map=L.map($('#area-map'),{center:[-24.685,25.901],zoom:14,minZoom:2,maxZoom:19,worldCopyJump:false,doubleClickZoom:false,boxZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false});
  L.control.scale({imperial:false}).addTo(map);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,noWrap:true,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'});
  const shapes=L.layerGroup().addTo(map),handles=L.layerGroup().addTo(map);
  // ONE CANVAS FOR EVERYTHING THIS MAP DRAWS (the practitioner, 2026-12-04: "Loading the world study area for literature
  // example hangs Edge"). Each part had been given its own L.canvas(), a canvas the size of the map: the world's countries
  // are 31,309 parts, and Configure… held the page for more than 30 s and then crashed the tab in Chromium, measured.
  const canvas=L.canvas();
  /** USE A STUDY AREA THIS PROJECT ALREADY HAS, as a fifth source of a shape.
   *
   *  The practitioner, 2026-10-31, asked for this on the dialog's TOP ROW. It is here instead, on
   *  their ruling once the row was examined: `.area-tools` is `aria-label="Drawing tools"`, its
   *  four `[data-draw]` buttons are one mutually-exclusive gesture group, and the handler that
   *  serves them sets `geometry=null` on every mode but pan -- so a source control seated among
   *  them would have its own result destroyed by the next click on Bounding box or Polygon. The
   *  right-hand panel is already where this question is answered: an administrative boundary, a
   *  boundary file, bounding coordinates, centre coordinates. This is the fifth answer, and the
   *  first one offered, because reusing an area the project has already defined is cheaper and
   *  more exact than acquiring it again.
   *
   *  BUILT AT OPEN AND TORN DOWN AT CLOSE, like `boxControls` below and unlike the four static
   *  disclosures, because what it offers depends on the project rather than on the application.
   *
   *  IT FILLS THIS NODE, IT DOES NOT ADD ONE. That is the whole difference from the palette's
   *  sharing group, which exists to put a second node on the canvas. Here the practitioner has
   *  already added the widget and opened it; what they lack is the shape. */
  const projectAreas=context.areas?.length&&!context.clip&&!context.raster
    ?document.createElement('details'):null;
  if(projectAreas&&context.areas){
    const offers=context.areas;
    projectAreas.id='area-project-source';
    projectAreas.innerHTML='<summary>Use a study area from this project</summary>'
      +`<p class="muted">${offers.length===1
        ?'One other workflow in this project has drawn a study area'
        :`${offers.length} study areas have been drawn in the other workflows of this project`}. `
      +'Taking one copies its geometry onto this widget: the two are then the same extent and '
      +'stay independent of each other, so editing one does not change the other.</p>'
      +'<label for="area-project-pick">Study area</label>'
      +'<select id="area-project-pick"></select>'
      +'<p id="area-project-note" class="muted"></p>'
      +'<button id="area-project-use" type="button" class="button small">'
      +'Use this study area</button>';
    // THE NAMES GO IN AS TEXT, NOT AS MARKUP. A label and a workflow name are typed by a
    // practitioner, so an angle bracket in either would otherwise end the option early; the two
    // existing `unitPick.innerHTML` lines interpolate geoBoundaries' names the other way and are
    // not a precedent worth copying into a field this application lets somebody type into.
    const pick=projectAreas.querySelector('select')!;
    for(const [index,area] of offers.entries()){
      const option=document.createElement('option');
      option.value=String(index);
      option.textContent=`${area.label} \u00b7 ${area.workflowName}`;
      pick.append(option);
    }
  }
  const boxControls=document.createElement('details');boxControls.id='area-sized-box';boxControls.innerHTML='<summary>Set a shape by centre coordinates</summary><label for="area-box-shape">Shape</label><select id="area-box-shape"><option value="square">Square</option><option value="rectangle">Rectangle</option><option value="circle">Circle around the centre</option></select><label for="area-box-lon">Centre longitude</label><input id="area-box-lon" type="number" step="any"><label for="area-box-lat">Centre latitude</label><input id="area-box-lat" type="number" step="any"><label for="area-box-radius">Radius (metres)</label><input id="area-box-radius" type="number" min="1" max="50000" value="5000"><label for="area-box-width">Width (metres)</label><input id="area-box-width" type="number" min="1" max="50000" value="1000"><label for="area-box-height">Height (metres)</label><input id="area-box-height" type="number" min="1" max="50000" value="1000" disabled><button id="area-box-center" type="button" class="button small">Use map centre</button><button id="area-box-create" type="button" class="button small">Use sized boundary</button><p>North-aligned bounding box. Ground dimensions are approximate at the centre, not equal degree spans. Resizing map corners afterward creates a free rectangle. Applying keeps the resulting geometry.</p>';
  boundsDetails.after(boxControls);
  // FIRST AMONG THE SOURCES. An area the project has already defined is the cheapest and most
  // exact answer to "where does this shape come from", so it is offered before downloading an
  // administrative boundary or opening a file -- and it is closed like its four siblings, so a
  // practitioner drawing by hand loses no room to it.
  if(projectAreas)$('#area-boundary-source').before(projectAreas);
  const boxInput=(id:string)=>boxControls.querySelector<HTMLInputElement>('#area-box-'+id)!;
  const currentBounds=geometry?geometryBounds(geometry):null;
  boxInput('lon').value=String(currentBounds?(currentBounds[0]+currentBounds[2])/2:25.901);boxInput('lat').value=String(currentBounds?(currentBounds[1]+currentBounds[3])/2:-24.685);
  const boxShape=boxControls.querySelector<HTMLSelectElement>('#area-box-shape')!;
  if(currentBounds){const midLat=(currentBounds[1]+currentBounds[3])/2,height=(currentBounds[3]-currentBounds[1])*metresNorth(midLat),width=(currentBounds[2]-currentBounds[0])*metresEast(midLat);boxInput('width').value=width.toFixed(2);boxInput('height').value=height.toFixed(2);boxShape.value=Math.abs(width-height)<.1?'square':'rectangle';boxInput('height').disabled=boxShape.value==='square';}
  boxShape.onchange=()=>{boxInput('height').disabled=boxShape.value==='square';if(boxShape.value==='square')boxInput('height').value=boxInput('width').value;};
  boxInput('width').oninput=()=>{if(boxShape.value==='square')boxInput('height').value=boxInput('width').value;};
  boxControls.querySelector<HTMLButtonElement>('#area-box-center')!.onclick=()=>{const c=map.getCenter();boxInput('lon').value=String(c.lng);boxInput('lat').value=String(c.lat);};
  boxControls.querySelector<HTMLButtonElement>('#area-box-create')!.onclick=()=>{try{const number=(id:string)=>boxInput(id).value.trim()?Number(boxInput(id).value):NaN;geometry=boxShape.value==='circle'?circleAround([number('lon'),number('lat')],number('radius')):dimensionedBox([number('lon'),number('lat')],number('width'),boxShape.value==='square'?number('width'):number('height'));selectionMode=boxShape.value==='circle'?'circle':'bbox';setTool('pan');refresh();fit();}catch(e){message(errorMessage(e));$('#area-feedback').setAttribute('role','alert');}};
  let rasterControls:HTMLElement|undefined,previewStatus:HTMLElement|undefined;
  const validateClip=()=>{if(context.raster&&geometry){const clipped=clipRaster(context.raster,geometry,clipOptions);if(previewStatus)previewStatus.textContent=`Preview: ${clipped.metadata.width} × ${clipped.metadata.height} cells; ${clipped.mask!.inside} ${clipOptions.method==='all-touched'?'cells selected':'centers inside'}, ${clipped.mask!.valid} with data, ${clipped.mask!.outside} outside. ${clipOptions.method}; margin ${clipOptions.marginPixels} px; native resolution; no resampling.`
    // PAST THE KEPT WINDOW, said rather than refused (2026-11-12), in the same words Raster input uses.
    +(overhangSentence(rasterOverhang(context.raster.metadata,geometry))?` ${overhangSentence(rasterOverhang(context.raster.metadata,geometry))}`:'');}};
  if(context.raster){
    // PLACED BY THE BOX OF THE COPY IT IS DRAWN FROM: a UTM raster's is on longitude and latitude (gis-2).
    const grid=context.raster,[west,south,east,north]=drawableGrid(grid,MAX_IMAGE_SIDE,'value').metadata.bounds,bounds:L.LatLngBoundsExpression=[[south,west],[north,east]];
    map.createPane('raster-preview').style.zIndex='350';
    L.rectangle(bounds,{interactive:false,color:'#546577',weight:1,dashArray:'5 5',fill:false}).addTo(map);
    const overlay=L.imageOverlay(rasterImage(grid),bounds,{pane:'raster-preview',opacity:.8,interactive:false,className:'raster-preview-image'}).addTo(map);
    rasterControls=document.createElement('section');rasterControls.id='raster-preview-controls';
    rasterControls.innerHTML='<h3>Clip parameters</h3><p>Drag polygon vertices or enter bounding coordinates below to replace the polygon with a rectangle. Applying changes updates the connected Study area for all its downstream steps. Rerun to calculate outputs.</p><label for="raster-preview-opacity">Raster opacity (display only)</label><input id="raster-preview-opacity" type="range" min="0" max="100" value="80"><p>Dashed outline: available raster. Gray: NoData. Colors show relative values.</p><p id="raster-preview-grid"></p><p id="raster-preview-status" role="status"></p><button id="raster-preview-fit" type="button" class="button small">Fit raster and polygon</button>';
    dialog.querySelector('.area-draft')!.prepend(rasterControls);
    if(context.clip)rasterControls.querySelector('p')!.textContent='Drag vertices or enter bounding coordinates below to replace the cutline with a rectangle. Save these parameters on Clip raster, then Run workflow. The shared Study area is unchanged.';
    if(context.clip){
      const fields=document.createElement('div');fields.innerHTML='<label for="clip-preview-method">Pixel inclusion</label><select id="clip-preview-method"><option value="all-touched">All touched (retain intersecting edge pixels)</option><option value="cell-center">Cell center inside</option></select><label for="clip-preview-margin">Outer margin (native pixels, 0–1)</label><input id="clip-preview-margin" type="number" min="0" max="1" step="0.25"><p>Margin expands the clip footprint, including into holes. Pixel values stay unchanged. Map hides the portions outside this footprint. Genuine NoData stays missing.</p>';
      rasterControls.querySelector('p')!.after(fields);
      const method=fields.querySelector<HTMLSelectElement>('#clip-preview-method')!,margin=fields.querySelector<HTMLInputElement>('#clip-preview-margin')!;method.value=clipOptions.method!;margin.value=String(clipOptions.marginPixels);
      method.onchange=()=>{clipOptions.method=method.value as RasterMaskMethod;refresh();};margin.oninput=()=>{clipOptions.marginPixels=margin.value===''?NaN:Number(margin.value);refresh();};
    }
    rasterControls.querySelector('#raster-preview-grid')!.textContent=`${grid.metadata.width} × ${grid.metadata.height} retained cells · ${grid.metadata.crs} · pixel size ${cellSizeSaid(grid.metadata).replace(' x ',' × ')}.`;
    previewStatus=rasterControls.querySelector<HTMLElement>('#raster-preview-status')!;
    const opacity=rasterControls.querySelector<HTMLInputElement>('#raster-preview-opacity')!;opacity.oninput=()=>overlay.setOpacity(Number(opacity.value)/100);
    rasterControls.querySelector<HTMLButtonElement>('#raster-preview-fit')!.onclick=()=>{const b=L.latLngBounds(bounds);if(geometry){const g=geometryBounds(geometry);b.extend([[g[1],g[0]],[g[3],g[2]]]);}map.fitBounds(b,{padding:[25,25],maxZoom:19});};
  }
  if(context.boundary&&node.params.source!=='drawn')L.geoJSON(context.boundary,{renderer:canvas,interactive:false,style:{color:'#68877b',dashArray:'5 5',fillOpacity:.05}} as L.GeoJSONOptions).addTo(map);
  if(context.point?.coordinates){const p=context.point.coordinates,label=document.createElement('span');label.textContent=context.point.name+' · record under review';L.circleMarker([p[1],p[0]],{radius:7,color:'#ad6027',fillOpacity:1}).bindTooltip(label,{permanent:true,direction:'top'}).addTo(map);}
  const message=(text:string)=>$('#area-feedback').textContent=text;
  const tileStatus=()=>{$('#area-tile-status').textContent=!$('#area-online').checked?'Basemap off · geometry stays local':!navigator.onLine?'Offline · saved geometry remains available':failed?'Some map tiles are unavailable · geometry editing still works':loaded?'Online map · OpenStreetMap':'Loading online map…';};
  tiles.on('tileload',()=>{loaded++;tileStatus();});tiles.on('tileerror',()=>{failed++;tileStatus();});
  $('#area-online').onchange=()=>{if($('#area-online').checked){loaded=0;failed=0;tiles.addTo(map);}else map.removeLayer(tiles);tileStatus();};
  $('#area-online').dispatchEvent(new Event('change'));
  const ll=(p:Position)=>L.latLng(p[1],p[0]);
  function setTool(next:DrawTool){tool=next;const radiusControl=dialog.querySelector<HTMLElement>('#area-radius-control');if(radiusControl)radiusControl.hidden=next!=='circle';map.dragging[next==='pan'?'enable':'disable']();$('#area-map').classList.toggle('drawing',next!=='pan');dialog.querySelectorAll<HTMLButtonElement>('[data-draw]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.draw===next)));}
  // Provenance survives editing on purpose. If a practitioner drags a vertex of an acquired
  // boundary, the receipt must still name the source AND say the shape is no longer theirs, which
  // it cannot do if the record is dropped the moment the shape changes.
  let acquired:DrawnParams['boundary']=node.params.source==='drawn'?node.params.boundary:undefined;
  // AS PUBLISHED, OR AS DRAWN (2026-12-01): an outline still as it was taken is checked as published; anything else as drawn.
  const validateOutline=(g:unknown)=>isAsPublished(g,acquired)?validatePublishedGeometry(g):validateDrawnGeometry(g);
  // THE COUNTRY OUTLINE, CARRIED BESIDE THE UNITS (2026-11-23): drawn under them so a province can be placed, never
  // measured against. Kept here as the units are, and written on Apply.
  let outline:DrawnParams['countryOutline']=node.params.source==='drawn'?node.params.countryOutline:undefined;
  const chosenUnitName=()=>acquired?.unitName||acquired?.unitID||'This published outline';
  function currentParams():DrawnParams{return {source:'drawn',label:areaLabel.trim(),selectionMode,geometry,...(acquired?{boundary:acquired}:{}),...(outline?{countryOutline:outline}:{})};}
  let lastShape:Boundary|null=null,lastName='',lastSettings='',lastN3:ReturnType<typeof studyAreaN3>|null=null;
  // THE COUNTRIES AND WHAT THE UNITS ARE CALLED (the practitioner, 2026-12-04: one Configure… on Study area). On the
  // Inspector until then, each with its own control; here beside the shape, kept only on Apply. An area acquired as a
  // boundary states its country, so it is said and not asked (the practitioner, 2026-10-23: "pick country once").
  const aboutDraft:(CountriesDraft&{unitName:string})|null=context.clip||context.raster?null
    :{countries:countriesOfArea(node.params as {countries?:string[];country?:string}),unitName:(node.params as {unitName?:string}).unitName??''};
  let about:HTMLElement|null=null,aboutKey='';
  const statedCountry=()=>countryOfArea({boundary:acquired as {boundaryID?:string}|undefined});
  // Every level's country, for an area across a border (0.215).
  const statedCountries=()=>countriesOfArea({boundary:acquired as {boundaryID?:string;levels?:{boundaryID?:string}[]}|undefined});
  const aboutState=()=>`${!!geometry}|${statedCountries().join(' ')}`;
  function drawAbout(){
    if(!aboutDraft)return;
    if(!about){about=document.createElement('section');about.id='area-about';about.className='area-about';$('#area-summary').after(about);}
    const stated=statedCountry(),own=levelName((acquired as {canonical?:string}|undefined)?.canonical);
    about.innerHTML=(stated
      ?`<div class="field"><span class="field-label">${statedCountries().length>1?'Countries':'Country'}</span><p class="muted">${statedCountries().map(c=>`${esc(countryName(c))} (${esc(c)})`).join(', ')}, from the boundar${statedCountries().length>1?'ies':'y'} this area was acquired as.</p></div>`
      :countriesMarkup(aboutDraft,!!geometry,v=>esc(String(v))))
      +`<div class="field"><label class="field-label" for="area-unit-name">Its units are called</label>`
      +`<input id="area-unit-name" maxlength="60" value="${esc(aboutDraft.unitName)}" placeholder="${esc(own?own.toLowerCase():'for example provinces')}">`
      +`<small>${own?`Its boundary calls them ${esc(own.toLowerCase())}; type to say otherwise. `:''}Figures read it where their text says {units} or {unit}.</small></div>`;
    if(!stated)wireCountries(about,aboutDraft,()=>geometry,drawAbout);
    about.querySelector<HTMLInputElement>('#area-unit-name')!.oninput=e=>{aboutDraft.unitName=(e.target as HTMLInputElement).value;};
    aboutKey=aboutState();
  }
  function refresh(){
    if(aboutDraft&&about&&aboutState()!==aboutKey)drawAbout();
    const add=document.querySelector<HTMLButtonElement>('#area-boundary-add');if(add)add.hidden=!(acquired&&geometry);
    drawHeld();
    $('#area-feedback').classList.remove('clip-preview-error');$('#area-feedback').setAttribute('role','status');if(previewStatus)previewStatus.textContent='Draw a valid boundary to preview the clip.';
    shapes.clearLayers();handles.clearLayers();
    $('#area-geojson').textContent=geometry?geometryPreview(geometry):'No geometry selected.';
    $('#area-finish').disabled=tool!=='polygon'||vertices.length<3;$('#area-undo-point').disabled=!vertices.length&&!firstCorner;
    let valid=false;
    if(geometry){
      drawCountryOutline();
      const label=document.createElement('span');label.textContent=areaLabel.trim();
      drawParts(geometry,label);
      const b=geometryBounds(geometry);['west','south','east','north'].forEach((key,i)=>( $('#area-'+key) as HTMLInputElement).value=b[i].toFixed(7));
      // VALIDATION AND N3 ARE RECOMPUTED ONLY WHEN THE SHAPE OR ITS NAME CHANGES. refresh() runs
      // on map movement too, and for a published jurisdiction each run costs about 1.3 s --
      // 16,548 vertices walked for the crossing check and written out as WKT -- for an answer
      // that cannot have changed, because whether a polygon is valid does not depend on where
      // the camera is. Measured 2026-10-20.
      // The clip parameters have to be part of the key. They change WITHOUT the shape changing --
      // a margin typed into the raster clip preview is exactly that -- and skipping validateClip
      // for an unchanged shape left Apply enabled on an invalid margin. Caught by the raster
      // test, 2026-10-20, which is the test that exists for that control.
      const settingsKey=JSON.stringify(clipOptions);
      const shapeKey=geometry===lastShape&&areaLabel===lastName&&settingsKey===lastSettings;
      try{if(!shapeKey){validateOutline(geometry);validateClip();}
        const n3=(shapeKey&&lastN3)?lastN3:studyAreaN3({id:node.id,params:currentParams()});
        lastShape=geometry;lastName=areaLabel;lastSettings=settingsKey;lastN3=n3;$('#area-n3').textContent=preview(context.clip?'@prefix geo: <http://www.opengis.net/ont/geosparql#>.\n<urn:fieldwork:cutline:'+node.id+'> a geo:Geometry; '+geometryByReference(geometry)+'.':n3.input,'facts and rules');{const c=shapeCounts(geometry);$('#area-summary').textContent=`${selectionMode==='bbox'?'Bounding box':c.parts>1?`${c.parts.toLocaleString('en')} polygons`:'Polygon'} · ${c.vertices.toLocaleString('en')} vertices${c.holes?` · ${c.holes.toLocaleString('en')} interior ring${c.holes===1?'':'s'}`:''} · ${Math.max(1,Math.round(JSON.stringify(geometry).length/1024)).toLocaleString('en')} KB · longitude, latitude`;}message(context.raster?`${previewStatus?.textContent} Apply the clip parameters, then rerun to update results.`:'Shape is valid. Apply it to the step, then run to evaluate the N3 rule.');valid=true;}
      catch(e){message(errorMessage(e));$('#area-feedback').classList.add('clip-preview-error');$('#area-feedback').setAttribute('role','alert');if(previewStatus)previewStatus.textContent=errorMessage(e);$('#area-n3').textContent='The draft must be valid and named before N3 is generated.';$('#area-summary').textContent='Draft needs correction';}
      // VERTEX HANDLES ARE FOR A SINGLE-PART SHAPE. A study area may now hold several parts --
      // two jurisdictions, possibly in different countries -- and dragging a vertex of one of
      // them is not an operation this dialog offers: the outlines came from a source as
      // published, and editing one by hand is what the provenance records as a modification.
      // The parts are still drawn; they just carry no handles.
      if(geometry.type==='Polygon'){
      const ring=geometry.coordinates[0];
      // A circle is a polygon, but it must not be edited as one: dragging one of its 128
      // vertices would deform it into something that is no longer a radius around a centre.
      // It gets two handles instead — move the whole circle, or change the radius.
      if(selectionMode==='circle'){circleHandles(ring);}
      else{
      const points=selectionMode==='bbox'?[ring[0],ring[2]]:ring.slice(0,-1);
      // A HANDLE PER VERTEX, AND A PUBLISHED JURISDICTION HAS THOUSANDS.
      //
      // This is the cause of what the practitioner reported as a hang. Profiled 2026-10-20 while
      // applying North Kivu: of 6.5 s sampled, 3.3 s is the browser's own layout and 492 ms is
      // Leaflet's `_listens`, with `_initIcon` and `_setIconStyles` beneath it -- one draggable
      // marker, one div and one set of listeners for each of 16,547 vertices. The arithmetic this
      // dialog does is nothing beside it: `crossingFault` is 35 ms and `validateDrawnGeometry`
      // 17 ms. It is also why WebKit does not survive the same boundary while Kwango's 15,236
      // vertices apply in 5.7 s.
      //
      // Handles are for a shape somebody DREW: a box has two, a hand-drawn polygon a few dozen.
      // Dragging one vertex of an acquired outline is not an operation this dialog offers in the
      // first place -- the geometry is as published, and editing it is what the provenance
      // records as a modification -- so an outline above the limit is drawn without them and says
      // so, rather than building controls nobody can use out of the interface's own budget.
      // AN ACQUIRED OUTLINE IS NOT DRAGGABLE, WHATEVER ITS SIZE. The practitioner, 2026-10-20:
      // *"If it's a jurisdictional polygon as a study area, I don't think we should make the
      // vertices draggable. That would be changing the shape, provenance and authoritativeness of
      // the polygon."* A first version capped handles by VERTEX COUNT, which answered the
      // performance question and got the principle wrong: a small district -- 40 vertices, well
      // under any cap -- would still have offered the gesture. The question is not how many
      // vertices there are, it is whose shape it is.
      //
      // The provenance machinery stays as it was: a boundary that is modified by some other route
      // keeps naming its source and records `fw:geometryAsPublished false`, because a shape that
      // was edited and says nothing is worse than one that was edited and says so. What changes
      // is that this dialog no longer invites the edit.
      if(acquired){
        $('#area-summary').textContent=`${chosenUnitName()} as published \u00b7 ${points.length.toLocaleString()} vertices \u00b7 not editable by hand`;
        message('This outline is a published jurisdiction, so its vertices cannot be dragged. Draw your own shape if you need a different area.');
      }else if(points.length>HANDLE_LIMIT){
        // Nobody draws four hundred vertices by hand; a geometry this size arrived some other way,
        // and one draggable marker per vertex is what froze this dialog and killed WebKit.
        $('#area-summary').textContent=`${points.length.toLocaleString()} vertices \u00b7 drag handles are not shown above ${HANDLE_LIMIT.toLocaleString()}`;
      }else{
      points.forEach((p,i)=>{
        const marker=L.marker(ll(p),{draggable:true,icon:L.divIcon({className:'area-vertex',iconSize:[12,12],iconAnchor:[6,6]}),title:`Move ${selectionMode==='bbox'?'corner':'vertex'} ${i+1}`,keyboard:true}).addTo(handles);
        marker.on('dragstart',()=>setTool('pan'));
        marker.on('dragend',()=>{const v=marker.getLatLng(),next=[v.lng,v.lat];if(selectionMode==='bbox'){const other=points[1-i];geometry={type:'Polygon',coordinates:[[[Math.min(next[0],other[0]),Math.min(next[1],other[1])],[Math.max(next[0],other[0]),Math.min(next[1],other[1])],[Math.max(next[0],other[0]),Math.max(next[1],other[1])],[Math.min(next[0],other[0]),Math.max(next[1],other[1])],[Math.min(next[0],other[0]),Math.min(next[1],other[1])]]]};}else{const r=ring.slice(0,-1);r[i]=next;geometry={type:'Polygon',coordinates:[[...r,r[0]]]};}refresh();});
      });
      }
      }
      }
    }else{
      const draft=tool==='bbox'&&firstCorner?[firstCorner]:vertices;
      if(draft.length)L.polyline(draft.map(ll),{color:'#176b59',dashArray:'5 5'}).addTo(shapes);
      draft.forEach(p=>L.circleMarker(ll(p),{radius:4,color:'#176b59'}).addTo(shapes));
      $('#area-summary').textContent=draft.length?`${draft.length} draft ${draft.length===1?'point':'points'}`:'No area selected';
      $('#area-n3').textContent='Draw a bounding box or finish a polygon to preview the N3 facts and rule.';
      message(tool==='bbox'?'Click two opposite corners, or drag a rectangle.':tool==='polygon'?'Click each vertex, then choose Finish polygon.':tool==='circle'?(centre?'Adjust the radius, then apply. Click again to move the centre.':'Click the centre of your study area.'):'Pan and zoom to your study area, then choose Bounding box or Polygon.');
    }
    setReady(valid);changed();
  }
  /** Below this many pixels across, a part is drawn as a pin instead of an outline.
   *
   *  The practitioner, 2026-10-18: *"if there are several countries or cities in different
   *  countries involved in the study area, the polygons will likely be too small for a zoomed out
   *  view and hence it will be a global view zoomed out with pins on the centroids of the study
   *  area. When zoomed in on one, we can show the polygon."*
   *
   *  14 px is about the size of the pin itself, so the rule is simply: never draw a shape smaller
   *  than the marker that would stand for it. An outline that renders as three pixels of fill is
   *  not a boundary a reader can judge -- it is a dot that merely looks like a measurement. The
   *  same rule covers polygons, circles and bounding boxes, because all three are rings here. */
  const PIN_BELOW_PX=14;
  const partsOf=(g:Boundary):Position[][][]=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
  /** A point guaranteed to be INSIDE the ring, not merely its average.
   *
   *  A centroid falls outside a crescent or a horseshoe, and a pin outside the jurisdiction it
   *  stands for would be worse than no pin. The average is used when it lands inside, and a
   *  scanline midpoint through the ring's middle when it does not. */
  function representativePoint(ring:Position[]):Position{
    const pts=ring.slice(0,-1);
    const avg:Position=[pts.reduce((t,p)=>t+p[0],0)/pts.length,pts.reduce((t,p)=>t+p[1],0)/pts.length];
    if(pointInRing(avg,ring))return avg;
    // A loop, not a spread: a country's ring can pass the arguments a call can take (2026-11-19).
    let lo=Infinity,hi=-Infinity;for(const p of pts){if(p[1]<lo)lo=p[1];if(p[1]>hi)hi=p[1];}
    const y=(lo+hi)/2;
    const xs:number[]=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
      const [xi,yi]=pts[i],[xj,yj]=pts[j];
      if((yi>y)!==(yj>y))xs.push(xi+(y-yi)/(yj-yi)*(xj-xi));
    }
    xs.sort((a,b)=>a-b);
    return xs.length>=2?[(xs[0]+xs[1])/2,y]:avg;
  }
  function pointInRing(p:Position,ring:Position[]){
    let inside=false;
    for(let i=0,j=ring.length-2;i<ring.length-1;j=i++){
      const [xi,yi]=ring[i],[xj,yj]=ring[j];
      if(((yi>p[1])!==(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi))inside=!inside;
    }
    return inside;
  }
  /** Each part at the size it actually occupies: an outline when that is legible, a pin when it
   *  is not. Re-evaluated on every zoom, so zooming in on a pin turns it into its boundary. */
  /** The country outline kept with the area, drawn under it as context: a dashed line, no fill, not clickable. */
  function drawCountryOutline(){
    const el=$('#area-map');
    if(!outline){delete el.dataset.countryOutline;return;}
    L.geoJSON(outline.geometry as Boundary,{renderer:canvas,interactive:false,
      style:{color:'#3d4f5c',weight:1.5,dashArray:'6 4',fill:false}} as L.GeoJSONOptions).addTo(shapes);
    el.dataset.countryOutline='drawn';
  }
  function drawParts(g:Boundary,label?:HTMLElement){
    const parts=partsOf(g);
    let labelled=false,pins=0;
    // The parts large enough to see are drawn as ONE layer, and the first of them carries the label; the small ones are
    // pins, on the same canvas.
    const drawn:Position[][][]=[];let first:Position[][]|undefined;
    for(const rings of parts){
      const ring=rings[0];
      let w=Infinity,s2=Infinity,e=-Infinity,n2=-Infinity;
      for(const [x,y] of ring){if(x<w)w=x;if(x>e)e=x;if(y<s2)s2=y;if(y>n2)n2=y;}
      const a=map.latLngToContainerPoint([s2,w]),b=map.latLngToContainerPoint([n2,e]);
      const across=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y));
      if(across<PIN_BELOW_PX){
        pins++;
        const at=representativePoint(ring);
        const pin=L.circleMarker(ll(at),{renderer:canvas,radius:6,color:'#176b59',weight:2,fillColor:'#5a9b7f',fillOpacity:.9})
          .addTo(shapes);
        if(label&&!labelled){pin.bindTooltip(label,{permanent:true,direction:'top',className:'area-map-label'});labelled=true;}
      }else if(label&&!labelled&&!first){first=rings as Position[][];labelled=true;}
      else drawn.push(rings as Position[][]);
    }
    // CANVAS, not SVG. A published jurisdiction is tens of thousands of vertices -- North Kivu is 16,548 -- and an SVG
    // path that long is what made applying one feel like a hang: measured 2026-10-20, the JavaScript in Apply totals
    // 400 ms while the wall clock is 8.3 s, and the difference is the browser painting this path.
    const style={color:'#176b59',weight:2,fillColor:'#5a9b7f',fillOpacity:.2};
    if(drawn.length)L.geoJSON({type:'MultiPolygon',coordinates:drawn} as Boundary,{renderer:canvas,style} as L.GeoJSONOptions).addTo(shapes);
    if(first)L.geoJSON({type:'Polygon',coordinates:first} as Boundary,{renderer:canvas,style} as L.GeoJSONOptions).addTo(shapes)
      .bindTooltip(label!,{permanent:true,direction:'center',className:'area-map-label'});
    const el=$('#area-map');
    el.dataset.drawnParts=String(parts.length);
    el.dataset.drawnPins=String(pins);
  }
  // Zooming changes which representation is honest, so the shapes are redrawn, and only the
  // shapes -- revalidating and re-serialising the N3 on every zoom would rebuild a 166 KB string
  // to move a camera.
  map.on('zoomend',()=>{if(geometry){shapes.clearLayers();drawCountryOutline();const label=document.createElement('span');label.textContent=areaLabel.trim();drawParts(geometry,label);}});
  const radiusInput=()=>dialog.querySelector<HTMLInputElement>('#area-radius');
  function drawCircle(){
    if(!centre)return;
    const metres=Number(radiusInput()?.value||5000);
    const output=dialog.querySelector<HTMLOutputElement>('#area-radius-value');
    if(output)output.textContent=`${metres.toLocaleString()} m`;
    try{geometry=circleAround(centre,metres);selectionMode='circle';refresh();}
    catch(error){message(errorMessage(error));}
  }
  /** Centre and radius of a circle, read back from its ring so a reopened node is editable. */
  function circleOf(ring:Position[]){
    const b=geometryBounds({type:'Polygon',coordinates:[ring]});
    const c:Position=[(b[0]+b[2])/2,(b[1]+b[3])/2];
    return {centre:c,radiusM:Math.max(1,Math.round((b[3]-b[1])/2*metresNorth(c[1])))};
  }
  /** Ground distance in metres, as the circle itself is constructed: adequate at these radii. */
  function metresBetween(a:Position,b:Position){
    return nearbyMetres(b,a);
  }
  function circleHandles(ring:Position[]){
    const {centre:c,radiusM}=circleOf(ring);
    centre=c;
    const slider=radiusInput();
    if(slider&&Number(slider.value)!==radiusM)slider.value=String(radiusM);
    const output=dialog.querySelector<HTMLOutputElement>('#area-radius-value');
    if(output)output.textContent=`${radiusM.toLocaleString()} m`;
    const move=L.marker(ll(c),{draggable:true,icon:L.divIcon({className:'area-vertex area-centre',iconSize:[14,14],iconAnchor:[7,7]}),title:'Move the circle',keyboard:true}).addTo(handles);
    move.on('dragstart',()=>setTool('pan'));
    move.on('dragend',()=>{const v=move.getLatLng();centre=[v.lng,v.lat];drawCircle();});
    // Due east of the centre, so there is one unambiguous place to grab for size.
    const edge:Position=[c[0]+radiusM/metresEast(c[1]),c[1]];
    const size=L.marker(ll(edge),{draggable:true,icon:L.divIcon({className:'area-vertex area-radius-handle',iconSize:[12,12],iconAnchor:[6,6]}),title:'Change the radius',keyboard:true}).addTo(handles);
    size.on('dragstart',()=>setTool('pan'));
    size.on('dragend',()=>{
      const v=size.getLatLng(),next=Math.round(metresBetween(c,[v.lng,v.lat]));
      const slider=radiusInput();
      if(slider){slider.value=String(Math.min(Number(slider.max),Math.max(Number(slider.min),next)));}
      drawCircle();
    });
  }
  function makeBox(a:Position,b:Position){geometry={type:'Polygon',coordinates:[[[Math.min(a[0],b[0]),Math.min(a[1],b[1])],[Math.max(a[0],b[0]),Math.min(a[1],b[1])],[Math.max(a[0],b[0]),Math.max(a[1],b[1])],[Math.min(a[0],b[0]),Math.max(a[1],b[1])],[Math.min(a[0],b[0]),Math.min(a[1],b[1])]]]};selectionMode='bbox';firstCorner=null;setTool('pan');refresh();}
  dialog.querySelectorAll<HTMLButtonElement>('[data-draw]').forEach(b=>b.onclick=()=>{const next=b.dataset.draw as DrawTool;setTool(next);if(next!=='pan'){geometry=null;vertices=[];firstCorner=null;selectionMode=next;}refresh();});
  map.on('click',e=>{if(Date.now()<ignoreClickUntil)return;const p=[e.latlng.lng,e.latlng.lat];if(tool==='circle'){centre=p;drawCircle();return;}if(tool==='bbox'){if(firstCorner)makeBox(firstCorner,p);else{firstCorner=p;refresh();}}else if(tool==='polygon'){if(vertices.length>=200){message('Use at most 200 vertices.');return;}vertices.push(p);refresh();}});
  map.on('mousedown',e=>{if(tool==='bbox')down=e;});
  map.on('mouseup',e=>{if(tool==='bbox'&&down&&e.containerPoint.distanceTo(down.containerPoint)>8){makeBox([down.latlng.lng,down.latlng.lat],[e.latlng.lng,e.latlng.lat]);ignoreClickUntil=Date.now()+300;}down=null;});
  $('#area-finish').onclick=()=>{if(vertices.length<3)return;geometry={type:'Polygon',coordinates:[[...vertices,vertices[0]]]};vertices=[];setTool('pan');refresh();};
  $('#area-undo-point').onclick=()=>{if(firstCorner)firstCorner=null;else vertices.pop();refresh();};
  radiusInput()?.addEventListener('input',drawCircle);
  $('#area-clear').onclick=()=>{geometry=null;vertices=[];firstCorner=null;centre=null;setTool('pan');refresh();};
  if(projectAreas&&context.areas){
    const offers=context.areas;
    const pick=projectAreas.querySelector<HTMLSelectElement>('#area-project-pick')!;
    const note=projectAreas.querySelector<HTMLElement>('#area-project-note')!;
    // WHAT YOU ARE ABOUT TO TAKE, before you take it. A name alone does not say whether an area
    // is a box or a traced outline, nor how much of it there is, and the two are what a
    // practitioner is choosing between when a project holds several.
    const describe=()=>{
      const area=offers[Number(pick.value)];
      if(!area){note.textContent='';return;}
      const kind=area.selectionMode==='bbox'?'A bounding box'
        :area.selectionMode==='circle'?'A circle around a point':'A polygon';
      // THE OUTLINE IS NAMED, NOT LISTED. Measured on this project's own data 2026-10-31: the
      // sub-district area was acquired as 33 units, so `unitName` is 33 names joined -- 480
      // characters under a dropdown, which is a paragraph where a line was wanted. Several units
      // are reported as a count, which is the fact a practitioner is choosing on; the names are
      // on the node and in every export.
      // COUNTED FROM `units`, NOT FROM `unitID`. The ids are joined with a single space and
      // THEMSELVES contain spaces -- "St. James Bermondsey" -- so splitting the joined string
      // counted 65 tokens for 33 units when this was first driven. `units` is the field that
      // keeps each one whole, and an area acquired before 2026-10-24 has none, which is why the
      // comma-joined names are the fallback rather than the primary.
      const units=!area.boundary?0
        :area.boundary.units?.length||area.boundary.unitName.split(', ').length;
      const from=!area.boundary?''
        :units>1?`, from a published outline of ${units.toLocaleString()} units`
        :`, from the published outline ${area.boundary.unitName}`;
      note.textContent=`${kind}, ${area.vertices.toLocaleString()} `
        +`vertice${area.vertices===1?'':'s'}${from}`
        +`. Drawn in \u201c${area.workflowName}\u201d.`;
    };
    pick.onchange=describe;describe();
    projectAreas.querySelector<HTMLButtonElement>('#area-project-use')!.onclick=()=>{
      const area=offers[Number(pick.value)];
      if(!area){message('Choose a study area to use.');return;}
      // THE SAME FOUR ASSIGNMENTS EVERY OTHER SOURCE MAKES, then the same three calls. A copy,
      // not a reference: `structuredClone` is what keeps the two areas independent afterwards,
      // which is what the disclosure promises a practitioner above.
      geometry=structuredClone(area.geometry);
      selectionMode=area.selectionMode;
      // PROVENANCE TRAVELS WITH THE SHAPE. An area traced from a published outline stays an
      // acquired area when it is reused; dropping `boundary` here would turn somebody else's
      // published jurisdiction into a shape this workflow claims to have drawn.
      acquired=area.boundary?structuredClone(area.boundary):undefined;
      // THE NAME COMES TOO, BUT ONLY ONTO A WIDGET NOBODY HAS NAMED. An imported area still
      // reading "My study area" is mislabelled in every downstream figure, so the default gives
      // way; a name somebody chose does not, and that includes the one this node was carrying
      // when the dialog opened.
      //
      // The first rule here compared the field to the NODE's label, which is what the field is
      // initialised to -- so it was true on every open and overwrote every name. Caught by
      // driving it on this project 2026-10-31: importing into "South London, the study extent"
      // silently renamed it "32 South London sub-districts".
      if(areaLabel.trim()===DEFAULT_AREA_LABEL)areaLabel=area.label;
      setTool('pan');refresh();fit();
      message(`Using \u201c${area.label}\u201d from \u201c${area.workflowName}\u201d. `
        +`It is this widget's own copy now; Apply keeps it.`);
    };
  }
  $('#area-use-bounds').onclick=()=>{try{const values=['west','south','east','north'].map(k=>( $('#area-'+k) as HTMLInputElement).value.trim()===''?NaN:Number(( $('#area-'+k) as HTMLInputElement).value));geometry=bboxPolygon(values[0],values[1],values[2],values[3]);selectionMode='bbox';setTool('pan');refresh();fit();}catch(e){message(errorMessage(e));}};
  for(const key of ['west','south','east','north'])($('#area-'+key) as HTMLInputElement).oninput=()=>{setReady(false);message('Choose Use these bounds to replace the polygon with this rectangle before applying.');};
  function fit(){const scope=geometry||context.boundary;if(scope){const b=geometryBounds(scope),bounds:L.LatLngTuple[]=[[b[1],b[0]],[b[3],b[2]]];if(context.point?.coordinates)bounds.push([context.point.coordinates[1],context.point.coordinates[0]]);map.fitBounds(bounds,{padding:[35,35],maxZoom:17});}}
  // AN ADMINISTRATIVE BOUNDARY, CHOSEN BY NAME. Experiment 14 specified this on 2026-10-06 and
  // recorded that jurisdiction selection was "not yet implemented"; A54 asks to select members
  // without forcing a union. Two steps, deliberately: CHECK the level, which fetches metadata
  // only, then download the units actually chosen. The probe of 2026-10-17 is what makes that
  // possible -- the metadata endpoint carries admUnitCount and vertex statistics and no geometry,
  // so the size is visible before anything large is fetched.
  // The summary is rebuilt whenever the selection changes. It used to be written once, with a
  // hard-coded empty list, so it read "0 of 189 ADM2 units" however many a practitioner had
  // clicked -- the dialog actively denied a selection it had in fact registered. The practitioner,
  // 2026-10-18: *"This selection does not work even if offered."*
  let summarise:typeof import('./boundary-source.js').selectionSummary|null=null;
  let pickedLevel:import('./boundary-source.js').BoundaryLevel|null=null;
  let pickedUnits:import('./boundary-source.js').BoundaryUnit[]=[];
/** Bytes a published boundary vertex costs, measured 2026-10-19 on DRC ADM2: 6,386,010 bytes over
 *  189 units averaging 774 vertices, which is 43.7. Rounded down to 40, so the estimate shown
 *  before a download is a little under rather than a little over -- a progress line that passes
 *  its own estimate is better than one that stalls short of it. */
const ESTIMATED_BYTES_PER_VERTEX=40;

/** Fetch, reporting what has arrived. The same shape the street-network client uses, and for the
 *  same reason: a multi-megabyte download with no progress is indistinguishable from a hang.
 *  `content-length` is preferred when the server sends one; the estimate is the fallback, since
 *  these files are served through a Git LFS redirect that may not declare a length.
 *
 *  The timeout is per READ, not for the whole download, so a slow connection is given as long as
 *  it needs while a stalled one is given up on. */
async function fetchWithProgress(url:string,estimate:number,onProgress:(read:number)=>void,stallMs=20000):Promise<string>{
  const response=await fetch(url);
  if(!response.ok||!response.body)throw new Error('The boundary file could not be fetched.');
  const declared=Number(response.headers.get('content-length'))||estimate;
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];
  let read=0;
  for(;;){
    const next=await Promise.race([
      reader.read(),
      new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error(
        `The boundary download stopped after ${(read/1e6).toFixed(1)} MB of about ${(declared/1e6).toFixed(1)} MB. `
        +'Nothing was changed. The study area can still be drawn.')),stallMs)),
    ]);
    if(next.done)break;
    chunks.push(next.value);read+=next.value.length;onProgress(read);
  }
  const joined=new Uint8Array(read);let offset=0;
  for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.length;}
  return new TextDecoder().decode(joined);
}

  const boundaryStatus=$('#area-boundary-status'),unitsBox=$('#area-boundary-units');
  const unitPick=$('#area-boundary-pick') as HTMLSelectElement;
  // OFFERED ONLY WHERE IT MEANS SOMETHING (2026-11-23): a level below the country, acquired from geoBoundaries. A
  // country picked at ADM0 is already its own outline, and a file read from this device says nothing about a country.
  const countryRow=$('#area-country-row'),countryBox=$('#area-country-outline') as HTMLInputElement;
  // The tick is the area's: checking another country's level to add from keeps it while the area holds an outline (0.216).
  const offerCountryOutline=(offer:boolean,keep=false)=>{countryRow.hidden=!offer;if(!offer&&!keep)countryBox.checked=false;};
  // EVERY OPENING STARTS THE PICKER EMPTY (2026-11-22). The dialog is reused, and the last study area's country, units
  // and terms stayed on screen with none of the state behind them: a unit chosen from that list belonged to no level, so
  // Use answered "Select at least one unit" and the area could not be applied. Found by the practitioner adding a
  // fourth study area (Rwanda) after South Sudan, DR Congo and Uganda.
  unitPick.replaceChildren();unitsBox.hidden=true;boundaryStatus.textContent='';$('#area-boundary-terms').textContent='';
  // An area that carries an outline opens with the box ticked, so a unit removed or added keeps the other countries'.
  countryBox.checked=!!outline;countryRow.hidden=!outline;
  ($('#area-iso') as HTMLInputElement).value='';
  // The list is filled from the bundled snapshot the moment the dialog opens, so typing
  // "Congo" offers both Congos and the practitioner picks the one they mean.
  void import('./boundary-source.js').then(({COUNTRIES,ALSO_CALLED,countryName,WORLD_CHOICE,WORLD_MAP_CHOICE})=>{
    const list=$('#area-iso-options');
    if(list.childElementCount)return;
    list.innerHTML=`<option value="${esc(WORLD_CHOICE.name)}">ADM0, 233 countries</option>`
      +`<option value="${esc(WORLD_MAP_CHOICE.name)}">Natural Earth 1:50m, 242 countries, never measured</option>`+COUNTRIES.map(c=>`<option value="${esc(c.name)}">${c.iso}</option>`).join('')
      +ALSO_CALLED.map(c=>`<option value="${esc(c.name)}">${c.iso}, ${esc(countryName(c.iso))}</option>`).join('');
  });
  $('#area-boundary-check').onclick=async()=>{
    const typed=($('#area-iso') as HTMLInputElement).value;
    const {resolveCountry,WORLD_CHOICE,WORLD_MAP_CHOICE}=await import('./boundary-source.js');
    const iso=resolveCountry(typed);
    // THE WORLD IS ITS COUNTRIES (0.210): ADM0 only, whatever level is chosen.
    if(iso===WORLD_CHOICE.iso||iso===WORLD_MAP_CHOICE.iso)($('#area-adm') as HTMLSelectElement).value='ADM0';
    const adm=($('#area-adm') as HTMLSelectElement).value;
    if(!iso){
      // "Congo" matches two countries. Refusing an ambiguous prefix is the point: silently
      // picking one would choose a different nation than the practitioner meant.
      boundaryStatus.textContent=typed.trim()
        ?`No single country matches "${typed.trim()}". Choose one from the list \u2014 more than one may start that way.`
        :'Choose a country, by name or by its three-letter code.';
      return;
    }
    unitsBox.hidden=true;offerCountryOutline(false,!!outline);pickedLevel=null;pickedUnits=[];
    // The country is NAMED, not just coded. Typing "Congo" resolves correctly to the Republic
    // of the Congo -- and somebody who meant the Democratic Republic of the Congo has to be able
    // to see that before they download a boundary a thousand kilometres from their outbreak.
    const {countryName,alsoMatching}=await import('./boundary-source.js');
    const near=alsoMatching(typed,iso);
    boundaryStatus.textContent=`Checking ${countryName(iso)} (${iso}) ${adm}\u2026`
      +(near.length?` \u2014 note: ${near.join(', ')} also match what you typed.`:'');
    try{
      const {levelUrl,readLevel,selectionSummary}=await import('./boundary-source.js');
      // HELD IN THE BOUNDARIES REPOSITORY, read from there, pinned and checked, before geoBoundaries is asked (2026-11-20).
      const {heldLevel,heldDescription,heldShapes,heldPartsUrl}=await import('./boundaries-held.js');
      // Where the held copy cannot be read (GitHub unreachable, a file not as pinned), geoBoundaries is asked instead.
      let held=iso===WORLD_MAP_CHOICE.iso?undefined:heldLevel(iso,adm),heldPayload:unknown;
      const world=iso===WORLD_MAP_CHOICE.iso?await (await import('./boundaries-held.js')).heldWorldMap((read,total)=>{
        boundaryStatus.textContent=`Reading Natural Earth's countries from the boundaries Fieldwork holds \u2014 `
          +`${(read/1e6).toFixed(1)} MB of ${(total/1e6).toFixed(1)} MB\u2026`;})
        :iso===WORLD_CHOICE.iso?await (await import('./boundaries-held.js')).heldWorld((read,total)=>{
        boundaryStatus.textContent=`Reading the world's countries from the boundaries Fieldwork holds \u2014 `
          +`${(read/1e6).toFixed(1)} MB of ${(total/1e6).toFixed(1)} MB\u2026`;}):undefined;
      if(held)try{heldPayload=await heldDescription(held);}catch{held=undefined;}
      const response=held||world?undefined:await fetch(levelUrl(iso,adm));
      const described=world?world.level:held?readLevel(iso,adm,heldPayload):response!.ok?readLevel(iso,adm,await response!.json()):null;
      const level=described&&held?{...described,geoJsonUrl:heldPartsUrl(held)}:described;
      if(!level){
        // Nigeria publishes no ADM3. An absent level is an ANSWER, not a failed request, and
        // saying so is what stops a practitioner retrying a thing that cannot work.
        boundaryStatus.textContent=`${countryName(iso)} (${iso}) publishes no ${adm}. Try a higher level.`
          +(near.length?` Note: ${near.join(', ')} also match what you typed.`:'');return;
      }
      pickedLevel=level;
      const checked=(await import('./boundary-levels.js')).levelCheck(iso,level);
      // The SIZE, before the wait rather than after it. The level check exists so a practitioner
      // can see how large a level is first, and it reported "189 units, 774 vertices each on
      // average" without ever turning that into megabytes. DRC ADM2 is 6,386,010 bytes and took
      // 15.3 seconds on a fast connection, measured 2026-10-19 -- during which this dialog said
      // "Downloading the shapes next." and nothing else, with no progress and no timeout. The
      // practitioner, reasonably: *"This one broke -- I cannot select an ADM unit."* It had not
      // broken. It was working and saying nothing, which is indistinguishable.
      //
      // `selectionSummary(level,[])` is kept for the licence and the vintage but its leading
      // count is dropped here: "0 of 189 ADM2 units" before anything has been chosen reads as a
      // failure to find them.
      const estimate=level.units*level.meanVertices*ESTIMATED_BYTES_PER_VERTEX;
      const summary=selectionSummary(level,[]).replace(/^\d+ of /,'');
      const describe=(lead:string)=>`${lead} \u00b7 ${level.units} units \u00b7 ${level.meanVertices} vertices each on average \u00b7 ${summary} ${checked}`;
      boundaryStatus.textContent=describe(`Downloading about ${(estimate/1e6).toFixed(1)} MB of shapes\u2026`);
      const shapes=world?world.shapes:held
        ?await heldShapes(held,(read,total)=>{boundaryStatus.textContent=`Reading ${countryName(iso)} ${adm} from the boundaries Fieldwork holds \u2014 `
          +`${(read/1e6).toFixed(1)} MB of ${(total/1e6).toFixed(1)} MB\u2026`;})
        :await fetchWithProgress(level.geoJsonUrl,estimate,read=>{
        boundaryStatus.textContent=`Downloading ${countryName(iso)} ${adm} shapes \u2014 `
          +`${(read/1e6).toFixed(1)} MB of about ${(estimate/1e6).toFixed(1)} MB\u2026`;
      });
      const {readUnits}=await import('./boundary-source.js');
      pickedUnits=readUnits(level,JSON.parse(shapes));
      offerUnits((await import('./boundary-source.js')).unitOptions(pickedUnits));
      unitsBox.hidden=false;offerCountryOutline(!/^ADM0/i.test(level.level)&&!!level.iso);
      // The SIZE stays on screen rather than flashing past. It is the thing that makes
      // "only the boundaries we need" a decision the practitioner can take, and a message that
      // is replaced as soon as the download finishes is a message they may never read.
      summarise=selectionSummary;
      showSelection();
      // THE COUNTRY, as soon as its units are known. There is no country outline to fit before
      // the download -- the bundled list carries names and codes, not geometry -- so the extent
      // of every unit at this level is the country's extent.
      lookAt(pickedUnits);
      // The near miss OUTLIVES the lookup. Putting "another country also matches what you typed"
      // in the transient checking message meant it was replaced the instant the download
      // finished -- the second time in this dialog that the one thing worth reading disappeared
      // before it could be read.
      // AND IT SAYS THE DOWNLOAD FINISHED. The practitioner, 2026-10-20: *"What's missing is the
      // feedback that the download completed."* A first attempt announced it in a line of its
      // own, which the next assignment replaced in the same task -- it flashed for milliseconds,
      // and feedback nobody can read is not feedback. It belongs in the sentence that stays.
      boundaryStatus.textContent=`Downloaded ${(shapes.length/1e6).toFixed(1)} MB \u00b7 ${countryName(iso)} (${iso}) `
        +`\u00b7 ${pickedUnits.length} units ready. Choose the ones you need.`
        +(near.length?` Note: ${near.join(', ')} also match what you typed.`:'')+` ${checked}`;
    }catch{boundaryStatus.textContent='That boundary could not be reached. The study area can still be drawn.';}
  };
  // Each option's value is the unit's id where ids are unique, its position otherwise (`unitOptions`), so a choice
  // is found by value. The label is text, set as text: a geoBoundaries name is data, not markup.
  let offered:{value:string;label:string}[]=[];
  function offerUnits(options:{value:string;label:string}[]){
    offered=options;
    unitPick.replaceChildren(...options.map(o=>{const el=document.createElement('option');el.value=o.value;el.textContent=o.label;return el;}));
  }
  function chosenUnits(){return [...unitPick.selectedOptions].map(o=>pickedUnits[offered.findIndex(x=>x.value===o.value)]).filter(Boolean);}
  // THE MAP FOLLOWS THE CHOICE. The practitioner, 2026-10-18: *"if I select the country the map
  // should go there, and if I select an ADM unit, the map should go there, less friction."* The
  // dialog could sit over Gaborone while a practitioner picked units in the DRC, which left them
  // choosing a study area they could not see.
  //
  // This moves the CAMERA only; it commits no geometry. Nothing is applied to the node until
  // "Use the selected units", so looking somewhere is not the same as choosing it.
  function lookAt(units:readonly {geometry:Boundary}[]){
    let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;
    for(const u of units){
      const [w,s2,e,n]=geometryBounds(u.geometry);
      if(w<west)west=w; if(e>east)east=e;
      if(s2<south)south=s2; if(n>north)north=n;
    }
    if(!Number.isFinite(west)||!Number.isFinite(south))return;
    map.fitBounds([[south,west],[north,east]],{padding:[35,35],maxZoom:17});
    // The extent the camera was sent to, recorded on the element. Leaflet keeps its view in a
    // closure, so without this there is nothing outside the map that can state where it is --
    // neither a test nor anyone reading the DOM to find out why they are looking at Gaborone.
    const el=$('#area-map');
    el.dataset.lookingAt=`${west.toFixed(4)},${south.toFixed(4)},${east.toFixed(4)},${north.toFixed(4)}`;
  }
  // Naming what is selected, not just counting it: with 189 units in a six-row list, "1 of 189"
  // still leaves open WHICH one, and Bunia (a city) sits beside Irumu (a territory a hundred
  // times larger) under the same ADM2 label.
  function showSelection(){
    if(!pickedLevel||!summarise)return;
    const chosen=chosenUnits();
    const names=chosen.length
      ? ` \u00b7 ${chosen.slice(0,4).map(u=>u.name).join(', ')}${chosen.length>4?` and ${chosen.length-4} more`:''}`
      : ' \u00b7 none chosen yet';
    $('#area-boundary-terms').textContent=
      `${pickedLevel.meanVertices} vertices each on average \u00b7 ${summarise(pickedLevel,chosen)}${names}`;
  }
  unitPick.onchange=()=>{showSelection();const chosen=chosenUnits();if(chosen.length)lookAt(chosen);};
  /** A BOUNDARY FILE THE PRACTITIONER ALREADY HAS, feeding the same unit picker.
   *
   *  Everything after this point is the downloaded path unchanged: the same multi-select, the
   *  same vertex budget, the same "use the selected units" button that assembles the parts. The
   *  only thing a file lacks is what geoBoundaries would have told us about terms, so
   *  `localBoundaryLevel` states "not stated" rather than inventing a licence.
   *
   *  No size limit beyond what the existing budget already imposes further down: a file is
   *  already on the device, so there is no download to spare and no reason to refuse by bytes
   *  what the vertex path will refuse by vertices with a better message. */
  /** WHAT THE BOUNDARY REPAIR REMOVED, said where the units are offered. */
  const repairSaid=(units:readonly import('./boundary-source.js').BoundaryUnit[])=>{
    const all=units.flatMap(u=>(u.repairs??[]).map(r=>({...r,unit:u.name})));
    const repeated=all.filter(r=>r.kind==='repeated').length,spikes=all.filter(r=>r.kind==='spike');
    return (repeated?` \u00b7 ${repeated} repeated ${repeated===1?'vertex':'vertices'} removed, each the same point as the one before it`:'')
      +(spikes.length?` \u00b7 ${spikes.length} zero-width spike${spikes.length===1?'':'s'} removed, in ${[...new Set(spikes.map(r=>r.unit))].join(', ')}, enclosing no area`:'');};
  $('#area-file-pick').onclick=()=>$('#area-file-input').click();
  // THE FILE CHOSEN, kept while the dialog is open so another of a GeoPackage's polygon layers can be read from it
  // (2026-12-25, gis-1: Study area read GeoJSON only, though Polygon layer already read GeoPackages).
  let fileChosen:{name:string;bytes:Uint8Array}|undefined;
  const readFile=async(layer?:string)=>{
    const status=$('#area-file-status');
    if(!fileChosen)return;
    const file=fileChosen;
    try{
      status.textContent=`Reading ${file.name}\u2026`;
      const {unitsFromFile,localBoundaryLevel}=await import('./boundary-source.js');
      const {polygonCollectionOf}=await import('./vector-files.js');
      const read=await polygonCollectionOf(file.bytes,layer);
      const parsed=read.collection as {features?:unknown[]};
      const row=$('#area-file-layer-row'),pick=$('#area-file-layer');
      row.hidden=read.layers.length<2;
      pick.replaceChildren(...read.layers.map(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;o.selected=n===read.layer;return o;}));
      const key=$('#area-file-name-key').value.trim()||'name';
      const level=localBoundaryLevel(file.name,parsed.features?.length??0);
      pickedUnits=unitsFromFile(parsed,key,level.boundaryID);
      pickedLevel=level;
      offerUnits((await import('./boundary-source.js')).unitOptions(pickedUnits));
      unitsBox.hidden=false;offerCountryOutline(false);
      const from=read.layer?`${file.name}, layer ${read.layer}`:file.name;
      summarise=(_l,chosen)=>`${chosen.length} of ${pickedUnits.length} boundaries from ${from} \u00b7 licence not stated here`;
      showSelection();
      lookAt(pickedUnits);
      const skipped=(parsed.features?.length??0)-pickedUnits.length;
      status.textContent=`${pickedUnits.length} boundaries read from ${from}`
        +(skipped>0?` \u00b7 ${skipped} feature${skipped===1?'':'s'} skipped, not a polygon`:'')
        +repairSaid(pickedUnits)
        +` \u00b7 named by "${key}" \u00b7 select the ones your study covers`;
    }catch(error){
      // The file stays chosen-but-unused rather than half-applied: nothing has touched the
      // geometry yet, so the area on screen is still whatever it was.
      status.textContent=errorMessage(error);
    }
  };
  $('#area-file-input').onchange=async e=>{
    const input=e.currentTarget as HTMLInputElement;
    const file=input.files?.[0];
    if(!file)return;
    try{fileChosen={name:file.name,bytes:new Uint8Array(await file.arrayBuffer())};await readFile();}
    finally{input.value='';}
  };
  $('#area-file-layer').onchange=e=>{void readFile((e.currentTarget as HTMLSelectElement).value);};
  // A REFUSAL IS SAID WHERE THE PRACTITIONER IS LOOKING, as well as under the unit list. Uganda at ADM0, 2026-11-05:
  // refused in a muted line under the list while the map moved to Uganda and drew nothing, which read as nothing having
  // happened. The dialog's own status line carries it too, as an alert.
  const refuse=(text:string)=>{$('#area-boundary-terms').textContent=text;message(text);
    $('#area-feedback').classList.add('clip-preview-error');$('#area-feedback').setAttribute('role','alert');};
  /** THE COUNTRY OUTLINE, WHERE IT WAS ASKED FOR: the same release the units came from, its simplified geometry.
   *  A failure here loses the outline and nothing else -- the units are what the practitioner came for, and an
   *  outline drawn for context is not worth refusing them over.
   *
   *  EVERY COUNTRY THE AREA STATES (0.216). Over the COD and SSD border provinces only South Sudan was outlined: the
   *  outline was read for the level last picked. Each country is read once, keeps its own licence (the first in
   *  `provenance`, the rest in `others`), and its parts join the outline. */
  const outlineRead=new Map<string,{parts:Position[][][];provenance:BoundaryProvenance}>();
  /** ONE READING AT A TIME, AND APPLY WAITS FOR IT (0.219). Remove read the remaining countries' outline without
   *  waiting, and Apply saved the outline held at that moment: pressed during the reading, the removed country's. */
  let outlineReading:Promise<void>=Promise.resolve();
  function readCountryOutlineIfAsked(countries?:string[]):Promise<void>{
    const next=outlineReading.then(()=>readOutlineNow(countries),()=>readOutlineNow(countries));
    outlineReading=next;return next;
  }
  async function readOutlineNow(countries?:string[]):Promise<void>{
    const {publishedRings,levelUrl,readCountryOutline,iso3Of}=await import('./boundary-source.js');
    // Named, for units about to be used: they must be below the country. Otherwise every country the area holds
    // units of below ADM0, whichever level was picked last, or none.
    const isos=countries
      ?(pickedLevel&&!/^ADM0/i.test(pickedLevel.level)?countries:[])
      :[...new Set((acquired?.levels??(acquired?[levelOf(acquired)]:[]))
        .filter(l=>!/-ADM0-/i.test(l.boundaryID??'')).map(l=>iso3Of(l)).filter((c):c is string=>!!c))];
    if(!countryBox.checked||!isos.length){outline=undefined;return;}
    let reading='';
    try{
      const read=[];
      for(const iso of isos){
        let got=outlineRead.get(iso);
        if(!got){
          reading=iso;
          $('#area-feedback').textContent='Reading the country outline\u2026';
          const record=readCountryOutline(iso,await (await fetch(levelUrl(iso,'ADM0'))).json());
          if(!record)throw new Error('this release publishes no simplified outline for the country');
          const payload=await (await fetch(record.geoJsonUrl)).json() as {features?:{geometry?:unknown}[]};
          const rings=publishedRings(payload.features?.[0]?.geometry);
          if(!rings)throw new Error('the outline carries no usable rings');
          const own:Boundary=rings.parts.length>1?{type:'MultiPolygon',coordinates:rings.parts}:{type:'Polygon',coordinates:rings.rings};
          got={parts:rings.parts,provenance:{boundaryID:record.boundaryID,unitID:record.boundaryID,unitName:record.name,
            source:record.source,licence:record.licence,licenceSource:record.licenceSource,
            yearRepresented:record.yearRepresented,canonical:record.canonical,
            retrievedFrom:record.geoJsonUrl,retrievedAt:new Date().toISOString(),
            vertices:rings.vertices,publishedHash:boundaryFingerprint(own)}};
          outlineRead.set(iso,got);
        }
        read.push(got);
      }
      const parts=read.flatMap(r=>r.parts);
      outline={geometry:parts.length>1?{type:'MultiPolygon',coordinates:parts}:{type:'Polygon',coordinates:parts[0]!},
        provenance:read[0]!.provenance,...(read.length>1?{others:read.slice(1).map(r=>r.provenance)}:{})};
    }catch(error){outline=undefined;countryBox.checked=false;
      $('#area-feedback').textContent=`The country outline${isos.length>1&&reading?` of ${countryName(reading)}`:''} could not be read (${errorMessage(error)}). The units are unaffected.`;}
  }
  // TICKED OR UNTICKED AFTER THE UNITS ARE IN USE (the practitioner, 2026-12-03: "selecting country outline does not show
  // the country outline in the preview"): the outline is read or let go at once and the preview redrawn, rather than
  // waiting for the units to be used again.
  countryBox.onchange=()=>{void (async()=>{
    if(!acquired){outline=undefined;refresh();return;}
    await readCountryOutlineIfAsked();refresh();})();};
  /** Takes the units chosen as the area. "Use" replaces the area with them; "Add to the area" keeps what is there. */
  const takeUnits=async(chosen=chosenUnits(),adding=false)=>{
    if(!pickedLevel||!chosen.length){refuse('Select at least one unit.');return;}
    {
      // The same silence as Apply, in the phase WebKit spends it in: measured 2026-10-20, taking
      // North Kivu's 16,548 vertices through this button costs 7.7 s in WebKit and 0.1 s in
      // Chromium, while Apply costs 7.9 s in Chromium and little in WebKit. The work is the same
      // and the engines schedule it differently, so both phases have to say what they are doing.
      const chosenVertices=chosen.reduce((n,unit)=>{
        const g=unit.geometry as {type:string;coordinates:unknown};
        const rings=g.type==='Polygon'?g.coordinates as Position[][]:(g.coordinates as Position[][][]).flat();
        return n+rings.reduce((m,ring)=>m+ring.length,0);},0);
      if(chosenVertices>2000){
        $('#area-feedback').textContent=`Drawing ${chosen.length===1?chosen[0].name:`${chosen.length} units`} \u2014 ${chosenVertices.toLocaleString()} vertices\u2026`;
        await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      }
      const {publishedRings,publishedNote}=await import('./boundary-source.js');
      // Added units are outlined once they have joined the area, with every country it then states.
      if(!adding)await readCountryOutlineIfAsked([pickedLevel.iso]);
      // ONE unit gets its OWN OUTLINE, AS PUBLISHED. "Selecting Bunia gave me a square not the
      // jurisdictional polygon" -- it did, because a bounding box was the shortcut for combining
      // several, and it was applied even to one. A box includes ground that is not in the
      // jurisdiction, which for an outbreak investigation is the difference between a district
      // and the land round it.
      //
      // Nothing is simplified to fit a vertex count any more. Simplifying preserved area to
      // within 0.05% while moving up to 0.82% of a unit to the other side of its own edge, and
      // membership at the edge is exactly what an outbreak question asks about
      // (docs/research/vertex-contract-probe-2026-10-18.md). The budget is bytes now, so an
      // outline is either admitted whole or refused with its size named.
      if(chosen.length===1){
        const rings=publishedRings(chosen[0].geometry);
        if(!rings){refuse('That unit carries no usable outline.');return;}
        // EVERY PART, as published: one unit with islands is a MultiPolygon, not its mainland.
        try{geometry=validatePublishedGeometry(rings.parts.length>1?{type:'MultiPolygon',coordinates:rings.parts}:{type:'Polygon',coordinates:rings.rings});}
        catch(e){refuse(`${chosen[0].name}: ${errorMessage(e)}`);return;}
        acquired={boundaryID:pickedLevel!.boundaryID,unitID:chosen[0].id,unitName:chosen[0].name,
          source:pickedLevel!.source,licence:pickedLevel!.licence,licenceSource:pickedLevel!.licenceSource,
          yearRepresented:pickedLevel!.yearRepresented,canonical:pickedLevel!.canonical,
          retrievedFrom:pickedLevel!.geoJsonUrl,retrievedAt:new Date().toISOString(),
          units:rings.parts.map(()=>({id:chosen[0].id,name:chosen[0].name,...(chosen[0].code?{code:chosen[0].code}:{})})),
          vertices:rings.vertices,publishedHash:boundaryFingerprint(geometry)};
        selectionMode='polygon';setTool('pan');refresh();fit();
        $('#area-boundary-terms').textContent=
          `${publishedNote(chosen[0].name,rings)} \u00b7 ${pickedLevel!.source} \u00b7 ${pickedLevel!.boundaryID} \u00b7 ${pickedLevel!.licence}`;
        return;
      }
      // SEVERAL UNITS ARE SEVERAL PARTS, each as published. They used to collapse to a bounding
      // box around all of them -- a shape belonging to none, and the practitioner reported it
      // twice -- and that was only ever because a study area could hold one polygon. It can hold
      // several now, so there is nothing left to collapse.
      const parts:[number,number][][][]=[];
      const kept:typeof chosen=[],owners:typeof chosen=[];
      for(const u of chosen){
        const r=publishedRings(u.geometry);
        // Each unit's every part. `owners[i]` is the unit part i belongs to, so a unit of several parts names each.
        if(r){kept.push(u);for(const part of r.parts){parts.push(part);owners.push(u);}}
      }
      if(!parts.length){refuse('Those units carry no usable outline.');return;}
      try{geometry=validatePublishedGeometry({type:'MultiPolygon',coordinates:parts});}
      catch(e){
        // THE UNIT AT FAULT, named alone: one spike in Bonthe was reported against all sixteen districts (2026-11-09).
        const faulty=kept.filter(u=>{try{validatePublishedGeometry({type:'MultiPolygon',coordinates:parts.filter((_,i)=>owners[i]===u)});return false;}catch{return true;}});
        refuse(`${(faulty.length?faulty:kept).map(u=>u.name).join(', ')}: ${errorMessage(e)}`);return;}
      selectionMode='polygon';
      acquired={boundaryID:pickedLevel!.boundaryID,unitID:kept.map(u=>u.id).join(' '),
        unitName:kept.map(u=>u.name).join(', '),source:pickedLevel!.source,licence:pickedLevel!.licence,
        licenceSource:pickedLevel!.licenceSource,yearRepresented:pickedLevel!.yearRepresented,
        canonical:pickedLevel!.canonical,retrievedFrom:pickedLevel!.geoJsonUrl,
        retrievedAt:new Date().toISOString(),
        // IN THE ORDER THE PARTS WERE BUILT, so units[i] names part i. `kept` is pushed beside
        // `parts` above and skips any unit with no usable outline, which is what keeps the two
        // in step. Without this the only record of which ring is which was the comma-joined
        // unitName, and a figure could not be joined to a boundary.
        units:owners.map(u=>({id:u.id,name:u.name,...(u.code?{code:u.code}:{})})),
        // VERTICES AS PUBLISHED: those kept and those the repair removed, which are listed by unit and position.
        vertices:parts.reduce((n,rings)=>n+rings.reduce((m,r)=>m+r.length-1,0),0)+kept.reduce((n,u)=>n+(u.repairs?.length??0),0),
        ...(kept.some(u=>u.repairs?.length)?{repairs:kept.flatMap(u=>(u.repairs??[]).map(r=>({unit:u.name,kind:r.kind,at:r.at})))}:{}),
        publishedHash:boundaryFingerprint(geometry),
        ...(pickedLevel!.cartographic?{cartographic:pickedLevel!.cartographic}:{})};
      setTool('pan');refresh();fit();
      const dropped=chosen.length-kept.length;
      $('#area-boundary-terms').textContent=
        `${kept.map(u=>u.name).join(', ')} \u00b7 ${kept.length} outlines as published${repairSaid(kept)?`, repaired${repairSaid(kept)}`:''}, `
        +`${parts.reduce((n,rings)=>n+rings.reduce((m,r)=>m+r.length-1,0),0)} vertices`
        +`${dropped?`, ${dropped} unit${dropped===1?'':'s'} carried no usable outline`:''} \u00b7 `
        +`${pickedLevel!.source} \u00b7 ${pickedLevel!.boundaryID} \u00b7 ${pickedLevel!.licence}`;
    }
  };
  $('#area-boundary-use').onclick=()=>{void takeUnits();};
  /** ADD TO THE AREA (0.215): the units chosen join the parts already there, from this level or another country's, each
   *  keeping its own level, source and licence. The practitioner, 2026-12-04, routing from Juba into Ituri: two study
   *  areas joined through a Polygon layer were no longer a study area, so Street network could not take them. A unit
   *  already in the area is not added twice. */
  $('#area-boundary-add').onclick=()=>{void (async()=>{
    const before=acquired&&geometry?{acquired:structuredClone(acquired),geometry:structuredClone(geometry)}:undefined;
    if(!before||!pickedLevel){refuse('There is no area to add to yet: use the units first.');return;}
    const levelsBefore=before.acquired.levels??[levelOf(before.acquired)];
    const held=new Set(unitsOf(before.acquired,before.geometry).map(u=>`${levelsBefore[u.level??0]?.boundaryID} ${u.id}`));
    const chosen=chosenUnits(),fresh=chosen.filter(u=>!held.has(`${pickedLevel!.boundaryID} ${u.id}`));
    if(!chosen.length){refuse('Select at least one unit.');return;}
    if(!fresh.length){refuse(`${chosen.map(u=>u.name).join(', ')||'Those units'} ${chosen.length===1?'is':'are'} already in the area.`);return;}
    const mark=acquired;
    await takeUnits(fresh,true);
    if(acquired===mark||!acquired||!geometry)return;
    const next=acquired,nextGeometry=geometry;
    const levels=[...levelsBefore];let at=levels.findIndex(l=>l.boundaryID===next.boundaryID);
    if(at<0){levels.push(levelOf(next));at=levels.length-1;}
    const units=[...unitsOf(before.acquired,before.geometry).map(u=>({...u,level:u.level??0})),
      ...unitsOf(next,nextGeometry).map(u=>({...u,level:at}))];
    const combined:Boundary={type:'MultiPolygon',coordinates:[...partsOf(before.geometry),...partsOf(nextGeometry)]};
    try{validatePublishedGeometry(combined);}
    catch(e){acquired=before.acquired;geometry=before.geometry;await readCountryOutlineIfAsked();refresh();refuse(errorMessage(e));return;}
    const distinct=(values:string[])=>[...new Set(values.filter(Boolean))].join('; ');
    const named=[...new Map(units.map(u=>[`${u.level} ${u.id}`,u])).values()];
    const repairs=[...(before.acquired.repairs??[]),...(next.repairs??[])];
    acquired={...before.acquired,unitID:named.map(u=>u.id).join(' '),unitName:named.map(u=>u.name).join(', '),
      source:distinct(levels.map(l=>l.source)),licence:distinct(levels.map(l=>l.licence)),
      licenceSource:distinct(levels.map(l=>l.licenceSource)),units,levels:levels.length>1?levels:undefined,
      vertices:before.acquired.vertices+next.vertices,...(repairs.length?{repairs}:{}),
      publishedHash:boundaryFingerprint(combined)};
    if(!acquired.levels)delete acquired.levels;
    geometry=combined;await readCountryOutlineIfAsked();refresh();fit();
    $('#area-boundary-terms').textContent=`${named.map(u=>u.name).join(', ')} \u00b7 ${named.length} units as published, `
      +`from ${levels.map(l=>`${l.boundaryID} (${l.source}, ${l.licence})`).join(' and ')}`;
  })();};
  /** REMOVED FROM THE AREA (0.215). The practitioner, 2026-12-05: "For study area with selected units we should be able
   *  to remove some of what we added if the study ends up being too big." Each unit in the area is listed once; the
   *  ticked ones go with every part of theirs, and a level no unit is left from goes with them, its source and licence
   *  too. At least one unit stays: an area is started again with Use. */
  function heldUnits(){
    if(!acquired||!geometry)return [];
    const levels=acquired.levels??[levelOf(acquired)];
    return [...new Map(unitsOf(acquired,geometry).map(u=>[`${u.level??0} ${u.id}`,{key:`${u.level??0} ${u.id}`,name:u.name,
      level:levels[u.level??0]}])).values()];
  }
  function drawHeld(){
    const box=document.querySelector<HTMLElement>('#area-held');if(!box)return;
    const units=heldUnits();box.hidden=units.length<2;
    if(box.hidden)return;
    const list=box.querySelector<HTMLElement>('#area-held-list')!;
    const ticked=new Set([...list.querySelectorAll<HTMLInputElement>('input:checked')].map(i=>i.value));
    list.innerHTML=units.map((u,i)=>`<label class="check"><input type="checkbox" id="area-held-${i}" value="${esc(u.key)}"${ticked.has(u.key)?' checked':''}> `
      +`${esc(u.name)} \u00b7 ${esc(u.level?.boundaryID??'')}</label>`).join('');
  }
  $('#area-boundary-remove').onclick=()=>{
    if(!acquired||!geometry)return;
    const gone=new Set([...document.querySelectorAll<HTMLInputElement>('#area-held-list input:checked')].map(i=>i.value));
    const held=heldUnits();
    if(!gone.size){refuse('Tick the units to remove.');return;}
    if(held.every(u=>gone.has(u.key))){refuse('At least one unit stays in the area. To start again, use the units you want.');return;}
    const levels=acquired.levels??[levelOf(acquired)];
    const parts=partsOf(geometry),units=unitsOf(acquired,geometry).map(u=>({...u,level:u.level??0}));
    const keep=units.map(u=>!gone.has(`${u.level} ${u.id}`));
    const used=[...new Set(units.filter((_,i)=>keep[i]).map(u=>u.level))].sort((a,b)=>a-b);
    const nextLevels=used.map(l=>levels[l]!),renumber=new Map(used.map((l,i)=>[l,i]));
    const kept=units.filter((_,i)=>keep[i]).map(u=>({...u,level:renumber.get(u.level)!}));
    const keptParts=parts.filter((_,i)=>keep[i]);
    const next:Boundary=keptParts.length>1?{type:'MultiPolygon',coordinates:keptParts}:{type:'Polygon',coordinates:keptParts[0]!};
    const named=[...new Map(kept.map(u=>[`${u.level} ${u.id}`,u])).values()];
    const names=new Set(kept.flatMap(u=>[u.id,u.name]));
    const repairs=(acquired.repairs??[]).filter(r=>names.has(r.unit));
    const distinct=(values:string[])=>[...new Set(values.filter(Boolean))].join('; ');
    const first=nextLevels[0]!;
    const one=nextLevels.length===1;
    acquired={...acquired,boundaryID:first.boundaryID,
      source:one?first.source:distinct(nextLevels.map(l=>l.source)),licence:one?first.licence:distinct(nextLevels.map(l=>l.licence)),
      licenceSource:one?first.licenceSource:distinct(nextLevels.map(l=>l.licenceSource)),yearRepresented:first.yearRepresented,
      canonical:first.canonical,retrievedFrom:first.retrievedFrom,retrievedAt:first.retrievedAt,
      unitID:named.map(u=>u.id).join(' '),unitName:named.map(u=>u.name).join(', '),
      units:one?kept.map(({level:_,...u})=>u):kept,levels:one?undefined:nextLevels,
      vertices:keptParts.reduce((n,rings)=>n+rings.reduce((m,r)=>m+r.length-1,0),0)+repairs.length,
      repairs:repairs.length?repairs:undefined,publishedHash:boundaryFingerprint(next)};
    if(first.cartographic)acquired.cartographic=first.cartographic;else delete acquired.cartographic;
    for(const k of ['levels','repairs'] as const)if(acquired[k]===undefined)delete acquired[k];
    geometry=next;refresh();fit();
    // A country none of whose units is left loses its outline.
    void readCountryOutlineIfAsked().then(()=>refresh());
    $('#area-boundary-terms').textContent=`${named.map(u=>u.name).join(', ')} \u00b7 ${named.length} unit${named.length===1?'':'s'} as published, `
      +`from ${nextLevels.map(l=>`${l.boundaryID} (${l.source}, ${l.licence})`).join(' and ')}`;
  };
  $('#area-fit').onclick=fit;
  /** Applying a published boundary is SLOW and was silent.
   *
   *  "I tried to download North Kivu ADM1 study area and I think process hangs." It does not
   *  hang. Measured 2026-10-20 with the level served from a fixture: the download and the unit
   *  list take 0.5 s, choosing takes 0.1 s, and APPLY takes 7.6 s -- North Kivu is 16,548
   *  vertices admitted whole, and every step that follows walks them. Seven seconds with a frozen
   *  dialog, nothing disabled and no message is indistinguishable from a crash, which is the
   *  lesson the download itself learned in October and this surface had not.
   *
   *  Each phase says what it is doing and yields to the browser so the words appear. That does
   *  not make it faster: it makes it legible, and it tells a practitioner where the time went. */
  const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  applying=async()=>{
    const vertices=!geometry?0:(geometry.type==='Polygon'
      ?(geometry.coordinates as Position[][]).reduce((n,ring)=>n+ring.length,0)
      :(geometry.coordinates as Position[][][]).reduce((n,part)=>n+part.reduce((m,ring)=>m+ring.length,0),0));
    const heavy=vertices>2000;
    try{
      await outlineReading.catch(()=>{});
      if(heavy){message(`Checking the outline \u2014 ${vertices.toLocaleString()} vertices\u2026`);await paint();}
      validateOutline(geometry);validateClip();
      if(heavy){message('Writing the facts for this area\u2026');await paint();}
      studyAreaN3({id:node.id,params:currentParams()});
      if(heavy){message('Saving it to this device\u2026');await paint();}
      const stated:AreaStated|undefined=aboutDraft?{countries:statedCountry()?[]:[...aboutDraft.countries],
        ...(aboutDraft.unitName.trim()?{unitName:aboutDraft.unitName.trim()}:{})}:undefined;
      if(onApply(structuredClone(currentParams()),structuredClone(clipOptions),stated)===false)
        throw new Error((context.refusal??(m=>m))(context.clip
          ?'Clip parameters could not be saved. Retry Apply.'
          :'Study area could not be saved. Retry Apply.'));
      // No "applied in N s" here: this panel closes in the same breath, so the confirmation is
      // raised on the canvas instead, where the practitioner is afterwards.
      return true;
    }catch(e){message(errorMessage(e));throw e;}
  };
  window.addEventListener('offline',tileStatus);window.addEventListener('online',tileStatus);
  let layoutTimer:ReturnType<typeof setTimeout>;
  teardown=()=>{about?.remove();about=null;clearTimeout(layoutTimer);window.removeEventListener('offline',tileStatus);window.removeEventListener('online',tileStatus);map.stop();map.remove();rasterControls?.remove();boxControls.remove();projectAreas?.remove();};
  drawAbout();setTool('pan');refresh();dialog.querySelector('.area-draft')!.scrollTop=0;layoutTimer=setTimeout(()=>{if(dialog.open){map.invalidateSize();fit();}},0);
  // WHAT IS HELD WHEN THE DIALOG OPENS, so Cancel asks only when the area or what it states has changed since.
  held=snapshot();dialog.addEventListener('input',changed);dialog.addEventListener('change',changed);
  }
}

/** The level an area acquired from one level was taken from. */
function levelOf(a:NonNullable<DrawnParams['boundary']>):import('./types.js').BoundaryLevel{
  return {boundaryID:a.boundaryID,source:a.source,licence:a.licence,licenceSource:a.licenceSource,yearRepresented:a.yearRepresented,
    canonical:a.canonical,retrievedFrom:a.retrievedFrom,retrievedAt:a.retrievedAt,...(a.cartographic?{cartographic:a.cartographic}:{})};
}
/** Each part's unit, in part order; an area saved before units were kept names its one unit for every part. */
function unitsOf(a:NonNullable<DrawnParams['boundary']>,g:Boundary):NonNullable<NonNullable<DrawnParams['boundary']>['units']>{
  return a.units??partsOf(g).map(()=>({id:a.unitID,name:a.unitName}));
}
