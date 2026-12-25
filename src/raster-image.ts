import {cellAreaM2} from './earth.js';
import {drawableGrid} from './raster-drawable.js';
import {RAMPS,RASTER_POINT_COLOURS,classOfDensity,rasterClassesSaid,overlappingCells,type DrawnDensity,type PanelScale,type RampName,type RasterPoints,type RasterMapLayer} from './raster-panels.js';
import type {RasterGrid} from './raster.js';
import {shadeColour,type DrawnRelief,type Relief} from './relief.js';

/** A raster window as a PNG data URL, for anything that draws one.
 *
 *  A LEAF ON PURPOSE. This lived in raster-ui.ts, beside the preparation dialog, and on
 *  2026-10-23 the results map began importing it to draw a raster under a street network --
 *  which dragged GeoTIFF decoding, IndexedDB storage and the provenance vocabulary into every
 *  results map, including the ones with no raster at all. It needs a canvas and a grid and
 *  nothing else, so it sits where that is true.
 */
export {MAX_IMAGE_SIDE,rasterImageFactor} from './raster-panels.js';
import {MAX_IMAGE_SIDE,rasterImageFactor} from './raster-panels.js';
export function rasterImage(grid:Pick<RasterGrid,'metadata'|'values'>,maxSide=MAX_IMAGE_SIDE,
    scale?:Pick<PanelScale,'mode'|'breaks'|'ramp'>,relief?:DrawnRelief&{relief:Relief}):string{
  // A UTM RASTER IS DRAWN FROM A COPY ON LONGITUDE AND LATITUDE (gis-2; src/raster-drawable.ts); EPSG:4326 as it is.
  grid=drawableGrid(grid,maxSide,scale?.mode==='density'?'count':'value');
  if(scale)return shadedRasterImage(grid,maxSide,scale,relief);
  const {metadata:m,values}=grid,factor=rasterImageFactor(m,maxSide),width=Math.ceil(m.width/factor),height=Math.ceil(m.height/factor);
  let min=Infinity,max=-Infinity;
  for(let i=0;i<values.length;i++){const value=values[i]!;if(Number.isFinite(value)){if(value<min)min=value;if(value>max)max=value;}}
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d')!,pixels=context.createImageData(width,height),data=pixels.data;
  const paint=(at:number,value:number)=>{const t=max===min?0.5:(value-min)/(max-min);
    data[at]=Math.round(245-215*t);data[at+1]=Math.round(250-145*t);data[at+2]=Math.round(220-135*t);data[at+3]=255;};
  if(factor===1){for(let i=0;i<values.length;i++){const value=values[i]!;if(Number.isFinite(value))paint(i*4,value);}}
  else{const sum=new Float64Array(width),count=new Uint32Array(width);
    for(let y=0;y<height;y++){sum.fill(0);count.fill(0);
      for(let row=y*factor;row<Math.min(m.height,(y+1)*factor);row++){const base=row*m.width;
        for(let col=0;col<m.width;col++){const value=values[base+col]!;if(Number.isFinite(value)){const x=(col/factor)|0;sum[x]+=value;count[x]++;}}}
      for(let x=0;x<width;x++)if(count[x])paint((y*width+x)*4,sum[x]!/count[x]!);}}
  withRelief(data,width,height,relief);
  context.putImageData(pixels,0,0);
  return canvas.toDataURL();
}

/** A RASTER SHADED BY ITS SCALE (2026-11-17): each drawn pixel the count per km² of the cells under it, or their mean
 *  value, in the scale's classes and colours; clear where there is nothing to shade. At the raster's own resolution
 *  where it fits, as before. */
function shadedRasterImage(grid:Pick<RasterGrid,'metadata'|'values'>,maxSide:number,scale:Pick<PanelScale,'mode'|'breaks'|'ramp'>,
    relief?:DrawnRelief&{relief:Relief}):string{
  const {metadata:m,values}=grid,factor=rasterImageFactor(m,maxSide),width=Math.ceil(m.width/factor),height=Math.ceil(m.height/factor);
  const noData=typeof m.noData==='number'?m.noData:undefined,[,oy]=m.origin as [number,number],[rx,ry]=m.resolution as [number,number];
  const colours=rampFor(scale.breaks,scale.ramp).map(hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d')!,pixels=context.createImageData(width,height),data=pixels.data;
  const sum=new Float64Array(width),weight=new Float64Array(width);
  for(let y=0;y<height;y++){sum.fill(0);weight.fill(0);
    for(let row=y*factor;row<Math.min(m.height,(y+1)*factor);row++){
      const north=oy+row*ry,south=north+ry;
      const area=scale.mode==='density'?cellAreaM2(south,north,rx)/1e6:1;
      const base=row*m.width;
      for(let col=0;col<m.width;col++){const v=values[base+col] as number|null|undefined;
        if(v===null||v===undefined||!Number.isFinite(v)||v===noData||(scale.mode==='density'&&v<0))continue;
        const x=(col/factor)|0;sum[x]+=v;weight[x]+=area;}}
    for(let x=0;x<width;x++){if(!weight[x])continue;
      const k=classOfDensity(sum[x]!/weight[x]!,scale.breaks,scale.mode);if(k<0)continue;
      data.set([...colours[k]!,255],(y*width+x)*4);}}
  withRelief(data,width,height,relief);
  context.putImageData(pixels,0,0);
  return canvas.toDataURL();
}
/** HILLSHADE OVER THE DRAWN PIXELS (Map's manual, History: hillshade): alone it replaces the colours with grey; under them
 *  it multiplies each. Computed at this same drawn size (relief.ts), so pixel i is shade i; a relief of another size is
 *  from another drawing and is not applied. */
function withRelief(data:Uint8ClampedArray,width:number,height:number,relief?:DrawnRelief&{relief:Relief}){
  if(!relief||relief.width!==width||relief.height!==height)return;
  for(let i=0;i<width*height;i++){const at=i*4,held=data[at+3]?[data[at]!,data[at+1]!,data[at+2]!]:undefined;
    const drawn=shadeColour(held,relief.shade[i]!,relief.relief);
    if(drawn){data[at]=drawn[0];data[at+1]=drawn[1];data[at+2]=drawn[2];data[at+3]=255;}else data[at+3]=0;}
}
/** THE KEY OF ONE SCALE, as SVG, from `top`: its classes, their edges, and two lines saying what is shaded. */
export function scaleKeySvg(scale:PanelScale,top:number,words:{shade:string;classes:string},esc:(v:unknown)=>string):string{
  const width=90,colours=rampFor(scale.breaks,scale.ramp);
  return `<g data-scale-key="0">`+colours.map((c,i)=>`<rect x="${40+i*width}" y="${top}" width="${width}" height="10" fill="${c}" stroke="#4d4d4d" stroke-width=".4"/>`).join('')
    +scale.breaks.map((b,i)=>`<text x="${40+(i+1)*width}" y="${top+23}" font-size="14" text-anchor="middle" fill="#4d4d4d">${roundDensity(b)}</text>`).join('')
    +`<text x="20" y="${top+44}" font-size="14">${esc(words.shade)}</text><text x="20" y="${top+62}" font-size="14">${esc(words.classes)}</text></g>`;
}
/** A panel's drawn cells in its scale's classes (Map's manual, History: panels): clear where there is nothing to shade. */
export function densityImage(panel:DrawnDensity,scale:Pick<PanelScale,'breaks'|'ramp'|'mode'>):string{
  const canvas=document.createElement('canvas');canvas.width=panel.width;canvas.height=panel.height;
  const context=canvas.getContext('2d')!,pixels=context.createImageData(panel.width,panel.height);
  const colours=rampFor(scale.breaks,scale.ramp).map(hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]);
  for(let i=0;i<panel.density.length;i++){const k=classOfDensity(panel.density[i]!,scale.breaks,scale.mode);if(k<0)continue;pixels.data.set([...colours[k]!,255],i*4);}
  context.putImageData(pixels,0,0);
  return canvas.toDataURL();
}
/** The ramp's colours for as many classes as the breaks make, spread end to end. */
export const rampFor=(breaks:readonly number[],ramp:RampName='YlOrRd'):string[]=>{
  const n=breaks.length+1,colours=RAMPS[ramp];
  return Array.from({length:n},(_,k)=>colours[n===1?colours.length-1:Math.round(k*(colours.length-1)/(n-1))]!);
};
/** WHAT A SCALE'S KEY SAYS, in words: the shade, its classes and what is clear. One people scale reads as it always has. */
export function scaleWords(scale:PanelScale,only:boolean|'single'|'together'):{shade:string;classes:string}{
  const counted=scale.mode==='density',n=scale.breaks.length+1,said=rasterClassesSaid(n,scale.classes);
  return {shade:only==='single'?`Cell shade: ${scale.label}`:only==='together'?`Cell shade: ${scale.label} (${scale.layers.join(', ')})`:`Cell shade: ${scale.label}${only?', one scale for every panel':` (${scale.layers.join(', ')})`}; side by side, not a difference`,
    classes:counted?`${said} of the cells with ${scale.noun||'a count'}; clear: ${scale.noun==='people'?'no one modelled':'none counted'}`
      :`${said} of the cells with a value; clear: no value`};
}
export function drawnWords(scales:readonly PanelScale[],metres:number):string{
  const counted=scales.find(x=>x.mode==='density'),valued=scales.some(x=>x.mode==='value');
  return `Drawn cells about ${Math.round(metres).toLocaleString('en')} m across, each `
    +[counted?`the ${counted.noun||'count'} in the cells under it over their area`:'',valued?'the mean of the cells under it':''].filter(Boolean).join(', or ');
}
const roundDensity=(v:number)=>{const a=Math.abs(v);return Number(a>=100?v.toFixed(0):a>=10?v.toFixed(1):v.toFixed(2)).toLocaleString('en');};
/** THE STATIC FIGURE: one frame for every panel, so a place sits in the same spot in each; a title over each; one key. */
export function rasterPanelsSvg(panels:readonly DrawnDensity[],scales:readonly PanelScale[],grid:'row'|'grid'|'column',
    titles:Record<string,string|undefined>,esc:(v:unknown)=>string,points:readonly RasterPoints[]=[]):string{
  if(!panels.length)return '<text x="30" y="40">No raster to put in a panel</text>';
  const west=Math.min(...panels.map(p=>p.bounds[0])),south=Math.min(...panels.map(p=>p.bounds[1]));
  const east=Math.max(...panels.map(p=>p.bounds[2])),north=Math.max(...panels.map(p=>p.bounds[3]));
  const columns=grid==='column'?1:grid==='row'?panels.length:Math.min(2,panels.length),rows=Math.ceil(panels.length/columns);
  const gap=16,left=20,title=22,cellWidth=(850-2*left-gap*(columns-1))/columns;
  const cos=Math.cos((south+north)/2*Math.PI/180),w=(east-west)*cos,h=north-south;
  const frameHeight=Math.round(Math.min(cellWidth*h/w,rows===1?520:300)),scale=Math.min(cellWidth/w,frameHeight/h);
  // ONE KEY PER SCALE, stacked: a single scale takes the room it always took.
  const block=72,keyRoom=104+(scales.length-1)*block,height=Math.max(295,rows*(frameHeight+title)+(rows-1)*gap+keyRoom+10);
  const cells=panels.map((p,i)=>{
    const x0=left+(i%columns)*(cellWidth+gap),y0=10+Math.floor(i/columns)*(frameHeight+title+gap);
    const cx=x0+cellWidth/2,cy=y0+title+frameHeight/2;
    const x=cx+(p.bounds[0]-(east+west)/2)*cos*scale,y=cy-(p.bounds[3]-(north+south)/2)*scale;
    const wPx=(p.bounds[2]-p.bounds[0])*cos*scale,hPx=(p.bounds[3]-p.bounds[1])*scale;
    return `<g data-map-panel="${esc(p.layer)}"><rect x="${x0}" y="${y0+title}" width="${cellWidth}" height="${frameHeight}" fill="#f7faf8" stroke="#4d4d4d" stroke-width=".4"/>`
      +`<text x="${x0}" y="${y0+15}" font-size="14" font-weight="600">${esc(titles[p.layer]?.trim()||p.layer)}</text>`
      +`<image href="${densityImage(p,scales[p.scale]??scales[0]!)}" x="${x}" y="${y}" width="${wPx}" height="${hPx}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`
      // THE STUDY AREA, over the cells, so a panel says where its edge is (the practitioner, 2026-11-13).
      +(p.outline?.length?`<path data-panel-outline d="${p.outline.map(ring=>'M'+ring.map(([lon,lat])=>`${(cx+(lon!-(east+west)/2)*cos*scale).toFixed(1)},${(cy-(lat!-(north+south)/2)*scale).toFixed(1)}`).join('L')+'Z').join('')}" fill="none" stroke="#1f2a24" stroke-width=".7" stroke-opacity=".8"/>`:'')
      // THE POINTS, OVER EVERY PANEL (2026-11-22): a place is in the same spot in each.
      +pointMarksSvg(points,(lon,lat)=>[cx+(lon-(east+west)/2)*cos*scale,cy-(lat-(north+south)/2)*scale],esc)
      +`</g>`;
  }).join('');
  const top0=height-94-(scales.length-1)*block,width=90;
  const keys=scales.map((x,j)=>{const top=top0+j*block,colours=rampFor(x.breaks,x.ramp),words=scaleWords(x,scales.length===1);
    return `<g data-scale-key="${j}">`+colours.map((c,i)=>`<rect x="${40+i*width}" y="${top}" width="${width}" height="10" fill="${c}" stroke="#4d4d4d" stroke-width=".4"/>`).join('')
      +x.breaks.map((b,i)=>`<text x="${40+(i+1)*width}" y="${top+23}" font-size="14" text-anchor="middle" fill="#4d4d4d">${roundDensity(b)}</text>`).join('')
      +`<text x="20" y="${top+44}" font-size="14">${esc(words.shade)}</text><text x="20" y="${top+62}" font-size="14">${esc(words.classes)}</text></g>`;}).join('');
  const drawn=Math.max(...panels.map(p=>p.drawnCellM)),last=top0+(scales.length-1)*block;
  return `<rect width="850" height="${height}" fill="#ffffff"/>${cells}${keys}<text x="20" y="${last+80}" font-size="14">${esc(drawnWords(scales,drawn))}</text>`;
}

/** WHAT A MAP OF SEVERAL RASTERS SAYS OF WHERE THEY OVERLAP: nothing where none do. */
export function overlapWords(panels:readonly DrawnDensity[]):string{
  const found=overlappingCells(panels);if(!found.length)return '';
  return 'Where rasters overlap, the later is drawn over the earlier: '
    +found.map(f=>`${f.layer} over ${f.under}, ${f.cells.toLocaleString('en')} drawn cell${f.cells===1?'':'s'}`).join('; ')+'.';
}
/** RASTERS ON ONE MAP, THE STATIC FIGURE (Map's manual, History: rasters on one map, 2026-11-22): every raster in one frame, in
 *  the order of the Map's inputs, each with its study area's outline; one key per scale; what overlaps, said. */
export function rasterOneMapSvg(plan:readonly RasterMapLayer[],scales:readonly PanelScale[],esc:(v:unknown)=>string):string{
  const shown=plan.filter(l=>l.drawn),panels=shown.flatMap(l=>l.kind==='raster'?[l.panel]:[]);
  if(!panels.length)return '<text x="30" y="40">No raster to draw</text>';
  const west=Math.min(...panels.map(p=>p.bounds[0])),south=Math.min(...panels.map(p=>p.bounds[1]));
  const east=Math.max(...panels.map(p=>p.bounds[2])),north=Math.max(...panels.map(p=>p.bounds[3]));
  const left=20,frameWidth=810,cos=Math.cos((south+north)/2*Math.PI/180),w=(east-west)*cos,h=north-south;
  const frameHeight=Math.round(Math.min(frameWidth*h/w,620)),scale=Math.min(frameWidth/w,frameHeight/h);
  const cx=left+frameWidth/2,cy=10+frameHeight/2;
  const xy=(lon:number,lat:number):[number,number]=>[cx+(lon-(east+west)/2)*cos*scale,cy-(lat-(north+south)/2)*scale];
  const path=(rings:number[][][])=>rings.map(ring=>'M'+ring.map(([lon,lat])=>xy(lon!,lat!).map(v=>v.toFixed(1)).join(',')).join('L')+'Z').join('');
  // BOTTOM TO TOP, as Manage layers lists them: each raster's cells with its outline, the area, the points.
  const drawn=shown.map(l=>{
    if(l.kind==='raster'){const p=l.panel,[x,y]=xy(p.bounds[0],p.bounds[3]);
      return `<g data-map-raster="${esc(l.label)}"><image href="${densityImage(p,scales[p.scale]??scales[0]!)}" x="${x}" y="${y}" `
        +`width="${(p.bounds[2]-p.bounds[0])*cos*scale}" height="${(p.bounds[3]-p.bounds[1])*scale}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`
        +(p.outline?.length?`<path data-panel-outline d="${path(p.outline)}" fill="none" stroke="#1f2a24" stroke-width=".8"/>`:'')+'</g>';}
    if(l.kind==='area')return `<path data-map-area="${esc(l.label)}" d="${path(l.outline)}" fill="none" stroke="#1f2a24" stroke-width="1.6"/>`;
    return pointMarksSvg([{...l.points,layer:l.label}],xy,esc,[l.colour]);}).join('');
  const pointLayers=shown.flatMap(l=>l.kind==='points'?[{label:l.label,colour:l.colour}]:[]);
  const block=72,top0=10+frameHeight+28+(pointLayers.length?22:0),width=90;
  const keys=scales.map((x,j)=>{const top=top0+j*block,colours=rampFor(x.breaks,x.ramp),words=scaleWords(x,'together');
    return `<g data-scale-key="${j}">`+colours.map((c,i)=>`<rect x="${40+i*width}" y="${top}" width="${width}" height="10" fill="${c}" stroke="#4d4d4d" stroke-width=".4"/>`).join('')
      +x.breaks.map((b,i)=>`<text x="${40+(i+1)*width}" y="${top+23}" font-size="14" text-anchor="middle" fill="#4d4d4d">${roundDensity(b)}</text>`).join('')
      +`<text x="20" y="${top+44}" font-size="14">${esc(words.shade)}</text><text x="20" y="${top+62}" font-size="14">${esc(words.classes)}</text></g>`;}).join('');
  const last=top0+(scales.length-1)*block,overlap=overlapWords(panels);
  const height=last+80+(overlap?20:0)+10;
  return `<rect width="850" height="${height}" fill="#ffffff"/><rect x="${left}" y="10" width="${frameWidth}" height="${frameHeight}" fill="#f7faf8" stroke="#4d4d4d" stroke-width=".4"/>`
    +drawn+pointKeySvg(pointLayers,10+frameHeight+22,esc)+keys+`<text x="20" y="${last+80}" font-size="14">${esc(drawnWords(scales,Math.max(...panels.map(p=>p.drawnCellM))))}</text>`
    +(overlap?`<text x="20" y="${last+100}" font-size="14" data-raster-overlap>${esc(overlap)}</text>`:'');
}

/** POINTS OVER THE CELLS: a ringed dot each, coloured by layer, named where a layer has few enough to read. */
export function pointMarksSvg(points:readonly RasterPoints[],project:(lon:number,lat:number)=>[number,number],esc:(v:unknown)=>string,colours?:readonly string[]):string{
  return points.map((layer,k)=>{const colour=colours?.[k]??RASTER_POINT_COLOURS[k%RASTER_POINT_COLOURS.length]!,named=layer.points.length<=12;
    return `<g data-raster-points="${esc(layer.layer)}">`+layer.points.map(p=>{const [x,y]=project(p.lon,p.lat);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${colour}" stroke="#ffffff" stroke-width="1.5"/>`
        +(named&&p.name?`<text x="${(x+8).toFixed(1)}" y="${(y+4).toFixed(1)}" font-size="13" fill="#1f2a24" stroke="#ffffff" stroke-width="3" paint-order="stroke">${esc(p.name)}</text>`:'');}).join('')+'</g>';}).join('');
}
/** One key line for the point layers, under the frame. */
export function pointKeySvg(layers:readonly {label:string;colour:string}[],top:number,esc:(v:unknown)=>string):string{
  let x=20;
  return layers.map(layer=>{const at=x;x+=40+layer.label.length*8;
    return `<g data-point-key><circle cx="${at+6}" cy="${top}" r="5" fill="${layer.colour}" stroke="#ffffff" stroke-width="1.5"/><text x="${at+16}" y="${top+5}" font-size="14">${esc(layer.label)}</text></g>`;}).join('');
}
