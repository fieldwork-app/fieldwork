import {geodesicMetres} from './earth.js';
import type {Boundary,Bounds,Position} from './types.js';
import {validateNetwork,type Network,type NetworkTravelMode} from './catchments.js';
import {pointRelations} from './spatial-predicates.js';
import {meetsAny} from './overture-stac.js';
import {readBoxes} from './overture-network.js';

/** A STREET NETWORK FROM MICROSOFT'S ROAD DETECTIONS (docs/audits/overture-maps-themes.md, "Microsoft's roads").
 *
 *  Microsoft publishes roads detected in Bing Maps imagery by a neural network, region by region, as one zipped TSV:
 *  each line a country code, a tab, and a GeoJSON LineString with an estimated width. ODbL 1.0. The practitioner
 *  downloads the region's file once (Middle Africa is 112 MB zipped, 494 MB unzipped) and chooses it here; it is read
 *  as a stream where it sits, and only the lines meeting the study area are kept.
 *
 *  The lines meet at shared vertices: measured 2026-12-04 over Bunia, 16,172 of 17,596 line ends lie exactly on a
 *  vertex of another line, and 32 more within 15 m. So a junction is a vertex two lines share, or a line's end; the
 *  chain of vertices between two junctions is one edge, its length on WGS84, as the extract collapses chains. A
 *  detection carries no class, access or direction: the same graph serves walking and driving, both ways. */
export const ROAD_DETECTIONS_LICENCE='ODbL-1.0';
export const ROAD_DETECTIONS_ATTRIBUTION='Microsoft road detections from Bing Maps imagery (github.com/microsoft/RoadDetections); ODbL 1.0';

/** The uncompressed lines of a zip holding one TSV, or of the TSV itself. A zip is read from its central directory, so
 *  its one entry is sliced exactly and inflated as a stream. */
export async function detectionText(file:Blob):Promise<ReadableStream<string>>{
  const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
  const zipped=head[0]===0x50&&head[1]===0x4b&&head[2]===3&&head[3]===4;
  if(!zipped)return file.stream().pipeThrough(new TextDecoderStream());
  const tail=new DataView(await file.slice(Math.max(0,file.size-65_557)).arrayBuffer());
  let end=-1;for(let i=tail.byteLength-22;i>=0;i--)if(tail.getUint32(i,true)===0x06054b50){end=i;break;}
  if(end<0)throw new Error('This zip has no directory at its end, so its contents cannot be found. Unzip it and choose the .tsv inside.');
  const entries=tail.getUint16(end+10,true),dirAt=tail.getUint32(end+16,true);
  if(entries!==1)throw new Error(`This zip holds ${entries} files; Microsoft's road detections are one .tsv in a zip. Unzip it and choose the .tsv.`);
  if(dirAt===0xFFFFFFFF)throw new Error('This zip is in the 64-bit form, which is not read here. Unzip it and choose the .tsv inside.');
  const damaged=()=>new Error('This zip is damaged: it points past its own end. Download it again, or unzip it and choose the .tsv.');
  if(dirAt+46>file.size)throw damaged();
  const dir=new DataView(await file.slice(dirAt,dirAt+46).arrayBuffer());
  if(dir.getUint32(0,true)!==0x02014b50)throw new Error('This zip\'s directory is damaged. Download it again, or unzip it and choose the .tsv.');
  const method=dir.getUint16(10,true),size=dir.getUint32(20,true),declared=dir.getUint32(24,true),local=dir.getUint32(42,true);
  if(size===0xFFFFFFFF||declared===0xFFFFFFFF||local===0xFFFFFFFF)throw new Error('This zip is in the 64-bit form, which is not read here. Unzip it and choose the .tsv inside.');
  if(local+30>file.size)throw damaged();
  const header=new DataView(await file.slice(local,local+30).arrayBuffer());
  if(header.getUint32(0,true)!==0x04034b50)throw new Error('This zip is damaged: its directory points to no file. Download it again, or unzip it and choose the .tsv.');
  const start=local+30+header.getUint16(26,true)+header.getUint16(28,true);
  if(start+size>file.size)throw damaged();
  const body=file.slice(start,start+size).stream();
  if(method===0)return body.pipeThrough(new TextDecoderStream());
  if(method!==8)throw new Error(`This zip is compressed by method ${method}, which is not read here. Unzip it and choose the .tsv.`);
  // Inflated no further than the directory declares (as parser-5 reads an extract's blocks): the declared size is the
  // file's own statement, not a ceiling chosen here.
  let out=0;
  const within=new TransformStream<Uint8Array<ArrayBuffer>,Uint8Array<ArrayBuffer>>({transform(chunk,controller){out+=chunk.byteLength;
    if(out>declared)controller.error(new Error(`This zip is damaged: its file expands past the ${declared.toLocaleString('en')} bytes its directory declares. Download it again, or unzip it and choose the .tsv.`));
    else controller.enqueue(chunk);}});
  return body.pipeThrough(new DecompressionStream('deflate-raw')).pipeThrough(within).pipeThrough(new TextDecoderStream());
}

/** The lines meeting the boxes, read from the stream line by line, each by its own extent. */
export async function detectionsIn(text:ReadableStream<string>,boxes:readonly Bounds[],onLines?:(read:number,kept:number)=>void):Promise<{lines:Position[][];read:number;notRead:number;widths:number[]}>{
  const lines:Position[][]=[],widths:number[]=[];let read=0,notRead=0,rest='';
  const take=(row:string)=>{
    if(!row)return;
    const tab=row.indexOf('\t');
    let feature:{geometry?:{type?:string;coordinates?:Position[]};properties?:{WidthMeters?:string|number}};
    try{if(tab<0)throw new Error();feature=JSON.parse(row.slice(tab+1));if(!feature||typeof feature!=='object')throw new Error();}
    catch{notRead++;return;}
    read++;
    const c=feature.geometry?.type==='LineString'?feature.geometry.coordinates??[]:[];
    if(c.length<2)return;
    let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;for(const [x,y] of c){if(x!<w)w=x!;if(x!>e)e=x!;if(y!<s)s=y!;if(y!>n)n=y!;}
    if(!meetsAny([w,s,e,n],boxes))return;
    lines.push(c);widths.push(Number(feature.properties?.WidthMeters));
  };
  const reader=text.getReader();
  for(;;){const {value,done}=await reader.read();if(done)break;
    const parts=(rest+value).split('\n');rest=parts.pop()!;for(const p of parts)take(p.endsWith('\r')?p.slice(0,-1):p);
    onLines?.(read,lines.length);}
  take(rest);
  return {lines,read,notRead,widths};
}
/** The graph from the detected lines: a junction where two lines share a vertex or a line ends, an edge along each
 *  chain between junctions, both ways; an edge kept where any of its points lies in the study area. */
export function networkFromDetections(lines:readonly Position[][],boundary:Boundary):{nodes:Network['nodes'];edges:Network['edges']}{
  const key=(p:Position)=>`${p[0]},${p[1]}`,seen=new Map<string,number>();
  for(const c of lines){const own=new Set<string>();for(const p of c){const k=key(p);if(!own.has(k)){own.add(k);seen.set(k,(seen.get(k)??0)+1);}}}
  interface Chain {line:number;i:number;j:number;lengthM:number}
  const chains:Chain[]=[],points:Position[]=[];
  lines.forEach((c,line)=>{let i=0,length=0;
    for(let v=1;v<c.length;v++){length+=geodesicMetres(c[v-1]!,c[v]!);
      if(v===c.length-1||(seen.get(key(c[v]!))??0)>1){
        if(length>0&&key(c[i]!)!==key(c[v]!)){chains.push({line,i,j:v,lengthM:length});for(let k=i;k<=v;k++)points.push(c[k]!);}
        i=v;length=0;}}});
  const relations=pointRelations(points,boundary);
  const ids=new Map<string,string>(),nodes:Network['nodes']=[],edges:Network['edges']=[];
  const id=(p:Position)=>{const k=key(p);let n=ids.get(k);if(!n){n='msr-'+ids.size;ids.set(k,n);nodes.push({id:n,coordinates:[p[0]!,p[1]!]});}return n;};
  let at=0;
  for(const t of chains){let inside=false;for(let k=t.i;k<=t.j;k++)if(relations[at++]!=='Outside')inside=true;
    if(!inside)continue;const c=lines[t.line]!,u=id(c[t.i]!),x=id(c[t.j]!);
    edges.push({from:u,to:x,lengthM:t.lengthM},{from:x,to:u,lengthM:t.lengthM});}
  return {nodes,edges};
}

export interface DetectionsRequest {boundary:Boundary;marginM:number;mode:NetworkTravelMode;onPhase?:(message:string)=>void}

export async function readRoadDetections(file:File,q:DetectionsRequest):Promise<Network>{
  const say=q.onPhase??(()=>{}),boxes=readBoxes(q.boundary,q.marginM);
  say('Reading the road detections…');
  const {lines,read,notRead,widths}=await detectionsIn(await detectionText(file),boxes,
    (n,kept)=>say(`Read ${n.toLocaleString('en')} detected roads; ${kept.toLocaleString('en')} meet the study area…`));
  if(!read)throw new Error(`${file.name} holds no road detections: each line should be a country code, a tab and a GeoJSON road.`);
  say(`Joining ${lines.length.toLocaleString('en')} detected roads where they meet…`);
  const {nodes,edges}=networkFromDetections(lines,q.boundary);
  if(!nodes.length)throw new Error(`None of the ${read.toLocaleString('en')} detected roads in ${file.name} lies in this study area. Microsoft publishes a file per region: choose the one covering it.`);
  const stated=widths.filter(Number.isFinite).sort((a,b)=>a-b),median=stated[Math.floor(stated.length/2)];
  const network:Network={nodes,edges,
    source:`Microsoft road detections, read from ${file.name} on this device and clipped to the study area: `
      +`${lines.length.toLocaleString('en')} of its ${read.toLocaleString('en')} detected roads meet the area; ${nodes.length.toLocaleString('en')} junctions where they meet or end. `
      +`Detected in Bing Maps imagery by a neural network, with an estimated width and no class, access, name or direction, so walking and driving read the same graph, both ways. `
      +`The imagery's date varies and is not stated per road. `
      +(notRead?`${notRead.toLocaleString('en')} lines were not detections and were skipped. `:'')+`${ROAD_DETECTIONS_ATTRIBUTION}.`,
    provenance:{provider:'Microsoft',license:ROAD_DETECTIONS_LICENCE,attribution:ROAD_DETECTIONS_ATTRIBUTION,url:'https://github.com/microsoft/RoadDetections',
      filename:file.name,fileBytes:file.size,roadsRead:read,linesNotRead:notRead,roadsMeetingArea:lines.length,medianWidthM:median,importedAt:new Date().toISOString(),
      travelMode:q.mode,bounds:boxes,marginM:q.marginM,boundary:structuredClone(q.boundary)}};
  validateNetwork(network);
  return network;
}
