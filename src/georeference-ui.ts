import {metresEast,metresNorth,nearbyMetres} from './earth.js';
import {exampleById,verifiedFile} from './example-catalog.js';
/** GEOREFERENCED MAP IMAGE, CONFIGURED (experiments 186 and 201): the image, how it is placed -- by a world file, or by
 *  points matched between the image and today's map -- and how far it can be read through.
 *
 *  The practitioner, 2026-11-10: *"We can have an interface that pairs control points between the image and a map of
 *  the place"*; *"we should be able to do the georeferencing by hand"*; *"How do we point the user to the right pairs of
 *  points is the question."*
 *
 *  BY HAND, AND BY NUMBERS. Every matched point is a row of fields -- a name, its pixel on the image, its longitude and
 *  latitude -- that a click fills and a person can type, so a manual can say exactly what to enter and a person who
 *  cannot click precisely can still place a plan. The residuals update as points are added: on the ground, in metres,
 *  for each point, and, once there are more points than the fit needs, with the point left out, which is what shows a
 *  pair that fits only because it is in the fit.
 *
 *  GUIDED, NOT DONE FOR THEM. The dialog says what makes a good pair. Once a fit exists, a point clicked on the image is
 *  shown where the fit expects it on the map, as a ring to search near; the person still finds and clicks it.
 *
 *  WHERE TO LOOK, IN A WORKED EXAMPLE (experiment 201: *"How do we point the user to the right pairs of points is the
 *  question"*). The example names each feature to find and why; a slow pulse, about 0.4 a second and far below the three
 *  flashes a second WCAG 2.3.1 allows, marks the area on both panes, sized to the feature, so the exact click is still
 *  the learner's. It holds still for anyone whose system asks for reduced motion, and a setting turns it off. It says
 *  whether a click landed on the feature; it never fills a field.
 *
 *  The map pane fetches OpenStreetMap's tiles, which sends the area viewed to its servers, and says so. */
import L from 'leaflet';
import {guardCanvasRedraw} from './leaflet-canvas-guard.js';
guardCanvasRedraw(L);
import type {Escape} from './types.js';
import {openConfigDialog} from './config-dialog.js';
import {errorHistory,expectedFromOthers,fitPlacement,fitShape,groundMetres,MIN_POINTS,onGuide,type ControlPoint,type GuidePoint,type Placement,type PlacementModel} from './georeference.js';
import {readWorldFile,turnedCorners,type WorldFile} from './map-image.js';
import {boxToWgs84,dms,footprintOf,graticuleLines,holdPicture,northUpPixels,paletteRgb,northUpPlan,pictureOrValues,printedSheetOf,projectionOf,type Box,type PictureTags} from './geotiff-picture.js';
import {TurnedImage} from './turned-image.js';

export interface MapImageDraft {
  label:string;
  image?:{data:string;width:number;height:number;bytes:number;sha256:string;filename?:string};
  /** A new file chosen in this dialog, kept on Apply. */
  file?:File;
  placement:'world-file'|'points';
  worldText?:string; worldName?:string;
  model:PlacementModel; points:ControlPoint[];
  opacity:number;
  /** The worked example's features to find, read only. */
  guide?:GuidePoint[];
  /** The image a worked example offers, served beside the application. */
  offered?:OfferedImage;
  /** WHERE A GEOTIFF'S OWN TAGS PUT IT (TODO 35): the placement a shift starts from, kept beside any correction. */
  tags?:{world:WorldFile;said:string;printed?:Box;
    /** The sheet's own longitude and latitude (its datum), which its printed numbers are in. */
    geographic?:string;datum?:string};
  /** The printed sheet, in longitude and latitude, the image is cut to on Apply so its margin covers no neighbour. */
  clip?:Box;
  /** Why the last file chosen could not be read, said beside the picker. */
  readError?:string;
}
export interface OfferedImage {url?:string; from?:{example:string;path:string}; filename:string; credit:string; width?:number; height?:number}

/** The cue, on or off, for this visit: a viewer's choice, not the workflow's. */
let cuesOn=true;

const round=(v:number,d:number)=>Number.isFinite(v)?v.toFixed(d):'';

/** The fit with each point left out in turn: how far that point is from where the others put it. */
function leftOut(points:readonly ControlPoint[],model:PlacementModel,base?:WorldFile):(number|null)[]{
  if(points.length<=MIN_POINTS[model])return points.map(()=>null);
  return points.map((p,i)=>{
    try{const others=fitPlacement(points.filter((_,j)=>j!==i),model,base),{a,b,c,d,e,f}=others.coefficients;
      const lon=a*p.pixel[0]+b*p.pixel[1]+c,lat=d*p.pixel[0]+e*p.pixel[1]+f;
      return nearbyMetres([lon,lat],p.lonlat);}
    catch{return null;}
  });
}

export function openMapImageConfig(o:{step:string;initial:MapImageDraft;esc:Escape;
  /** Where to open the map pane where nothing is placed yet: the study area's extent, if there is one. */
  near?:[number,number,number,number];
  apply:(draft:MapImageDraft,placement:{world:WorldFile;fit?:Placement})=>void}):void{
  const {esc}=o;
  let dispose:(()=>void)|undefined;
  let view:{center:L.LatLngExpression;zoom:number}|undefined;
  /** START AGAIN asks once before it clears (the practitioner, 2026-11-12, emptying the pairs one by one on Hagelloch). */
  let confirmingReset=false;
  let active=0,imageZoom=1,previewing=false,previewOpacity=0.6;
  /** The draft's file placement, for the sentence a shift is described in. */
  let draftTags:MapImageDraft['tags'];
  // WHERE THE SHEET PANE IS LOOKING, as fractions of the image, kept across zooms and redraws (the practitioner,
  // 2026-11-10: "once zoomed in it's hard to figure out where the glowing circle is").
  let look:{fx:number;fy:number}|undefined;
  /** THE SCAN, DECODED ONCE PER OPENING (measured 2026-12-26, TODO "Placing a scan"): the markup carried the image as a
   *  data URL, so each redraw wrote 61 MB of text into the dialog (about 180 ms on Snow's Map 2) and the browser decoded
   *  its 130 million pixels again (about 400 ms), twice for every number typed. The element is now made once and put
   *  back in its place after each redraw; its listeners are taken off with the redraw that replaced them. */
  let scan:{data:string;img:HTMLImageElement}|undefined;
  let scanListeners:AbortController|undefined;
  /** The guide's positions are pixels of the example's own image: on any other image they point at nothing. */
  const guideFits=(d:MapImageDraft)=>!!d.guide?.length&&!!d.image
    &&(!d.offered?.width||(d.image.width===d.offered.width&&d.image.height===d.offered.height));
  if(o.initial.guide?.length&&!o.initial.points.length)o.initial.points.push({id:o.initial.guide[0]!.id,pixel:[NaN,NaN],lonlat:[NaN,NaN]});
  const fitOf=(d:MapImageDraft):Placement|undefined=>{
    const ok=d.points.filter(p=>[...p.pixel,...p.lonlat].every(Number.isFinite));
    // THE FILE'S OWN PLACEMENT before any pair, so it can be previewed over today's map and checked at once.
    if(d.model==='shift'&&d.tags&&!ok.length){const w=d.tags.world;
      return {model:'shift',points:0,world:w,residuals:[],rmsM:0,maxM:0,
        coefficients:{a:w.xScale,b:w.xSkew,c:w.xOrigin-w.xScale*0.5-w.xSkew*0.5,d:w.ySkew,e:w.yScale,f:w.yOrigin-w.ySkew*0.5-w.yScale*0.5}};}
    if(ok.length<MIN_POINTS[d.model])return undefined;
    try{return fitPlacement(ok,d.model,d.tags?.world);}catch{return undefined;}
  };
  openConfigDialog<MapImageDraft>({
    id:'map-image-config',widget:'Georeferenced map image',step:o.step,draft:structuredClone({...o.initial,file:undefined}),wide:true,
    sections:d=>{
      draftTags=d.tags;
      const image=d.image;
      const settings=''
        +`<div class="field"><label class="field-label" for="map-image-file">The map image</label>`
          +`<input id="map-image-file" type="file" accept="image/png,image/jpeg,image/tiff,.png,.jpg,.jpeg,.tif,.tiff">`
          +(d.offered&&!image?`<p><button type="button" class="button" id="map-image-offered">Use this example's image: ${esc(d.offered.filename)}</button></p>`
            +`<p class="muted">${esc(d.offered.credit)}</p>`:'')
          +(d.readError?`<p class="config-message config-message-warning" role="alert" id="map-image-read-error">${esc(d.readError)}</p>`:'')
          +`<p class="muted">${image?`${esc(image.filename||'The image')}: ${image.width.toLocaleString('en-US')} × ${image.height.toLocaleString('en-US')} pixels.`
            :'A scan or export of a published map, drawn as ground under everything the workflow produces.'}</p></div>`
        +`<div class="field"><label class="field-label" for="map-image-placement">How to place it</label><select id="map-image-placement">`
          +`<option value="world-file" ${d.placement==='world-file'?'selected':''}>From a world file (.jgw, .pgw, .wld)</option>`
          +`<option value="points" ${d.placement==='points'?'selected':''}>By matching points on the image and today's map</option></select></div>`
        +(d.placement==='world-file'
          ?`<div class="field"><label class="field-label" for="map-image-world">The world file</label>`
            +`<input id="map-image-world" type="file" accept=".jgw,.pgw,.wld,.tfw,text/plain">`
            +`<p class="muted">${d.worldText?`${esc(d.worldName||'Chosen')}.`:'Six lines beside the image that say where it sits; a turned one is drawn turned.'}</p></div>`
          :pointsPanel(d))
        +`<div class="field"><label class="field-label" for="map-image-opacity">How far you can read through it</label>`
          +`<input id="map-image-opacity" type="range" min="0" max="1" step="0.05" value="${d.opacity}">`
          +`<span class="muted">${Math.round(d.opacity*100)}%</span></div>`;
      // APPLY WAITS FOR A PLACEMENT, and says what it is waiting for.
      const missing=!d.image?'Choose the map image.'
        :d.placement==='world-file'?(d.worldText?'':'Choose the world file, or place the image by matching points.')
        :fitOf(d)?'':`Match at least ${MIN_POINTS[d.model]} points for this placement.`;
      return {settings,blocked:!!missing,...(missing?{message:{tone:'warning' as const,text:missing}}:{})};
    },
    beforeRedraw:()=>{dispose?.();dispose=undefined;},
    wire:(root,d,redraw)=>{
      const useFile=async(file:File)=>{
        delete d.readError;
        if(/\.tiff?$/i.test(file.name)||file.type==='image/tiff'){
          const read=await readTiffPicture(file,o.near);
          d.image=read.image;d.file=file;d.tags=read.tags;
          if(read.tags.printed)d.clip=boxToWgs84(read.tags.printed,read.tags.geographic!);d.placement='points';d.model='shift';
          d.points=[{id:'',pixel:[NaN,NaN],lonlat:[NaN,NaN]}];active=0;
          redraw();return;
        }
        const bitmap=await createImageBitmap(file);
        const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));
          r.onerror=()=>reject(new Error('That image could not be read.'));r.readAsDataURL(file);});
        d.image={data,width:bitmap.width,height:bitmap.height,bytes:file.size,sha256:'',filename:file.name};bitmap.close();
        d.file=file;d.points=[];active=0;
        if(d.guide?.length)d.points.push({id:d.guide[0]!.id,pixel:[NaN,NaN],lonlat:[NaN,NaN]});
        redraw();
      };
      root.querySelector<HTMLInputElement>('#map-image-file')?.addEventListener('change',e=>{
        const file=(e.target as HTMLInputElement).files?.[0];
        // A FILE THAT CANNOT BE READ SAYS WHY, beside the picker, rather than nothing happening (TODO 35).
        if(file)void useFile(file).catch(error=>{d.readError=error instanceof Error?error.message:String(error);redraw();});});
      // THE EXAMPLE'S OWN IMAGE, fetched from beside the application: the same bytes a person would download and choose.
      root.querySelector<HTMLButtonElement>('#map-image-offered')?.addEventListener('click',async e=>{
        const button=e.target as HTMLButtonElement,offered=d.offered!;button.disabled=true;button.textContent='Fetching the image…';
        try{
          let blob:Blob;
          if(offered.from){
            // FROM THE EXAMPLE'S REPOSITORY, at its pinned commit, and refused unless its digest is the one pinned.
            const example=exampleById(offered.from.example);
            if(!example)throw new Error(`${offered.from.example} is not in this version's catalog of worked examples.`);
            blob=new Blob([await verifiedFile(example,offered.from.path) as BlobPart],{type:offered.from.path.endsWith('.png')?'image/png':'image/jpeg'});
          }else{
            const response=await fetch(offered.url!);
            if(!response.ok)throw new Error(`The example's image could not be fetched (${response.status}).`);
            blob=await response.blob();
          }
          await useFile(new File([blob],offered.filename,{type:blob.type||'image/jpeg'}));
        }catch(error){button.disabled=false;button.textContent=`Use this example's image: ${offered.filename}`;
          root.querySelector('.muted')?.insertAdjacentText('afterend',error instanceof Error?` ${error.message}`:'');}
      });
      root.querySelector<HTMLSelectElement>('#map-image-placement')?.addEventListener('change',e=>{
        d.placement=(e.target as HTMLSelectElement).value==='points'?'points':'world-file';redraw();});
      root.querySelector<HTMLInputElement>('#map-image-world')?.addEventListener('change',async e=>{
        const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;
        d.worldText=await file.text();d.worldName=file.name;redraw();});
      root.querySelector<HTMLInputElement>('#geo-clip')?.addEventListener('change',e=>{
        if((e.target as HTMLInputElement).checked&&d.tags?.printed)d.clip=boxToWgs84(d.tags.printed,d.tags.geographic??'+proj=longlat +datum=WGS84 +no_defs');else delete d.clip;redraw();});
      root.querySelector<HTMLInputElement>('#map-image-opacity')?.addEventListener('change',e=>{
        d.opacity=Number((e.target as HTMLInputElement).value);redraw();});
      if(d.placement==='points')wirePoints(root,d,redraw);
    },
    apply:d=>{
      dispose?.();dispose=undefined;
      if(d.placement==='world-file'){
        o.apply(d,{world:readWorldFile(d.worldText!)});return;
      }
      const fit=fitOf(d)!;
      // CUT TO THE PRINTED SHEET in its final placement, so its margin covers no neighbour (TODO 35). North up only.
      if(d.clip&&d.image&&Math.abs(fit.world.xSkew)<1e-12&&Math.abs(fit.world.ySkew)<1e-12){
        void cutToSheet(d.image,fit.world,d.clip).then(cut=>{if(cut){d.image=cut.image;o.apply(d,{world:cut.world,fit:{...fit,world:cut.world}});}
          else o.apply(d,{world:fit.world,fit});});
        return;
      }
      o.apply(d,{world:fit.world,fit});
    },
  },esc);

  function pointsPanel(d:MapImageDraft):string{
    if(!d.image)return '<p class="muted">Choose the map image first.</p>';
    const fit=fitOf(d),out=leftOut(d.points.filter(p=>[...p.pixel,...p.lonlat].every(Number.isFinite)),d.model,d.tags?.world);
    let k=0;
    const fits=guideFits(d),target=fits?d.guide?.[active]:undefined,status=(v:boolean|null)=>v===null?'not clicked yet':v?'on the feature':'not on it yet: look inside the ring';
    const found=target&&d.points[active]?onGuide(d.points[active]!,target):null;
    const worked=!d.guide?.length?'':d.image&&!fits
      ?`<div class="geo-worked" id="geo-worked"><p><strong>Worked example:</strong> its features to find are on its own image, `
        +`${esc(d.offered?.filename??'the example\'s image')}${d.offered?.width?` (${d.offered.width.toLocaleString('en-US')} × ${d.offered.height!.toLocaleString('en-US')} pixels)`:''}. `
        +`This image is different, so no cue is shown: find your own pairs.</p></div>`
      :`<div class="geo-worked" id="geo-worked">`
      +(target
        ?`<p><strong>Worked example, point ${active+1} of ${d.guide.length}: ${esc(target.id)}.</strong> ${esc(target.why)}</p>`
          +`<p id="geo-found">On the image: ${status(found!.image)}. On today's map: ${status(found!.map)}.</p>`
        :`<p><strong>Worked example:</strong> each of its ${d.guide.length} features has a row above. This point is yours to choose.</p>`)
      +`<label class="geo-cue-toggle"><input type="checkbox" id="geo-cues" ${cuesOn?'checked':''}> Show where to look (a slow pulse)</label></div>`;
    return worked+`<div class="geo-guide"><p><strong>Good pairs</strong> are things that have not moved: a church, a bridge, an old `
        +`road junction, the corner of a building still standing. Spread them across the image, corners as well as the middle. `
        +`Three fix a placement; a fourth and fifth measure it. Where the sheet prints its own grid or frame with known `
        +`coordinates, use those first.</p></div>`
      +`<div class="field"><label class="field-label" for="map-image-model">Placement</label><select id="map-image-model">`
        +`<option value="affine" ${d.model==='affine'?'selected':''}>Turned and stretched as needed (affine, 3 points or more)</option>`
        +`<option value="north-up" ${d.model==='north-up'?'selected':''}>North up, no turning (2 points or more)</option>`
        +(d.tags?`<option value="shift" ${d.model==='shift'?'selected':''}>Moved from the file’s own placement (1 point or more)</option>`:'')+`</select></div>`
      // WHAT THE FILE SAID OF ITSELF, and the printed sheet it is cut to (TODO 35).
      +(d.tags?`<div class="geo-tags"><p><strong>The file’s own placement:</strong> ${esc(d.tags.said)}. Previewed over today’s map below `
        +`before any pair; its graticule is drawn dashed, and the sheet’s printed ticks and edge should lie on it. Where they do not, `
        +`match a pair or two and the placement moves by where they say.`
        +(d.tags.datum&&d.tags.datum!=='WGS 84'?` The sheet numbers its ticks on ${esc(d.tags.datum.split(',')[0]!)}, and today’s map is WGS 84: for a printed `
          +`corner, click where the dashed lines cross rather than typing its printed numbers.`:'')+`</p>`
        +(d.tags.printed?`<label class="check"><input type="checkbox" id="geo-clip" ${d.clip?'checked':''}> Keep only the printed sheet, `
          +`${esc(dms(d.tags.printed[0],['E','W']))} to ${esc(dms(d.tags.printed[2],['E','W']))}, ${esc(dms(d.tags.printed[1],['N','S']))} to `
          +`${esc(dms(d.tags.printed[3],['N','S']))}${d.tags.datum&&d.tags.datum!=='WGS 84'?` on ${esc(d.tags.datum.split(',')[0]!)}`:''}, so its margin covers no neighbouring sheet</label>`:'')+`</div>`:'')
      +`<div class="geo-panes"><div><p class="geo-pane-title">On the image <span id="geo-cursor" class="geo-cursor"></span></p>`
        +`<div class="geo-image-tools"><button type="button" class="button small" data-geo-zoom="1.5">Zoom in</button>`
        +`<button type="button" class="button small" data-geo-zoom="0.667">Zoom out</button></div>`
        +`<div class="geo-image-wrap"><span class="geo-crosshair" aria-hidden="true"></span>`
        +`<div class="geo-pane geo-image-pane" id="geo-image-pane" tabindex="0" role="region" aria-label="The map image; scroll with the arrow keys"><div class="geo-image-frame" id="geo-image-frame">`
        +`<img id="geo-image" alt="The map image" draggable="false"><div id="geo-image-marks"></div></div></div></div></div>`
        +`<div><p class="geo-pane-title">On today's map</p>`
        +`<p class="geo-map-how" id="geo-map-how">Drag to move the map. <strong>Shift + click</strong> to place the point. `
        +`<strong>Press and hold</strong> a numbered point, then drag, to move it.</p><div class="geo-pane" id="geo-map-pane"></div>`
        +`<p class="muted">Tiles from OpenStreetMap: the area you view is sent to its servers.</p></div></div>`
      +`<table class="geo-points"><thead><tr><th>Clicks fill</th><th>Feature</th><th>Image x</th><th>Image y</th><th>Longitude</th><th>Latitude</th>`
        +`<th>Error, m</th><th>Left out, m</th><th></th></tr></thead><tbody>`
      +d.points.map((p,i)=>{
        const done=[...p.pixel,...p.lonlat].every(Number.isFinite);
        const r=done&&fit?fit.residuals[k]:undefined,lo=done?out[k]:null;if(done)k++;
        const doubt=lo!==null&&fit&&lo>2*Math.max(1,fit.rmsM);
        return `<tr data-geo-row="${i}"${doubt?' class="geo-doubt"':''}><td><input type="radio" name="geo-active" value="${i}" ${i===active?'checked':''} aria-label="Clicks fill point ${i+1}"></td>`
          +`<td><input data-geo-field="id" value="${esc(p.id)}" aria-label="Feature"></td>`
          +(['x','y','lon','lat'] as const).map((f,j)=>{const v=j<2?p.pixel[j]:p.lonlat[j-2];
            return `<td><input data-geo-field="${f}" inputmode="decimal" value="${Number.isFinite(v)?round(v!,j<2?1:6):''}" aria-label="${f}"></td>`;}).join('')
          +`<td>${r?round(r.metres,0):''}</td><td>${lo!==null?round(lo,0):''}${doubt?' · check this pair':''}</td>`
          +`<td><button type="button" class="button small danger" data-geo-remove="${i}" aria-label="Remove point ${i+1}">Remove</button></td></tr>`;
      }).join('')+`</tbody></table>`
      +`<div class="inspector-actions"><button type="button" class="button" id="geo-add-point">+ Add a point</button>`
      +(d.points.length?`<button type="button" class="button danger" id="geo-reset">Start again</button>`:'')+`</div>`
      +(confirmingReset?`<div class="config-message config-message-warning" role="alert" id="geo-reset-confirm"><p>Remove every pair and return `
        +`today's map to where it opens? The image stays.</p><div class="config-message-actions">`
        +`<button type="button" class="button" id="geo-reset-keep">Keep the pairs</button>`
        +`<button type="button" class="button danger" id="geo-reset-yes">Start again</button></div></div>`:'')
      +`<p class="standard-sentence" id="geo-fit">${fit?esc(fitText(fit)):`Match ${MIN_POINTS[d.model]} points or more to place the image.`}</p>`
      +liveCheck(d,fit,out)
      +`<p><button type="button" class="button" id="geo-preview-toggle" ${fit?'':'disabled'} aria-expanded="${previewing&&!!fit}">`
        +`${previewing&&fit?'Close the preview':'Preview on today’s map'}</button>`
        +(fit?'':` <span class="muted">Once ${MIN_POINTS[d.model]} pairs place it.</span>`)+`</p>`
      +(previewing&&fit?`<div class="geo-preview-block"><p class="geo-pane-title">The image as placed, over today's map</p>`
        +`<div class="field"><label class="field-label" for="geo-preview-opacity">See through the image</label>`
        +`<input id="geo-preview-opacity" type="range" min="0" max="1" step="0.05" value="${previewOpacity}"> `
        +`<span class="muted" id="geo-preview-opacity-value">${Math.round(previewOpacity*100)}% opaque</span></div>`
        +`<div class="geo-pane geo-preview" id="geo-preview"></div>`
        +`<p class="muted">Each pair is drawn twice: a ring where the placement puts your click on the image, a dot where you clicked `
        +`today's map, joined by its error. Streets and buildings that line up across the image are the check that matters. `
        +`Tiles from OpenStreetMap: the area you view is sent to its servers.</p></div>`:'');
  }

  /** THE LIVE CHECK (experiment 201): the pair just made against the others, what the fit implies, the error as pairs
   *  were added, and, as the cursor moves over the map, how far it is from where the other pairs expect the feature --
   *  with the instruction to find the feature first, so the number checks a click and does not replace looking. */
  function liveCheck(d:MapImageDraft,fit:Placement|undefined,out:(number|null)[]):string{
    const done=(p:ControlPoint)=>[...p.pixel,...p.lonlat].every(Number.isFinite);
    const complete=d.points.filter(done),min=MIN_POINTS[d.model],p=d.points[active];
    const name=p?.id?`“${esc(p.id)}”`:`pair ${active+1}`;
    let pair:string;
    if(!p)pair='Add a pair to begin.';
    else if(!p.pixel.every(Number.isFinite))pair=`For ${name}: click the feature on the image, then the same feature on the map.`;
    else if(!p.lonlat.every(Number.isFinite))pair=`For ${name}: now find the same feature on the map and click it.`;
    else if(complete.length<=min)pair=`${name[0]!.toUpperCase()+name.slice(1)} is pair ${complete.indexOf(p)+1} of the ${min} the fit needs. `
      +`It can be checked against the others from pair ${min+1}.`;
    else{
      const lo=out[complete.indexOf(p)],typical=fit?Math.max(1,fit.rmsM):1;
      pair=lo===null||lo===undefined?`${name} cannot be checked yet.`
        :`${name[0]!.toUpperCase()+name.slice(1)} is ${Math.round(lo)} m from where your other ${complete.length-1} pairs put it.`
          +(lo>2*typical?' That is more than twice their typical error: look again at both halves.':'');
    }
    const lat=complete.length?complete.reduce((s,c)=>s+c.lonlat[1],0)/complete.length:0;
    const shape=fit?fitShape(fit,lat):undefined;
    const turn=shape?Math.abs(shape.turnDeg)<0.05?'not turned':`turned ${Math.abs(shape.turnDeg).toFixed(1)}° ${shape.turnDeg>0?'anticlockwise':'clockwise'}`:'';
    const history=errorHistory(complete,d.model,d.tags?.world);
    return `<div class="geo-live" id="geo-live" aria-live="polite">`
      +`<p id="geo-live-pair"><strong>This pair:</strong> ${pair}</p>`
      +(shape?`<p id="geo-live-shape"><strong>What the fit implies:</strong> ${shape.acrossM.toFixed(2)} m a pixel across, `
        +`${shape.downM.toFixed(2)} m down, ${turn}. Check it against the sheet’s scale bar; a sheet drawn north up should be turned little.</p>`:'')
      +(history.length?`<p id="geo-live-history"><strong>Overall error as pairs were added:</strong> `
        +history.map(h=>`${h.pairs} pairs ${Math.round(h.rmsM)} m`).join(' · ')+`. When it stops changing, more pairs add little.</p>`:'')
      +`<p class="geo-look-first"><strong>Find the feature on the map by looking first.</strong> The distance below checks where `
        +`your cursor is against your other pairs; it does not show where the feature is, and it is only as good as they are.</p>`
      +`<p id="geo-hover" class="muted">${fit&&p?.pixel.every(Number.isFinite)?'Move over the map to see the distance.':'Shown once the image half is clicked and other pairs can place it.'}</p>`
      +`</div>`;
  }

  function fitText(fit:Placement):string{
    // THE FILE'S OWN PLACEMENT, before any pair: nothing measured yet, and the preview is the check.
    if(!fit.points)return 'Placed where the file\u2019s own tags put it, with no pair yet. Preview it on today\u2019s map: where the '
      +'sheet\u2019s printed ticks miss the dashed graticule, match a pair and it moves.';
    if(fit.model==='shift')return `Moved from the file\u2019s own placement by ${fit.points} pair${fit.points===1?'':'s'}: `
      +`${Math.round(Math.hypot(...shiftOf(fit)))} m in all, ${Math.round(shiftOf(fit)[0])} m east and ${Math.round(shiftOf(fit)[1])} m north. `
      +(fit.points>1?`The pairs disagree by ${Math.round(fit.rmsM)} m root mean square.`:'One pair moves it; a second says how far the pairs agree.');
    const worst=fit.residuals.reduce((w,r)=>r.metres>w.metres?r:w,fit.residuals[0]!);
    return `Placed from ${fit.points} points: errors ${Math.round(fit.rmsM)} m root mean square, largest ${Math.round(fit.maxM)} m at ${worst.id||'a point'}.`
      +(fit.points===MIN_POINTS[fit.model]?' With no more points than the fit needs, every error is zero and says nothing: add a point to measure it.':'');
  }

  /** How far a shift moved the file's placement, east and north in metres. */
  function shiftOf(fit:Placement):[number,number]{
    const base=draftTags?.world;if(!base)return [0,0];
    const lat=fit.world.yOrigin;
    return [(fit.world.xOrigin-base.xOrigin)*metresEast(lat),(fit.world.yOrigin-base.yOrigin)*metresNorth(lat)];
  }

  function wirePoints(root:HTMLElement,d:MapImageDraft,redraw:()=>void){
    if(!d.image)return;
    const blank=():ControlPoint=>({id:'',pixel:[NaN,NaN],lonlat:[NaN,NaN]});
    root.querySelector<HTMLSelectElement>('#map-image-model')?.addEventListener('change',e=>{
      d.model=(e.target as HTMLSelectElement).value==='north-up'?'north-up':'affine';redraw();});
    root.querySelector('#geo-reset')?.addEventListener('click',()=>{confirmingReset=true;redraw();});
    root.querySelector('#geo-reset-keep')?.addEventListener('click',()=>{confirmingReset=false;redraw();});
    root.querySelector('#geo-reset-yes')?.addEventListener('click',()=>{
      confirmingReset=false;view=undefined;active=0;look=undefined;
      d.points=d.guide?.length?[{id:d.guide[0]!.id,pixel:[NaN,NaN],lonlat:[NaN,NaN]}]:[];
      redraw();});
    root.querySelector('#geo-add-point')?.addEventListener('click',()=>{
      const p=blank();p.id=d.guide?.[d.points.length]?.id??'';d.points.push(p);active=d.points.length-1;redraw();});
    root.querySelectorAll<HTMLInputElement>('input[name="geo-active"]').forEach(el=>el.addEventListener('change',()=>{active=Number(el.value);if(d.guide?.length)redraw();}));
    root.querySelector<HTMLInputElement>('#geo-cues')?.addEventListener('change',e=>{cuesOn=(e.target as HTMLInputElement).checked;redraw();});
    const target=cuesOn&&guideFits(d)?d.guide?.[active]:undefined;
    root.querySelectorAll<HTMLButtonElement>('[data-geo-remove]').forEach(el=>el.addEventListener('click',()=>{
      d.points.splice(Number(el.dataset.geoRemove),1);active=Math.max(0,Math.min(active,d.points.length-1));redraw();}));
    root.querySelectorAll<HTMLInputElement>('[data-geo-field]').forEach(el=>el.addEventListener('change',()=>{
      // An EMPTY field is not yet entered, not zero: Number('') is 0, which put a point at the image's top edge or on the
      // equator when a field was cleared or replaced before it was read (WebKit CI, 0.83.0).
      const i=Number(el.closest('tr')!.dataset.geoRow),p=d.points[i]!,v=el.value.trim()===''?NaN:Number(el.value);
      const f=el.dataset.geoField;
      if(f==='id')p.id=el.value.trim();else if(f==='x')p.pixel[0]=v;else if(f==='y')p.pixel[1]=v;
      else if(f==='lon')p.lonlat[0]=v;else if(f==='lat')p.lonlat[1]=v;
      // AFTER the event, not in it: a change fires as focus leaves the field, and rebuilding the rows inside that handler
      // removes the very field the browser is moving focus away from.
      setTimeout(redraw,0);}));

    // THE IMAGE PANE: a click is a pixel of the image, whatever the zoom; the pixel under the cursor is shown large.
    const slot=root.querySelector<HTMLImageElement>('#geo-image')!,frame=root.querySelector<HTMLElement>('#geo-image-frame')!;
    if(scan?.data!==d.image!.data){slot.src=d.image!.data;scan={data:d.image!.data,img:slot};}
    else slot.replaceWith(scan.img);
    const img=scan.img;
    scanListeners?.abort();scanListeners=new AbortController();const signal=scanListeners.signal;
    const cursor=root.querySelector<HTMLElement>('#geo-cursor')!;
    const size=()=>{frame.style.width=`${d.image!.width*imageZoom*baseScale()}px`;};
    const pane=root.querySelector<HTMLElement>('#geo-image-pane')!;
    const baseScale=()=>Math.min(1,(pane.clientWidth||600)/d.image!.width);
    const pixelAt=(e:MouseEvent):[number,number]=>{const r=img.getBoundingClientRect();
      return [(e.clientX-r.left)*d.image!.width/r.width,(e.clientY-r.top)*d.image!.height/r.height];};
    img.addEventListener('mousemove',e=>{const [x,y]=pixelAt(e);cursor.textContent=`x ${Math.round(x)}, y ${Math.round(y)}`;},{signal});
    img.addEventListener('click',e=>{
      if(!d.points.length)d.points.push(blank());
      const p=d.points[active]!;p.pixel=pixelAt(e);
      const fit=fitOf(d);
      if(fit)expect=[fit.coefficients.a*p.pixel[0]+fit.coefficients.b*p.pixel[1]+fit.coefficients.c,
        fit.coefficients.d*p.pixel[0]+fit.coefficients.e*p.pixel[1]+fit.coefficients.f];
      redraw();},{signal});
    // ZOOM ABOUT THE CROSSHAIR: what is under the centre of the pane stays there.
    const centre=()=>({fx:(pane.scrollLeft+pane.clientWidth/2)/(frame.offsetWidth||1),fy:(pane.scrollTop+pane.clientHeight/2)/(frame.offsetHeight||1)});
    const lookAt=(at:{fx:number;fy:number})=>{pane.scrollLeft=at.fx*frame.offsetWidth-pane.clientWidth/2;pane.scrollTop=at.fy*frame.offsetHeight-pane.clientHeight/2;};
    pane.addEventListener('scroll',()=>{look=centre();});
    root.querySelectorAll<HTMLButtonElement>('[data-geo-zoom]').forEach(b=>b.addEventListener('click',()=>{
      const at=centre();imageZoom=Math.min(16,Math.max(1,imageZoom*Number(b.dataset.geoZoom)));size();marks();lookAt(at);look=at;}));
    const marks=()=>{
      const box=root.querySelector<HTMLElement>('#geo-image-marks')!,scale=img.getBoundingClientRect().width/d.image!.width||baseScale()*imageZoom;
      box.innerHTML=d.points.map((p,i)=>Number.isFinite(p.pixel[0])&&Number.isFinite(p.pixel[1])
        ?`<span class="geo-mark${i===active?' is-active':''}" style="left:${p.pixel[0]*scale}px;top:${p.pixel[1]*scale}px">${i+1}</span>`:'').join('')
        +(target?`<span class="geo-cue" data-geo-cue="image" style="left:${target.pixel[0]*scale}px;top:${target.pixel[1]*scale}px;`
          +`width:${2*target.radiusPx*scale}px;height:${2*target.radiusPx*scale}px"></span>`:'');
    };
    const settle=()=>{marks();if(look)lookAt(look);};
    size();img.complete?settle():img.addEventListener('load',settle,{once:true,signal});

    // THE MAP PANE, at the last view, or the points, or the study area.
    const host=root.querySelector<HTMLElement>('#geo-map-pane')!;
    const map=L.map(host,{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    const onMap=(p:ControlPoint)=>Number.isFinite(p.lonlat[0])&&Number.isFinite(p.lonlat[1]);
    const placed=d.points.filter(onMap);
    // THE MAP RE-MEASURES ITS BOX when the box changes size (the practitioner, 2026-11-12: on reopening the dialog the
    // basemap filled only part of the pane, at every zoom). Leaflet draws tiles for the size it measured when it was
    // made, and a dialog is still laying out then; nothing told it the box grew.
    const fit=new ResizeObserver(()=>{map.invalidateSize({pan:false});preview?.invalidateSize({pan:false});});
    fit.observe(host);
    requestAnimationFrame(()=>map.invalidateSize({pan:false}));
    if(view)map.setView(view.center,view.zoom);
    else if(placed.length>1)map.fitBounds(placed.map(p=>[p.lonlat[1],p.lonlat[0]] as [number,number]),{padding:[30,30]});
    else if(placed.length===1)map.setView([placed[0]!.lonlat[1],placed[0]!.lonlat[0]],16);
    else if(o.near)map.fitBounds([[o.near[1],o.near[0]],[o.near[3],o.near[2]]]);
    else map.setView([20,0],2);
    // A POINT IS MOVED BY PRESSING AND HOLDING IT, then dragging (the practitioner, 2026-11-11): a quick drag pans the map
    // instead, so a point cannot be nudged by moving the map across it. While it moves, its coordinates are shown.
    const HOLD_MS=300,how=root.querySelector<HTMLElement>('#geo-map-how');
    d.points.forEach((p,i)=>{if(!onMap(p))return;
      const marker=L.marker([p.lonlat[1],p.lonlat[0]],{draggable:true,autoPan:true,keyboard:false,
        icon:L.divIcon({className:`geo-mark${i===active?' is-active':''}`,html:String(i+1),iconSize:[24,24],iconAnchor:[12,12]})}).addTo(map);
      let pressed=0,held=false,timer:number|undefined;const from=marker.getLatLng();
      const element=marker.getElement();
      element?.setAttribute('data-geo-point',String(i));
      element?.addEventListener('pointerdown',()=>{pressed=Date.now();held=false;
        timer=window.setTimeout(()=>{held=true;element.classList.add('is-lifted');},HOLD_MS);});
      const release=()=>{window.clearTimeout(timer);element?.classList.remove('is-lifted');};
      element?.addEventListener('pointerup',release);
      marker.on('dragstart',()=>{held=held||Date.now()-pressed>=HOLD_MS;});
      marker.on('drag',()=>{if(!held){marker.setLatLng(from);return;}
        const at=marker.getLatLng();if(how)how.textContent=`Point ${i+1} at ${at.lng.toFixed(6)}, ${at.lat.toFixed(6)}. Release to place it.`;});
      marker.on('dragend',()=>{release();
        if(!held){marker.setLatLng(from);return;}
        const at=marker.getLatLng();d.points[i]!.lonlat=[at.lng,at.lat];active=i;expect=undefined;
        view={center:map.getCenter(),zoom:map.getZoom()};redraw();});
    });
    if(target)L.circle([target.lonlat[1],target.lonlat[0]],{radius:target.radiusM,color:'#b6377a',weight:3,fill:false,
      interactive:false,className:'geo-cue-map'}).addTo(map);
    if(expect)L.circleMarker([expect[1],expect[0]],{radius:18,color:'#b6377a',weight:3,fill:false,interactive:false})
      .bindTooltip('Where the fit expects this point: find it near here').addTo(map);
    // SHIFT + CLICK PLACES; the hand only moves the map (the practitioner, 2026-11-11: "the pointer on the right map to place
    // the point is a hand, not a precise tool"). Holding Shift turns the pointer into a crosshair over the map.
    map.on('click',e=>{
      if(!(e.originalEvent as MouseEvent).shiftKey){
        if(how)how.textContent=`Hold Shift and click to place point ${active+1}. Drag to move the map.`;return;}
      if(!d.points.length)d.points.push(blank());
      const p=d.points[active]!;p.lonlat=[e.latlng.lng,e.latlng.lat];expect=undefined;
      view={center:map.getCenter(),zoom:map.getZoom()};redraw();});
    const placing=(on:boolean)=>host.classList.toggle('geo-placing',on);
    const keys=(e:KeyboardEvent)=>placing(e.shiftKey);
    document.addEventListener('keydown',keys);document.addEventListener('keyup',keys);
    map.on('mousemove',e=>placing((e.originalEvent as MouseEvent).shiftKey));
    map.on('mouseout',()=>placing(false));
    map.on('moveend',()=>{view={center:map.getCenter(),zoom:map.getZoom()};});
    const hover=root.querySelector<HTMLElement>('#geo-hover');
    const current=d.points[active],wanted=current?expectedFromOthers(d.points,active,d.model,current.pixel,d.tags?.world):null;
    if(hover&&wanted)map.on('mousemove',e=>{
      hover.textContent=`The cursor is ${Math.round(groundMetres([e.latlng.lng,e.latlng.lat],wanted))} m from where your other pairs `
        +`expect ${current!.id?`“${current!.id}”`:'this point'}.`;});
    // THE PREVIEW: the image through the current placement, over today's map, so it can be compared by eye.
    root.querySelector('#geo-preview-toggle')?.addEventListener('click',()=>{previewing=!previewing;redraw();});
    let preview:L.Map|undefined;
    const previewHost=root.querySelector<HTMLElement>('#geo-preview'),fitNow=fitOf(d);
    if(previewHost&&fitNow&&d.image){
      preview=L.map(previewHost,{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false});
      fit.observe(previewHost);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(preview);
      const corners=turnedCorners(fitNow.world,d.image.width,d.image.height);
      const sheet=new TurnedImage(d.image.data,corners,d.image.width,d.image.height,previewOpacity).addTo(preview);
      const {a,b,c,d:dd,e,f}=fitNow.coefficients;
      d.points.filter(p=>[...p.pixel,...p.lonlat].every(Number.isFinite)).forEach(p=>{
        const placed:[number,number]=[dd*p.pixel[0]+e*p.pixel[1]+f,a*p.pixel[0]+b*p.pixel[1]+c],clicked:[number,number]=[p.lonlat[1],p.lonlat[0]];
        L.polyline([placed,clicked],{color:'#b6377a',weight:3,interactive:false,className:'geo-preview-error'}).addTo(preview!);
        L.circleMarker(placed,{radius:7,color:'#261156',weight:3,fill:false,interactive:false,className:'geo-preview-placed'}).addTo(preview!);
        L.circleMarker(clicked,{radius:4,color:'#b6377a',weight:2,fillColor:'#b6377a',fillOpacity:1,interactive:false,className:'geo-preview-clicked'})
          .bindTooltip(p.id||'A pair').addTo(preview!);
      });
      const lats=corners.map(x=>x[1]),lons=corners.map(x=>x[0]);
      // THE GRATICULE, dashed, where the meridians and parallels truly run: the sheet's printed ticks should lie on it.
      // ON THE SHEET'S OWN DATUM, carried to today's map: the lines its printed ticks were numbered for.
      if(d.tags){const box:Box=[Math.min(...lons),Math.min(...lats),Math.max(...lons),Math.max(...lats)];
        const on=d.tags.datum&&d.tags.datum!=='WGS 84'?` (${d.tags.datum.split(',')[0]})`:'';
        for(const line of graticuleLines(box,d.tags.geographic??'+proj=longlat +datum=WGS84 +no_defs'))
          L.polyline(line.points.map(([x,y])=>[y,x] as [number,number]),{color:'#d7191c',weight:2,dashArray:'6 5',interactive:false,className:'geo-graticule'})
            .bindTooltip(dms(line.value,line.along==='meridian'?['E','W']:['N','S'])+on,{permanent:true,direction:line.along==='meridian'?'top':'right',className:'geo-graticule-label'}).addTo(preview);}
      preview.fitBounds([[Math.min(...lats),Math.min(...lons)],[Math.max(...lats),Math.max(...lons)]]);
      root.querySelector<HTMLInputElement>('#geo-preview-opacity')?.addEventListener('input',ev=>{
        previewOpacity=Number((ev.target as HTMLInputElement).value);sheet.setOpacity(previewOpacity);
        root.querySelector('#geo-preview-opacity-value')!.textContent=`${Math.round(previewOpacity*100)}% opaque`;});
    }
    dispose=()=>{
      document.removeEventListener('keydown',keys);document.removeEventListener('keyup',keys);
      fit.disconnect();
      if(preview){preview.off();preview.eachLayer(l=>{if(!(l instanceof L.Renderer))preview!.removeLayer(l);});preview.remove();}
      map.off();map.eachLayer(l=>{if(!(l instanceof L.Renderer))map.removeLayer(l);});map.remove();};
  }
}
let expect:[number,number]|undefined;

/** A PICTURE'S WINDOW AS RED, GREEN AND BLUE, one byte each: its first three bands, or one band through its palette;
 *  with the count of pixels past a short palette. */
async function pictureRgb(file:File,h:import('./tiff-header.js').TiffHeader,window:[number,number,number,number]):Promise<{rgb:Uint8Array;pastPalette:number;paletteSize:number}>{
  const out=holdPicture(window,file.name),n=out.length/3;
  const {openRaster,readCells}=await import('./terrio.js');
  const dataset=await openRaster(file);
  try{
    if(h.photometric===3){
      const map=await h.value('ColorMap'),levels=Array.isArray(map)?map:[],index=await readCells(dataset,window,1);
      return {rgb:out,pastPalette:paletteRgb(levels,index,out),paletteSize:Math.floor(levels.length/3)};
    }
    for(let b=0;b<3;b++){const band=await readCells(dataset,window,b+1);for(let i=0;i<n;i++)out[i*3+b]=band[i]!;}
    return {rgb:out,pastPalette:0,paletteSize:0};
  }finally{try{dataset.free();}catch{/* already gone */}}
}
/** A GEOTIFF READ AS A PICTURE (TODO 35): its tags say whether it is one and where it lies; the part over the study area,
 *  with a margin, is redrawn north-up and kept as a JPEG, placed by a world file of that box. A values raster is named
 *  and sent to Raster input; nothing is guessed. */
async function readTiffPicture(file:File,near?:[number,number,number,number]):Promise<{image:NonNullable<MapImageDraft['image']>;tags:NonNullable<MapImageDraft['tags']>}>{
  // FIELDWORK'S HEADER, TERRIO'S CELLS (experiment 221).
  const {TiffHeader}=await import('./tiff-header.js');
  const h=await TiffHeader.open(file);
  const tags:PictureTags={samplesPerPixel:h.samplesPerPixel,bitsPerSample:h.bitsPerSample,photometric:h.photometric,
    sampleFormat:h.sampleFormat,geoKeys:h.geoKeys,width:h.width,height:h.height,origin:h.origin,resolution:h.resolution};
  const kind=pictureOrValues(tags);
  if(kind.kind==='values')throw new Error(`${file.name} holds ${kind.said}. A picture goes here; add it with Raster input instead.`);
  if(h.has('ModelTransformation'))throw new Error(`${file.name} is placed by a turned transform, which this does not read. Export it north up, or place it by matching points.`);
  const projection=projectionOf(tags.geoKeys),foot=footprintOf(tags,projection.proj),footOnDatum=footprintOf(tags,projection.proj,projection.geographic);
  const want:Box=near?(()=>{const mx=(near[2]-near[0])*0.25,my=(near[3]-near[1])*0.25;return [near[0]-mx,near[1]-my,near[2]+mx,near[3]+my];})():foot;
  const plan=northUpPlan(tags,projection.proj,want);
  if(!plan)throw new Error(`${file.name} does not cover the study area: it lies from ${dms(foot[0],['E','W'])} to ${dms(foot[2],['E','W'])}, ${dms(foot[1],['N','S'])} to ${dms(foot[3],['N','S'])}.`);
  const {rgb,pastPalette,paletteSize}=await pictureRgb(file,h,plan.window);
  const pixels=northUpPixels(tags,projection.proj,plan,rgb);
  const canvas=document.createElement('canvas');canvas.width=plan.width;canvas.height=plan.height;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels),plan.width,plan.height),0,0);
  const data=canvas.toDataURL('image/jpeg',0.85);
  const xs=(plan.box[2]-plan.box[0])/plan.width,ys=-(plan.box[3]-plan.box[1])/plan.height;
  const world:WorldFile={xScale:xs,ySkew:0,xSkew:0,yScale:ys,xOrigin:plan.box[0]+xs/2,yOrigin:plan.box[3]+ys/2};
  // THE PRINTED SHEET on the sheet's own datum, where its corners are numbered.
  const printed=printedSheetOf(footOnDatum)?.box;
  return {image:{data,width:plan.width,height:plan.height,bytes:file.size,sha256:'',filename:file.name},
    tags:{world,said:`${projection.said}, read from ${file.name}`
      +(pastPalette?`; ${pastPalette.toLocaleString('en')} pixels name a colour past its palette of ${paletteSize} and are drawn black`:''),geographic:projection.geographic,datum:projection.datum,...(printed?{printed}:{})}};
}

/** THE IMAGE CUT TO A BOX in longitude and latitude, by its north-up world file: the rows and columns inside the box, and
 *  the world file of what is left. Null where the box leaves nothing or everything. */
async function cutToSheet(image:NonNullable<MapImageDraft['image']>,world:WorldFile,box:Box):Promise<{image:NonNullable<MapImageDraft['image']>;world:WorldFile}|null>{
  const col=(lon:number)=>(lon-world.xOrigin)/world.xScale+0.5,row=(lat:number)=>(lat-world.yOrigin)/world.yScale+0.5;
  const x0=Math.max(0,Math.floor(col(box[0]))),x1=Math.min(image.width,Math.ceil(col(box[2])));
  const y0=Math.max(0,Math.floor(row(box[3]))),y1=Math.min(image.height,Math.ceil(row(box[1])));
  if(!(x1>x0&&y1>y0)||(x0===0&&y0===0&&x1===image.width&&y1===image.height))return null;
  const picture=new Image();picture.src=image.data;await picture.decode();
  const canvas=document.createElement('canvas');canvas.width=x1-x0;canvas.height=y1-y0;
  canvas.getContext('2d')!.drawImage(picture,x0,y0,x1-x0,y1-y0,0,0,x1-x0,y1-y0);
  return {image:{...image,data:canvas.toDataURL('image/jpeg',0.85),width:x1-x0,height:y1-y0},
    world:{...world,xOrigin:world.xOrigin+x0*world.xScale,yOrigin:world.yOrigin+y0*world.yScale}};
}
