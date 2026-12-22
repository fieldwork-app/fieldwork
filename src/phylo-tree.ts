/** Genomic Epidemiology Phase B — Spike 5: Phylogenetic tree import (Newick & Nextstrain Auspice v2 JSON),
 *  root-to-tip DataTable handoff (for Regression / Chart / Relate), and lean native publication-grade SVG phylogram.
 *
 *  Design goals tested by this spike:
 *  1. Pure TypeScript, zero external dependencies, worker-safe (no DOM, no Gosling.js/PixiJS/WebGL).
 *  2. Honest scientific guards: distinguishes rooted vs unrooted (root trifurcation), cladogram vs phylogram
 *     (missing branch lengths), negative branch lengths, duplicate tip names, and undeclared branch-length units.
 *  3. Emits `phyloTipTable()` as a standard Fieldwork `DataTable` so `Relate a column`, `Regression` (molecular
 *     clock root-to-tip slope), `Chart`, and `Map` work immediately on imported trees.
 *  4. Renders crisp, WCAG-accessible, Experiment-256-compliant vector SVG (>= 14 px typography, Okabe-Ito
 *     color-blind-safe palette, grey for missing categories, explicit scale bar + unit, automatic label density
 *     guard for large trees like 1,610 Ebola genomes).
 */
import type {DataTable} from './data-table.js';
import {escapeHtml as esc} from './html-escape.js';

export type TreeFormat='newick'|'auspice-v2';
export type BranchUnit='substitutions/site'|'mutations'|'years'|'unknown';

export interface PhyloNode {
  index:number;
  parent:number|null;
  children:number[];
  name:string;
  branchLength:number|null;
  rootDistance:number|null;
  depth:number;
  isTip:boolean;
  support:number|null;
  attrs:Record<string,string|number>;
}

export interface PhyloTreeSummary {
  tipCount:number;
  internalNodeCount:number;
  totalNodes:number;
  rooted:boolean;
  hasBranchLengths:boolean;
  missingBranchLengthCount:number;
  hasNegativeBranchLengths:boolean;
  maxRootDistance:number|null;
  attrKeys:string[];
}

export interface PhyloTree {
  kind:'phylo-tree';
  format:TreeFormat;
  branchUnit:BranchUnit;
  title?:string;
  nodes:PhyloNode[];
  rootIndex:number;
  summary:PhyloTreeSummary;
}

export class PhyloParseError extends Error {
  readonly code:
    |'empty-input'|'syntax-error'|'missing-semicolon'|'invalid-branch-length'
    |'negative-branch-length'|'duplicate-tip'|'empty-tip-name'|'no-branch-lengths'|'unrooted-tree';
  constructor(code:PhyloParseError['code'],message:string){
    super(message);
    this.name='PhyloParseError';
    this.code=code;
  }
}

export interface ParseTreeOptions {
  branchUnit?:BranchUnit;
  title?:string;
  /** Allow negative branch lengths (default false: refuses them to protect root-to-tip & layout fidelity). */
  allowNegativeBranches?:boolean;
}

/** Strip NHX/BEAST square-bracket comments `[...]` outside single-quoted labels before tokenizing Newick. */
function stripNewickComments(text:string):string{
  let out='',inQuote=false,depth=0;
  for(let i=0;i<text.length;i++){
    const ch=text[i]!;
    if(ch==="'"&&depth===0){
      inQuote=!inQuote;
      out+=ch;
      continue;
    }
    if(!inQuote){
      if(ch==='['){depth++;continue;}
      if(ch===']'){
        if(depth===0)throw new PhyloParseError('syntax-error',`Unexpected "]" at character ${i+1}.`);
        depth--;
        continue;
      }
    }
    if(depth===0)out+=ch;
  }
  if(inQuote)throw new PhyloParseError('syntax-error','Unterminated single-quoted label in Newick tree.');
  if(depth>0)throw new PhyloParseError('syntax-error','Unterminated "[...]" comment in Newick tree.');
  return out;
}

/** Parse a Newick string (standard bifurcating or multifurcating tree ending with ';'). */
export function parseNewick(rawText:string,opts:ParseTreeOptions={}):PhyloTree{
  if(typeof rawText!=='string'||rawText.trim().length===0)
    throw new PhyloParseError('empty-input','Newick input is empty.');
  const text=stripNewickComments(rawText).trim();
  if(!text.endsWith(';'))
    throw new PhyloParseError('missing-semicolon','Newick tree must end with a semicolon ";".');

  const body=text.slice(0,-1).trim();
  if(body.length===0)
    throw new PhyloParseError('empty-input','Newick tree has no tips or branches before ";".');

  const nodes:PhyloNode[]=[];
  const makeNode=(parent:number|null):PhyloNode=>{
    const node:PhyloNode={
      index:nodes.length,parent,children:[],name:'',branchLength:null,rootDistance:null,
      depth:parent===null?0:nodes[parent]!.depth+1,isTip:true,support:null,attrs:{},
    };
    nodes.push(node);
    if(parent!==null){
      nodes[parent]!.children.push(node.index);
      nodes[parent]!.isTip=false;
    }
    return node;
  };

  let pos=0;
  const skipWs=()=>{while(pos<body.length&&/\s/.test(body[pos]!))pos++;};

  const readLabel=():string=>{
    skipWs();
    if(pos>=body.length)return '';
    if(body[pos]==="'"){
      pos++;
      let s='';
      while(pos<body.length){
        if(body[pos]==="'"){
          if(body[pos+1]==="'"){s+="'";pos+=2;continue;}
          pos++;
          return s;
        }
        s+=body[pos++]!;
      }
      throw new PhyloParseError('syntax-error','Unterminated single-quoted label.');
    }
    const start=pos;
    while(pos<body.length&&!'(),:;'.includes(body[pos]!))pos++;
    return body.slice(start,pos).trim().replace(/_/g,' ');
  };

  const readBranchLength=():number|null=>{
    skipWs();
    if(body[pos]!==':')return null;
    pos++;
    skipWs();
    const start=pos;
    while(pos<body.length&&!'(),;'.includes(body[pos]!))pos++;
    const raw=body.slice(start,pos).trim();
    const val=Number(raw);
    if(raw===''||!Number.isFinite(val))
      throw new PhyloParseError('invalid-branch-length',`Invalid branch length "${raw}" near character ${start+1}.`);
    if(val<0&&!opts.allowNegativeBranches)
      throw new PhyloParseError('negative-branch-length',`Negative branch length (${val}) near character ${start+1}; negative branches distort root-to-tip distances.`);
    return val;
  };

  const parseSubtree=(parent:number|null):PhyloNode=>{
    skipWs();
    const node=makeNode(parent);
    if(body[pos]==='('){
      pos++;
      while(true){
        parseSubtree(node.index);
        skipWs();
        if(body[pos]===','){pos++;continue;}
        if(body[pos]===')'){pos++;break;}
        throw new PhyloParseError('syntax-error',`Expected "," or ")" at character ${pos+1}.`);
      }
    }
    const label=readLabel();
    const bl=readBranchLength();
    node.branchLength=bl;
    if(node.isTip){
      node.name=label;
    }else if(label!==''){
      const num=Number(label);
      if(Number.isFinite(num))node.support=num;
      else node.name=label;
    }
    return node;
  };

  const root=parseSubtree(null);
  skipWs();
  if(pos!==body.length)
    throw new PhyloParseError('syntax-error',`Unexpected trailing text "${body.slice(pos,pos+20)}" before ";".`);

  return finalizeTree(nodes,root.index,'newick',opts.branchUnit??'unknown',opts.title);
}

interface AuspiceNodeJson {
  name?:string;
  children?:AuspiceNodeJson[];
  branch_attrs?:{mutations?:Record<string,string[]>};
  node_attrs?:Record<string,unknown>;
}

/** Parse a Nextstrain Auspice v2 JSON object (or JSON text). Extracts `div` branch lengths and scalar `node_attrs`. */
export function parseAuspiceJson(input:string|Record<string,unknown>,opts:ParseTreeOptions={}):PhyloTree{
  let doc:Record<string,unknown>;
  if(typeof input==='string'){
    if(input.trim().length===0)throw new PhyloParseError('empty-input','Auspice JSON input is empty.');
    try{doc=JSON.parse(input) as Record<string,unknown>;}
    catch(e){throw new PhyloParseError('syntax-error',`Invalid JSON: ${(e as Error).message}`);}
  }else{
    doc=input;
  }
  const rootJson=doc?.tree as AuspiceNodeJson|undefined;
  if(!rootJson||typeof rootJson!=='object')
    throw new PhyloParseError('syntax-error','Auspice JSON must contain a top-level "tree" object.');

  const nodes:PhyloNode[]=[];
  const valueOf=(v:unknown):string|number|undefined=>{
    if(typeof v==='string'||typeof v==='number')return v;
    if(v&&typeof v==='object'&&'value' in v){
      const inner=(v as {value:unknown}).value;
      if(typeof inner==='string'||typeof inner==='number')return inner;
    }
    return undefined;
  };

  const walk=(raw:AuspiceNodeJson,parent:number|null,parentDiv:number|null):PhyloNode=>{
    const attrs:Record<string,string|number>={};
    for(const [k,v] of Object.entries(raw.node_attrs??{})){
      const s=valueOf(v);
      if(s!==undefined)attrs[k]=s;
    }
    const divVal=typeof attrs.div==='number'?attrs.div:null;
    let branchLength:number|null=null;
    if(parent===null){
      branchLength=0;
    }else if(divVal!==null&&parentDiv!==null){
      branchLength=divVal-parentDiv;
      if(branchLength<-1e-12&&!opts.allowNegativeBranches)
        throw new PhyloParseError('negative-branch-length',`Branch "${raw.name??''}" has negative Auspice divergence step (${branchLength}).`);
      if(branchLength<0)branchLength=0;
    }
    const node:PhyloNode={
      index:nodes.length,parent,children:[],name:String(raw.name??'').trim(),branchLength,
      rootDistance:divVal,depth:parent===null?0:nodes[parent]!.depth+1,
      isTip:!Array.isArray(raw.children)||raw.children.length===0,
      support:typeof attrs.confidence==='number'?attrs.confidence:null,
      attrs,
    };
    nodes.push(node);
    if(parent!==null)nodes[parent]!.children.push(node.index);
    for(const child of raw.children??[])walk(child,node.index,divVal);
    return node;
  };

  const root=walk(rootJson,null,null);
  const meta=doc.meta as {title?:string}|undefined;
  const unit=opts.branchUnit??(nodes.some(n=>typeof n.attrs.div==='number')?'substitutions/site':'unknown');
  return finalizeTree(nodes,root.index,'auspice-v2',unit,opts.title??meta?.title);
}

function finalizeTree(nodes:PhyloNode[],rootIndex:number,format:TreeFormat,branchUnit:BranchUnit,title?:string):PhyloTree{
  const seenTips=new Set<string>();
  const duplicates:string[]=[];
  const attrKeySet=new Set<string>();
  let tipCount=0,internalNodeCount=0,missingBranchLengthCount=0,hasNegativeBranchLengths=false;

  // Pre-order root-to-tip accumulation (parent always precedes child in `nodes`)
  let hasAnyBranchLength=false;
  for(const n of nodes){
    for(const k of Object.keys(n.attrs))attrKeySet.add(k);
    if(n.isTip){
      tipCount++;
      if(n.name===''){
        throw new PhyloParseError('empty-tip-name',`Tip #${n.index} has no name; every tip must be named to link metadata.`);
      }
      if(seenTips.has(n.name))duplicates.push(n.name);
      else seenTips.add(n.name);
    }else{
      internalNodeCount++;
    }
    if(n.index===rootIndex){
      n.rootDistance=n.rootDistance??0;
    }else{
      if(n.branchLength===null){
        missingBranchLengthCount++;
      }else{
        hasAnyBranchLength=true;
        if(n.branchLength<0)hasNegativeBranchLengths=true;
        const pDist=nodes[n.parent!]!.rootDistance;
        if(pDist!==null&&n.rootDistance===null)n.rootDistance=pDist+n.branchLength;
      }
    }
  }
  if(duplicates.length>0){
    const shown=[...new Set(duplicates)].slice(0,5).join(', ');
    throw new PhyloParseError('duplicate-tip',`Duplicate tip name(s) in tree: ${shown}. Tip names must be unique to link line-list metadata.`);
  }

  const hasBranchLengths=hasAnyBranchLength&&missingBranchLengthCount===0;
  let maxRootDistance:number|null=null;
  if(hasBranchLengths){
    maxRootDistance=0;
    for(const n of nodes)if(n.isTip&&n.rootDistance!==null&&n.rootDistance>maxRootDistance)maxRootDistance=n.rootDistance;
  }
  const rootChildren=nodes[rootIndex]!.children.length;
  // A trifurcation (3+ children) at the root is the standard Newick representation of an unrooted tree.
  const rooted=rootChildren<=2;

  return {
    kind:'phylo-tree',
    format,
    branchUnit,
    ...(title?{title}:{}),
    nodes,
    rootIndex,
    summary:{
      tipCount,
      internalNodeCount,
      totalNodes:nodes.length,
      rooted,
      hasBranchLengths,
      missingBranchLengthCount,
      hasNegativeBranchLengths,
      maxRootDistance,
      attrKeys:[...attrKeySet].sort(),
    },
  };
}

/** Emit a tip-level Fieldwork DataTable (1 row per tip) carrying root-to-tip distance and Auspice attributes.
 *  Plugs directly into `Relate a column` (to join collection dates/districts) and `Regression` (molecular clock). */
/** THE COLUMNS EVERY TIP TABLE HAS, AND THE VALUE BESIDE THEM. Named here because a step downstream is configured
 *  before the first run, from what this step says it will give: the canvas offered `tip`, `branch_length`, `depth`
 *  and `support`, none of which this table has, so a Relate, a Chart or a Regression bound columns that never
 *  arrived (PR #60 review, 2026-12-16). A tree with attributes adds its own columns after these. */
export const TIP_TABLE_KEYS=['tip_id','depth','parent_support'] as const;
export const TIP_TABLE_VALUE='root_to_tip';
export function phyloTipTable(tree:PhyloTree,opts:{requireRooted?:boolean}={}){
  if(!tree.summary.hasBranchLengths)
    throw new PhyloParseError('no-branch-lengths','This tree is a cladogram without branch lengths, so root-to-tip distances cannot be computed.');
  if(opts.requireRooted&&!tree.summary.rooted)
    throw new PhyloParseError('unrooted-tree','This tree has a multifurcating root (unrooted); root it before computing root-to-tip regression.');

  const extraKeys=tree.summary.attrKeys.filter(k=>k!=='div'&&k!=='confidence');
  const keys=[...TIP_TABLE_KEYS,...extraKeys];
  const numericKeys:Record<string,string>={depth:'steps',parent_support:'support'};
  for(const k of extraKeys){
    if(tree.nodes.some(n=>n.isTip&&typeof n.attrs[k]==='number'))numericKeys[k]=k==='num_date'?'year':'value';
  }

  const rows=tree.nodes.filter(n=>n.isTip).map(tip=>{
    const parentSup=tip.parent!==null?tree.nodes[tip.parent]!.support:null;
    const key:Record<string,string>={
      tip_id:tip.name,
      depth:String(tip.depth),
      parent_support:parentSup===null?'':String(parentSup),
    };
    for(const k of extraKeys)key[k]=tip.attrs[k]===undefined?'':String(tip.attrs[k]);
    return {key,value:tip.rootDistance===null?null:Math.round(tip.rootDistance*1e8)/1e8};
  });

  const table:DataTable={
    kind:'data-table',
    keys,
    valueField:'root_to_tip',
    ...(tree.branchUnit!=='unknown'?{unit:tree.branchUnit}:{}),
    record:{one:'tip',many:'tips'},
    primaryKey:['tip_id'],
    numericKeys,
    rows,
    rowCount:rows.length,
    missingValueCount:rows.filter(r=>r.value===null).length,
  };
  return table;
}

/** Okabe-Ito Color Universal Design palette (same family Fieldwork Chart/Map uses) + quiet grey for unrecorded. */
const OKABE_ITO=['#0072B2','#D55E00','#009E73','#CC79A7','#E69F00','#56B4E9'];
const UNRECORDED_COLOR='#8a9290';

export interface PhyloSvgOptions {
  width?:number;
  title?:string;
  /** Optional map from tip_id -> category label (e.g., country, clade, DRM status) for Okabe-Ito tip coloring. */
  tipGroups?:Record<string,string>;
  /** Name of the grouping variable shown in the legend (e.g., "Country", "NNRTI resistance"). */
  groupTitle?:string;
  /** Ladderize subtrees by tip count (default 'descending', largest clades toward the bottom like FigTree/Nextstrain). */
  ladderize?:'descending'|'ascending'|'none';
  /** Maximum tip count at which individual tip labels are drawn at 14 px (above this, draws clean tip markers + legend). */
  maxLabeledTips?:number;
  /** Optional source attribution line for the figure footer. */
  source?:string;
  /** THE DISTANCE BETWEEN ROWS, in px, where it is fixed (0.236 item 2): the whole tree at a size its rows can be told
   *  apart at. Unset, a tree shares 560 px among its rows, as before. */
  rowPx?:number;
  /** CLADES DRAWN AS ONE ROW EACH, by node index: a wedge from the clade's root to its furthest tip, divided by the
   *  tips' groups in proportion. */
  collapsed?:ReadonlySet<number>;
  /** An axis along the top and the bottom in the tree's branch unit, in place of the scale bar. */
  axis?:boolean;
  /** Every internal node and every wedge carries `data-clade`, so a page can collapse or open it when pressed. */
  pressable?:boolean;
}

/** EACH TIP'S VALUE OF ONE TRAIT, for colouring by it: empty where no tip has it. */
export function tipGroupsBy(tree:PhyloTree,colorBy:string|undefined):Record<string,string>{
  const groups:Record<string,string>={},key=colorBy?.trim();
  if(key)for(const n of tree.nodes)if(n.isTip&&n.attrs[key]!==undefined)groups[n.name]=String(n.attrs[key]);
  return groups;
}
/** A TREE TOO DENSE TO READ, SUMMARISED IN AT MOST `maxRows` ROWS (the practitioner, 2026-12-21, "Yes to 1 and 3", on
 *  the Makona tree drawn 0.45 px a tip in the gallery). Every clade of at most `t` tips that is not inside a larger
 *  such clade becomes one row, for the least `t` that brings the rows within `maxRows`; a tip alone is a row of its own.
 *  Nothing is collapsed where the tips already fit. */
export function summaryCollapse(tree:PhyloTree,maxRows:number):Set<number>{
  if(tree.summary.tipCount<=maxRows)return new Set();
  const sub=subtreeTips(tree);
  const rowsAt=(t:number)=>{const out:number[]=[];
    const walk=(i:number)=>{if(sub[i]!<=t){out.push(i);return;}for(const c of tree.nodes[i]!.children)walk(c);};
    walk(tree.rootIndex);return out;};
  let lo=1,hi=tree.summary.tipCount;
  while(lo<hi){const mid=(lo+hi)>>1;if(rowsAt(mid).length<=maxRows)hi=mid;else lo=mid+1;}
  return new Set(rowsAt(lo).filter(i=>!tree.nodes[i]!.isTip));
}
function subtreeTips(tree:PhyloTree):Int32Array{
  const sub=new Int32Array(tree.nodes.length);
  const walk=(i:number):number=>{const n=tree.nodes[i]!;if(n.isTip)return sub[i]=1;let t=0;for(const c of n.children)t+=walk(c);return sub[i]=t;};
  walk(tree.rootIndex);return sub;
}

/** THE ROOT'S DATE, in decimal years, where the tips are dated: the median over dated tips of date less distance.
 *  ONLY WHERE THE TIPS AGREE: a tree declared in years whose branch lengths are really divergence gives each tip a
 *  different root date, and the calendar would then be a claim the tree does not make. The middle nine tenths of the
 *  tips must put the root within a month of one another; the Makona tree's 1,610 put it within five hours. */
function calendarRoot(tree:PhyloTree):number|null{
  const at:number[]=[];
  for(const n of tree.nodes)if(n.isTip&&typeof n.attrs.num_date==='number'&&n.rootDistance!==null)at.push(n.attrs.num_date-n.rootDistance);
  if(!at.length)return null;
  at.sort((a,b)=>a-b);
  const low=at[Math.floor(at.length*0.05)]!,high=at[Math.min(at.length-1,Math.ceil(at.length*0.95)-1)]!;
  if(high-low>1/12)return null;
  return at[at.length>>1]!;
}
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/** A decimal year as the axis shows it: the year where the ticks are a year or more apart, else month and year. */
function calendarLabel(year:number,step:number):string{
  const y=Math.floor(year+1e-9),m=Math.min(11,Math.round((year-y)*12));
  return step>=1?String(Math.round(year)):`${MONTHS[m]} ${y}`;
}
function niceScaleStep(maxVal:number):number{
  if(maxVal<=0)return 1;
  const raw=maxVal/4;
  const pow=Math.pow(10,Math.floor(Math.log10(raw)));
  const norm=raw/pow;
  const nice=norm<=1?1:norm<=2?2:norm<=5?5:10;
  return nice*pow;
}

/** Render a publication-grade rectangular phylogram/cladogram SVG (Experiment 256: >= 14 px text, WCAG contrast,
 *  Okabe-Ito palette, explicit scale bar & unit, and epistemic disclaimer footer). */
export function phyloTreeSvg(tree:PhyloTree,opts:PhyloSvgOptions={}):string{
  const width=opts.width??760;
  const ladderize=opts.ladderize??'descending';
  const maxLabeled=opts.maxLabeledTips??60;
  const groups=opts.tipGroups??{};
  const hasGroups=Object.keys(groups).length>0;

  const collapsed=opts.collapsed??new Set<number>();
  // 1. Subtree tip counts, for ladderizing and for a wedge's size. Walked from the root: nothing assumes the order
  // the parser numbered the nodes in.
  const subTips=subtreeTips(tree);

  // 2. Assign Y coordinates (rows evenly spaced, a collapsed clade one row; internal nodes centred on their children)
  const orderedChildren=(n:PhyloNode):number[]=>{
    if(ladderize==='none'||n.children.length<=1)return n.children;
    const copy=[...n.children];
    copy.sort((a,b)=>ladderize==='descending'?subTips[a]!-subTips[b]!:subTips[b]!-subTips[a]!);
    return copy;
  };

  const yPos=new Float64Array(tree.nodes.length);
  const tipOrder:number[]=[];
  const wedges:number[]=[];
  const hidden=new Uint8Array(tree.nodes.length);
  const hide=(idx:number)=>{for(const c of tree.nodes[idx]!.children){hidden[c]=1;hide(c);}};
  const assignY=(idx:number)=>{
    const n=tree.nodes[idx]!;
    if(n.isTip||collapsed.has(idx)){
      yPos[idx]=tipOrder.length+wedges.length;
      if(n.isTip)tipOrder.push(idx);else{wedges.push(idx);hide(idx);}
      return;
    }
    const ch=orderedChildren(n);
    for(const c of ch)assignY(c);
    yPos[idx]=0.5*(yPos[ch[0]!]!+yPos[ch[ch.length-1]!]!);
  };
  assignY(tree.rootIndex);
  const rows=tipOrder.length+wedges.length;
  const showLabels=rows<=maxLabeled&&!wedges.length;

  // 3. Assign X coordinates (rootDistance for phylogram, or cladogram depth when branch lengths absent)
  const xRaw=new Float64Array(tree.nodes.length);
  let maxX=0;
  if(tree.summary.hasBranchLengths){
    for(const n of tree.nodes){
      const d=n.rootDistance??0;
      xRaw[n.index]=d;
      if(d>maxX)maxX=d;
    }
  }else{
    const maxDepth=Math.max(1,...tree.nodes.map(n=>n.depth));
    for(const n of tree.nodes){
      const d=n.isTip?maxDepth:n.depth;
      xRaw[n.index]=d;
      if(d>maxX)maxX=d;
    }
  }
  if(maxX===0)maxX=1;
  // A wedge reaches its clade's furthest tip.
  const reach=(idx:number):number=>{const n=tree.nodes[idx]!;let m=xRaw[idx]!;for(const c of n.children)m=Math.max(m,reach(c));return m;};

  // 4. Layout dimensions honoring >= 14 px minimum font size (Experiment 256)
  const title=opts.title??tree.title??'Phylogenetic tree';
  const axisH=opts.axis&&tree.summary.hasBranchLengths?30:0;
  const topMargin=(hasGroups?78:48)+axisH;
  const bottomMargin=68+axisH;
  const leftMargin=24;
  const labelSpace=showLabels?200:wedges.length?64:28;
  const plotW=Math.max(200,width-leftMargin-labelSpace);
  const rowStep=opts.rowPx??(showLabels?22:Math.max(0.45,Math.min(10,560/Math.max(1,rows))));
  const plotH=Math.max(120,Math.ceil(Math.max(1,rows-1)*rowStep));
  const height=topMargin+plotH+bottomMargin;

  const sx=(v:number)=>leftMargin+(v/maxX)*plotW;
  const sy=(v:number)=>topMargin+v*rowStep;

  // 5. Group color assignment (Okabe-Ito; > 6 categories fall back to "Other" in quiet grey or cycle cleanly)
  const groupCounts=new Map<string,number>();
  if(hasGroups){
    for(const n of tree.nodes){
      if(!n.isTip)continue;
      const g=groups[n.name]?.trim()||'';
      if(g)groupCounts.set(g,(groupCounts.get(g)??0)+1);
    }
  }
  const sortedGroups=[...groupCounts.entries()].sort((a,b)=>b[1]-a[1]).map(([g])=>g);
  const groupColor=new Map<string,string>();
  sortedGroups.forEach((g,i)=>groupColor.set(g,OKABE_ITO[i%OKABE_ITO.length]!));

  // 6. Build orthogonal elbow paths (single compact <path> for performance even at 1,610 tips!)
  const pathParts:string[]=[];
  for(const n of tree.nodes){
    if(n.parent===null||hidden[n.index])continue;
    const p=tree.nodes[n.parent]!;
    const x1=sx(xRaw[p.index]!).toFixed(1),y1=sy(yPos[p.index]!).toFixed(1);
    const x2=sx(xRaw[n.index]!).toFixed(1),y2=sy(yPos[n.index]!).toFixed(1);
    pathParts.push(`M${x1} ${y1}V${y2}H${x2}`);
  }

  const tipRadius=showLabels?4.2:opts.rowPx?Math.min(3,Math.max(1,opts.rowPx*0.4)):rows>400?2.0:3.0;
  const tipMarks:string[]=[];
  const tipLabels:string[]=[];
  for(const idx of tipOrder){
    const tip=tree.nodes[idx]!;
    const cx=sx(xRaw[idx]!).toFixed(1),cy=sy(yPos[idx]!).toFixed(1);
    const grp=groups[tip.name]?.trim()||'';
    const fill=hasGroups?(grp?(groupColor.get(grp)??UNRECORDED_COLOR):UNRECORDED_COLOR):'#1f2a24';
    tipMarks.push(`<circle cx="${cx}" cy="${cy}" r="${tipRadius}" fill="${fill}"><title>${esc(tip.name)}${grp?` · ${esc(grp)}`:''}</title></circle>`);
    if(showLabels){
      const lx=(sx(xRaw[idx]!)+9).toFixed(1);
      const ly=(sy(yPos[idx]!)+5).toFixed(1);
      tipLabels.push(`<text x="${lx}" y="${ly}" font-size="14" fill="#1f2a24">${esc(tip.name)}</text>`);
    }
  }

  // 6b. WEDGES: a collapsed clade from its root to its furthest tip, its open end divided among the tips' groups in
  // proportion, so a mixed clade is drawn mixed and not in the colour of its largest part.
  const groupOf=(name:string)=>groups[name]?.trim()||'';
  const colourOf=(g:string)=>hasGroups?(g?(groupColor.get(g)??UNRECORDED_COLOR):UNRECORDED_COLOR):'#1f2a24';
  const wedgeMarks:string[]=[];
  for(const idx of wedges){
    const counts=new Map<string,number>();
    const count=(i:number)=>{const n=tree.nodes[i]!;if(n.isTip){const g=groupOf(n.name);counts.set(g,(counts.get(g)??0)+1);}else for(const c of n.children)count(c);};
    count(idx);
    const x0=sx(xRaw[idx]!),x1=Math.max(x0+6,sx(reach(idx))),y=sy(yPos[idx]!),h=Math.max(2,rowStep*0.8);
    const order=[...counts.entries()].sort((a,b)=>(sortedGroups.indexOf(a[0])+1||99)-(sortedGroups.indexOf(b[0])+1||99));
    const total=subTips[idx]!;
    const said=`${total.toLocaleString('en')} tips`+(hasGroups?': '+order.map(([g,c])=>`${g||'not recorded'} ${c.toLocaleString('en')}`).join(', '):'');
    let top=y-h/2;const slices:string[]=[];
    for(const [g,c] of order){const bottom=top+h*c/total;
      slices.push(`<polygon points="${x0.toFixed(1)},${y.toFixed(1)} ${x1.toFixed(1)},${top.toFixed(1)} ${x1.toFixed(1)},${bottom.toFixed(1)}" fill="${colourOf(g)}"/>`);top=bottom;}
    wedgeMarks.push(`<g class="phylo-wedge"${opts.pressable?` data-clade="${idx}" role="button" tabindex="0" aria-label="Open this clade: ${esc(said)}"`:''}><title>${esc(said)}</title>${slices.join('')}</g>`);
    if(rowStep>=15)wedgeMarks.push(`<text x="${(x1+6).toFixed(1)}" y="${(y+5).toFixed(1)}" font-size="14" fill="#1f2a24">${total.toLocaleString('en')}</text>`);
  }
  // 6c. PRESSABLE NODES: each open clade's root, to collapse it.
  const nodeMarks:string[]=[];
  if(opts.pressable)for(const n of tree.nodes){
    if(n.isTip||hidden[n.index]||collapsed.has(n.index)||n.parent===null)continue;
    nodeMarks.push(`<rect class="phylo-node" data-clade="${n.index}" x="${(sx(xRaw[n.index]!)-3).toFixed(1)}" y="${(sy(yPos[n.index]!)-3).toFixed(1)}" width="6" height="6" fill="#ffffff" stroke="#4b5563"><title>Collapse this clade: ${subTips[n.index]!.toLocaleString('en')} tips</title></rect>`);
  }

  // 7. Legend (at 14 px)
  const legendParts:string[]=[];
  if(hasGroups){
    let lx=leftMargin;
    const ly=56;
    if(opts.groupTitle){
      legendParts.push(`<text x="${lx}" y="${ly}" font-size="14" font-weight="600" fill="#1f2a24">${esc(opts.groupTitle)}:</text>`);
      lx+=opts.groupTitle.length*8+18;
    }
    for(const g of sortedGroups.slice(0,6)){
      const col=groupColor.get(g)!;
      legendParts.push(`<circle cx="${lx+5}" cy="${ly-4}" r="5" fill="${col}"/>`);
      legendParts.push(`<text x="${lx+15}" y="${ly}" font-size="14" fill="#1f2a24">${esc(g)}</text>`);
      lx+=g.length*8+30;
    }
  }

  // 8. Scale bar (only when branch lengths exist; explicitly labels branch unit!)
  const scaleY=topMargin+plotH+28;
  let scaleMarkup='';
  const unitName=tree.branchUnit==='unknown'?'branch length (unit not declared)':tree.branchUnit;
  if(axisH){
    // THE AXIS, top and bottom, so a branch's length is read off where it ends however far down the tree it is.
    // ON THE CALENDAR where the tree is in years and its tips are dated (`num_date`, as Nextstrain writes it): the
    // root's date is the median of each dated tip's date less its distance from the root, and ticks fall on dates.
    const rootDate=tree.branchUnit==='years'?calendarRoot(tree):null;
    const step=niceScaleStep(maxX),ticks:number[]=[];
    const first=rootDate===null?0:Math.ceil(rootDate/step-1e-9)*step-rootDate;
    for(let v=first;v<=maxX+step*1e-9;v+=step)ticks.push(+v.toPrecision(12));
    const yTop=topMargin-axisH+8,yBottom=topMargin+plotH+14;
    const tickLabel=(v:number)=>rootDate===null?String(v):calendarLabel(rootDate+v,step);
    const tickText=(v:number,y:number)=>`<text x="${sx(v).toFixed(1)}" y="${y}" font-size="14" fill="#1f2a24" text-anchor="middle">${esc(tickLabel(v))}</text>`;
    scaleMarkup=ticks.map(v=>`<line x1="${sx(v).toFixed(1)}" y1="${yTop+6}" x2="${sx(v).toFixed(1)}" y2="${yBottom-14}" stroke="#d8dcd9" stroke-width="1"/>`
      +tickText(v,yTop)+tickText(v,yBottom+6)).join('')
      +`<text x="${leftMargin}" y="${yBottom+28}" font-size="14" fill="#1f2a24">${rootDate===null?`Distance from the root, ${esc(unitName)}`
        :`Date, from the tips' dates (num_date); the root at ${esc(calendarLabel(rootDate,1/12))}`}</text>`;
  }else if(tree.summary.hasBranchLengths){
    const step=niceScaleStep(maxX);
    const barPx=(step/maxX)*plotW;
    scaleMarkup=
      `<line x1="${leftMargin}" y1="${scaleY}" x2="${(leftMargin+barPx).toFixed(1)}" y2="${scaleY}" stroke="#1f2a24" stroke-width="2"/>`+
      `<text x="${(leftMargin+barPx+10).toFixed(1)}" y="${scaleY+5}" font-size="14" fill="#1f2a24">${step} ${esc(unitName)}</text>`;
  }else{
    scaleMarkup=`<text x="${leftMargin}" y="${scaleY+5}" font-size="14" fill="#4b5563">Cladogram (no branch lengths in file)</text>`;
  }

  const footerY=height-12;
  const sourceText=opts.source?`Source: ${opts.source} · `:'';
  const note=`${sourceText}${tree.summary.tipCount.toLocaleString('en')} tips${wedges.length?` in ${rows.toLocaleString('en')} rows, ${wedges.length.toLocaleString('en')} clades collapsed`:''} · Branch lengths reflect sequence divergence, not direct transmission.`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(title)} (${tree.summary.tipCount} tips)" font-family="system-ui, -apple-system, sans-serif">`,
    `<title>${esc(title)}</title>`,
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    `<text x="${leftMargin}" y="28" font-size="17" font-weight="600" fill="#1f2a24">${esc(title)}</text>`,
    ...legendParts,
    ...(axisH?[scaleMarkup]:[]),
    `<path d="${pathParts.join('')}" fill="none" stroke="#4b5563" stroke-width="${showLabels?1.4:rowStep>=4?1.1:0.8}" stroke-linejoin="miter"/>`,
    ...wedgeMarks,
    ...tipMarks,
    ...nodeMarks,
    ...tipLabels,
    ...(axisH?[]:[scaleMarkup]),
    `<text x="${leftMargin}" y="${footerY}" font-size="14" fill="#4b5563">${esc(note)}</text>`,
    `</svg>`,
  ].join('\n');
}
