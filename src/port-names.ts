import type {NodeType} from './types.js';

/** A PORT'S NAME, the same on the canvas and in the Inspector (2026-11-12, the practitioner: "Chart ports need to be
 *  standardized": the node read Series, Records, Catchment polygons and the Inspector Case series, Table, Polygon summaries). */
export const PORT_NAMES:Partial<Record<NodeType,Record<string,string>>>={
  chart_output:{records:'Table',polygons:'Polygon summaries'},
  // 2026-11-13, the practitioner: "the port for that widget needs to be standardized" -- the Inspector read Points to read
  // at and Raster to read where the node read Points and Raster.
  sample_raster:{points:'Points',areas:'Areas',area:'Study area',raster:'Raster',files:'Satellite files',read:'Raster',at:'Read at'},
  join_table_to_area:{records:'Table',parts:'Study area or polygon layer',area:'Study area',polygons:'Polygon layer'},
  // 2026-11-23: the step took one points port and now buffers points, lines or polygons, so the canvas shows one.
  buffer_point:{around:'Points, lines or polygons',points:'Points',lines:'Lines',polygons:'Polygon layer'},
  // 2026-11-24: two of its three ports take points, so each says which end of the walk it is (experiment 231).
  travel_over_ground:{friction:'Friction surface',origins:'Start from',places:'Places'},
  // Experiment 259 (Genomic Epidemiology Phase B): sequences or reference-projected mutation calls.
  call_mutations:{sequences:'Sequences'},
  genetic_distance:{from:'Sequences or mutation calls',sequences:'Aligned sequences',calls:'Mutation calls'},
  // TODO item 41, 2026-12-20: the donut kept within a study area or a polygon layer, and out of water.
  donut_geomask:{points:'Points',within:'Keep within',area:'Study area',polygons:'Polygon layer',water:'Keep out of water'},
};
/** PORTS SHOWN AS ONE (2026-11-13, the practitioner: "Raster still shows multiple input ports"). Sample a raster reads one
 *  raster or set of satellite files at one kind of place, so the canvas and the Inspector show two: what it reads, and
 *  where. Each takes whichever kind is connected and is named for it; the five ports underneath are unchanged, so saved
 *  workflows, receipts and port contracts are as they were. */
export const PORT_GROUPS:Partial<Record<NodeType,Record<string,readonly string[]>>>={
  sample_raster:{read:['raster','files'],at:['points','areas','area']},
  // 2026-11-20, the practitioner: "The join a table to study area widget input port does not automatically detect the
  // output port connecting to it." Its three dots took one kind each, unnamed; a drop on the wrong one was refused.
  join_table_to_area:{records:['records'],parts:['area','polygons']},
  buffer_point:{around:['points','lines','polygons']},
  genetic_distance:{from:['sequences','calls']},
  donut_geomask:{points:['points'],within:['area','polygons'],water:['water']},
};
/** A DROP ON THE WRONG ONE OF A NODE'S GROUPS is bound to the group that takes it, where exactly one does: a table dropped
 *  on Join's "Study area or polygon layer" goes to its Table. */
export function groupFor(type:NodeType,dropped:string,accepts:(port:string)=>boolean):string|undefined{
  const groups=PORT_GROUPS[type];if(!groups)return undefined;
  if(groups[dropped]?.some(accepts))return dropped;
  const taking=Object.entries(groups).filter(([,ports])=>ports.some(accepts)).map(([g])=>g);
  return taking.length===1?taking[0]:undefined;
}
/** The group a port is shown in, or the port itself. */
export const shownPort=(type:NodeType,port:string):string=>
  Object.entries(PORT_GROUPS[type]??{}).find(([,ports])=>ports.includes(port))?.[0]??port;
/** A WIDGET'S INPUTS IN A FEW ROWS, HOWEVER MANY AND OF HOWEVER MANY KINDS (0.228, 2026-12-12). The practitioner: *"We
 *  should not end up with grotesque canvases with overgrown output widgets"*, then *"the more inputs there are of any type
 *  the more aggregated they are so the number of inputs as shown on the UI remains small regardless of numbers and
 *  types."* PORT_ROW_BUDGET rows of inputs at most, the most a widget with fixed inputs has (Sample satellite's four), so
 *  no widget is taller for what it takes than those already are. Aggregated in steps, each only when the last will not fit:
 *   1. up to the budget's connections, a row each, as before;
 *   2. more, a row per kind (`polygons`, `polygons_2` … are one; `area`, `area2` one), handle `group:<kind>`, a kind of one
 *      keeping its own handle;
 *   3. more kinds than the budget, the first kinds to arrive keep their rows and the rest share one, `group:more`.
 *  A display, not a limit: every connection is kept and drawn to its row, and a drop on a `group:` row adds an input as the
 *  blank port does. Returns, for each connected port, the handle of the row it is drawn to. */
export const GROUP_HANDLE='group:';
export const MORE_HANDLE=`${GROUP_HANDLE}more`;
export const PORT_ROW_BUDGET=4;
export function portRows(type:NodeType,connected:readonly string[],budget=PORT_ROW_BUDGET):Map<string,string>{
  const own=(port:string)=>shownPort(type,port);
  if(connected.length<=budget)return new Map(connected.map(port=>[port,own(port)]));
  const kindOf=(port:string)=>shownPort(type,portBase(port));
  const ports=new Map<string,string[]>();
  for(const port of connected){const kind=kindOf(port);ports.set(kind,[...(ports.get(kind)??[]),port]);}
  const kinds=[...ports.keys()],kept=new Set(kinds.length<=budget?kinds:kinds.slice(0,budget-1));
  const handleOf=(port:string)=>{const kind=kindOf(port);
    if(!kept.has(kind))return MORE_HANDLE;
    return ports.get(kind)!.length>1?`${GROUP_HANDLE}${kind}`:own(port);};
  return new Map(connected.map(port=>[port,handleOf(port)]));
}
/** A PORT'S ROLE, where a step takes two inputs of one kind for different jobs, shown before the source's name on the
 *  canvas ("From Cases", "To Health facilities") and offered by name when a drop fits more than one (experiment 116, 2026-
 *  10-15: bind when one port fits, ask when more than one does). Ports of one kind with one job (Append rows' tables,
 *  Deduplicate's point layers, a Map's point layers) have no role: they fill in order. */
export const PORT_ROLES:Partial<Record<NodeType,Record<string,string>>>={
  measure_distance:{points:'From',candidates:'To'},
  relate_table:{records:'Main',related:'Related'},
  travel_over_ground:{origins:'From',places:'To'},
  map_output:{context:'Context'},
};
/** The port a numbered one belongs to: points_2 and points are one kind of slot; area2 and area too. */
export const portBase=(port:string):string=>port.replace(/_?\d+$/,'');
