/** RELIEF ON A MAP (Map's manual, History: hillshade, 2026-12-10): a height raster drawn as hillshade, alone or under its
 *  colours. The practitioner chose a drawing choice on Map over a new widget: slope waits until a question needs it as a
 *  number. The shading is GDAL's own (`gdaldem hillshade`, through terrio), not a reimplementation.
 *
 *  AT THE DRAWN SIZE. The raster is drawn at most `MAX_IMAGE_SIDE` pixels a side, each the mean of the cells under it
 *  (raster-image.ts); the hillshade is computed on that same drawn grid, its cells as wide as the pixels, so shade and
 *  colour fall on the same pixel and a national raster costs what its image costs. The cells themselves are unchanged. */
import {drawableGrid} from './raster-drawable.js';
import {MAX_IMAGE_SIDE,rasterImageFactor} from './raster-panels.js';
import type {RasterGrid} from './raster.js';
// THE ENGINE AND THE WRITER ARE LOADED WHEN A HILLSHADE IS COMPUTED: raster-image.ts imports `shadeColour` from here and
// stays a leaf (its own comment says why), so nothing here may bring GeoTIFF code into every results map.

export type Relief='hillshade'|'under';
/** GDAL's default light: from the north-west, 45° above the horizon. */
export const LIGHT={azimuth:315,altitude:45} as const;
/** Metres in a degree of latitude, and of longitude at the equator, on WGS84; gdaldem's documented scales for degrees. */
const METRES_PER_DEGREE_LAT=110574,METRES_PER_DEGREE_LON=111320;

export interface DrawnRelief {
  width:number; height:number;
  /** gdaldem's hillshade, row by row from the north-west: 1 to 255, 0 where there is no height. */
  shade:Uint8Array;
  azimuth:number; altitude:number;
}

/** The drawn grid: each pixel the mean of the cells with a height under it, NaN where none has one. */
function drawnHeights(grid:Pick<RasterGrid,'metadata'|'values'>,maxSide:number):{width:number;height:number;factor:number;values:Float32Array}{
  const m=grid.metadata,factor=rasterImageFactor(m,maxSide),width=Math.ceil(m.width/factor),height=Math.ceil(m.height/factor);
  const noData=typeof m.noData==='number'?m.noData:undefined;
  const sum=new Float64Array(width*height),count=new Uint32Array(width*height);
  for(let r=0;r<m.height;r++){const row=Math.floor(r/factor)*width,base=r*m.width;
    for(let c=0;c<m.width;c++){const v=grid.values[base+c] as number|null|undefined;
      if(v===null||v===undefined||!Number.isFinite(v)||v===noData)continue;
      const at=row+Math.floor(c/factor);sum[at]+=v;count[at]++;}}
  const values=new Float32Array(width*height);
  for(let i=0;i<values.length;i++)values[i]=count[i]?sum[i]!/count[i]!:NaN;
  return {width,height,factor,values};
}

/** The hillshade of a height raster in metres on a latitude-longitude grid, at the size it is drawn. */
export async function hillshadeOf(grid:Pick<RasterGrid,'metadata'|'values'>,maxSide=MAX_IMAGE_SIDE):Promise<DrawnRelief>{
  // A UTM RASTER IS SHADED ON ITS DRAWN COPY (gis-2; src/raster-drawable.ts), at the size it is drawn.
  grid=drawableGrid(grid,maxSide,'value');
  const m=grid.metadata;
  const drawn=drawnHeights(grid,maxSide);
  const [ox,oy]=m.origin as [number,number],[rx,ry]=m.resolution as [number,number];
  const resolution:[number,number]=[rx*drawn.factor,ry*drawn.factor];
  // A DEGREE IS NOT A METRE: east-west it shrinks with the cosine of the latitude, taken at the middle of the window.
  const middle=(oy+ry*m.height/2)*Math.PI/180;
  const [{terrio},{writeGeoTiff}]=await Promise.all([import('./terrio.js'),import('./raster.js')]);
  const t=await terrio();
  const source=t.open(writeGeoTiff(drawn.values,drawn.width,drawn.height,[ox,oy],resolution,'height, drawn'),'height.tif');
  // FREED WHETHER OR NOT GDAL ANSWERS (PR #42 review), so a failed shading leaves nothing held in the kernel's memory.
  let shade:Uint8Array;
  try{
    const shaded=t.dem(source,'hillshade',{xscale:METRES_PER_DEGREE_LON*Math.cos(middle),yscale:METRES_PER_DEGREE_LAT,
      azimuth:LIGHT.azimuth,altitude:LIGHT.altitude,computeEdges:true});
    try{shade=Uint8Array.from(shaded.readBand(1) as ArrayLike<number>);}finally{shaded.free();}
  }finally{source.free();}
  return {width:drawn.width,height:drawn.height,shade,azimuth:LIGHT.azimuth,altitude:LIGHT.altitude};
}

/** One pixel: grey for hillshade alone; under colours, the colour multiplied by the shade, as a GIS draws a layer set to
 *  multiply. Clear (undefined) where there is no height, or no colour to put over it. */
export function shadeColour(colour:readonly number[]|undefined,shade:number,relief:Relief):[number,number,number]|undefined{
  if(!shade)return undefined;
  if(relief==='hillshade')return [shade,shade,shade];
  if(!colour)return undefined;
  return [Math.round(colour[0]!*shade/255),Math.round(colour[1]!*shade/255),Math.round(colour[2]!*shade/255)];
}

/** What the drawing says of itself, for a caption and the run's receipt. */
export const reliefWords=(relief:Relief,r:Pick<DrawnRelief,'azimuth'|'altitude'>)=>
  `${relief==='under'?'colours multiplied by a hillshade':'hillshade'}, lit from ${r.azimuth}° (north-west) at ${r.altitude}° (GDAL gdaldem)`;
