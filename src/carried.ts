/** WHAT A STEP CARRIES, COUNTED (0.215). The practitioner, 2026-12-05: "for inspector panels can we make it show counts
 *  of what it carries? Example 1,000 points, 20 polygons, 200 rows, etc?" A step's output is counted by its shape, not
 *  by its widget, so every step is counted the same way: features by their geometry, a table by its rows and columns,
 *  a study area by its units and parts, a street network by its junctions and directed streets, a raster by its cells.
 *  A shape not known here is not counted, rather than counted wrongly. */

const n=(v:number)=>v.toLocaleString('en');
const counted=(v:number,one:string,many=one+'s')=>`${n(v)} ${v===1?one:many}`;
const list=(items:string[])=>items.length<3?items.join(' and '):`${items.slice(0,-1).join(', ')} and ${items.at(-1)}`;

const GEOMETRY:Record<string,'point'|'line'|'polygon'>={Point:'point',MultiPoint:'point',LineString:'line',MultiLineString:'line',
  Polygon:'polygon',MultiPolygon:'polygon'};

function features(list_:readonly {geometry?:{type?:string}|null}[]):string{
  const by={polygon:0,line:0,point:0,none:0,other:0};
  for(const f of list_){const t=f.geometry?.type;if(!t){by.none++;continue;}const k=GEOMETRY[t];if(k)by[k]++;else by.other++;}
  const parts=[by.polygon?counted(by.polygon,'polygon'):'',by.line?counted(by.line,'line'):'',by.point?counted(by.point,'point'):'',
    by.other?counted(by.other,'other geometry','other geometries'):'',by.none?counted(by.none,'record without a location','records without a location'):''].filter(Boolean);
  return parts.length?list(parts):'0 features';
}

export function carried(value:unknown):string|undefined{
  if(!value||typeof value!=='object')return undefined;
  const v=value as Record<string,unknown>;
  if(v.kind==='sequence-set'&&v.summary&&typeof v.summary==='object'){
    const s=v.summary as {sequenceCount?:number;lengthMin?:number;lengthMax?:number};
    const count=s.sequenceCount??0;
    const span=s.lengthMin&&s.lengthMax?(s.lengthMin===s.lengthMax?`${n(s.lengthMin)} bp`:`${n(s.lengthMin)}–${n(s.lengthMax)} bp`):'';
    return span?`${counted(count,'sequence')} (${span})`:counted(count,'sequence');
  }
  if(v.kind==='data-table'){const rows=typeof v.rowCount==='number'?v.rowCount:Array.isArray(v.rows)?v.rows.length:0;
    const keys=Array.isArray(v.keys)?v.keys as string[]:[],value=typeof v.valueField==='string'?v.valueField:'';
    const columns=keys.length+(value&&!keys.includes(value)?1:0);return `${counted(rows,'row')} in ${counted(columns,'column')}`;}
  if(v.kind==='study-area'&&v.boundary&&typeof v.boundary==='object'){
    const b=v.boundary as {type?:string;coordinates?:unknown[]};
    const parts=b.type==='MultiPolygon'?(b.coordinates?.length??0):1;
    const units=Array.isArray(v.units)?new Set((v.units as {id?:string;level?:number}[]).map(u=>`${u.level??0} ${u.id}`)).size:0;
    return units?`${counted(units,'unit')} in ${counted(parts,'part')}`:parts>1?`1 outline in ${counted(parts,'part')}`:'1 outline';}
  if(Array.isArray(v.nodes)&&Array.isArray(v.edges))return `${counted(v.nodes.length,'junction')} and ${counted(v.edges.length,'directed street')}`;
  if(v.metadata&&typeof v.metadata==='object'&&v.values&&ArrayBuffer.isView(v.values))
    return counted((v.values as unknown as ArrayLike<number>).length,'cell');
  if(Array.isArray(v.features))return features(v.features as {geometry?:{type?:string}|null}[]);
  if(Array.isArray(v.layers)){const all=(v.layers as {features?:unknown[]}[]).flatMap(l=>Array.isArray(l.features)?l.features:[]);
    return features(all as {geometry?:{type?:string}|null}[]);}
  if(Array.isArray(v.rows))return counted(v.rows.length,'row');
  return undefined;
}
