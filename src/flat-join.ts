/** Moved from street-engine.ts (0.216) so the street engine's worker can join parts without the modules the page uses. */

/** One extract read with every node kept, as the engine hands it back: nodes as [OSM id, lon, lat], three numbers each,
 *  and edges as [from index, to index, length on the engine's sphere, driving seconds, metres at a posted speed, road
 *  class, seconds of those spent waiting at signals], `EDGE_STRIDE` numbers each. The last four since 0.229, for travel
 *  time (the engine's `export_edges`). */
export interface FlatGraph {nodes:Float64Array;edges:Float64Array}
/** Numbers per edge in a `FlatGraph`. */
export const EDGE_STRIDE=7;

/** SEVERAL EXTRACTS, ONE NETWORK (0.215). Each is read with every node kept, so OpenStreetMap's node ids are shared
 *  where the files overlap, which they do along a border: the DRC's extract holds roads up to 42 km into South Sudan.
 *  Read with chains collapsed instead, each file keeps the junctions its own roads make, and over Juba to Ituri the two
 *  shared 503 junctions and did not connect. A node in both is one junction; an edge in both is kept once.
 *
 *  Then the chains between junctions are collapsed, as the engine collapses one extract's: a node is on a chain where
 *  it has two neighbours and the street runs through it the same way both sides, both ways or one way on. A ring of
 *  chain nodes keeps one. Lengths are summed. Unlike the engine, nearby junctions are not merged.
 *
 *  ON THE NUMBERS, NOT ON OBJECTS: over Ituri and Central Equatoria the two files hold 1.4 million nodes and 2.9 million
 *  edges, and as objects with string keys the tab's heap reached 1,340 MB. Only the collapsed network becomes objects. */
/** `collapse:false` joins and stops there (0.216): parts of one extract, built with every node kept, that are joined to
 *  another extract afterwards keep the nodes the two share. */
/** `driving` (0.229): a node where the roads through it differ in class, in speed or in whether a speed is posted stays
 *  a junction, as the engine keeps it for driving, so each segment carries one speed rule. */
export function joinAndCollapse(parts:readonly FlatGraph[],{collapse=true,driving=false}:{collapse?:boolean;driving?:boolean}={}):FlatGraph&{junctions:number}{
  // Every node once, by OSM id.
  const index=new Map<number,number>();const lon:number[]=[],lat:number[]=[],ids:number[]=[];
  const local:Int32Array[]=parts.map(p=>{const m=new Int32Array(p.nodes.length/3);
    for(let i=0,j=0;i<p.nodes.length;i+=3,j++){const id=p.nodes[i]!;let k=index.get(id);
      if(k===undefined){k=ids.length;index.set(id,k);ids.push(id);lon.push(p.nodes[i+1]!);lat.push(p.nodes[i+2]!);}m[j]=k;}
    return m;});
  const n=ids.length;
  // Every edge once, by its ends and its length to the decimetre.
  const seen=new Map<number,number[]>();const from:number[]=[],to:number[]=[],len:number[]=[],sec:number[]=[],posted:number[]=[],cls:number[]=[],wait:number[]=[];
  parts.forEach((p,pi)=>{const m=local[pi]!;
    for(let i=0;i<p.edges.length;i+=EDGE_STRIDE){const a=m[p.edges[i]!]!,b=m[p.edges[i+1]!]!,l=p.edges[i+2]!;
      const key=a*n+b,tenth=Math.round(l*10),had=seen.get(key);
      if(had?.includes(tenth))continue;if(had)had.push(tenth);else seen.set(key,[tenth]);
      from.push(a);to.push(b);len.push(l);sec.push(p.edges[i+3]!);posted.push(p.edges[i+4]!);cls.push(p.edges[i+5]!);wait.push(p.edges[i+6]!);}});
  seen.clear();
  const m=from.length;
  // Out and in, as offsets into edge lists.
  const csr=(key:number[])=>{const start=new Int32Array(n+1);for(const k of key)start[k+1]!++;for(let i=0;i<n;i++)start[i+1]!+=start[i]!;
    const at=start.slice(0,n),list=new Int32Array(m);for(let e=0;e<m;e++)list[at[key[e]!]!++]=e;return {start,list};};
  const out=csr(from),into=csr(to);
  const onChain=new Uint8Array(n);
  for(let v=0;collapse&&v<n;v++){
    const os=out.start[v]!,oe=out.start[v+1]!,is=into.start[v]!,ie=into.start[v+1]!,no=oe-os,ni=ie-is;
    if(!((no===2&&ni===2)||(no===1&&ni===1)))continue;
    let self=false;const near:number[]=[];
    for(let k=os;k<oe;k++){const w=to[out.list[k]!]!;if(w===v)self=true;if(!near.includes(w))near.push(w);}
    for(let k=is;k<ie;k++){const w=from[into.list[k]!]!;if(w===v)self=true;if(!near.includes(w))near.push(w);}
    if(self||near.length!==2)continue;
    if(driving){
      const rule=(e:number)=>`${cls[e]} ${posted[e]!>0} ${len[e]!>0?Math.round((sec[e]!-wait[e]!)/len[e]!*1e9):0}`;
      const first=rule(out.list[os]!);let differs=false;
      for(let k=os;k<oe&&!differs;k++)differs=rule(out.list[k]!)!==first;
      for(let k=is;k<ie&&!differs;k++)differs=rule(into.list[k]!)!==first;
      if(differs)continue;
    }
    if(no===1){onChain[v]=to[out.list[os]!]!!==from[into.list[is]!]!?1:0;continue;}
    const outs=[to[out.list[os]!]!,to[out.list[os+1]!]!],ins=[from[into.list[is]!]!,from[into.list[is+1]!]!];
    onChain[v]=near.every(w=>outs.includes(w)&&ins.includes(w))?1:0;
  }
  const kept=new Uint8Array(n);for(let v=0;v<n;v++)kept[v]=onChain[v]?0:1;
  // A chain's seconds, posted metres and waits are summed as its length is; its class is its first edge's, as the engine's.
  const walked=new Uint8Array(m),ef:number[]=[],et:number[]=[],el:number[]=[],es:number[]=[],ep:number[]=[],ec:number[]=[],ew:number[]=[];
  const walk=(s:number)=>{
    for(let k=out.start[s]!;k<out.start[s+1]!;k++){const first=out.list[k]!;if(walked[first])continue;walked[first]=1;
      let prev=s,at=to[first]!,l=len[first]!,t=sec[first]!,pm=posted[first]!,w=wait[first]!;
      while(!kept[at]){let next=-1;
        for(let q=out.start[at]!;q<out.start[at+1]!;q++){const e=out.list[q]!;if(to[e]!==prev){next=e;break;}}
        if(next<0)next=out.list[out.start[at]!]!;
        walked[next]=1;l+=len[next]!;t+=sec[next]!;pm+=posted[next]!;w+=wait[next]!;prev=at;at=to[next]!;}
      ef.push(s);et.push(at);el.push(l);es.push(t);ep.push(pm);ec.push(cls[first]!);ew.push(w);}};
  for(let v=0;v<n;v++)if(kept[v])walk(v);
  for(let v=0;v<n;v++)if(!kept[v]){let open=false;for(let k=out.start[v]!;k<out.start[v+1]!;k++)if(!walked[out.list[k]!])open=true;
    if(open){kept[v]=1;walk(v);}}
  // Renumbered, the kept nodes only.
  const renum=new Int32Array(n).fill(-1);let c=0;for(let v=0;v<n;v++)if(kept[v])renum[v]=c++;
  const nodes=new Float64Array(c*3);for(let v=0;v<n;v++)if(kept[v]){const r=renum[v]!*3;nodes[r]=ids[v]!;nodes[r+1]=lon[v]!;nodes[r+2]=lat[v]!;}
  const edges=new Float64Array(ef.length*EDGE_STRIDE);
  for(let e=0;e<ef.length;e++){const o=e*EDGE_STRIDE;
    edges[o]=renum[ef[e]!]!;edges[o+1]=renum[et[e]!]!;edges[o+2]=el[e]!;edges[o+3]=es[e]!;edges[o+4]=ep[e]!;edges[o+5]=ec[e]!;edges[o+6]=ew[e]!;}
  return {nodes,edges,junctions:c};
}
