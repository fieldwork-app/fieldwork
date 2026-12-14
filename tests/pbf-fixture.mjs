/** A .osm.pbf written by the test, as tests/osm-areas.test.mjs writes one: there is no extract in this repository.
 *  `streets` lays out a small town: a grid of residential streets in the box, a footway, a building, a road that leaves
 *  the box, and a road wholly outside it, spread over several blocks so a reader has to cross blob boundaries. */
import {deflateSync} from 'node:zlib';

const varint=n=>{const out=[];let v=n;do{let b=v%128;v=Math.floor(v/128);if(v)b|=0x80;out.push(b);}while(v);return out;};
const zig=n=>n<0?-n*2-1:n*2;
const field=(num,wire)=>varint(num*8+wire);
const bytes=(num,buf)=>[...field(num,2),...varint(buf.length),...buf];
const num=(num_,v)=>[...field(num_,0),...varint(v)];
const packed=(num_,vals)=>bytes(num_,vals.flatMap(varint));
const utf8=s=>[...Buffer.from(s,'utf8')];

/** A PrimitiveBlock: a stringtable (field 1) and PrimitiveGroups (field 2). A Way is field 3 of a group. */
export const block=(strings,{dense=[],ways=[]}={})=>{
  const table=bytes(1,strings.flatMap(s=>bytes(1,utf8(s))));
  const groups=[];
  if(dense.length){
    const ids=[],lats=[],lons=[],keysVals=[];let pid=0,plat=0,plon=0;
    // A NODE'S TAGS, as DenseNodes keeps them (field 10): each node's key and value string indices, then 0.
    const tagged=dense.some(d=>d[3]?.length);
    for(const [id,lon,lat,tags=[]] of dense){
      const la=Math.round(lat*1e7),lo=Math.round(lon*1e7);
      ids.push(zig(id-pid));lats.push(zig(la-plat));lons.push(zig(lo-plon));pid=id;plat=la;plon=lo;
      if(tagged){for(const [k,v] of tags)keysVals.push(strings.indexOf(k),strings.indexOf(v));keysVals.push(0);}
    }
    groups.push(bytes(2,bytes(2,[...packed(1,ids),...packed(8,lats),...packed(9,lons),...(tagged?packed(10,keysVals):[])])));
  }
  if(ways.length)groups.push(bytes(2,ways.flatMap(w=>{
    const refs=[];let p=0;for(const r of w.refs){refs.push(zig(r-p));p=r;}
    const keys=w.tags.map(([k])=>strings.indexOf(k)),values=w.tags.map(([,v])=>strings.indexOf(v));
    return bytes(3,[...num(1,w.id),...packed(2,keys),...packed(3,values),...packed(8,refs)]);
  })));
  return Buffer.from([...table,...groups.flat()]);
};

const framed=(kind,body)=>{
  const blob=Buffer.from([...num(2,body.length),...bytes(3,[...deflateSync(body)])]);
  const header=Buffer.from([...bytes(1,utf8(kind)),...num(3,blob.length)]);
  const len=Buffer.alloc(4);len.writeUInt32BE(header.length);
  return [len,header,blob];
};

/** The blob framing, with a header block that says whether the file is sorted, as Geofabrik's say they are. */
export const pbf=(blocks,{sorted=true}={})=>{
  const header=Buffer.from([...bytes(4,utf8('OsmSchema-V0.6')),...bytes(4,utf8('DenseNodes')),
    ...(sorted?bytes(5,utf8('Sort.Type_then_ID')):[])]);
  return new Uint8Array(Buffer.concat([...framed('OSMHeader',header),...blocks.flatMap(b=>framed('OSMData',b))]));
};

const STRINGS=['','highway','residential','footway','building','yes','name','Golden Square','oneway','primary'];

/** The town, centred on [lon, lat]: its file, the box it was laid out for, and what a reader should keep. */
export function streets([lon,lat],{sorted=true,waysFirst=false}={}){
  const step=0.0005,nodes=[];
  // A 4 by 4 grid, ids 1 to 16, row by row.
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)nodes.push([1+r*4+c,lon+c*step,lat+r*step]);
  // Beyond the box: a road leaves the grid's corner for 17 and 18; 19 and 20 carry a road that never enters.
  nodes.push([17,lon+0.02,lat],[18,lon+0.03,lat],[19,lon+0.05,lat+0.05],[20,lon+0.06,lat+0.05]);
  // A node in the box that no road uses: a building's corner.
  nodes.push([21,lon+0.0002,lat+0.0002],[22,lon+0.0003,lat+0.0002],[23,lon+0.0003,lat+0.0003]);
  const ways=[];
  for(let r=0;r<4;r++)ways.push({id:100+r,tags:[['highway','residential'],...(r===0?[['name','Golden Square']]:[])],refs:[1,2,3,4].map(c=>r*4+c)});
  for(let c=0;c<4;c++)ways.push({id:110+c,tags:[['highway','residential']],refs:[0,1,2,3].map(r=>r*4+c+1)});
  ways.push({id:120,tags:[['highway','footway']],refs:[1,6,11,16]});
  ways.push({id:121,tags:[['highway','primary'],['oneway','yes']],refs:[4,17,18]});
  ways.push({id:122,tags:[['highway','primary']],refs:[19,20]});
  ways.push({id:123,tags:[['building','yes']],refs:[21,22,23,21]});
  const bounds=[lon-step/2,lat-step/2,lon+3*step+step/2,lat+3*step+step/2];
  const nodeBlocks=[nodes.slice(0,8),nodes.slice(8,16),nodes.slice(16)].map(dense=>block(STRINGS,{dense}));
  const wayBlocks=[ways.slice(0,5),ways.slice(5)].map(w=>block(STRINGS,{ways:w}));
  const file=pbf(waysFirst?[...wayBlocks,...nodeBlocks]:[...nodeBlocks,...wayBlocks],{sorted});
  return {file,bounds,keptWays:[100,101,102,103,110,111,112,113,120,121],keptNodes:Array.from({length:16},(_,i)=>i+1)};
}

/** What a .osm.pbf holds, read plainly, for asserting on what a reader wrote. */
export async function contents(bytes){
  const {inflateSync}=await import('node:zlib');
  const read=(b,i)=>{let r=0,s=1,x;do{x=b[i++];r+=(x&0x7f)*s;s*=128;}while(x&0x80);return [r,i];};
  const fields=b=>{const out=[];let i=0;while(i<b.length){let t,v;[t,i]=read(b,i);const f=Math.floor(t/8),w=t&7;
    if(w===0){[v,i]=read(b,i);out.push([f,v]);}else if(w===2){[v,i]=read(b,i);out.push([f,b.subarray(i,i+v)]);i+=v;}else throw new Error('wire '+w);}return out;};
  const list=b=>{const out=[];let i=0,v;while(i<b.length){[v,i]=read(b,i);out.push(v);}return out;};
  const un=v=>v%2?-(v+1)/2:v/2;
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const nodes=new Map(),ways=new Map();let at=0,kinds=[];
  while(at<bytes.length){const hl=view.getUint32(at);at+=4;let kind='',size=0;
    for(const [f,v] of fields(bytes.subarray(at,at+hl))){if(f===1)kind=Buffer.from(v).toString();if(f===3)size=v;}
    at+=hl;const blob=fields(bytes.subarray(at,at+size));at+=size;kinds.push(kind);
    if(kind!=='OSMData')continue;
    const z=blob.find(([f])=>f===3),r=blob.find(([f])=>f===1);
    const raw=z?new Uint8Array(inflateSync(z[1])):r[1];
    const fs=fields(raw);const strings=fields(fs.find(([f])=>f===1)[1]).map(([,v])=>Buffer.from(v).toString());
    const g=fs.find(([f])=>f===17)?.[1]??100;
    for(const [f,group] of fs){if(f!==2)continue;
      for(const [k,v] of fields(group)){
        if(k===2){const d=fields(v);const ids=list(d.find(([f])=>f===1)[1]),la=list(d.find(([f])=>f===8)[1]),lo=list(d.find(([f])=>f===9)[1]);
          let id=0,a=0,o=0;ids.forEach((x,j)=>{id+=un(x);a+=un(la[j]);o+=un(lo[j]);nodes.set(id,[o*g*1e-9,a*g*1e-9]);});}
        if(k===3){const w=fields(v);const id=w.find(([f])=>f===1)[1];
          const keys=list(w.find(([f])=>f===2)?.[1]??new Uint8Array()),vals=list(w.find(([f])=>f===3)?.[1]??new Uint8Array());
          let p=0;const refs=list(w.find(([f])=>f===8)[1]).map(x=>p+=un(x));
          ways.set(id,{refs,tags:Object.fromEntries(keys.map((k_,j)=>[strings[k_],strings[vals[j]]]))});}
      }}
  }
  return {kinds,nodes,ways};
}

/** A grid of n by n junctions, a way for each block of street as OpenStreetMap usually has them, so a half of the box
 *  holds about half the roads. Every other row is a primary road, so driving and walking differ. */
export function grid([lon,lat],n=10){
  const step=0.0005,nodes=[],ways=[];const id=(r,c)=>1+r*n+c;
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)nodes.push([id(r,c),lon+c*step,lat+r*step]);
  let w=1000;
  for(let r=0;r<n;r++)for(let c=0;c+1<n;c++)ways.push({id:w++,tags:[['highway',r%2?'primary':'footway']],refs:[id(r,c),id(r,c+1)]});
  for(let c=0;c<n;c++)for(let r=0;r+1<n;r++)ways.push({id:w++,tags:[['highway','residential']],refs:[id(r,c),id(r+1,c)]});
  const bounds=[lon-step/2,lat-step/2,lon+(n-1)*step+step/2,lat+(n-1)*step+step/2];
  const chunk=(a,k)=>Array.from({length:Math.ceil(a.length/k)},(_,i)=>a.slice(i*k,i*k+k));
  const file=pbf([...chunk(nodes,40).map(dense=>block(STRINGS,{dense})),...chunk(ways,60).map(w_=>block(STRINGS,{ways:w_}))]);
  return {file,bounds};
}
