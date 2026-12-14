/** AN EXTRACT READ IN PIECES (0.216).
 *
 *  Street network handed the street engine the whole .osm.pbf: `file.arrayBuffer()`, then a copy into the engine's
 *  WebAssembly memory, which stops at 4 GB. Geofabrik's Africa extract is 7.98 GB, so it could not be read at all, over
 *  any study area (the practitioner, 2026-12-05, over a box of the DRC and South Sudan: "The file could not be read").
 *
 *  A .osm.pbf is a run of self-contained blocks, each a few megabytes, so it can be read a block at a time from the
 *  file where it sits. This reads it so, and writes a small .osm.pbf holding only what the engine would keep from the
 *  box: every way with a `highway` tag that has a node inside the box, with all its tags and all its node references,
 *  and the nodes inside the box those ways use, a traffic signal with its tags. The engine reads that file as it read the whole one. It drops a node
 *  outside the box as it decodes it and keeps a way only when one of its nodes survived
 *  (docs/spikes/129-graphways-wasm/graphways-bf2184f.patch), so a node it would drop is simply not there to drop, and
 *  the network it builds is the same.
 *
 *  Every extract is read this way, whatever its size: a size above which it applies would be a limit nobody chose.
 *
 *  The node blocks come before the way blocks in a published extract, and a file that says so
 *  (`Sort.Type_then_ID`) is read once. A file that does not is read twice: the nodes first, then the ways.
 */
import {CUT_OFF,FORMAT_MAX_BLOCK,inflate} from './pbf-blocks.js';

export type Bounds=readonly [west:number,south:number,east:number,north:number];
export interface ThinRequest {
  bounds:Bounds;
  /** A PART OF THE BOX (0.216, src/extract-parts.ts): only the roads with a node in this part are kept, each still whole,
   *  with every node of it inside `bounds`, so a road crossing from one part into the next is in both. */
  core?:Bounds;
  onPhase?:(message:string)=>void;
  /** Bytes read from the file at a time. A block larger than this is read whole. */
  window?:number;
}
export interface Thinned {
  bytes:Uint8Array;
  /** What was read and what was kept, for the network's source and for measurement. */
  read:{fileBytes:number;blocks:number;nodesInBox:number;ways:number;nodes:number;passes:number;
    /** Where the kept roads' nodes inside the part (or the box) lie, for cutting it where its roads are; null when none. */
    extent:Bounds|null};
}

/* ---------- reading ---------- */

/** A protobuf cursor over one decoded block. A class with two numeric fields, so the hot loops stay monomorphic. */
class Pb {
  i:number;end:number;
  constructor(public b:Uint8Array,start=0,end=b.length){this.i=start;this.end=end;}
  varint():number{
    const b=this.b;let x=b[this.i++]!;if(x<0x80)return x;
    let r=x&0x7f,s=128;
    // A number cut off mid-way is refused rather than read on into the next field (review of PR #22).
    do{if(this.i>=this.end)throw new Error(CUT_OFF);x=b[this.i++]!;r+=(x&0x7f)*s;s*=128;}while(x&0x80);
    return r;
  }
  /** An int64 that may be negative, which protobuf writes as ten bytes: read exactly, through BigInt. */
  int64():number{
    const b=this.b;let r=0n,s=0n,x:number;
    do{if(this.i>=this.end)throw new Error(CUT_OFF);x=b[this.i++]!;r|=BigInt(x&0x7f)<<s;s+=7n;}while(x&0x80);
    return Number(BigInt.asIntN(64,r));
  }
  skip(wire:number):void{
    if(wire===0)this.varint();
    else if(wire===2){const n=this.varint();this.i+=n;}
    else if(wire===5)this.i+=4;
    else if(wire===1)this.i+=8;
    else throw new Error(`This .osm.pbf uses protobuf wire type ${wire}, which this reader does not understand, so it stops `
      +'rather than read on from a place it cannot find.');
  }
}
const unzig=(v:number)=>v%2?-(v+1)/2:v/2;

/** The format's own limits (wiki.openstreetmap.org/wiki/PBF_Format): a block header under 64 KiB, a block under
 *  32 MiB. Checked before anything is set aside, so a file that is not an .osm.pbf costs nothing to refuse. */
const FORMAT_MAX_HEADER=64*1024;

interface BlobAt {offset:number;size:number}

/** Each blob in the file, in order, its header read and its data handed over as bytes. The file is read a window at a
 *  time; nothing larger than a window, or than one blob where a blob is larger, is held. */
async function*blobs(file:Blob,window:number,only?:readonly BlobAt[]):AsyncGenerator<{at:BlobAt;kind:string;data:Uint8Array}>{
  const size=file.size;
  let base=0,buffer=new Uint8Array(0);
  const read=async(from:number,length:number)=>{
    if(from>=base&&from+length<=base+buffer.length)return;
    const to=Math.min(size,from+Math.max(window,length));
    buffer=new Uint8Array(await file.slice(from,to).arrayBuffer());base=from;
    if(buffer.length<length)throw new Error('This .osm.pbf ends inside a block, so it is truncated. A partly written '
      +'download reads as a valid file until it does not.');
  };
  const header=async(at:number)=>{
    await read(at,4);
    const view=new DataView(buffer.buffer,buffer.byteOffset+at-base,4);
    const length=view.getUint32(0);
    if(length===0||length>FORMAT_MAX_HEADER)throw new Error('This file is not an .osm.pbf: it does not begin as one, with '
      +'a block header of under 64 KiB. Choose the .osm.pbf extract itself.');
    await read(at,4+length);
    const p=new Pb(buffer,at-base+4,at-base+4+length);let kind='',dataSize=0;
    while(p.i<p.end){const tag=p.varint(),f=tag>>>3,w=tag&7;
      if(f===1&&w===2){const n=p.varint();kind=new TextDecoder().decode(buffer.subarray(p.i,p.i+n));p.i+=n;}
      else if(f===3&&w===0)dataSize=p.varint();else p.skip(w);}
    if(dataSize>FORMAT_MAX_BLOCK)throw new Error(`A block of this .osm.pbf is ${dataSize.toLocaleString('en')} bytes, more than `
      +'the format\'s 32 MiB. The file is damaged, or not what it says it is, so it is not read.');
    return {kind,dataAt:at+4+length,dataSize};
  };
  if(only){
    for(const at of only){
      const h=await header(at.offset);await read(h.dataAt,h.dataSize);
      yield {at,kind:h.kind,data:buffer.subarray(h.dataAt-base,h.dataAt-base+h.dataSize)};
    }
    return;
  }
  let at=0;
  while(at<size){
    if(size-at<4)throw new Error('This .osm.pbf ends inside a block header, so it is truncated.');
    const h=await header(at);
    if(h.dataAt+h.dataSize>size)throw new Error('This .osm.pbf ends inside a block, so it is truncated. A partly written '
      +'download reads as a valid file until it does not.');
    await read(h.dataAt,h.dataSize);
    yield {at:{offset:at,size:h.dataAt+h.dataSize-at},kind:h.kind,data:buffer.subarray(h.dataAt-base,h.dataAt-base+h.dataSize)};
    at=h.dataAt+h.dataSize;
  }
}

/** A blob's block, decompressed. Only raw and zlib are in the files published for OpenStreetMap. */
async function blockOf(data:Uint8Array):Promise<Uint8Array>{
  const p=new Pb(data);let raw:Uint8Array|null=null,zlib:Uint8Array|null=null,declared:number|null=null,other=0;
  while(p.i<p.end){const tag=p.varint(),f=tag>>>3,w=tag&7;
    if(w===2){const n=p.varint();const v=data.subarray(p.i,p.i+n);p.i+=n;
      if(f===1)raw=v;else if(f===3)zlib=v;else other=f;}
    else if(f===2&&w===0)declared=p.varint();else p.skip(w);}
  if(raw)return raw;
  if(zlib)return inflate(zlib,declared);
  throw new Error(other?`A block of this .osm.pbf is compressed in a way this reader does not read (Blob field ${other}). `
    +'Geofabrik publishes zlib, which it reads.':'A block of this .osm.pbf holds no data.');
}

interface Block {strings:[number,number][];groups:[number,number][];granularity:number;latOffset:number;lonOffset:number}
function parseBlock(b:Uint8Array):Block{
  const p=new Pb(b);const block:Block={strings:[],groups:[],granularity:100,latOffset:0,lonOffset:0};
  while(p.i<p.end){const tag=p.varint(),f=tag>>>3,w=tag&7;
    if(f===1&&w===2){const n=p.varint(),end=p.i+n;
      while(p.i<end){const t=p.varint();if(t===10){const m=p.varint();block.strings.push([p.i,p.i+m]);p.i+=m;}else p.skip(t&7);}}
    else if(f===2&&w===2){const n=p.varint();block.groups.push([p.i,p.i+n]);p.i+=n;}
    else if(f===17&&w===0)block.granularity=p.varint();
    else if(f===19&&w===0)block.latOffset=p.int64();
    else if(f===20&&w===0)block.lonOffset=p.int64();
    else p.skip(w);}
  return block;
}

/* ---------- writing ---------- */

class Out {
  b=new Uint8Array(1<<16);n=0;
  room(k:number){if(this.n+k<=this.b.length)return;let c=this.b.length*2;while(c<this.n+k)c*=2;const nb=new Uint8Array(c);nb.set(this.b.subarray(0,this.n));this.b=nb;}
  varint(v:number){this.room(10);while(v>=128){this.b[this.n++]=(v%128)|0x80;v=Math.floor(v/128);}this.b[this.n++]=v;}
  sint(v:number){this.varint(v<0?-v*2-1:v*2);}
  key(f:number,w:number){this.varint(f*8+w);}
  bytes(f:number,v:Uint8Array){this.key(f,2);this.varint(v.length);this.room(v.length);this.b.set(v,this.n);this.n+=v.length;}
  done(){return this.b.slice(0,this.n);}
}
const UTF8=new TextEncoder();

async function deflate(bytes:Uint8Array):Promise<Uint8Array>{
  return new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}
async function framed(kind:string,block:Uint8Array):Promise<Uint8Array>{
  const blob=new Out();blob.key(2,0);blob.varint(block.length);blob.bytes(3,await deflate(block));
  const data=blob.done();
  const header=new Out();header.bytes(1,UTF8.encode(kind));header.key(3,0);header.varint(data.length);
  const h=header.done();
  const out=new Uint8Array(4+h.length+data.length);
  new DataView(out.buffer).setUint32(0,h.length);out.set(h,4);out.set(data,4+h.length);
  return out;
}

/** Ways, as their own block's strings name them, rewritten against a string table of this block's own. */
class WayBlock {
  strings=new Map<string,number>([['',0]]);table:Uint8Array[]=[UTF8.encode('')];ways=new Out();count=0;
  index(s:Uint8Array):number{const key=new TextDecoder().decode(s);let i=this.strings.get(key);
    if(i===undefined){i=this.table.length;this.strings.set(key,i);this.table.push(s.slice());}return i;}
  bytes():Uint8Array{
    const t=new Out();for(const s of this.table)t.bytes(1,s);
    const group=new Out();const w=this.ways.done();group.room(w.length);group.b.set(w,group.n);group.n+=w.length;
    const block=new Out();block.bytes(1,t.done());block.bytes(2,group.done());
    return block.done();
  }
}

/** Grows by doubling; the in-box nodes are counted as they are found. */
class Grow {
  a:Float64Array;n=0;
  constructor(c=1<<16){this.a=new Float64Array(c);}
  push(v:number){if(this.n===this.a.length){const na=new Float64Array(this.a.length*2);na.set(this.a);this.a=na;}this.a[this.n++]=v;}
  view(){return this.a.subarray(0,this.n);}
}

/** A coarse membership test before the binary search: one bit per 256 node ids. */
class Buckets {
  bits=new Uint8Array(1<<16);
  // IDS BELOW ZERO, as an editor gives nodes not yet uploaded, are kept apart: as bits they set aside half a gigabyte.
  below=new Set<number>();
  add(id:number){if(id<0){this.below.add(id);return;}const k=Math.floor(id/256),byte=k>>>3;if(byte>=this.bits.length){let c=this.bits.length*2;while(c<=byte)c*=2;const nb=new Uint8Array(c);nb.set(this.bits);this.bits=nb;}this.bits[byte]!|=1<<(k&7);}
  has(id:number){if(id<0)return this.below.has(id);const k=Math.floor(id/256),byte=k>>>3;return byte<this.bits.length&&(this.bits[byte]!&(1<<(k&7)))!==0;}
}
function find(ids:Float64Array,id:number):number{
  let lo=0,hi=ids.length-1;
  while(lo<=hi){const mid=(lo+hi)>>>1,v=ids[mid]!;if(v===id)return mid;if(v<id)lo=mid+1;else hi=mid-1;}
  return -1;
}

/** Where a string is in a block's table, or -1. */
function stringAt(b:Uint8Array,block:Block,text:Uint8Array):number{
  for(let k=0;k<block.strings.length;k++){const [s,e]=block.strings[k]!;
    if(e-s!==text.length)continue;let same=true;for(let j=0;j<text.length;j++)if(b[s+j]!==text[j]){same=false;break;}
    if(same)return k;}
  return -1;
}
const SIGNALS=UTF8.encode('traffic_signals'),SIGNAL_DIRECTION=UTF8.encode('traffic_signals:direction');

/** A file's size as a reader says it: 7.98 GB, 416 MB, 2.5 KB. */
export const sizeWords=(n:number):string=>n>=1e9?`${(n/1e9).toFixed(2)} GB`:n>=1e6?`${Math.round(n/1e6).toLocaleString('en')} MB`
  :n>=1e3?`${(n/1e3).toFixed(1)} KB`:`${n} bytes`;
const GB=sizeWords;

export async function thinExtract(file:Blob,request:ThinRequest):Promise<Thinned>{
  const [west,south,east,north]=request.bounds;
  const window=request.window??64*1024*1024;
  const say=request.onPhase??(()=>{});
  const total=file.size;

  // The in-box nodes: ids in file order, and their positions in nanodegrees as the file states them.
  const ids=new Grow(),lats=new Grow(),lons=new Grow(),buckets=new Buckets();
  // Whether each in-box node is in the part, when a part is asked for.
  const core=request.core,inCore=core?new Grow():null;
  const [cw,cs,ce,cn]=core??request.bounds;
  let sorted=false,blocks=0,lastNode=-Infinity,idsInOrder=true,lateNodes=false;
  const wayBlobs:BlobAt[]=[];
  const out:Uint8Array[]=[];
  let ways=0;
  let current=new WayBlock();
  let needed:Uint8Array|null=null;
  const HIGHWAY=UTF8.encode('highway');
  /** TRAFFIC SIGNALS KEEP THEIR TAGS (0.229, review of PR #50). The nodes were written with no tags, so a node tagged
   *  highway=traffic_signals reached the engine as a plain node and delayed nobody, while Measure distance said "Traffic
   *  signals add 2 seconds each". The engine reads a node's tags only for a signal and its direction
   *  (docs/spikes/129-graphways-wasm/graphways-bf2184f.patch), so those are the tags kept: an in-box signal's id, and
   *  its traffic_signals:direction, or '' where it has none. */
  const signals=new Map<number,string>();

  const flushWays=async()=>{if(!current.count)return;out.push(await framed('OSMData',current.bytes()));current=new WayBlock();};

  const nodesOf=(b:Uint8Array,block:Block)=>{
    const g=block.granularity,lo=block.latOffset,oo=block.lonOffset;
    const highway=stringAt(b,block,HIGHWAY),signal=stringAt(b,block,SIGNALS),direction=stringAt(b,block,SIGNAL_DIRECTION);
    const text=(k:number)=>{const [s,e]=block.strings[k]!;return new TextDecoder().decode(b.subarray(s,e));};
    for(const [gs,ge] of block.groups){
      const p=new Pb(b,gs,ge);
      while(p.i<p.end){const tag=p.varint(),f=tag>>>3,w=tag&7;
        if(f===2&&w===2){// DenseNodes
          const n=p.varint(),end=p.i+n;let idA=0,idE=0,latA=0,latE=0,lonA=0,lonE=0,kvA=0,kvE=0;
          while(p.i<end){const t=p.varint(),ff=t>>>3,ww=t&7;
            if(ww===2){const m=p.varint();if(ff===1){idA=p.i;idE=p.i+m;}else if(ff===8){latA=p.i;latE=p.i+m;}else if(ff===9){lonA=p.i;lonE=p.i+m;}else if(ff===10){kvA=p.i;kvE=p.i+m;}p.i+=m;}
            else p.skip(ww);}
          const pi=new Pb(b,idA,idE),pa=new Pb(b,latA,latE),po=new Pb(b,lonA,lonE),pkv=new Pb(b,kvA,kvE);
          const tags=kvE>kvA&&highway>=0&&signal>=0;
          let id=0,la=0,lo_=0;
          while(pi.i<pi.end){
            id+=unzig(pi.varint());la+=unzig(pa.varint());lo_+=unzig(po.varint());
            // This node's keys and values, up to the 0 that ends them.
            let isSignal=false,dir='';
            if(tags)for(;pkv.i<pkv.end;){const k=pkv.varint();if(k===0)break;const v=pkv.varint();
              if(k===highway&&v===signal)isSignal=true;else if(k===direction)dir=text(v);}
            const nLat=lo+g*la,nLon=oo+g*lo_;
            const lat=1e-9*nLat,lon=1e-9*nLon;
            if(id<lastNode)idsInOrder=false;lastNode=id;
            if(lon>=west&&lon<=east&&lat>=south&&lat<=north){ids.push(id);lats.push(nLat);lons.push(nLon);buckets.add(id);
              inCore?.push(lon>=cw&&lon<=ce&&lat>=cs&&lat<=cn?1:0);if(isSignal)signals.set(id,dir);}
          }
        }else if(f===1&&w===2){// a plain Node
          const n=p.varint(),end=p.i+n;let id=0,la=0,lo_=0,kA=0,kE=0,vA=0,vE=0;
          while(p.i<end){const t=p.varint(),ff=t>>>3,ww=t&7;
            if(ff===1&&ww===0)id=unzig(p.varint());else if(ff===8&&ww===0)la=unzig(p.varint());else if(ff===9&&ww===0)lo_=unzig(p.varint());
            else if(ww===2&&(ff===2||ff===3)){const m=p.varint();if(ff===2){kA=p.i;kE=p.i+m;}else{vA=p.i;vE=p.i+m;}p.i+=m;}
            else p.skip(ww);}
          let isSignal=false,dir='';
          if(kE>kA&&highway>=0&&signal>=0){const pk=new Pb(b,kA,kE),pv=new Pb(b,vA,vE);
            while(pk.i<pk.end){const k=pk.varint(),v=pv.varint();if(k===highway&&v===signal)isSignal=true;else if(k===direction)dir=text(v);}}
          const nLat=lo+g*la,nLon=oo+g*lo_,lat=1e-9*nLat,lon=1e-9*nLon;
          if(id<lastNode)idsInOrder=false;lastNode=id;
          if(lon>=west&&lon<=east&&lat>=south&&lat<=north){ids.push(id);lats.push(nLat);lons.push(nLon);buckets.add(id);
              inCore?.push(lon>=cw&&lon<=ce&&lat>=cs&&lat<=cn?1:0);if(isSignal)signals.set(id,dir);}
        }else p.skip(w);}
    }
  };
  const hasWays=(b:Uint8Array,block:Block)=>{
    for(const [gs,ge] of block.groups){const p=new Pb(b,gs,ge);
      while(p.i<p.end){const tag=p.varint();if(tag>>>3===3)return true;p.skip(tag&7);}}
    return false;
  };
  const hasNodes=(b:Uint8Array,block:Block)=>{
    for(const [gs,ge] of block.groups){const p=new Pb(b,gs,ge);
      while(p.i<p.end){const tag=p.varint(),f=tag>>>3;if(f===1||f===2)return true;p.skip(tag&7);}}
    return false;
  };

  /** The ways of one block: those with a highway tag and a node in the box are written out whole. */
  const waysOf=async(b:Uint8Array,block:Block,inBox:Float64Array,mark:Uint8Array)=>{
    const highway=stringAt(b,block,HIGHWAY);
    if(highway<0)return;
    const refs:number[]=[];
    for(const [gs,ge] of block.groups){const p=new Pb(b,gs,ge);
      while(p.i<p.end){const tag=p.varint(),f=tag>>>3,w=tag&7;
        if(f!==3||w!==2){p.skip(w);continue;}
        const n=p.varint(),end=p.i+n;let id=0,kA=0,kE=0,vA=0,vE=0,rA=0,rE=0;
        while(p.i<end){const t=p.varint(),ff=t>>>3,ww=t&7;
          if(ff===1&&ww===0)id=p.varint();
          else if(ww===2){const m=p.varint();if(ff===2){kA=p.i;kE=p.i+m;}else if(ff===3){vA=p.i;vE=p.i+m;}else if(ff===8){rA=p.i;rE=p.i+m;}p.i+=m;}
          else p.skip(ww);}
        const keys=new Pb(b,kA,kE);let tagged=false;
        while(keys.i<keys.end)if(keys.varint()===highway){tagged=true;break;}
        if(!tagged)continue;
        refs.length=0;let r=0,inside=false;
        const pr=new Pb(b,rA,rE);
        while(pr.i<pr.end){r+=unzig(pr.varint());refs.push(r);if(!inside&&buckets.has(r)){const at=find(inBox,r);if(at>=0&&(!inCore||inCore.a[at]===1))inside=true;}}
        if(!inside)continue;
        for(const ref of refs)if(buckets.has(ref)){const at=find(inBox,ref);if(at>=0)mark[at]=1;}
        // Written out whole: the id, every tag, every reference, outside the box or not.
        const way=new Out();way.key(1,0);way.varint(id);
        const kk=new Out(),vv=new Out();
        const pk=new Pb(b,kA,kE),pv=new Pb(b,vA,vE);
        while(pk.i<pk.end){const ki=pk.varint(),vi=pv.varint();
          const [ks,ke]=block.strings[ki]!,[vs,ve]=block.strings[vi]!;
          kk.varint(current.index(b.subarray(ks,ke)));vv.varint(current.index(b.subarray(vs,ve)));}
        way.bytes(2,kk.done());way.bytes(3,vv.done());
        const rr=new Out();let prev=0;for(const ref of refs){rr.sint(ref-prev);prev=ref;}
        way.bytes(8,rr.done());
        current.ways.bytes(3,way.done());current.count++;ways++;
        if(current.count>=8000||current.ways.n>8*1024*1024)await flushWays();
      }}
  };

  // Pass one: every block, the nodes in the box held; the ways, when the file says they come after every node.
  const step=Math.max(1,Math.round(total/200));let nextSay=0;
  say(`Reading the extract, ${GB(total)}…`);
  for await (const {at,kind,data} of blobs(file,window)){
    if(at.offset>=nextSay){say(`Reading the extract: ${GB(at.offset)} of ${GB(total)}…`);nextSay=at.offset+step;}
    if(kind==='OSMHeader'){const h=await blockOf(data);const p=new Pb(h);
      while(p.i<p.end){const tag=p.varint(),f=tag>>>3,w=tag&7;
        if(f===5&&w===2){const n=p.varint();if(new TextDecoder().decode(h.subarray(p.i,p.i+n))==='Sort.Type_then_ID')sorted=true;p.i+=n;}else p.skip(w);}
      continue;}
    if(kind!=='OSMData')continue;
    blocks++;
    const b=await blockOf(data),block=parseBlock(b);
    if(hasNodes(b,block)){if(wayBlobs.length)lateNodes=true;nodesOf(b,block);}
    if(hasWays(b,block)){
      wayBlobs.push(at);
      if(sorted&&idsInOrder&&!lateNodes){needed??=new Uint8Array(ids.n);await waysOf(b,block,ids.view(),needed);}
    }
  }
  let passes=1;
  // A file that does not say it is sorted, or says so and is not: the ids put in order, the ways written so far
  // dropped, and every way block read again.
  if(!sorted||!idsInOrder||lateNodes){
    out.length=0;current=new WayBlock();ways=0;
    if(!idsInOrder){
      const order=Array.from({length:ids.n},(_,i)=>i).sort((x,y)=>ids.a[x]!-ids.a[y]!);
      const a=new Float64Array(ids.n),la=new Float64Array(ids.n),lo=new Float64Array(ids.n);
      order.forEach((from,to)=>{a[to]=ids.a[from]!;la[to]=lats.a[from]!;lo[to]=lons.a[from]!;});
      ids.a=a;lats.a=la;lons.a=lo;
      if(inCore){const c=new Float64Array(ids.n);order.forEach((from,to)=>{c[to]=inCore.a[from]!;});inCore.a=c;}
    }
    if(wayBlobs.length){
      passes=2;needed=new Uint8Array(ids.n);
      say('Reading the extract\'s roads again…');
      for await (const {data} of blobs(file,window,wayBlobs)){const b=await blockOf(data);await waysOf(b,parseBlock(b),ids.view(),needed);}
    }
  }
  await flushWays();
  needed??=new Uint8Array(ids.n);

  // The nodes the kept ways use, inside the box, with their positions exactly as the file gave them.
  say('Writing the part of the extract in the box…');
  let nodes=0;
  const idv=ids.view(),latv=lats.view(),lonv=lons.view();
  let ew=Infinity,es=Infinity,ee=-Infinity,en=-Infinity;
  for(let i=0;i<idv.length;i++)if(needed[i]&&(!inCore||inCore.a[i]===1)){
    const la=1e-9*latv[i]!,lo=1e-9*lonv[i]!;if(lo<ew)ew=lo;if(lo>ee)ee=lo;if(la<es)es=la;if(la>en)en=la;}
  const extent:Bounds|null=ew<=ee?[ew,es,ee,en]:null;
  for(let start=0;start<idv.length;){
    const pi=new Out(),pa=new Out(),po=new Out(),kv=new Out();let count=0,pid=0,pla=0,plo=0,tagged=0;
    // A signal's tags, against this block's own string table; every other node ends its (empty) tags with a 0.
    const table=['','highway','traffic_signals','traffic_signals:direction'];
    for(;start<idv.length&&count<8000;start++){if(!needed[start])continue;
      const id=idv[start]!,la=latv[start]!,lo=lonv[start]!;
      pi.sint(id-pid);pa.sint(la-pla);po.sint(lo-plo);pid=id;pla=la;plo=lo;count++;
      const dir=signals.get(id);
      if(dir!==undefined){tagged++;kv.varint(1);kv.varint(2);
        if(dir){let at=table.indexOf(dir);if(at<0){at=table.length;table.push(dir);}kv.varint(3);kv.varint(at);}}
      kv.varint(0);}
    if(!count)break;
    nodes+=count;
    const dense=new Out();dense.bytes(1,pi.done());dense.bytes(8,pa.done());dense.bytes(9,po.done());
    if(tagged)dense.bytes(10,kv.done());
    const group=new Out();group.bytes(2,dense.done());
    const block=new Out();block.bytes(1,(()=>{const t=new Out();for(const s of tagged?table:['']) t.bytes(1,UTF8.encode(s));return t.done();})());
    block.bytes(2,group.done());block.key(17,0);block.varint(1);
    out.push(await framed('OSMData',block.done()));
  }

  const header=new Out();
  for(const f of ['OsmSchema-V0.6','DenseNodes'])header.bytes(4,UTF8.encode(f));
  header.bytes(16,UTF8.encode('Fieldwork, an extract read in pieces'));
  const head=await framed('OSMHeader',header.done());
  const size=head.length+out.reduce((s,p)=>s+p.length,0);
  const bytes=new Uint8Array(size);let at=0;
  bytes.set(head,at);at+=head.length;for(const p of out){bytes.set(p,at);at+=p.length;}
  return {bytes,read:{fileBytes:total,blocks,nodesInBox:ids.n,ways,nodes,passes,extent}};
}
