/** A RASTER READ FROM SATELLITE FILES, as every raster step holds one (experiment 250): its cells, its metadata, and an
 *  asset that says where it came from, so Map, Clip raster, Sample a raster and Contour lines read it as they read a
 *  window of a GeoTIFF. Its source is the catalog's files, not a file on this device: it is read again at every run. */
import type {Boundary,WorkflowNode} from './types.js';
import type {AreaValue,Receipt} from './results.js';
import type {RasterAsset,RasterGrid,RasterMetadata} from './raster.js';
import type {GridReader} from './satellite-grid-sample.js';
import type {SatelliteProduct} from './satellite-products.js';
import type {SatelliteRaster,SatelliteRasterCounts} from './satellite-raster.js';
import {geometryWKT,CRS84} from './study-area.js';

const hex=(bytes:ArrayBuffer)=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');

export async function satelliteGrid(read:SatelliteRaster,reader:GridReader,layerKey:string,product:SatelliteProduct,
  area:Boundary):Promise<RasterGrid>{
  const layer=reader.layers[layerKey]!;
  const metadata:RasterMetadata={width:read.width,height:read.height,bands:1,bounds:read.bounds,origin:read.origin,
    resolution:read.resolution,crs:read.crs,rasterType:'PixelIsArea',noData:null,bits:32,sampleFormat:3,compression:1,
    blockWidth:read.width,blockHeight:1,bytesPerPixel:4,geoKeys:{},gdal:null,band:null,
    description:`${layer.label} from ${product.route.label}`};
  const sha256=hex(await crypto.subtle.digest('SHA-256',read.values.slice().buffer as ArrayBuffer));
  const box=read.bounds.map(v=>v.toFixed(3)).join('_');
  const asset:RasterAsset={sha256,bytes:read.values.byteLength,mediaType:'image/tiff',
    filename:`${product.route.id}-${layerKey}-${box}.tif`,
    provenance:{title:product.route.label,provider:product.route.label.split('(').pop()?.replace(')','').trim()??'',
      ...(product.facts?.citation?{citation:product.facts.citation.text,identifier:product.facts.citation.doi??''}:{}),
      ...(product.licence?{license:product.licence.name}:{}),
      ...(product.route.collection_url?{sourceURL:product.route.collection_url}:{}),
      units:layer.unit??reader.unit,notes:layer.measures??''},
    metadata,window:[0,0,read.width,read.height],
    source:{filename:`${read.counts.files} files of ${product.route.label}`,bytes:read.values.byteLength,lastModified:Date.now(),metadata,
      ...(product.route.collection_url?{url:product.route.collection_url}:{})}};
  void area;
  return {metadata,values:read.values,asset};
}

/** What the run read, said: how many files, the window, the cell size, and how many cells hold no value. */
export function satelliteRasterSentence(c:SatelliteRasterCounts,layerLabel:string,product:SatelliteProduct):string{
  const arcsec=(v:number)=>c.metres?`${+Math.abs(v).toFixed(2)} m`:`${+(Math.abs(v)*3600).toFixed(2)}″`;
  return `${layerLabel} read from ${c.filesReaching} of ${c.files} file${c.files===1?'':'s'} of ${product.route.label} over the study area's `
    +`bounding window: ${c.width.toLocaleString('en')} by ${c.height.toLocaleString('en')} cells of ${arcsec(c.resolution[0])} by ${arcsec(c.resolution[1])}, `
    +`at the files' own cells, nothing resampled. ${c.noData?`${c.noData.toLocaleString('en')} cells have no value.`:'Every cell has a value.'}`;
}

export function satelliteRasterReceipt(node:WorkflowNode<'raster_input'>,grid:RasterGrid,c:SatelliteRasterCounts,reader:GridReader,
  layerKey:string,product:SatelliteProduct,area:AreaValue,runId:string):Receipt{
  const activity=`<urn:fieldwork:run:${runId}:raster:${node.id}>`,result=`<urn:fieldwork:run:${runId}:output:${node.id}>`;
  const layer=reader.layers[layerKey]!;
  const method=satelliteRasterSentence(c,layer.label,product);
  const facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix geo: <http://www.opengis.net/ont/geosparql#>.\n@prefix dcat: <http://www.w3.org/ns/dcat#>.\n@prefix dct: <http://purl.org/dc/terms/>.\n'
    +`${activity} a fw:RasterInputReading, prov:Activity; prov:used <${area.areaId}>; fw:rasterMaskMethod "bounding-window"; fw:filesRead ${c.filesReaching}; fw:filesFound ${c.files}.\n`
    +`${result} a fw:RasterDataset, dcat:Dataset, prov:Entity; prov:wasGeneratedBy ${activity}; fw:rasterWidth ${c.width}; fw:rasterHeight ${c.height}; `
    +`fw:rasterCRS <http://www.opengis.net/def/crs/EPSG/0/${grid.metadata.crs.slice(5)}>; fw:pixelSizeX ${c.resolution[0]}; fw:pixelSizeY ${c.resolution[1]}; fw:cellsWithoutValue ${c.noData}; `
    +`fw:sha256 "${grid.asset.sha256}"; dct:source ${JSON.stringify(product.route.label)}${product.route.collection_url?`; prov:wasDerivedFrom <${product.route.collection_url}>`:''}.\n`
    +`<${area.areaId}> geo:hasGeometry <${area.geometryId}>.\n<${area.geometryId}> a geo:Geometry; geo:asWKT ${JSON.stringify('<'+CRS84+'> '+geometryWKT(area.boundary))}^^geo:wktLiteral.\n`;
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],method} as unknown as Receipt;
}
