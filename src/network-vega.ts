/** NETWORK AS A VEGA SPECIFICATION (the practitioner, 2026-12-07: "Is it possible for network visualization to be configured
 *  like Vega lite with declarative JSON?", then "0.219"). Vega, not Vega-Lite: Vega-Lite has no link path or label
 *  placement. The figure in the Notes, a draft and a gallery is drawn from this specification, and the receipt records it
 *  with its data named rather than copied (the two tables the step used). It computes nothing the tables do not hold:
 *  positions are the nodes table's, never a Vega layout's.
 *
 *  Three forms. NODE-LINK, each node where the nodes table places it, sized by its degree, an arrow on a directed link,
 *  names placed by Vega's label transform, most linked first, where one fits without covering a node. ADJACENCY MATRIX,
 *  a cell for each link, its source on the row, shaded by weight: it reads exactly, needs no positions and does not
 *  tangle (experiment 241). ARC DIAGRAM, the nodes along a line and each link an arc above it. In both, the nodes are
 *  ordered by connected group, then degree, then name. */
import type {NetworkFigure} from './network-figure.js';

import type {NetworkForm} from './network-forms.js';
import {escapeHtml} from './html-escape.js';
export {NETWORK_FORMS,isNetworkForm,type NetworkForm} from './network-forms.js';

/** The canvas's own colours (network-figure.ts falls back to these when the page names none). */
const INK='#1a1a1a',QUIET='#4a4a4a',NODE='#1f6f5c',LINK='#6b6b6b',SURFACE='#ffffff',PALE='#d3e8df';
const DEFAULT_WIDTH=640,FONT=14;
const NAMES_WHERE_THEY_FIT='Names where they fit, most linked first; every node is in the nodes table.';

/** The nodes in the order the matrix and the arc diagram draw them: connected group, then most linked, then name. */
export function networkOrder(figure:NetworkFigure):string[]{
  const size=new Map<string,number>();
  for(const n of figure.nodes)size.set(n.component,(size.get(n.component)??0)+1);
  return [...figure.nodes].sort((a,b)=>(size.get(b.component)!-size.get(a.component)!)||a.component.localeCompare(b.component)
    ||b.degree-a.degree||a.label.localeCompare(b.label)||a.id.localeCompare(b.id)).map(n=>n.id);
}

/** How wide a text is drawn in a font: Vega's own measure, a canvas in a browser and its estimate elsewhere. */
export type TextMeasure=(text:string,font:{fontSize:number;fontWeight?:string})=>number;
const TITLE_FONT={fontSize:18,fontWeight:'bold'},SUBTITLE_FONT={fontSize:FONT};
/** A TEXT IN AS MANY LINES AS THE FIGURE'S WIDTH NEEDS, less its padding, broken at spaces; a word longer than the width
 *  keeps a line of its own. Unmeasured, or with no width given, the text stays one line as before. */
export function wrapped(text:string,font:{fontSize:number;fontWeight?:string},width:number|undefined,measure:TextMeasure|undefined):string|string[]{
  if(!text||!measure||!(width&&width>0))return text;
  const room=width-32,lines:string[]=[];let line='';
  for(const word of text.split(' ')){
    const next=line?`${line} ${word}`:word;
    if(line&&measure(next,font)>room){lines.push(line);line=word;}else line=next;
  }
  lines.push(line);
  return lines.length===1?text:lines;
}

export function networkVegaSpec(figure:NetworkFigure,{title='',form='node-link',width,spaced=true,measure}:{title?:string;form?:NetworkForm;width?:number;spaced?:boolean;measure?:TextMeasure}={}):Record<string,unknown>{
  // DRAWN FOR THE WIDTH IT IS SHOWN AT, where one is given (TODO item 43): the plot is that less the 16 px padding each
  // side, so its 14 px names are 14 px as shown.
  const WIDTH=width&&width>0?Math.max(240,Math.round(width-32)):DEFAULT_WIDTH;
  const nodes=figure.nodes.map(n=>({id:n.id,label:n.label,x:n.x,y:n.y,degree:n.degree,component:n.component}));
  const links=figure.links.map(l=>({source:l.source,target:l.target,weight:l.weight}));
  const base={$schema:'https://vega.github.io/schema/vega/v6.json',background:SURFACE,padding:16,autosize:'pad',
    // WRAPPED TO THE FIGURE'S WIDTH (0.237, found by Verify on WebKit 2026-12-24): Vega keeps a title on one line and
    // widens the drawing to hold it, so the HIV cluster network asked for 653 px was 731 wide whatever its plot, and
    // shown smaller, its names at 12.5 px. Measured as Vega measures, and broken at spaces.
    title:{text:wrapped(title,TITLE_FONT,width,measure),subtitle:wrapped(form==='matrix'?(figure.directed?'Each row a link’s source, each column its target.':'')
      :NAMES_WHERE_THEY_FIT,SUBTITLE_FONT,width,measure),anchor:'start',fontSize:18,subtitleFontSize:FONT,color:INK,subtitleColor:QUIET,offset:12},
    config:{text:{font:'system-ui, sans-serif'},title:{font:'system-ui, sans-serif',subtitleFont:'system-ui, sans-serif'},
      axis:{labelFont:'system-ui, sans-serif',labelFontSize:FONT,labelColor:QUIET,domain:false,ticks:false}}};
  const dot={fill:{value:NODE},stroke:{value:SURFACE},strokeWidth:{value:1.5},
    tooltip:{signal:"datum.label+': '+datum.degree+(datum.degree===1?' link':' links')"}};
  // NAMES WHERE THEY FIT: Vega's label transform places each name beside its node, most linked first, and hides one that
  // would cover a node or another name. It needs a canvas to measure text, so it places names in a browser only.
  // ROOM BETWEEN NAMES (TODO item 43): the transform keeps a name off another's box, which is the text's own size, so two
  // names could sit one on the other with no gap and read as one, "Saskia Tejland" over "Hommes F". Each name is placed
  // as if it were 3 px larger, unseen, and drawn at 14 px where it was placed, so every name keeps clear of the next.
  // Unseen by its fill: the transform sets each name's opacity as it places it.
  // WITHOUT A CANVAS (Node) the transform places no name, and a mark drawn from its places has none to read: one mark.
  const names=(anchor:string[])=>!spaced?[{type:'text',from:{data:'dots'},encode:{update:{text:{field:'datum.label'},fontSize:{value:FONT},fill:{value:INK}}},
      transform:[{type:'label',size:{signal:'[width, height]'},avoidMarks:['dots'],anchor,offset:[2],sort:{field:'datum.degree',order:'descending'}}]}]
    :[{type:'text',name:'placed-names',from:{data:'dots'},
      encode:{update:{text:{field:'datum.label'},fontSize:{value:FONT+3},fill:{value:INK},fillOpacity:{value:0}}},
      transform:[{type:'label',size:{signal:'[width, height]'},avoidMarks:['dots'],anchor,offset:[2],sort:{field:'datum.degree',order:'descending'}}]},
    {type:'text',from:{data:'placed-names'},encode:{update:{text:{field:'datum.datum.label'},fontSize:{value:FONT},fill:{value:INK},
      x:{field:'x'},y:{field:'y'},align:{field:'align'},baseline:{field:'baseline'},opacity:{signal:'datum.opacity>0?1:0'}}}}];

  if(form==='matrix'){
    const order=networkOrder(figure);
    const cell=Math.max(2,Math.min(24,Math.floor(WIDTH/Math.max(1,order.length))));
    const side=cell*order.length;
    const cells=figure.directed?links:links.flatMap(l=>l.source===l.target?[l]:[l,{...l,source:l.target,target:l.source}]);
    const weighted=new Set(links.map(l=>l.weight)).size>1;
    const label=new Map(nodes.map(n=>[n.id,n.label]));
    return {...base,width:side,height:side,
      data:[{name:'links',values:cells}],
      scales:[{name:'x',type:'band',domain:order,range:'width'},{name:'y',type:'band',domain:order,range:'height'},
        // Each node's name by its id, so an axis and a tooltip name it without carrying the names in an expression.
        {name:'name',type:'ordinal',domain:order,range:order.map(id=>label.get(id)??id)},
        {name:'shade',type:'linear',domain:{data:'links',field:'weight'},range:[PALE,NODE],zero:false}],
      axes:[{orient:'left',scale:'y',labelOverlap:true,labelLimit:160,encode:{labels:{update:{text:{signal:"scale('name',datum.value)"}}}}},
        {orient:'top',scale:'x',labelOverlap:true,labelLimit:160,labelAngle:-90,labelAlign:'left',labelBaseline:'middle',
          encode:{labels:{update:{text:{signal:"scale('name',datum.value)"}}}}}],
      ...(weighted?{legends:[{fill:'shade',title:'Weight',titleFontSize:FONT,labelFontSize:FONT,orient:'right'}]}:{}),
      // A ROW IS A LINK'S SOURCE, a column its target.
      marks:[{type:'rect',from:{data:'links'},encode:{update:{y:{scale:'y',field:'source'},height:{scale:'y',band:1},
        x:{scale:'x',field:'target'},width:{scale:'x',band:1},fill:weighted?{scale:'shade',field:'weight'}:{value:NODE},
        tooltip:{signal:"scale('name',datum.source)+' – '+scale('name',datum.target)+': '+datum.weight"}}}}]};
  }

  if(form==='arc'){
    const order=networkOrder(figure);
    const at=new Map(order.map((id,i)=>[id,i]));
    const height=Math.round(WIDTH/2)+40,baseline=height-40;
    // NAMES READ DOWNWARD UNDER THEIR DOTS (0.220; experiment 244 found two arc diagram names touching). A name along the
    // line is as wide as its words and stays where its dot is, so Vega's label transform could only hide it, and let two
    // touch. Turned, a name is one line high: it is drawn, most linked first, where it keeps 4 px from every name drawn.
    const step=WIDTH/Math.max(1,order.length-1),named=new Set<string>(),kept:number[]=[];
    for(const n of [...nodes].sort((a,b)=>b.degree-a.degree||(at.get(a.id)??0)-(at.get(b.id)??0))){
      const x=(at.get(n.id)??0)*step;
      if(kept.every(k=>Math.abs(k-x)>=FONT+4)){kept.push(x);named.add(n.id);}
    }
    return {...base,width:WIDTH,height,
      data:[{name:'nodes',values:nodes.map(n=>({...n,i:at.get(n.id),named:named.has(n.id)}))},
        {name:'links',values:links,transform:[
          {type:'lookup',from:'nodes',key:'id',fields:['source','target'],as:['s','t']},
          {type:'formula',as:'sx',expr:"scale('x',datum.s.i)"},{type:'formula',as:'tx',expr:"scale('x',datum.t.i)"},
          // A HALF-CIRCLE ABOVE THE LINE, from the leftmost end to the other: Vega's own arc shape bends some below it.
          {type:'formula',as:'path',expr:`'M'+min(datum.sx,datum.tx)+',${baseline}A'+abs(datum.tx-datum.sx)/2+','+abs(datum.tx-datum.sx)/2+' 0 0,1 '+max(datum.sx,datum.tx)+',${baseline}'`},
          // WHERE ITS ARROW SITS (0.220; experiment 244 left arcs without one): a half-circle meets the line upright, so
          // the arrow points straight down onto the target, stopping at the edge of its dot.
          ...(figure.directed?[{type:'formula',as:'ay',expr:`${baseline}-sqrt(scale('size',datum.t.degree)/PI)-5`}]:[])]}],
      scales:[{name:'x',type:'linear',domain:[0,Math.max(1,order.length-1)],range:'width'},
        {name:'size',type:'sqrt',domain:{data:'nodes',field:'degree'},range:[20,200],zero:true}],
      marks:[{type:'path',from:{data:'links'},encode:{update:{path:{field:'path'},stroke:{value:LINK},strokeWidth:{value:1},strokeOpacity:{value:0.5}}}},
        ...(figure.directed?[{type:'symbol',name:'arrows',from:{data:'links'},encode:{update:{shape:{value:'triangle-right'},size:{value:50},
          fill:{value:LINK},x:{field:'tx'},y:{field:'ay'},angle:{value:90}}}}]:[]),
        {type:'symbol',name:'dots',from:{data:'nodes'},encode:{update:{x:{scale:'x',field:'i'},y:{value:baseline},size:{scale:'size',field:'degree'},...dot}}},
        {type:'text',name:'names',from:{data:'nodes'},encode:{update:{text:{signal:'datum.named?datum.label:""'},x:{scale:'x',field:'i'},
          y:{signal:`${baseline}+sqrt(scale('size',datum.degree)/PI)+4`},angle:{value:90},align:{value:'left'},baseline:{value:'middle'},
          fontSize:{value:FONT},fill:{value:INK}}}}]};
  }

  // NODE-LINK. An arrow on a directed link stops at the edge of the node it points to, so its head is seen.
  const arrows=figure.directed?[{type:'symbol',from:{data:'links'},encode:{update:{shape:{value:'triangle-right'},size:{value:50},
    fill:{value:LINK},x:{field:'ax'},y:{field:'ay'},angle:{field:'angle'}}}}]:[];
  return {...base,width:WIDTH,height:Math.round(WIDTH*.75),
    data:[{name:'nodes',values:nodes},
      {name:'links',values:links,transform:[
        {type:'lookup',from:'nodes',key:'id',fields:['source','target'],as:['s','t']},
        {type:'formula',as:'sx',expr:"scale('x',datum.s.x)"},{type:'formula',as:'sy',expr:"scale('y',datum.s.y)"},
        {type:'formula',as:'tx',expr:"scale('x',datum.t.x)"},{type:'formula',as:'ty',expr:"scale('y',datum.t.y)"},
        ...(figure.directed?[{type:'formula',as:'angle',expr:'atan2(datum.ty-datum.sy,datum.tx-datum.sx)*180/PI'},
          {type:'formula',as:'reach',expr:"sqrt(scale('size',datum.t.degree)/PI)+4"},
          {type:'formula',as:'ax',expr:'datum.tx-cos(datum.angle*PI/180)*datum.reach'},
          {type:'formula',as:'ay',expr:'datum.ty-sin(datum.angle*PI/180)*datum.reach'}]:[]),
        {type:'formula',as:'segment',expr:"'M'+round(datum.sx*10)/10+','+round(datum.sy*10)/10+'L'+round(datum.tx*10)/10+','+round(datum.ty*10)/10"}]},
      // EVERY LINK IN ONE PATH (0.220; experiment 244 measured the co-authors' 26,007 links at 4.4 of the picture's 5.0 MB):
      // one element per link wrote its stroke out each time, about 170 bytes; here a link is a move and a line, to 0.1 px.
      {name:'linkpath',source:'links',transform:[{type:'aggregate',ops:['values'],fields:['segment'],as:['all']},
        {type:'formula',as:'path',expr:"join(pluck(datum.all,'segment'),'')"}]}],
    scales:[{name:'x',type:'linear',domain:{data:'nodes',field:'x'},range:'width',zero:false,nice:false},
      {name:'y',type:'linear',domain:{data:'nodes',field:'y'},range:[0,{signal:'height'}],zero:false,nice:false},
      {name:'size',type:'sqrt',domain:{data:'nodes',field:'degree'},range:[30,300],zero:true}],
    marks:[{type:'path',from:{data:'linkpath'},encode:{update:{path:{field:'path'},stroke:{value:LINK},strokeWidth:{value:1.5},strokeOpacity:{value:0.7}}}},
      ...arrows,
      {type:'symbol',name:'dots',from:{data:'nodes'},encode:{update:{x:{scale:'x',field:'x'},y:{scale:'y',field:'y'},size:{scale:'size',field:'degree'},...dot}}},
      ...names(['bottom','top','right','left'])]};
}

/** THE SPECIFICATION AS THE RECEIPT RECORDS IT: every data set named and its values left out, since they are the two
 *  tables the step used, which the receipt names. A network's links can run to megabytes. */
export function recordedNetworkSpec(spec:Record<string,unknown>):Record<string,unknown>{
  // ONLY A SET THAT HELD VALUES (review of 0.220): one made from another, as the links' one path is, names its source.
  const data=(spec.data as {name:string;values?:unknown}[]|undefined)?.map(d=>{if(!('values' in d))return d;
    const {values:_v,...rest}=d;return {...rest,values:`the ${rest.name} of the step's tables`};});
  return {...spec,...(data?{data}:{})};
}

/** Drawn as an SVG, off the page: for the Notes, a draft, a gallery and the dialog's preview. */
export async function networkVegaSvg(figure:NetworkFigure,given:{title?:string;form?:NetworkForm;width?:number}={}):Promise<string>{
  const vega=await import('vega');
  // Vega's own measure, exported though its types do not declare it, so a line breaks where Vega would measure it.
  const metrics=(vega as unknown as {textMetrics:{width:(item:object,text:string)=>number}}).textMetrics;
  const measure:TextMeasure=(text,font)=>metrics.width({font:'system-ui, sans-serif',...font},text);
  const options={...given,measure,spaced:typeof document!=='undefined'||typeof OffscreenCanvas!=='undefined'};
  const draw=async(spec:Record<string,unknown>)=>{const view=new vega.View(vega.parse(spec as never),{renderer:'none'});
    try{return await view.toSVG();}finally{view.finalize();}};
  let svg=await draw(networkVegaSpec(figure,options));
  // NO WIDER THAN ASKED (TODO item 43): the names the padding makes room for widen the drawing past the plot, so it was
  // shown smaller than drawn and its 14 px names read at 13.5. Drawn once more, narrower by what it overran.
  const drawnWidth=Number(/^<svg\b[^>]*\swidth="([\d.]+)"/.exec(svg)?.[1]);
  if(options.width&&drawnWidth>options.width+0.5)svg=await draw(networkVegaSpec(figure,{...options,width:options.width-(drawnWidth-options.width)}));
  // ONE IMAGE, NAMED (WCAG 1.1.1; the scan of 0.228 item 7): Vega gives each mark a role with no title, which reads as
  // dozens of unnamed images. The figure is named once and its parts are not announced, as a map figure's are not.
  svg=svg.replace(/\s(role|aria-[a-z]+)="[^"]*"/g,'');
  return svg.replace(/^<svg\b/,`<svg role="img" aria-label="${escapeHtml(options.title||'Network')}"`);
}
