import {fileDigest} from './sha256-stream.js';
import {drawableGrid} from './raster-drawable.js';
import {MAX_IMAGE_SIDE} from './raster-panels.js';
import {RASTER_SOURCE_FIELDS,validateRasterProvenance,WORLDPOP_BOTSWANA,WORLDPOP_BOTSWANA_FILENAME} from './raster-provenance.js';
import type {RasterProvenance} from './raster-provenance.js';
import type {Boundary,Position,Workflow,WorkflowNode} from './types.js';
import {escapeHtml} from './html-escape.js';
import {type OwnInspector,type StepKit} from './inspector-kit.js';
import {geometryBounds} from './study-area.js';
import {levelColumnFor,levelColumnsOf} from './contour-levels.js';
import type {RasterAsset,RasterGrid,RasterMetadata} from './raster.js';
import {rasterImage,rasterImageFactor,scaleKeySvg,scaleWords} from './raster-image.js';
import {rasterClassesSaid} from './raster-panels.js';
import {reliefWords} from './relief.js';
export {rasterImage} from './raster-image.js';
import {inspectRaster,rasterWindow,readRasterWindow,encodeRaster,savedWindowCells,rasterOverhang,overhangSentence,rasterFileByteLimit,MAX_RASTER_CELLS,overWindowLimit,reductionFactor,reduceWindow,rasterOverviews,chooseLevelForBoundary,overviewSuitsMeasure,cellSaid} from './raster.js';
import {sessionFiles,belowLevelOf} from './raster-workflow.js';
import {rasterUnitsOf} from './raster-units.js';
import {rasterMeasure} from './raster-panels.js';
import {contentHash} from './project-files.js';
import {isNetcdf,inspectNetcdf,readNetcdfWindow,type NetcdfGrid} from './netcdf-raster.js';
import {storePDFs} from './evidence-storage.js';
import {openConfigDialog} from './config-dialog.js';
import {exampleCarrying} from './example-windows.js';
import {planTiles,readTiles,reachesArea,tilesSentence,tileMapLabels,uncoveredSentence,tileFrame,inTileFrame,tilesExtent,tileLonLatBounds,type TilePlan} from './raster-tiles.js';
import {pooledBreaks,type PanelScale} from './raster-panels.js';
import {rasterValues,type RasterValues} from './raster.js';

const esc=escapeHtml;

/** RASTER INPUT, CONFIGURED (experiment 186, 2026-11-11): where to get a file, the file or its address, the variable of a
 *  NetCDF grid, the margin, and the source's citation, in the standard dialog. Apply reads the window and keeps it.
 *  The file is held here, outside the controls, because a redraw empties a file input; a read that fails leaves the
 *  dialog open with the reason, and nothing on the step changed. */
type RasterDraft={provenance:RasterProvenance; padding:number; picked:string; variable:string};
export function openRasterEditor(boundary:Boundary,onSave:(asset:RasterAsset)=>boolean,existing?:RasterAsset,
  /** WHERE TO GET A FILE, at the top of Settings: the population sources for the study area's country. `html` is
   *  called on every redraw; `wire` connects its controls. */
  source?:{html:()=>string;wire:(root:HTMLElement)=>void},step='',
  /** A file Fieldwork pointed to, recognised by its name: its source record, filled in where none is written. */
  recognise?:(filename:string)=>RasterProvenance|undefined,
  /** THE KEPT WINDOW, in the dialog rather than the Inspector (experiment 186's standard, 2026-11-17): whether its cells
   *  are on this device, reading them again from the same source when they are not, and downloading them when they are. */
  kept?:{onDevice:boolean;rereadable:boolean;reread:(file:File|undefined,say:(text:string)=>void)=>Promise<void>;download:()=>Promise<void>}):void{
  let netcdf:NetcdfGrid|undefined,file:File|undefined,url:string|undefined,urlBytes:number|undefined,metadata:RasterMetadata|undefined;
  // THE FILE'S OWN LEVELS (experiment 260), read only when the window is past what a tab holds, because reading them
  // loads the raster engine and a window that fits never needs one.
  let levels:[number,number][]|undefined;
  let reading='',failure='',urlField='',urlOpen=false,serial=0,redrawNow:()=>void=()=>{},rereadSaid='',rereadDone=false;
  // SEVERAL FILES, OR A FOLDER, AS TILES (0.19.0, 2026-12-12): each file's place from its header, those reaching the study
  // area chosen, the files around it drawn from their smallest overview, one colour scale for all.
  let tiles:Tile[]|undefined,chosenTiles=new Set<number>(),tileScale:PanelScale|undefined;
  // ONE FILE, DRAWN AS THE TILES ARE (the practitioner, 2026-12-13: "preview the raster file or files picked"): a GeoTIFF
  // chosen on this device from its smallest overview; one read at an address, a NetCDF grid or the kept window as its
  // outline, since drawing it would read its cells.
  let drawnFile:{file:File;picture?:string;scale?:PanelScale}|undefined;
  const nameOf=(href:string)=>{try{return decodeURIComponent(new URL(href).pathname.split('/').pop()||href);}catch{return href;}};
  const picked=()=>!!(file||url||tiles);
  const chosenList=()=>[...chosenTiles].sort((a,b)=>a-b).map(i=>tiles![i]!);
  const planOf=(d:RasterDraft):TilePlan|undefined=>tiles&&chosenTiles.size?planTiles(chosenList().map(t=>({name:t.file.name,metadata:t.metadata!})),boundary,Number(d.padding)):undefined;
  const readTileFiles=async(list:File[],request:number,d:RasterDraft)=>{
    file=undefined;url=undefined;urlBytes=undefined;netcdf=undefined;metadata=undefined;failure='';tiles=undefined;chosenTiles=new Set();tileScale=undefined;
    d.picked=`${list.length} files`;if(existing)d.provenance={};
    const tifs=list.filter(f=>/\.tiff?$/i.test(f.name));
    if(!tifs.length)throw new Error('None of the chosen files is a GeoTIFF (.tif or .tiff). A NetCDF file is chosen on its own.');
    const read:Tile[]=tifs.map(f=>({file:f,reaches:false}));let done=0;
    const progress=()=>{reading=`Reading where each file lies: ${done.toLocaleString('en')} of ${read.length.toLocaleString('en')}…`;
      const at=document.getElementById('raster-status');if(at)at.textContent=reading;};
    progress();redrawNow();
    await inBatches(read,16,async t=>{
      try{t.metadata=await inspectRaster(t.file);t.reaches=reachesArea(t.metadata,boundary,Number(d.padding));}
      catch(error){t.failure=error instanceof Error?error.message:String(error);}
      done++;if(done%25===0||done===read.length)progress();});
    if(request!==serial)return;
    read.sort((a,b)=>Number(b.reaches)-Number(a.reaches)||a.file.name.localeCompare(b.file.name));
    tiles=read;read.forEach((t,i)=>{if(t.reaches)chosenTiles.add(i);});
    const known=recognise?.(read[0]!.file.name);if(known&&!Object.values(d.provenance??{}).some(v=>String(v??'').trim()))d.provenance={...known};
    // THE FILES AROUND THE STUDY AREA, DRAWN: each from its smallest overview, a few hundred cells a side, not its cells.
    const drawn=await drawPictures(read.filter(t=>t.metadata&&inFrame(t.metadata,frameOf(read,boundary))),request);
    if(drawn)tileScale=drawn;
  };
  /** Each file's picture from its smallest overview, in one colour scale; undefined where a newer choice took over. */
  const drawPictures=async(shown:Tile[],request:number):Promise<PanelScale|undefined>=>{
    const {terrio,terrioLoaded}=await import('./terrio.js');
    if(!terrioLoaded()){reading='Fetching Fieldwork\u2019s raster engine, about 6 MB, once for this device…';redrawNow();await terrio();}
    if(request!==serial)return undefined;
    const what=shown.length===1&&!tiles?'the file':'the files around the study area';
    let drawn=0;reading=`Drawing ${what}: 0 of ${shown.length}…`;redrawNow();
    for(const t of shown){try{Object.assign(t,await tileOverview(t.file,t.metadata!));}catch{/* drawn as an outline only */}
      drawn++;reading=`Drawing ${what}: ${drawn} of ${shown.length}…`;
      const at=document.getElementById('raster-status');if(at)at.textContent=reading;
      if(request!==serial)return undefined;}
    const breaks=pooledBreaks(shown.filter(t=>t.values).map(t=>({density:t.values!})) as never,6,'quantile','value');
    const scale:PanelScale={mode:'value',label:shown.length===1?'the file\u2019s values, as it holds them':'the files\u2019 values, as they hold them',ramp:'viridis',classes:'quantile',breaks,layers:[],noun:''};
    // A FILE'S SMALL COPY, its cells as large as the copy is small, so a UTM file's is placed on the ground (gis-2).
    for(const t of shown)if(t.values){const m=t.metadata!,fx=m.width/t.ow!,fy=m.height/t.oh!;
      t.picture=rasterImage({metadata:{...m,width:t.ow!,height:t.oh!,resolution:[m.resolution[0]*fx,m.resolution[1]*fy]},values:t.values},MAX_PICTURE_SIDE,scale);}
    reading='';
    return scale;
  };
  const windowOf=(d:RasterDraft)=>metadata?rasterWindow(metadata,boundary,Number(d.padding),false):undefined;
  const fail=(e:unknown)=>{failure=e instanceof Error?e.message:String(e);reading='';};
  /** THE FILE'S OWN LEVELS, WHERE THE WINDOW NEEDS THEM (experiment 260). A window a tab can hold is read at full
   *  resolution whatever the file carries, so nothing is read here for it; past that, the levels decide what Apply
   *  reads and the dialog says which, so they are worth the engine. */
  const levelsIfOver=async(found:RasterMetadata,source:File|string,request:number,padding:number):Promise<[number,number][]|undefined>=>{
    let window;try{window=rasterWindow(found,boundary,padding,false);}catch{return undefined;}
    if(!overWindowLimit(found,window))return undefined;
    const {terrio,terrioLoaded}=await import('./terrio.js');
    if(!terrioLoaded()){reading='Fetching Fieldwork\u2019s raster engine, about 6 MB, once for this device\u2026';redrawNow();await terrio();}
    if(request!==serial)return undefined;
    reading='Reading the levels this file carries\u2026';redrawNow();
    try{return await rasterOverviews(source);}catch{return undefined;}finally{reading='';}
  };
  const card=(title:string,body:string)=>`<section class="config-group"><h3 class="config-group-title">${title}</h3>${body}</section>`;

  const readNetcdf=async(chosen:File,request:number,d:RasterDraft,variable?:string)=>{
    reading='Reading the NetCDF header…';redrawNow();
    const found=await inspectNetcdf(chosen,variable);if(request!==serial)return;
    netcdf=found.grid;metadata=found.metadata;d.variable=found.grid.variable;reading='';
  };

  openConfigDialog<RasterDraft>({
    id:'raster-dialog',widget:'Raster input',step,fullScreen:true,previewBeside:true,
    draft:{provenance:structuredClone(existing?.provenance||{}),padding:0,picked:'',variable:''},
    sections:d=>{
      let window:ReturnType<typeof rasterWindow>|undefined,windowFailure='',plan:TilePlan|undefined;
      // THE WHOLE WINDOW, THE PREVIEW BESIDE THE SETTINGS (the practitioner, 2026-12-12: "we can make the config dialog
      // full screen"; 2026-12-13: "side by side so easier to see and full page"): the map of the file or files is drawn as
      // wide as its column, and each file's box can carry its name.
      // As wide as the preview's column, measured where it is drawn already, else three fifths of the window.
      const shell=document.getElementById('raster-dialog'),column=shell?.querySelector<HTMLElement>('.config-beside-preview')?.clientWidth;
      const side=Math.max(300,Math.min(1400,Math.round((column||(globalThis.innerWidth>=900?(globalThis.innerWidth-96)*0.6:globalThis.innerWidth-60))-8)));
      const one:Tile|undefined=tiles?undefined:file&&metadata&&!netcdf&&drawnFile?.file===file?{file,metadata,reaches:true,...(drawnFile.picture?{picture:drawnFile.picture}:{})}
        :metadata&&(file||url)?{file:file??({name:nameOf(url!)} as File),metadata,reaches:true}
        :existing&&!picked()?{file:({name:existing.source.filename} as File),metadata:existing.metadata,reaches:true}:undefined;
      const layout=reading?undefined:tiles?tilesLayout(tiles,boundary,side):one?tilesLayout([one],boundary,side):undefined;
      if(tiles){try{plan=planOf(d);}catch(e){windowFailure=e instanceof Error?e.message:String(e);}
        if(!reading&&!chosenTiles.size)windowFailure=tiles.some(t=>t.reaches)?'Choose at least one file.'
          :`None of the ${tiles.length.toLocaleString('en')} files reaches the study area: check that they cover it.`;}
      else try{window=windowOf(d);}catch(e){windowFailure=e instanceof Error?e.message:String(e);}
      // PAST WHAT A TAB HOLDS, SAID AND NOT REFUSED (2026-11-20). The window was checked against the old limits as soon as
      // a raster was chosen, so GHS-POP over DR Congo was refused here and Apply, which streams it, was never reached.
      // A NetCDF grid is not streamed, and is still refused.
      let streamedNote='';
      if(window&&metadata&&overWindowLimit(metadata,window)){
        if(file&&netcdf){try{rasterWindow(metadata,boundary,Number(d.padding));}catch(e){windowFailure=e instanceof Error?e.message:String(e);}}
        else{const width=window[2]-window[0],height=window[3]-window[1],factor=reductionFactor(width,height);
          const where=file?'this file':'its address';
          // THE LEVEL, STATED BEFORE APPLY (experiment 260): a file carrying its own levels is read at one of them where
          // its measure allows, and which level and what its cells measure on the ground is what a reader needs to see.
          const kind=rasterMeasure(rasterUnitsOf({provenance:d.provenance,source:{filename:file?file.name:url?nameOf(url):'',bytes:0,lastModified:0,metadata}} as unknown as RasterAsset)?.units).kind;
          const atLevel=levels?.length&&overviewSuitsMeasure(kind)?chooseLevelForBoundary(metadata,levels,boundary,Number(d.padding)):undefined;
          streamedNote=atLevel&&atLevel.level!==null&&!atLevel.stillOver
            ?`This window is ${(width*height).toLocaleString('en')} cells, more than a tab holds at once. This file carries `
              +`${levels!.length} level${levels!.length===1?'':'s'} of its own, and Apply reads level ${atLevel.level+1}: `
              +`${atLevel.metadata.width.toLocaleString('en')} \u00d7 ${atLevel.metadata.height.toLocaleString('en')} cells of about `
              +`${cellSaid(atLevel.metadata.resolution[1],(atLevel.metadata.bounds[1]+atLevel.metadata.bounds[3])/2,atLevel.metadata.crs)}, as the file holds them. `
              +`Sample a raster reads the full cells from ${where} in strips at each run.`
            :`This window is ${(width*height).toLocaleString('en')} cells, more than a tab holds at once. Apply keeps a copy `
              +`in blocks of ${factor} by ${factor} cells for the map${kind==='count'?', each block summed because this is a count and a file\u2019s own level is an average':''}, and Sample a raster reads the full cells from `
              +`${where} in strips at each run.`;}
      }
      const chosenName=file?file.name:url?nameOf(url):'';
      const presetShown=(file?file.name:existing&&!url?existing.source.filename:'')===WORLDPOP_BOTSWANA_FILENAME;
      const away=existing&&kept&&!kept.onDevice&&!picked();
      // A STREAMED RASTER READ FROM A FILE: its copy is here, but each run reads the file, which a browser keeps only per session.
      const needsFile=!!((existing?.streamed||existing?.level)&&kept?.onDevice&&!existing.source.url&&existing.source.sha256&&!sessionFiles.has(existing.source.sha256)&&!picked());
      const where=existing?(existing.source.url?new URL(existing.source.url).hostname:existing.source.filename):'';
      const keptCard=rereadDone&&!picked()?card(existing?.streamed||existing?.level?'The source file':'The kept window',(existing?.streamed||existing?.level)&&kept?.onDevice?'<p class="notice" data-raster-reread-done>Checked: it is the file first chosen. Each run this session reads it.</p>':'<p class="notice" data-raster-reread-done>Read again and checked: it is the window that was kept.</p>')
        :!away&&!needsFile?'':card(needsFile?'The source file':'The kept window',kept!.rereadable
        ?(needsFile?`<p class="notice" data-raster-streamed-file>This raster is too large to keep on the device, so each run reads it from ${esc(where)}. `
            +'A browser keeps no file between sessions: choose it again for this session. It is checked against the file first chosen.</p>'
          :(exampleCarrying(existing!.sha256)
            ?`<p class="notice" data-raster-missing>The window is not on this device yet. It comes from the example the first time a run needs it, or read it again from ${esc(where)}; either is checked against the window that was kept.</p>`
            :`<p class="notice" data-raster-missing>The window is not on this device yet: the project carries where it came from, not its cells. Read it again from ${esc(where)}; it is checked against the window that was kept.</p>`))
          // A COPY ON THIS DEVICE SERVES INSTEAD OF THE HOST (2026-11-23): a practitioner holding GHS-POP's 12 GB global
          // grid still had to send the study area to the host, because a window read at an address offered only that
          // address. The window read from the file is checked against the window kept, which is what decides it.
          +(existing!.source.url?'<div class="inspector-actions"><button type="button" id="raster-reread" class="button primary">Read the window again</button></div>'
            +`<div class="field"><label class="field-label" for="raster-reread-file">Or the same file on this device: ${esc(existing!.source.filename)}</label>`
            +'<input id="raster-reread-file" type="file" accept=".tif,.tiff,image/tiff">'
            +'<small>Read where it sits and never copied. The window read from it is checked against the window that was kept, and refused if it differs.</small></div>'
            :`<div class="field"><label class="field-label" for="raster-reread-file">The same file again: ${esc(existing!.source.filename)} (${existing!.source.bytes.toLocaleString('en')} bytes)</label><input id="raster-reread-file" type="file" accept=".tif,.tiff,image/tiff"></div>`)
          +`<p id="raster-reread-status" class="description" role="status">${esc(rereadSaid)}</p>`
        :'<p class="notice" data-raster-missing>The window is not on this device, and this project does not say where to read it again. Import the project with its files.</p>');
      const settings=keptCard+(source?`<section class="config-group" id="raster-population">${source.html()}</section>`:'')
        +card('The file',
          `<div class="field"><label for="raster-file" class="field-label">GeoTIFF or NetCDF file</label>`
          +`<input id="raster-file" type="file" multiple accept=".tif,.tiff,image/tiff,.nc,.nc4">`
          +`<small>${chosenName?`Chosen: ${esc(chosenName)}. `:existing&&!tiles?`Kept: ${esc(existing.source.filename)}. `:''}`
          +`One band, north-up, in WGS 84 (EPSG:4326), WGS 84 UTM (EPSG:32601 to 32660 and 32701 to 32760) or Web Mercator (EPSG:3857), or one grid of a NetCDF-4 file. Web Mercator is read onto latitude and longitude; a UTM file is read in its own zone, its cells as they are. Choose several GeoTIFF files to read them as tiles.</small></div>`
          +`<div class="field"><label for="raster-folder" class="field-label">Or a folder of GeoTIFF tiles</label>`
          +`<input id="raster-folder" type="file" webkitdirectory multiple>`
          +`<small>Each file is placed by its header; the files reaching the study area are chosen, and their cells over it laid side by side.</small></div>`
          +(tiles?tileList(tiles,chosenTiles,boundary,esc,layout?.numbered):'')
          +(netcdf&&netcdf.candidates.length>1?`<div class="field" id="raster-variable-row"><label for="raster-variable" class="field-label">Variable</label>`
            +`<select id="raster-variable">${netcdf.candidates.map(name=>`<option value="${esc(name)}"${name===netcdf!.variable?' selected':''}>${esc(name)}</option>`).join('')}</select></div>`:'')
          +`<details id="raster-url-source"${urlOpen?' open':''}><summary>Or a GeoTIFF at a URL</summary>`
          +`<div class="field"><label for="raster-url" class="field-label">URL of a GeoTIFF</label><input id="raster-url" type="url" placeholder="https://" value="${esc(urlField)}">`
          +`<small>Only the window around the study area is read, by range.</small></div>`
          +`<button type="button" id="raster-url-read" class="button">Read</button><div id="raster-url-keep">`
          +(url?`<a class="button" href="${esc(url)}" download="${esc(nameOf(url))}" target="_blank" rel="noopener noreferrer">`
            +`↓ Download the whole file · ${esc(nameOf(url))}${urlBytes?` · ${(urlBytes/1e6).toFixed(1)} MB`:''}</a>`
            +`<p class="muted">From ${esc(new URL(url).hostname)}${urlBytes?'':', size not stated by the host'}. Keep it on this laptop and choose it above to work without the connection; it is read in parts there too.</p>`:'')
          +`</div></details>`
          +`<div class="field"><label for="raster-padding" class="field-label">Extra source coverage (when preparing a file)</label><select id="raster-padding"${existing&&!picked()?' disabled':''}>`
          +`<option value="0"${d.padding===0?' selected':''}>None</option><option value="1"${d.padding===1?' selected':''}>One pixel around the study area</option></select>`
          +`<small>One cell more, for a small clipping margin.</small></div>`)
        +card('Source metadata and citation',
          (presetShown?`<button type="button" id="raster-worldpop" class="button">Use Botswana WorldPop source details</button>`:'')
          +`<fieldset id="raster-source-fields">`+Object.entries(RASTER_SOURCE_FIELDS).map(([key,label])=>{const long=['citation','notes'].includes(key);
            return `<div class="field"><label class="field-label" for="raster-source-${key}">${esc(label)}</label>`
              +`<textarea id="raster-source-${key}" data-source-field="${key}" rows="${long?3:1}" maxlength="${long?4000:2000}">${esc(d.provenance[key as keyof RasterProvenance]||'')}</textarea></div>`;}).join('')
          +`</fieldset>`);
      const said=reading||(plan?`Window over the study area: ${plan.metadata.width.toLocaleString('en')} × ${plan.metadata.height.toLocaleString('en')} cells, from ${plan.parts.length} file${plan.parts.length===1?'':'s'}.`
        :tiles?'No window: no file chosen reaches the study area.':metadata&&window?`Source: ${metadata.width} × ${metadata.height}${metadata.sourceRegistration?', values at grid nodes, read as the cells around them':''}${metadata.sourceProjection?`, read from Web Mercator (${metadata.sourceProjection.width} × ${metadata.sourceProjection.height} in the file) onto latitude and longitude, each cell the file\u2019s cell under its centre`:''}.${overWindowLimit(metadata,window)?` Window ${(window[2]-window[0]).toLocaleString('en')} × ${(window[3]-window[1]).toLocaleString('en')} cells, kept in blocks of ${reductionFactor(window[2]-window[0],window[3]-window[1])} by ${reductionFactor(window[2]-window[0],window[3]-window[1])}.`:` Retain ${window[2]-window[0]} × ${window[3]-window[1]} cells.`}`
        :existing?`Kept: ${existing.metadata.width} × ${existing.metadata.height} cells from ${existing.source.filename}.`:'No file chosen.');
      const shown=metadata&&window?{...(file?{sourceFile:file.name,sourceBytes:file.size}:{sourceURL:url,sourceBytes:urlBytes??null}),source:metadata,retainedWindow:window,retainedCells:(window[2]-window[0])*(window[3]-window[1]),extraPixels:d.padding}
        :existing?existing:undefined;
      const preview=`<p id="raster-status" role="status">${esc(said)}</p>`
        +(layout?tilesMapSvg(layout,tiles?chosenTiles:new Set([0]),tiles?tileScale:drawnFile?.file===file?drawnFile?.scale:undefined,esc,!!tiles):'')
        +(shown?`<details><summary>${metadata&&window?'Metadata read from the file':'The kept window: its source, window and digest'}</summary><pre id="raster-metadata">${esc(JSON.stringify(shown,null,2))}</pre></details>`:'')
        +(existing&&kept?.onDevice&&!picked()?'<div class="inspector-actions"><button type="button" id="download-node-raster" class="button">Download GeoTIFF</button></div>'
          +'<p class="description">The kept window at native resolution, with its georeferencing and source metadata.</p>':'');
      const problem=failure||windowFailure;
      const overhang=plan&&!problem?[overhangSentence(rasterOverhang(plan.source,boundary)),uncoveredSentence(plan)].filter(Boolean).join(' ')
        :metadata&&window&&!problem?overhangSentence(rasterOverhang(metadata,boundary)):'';
      return {settings,preview,decisions:`<p>Pixel values are not automatically interpreted as population totals.</p>`,
        blocked:!!reading||!!problem||(tiles?!plan:!(metadata&&window)&&!(existing&&!picked())),
        ...(problem?{message:{tone:'refusal' as const,text:problem}}:streamedNote||overhang?{message:{tone:'warning' as const,text:[streamedNote,overhang].filter(Boolean).join(' ')}}:{})};
    },
    wire:(root,d,redraw)=>{
      redrawNow=redraw;
      const reread=async(chosen?:File)=>{rereadSaid='Reading the window again…';redraw();
        try{await kept!.reread(chosen,text=>{rereadSaid=text;const at=root.querySelector('#raster-reread-status');if(at)at.textContent=text;});
          kept!.onDevice=true;rereadSaid='';rereadDone=true;}
        catch(error){rereadSaid=error instanceof Error?error.message:String(error);}
        redraw();};
      root.querySelector('#raster-reread')?.addEventListener('click',()=>void reread());
      root.querySelector<HTMLInputElement>('#raster-reread-file')?.addEventListener('change',e=>{const f=(e.target as HTMLInputElement).files?.[0];if(f)void reread(f);});
      root.querySelector<HTMLButtonElement>('#download-node-raster')?.addEventListener('click',async e=>{
        const button=e.currentTarget as HTMLButtonElement;button.disabled=true;button.textContent='Preparing\u2026';
        try{await kept!.download();}catch(error){fail(error);redraw();return;}
        button.disabled=false;button.textContent='Download GeoTIFF';});
      const block=root.querySelector<HTMLElement>('#raster-population');if(block&&source)source.wire(block);
      root.querySelector<HTMLDetailsElement>('#raster-url-source')?.addEventListener('toggle',e=>{urlOpen=(e.target as HTMLDetailsElement).open;});
      const urlInput=root.querySelector<HTMLInputElement>('#raster-url')!;urlInput.addEventListener('input',()=>{urlField=urlInput.value;});
      root.querySelectorAll<HTMLTextAreaElement>('[data-source-field]').forEach(el=>el.addEventListener('input',()=>{
        const key=el.dataset.sourceField as keyof RasterProvenance,value=el.value.trim();
        if(value)d.provenance[key]=value;else delete d.provenance[key];}));
      root.querySelector<HTMLButtonElement>('#raster-worldpop')?.addEventListener('click',()=>{d.provenance={...WORLDPOP_BOTSWANA};redraw();});
      root.querySelector<HTMLSelectElement>('#raster-padding')!.addEventListener('change',e=>{d.padding=Number((e.target as HTMLSelectElement).value);
        tiles?.forEach((t,i)=>{const was=t.reaches;t.reaches=!!t.metadata&&reachesArea(t.metadata,boundary,d.padding);if(t.reaches&&!was)chosenTiles.add(i);});redraw();});
      root.querySelectorAll<HTMLInputElement>('[data-raster-tile]').forEach(box=>box.addEventListener('change',()=>{
        const i=Number(box.dataset.rasterTile);if(box.checked)chosenTiles.add(i);else chosenTiles.delete(i);redraw();}));
      root.querySelectorAll<SVGElement>('[data-raster-tile-box]').forEach(box=>box.addEventListener('click',()=>{
        const i=Number(box.dataset.rasterTileBox);if(chosenTiles.has(i))chosenTiles.delete(i);else chosenTiles.add(i);redraw();}));
      root.querySelector<HTMLInputElement>('#raster-folder')?.addEventListener('change',async e=>{
        const list=[...(e.target as HTMLInputElement).files??[]];if(!list.length)return;const request=++serial;
        try{await readTileFiles(list,request,d);}catch(error){if(request===serial){tiles=undefined;fail(error);}}
        if(request===serial)redraw();});
      root.querySelector<HTMLSelectElement>('#raster-variable')?.addEventListener('change',async e=>{
        if(!file||!netcdf)return;const request=++serial;failure='';
        try{await readNetcdf(file,request,d,(e.target as HTMLSelectElement).value);}catch(error){if(request===serial)fail(error);}
        if(request===serial)redraw();});
      root.querySelector<HTMLInputElement>('#raster-file')!.addEventListener('change',async e=>{
        const all=[...(e.target as HTMLInputElement).files??[]];
        if(all.length>1){const request=++serial;
          try{await readTileFiles(all,request,d);}catch(error){if(request===serial){tiles=undefined;fail(error);}}
          if(request===serial)redraw();return;}
        const chosen=all[0];if(!chosen)return;tiles=undefined;chosenTiles=new Set();
        const request=++serial;file=chosen;url=undefined;urlBytes=undefined;netcdf=undefined;metadata=undefined;failure='';
        d.picked=chosen.name;if(existing)d.provenance={};
        const known=recognise?.(chosen.name);if(known&&!Object.values(d.provenance??{}).some(v=>String(v??'').trim()))d.provenance={...known};
        try{
          if(isNetcdf(chosen))await readNetcdf(chosen,request,d);
          else{reading='Reading GeoTIFF metadata…';redraw();const found=await inspectRaster(chosen);if(request!==serial)return;metadata=found;reading='';
            levels=await levelsIfOver(found,chosen,request,Number(d.padding));if(request!==serial)return;
            const drawing:Tile={file:chosen,metadata:found,reaches:true},scale=await drawPictures([drawing],request);
            if(request!==serial)return;drawnFile={file:chosen,...(drawing.picture?{picture:drawing.picture}:{}),...(scale?{scale}:{})};}
        }catch(error){if(request===serial)fail(error);}
        if(request===serial)redraw();});
      root.querySelector<HTMLButtonElement>('#raster-url-read')!.addEventListener('click',async()=>{
        const request=++serial,href=urlInput.value.trim();urlField=href;urlOpen=true;
        file=undefined;netcdf=undefined;metadata=undefined;levels=undefined;url=undefined;urlBytes=undefined;failure='';tiles=undefined;chosenTiles=new Set();
        try{const parsed=new URL(href);if(!/^https?:$/.test(parsed.protocol))throw new Error('Give an http or https address.');}
        catch(error){fail(error instanceof Error&&error.message.startsWith('Give')?error:new Error('That is not a web address.'));redraw();return;}
        reading='Reading the GeoTIFF header…';redraw();
        try{
          const found=await inspectRaster(href);if(request!==serial)return;
          // THE SIZE, SAID BEFORE ANYONE DOWNLOADS IT. A host that does not say is said not to.
          try{const head=await fetch(href,{method:'HEAD'});const n=Number(head.headers.get('content-length'));if(head.ok&&Number.isFinite(n)&&n>0)urlBytes=n;}catch{/* unstated */}
          if(request!==serial)return;
          url=href;metadata=found;reading='';d.picked=href;if(existing)d.provenance={};
          levels=await levelsIfOver(found,href,request,Number(d.padding));if(request!==serial)return;
          // A FILE READ BY ITS ADDRESS IS RECOGNISED BY ITS NAME TOO (2026-11-17): GHS-POP is read this way, and its unit is stated.
          const known=recognise?.(nameOf(href));if(known&&!Object.values(d.provenance??{}).some(v=>String(v??'').trim()))d.provenance={...known};
        }catch(error){if(request===serial)fail(error);}
        if(request===serial)redraw();});
    },
    apply:()=>{},
    applyAsync:async(d,say)=>{
      const provenance=structuredClone(d.provenance);validateRasterProvenance(provenance);
      if(!picked()&&existing){if(!onSave({...structuredClone(existing),provenance}))throw new Error('Source metadata could not be saved. Retry Apply.');return true;}
      if(tiles){const list=chosenList(),plan=planOf(d);if(!plan)throw new Error('Choose at least one file reaching the study area.');
        const {terrio,terrioLoaded}=await import('./terrio.js');
        if(!terrioLoaded()){say('Fetching Fieldwork\u2019s raster engine, about 6 MB, once for this device…');await terrio();}
        const {values,counts}=await readTiles(plan,async(i,w)=>(await readRasterWindow(list[i]!.file,list[i]!.metadata!,w)).values,
          (done,of)=>say(`Reading the window from each file: ${done} of ${of}…`,of?done/of:0));
        say('Saving the window…');
        const bytes=encodeRaster({metadata:plan.metadata,values});
        if(bytes.length>rasterFileByteLimit())throw new Error(`This window is ${values.length.toLocaleString('en')} cells, past the ${MAX_RASTER_CELLS.toLocaleString('en')} a step keeps. Use a smaller study area.`);
        // EACH FILE'S DIGEST, so the project says exactly which files the window came from.
        const used=plan.parts.map(p=>list[p.tile]!),digests:string[]=[];
        for(const [k,t] of used.entries())digests.push(await fileDigest(t.file,(read,of)=>say(`Checking ${t.file.name}, file ${k+1} of ${used.length}: ${Math.round(100*read/of)}%…`,read/of)));
        const names=used.map(t=>t.file.name),retained=await inspectRaster(bytes.buffer);
        const asset:RasterAsset={provenance,filename:'raster-window.tif',mediaType:'image/tiff',bytes:bytes.length,sha256:await contentHash(bytes),metadata:retained,
          source:{filename:tilesName(names),bytes:used.reduce((n,t)=>n+t.file.size,0),lastModified:Math.max(...used.map(t=>t.file.lastModified)),metadata:plan.source,
            files:used.map((t,k)=>({filename:t.file.name,bytes:t.file.size,lastModified:t.file.lastModified,sha256:digests[k]!})),
            ...(counts.differing?{differingCells:counts.differing}:{})},
          window:plan.window};
        void tilesSentence;
        await storePDFs(new Map([[asset.sha256,bytes]]),new Map([[asset.sha256,{...asset,asset}]]));
        if(!onSave(asset))throw new Error('Raster metadata could not be saved. Your previous project is unchanged; retry Apply.');
        return true;}
      const from=file??url;if(!from||!metadata)throw new Error('Choose a supported raster file.');
      say('Reading the selected window…');
      // PAST WHAT A TAB HOLDS, STREAMED (2026-11-19): a copy reduced in blocks is kept, and Sample raster reads the full cells
      // from the source in strips at each run. A NetCDF grid is not streamed yet, and is refused as before.
      const full=rasterWindow(metadata,boundary,Number(d.padding),false);
      if(!(file&&netcdf)&&overWindowLimit(metadata,full)){
        const {terrio,terrioLoaded}=await import('./terrio.js');
        if(!terrioLoaded()){say('Fetching Fieldwork\u2019s raster engine, about 6 MB, once for this device…');await terrio();}
        const width=full[2]-full[0],height=full[3]-full[1],factor=reductionFactor(width,height);
        const probe={provenance,source:{filename:file?file.name:nameOf(url!),bytes:0,lastModified:0,metadata}} as unknown as RasterAsset;
        const kind=rasterMeasure(rasterUnitsOf(probe)?.units).kind;
        const how=kind==='count'?'sum' as const:'mean' as const;
        // THE FILE'S OWN LEVEL, WHERE ITS MEASURE ALLOWS ONE (experiment 260): a level is the producer's average of the
        // cells under it, so a value takes it -- CHMv2's levels are averaged, which is what the block reduction computes
        // anyway, 68 to over 870 times more slowly -- and a count keeps the sum, because an average is not a count.
        const ownLevels=levels??await rasterOverviews(from);
        const atLevel=overviewSuitsMeasure(kind)&&ownLevels.length
          ?chooseLevelForBoundary(metadata,ownLevels,boundary,Number(d.padding)):undefined;
        if(atLevel&&atLevel.level!==null&&!atLevel.stillOver){
          const at=atLevel.metadata,index=atLevel.level,middle=(at.bounds[1]+at.bounds[3])/2;
          say(`This window is ${(width*height).toLocaleString('en')} cells, more than a tab holds at once. Reading level `
            +`${index+1} of the ${ownLevels.length} this file carries, ${at.width.toLocaleString('en')} \u00d7 `
            +`${at.height.toLocaleString('en')} cells of about ${cellSaid(at.resolution[1],middle,at.crs)}\u2026`);
          const read=await readRasterWindow(from,at,atLevel.window,(rows,of)=>say(`Reading level ${index+1}: `
            +`${Math.round(100*rows/of)}% of ${of.toLocaleString('en')} rows\u2026`,rows/of),undefined,undefined,index);
          const bytes=encodeRaster(read);
          const chosenFile=file,sourceDigest=chosenFile?await fileDigest(chosenFile,(r,of)=>say(`Checking ${chosenFile.name}: ${Math.round(100*r/of)}% of ${(of/1e9).toFixed(1)} GB read\u2026`,r/of)):undefined;
          if(chosenFile&&sourceDigest)sessionFiles.set(sourceDigest,chosenFile);
          const retained=await inspectRaster(bytes.buffer);
          const asset:RasterAsset={provenance,filename:'raster-window.tif',mediaType:'image/tiff',bytes:bytes.length,
            sha256:await contentHash(bytes),metadata:retained,
            // THE WINDOW IS KEPT AS WELL AS THE LEVEL (PR #61 review): a level's window is computed from the boundary at
            // that level, not by dividing the full-resolution window, so reading it again derives nothing — it reads the
            // window recorded here, at the level recorded here.
            level:{index,of:ownLevels.length,cells:[at.width,at.height],window:[...atLevel.window],
              cellDegrees:[Math.abs(at.resolution[0]),Math.abs(at.resolution[1])]},
            source:file?{filename:file.name,bytes:file.size,lastModified:file.lastModified,metadata,...(sourceDigest?{sha256:sourceDigest}:{})}
              :{filename:nameOf(url!),bytes:urlBytes??0,lastModified:0,metadata,url:url!},window:full};
          await storePDFs(new Map([[asset.sha256,bytes]]),new Map([[asset.sha256,{...asset,asset}]]));
          if(!onSave(asset))throw new Error('Raster metadata could not be saved. Your previous project is unchanged; retry Apply.');
          return true;
        }
        const reduced=await reduceWindow(from,metadata,full,factor,how,(rows,of)=>say(`This window is ${(width*height).toLocaleString('en')} cells, `
          +`more than a tab holds at once. Keeping a copy in blocks of ${factor} by ${factor} (${how==='sum'?'each block summed':'each block averaged'}): `
          +`${Math.round(100*rows/of)}% of ${of.toLocaleString('en')} rows read…`,rows/of));
        const bytes=encodeRaster(reduced);
        const chosen=file,sourceDigest=chosen?await fileDigest(chosen,(read,of)=>say(`Checking ${chosen.name}: ${Math.round(100*read/of)}% of ${(of/1e9).toFixed(1)} GB read…`,read/of)):undefined;
        if(chosen&&sourceDigest)sessionFiles.set(sourceDigest,chosen);
        const retained=await inspectRaster(bytes.buffer),asset:RasterAsset={provenance,filename:'raster-window.tif',mediaType:'image/tiff',bytes:bytes.length,
          sha256:await contentHash(bytes),metadata:retained,streamed:{factor,how},
          source:file?{filename:file.name,bytes:file.size,lastModified:file.lastModified,metadata,...(sourceDigest?{sha256:sourceDigest}:{})}
            :{filename:nameOf(url!),bytes:urlBytes??0,lastModified:0,metadata,url:url!},window:full};
        await storePDFs(new Map([[asset.sha256,bytes]]),new Map([[asset.sha256,{...asset,asset}]]));
        if(!onSave(asset))throw new Error('Raster metadata could not be saved. Your previous project is unchanged; retry Apply.');
        return true;
      }
      const window=rasterWindow(metadata,boundary,Number(d.padding));
      // THE ENGINE'S FIRST FETCH, SAID (experiment 221): 6 MB the first time a raster is read on this device, then kept.
      if(!(file&&netcdf)){const {terrio,terrioLoaded}=await import('./terrio.js');
        if(!terrioLoaded()){say('Fetching Fieldwork\u2019s raster engine, about 6 MB, once for this device…');await terrio();}}
      let data:Pick<RasterGrid,'metadata'|'values'>|null=file&&netcdf?await readNetcdfWindow(file,netcdf,metadata,window)
        :await readRasterWindow(from,metadata,window,(rows,of,note)=>say(`Reading the selected window: ${Math.round(100*rows/of)}%, `
          +`${rows.toLocaleString('en')} of ${of.toLocaleString('en')} rows${file?'':` from ${nameOf(url!)}`}${note?`; ${note}`:''}…`,rows/of),undefined,
          savedWindowCells(metadata,window));
      say('Saving the window…');
      // ONE WINDOW WHILE SAVING (2026-11-17): once encoded, the file holds the cells, so the cells as read are let go.
      const cells=data.values.length,bytes=encodeRaster(data);data=null;
      if(bytes.length>rasterFileByteLimit())throw new Error(`This window is ${cells.toLocaleString('en')} cells, past the ${MAX_RASTER_CELLS.toLocaleString('en')} a step keeps. Use a smaller study area.`);
      // THE SOURCE FILE'S DIGEST, read a slice at a time: a global grid of 12 GB could not be read whole (2026-11-13).
      const chosen=file,sourceDigest=chosen&&!netcdf?await fileDigest(chosen,(read,of)=>say(`Checking ${chosen.name}: ${Math.round(100*read/of)}% of ${(of/1e9).toFixed(1)} GB read…`,read/of)):undefined;
      const retained=await inspectRaster(bytes.buffer),asset:RasterAsset={provenance,filename:'raster-window.tif',mediaType:'image/tiff',bytes:bytes.length,sha256:await contentHash(bytes),metadata:retained,
        // A GEOTIFF CHOSEN HERE keeps its digest, so its window can be read again from the same file elsewhere (experiment 209).
        source:file?{filename:file.name,bytes:file.size,lastModified:file.lastModified,metadata,
          ...(sourceDigest?{sha256:sourceDigest}:{})}
          :{filename:nameOf(url!),bytes:urlBytes??0,lastModified:0,metadata,url:url!},window};
      await storePDFs(new Map([[asset.sha256,bytes]]),new Map([[asset.sha256,{...asset,asset}]]));
      if(!onSave(asset))throw new Error('Raster metadata could not be saved. Your previous project is unchanged; retry Apply.');
      return true;
    },
  },esc);
}
type Tile={file:File;metadata?:RasterMetadata;failure?:string;reaches:boolean;picture?:string;values?:RasterValues;ow?:number;oh?:number};
/** A file's smallest overview is read whole for its picture, this many pixels a side at most once drawn. */
const MAX_PICTURE_SIDE=150;
async function inBatches<T>(items:readonly T[],size:number,run:(item:T)=>Promise<void>){
  for(let i=0;i<items.length;i+=size)await Promise.all(items.slice(i,i+size).map(run));
}
/** THE NAME A WINDOW FROM SEVERAL FILES IS KEPT UNDER, within the 255 characters a source's name may take. */
export function tilesName(names:readonly string[]):string{
  const all=`${names.length} files: ${names.join(', ')}`;if(all.length<=255)return all;
  for(let k=names.length-1;k>0;k--){const short=`${names.length} files: ${names.slice(0,k).join(', ')} and ${names.length-k} more`;if(short.length<=255)return short;}
  return `${names.length} files laid side by side`;
}
/** A file's picture from its smallest overview: no data as NaN. A file without overviews is drawn as an outline only:
 *  its full cells are not read for a picture. */
async function tileOverview(blob:File,m:RasterMetadata):Promise<Pick<Tile,'values'|'ow'|'oh'>>{
  const {openRaster}=await import('./terrio.js'),dataset=await openRaster(blob);
  try{const sizes=(dataset as unknown as {overviews:[number,number][]}).overviews??[];if(!sizes.length)return {};
    const last=sizes.length-1,[ow,oh]=sizes[last]!;
    const raw=await (dataset as unknown as {readBand(b:number,w:null,o:number):Promise<ArrayLike<number>>}).readBand(1,null,last);
    return {values:rasterValues(raw,m),ow,oh};}
  finally{try{dataset.free();}catch{/* already gone */}}
}
// THE FRAME AND EACH FILE'S BOX, in degrees (raster-tiles.ts; a UTM file's own bounds are in metres, gis-2).
const frameOf=tileFrame,inFrame=inTileFrame;
/** THE FILES, AS A LIST TO CHOOSE FROM: those reaching the study area first, then those around it; the rest counted. */
function tileList(tiles:readonly Tile[],chosen:ReadonlySet<number>,boundary:Boundary,esc:(v:unknown)=>string,numbered=false):string{
  const frame=frameOf(tiles,boundary),reach=tiles.filter(t=>t.reaches).length,failed=tiles.filter(t=>t.failure);
  const near=tiles.map((t,i)=>({t,i})).filter(({t})=>t.metadata&&inFrame(t.metadata,frame));
  const away=tiles.filter(t=>t.metadata).length-near.length;
  return `<fieldset class="field" id="raster-tiles"><legend class="field-label">Files to read: ${reach.toLocaleString('en')} of ${tiles.length.toLocaleString('en')} reach the study area</legend>`
    +near.map(({t,i},j)=>`<label class="check"><input type="checkbox" id="raster-tile-${i}" data-raster-tile="${i}"${chosen.has(i)?' checked':''}> `
      +`${numbered?`${j+1}. `:''}${esc(t.file.name)}${t.reaches?'':' <span class="muted">(near, does not reach it)</span>'}</label>`).join('')
    +(away?`<p class="description">${away.toLocaleString('en')} more file${away===1?' lies':'s lie'} away from the study area and ${away===1?'is':'are'} not listed.</p>`:'')
    +(failed.length?`<details><summary>${failed.length.toLocaleString('en')} file${failed.length===1?'':'s'} could not be read</summary><ul>`
      +failed.map(t=>`<li>${esc(t.file.name)}: ${esc(t.failure)}</li>`).join('')+'</ul></details>':'')
    +'</fieldset>';
}
/** WHERE EACH FILE AROUND THE STUDY AREA LIES on a map `side` pixels wide, and the label its box carries. */
function tilesLayout(tiles:readonly Tile[],boundary:Boundary,side:number){
  // THE FRAME TAKES IN EACH FILE IT SHOWS WHOLE, and the study area: a file cut at the frame's edge read as a smaller file.
  const near=frameOf(tiles,boundary),shown=tiles.map((t,i)=>({t,i})).filter(({t})=>t.metadata&&inFrame(t.metadata,near));
  const [w,s,e,n]=tilesExtent(shown.map(({t})=>t.metadata!),boundary);
  // DRAWN AT ITS OWN SIZE, not scaled down, so its 14 px text is 14 px (WCAG; 0.228's fine print). As wide as the window.
  const tall=Math.max(420,Math.round(side*0.55)),cos=Math.cos((n+s)/2*Math.PI/180),k=Math.min((side-40)/((e-w)*cos),tall/(n-s));
  const W=(e-w)*cos*k,H=(n-s)*k,left=(side-W)/2,x=(lon:number)=>left+(lon-w)*cos*k,y=(lat:number)=>10+(n-lat)*k;
  const box=(b:readonly number[])=>({x:x(b[0]!),y:y(b[3]!),w:(b[2]!-b[0]!)*cos*k,h:(b[3]!-b[1]!)*k});
  const boxes=shown.map(({t})=>box(tileLonLatBounds(t.metadata!)));
  return {side,shown,boxes,left,W,H,x,y,boundary,...tileMapLabels(shown.map(({t})=>t.file.name),boxes)};
}
/** THE FILES ON THE GROUND around the study area: each file's picture where it lies, its outline (heavy where chosen), its
 *  name, and the study area over them. A click on a file chooses it or leaves it out, as its box in the list does. */
function tilesMapSvg(layout:ReturnType<typeof tilesLayout>,chosen:ReadonlySet<number>,scale:PanelScale|undefined,esc:(v:unknown)=>string,choosable=true):string{
  const {side,shown,boxes,left,W,H,x,y,boundary,labels,prefix,suffix,numbered}=layout;
  const polygons=boundary.type==='Polygon'?[boundary.coordinates]:boundary.coordinates;
  const area=polygons.map(poly=>poly.map(ring=>ring.map((p,i)=>`${i?'L':'M'}${x(p[0]!).toFixed(1)},${y(p[1]!).toFixed(1)}`).join('')+'Z').join('')).join('');
  const top=10+H+16,keyed=!!scale&&scale.breaks.length>0;
  const notes=[(choosable?'Heavy orange outline: a chosen file. Dashed: the study area.':'Heavy orange outline: the file. Dashed: the study area.')
      +(keyed?'':choosable?' No file has a small copy to draw.':' The file is drawn as its outline: it has no small copy to draw, or drawing it would read its cells.'),
    ...(prefix||suffix?[`Names on the map leave out what every name here shares: ${[prefix,suffix].filter(Boolean).join(' and ')}.`]:[]),
    ...(numbered?['A number on the map is the file\u2019s place in the list.']:[])];
  const noteTop=keyed?top+84:top+14;
  const named=choosable?`Map of the ${shown.length} files around the study area: ${shown.filter(({i})=>chosen.has(i)).length} chosen, drawn with a heavy outline.`
    :`Map of ${shown[0]?.t.file.name??'the file'} and the study area.`;
  return `<svg id="raster-tiles-map" viewBox="0 0 ${side} ${noteTop+10+22*(notes.length-1)}" width="${side}" style="max-width:100%;height:auto" role="img" aria-label="${esc(named)}">`
    +`<rect x="${left}" y="10" width="${W}" height="${H}" fill="#e8ece5"/>`
    +shown.map(({t},j)=>t.picture?`<image href="${t.picture}" x="${boxes[j]!.x}" y="${boxes[j]!.y}" width="${boxes[j]!.w}" height="${boxes[j]!.h}" preserveAspectRatio="none"/>`:'').join('')
    +shown.map(({t,i},j)=>{const b=boxes[j]!,on=chosen.has(i);
      return choosable?`<rect data-raster-tile-box="${i}" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="transparent" `
        +`stroke="${on?'#b35900':'#4d4d4d'}" stroke-width="${on?3:1}" style="cursor:pointer"><title>${esc(t.file.name)}${on?', chosen':''}</title></rect>`
        :`<rect data-raster-file-box x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="transparent" stroke="#b35900" stroke-width="3"><title>${esc(t.file.name)}</title></rect>`;}).join('')
    +`<path d="${area}" fill="none" stroke="#193d33" stroke-width="2.5" stroke-dasharray="8 4"/>`
    // ON TOP, WITH A WHITE EDGE, so a name reads over any shade; the click passes through it to the file's box.
    +shown.map(({i},j)=>labels[j]?`<text data-raster-tile-label="${i}" x="${(boxes[j]!.x+boxes[j]!.w/2).toFixed(1)}" y="${(boxes[j]!.y+boxes[j]!.h/2+5).toFixed(1)}" `
      +`text-anchor="middle" font-size="14" font-weight="600" fill="#1a1a1a" stroke="#ffffff" stroke-width="4" paint-order="stroke" pointer-events="none">${esc(labels[j])}</text>`:'').join('')
    +(keyed?scaleKeySvg(scale!,top,{shade:`Cell shade: ${scale!.label}`,classes:`${rasterClassesSaid(scale!.breaks.length+1)} of the drawn cells; clear: no value`},esc):'')
    +notes.map((note,k)=>`<text x="20" y="${noteTop+22*k}" font-size="14">${esc(note)}</text>`).join('')
    +'</svg>';
}
/** The frame the raster is drawn in, and the projection that puts anything else in it.
 *
 *  Extracted so a caller can place a mark on the raster without recomputing this arithmetic and
 *  getting a slightly different answer. The raster is GROUND, and ground is drawn under the
 *  layers that were wired beside it -- it is not a mode that replaces them. */
export function rasterFrame(grid:RasterGrid){
  // THE BOX OF THE COPY IT IS DRAWN FROM: a UTM raster's is on longitude and latitude (gis-2).
  const m=drawableGrid(grid,MAX_IMAGE_SIDE,'value').metadata;
  const [west,south,east,north]=m.bounds,cos=Math.cos((north+south)/2*Math.PI/180),scale=Math.min(800/((east-west)*cos),245/(north-south)),width=(east-west)*cos*scale,height=(north-south)*scale,x=(850-width)/2,y=(295-height)/2;
  return {west,south,east,north,cos,scale,width,height,x,y,
    project:(p:Position):[number,number]=>[x+(p[0]-west)*cos*scale,y+(north-p[1])*scale]};
}
/** `overlay` is SVG already projected by `rasterFrame(grid).project`, drawn over the cells and
 *  under the caption. Empty when nothing else was wired, which is the only time this map is
 *  honestly a picture of a raster alone. */
export function rasterSvg(grid:RasterGrid,overlay='',shade?:import('./raster-panels.js').PanelScale,
    relief?:import('./relief.js').DrawnRelief&{relief:import('./relief.js').Relief}):string{
  grid=drawableGrid(grid,MAX_IMAGE_SIDE,shade?.mode==='density'?'count':'value');
  const m=grid.metadata;
  const {west,north,cos,scale,width,height,x,y}=rasterFrame(grid);
  const path=grid.boundary?(grid.boundary.type==='Polygon'?[grid.boundary.coordinates]:grid.boundary.coordinates).flatMap(poly=>poly.map(ring=>ring.map((p,i)=>`${i?'L':'M'}${x+(p[0]-west)*cos*scale},${y+(north-p[1])*scale}`).join(' ')+'Z')).join(' '):'';
  const polygons=grid.boundary?(grid.boundary.type==='Polygon'?[grid.boundary.coordinates]:grid.boundary.coordinates):[];
  const pixelPaths=polygons.map(poly=>poly.map(ring=>ring.map((p,i)=>`${i?'L':'M'}${(p[0]-m.origin[0])/m.resolution[0]},${(p[1]-m.origin[1])/m.resolution[1]}`).join(' ')+'Z').join(' '));
  const transform=`translate(${x} ${y}) scale(${width/m.width} ${height/m.height})`,margin=grid.mask?.marginPixels||0,maskId='raster-visible-footprint';
  const shapes=(color:string)=>pixelPaths.map(d=>`<path data-raster-mask-shape d="${d}" fill="${color}" fill-rule="evenodd" stroke="${color}" stroke-width="${2*margin}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  const background=grid.mask?`<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="850" height="295" style="mask-type:alpha"><g transform="${transform}">${shapes('white')}</g></mask></defs><g transform="${transform}">${shapes('#e8ece5').replaceAll('data-raster-mask-shape','data-raster-nodata-background')}</g>`:`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#e8ece5"/>`;
  // SHADED BY ITS UNIT, WITH ITS KEY UNDER IT (2026-11-17): the caller frames it 375 high, its key below the cells.
  // HILLSHADE ALONE draws no colours, so it has no colour key: a line says how it is lit instead.
  const key='',keyBelow=relief?.relief==='hillshade'?`<text x="20" y="318" font-size="14">${esc(reliefWords(relief.relief,relief))}</text>`
    :shade?scaleKeySvg(shade,300,scaleWords(shade,'single'),esc)+(relief?`<text x="20" y="${300+80}" font-size="14">${esc(reliefWords(relief.relief,relief))}</text>`:''):'';
  return `${key}${background}<image ${grid.mask?`mask="url(#${maskId})"`:''} href="${rasterImage(grid,undefined,shade,relief)}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none" style="image-rendering:pixelated"/><path d="${path}" fill="none" stroke="#193d33" stroke-width="1.4"/>${overlay}<text x="15" y="18" font-size="14">${rasterImageFactor(m)>1?`Raster cells, each pixel the mean of ${rasterImageFactor(m)} × ${rasterImageFactor(m)}`:'Native raster cells'} · ${grid.mask?`${grid.mask.method} · margin ${margin} px · outside footprint = transparent`:'unmasked input window'} · ${shade?'clear inside = nothing to shade':'gray inside = NoData'}</text>${keyBelow}`;
}
export function downloadRaster(grid:RasterGrid):void{const url=URL.createObjectURL(new Blob([encodeRaster(grid)],{type:'image/tiff'})),link=document.createElement('a');link.href=url;link.download=grid.mask?'fieldwork-clipped.tif':'fieldwork-raster-window.tif';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}

export function clipSentence(n:WorkflowNode<'clip_raster'>,table?:string,column?:string):string{
  const p=n.params,margin=p.marginPixels||0;
  // ONLY THE CELLS BELOW A LEVEL (2026-12-10): a typed level, or the one row of a connected table's column.
  const reads=p.below?.levelColumn?.trim()||column?.trim();
  const below=table?(reads?` Of those, only the cells below the level in “${reads}” of ${table} keep their value.`
      :` Of those, only the cells below a level of ${table} keep their value; choose its column in Configure…`)
    :typeof p.below?.level==='number'?` Of those, only the cells below ${p.below.level}, in the raster’s own unit, keep their value.`:'';
  return `Keeps the cells ${p.method==='all-touched'?'the boundary touches':'whose centre is inside the boundary'}`
    +(margin?`, and ${margin} cell${margin===1?'':'s'} beyond it`:'')+', at the raster\u2019s own resolution; cells outside become no data. '
    +(p.cutline?'The boundary is its own, saved here: changing the study area does not change it.':'The boundary is the connected study area\u2019s.')+below;
}

/** The step feeding Clip raster's levels port, by name, where one is connected. */
function clipLevelTable(kit:RasterKit,nodeId:string):string|undefined{
  const w=kit.workflow(),e=w.edges.find(x=>x.to===nodeId&&x.port==='levels'),from=e&&w.nodes.find(x=>x.id===e.from);
  return from?`“${from.params.label||kit.title(from.type)}”`:undefined;
}

/** CLIP RASTER'S CONFIGURATION DIALOG (experiment 186): which cells are kept, the margin, and whose boundary. */
function openClipConfig(kit:RasterKit,nodeId:string){
  const esc=kit.esc,found=kit.workflow().nodes.find(x=>x.id===nodeId);
  if(found?.type!=='clip_raster')return;
  const node=found;
  type Draft={method:'all-touched'|'cell-center';marginPixels:number;studyArea:boolean;belowOn:boolean;level:string;levelColumn:string};
  const valid=(m:number)=>Number.isFinite(m)&&m>=0&&m<=1;
  const table=clipLevelTable(kit,nodeId),held=kit.tableOn(nodeId,'levels'),columns=held?levelColumnsOf(held):[];
  const belowOf=(d:Draft):{level?:number;levelColumn?:string}|undefined=>table?{...(d.levelColumn.trim()?{levelColumn:d.levelColumn.trim()}:{})}
    :d.belowOn?{level:Number(d.level)}:undefined;
  openConfigDialog<Draft>({
    id:'clip-config',widget:'Clip raster',step:node.params.label||kit.title('clip_raster'),
    draft:{method:node.params.method,marginPixels:node.params.marginPixels||0,studyArea:!node.params.cutline,
      belowOn:typeof node.params.below?.level==='number',level:typeof node.params.below?.level==='number'?String(node.params.below.level):'',levelColumn:node.params.below?.levelColumn??''},
    sections:draft=>({...(valid(draft.marginPixels)?{}:{blocked:true,message:{tone:'refusal' as const,text:'The margin is a number of cells from 0 to 1.'}}),
      ...(!table&&draft.belowOn&&!(draft.level.trim()!==''&&Number.isFinite(Number(draft.level)))?{blocked:true,message:{tone:'refusal' as const,text:'The level is a number, in the raster\u2019s own unit.'}}:{}),
      settings:`<div class="field"><label class="field-label" for="clip-method">Keep a cell when</label><select id="clip-method">`
        +`<option value="all-touched"${draft.method==='all-touched'?' selected':''}>the boundary covers any part of it (all touched)</option>`
        +`<option value="cell-center"${draft.method==='cell-center'?' selected':''}>its centre is inside the boundary</option></select>`
        +'<small>All touched matches GDAL except where a boundary corner lies exactly on a cell border.</small></div>'
        +`<div class="field"><label class="field-label" for="clip-margin">Margin beyond the boundary, in cells (0 to 1)</label>`
        +`<input id="clip-margin" type="number" min="0" max="1" step="0.25" value="${Number.isFinite(draft.marginPixels)?draft.marginPixels:''}">`
        +'<small>A margin needs the raster to reach that far past the boundary. Cells with no data are never filled.</small></div>'
        +(node.params.cutline?`<div class="field"><span class="field-label">Boundary</span><p class="description">Its own, drawn on the map: `
          +geometryBounds(node.params.cutline.geometry).map((v,i)=>`${['west','south','east','north'][i]} ${v.toFixed(4)}\u00b0`).join(', ')+'.</p>'
          +`<label class="check"><input type="checkbox" id="reset-clip-boundary"${draft.studyArea?' checked':''}> Use the study area\u2019s boundary instead</label></div>`
          :'<div class="field"><span class="field-label">Boundary</span><p class="description">The connected study area\u2019s. Draw the boundary on the map to give this step its own.</p></div>')
        +(table?`<div class="field"><label class="field-label" for="clip-level-column">Keep only the cells below the level in ${esc(table)}: its column</label>`
          +(columns.length?`<select id="clip-level-column"><option value="">Choose a column</option>`
            +columns.map(c=>`<option value="${esc(c)}" ${c===draft.levelColumn?'selected':''}>${esc(c)}</option>`).join('')+'</select>'
            :`<input id="clip-level-column" value="${esc(draft.levelColumn)}" placeholder="The column\u2019s name, as the table spells it">`
              +'<small>Run the workflow to choose from the table\u2019s columns of numbers.</small>')
          +'<small>The table gives one level: choose its row with Select rows before this step.</small></div>'
          :`<div class="field"><label class="check"><input type="checkbox" id="clip-below-on"${draft.belowOn?' checked':''}> Keep only the cells below a level</label>`
          +(draft.belowOn?`<label class="field-label" for="clip-level">The level, in the raster\u2019s own unit</label><input id="clip-level" type="number" step="any" value="${esc(draft.level)}">`:'')
          +'<small>Or connect a table of levels to the levels port.</small></div>'),
      preview:`<p class="muted">${esc(clipSentence({...node,params:{...node.params,method:draft.method,marginPixels:draft.marginPixels,below:belowOf(draft),...(draft.studyArea?{cutline:undefined}:{})}},table,held?levelColumnFor(held,draft.levelColumn):undefined))}</p>`}),
    wire:(root,draft,redraw)=>{
      root.querySelector<HTMLSelectElement>('#clip-method')?.addEventListener('change',e=>{draft.method=(e.target as HTMLSelectElement).value as Draft['method'];redraw();});
      root.querySelector<HTMLInputElement>('#clip-margin')?.addEventListener('change',e=>{const v=(e.target as HTMLInputElement).value;draft.marginPixels=v===''?NaN:Number(v);redraw();});
      root.querySelector<HTMLInputElement>('#clip-below-on')?.addEventListener('change',e=>{draft.belowOn=(e.target as HTMLInputElement).checked;redraw();});
      root.querySelector<HTMLInputElement>('#clip-level')?.addEventListener('change',e=>{draft.level=(e.target as HTMLInputElement).value;redraw();});
      root.querySelector<HTMLInputElement|HTMLSelectElement>('#clip-level-column')?.addEventListener('change',e=>{draft.levelColumn=(e.target as HTMLInputElement).value;redraw();});
      root.querySelector<HTMLInputElement>('#reset-clip-boundary')?.addEventListener('change',e=>{draft.studyArea=(e.target as HTMLInputElement).checked;redraw();});
    },
    apply:draft=>kit.keepChange(w=>{const t=w.nodes.find(x=>x.id===nodeId);if(t?.type!=='clip_raster')return;t.params.method=draft.method;t.params.marginPixels=draft.marginPixels;
      if(draft.studyArea)delete t.params.cutline;
      const below=belowOf(draft);if(below)t.params.below=below;else delete t.params.below;}),
  },esc);
}

/** WHAT A RASTER INPUT HOLDS, in one sentence: the file, where from, the window and the cells' registration. */
export function rasterSentence(n:WorkflowNode<'raster_input'>):string{
  // SATELLITE FILES (experiment 250): nothing is chosen here; the files are the connected search's.
  if(n.params.source==='satellite-files')return 'Reads the satellite files the connected search found into one raster over the study area’s bounding window, at the files’ own cells.';
  const a=n.params.asset;
  if(!a)return 'Keeps the window of a GeoTIFF around the study area, from a file or tiles on this device or at a URL. Nothing is kept yet.';
  if(a.source.files?.length)return `Keeps ${a.metadata.width} × ${a.metadata.height} cells from ${a.source.files.length} file${a.source.files.length===1?'':'s'} laid side by side `
    +`(${a.source.files.length<=4?a.source.files.map(f=>f.filename).join(', '):`${a.source.files.slice(0,3).map(f=>f.filename).join(', ')} and ${a.source.files.length-3} more`}), from this device, around the study area`
    +(a.source.differingCells?`; ${a.source.differingCells.toLocaleString('en')} cells were given different values by two files, and the later file's is kept`:'')+'.';
  const from=a.source.url?`read in parts from ${(()=>{try{return new URL(a.source.url).hostname;}catch{return a.source.url;}})()}`:'from a file on this device';
  return `Keeps ${a.metadata.width} × ${a.metadata.height} cells of ${a.source.filename}, ${from}, around the study area`
    +`${a.source.metadata.sourceRegistration?'; its values sit at grid nodes and are read as the cells around them':''}.`;
}

/** WHAT RASTER INPUT'S AND CLIP RASTER'S INSPECTORS ARE GIVEN (2026-11-20, moved out of app.ts when Raster input learned
 *  to stream a window past what a tab holds, and Clip raster's receipt to name its boundary by digest). Reading a file,
 *  drawing a preview and finding the study area stay in app.ts, with what they read; the kit runs them. */
export interface RasterKit extends StepKit {
  facts:(nodeId:string)=>string|undefined;
  ran:()=>boolean;
  /** A change the project must keep. */
  keepChange:(edit:(w:Workflow)=>void)=>void;
  prepare:(n:WorkflowNode<'raster_input'>)=>void;
  previewClip:(n:WorkflowNode<'clip_raster'>,e:Event)=>void;
  downloadClipped:(n:WorkflowNode<'clip_raster'>,e:Event)=>void;
  addMap:(n:WorkflowNode)=>void;
  /** Whether a kept window's bytes are on this device, said in `host`. */
  presence:(n:WorkflowNode<'raster_input'>,host:HTMLElement)=>void;
  /** What the last run's reading of a step said: its receipt's sentence. */
  method:(nodeId:string)=>string|undefined;
  /** The satellite product the connected search found files of, or null. */
  product:(nodeId:string)=>{route:{label:string}}|null;
}
/** RASTER INPUT ON THE STANDARD INSPECTOR (experiments 186, 198): name, inputs, one sentence with Configure…, and what it
 *  holds. CLIP RASTER ON IT (experiment 186, 0.149.0): its method, margin and boundary in Configure…, the boundary drawn
 *  on the map beside it, and what the last run kept. The country WorldPop is offered for is read from the study area, in
 *  Configure… (2026-11-10). */
export const rasterInspector:OwnInspector<'raster_input'|'clip_raster'>={
  markup:(n,kit)=>{const k=kit as RasterKit,esc=kit.esc,why=k.unfinished(n.id);
    if(n.type==='raster_input'){const node=n as WorkflowNode<'raster_input'>,asset=node.params.asset;
      // SATELLITE FILES (2026-12-26, the practitioner: *"I wonder why there is no preview"*): the files are the search's,
      // so the Result says what the last run read, not "choose a GeoTIFF".
      if(node.params.source==='satellite-files'){const read=k.method(n.id);
        return kit.section('Label',kit.name('raster-label',node.params.label||'Raster input'))
          +kit.section('Inputs',kit.inputs(n,{files:'Satellite files, from Search a satellite catalog',area:'Study area, over whose bounding window the files are read'}))
          +kit.section('Settings',`<p class="standard-sentence">${esc(rasterSentence(node))}</p>`
            +'<div class="inspector-actions"><button id="prepare-raster" class="button primary">Configure…</button></div>')
          +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}" data-raster-result>${esc(why?`The last run could not compute this step: ${why}`
            :read??'Run the workflow to read the files into a raster.')}</p>`);}
      return kit.section('Label',kit.name('raster-label',node.params.label||'Raster input'))
        +kit.section('Inputs',kit.inputs(n,{area:'Study area, around which a window is kept'}))
        +kit.section('Settings',`<p class="standard-sentence">${esc(rasterSentence(node))}</p>`
          +'<div class="inspector-actions"><button id="prepare-raster" class="button primary">Configure…</button></div>')
        +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why?`The last run could not compute this step: ${why}`
          :asset?`Holds ${asset.metadata.width} × ${asset.metadata.height} cells of ${asset.source.filename}.`:'Nothing kept yet: choose a GeoTIFF in Configure…')}</p>`.replace('<p class="standard-result','<p data-raster-result class="standard-result')
          +(asset?'<div data-raster-presence></div>':''));
    }
    const node=n as WorkflowNode<'clip_raster'>,facts=k.facts(n.id)??'';
    const count=(name:string)=>{const m=new RegExp(`fw:${name} (\\d+)`).exec(facts);return m?Number(m[1]):undefined;};
    const inside=count('insideCellCount'),valid=count('validCellCount'),below=count('belowLevelCellCount');
    const level=belowLevelOf(facts);
    const table=clipLevelTable(k,n.id),held=k.tableOn(n.id,'levels');
    return kit.section('Label',kit.name('clip-raster-label',node.params.label||'Clip raster'))
      +kit.section('Inputs',kit.inputs(n,{raster:'Raster to clip',area:'Study area, whose boundary is copied as the cutline',levels:'A table of one level, to keep the cells below it (optional)'}))
      +kit.section('Settings',`<p class="standard-sentence">${esc(clipSentence(node,table,held?levelColumnFor(held,node.params.below?.levelColumn):undefined))}</p>`
        +'<div class="inspector-actions"><button id="configure-step" class="button primary">Configure…</button>'
        +'<button id="preview-raster-clip" class="button">Draw the boundary on the map…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">${esc(why?`The last run could not compute this step: ${why}`
        :inside!==undefined&&below!==undefined?`${below.toLocaleString('en')} cell${below===1?'':'s'} below ${level} kept, of ${(valid??0).toLocaleString('en')} with a value inside the boundary. The others are no data.`
        :inside!==undefined?`${inside.toLocaleString('en')} cell${inside===1?'':'s'} kept inside the boundary, ${(valid??0).toLocaleString('en')} of them with a value. Cells outside are no data.`
        :k.ran()?'Run to clip the raster.':'Not run yet.')}</p>`
        +'<div class="inspector-actions"><button id="download-node-raster" class="button">Download GeoTIFF</button><button id="add-raster-map" class="button">Add raster map</button></div>');},
  wire:(n,kit,root)=>{const k=kit as RasterKit;
    if(n.type==='raster_input'){const node=n as WorkflowNode<'raster_input'>;
      root.querySelector('#prepare-raster')?.addEventListener('click',()=>node.params.source==='satellite-files'?openSatelliteRasterConfig(k,node):k.prepare(node));
      // A WINDOW THAT TRAVELLED WITHOUT ITS BYTES (experiment 209): said on the Result line; read again in Configure… (186).
      const host=root.querySelector<HTMLElement>('[data-raster-presence]');if(host)k.presence(node,host);
      return;}
    const node=n as WorkflowNode<'clip_raster'>;
    root.querySelector('#configure-step')?.addEventListener('click',()=>openClipConfig(k,n.id));
    root.querySelector('#preview-raster-clip')?.addEventListener('click',e=>k.previewClip(node,e));
    // Clip raster's own download, of the masked grid; Raster input's is in its dialog (186, 2026-11-17).
    root.querySelector('#download-node-raster')?.addEventListener('click',e=>k.downloadClipped(node,e));
    root.querySelector('#add-raster-map')?.addEventListener('click',()=>k.addMap(n));
  },
};

/** RASTER INPUT READING SATELLITE FILES, IN CONFIGURE… (2026-12-26). Opened on the file dialog it said WorldPop and "No file
 *  chosen." beside a step that had read band 11 into 584,260 cells. Nothing is chosen here but the layer, where the product
 *  has more than one; the preview is what the last run read, as its receipt states it, since the raster itself is let go
 *  after a run to keep memory free. */
function openSatelliteRasterConfig(kit:RasterKit,node:WorkflowNode<'raster_input'>){
  const esc=kit.esc,product=kit.product(node.id),read=kit.method(node.id);
  void import('./satellite-grid-sample.js').then(({gridReaderFor,layerKeyOf})=>{
    const reader=product?gridReaderFor(product as never):null,layers=reader?Object.entries(reader.layers):[];
    const draft={layer:reader?layerKeyOf(reader,node.params.layer):node.params.layer??''};
    openConfigDialog<typeof draft>({
      id:'raster-satellite-config',widget:'Raster input',step:node.params.label||'Raster input',draft,
      sections:d=>({
        settings:`<p>The files are the ones <strong>Search a satellite catalog</strong> found${product?`, of ${esc(product.route.label)}`:''}. `
          +'Change the search there; nothing is chosen here.</p>'
          +(layers.length>1?`<div class="field"><label class="field-label" for="raster-satellite-layer">Layer</label><select id="raster-satellite-layer">`
            +layers.map(([key,l])=>`<option value="${esc(key)}"${key===d.layer?' selected':''}>${esc(l.label)}</option>`).join('')+'</select></div>'
            :layers.length?`<p>Layer: ${esc(layers[0]![1].label)}, the only one this product offers.</p>`:'')
          +'<p>They are read over the study area’s bounding window, at their own cells and in their own grid, nothing resampled.</p>',
        preview:`<p data-satellite-reading>${esc(read??(product?'Not read yet. Run the workflow to read the files; what was read is described here.'
          :'No files yet. Connect Search a satellite catalog to files, and run.'))}</p>`,
        ...(product?{}:{message:{tone:'warning' as const,text:'Connect Search a satellite catalog to files: the files are its.'}})}),
      wire:(root,d,redraw)=>{root.querySelector<HTMLSelectElement>('#raster-satellite-layer')?.addEventListener('change',e=>{d.layer=(e.target as HTMLSelectElement).value;redraw();});},
      apply:d=>{if(layers.length>1)kit.keepChange(w=>{(w.nodes.find(x=>x.id===node.id) as WorkflowNode<'raster_input'>).params.layer=d.layer;});},
    },esc);
  });
}
