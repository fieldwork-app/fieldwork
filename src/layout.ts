import type {Workflow} from './types.js';

/** Positions for every node, laid out left to right in the order the work happens.
 *
 *  Written because exploding a micro-workflow drops its members in a row from the host's
 *  position, on top of whatever was to the right. That was left visible rather than guessed
 *  at ([92](../docs/experiments/92-micro-workflow-on-the-canvas.md)); this is the guess
 *  being made deliberately, as something a practitioner asks for rather than something that
 *  happens to their canvas without being asked.
 *
 *  A column is a depth: the longest path from any source. Longest rather than shortest, so
 *  a node never sits to the left of something feeding it — which is the one property a
 *  reader relies on when following a graph left to right.
 *
 *  An output, a step that feeds nothing, goes to the last column of its group (`columnOf`, 2026-12-12).
 *
 *  Rows within a column keep their existing top-to-bottom order, so a tidy does not
 *  reshuffle a canvas somebody has already arranged, unless another order crosses fewer
 *  connections: barycentre passes since 2026-12-12 (`fewerCrossings`). */

export const COLUMN_WIDTH=300;
export const ROW_HEIGHT=150;
export const ORIGIN={x:40,y:40};
/** Space between two nodes in a column. Rows are stacked by each node's MEASURED height plus this, because a node's
 *  height is its text: raised to a readable 14 px on 2026-11-07, nodes grew to 150–280px and a fixed 150px row laid
 *  them on top of each other. ROW_HEIGHT stays the step for a node whose height is not known (outside a browser). */
export const ROW_GAP=30;

/** Longest-path depth per node. Cycles cannot occur — `validateWorkflow` rejects them — but
 *  a guard is kept so a malformed graph laid out by hand cannot loop forever here. */
export function depths(workflow:Workflow):Map<string,number>{
  const incoming=new Map<string,string[]>();
  for(const node of workflow.nodes)incoming.set(node.id,[]);
  for(const edge of workflow.edges)incoming.get(edge.to)?.push(edge.from);
  const depth=new Map<string,number>();
  const visiting=new Set<string>();
  const of=(id:string):number=>{
    const known=depth.get(id);
    if(known!==undefined)return known;
    if(visiting.has(id))return 0;
    visiting.add(id);
    const sources=incoming.get(id)??[];
    const value=sources.length?Math.max(...sources.map(of))+1:0;
    visiting.delete(id);
    depth.set(id,value);
    return value;
  };
  for(const node of workflow.nodes)of(node.id);
  return depth;
}

/** The column of each node: its depth, and for an OUTPUT, a step that feeds nothing, the last column of the steps it is
 *  connected to (the practitioner, 2026-12-12: *"The canvas reading should generally go left to right from input to
 *  process then outputs"*). A separate group of steps keeps its own last column. */
export function columnOf(workflow:Workflow):Map<string,number>{
  const depth=depths(workflow);
  const group=new Map(workflow.nodes.map(n=>[n.id,n.id]));
  const root=(id:string):string=>{let r=id;while(group.get(r)!==r)r=group.get(r)!;group.set(id,r);return r;};
  for(const e of workflow.edges)if(group.has(e.from)&&group.has(e.to))group.set(root(e.from),root(e.to));
  const last=new Map<string,number>();
  for(const n of workflow.nodes){const g=root(n.id);last.set(g,Math.max(last.get(g)??0,depth.get(n.id)??0));}
  const feeds=new Set(workflow.edges.map(e=>e.from)),fed=new Set(workflow.edges.map(e=>e.to));
  for(const n of workflow.nodes)if(fed.has(n.id)&&!feeds.has(n.id))depth.set(n.id,last.get(root(n.id))!);
  return depth;
}

type Columns=Map<number,string[]>;
type Placed=Map<string,{x:number;y:number}>;

function place(columns:Columns,heights?:ReadonlyMap<string,number>):Placed{
  const positions:Placed=new Map();
  for(const [column,ids] of columns){
    let y=ORIGIN.y;
    for(const id of ids){
      positions.set(id,{x:ORIGIN.x+column*COLUMN_WIDTH,y});
      const h=heights?.get(id);
      // Rounded up to 10px, so a height re-measured at another zoom gives the same layout and a second Tidy is a no-op.
      y+=h?Math.ceil(h/10)*10+ROW_GAP:ROW_HEIGHT;
    }
  }
  return positions;
}

/** Connections that cross, each drawn straight between the middles of its two steps. */
export function crossings(workflow:Workflow,at:ReadonlyMap<string,{x:number;y:number}>,heights?:ReadonlyMap<string,number>):number{
  return crossingsAmong(workflow,at,workflow.edges.map((_,i)=>i),heights);
}

/** Crossings in which at least one of the connections numbered `of` takes part. Two wires whose spans across the
 *  columns do not overlap cannot cross, and are passed over before anything is computed. */
function crossingsAmong(workflow:Workflow,at:ReadonlyMap<string,{x:number;y:number}>,of:readonly number[],heights?:ReadonlyMap<string,number>):number{
  const mine=new Set(of);let n=0;
  const yOf=(id:string)=>at.get(id)!.y+(heights?.get(id)??ROW_HEIGHT)/2;
  for(const i of of){const e=workflow.edges[i]!;const p=at.get(e.from),q=at.get(e.to);if(!p||!q)continue;
    const x1=p.x,y1=yOf(e.from),x2=q.x,y2=yOf(e.to),lo=Math.min(x1,x2),hi=Math.max(x1,x2);
    for(let j=0;j<workflow.edges.length;j++){
      if(j===i||(mine.has(j)&&j<i))continue;
      const f=workflow.edges[j]!;const r=at.get(f.from),t=at.get(f.to);if(!r||!t)continue;
      if(Math.max(r.x,t.x)<=lo||Math.min(r.x,t.x)>=hi)continue;
      if(e.from===f.from||e.from===f.to||e.to===f.from||e.to===f.to)continue;
      const x3=r.x,y3=yOf(f.from),x4=t.x,y4=yOf(f.to);
      const d1=Math.sign((x2-x1)*(y3-y1)-(y2-y1)*(x3-x1)),d2=Math.sign((x2-x1)*(y4-y1)-(y2-y1)*(x4-x1));
      if(d1*d2>=0)continue;
      const d3=Math.sign((x4-x3)*(y1-y3)-(y4-y3)*(x1-x3)),d4=Math.sign((x4-x3)*(y2-y3)-(y4-y3)*(x2-x3));
      if(d3*d4<0)n++;
    }}
  return n;
}

/** FEWER CROSSINGS/** FEWER CROSSINGS (the practitioner, 2026-12-12: *"Yes to crossing reduction"*). The barycentre method of layered
 *  layout: each column, sweeping right then left, ordered by the mean height of the steps it connects to on the side
 *  swept from; the order with fewest crossings kept. Sweeps start again from the best until one gains nothing, so a
 *  second Tidy starts where the first ended and finds nothing more: it changes nothing. The arrangement already made is
 *  the first candidate and stands unless an order strictly crosses less. */
function fewerCrossings(workflow:Workflow,start:Columns,depth:ReadonlyMap<string,number>,heights?:ReadonlyMap<string,number>):Columns{
  const neighbours=new Map<string,string[]>();
  for(const e of workflow.edges){(neighbours.get(e.from)??neighbours.set(e.from,[]).get(e.from)!).push(e.to);
    (neighbours.get(e.to)??neighbours.set(e.to,[]).get(e.to)!).push(e.from);}
  const copy=(c:Columns):Columns=>new Map([...c].map(([k,v])=>[k,[...v]]));
  const keys=[...start.keys()].sort((a,b)=>a-b);
  let best=copy(start),fewest=crossings(workflow,place(best,heights),heights);
  if(fewest===0)return best;
  const sweep=(from:Columns,forward:boolean):Columns=>{
    const order=copy(from);
    for(const column of forward?keys:[...keys].reverse()){
      const at=place(order,heights);
      const ids=order.get(column)!;
      const mean=new Map(ids.map((id,i)=>{
        const near=(neighbours.get(id)??[]).filter(n=>forward?(depth.get(n)??0)<column:(depth.get(n)??0)>column);
        return [id,near.length?near.reduce((t,n)=>t+at.get(n)!.y,0)/near.length:at.get(id)!.y+i*1e-6];}));
      order.set(column,[...ids].sort((a,b)=>mean.get(a)!-mean.get(b)!||ids.indexOf(a)-ids.indexOf(b)));
    }
    return order;
  };
  // NEIGHBOURS SWAPPED where that crosses less (the transposition step of layered layout), after each sweep. Only the
  // wires of the two steps moved can change whether they cross, so only those are counted again.
  const touching=new Map<string,number[]>();
  workflow.edges.forEach((e,i)=>{for(const id of [e.from,e.to])(touching.get(id)??touching.set(id,[]).get(id)!).push(i);});
  const swaps=(from:Columns):[Columns,number]=>{
    const order=copy(from),at=place(order,heights);let n=crossings(workflow,at,heights);
    const local=(a:string,b:string)=>crossingsAmong(workflow,at,[...new Set([...(touching.get(a)??[]),...(touching.get(b)??[])])],heights);
    const restack=(column:number)=>{let y=ORIGIN.y;for(const id of order.get(column)!){at.get(id)!.y=y;const h=heights?.get(id);y+=h?Math.ceil(h/10)*10+ROW_GAP:ROW_HEIGHT;}};
    for(let improved=true;improved&&n>0;){improved=false;
      for(const column of keys){const ids=order.get(column)!;
        for(let i=0;i+1<ids.length&&n>0;i++){const a=ids[i]!,b=ids[i+1]!;
          if(!touching.has(a)&&!touching.has(b))continue;
          const before=local(a,b);[ids[i],ids[i+1]]=[b,a];restack(column);
          const after=local(a,b);
          if(after<before){n-=before-after;improved=true;}else{[ids[i],ids[i+1]]=[a,b];restack(column);}}}}
    return [order,n];
  };
  for(let gained=true;gained&&fewest>0;){
    gained=false;let order=best;
    for(let pass=0;pass<2&&fewest>0;pass++){
      const [swapped,n]=swaps(sweep(sweep(order,true),false));order=swapped;
      if(n<fewest){fewest=n;best=copy(order);gained=true;}
    }
  }
  return best;
}

export function tidyLayout(workflow:Workflow,heights?:ReadonlyMap<string,number>):Map<string,{x:number;y:number}>{
  const depth=columnOf(workflow);
  const columns:Columns=new Map();
  for(const node of [...workflow.nodes].sort((a,b)=>a.y-b.y||a.x-b.x)){
    const column=depth.get(node.id)??0;
    (columns.get(column)??columns.set(column,[]).get(column)!).push(node.id);
  }
  return place(fewerCrossings(workflow,columns,depth,heights),heights);
}

/** True when every node already sits where a tidy would put it, so the button can say
 *  nothing happened instead of appearing to do nothing. */
export const alreadyTidy=(workflow:Workflow,heights?:ReadonlyMap<string,number>):boolean=>{
  const positions=tidyLayout(workflow,heights);
  return workflow.nodes.every(node=>{
    const at=positions.get(node.id);
    // WITHIN A FEW PIXELS: heights are measured on screen, and a browser re-measuring at another zoom can differ by one
    // rounding step (WebKit, 2026-11-07). A canvas that close to its tidy layout is laid out.
    return !!at&&at.x===node.x&&Math.abs(at.y-node.y)<=12;
  });
};

/** A NODE'S BOX ON THE CANVAS, where it has not been drawn yet: the column's width less its gutter, and a row. */
export const DEFAULT_NODE_SIZE={width:COLUMN_WIDTH-40,height:ROW_HEIGHT};

/** WHERE A NEW NODE CAN GO WITHOUT COVERING ANOTHER (2026-11-28). Found 2026-11-27, writing the blank-port test: three
 *  widgets added from the library in a row landed on top of one another, because each was placed 80 px from the last by
 *  a count of the nodes, and a node is about 260 px wide and 150 to 280 px tall. This starts where the node would have
 *  gone, steps down its column, then across to the next, and takes the first place whose box, with a gap all round,
 *  touches no node's box. Sizes are measured where the canvas has drawn the node, and the default otherwise. */
export function freeSpot(nodes:readonly {id:string;x:number;y:number}[],want:{x:number;y:number},
    sizes:ReadonlyMap<string,{width:number;height:number}>=new Map(),size=DEFAULT_NODE_SIZE,
    /** The part of the canvas on screen: a free place inside it is taken first, so the new node is seen where it lands. */
    visible?:{x:number;y:number;width:number;height:number}|null):{x:number;y:number}{
  const boxes=nodes.map(n=>({x:n.x,y:n.y,...(sizes.get(n.id)??DEFAULT_NODE_SIZE)}));
  const gap=ROW_GAP;
  const clear=(x:number,y:number)=>boxes.every(b=>x+size.width+gap<=b.x||b.x+b.width+gap<=x||y+size.height+gap<=b.y||b.y+b.height+gap<=y);
  // ON SCREEN FIRST (2026-11-28): placed below everything, a node added to a full canvas landed out of sight, and the
  // practitioner would have added it without seeing it. AT THE CENTRE OF THE VIEW, and failing that the free place
  // nearest it (the practitioner, 2026-12-05: "I would prefer for it to go at the center of the canvas where I am
  // looking"): the view's top left put every new widget in the corner. A gap in from the edges.
  if(visible){
    const cx=visible.x+visible.width/2-size.width/2,cy=visible.y+visible.height/2-size.height/2;
    const stepX=(size.width+gap)/2,stepY=(size.height+gap)/2;
    const inside=(x:number,y:number)=>x>=visible.x+gap&&x+size.width<=visible.x+visible.width-gap
      &&y>=visible.y+gap&&y+size.height<=visible.y+visible.height-gap;
    const spots:{x:number;y:number;d:number}[]=[];
    const reachX=Math.ceil(visible.width/stepX),reachY=Math.ceil(visible.height/stepY);
    // The centre itself is tried even in a view too small to hold the node; the rest only where they fit inside.
    for(let i=-reachX;i<=reachX;i++)for(let j=-reachY;j<=reachY;j++){const x=cx+i*stepX,y=cy+j*stepY;
      if((i===0&&j===0)||inside(x,y))spots.push({x,y,d:Math.hypot(i*stepX,j*stepY)});}
    spots.sort((p,q)=>p.d-q.d);
    for(const {x,y} of spots)if(clear(x,y))return {x:Math.round(x),y:Math.round(y)};
  }
  // Down the column first, as far as twelve rows, then the next column over: a canvas is read left to right.
  for(let column=0;column<40;column++)
    for(let row=0;row<12;row++){
      const x=want.x+column*COLUMN_WIDTH,y=want.y+row*(size.height+gap);
      if(clear(x,y))return {x,y};
    }
  const right=Math.max(want.x,...boxes.map(b=>b.x+b.width+gap));
  return {x:right,y:want.y};
}
