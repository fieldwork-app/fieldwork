import {metresNorth} from './earth.js';
import {lowest} from './extremes.js';
/** Shared figure presentation: one palette, one type scale, and the furniture a map needs before
 *  it can be handed to somebody.
 *
 *  Added 2026-10-13. Before this, every output chose its own colours inline -- `#1f77b4` in the
 *  catchment plot, `#3686a8` and `#598c73` in the map legend, `#176956` for a single-series bar and
 *  a Tableau-flavoured eight in `chart-vega.ts` -- so a map and a chart from the SAME worked example
 *  could not be put on one page without looking like two projects. Typography was `Arial,sans-serif`
 *  in the exported SVG and whatever the page used in the chart.
 *
 *  This module is the single source for both. It changes presentation only: no geometry, no
 *  decision, no number moves because a colour did.
 */

/** The categorical palette: six hues from Okabe--Ito, in an order that passes validation.
 *
 *  Okabe--Ito is published for exactly this purpose -- designed to stay distinguishable for the
 *  common forms of colour blindness -- and the eight-hue set was adopted on that authority alone on
 *  2026-10-13. Run through a palette validator the same day, the eight FAILED:
 *
 *  - the yellow `#F0E442` (L 0.90) and the black `#000000` (L 0) fall outside the usable lightness
 *    band, and the black also reads as grey on the chroma floor, so it competes with the colour
 *    this project reserves for "no data";
 *  - and in the order they were written, the purple and the green sat ADJACENT at ΔE 7.6 under
 *    deuteranopia -- inside the 6-8 band that is only legal with a second encoding.
 *
 *  Both are properties of the set and the ordering rather than of the research. Dropping the two
 *  out-of-band slots and separating the purple from the green with the orange gives six hues that
 *  pass every check, with the worst adjacent pair at ΔE 9.6 (deuteranopia), above the target of 8.
 *
 *  Six is also enough: the chart builder refuses a legend beyond this many categories, and the
 *  honest answer past six is to group the tail rather than invent a seventh hue.
 *
 *  One warning stands and is not dismissable: `#E69F00`, `#CC79A7` and `#56B4E9` fall below 3:1
 *  against a white surface, which obliges visible labels or a table view. Both are present -- every
 *  chart ships beside a Table output, and the exported figure labels its bars directly.
 *
 *  References: Okabe M, Ito K, "Color Universal Design", 2008, https://jfly.uni-koeln.de/color/ */
/** The palette's own name and authority, carried into receipts so a reader can check the claim
 *  rather than take the hexes on trust. */
export const FIGURE_PALETTE_NAME='Okabe-Ito colour-universal set (six of eight)';
export const FIGURE_PALETTE_AUTHORITY='https://jfly.uni-koeln.de/color/';
export const FIGURE_PALETTE=[
  '#0072B2', // blue
  '#D55E00', // vermillion
  '#009E73', // bluish green
  '#E69F00', // orange
  '#CC79A7', // reddish purple
  '#56B4E9', // sky blue
] as const;

/** Roles, so a legend and a chart agree about what a colour MEANS and not merely which colours
 *  exist. A reader who learns that vermillion is the thing being reviewed on the map should not
 *  find it meaning something else on the chart beside it. */
/** The ordered palette: ColorBrewer's YlGnBu, for quantities that have an order.
 *
 *  Added 2026-10-20 on the practitioner's direction -- *"This is where we apply Color Brewer"* --
 *  and it belongs to a different job from the categorical six above. Okabe--Ito answers "which
 *  CATEGORY is this", and nothing in it is ordered: its blue is not less than its vermillion. A
 *  travel-time band, a cell count and a raster value are ORDERED, and until today this project
 *  drew the isochrone bands with six hand-written hex literals -- `#3686a8`, `#c7773b`, `#719d47`
 *  and three more -- a categorical set standing in for a sequence. A reader could not tell five
 *  minutes from twenty-five by hue, because the hues carried no order to read.
 *
 *  ColorBrewer is the published answer to exactly that, and YlGnBu is one of the schemes its own
 *  tool flags as **colourblind safe**, **print friendly** and **photocopy safe** at five classes,
 *  which is the set this application needs: lightness falls monotonically, so the order survives
 *  greyscale and the common colour vision deficiencies alike.
 *
 *  Nine would be available and five is taken deliberately: past five classes a reader stops
 *  ranking hues and starts matching them against the key, which is the moment a choropleth
 *  becomes a lookup table. Where more bands exist than hues, the tail shares the darkest class
 *  and the legend says so rather than inventing a sixth step.
 *
 *  References: Brewer C A, Harrower M and The Pennsylvania State University, ColorBrewer 2.0,
 *  https://colorbrewer2.org/ -- scheme YlGnBu, 5-class sequential. */
export const ORDERED_PALETTE=['#ffffcc','#a1dab4','#41b6c4','#2c7fb8','#253494'] as const;
/** `n` steps of the ordered palette, darkest last. A ColorBrewer scheme at three to nine takes Brewer's own colours
 *  for that count (src/colorbrewer.ts); one and two are spread across its five. Beyond the most there are, the tail
 *  repeats the darkest class, which the legend states: a sequence a reader cannot rank is worse than a shared step. */
/** THE COLOURS A VALUE MAY BE SHADED IN (2026-12-09), chosen on the Map: the practitioner, on the Brazil example, *"does
 *  not offer options for color hue for example YlOrRd for ground temperature"*. Five classes each, lowest first.
 *  YlGnBu and YlOrRd are ColorBrewer's 5-class sequential schemes; viridis is matplotlib's at five even steps, from
 *  dark to yellow, as the rasters draw it. YlGnBu stays the default, so a map nobody configured is unchanged. */
export const SEQUENTIAL_RAMPS={YlGnBu:ORDERED_PALETTE,
  YlOrRd:['#ffffb2','#fecc5c','#fd8d3c','#f03b20','#bd0026'],
  viridis:['#440154','#3b528b','#21918c','#5ec962','#fde725'],
  /** ColorBrewer's 5-class Blues (2026-12-10), for water and depth: the practitioner, of the ground below the 2100 sea
   *  level, *"can we shade what's below the 2100 level in shades of blue?"* */
  Blues:['#eff3ff','#bdd7e7','#6baed6','#3182bd','#08519c']} as const;
export type SequentialRamp=keyof typeof SEQUENTIAL_RAMPS;
/** A DIVERGING RAMP AT A STATED CENTRE (0.231 item 4, experiment 256's step 5): ColorBrewer's 5-class RdBu, marked
 *  colour-blind safe there, lowest first: blue below the centre, the neutral class at it, red above. */
export const DIVERGING_RAMP=['#0571b0','#92c5de','#f7f7f7','#f4a582','#ca0020'] as const;
/** HOW A LAYER'S VALUES ARE CLASSED (0.231 item 2, experiment 256's step 3), as the Map chose: absent is quantiles.
 *  At values given, a value at one is in the class above it, so "at 10" puts 10% with WHO's line and over. Diverging,
 *  the classes are equal steps either side of the centre, the same distance from it the same shade either way. */
export type PolygonClassing={by:'equal'}|{by:'at';at:number[]}|{by:'diverging';centre:number};
export const isPolygonClassing=(v:unknown):v is PolygonClassing=>{const o=v as PolygonClassing|null;
  return !!o&&typeof o==='object'&&(o.by==='equal'||(o.by==='at'&&Array.isArray(o.at)&&o.at.length>0&&o.at.every(Number.isFinite))
    ||(o.by==='diverging'&&Number.isFinite(o.centre)));};
/** A POLYGON LAYER SHADED AS ITS MAP SAYS NOW, not as it said on the last run (PR #59's re-review, 2026-12-15): the
 *  colours are presentation, so Configure… says "Apply keeps them; nothing is run again", and the figure kept the last
 *  run's until the next. The Map's colours, or the layer's own where the Map has none; the Map's classes, or quantiles. */
export function withMapShading<P extends {ramp?:SequentialRamp;classing?:PolygonClassing;layerRamp?:SequentialRamp|null}>(polygons:P,
  params:{polygonRamp?:SequentialRamp|undefined;polygonClasses?:unknown}):P{
  const {ramp:held,classing:_classing,...rest}=polygons;
  const own='layerRamp' in polygons?polygons.layerRamp??undefined:held;
  const ramp=params.polygonRamp??own;
  // The layer's own kept on what it returns, so drawing it twice, or on a run output already drawn once, reads the same.
  return {...rest,layerRamp:own??null,...(ramp?{ramp}:{}),...(isPolygonClassing(params.polygonClasses)?{classing:params.polygonClasses}:{})} as P;
}
/** HOW A LAYER ASKS TO BE SHADED: the Map's ramp for a value, how its values are classed, and the colours a step states
 *  for its classes. */
export interface ShadingStyle {ramp?:SequentialRamp; classing?:PolygonClassing; categoryColours?:Readonly<Record<string,string>>}
import {COLORBREWER} from './colorbrewer.js';
export {COLORBREWER};
export const isSequentialRamp=(v:unknown):v is SequentialRamp=>typeof v==='string'&&Object.hasOwn(SEQUENTIAL_RAMPS,v);
export function orderedSteps(n:number,ramp:SequentialRamp='YlGnBu'):string[]{
  const ORDERED_PALETTE=SEQUENTIAL_RAMPS[ramp];
  if(n<=0)return [];
  // BREWER'S OWN AT THREE TO NINE (2026-12-15; the practitioner, "Yes to all", of taking ColorBrewer's colours at each
  // number of classes): Brewer chose a scheme's colours for its count, so a map classed in three or eight takes those.
  // Five stays the default classing, for the reason above; this only draws a map classed otherwise in Brewer's colours,
  // and its five are the five here. Past the most the file has, the tail shares that scheme's darkest, as before.
  const brewer=(COLORBREWER as Record<string,Record<number,readonly string[]>>)[ramp];
  if(brewer){const most=Math.max(...Object.keys(brewer).map(Number));
    if(brewer[n])return [...brewer[n]!];
    if(n>most)return Array.from({length:n},(_,i)=>brewer[most]![Math.min(i,most-1)]!);}
  if(n<=ORDERED_PALETTE.length){
    // Spread across the scheme rather than taking the first n, so three bands use light, middle
    // and dark rather than three pale neighbours.
    const last=ORDERED_PALETTE.length-1;
    return Array.from({length:n},(_,i)=>ORDERED_PALETTE[n===1?last:Math.round(i*last/(n-1))]);
  }
  return Array.from({length:n},(_,i)=>ORDERED_PALETTE[Math.min(i,ORDERED_PALETTE.length-1)]);
}

/** GENERATIONS, IN ONE KEY FOR THE TREE AND THE MAP (the practitioner, 2026-11-10: *"color key the generation both in
 *  the tree and the map links"*). Generations have an order, so an ordered ramp: magma (Smith and van der Walt, as in
 *  matplotlib and Vega), from 0.15 to 0.65 in steps of 0.05. Cut there because each step is a LINE or a DOT, not a fill:
 *  every one holds at least 3:1 against the white figure and the map's ground (#f0f3e9), which the pale ends of magma
 *  and of the YlGnBu ramp above do not. */
export const GENERATION_PALETTE=['#261156','#3b0f70','#51137c','#651a80','#792282','#8c2981','#a1307f','#b6377a',
  '#ca3f72','#de4968','#ed5a60'] as const;
/** The colour of each of `n` generations, first darkest, spread across the ramp. Past its length the last repeats,
 *  and the key says so. */
export function generationColours(n:number):string[]{
  if(n<=0)return [];
  const last=GENERATION_PALETTE.length-1;
  if(n>GENERATION_PALETTE.length)return Array.from({length:n},(_,i)=>GENERATION_PALETTE[Math.min(i,last)]!);
  return Array.from({length:n},(_,i)=>GENERATION_PALETTE[n===1?0:Math.round(i*last/(n-1))]!);
}

/** CATEGORIES ARE NOT A SEQUENCE. Hues for polygons that carry a name and no number.
 *
 *  Two kinds of valueless polygon layer were being coloured the same wrong way. The interactive
 *  map gave EVERY feature one hard-coded `#1f77b4`, so the Thames above and below Teddington Lock
 *  -- the one distinction that example exists to draw -- arrived as a single blue shape over a
 *  blue river. The static plot used `orderedSteps`, which is YlGnBu: a SEQUENTIAL ramp, whose
 *  whole design is that lightness falls monotonically so a reader can rank the classes. Tidal and
 *  non-tidal have no rank, and a ramp asserts one.
 *
 *  So: an ordered thing keeps the ordered palette, and a named thing takes `FIGURE_PALETTE`, which
 *  is Okabe-Ito -- categorical, colourblind-safe, and already what this application uses to say
 *  WHICH SOURCE a point came from. Past its length the hues repeat, which a key makes readable
 *  because each entry carries its own name.
 *
 *  The practitioner, 2026-10-28: *"Map tidal and non-tidal polygons are indistinguishable from
 *  each other because of the shade color - this should be categorical."* */
export function categoricalSteps(n:number):string[]|null{
  if(n<=0)return null;
  // MORE REGIONS THAN HUES IS NOT A CATEGORICAL FIGURE. Cycling the palette over 33
  // sub-districts would hand the same hue to four of them, and a reader who sees one colour
  // twice reads a grouping that nobody asserted -- a worse error than a single neutral wash,
  // because it is invisible. Past the palette's length the answer is null and the caller keeps
  // its neutral fill, with the layer control and the popups doing the naming.
  if(n>FIGURE_PALETTE.length)return null;
  return Array.from({length:n},(_,i)=>FIGURE_PALETTE[i]);
}

/** One layer, one look: a hue that says WHICH SOURCE, and a shape that says it again.
 *
 *  The practitioner, 2026-10-20, with two facility sources on one map: *"they are both rendered
 *  same color when inside the polygon and there is no layer to check or uncheck to assess which
 *  points come from which source."* Hue had been spent on the spatial relation -- inside, outside,
 *  unplaceable -- leaving provenance with no channel at all.
 *
 *  So hue carries the layer and fill carries the relation, and the shape repeats the layer because
 *  colour alone is not an encoding anybody is obliged to be able to read (WCAG 1.4.1). Six hues
 *  from Okabe--Ito and four shapes give twenty-four distinguishable layers before anything
 *  repeats, and the map refuses more than eight. */
/** The marks, named as OGC Symbology Encoding names them.
 *
 *  SE 1.1 (OGC 05-077r4) publishes a `WellKnownName` set -- square, circle, triangle, star, cross,
 *  x -- and a receipt that says `fw:mark "triangle"` against that vocabulary is a term a reader can
 *  look up, where `"diamond"` would be one this project invented. A first version used diamond,
 *  which is a common extension and not in the standard; swapping it for star costs nothing and
 *  buys the citation. SymCore (18-067r3) is the conceptual model above it and is deliberately NOT
 *  implemented here: it assumes a styling pipeline applying symbolizers to features, and these
 *  maps are drawn by a renderer reading ports. */
export const LAYER_SHAPES=['circle','square','triangle','star','cross','x'] as const;
export type LayerShape=typeof LAYER_SHAPES[number];
export const MARK_VOCABULARY='http://www.opengis.net/se/1.1/WellKnownName';
/** Hue and mark both change with the layer, which is what makes the mark REDUNDANT with the
 *  colour rather than decorative: a reader who cannot separate two hues still has two shapes, and
 *  a figure printed in greyscale keeps one channel.
 *
 *  The mark used to advance only once the palette was exhausted -- `floor(index/6)` -- so the
 *  first six layers were all circles and the redundancy this comment promised did not exist until
 *  a seventh layer appeared. Reported 2026-10-20 on two facility sources that drew identically.
 *
 *  Six hues and six marks advancing together would repeat the PAIR after six, while a map accepts
 *  eight layers, so the mark takes one extra step each time it laps: the pair stays unique across
 *  all eight, and adjacent layers still differ in both channels. */
export const layerSymbol=(index:number):{colour:string;shape:LayerShape}=>({
  colour:FIGURE_PALETTE[index%FIGURE_PALETTE.length],
  shape:LAYER_SHAPES[(index+Math.floor(index/LAYER_SHAPES.length))%LAYER_SHAPES.length]});

export const FIGURE_ROLE={
  primary:FIGURE_PALETTE[0],
  attention:FIGURE_PALETTE[1],
  agreement:FIGURE_PALETTE[2],
  site:FIGURE_PALETTE[3],
  secondary:FIGURE_PALETTE[4],
  context:FIGURE_PALETTE[5],
  /** Not a hue. Absence of data is not a category and must not compete with one. */
  unknown:'#8C8C8C',
  background:'#FFFFFF',
  ink:'#1A1A1A',
  quietInk:'#4D4D4D',
  rule:'#333333',
} as const;

/** One type scale. Sizes are in SVG user units, which for these figures are CSS pixels at 1:1.
 *  The family is a stack rather than a single face, because an exported SVG is opened on machines
 *  this application has never seen and a missing font silently changes every measurement a reader
 *  takes off the figure. */
export const FIGURE_TYPE={
  family:"'Helvetica Neue',Helvetica,Arial,'Liberation Sans',sans-serif",
  // NOTHING UNDER 14 PX (the practitioner, who has low vision, 2026-11-13: "Yes 14px"), in every figure and its export.
  title:20,subtitle:14,legend:14,axisTitle:15,tick:14,note:14,
  titleWeight:700,
} as const;

/** A round number for a scale bar: 1, 2 or 5 times a power of ten, at or below the room available.
 *  A bar labelled "1 km" can be measured off a figure with a ruler; one labelled "1.37 km" cannot. */
export function niceDistance(metres:number):number{
  if(!Number.isFinite(metres)||metres<=0)return 0;
  const power=10**Math.floor(Math.log10(metres));
  for(const step of [5,2,1])if(power*step<=metres)return power*step;
  return power;
}

/** Metres on the ground per pixel on the page, from a plot's pixels-per-degree-of-latitude.
 *
 *  One degree of latitude is 110,574 m on the WGS84 ellipsoid at the equator (earth.ts) and varies by about
 *  1 part in 200 to the poles, which is finer than a reader can measure off a scale bar. The plots
 *  this serves scale latitude directly and multiply longitude by cos(latitude), so latitude is the
 *  axis a scale bar must be read against; a bar drawn from the longitude axis would be wrong by
 *  that cosine. */
export const metresPerPixel=(pixelsPerDegreeLatitude:number):number=>
  pixelsPerDegreeLatitude>0?metresNorth(0)/pixelsPerDegreeLatitude:0;

const format=(metres:number):string=>metres>=1000
  ?`${Number((metres/1000).toFixed(metres%1000===0?0:1))} km`
  :`${Math.round(metres)} m`;

/** A scale bar: a round ground distance, the pixels it occupies, and a label.
 *
 *  Returns an empty string when the scale is unknown rather than drawing a bar that means nothing.
 *  A figure with no scale bar is incomplete; a figure with a WRONG scale bar is misleading, and the
 *  second is worse. */
export function scaleBarSvg(options:{x:number;y:number;metresPerPixel:number;maxWidth?:number}):string{
  const {x,y,metresPerPixel:mpp,maxWidth=150}=options;
  if(!(mpp>0))return '';
  const ground=niceDistance(mpp*maxWidth);
  if(!ground)return '';
  const width=ground/mpp;
  if(!Number.isFinite(width)||width<8)return '';
  const t=FIGURE_TYPE,ink=FIGURE_ROLE.ink;
  return `<g data-scale-bar="${ground}" aria-hidden="true">`
    +`<rect x="${x}" y="${y}" width="${width.toFixed(1)}" height="5" fill="${ink}"/>`
    +`<rect x="${x}" y="${y}" width="${(width/2).toFixed(1)}" height="5" fill="${FIGURE_ROLE.background}" stroke="${ink}" stroke-width="1"/>`
    +`<text x="${x}" y="${y-4}" font-size="${t.note}" font-family="${t.family}" fill="${ink}">0</text>`
    +`<text x="${(x+width).toFixed(1)}" y="${y-4}" font-size="${t.note}" font-family="${t.family}" fill="${ink}" text-anchor="end">${format(ground)}</text>`
    +`</g>`;
}

/** A north arrow. Drawn only for a plot whose vertical axis IS north, which is true of the
 *  equirectangular plots here and would not be true of a rotated or projected frame. */
export function northArrowSvg(options:{x:number;y:number;size?:number}):string{
  const {x,y,size=26}=options,t=FIGURE_TYPE;
  return `<g data-north-arrow="true" aria-hidden="true">`
    +`<path d="M${x} ${y+size}L${x+size/2.6} ${y+size}L${x} ${y}L${x-size/2.6} ${y+size}Z" fill="${FIGURE_ROLE.ink}"/>`
    +`<text x="${x}" y="${y+size+13}" font-size="${t.note}" font-family="${t.family}" fill="${FIGURE_ROLE.ink}" text-anchor="middle">N</text>`
    +`</g>`;
}

/** Opinionated defaults, after Tufte and Cairo.
 *
 *  Added 2026-10-13 on the practitioner's direction: be opinionated, following the people who have
 *  argued this out, rather than shipping whatever a library defaults to. The two rules that do the
 *  most work here:
 *
 *  **Tufte: maximise the share of ink that carries data.** Every line that is not the data is a
 *  line a reader has to look past -- a frame around a plot, a tick for every label, a filled
 *  legend swatch beside a single series, a gridline dark enough to compete with a bar. So the
 *  frame goes, the domain line goes, ticks go, and gridlines stay only where a reader has to
 *  compare magnitudes across a gap, drawn light enough to read past.
 *
 *  **Cairo: the figure must be honest before it is beautiful.** A bar chart's baseline is zero and
 *  is not an option; a scale bar is drawn from the projection actually used; a label says which
 *  measure and which unit. Both are enforced elsewhere in this codebase and the config here must
 *  not quietly undo them: `scale:{domainMin:0}` on the quantity, and no `zero:false` anywhere.
 *
 *  Where the two could conflict -- Tufte would strip a gridline that Cairo wants for comparison --
 *  the reading wins. A gridline that helps a reader read a value is data ink doing its job.
 *
 *  References: Edward Tufte, The Visual Display of Quantitative Information, 2nd ed., 2001;
 *  Alberto Cairo, The Truthful Art, 2016. */
export const FIGURE_GRID='#E6E6E6';
export const TUFTE_AXIS={
  /** No line along the axis. The bars already start from a common baseline and a second line
   *  stating it is ink that carries nothing. */
  domain:false,
  /** No tick marks. A label positioned under a bar does not need a mark pointing at it. */
  ticks:false,
  /** Gridlines on the measured axis only, and light. This is the Cairo exception to Tufte's
   *  stripping: comparing a bar at the far right against the axis at the far left is exactly
   *  where a reader needs one. */
  grid:false,
  labelPadding:6,
  titlePadding:10,
} as const;

/** The symbol a layer is drawn with: the practitioner's choice where they made one, and the
 *  derived default where they did not.
 *
 *  Both cases are reported in the receipt, and reported DIFFERENTLY. "Triangle because somebody
 *  chose a triangle" and "triangle because it was the second layer" are different claims, and a
 *  reader auditing a figure needs to know which they are looking at -- the same separation the map
 *  receipt already makes between a design rule and a preference. */
/** HOW BIG A MARK IS, because density is a property of the data and not of the renderer.
 *
 *  The practitioner, 2026-10-25, on Snow's 250 death addresses in a few Soho streets: *"the sizes
 *  of the marks should be adjustable so they do not all merge like a blob on the map"*. They do
 *  merge, and no single default can prevent it: eight pumps across a borough want a mark a reader
 *  can find, and 250 addresses in four streets want one small enough to leave gaps. The same
 *  figure holds both.
 *
 *  So it is a per-layer setting with a default, in the same place hue and mark already live.
 *  Radius in figure units, where the plot is 850 wide. */
export const MARK_RADIUS_DEFAULT=4, MARK_RADIUS_MIN=1, MARK_RADIUS_MAX=12;
export const markRadius=(size:number|undefined):number=>
  typeof size==='number'&&Number.isFinite(size)
    ?Math.min(MARK_RADIUS_MAX,Math.max(MARK_RADIUS_MIN,size)):MARK_RADIUS_DEFAULT;
export interface LayerSymbol {colour:string; shape:LayerShape; size:number; sizeBy?:string; colourBy?:string; chosen:{colour:boolean;shape:boolean;size:boolean}}
export function resolveLayerSymbol(index:number,
  chosen?:{mark?:LayerShape;colour?:string;size?:number;sizeBy?:string;colourBy?:string}):LayerSymbol{
  const derived=layerSymbol(index);
  return {
    colour:chosen?.colour||derived.colour,
    shape:chosen?.mark||derived.shape,
    size:markRadius(chosen?.size),
    ...(chosen?.sizeBy?.trim()?{sizeBy:chosen.sizeBy.trim()}:{}),
    ...(chosen?.colourBy?.trim()?{colourBy:chosen.colourBy.trim()}:{}),
    chosen:{colour:!!chosen?.colour,shape:!!chosen?.mark,size:typeof chosen?.size==='number'}};
}
/** WHAT THE FILL CHANNEL MEANS, as data rather than as code.
 *
 *  The renderer used to decide this itself: it read `row.relation`, `row.status` and `row.excluded`
 *  and chose filled, hollow or grey. That compiled ONE VARIABLE into the drawing code, so the fill
 *  channel could never mean anything but the spatial relation. The practitioner, 2026-10-20:
 *  *"only inside and outside, which is hardcoded in the map, which I think loses abstraction."*
 *
 *  A map now resolves its own rows to a fill class and hands the renderer an encoding that says
 *  which variable it stands for and what each class means. The renderer draws classes. Giving the
 *  fill channel a different variable becomes a change where the semantics live, not in the map. */
/** The dark outline every point mark is drawn over, so a symbol reads on any ground: a terrain
 *  basemap runs through the palette's own values, and a hollow mark over one was nearly invisible.
 *  It is a NEUTRAL rather than a seventh hue, for the same reason absence of data is: it must
 *  separate the symbol from the ground without competing with the layers. Near-black rather than
 *  black, which is the figure ink this project already uses. */
export const MARK_HALO='#1A1A1A';

export type FillClass='solid'|'hollow'|'absent';
export interface FillEncoding {
  /** The variable the channel carries, in words a legend can print. */
  variable:string;
  /** Where the values come from, when they come from somewhere. */
  vocabulary?:string;
  /** One row per value a reader may meet, in legend order. */
  categories:{value:string; fill:FillClass; label:string}[];
}

/** The default encoding: the relation a point has to the study area. It is a DEFAULT, which is a
 *  different thing from a rule -- this is the variable a map carries when nobody has chosen one. */
export const SPATIAL_RELATION_FILL:FillEncoding={
  variable:'spatial relation to the study area',
  vocabulary:'http://www.opengis.net/ont/geosparql#',
  categories:[
    {value:'Inside',fill:'solid',label:'Inside the study area (filled)'},
    {value:'Boundary',fill:'solid',label:'On the boundary (filled)'},
    {value:'Outside',fill:'hollow',label:'Outside the study area (hollow)'},
    {value:'Excluded',fill:'absent',label:'Set aside by a clip (grey)'},
    {value:'MissingLocation',fill:'absent',label:'Missing location (not plotted)'},
  ],
};

/** THE RELATION NAMED BY THE AREA THE MAP WAS GIVEN (2026-12-20). A map's area can be a band Geometry buffer drew, not
 *  the study area a reader has in mind: the Ebola example's border map said facilities beyond its 50 km band were
 *  "Outside the study area" when they were inside the provinces studied. Named by the area's own label, where it has one. */
export function spatialRelationFill(areaLabel?:string):FillEncoding{
  const name=areaLabel?.trim();
  if(!name)return SPATIAL_RELATION_FILL;
  const quoted=`\u201c${name}\u201d`;
  return {...SPATIAL_RELATION_FILL,variable:`spatial relation to ${quoted}`,
    categories:SPATIAL_RELATION_FILL.categories.map(c=>c.value==='Inside'?{...c,label:`Inside ${quoted} (filled)`}
      :c.value==='Outside'?{...c,label:`Outside ${quoted} (hollow)`}:c)};
}

/** Which class a value falls in, by the encoding's own table. An unknown value is drawn hollow
 *  rather than filled: a point whose membership nobody established must not look established. */
export function fillClass(encoding:FillEncoding,value:string|undefined):FillClass{
  const matched=encoding.categories.find(c=>c.value===value);
  return matched?matched.fill:'hollow';
}

/** The SVG for one mark, centred on (x,y). Filled when the point is in the area, hollow when it
 *  is not: hue carries WHICH SOURCE and fill carries WHETHER IT IS IN, so neither variable has to
 *  share a channel with the other. */
export function markPath(shape:LayerShape,x:number,y:number,r:number):string{
  const p=(points:number[][])=>`M${points.map(([a,b])=>`${a.toFixed(1)},${b.toFixed(1)}`).join('L')}Z`;
  switch(shape){
    case 'square':return p([[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]]);
    case 'triangle':return p([[x,y-r*1.2],[x+r*1.1,y+r*0.9],[x-r*1.1,y+r*0.9]]);
    case 'star':{
      const points:number[][]=[];
      for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,d=i%2?r*0.5:r*1.25;
        points.push([x+Math.cos(a)*d,y-Math.sin(a)*d]);}
      return p(points);}
    case 'cross':return p([[x-r/3,y-r],[x+r/3,y-r],[x+r/3,y-r/3],[x+r,y-r/3],[x+r,y+r/3],[x+r/3,y+r/3],
      [x+r/3,y+r],[x-r/3,y+r],[x-r/3,y+r/3],[x-r,y+r/3],[x-r,y-r/3],[x-r/3,y-r/3]]);
    case 'x':{const s=r*0.42;return p([[x-r+s,y-r],[x,y-s*1.4],[x+r-s,y-r],[x+r,y-r+s],[x+s*1.4,y],
      [x+r,y+r-s],[x+r-s,y+r],[x,y+s*1.4],[x-r+s,y+r],[x-r,y+r-s],[x-s*1.4,y],[x-r,y-r+s]]);}
    default:return `M${(x-r).toFixed(1)},${y.toFixed(1)}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0Z`;
  }
}

/** CLASSING A MEASURE FOR A CHOROPLETH, and saying which method was used.
 *
 *  The method is not a detail of rendering: it changes what a reader concludes. Quantile classes
 *  hold equal numbers of areas, so they show rank clearly and exaggerate a narrow spread --
 *  five classes look dramatic even when the highest rate is barely above the lowest. Equal
 *  intervals preserve magnitude, so a genuine outlier stays visible, and leave classes empty when
 *  the distribution is skewed, which most disease rates are.
 *
 *  Neither is correct in general, so neither is chosen in general: the figure states the method
 *  and the breaks, and a reader who disagrees can see what to disagree with. Brewer's rule of
 *  thumb is that five classes is the practical ceiling for reading a sequential scheme, which is
 *  why `ORDERED_PALETTE` has five.
 *
 *  References: Brewer C A, *Designing Better Maps*, on class count and sequential schemes;
 *  Slocum et al, *Thematic Cartography and Geovisualization*, on the choice of method. */
export type ClassMethod='quantile'|'equal-interval'|'at'|'diverging';
export interface ValueClasses {
  method:ClassMethod; classes:number;
  /** Upper bound of each class, ascending. One per class. */
  breaks:number[];
  /** How many values fell in each class, so an empty class is visible rather than implied. */
  counts:number[];
  colours:string[];
  /** True where quantile breaks fell on one tied value and were merged, so the classes do not hold about equal counts. */
  merged?:boolean;
  /** The values given, where the classes are at them: a value at one is in the class above it. */
  at?:number[];
  /** The centre of a diverging ramp: its neutral class holds it. */
  centre?:number;
  /** The class a value falls in, or null where there is no value: absent is not a class. */
  classOf:(value:number|null|undefined)=>number|null;
}
export function classifyValues(values:(number|null|undefined)[],
  options:{method?:ClassMethod; classes?:number; ramp?:SequentialRamp; at?:number[]; centre?:number}={}):ValueClasses|null{
  const method=options.method??'quantile';
  const present=values.filter((v):v is number=>typeof v==='number'&&Number.isFinite(v)).sort((a,b)=>a-b);
  if(!present.length)return null;
  const count=(classOf:(v:number)=>number,n:number)=>{const counts=Array.from({length:n},()=>0);
    for(const value of present)counts[classOf(value)]!++;return counts;};
  const finite=(f:(v:number)=>number)=>(value:number|null|undefined)=>typeof value==='number'&&Number.isFinite(value)?f(value):null;
  // AT VALUES GIVEN: one class below the first, one from each to the next, one from the last up. Every class is kept,
  // an empty one with its count of 0, so a key split at WHO's line says when nothing is over it.
  if(method==='at'&&options.at?.length){
    const at=[...new Set(options.at.filter(Number.isFinite))].sort((a,b)=>a-b);
    const of=(v:number)=>{let i=0;while(i<at.length&&v>=at[i]!)i++;return i;};
    return {method,classes:at.length+1,breaks:[...at,Math.max(present[present.length-1]!,at[at.length-1]!)],
      counts:count(of,at.length+1),colours:orderedSteps(at.length+1,options.ramp),at,classOf:finite(of)};
  }
  // DIVERGING AT A CENTRE: five equal steps, two either side of a neutral class that holds the centre, each as wide as
  // the farthest value from the centre needs. Values all at the centre are one neutral class.
  if(method==='diverging'){
    const centre=options.centre??0,far=Math.max(...present.map(v=>Math.abs(v-centre)));
    if(!(far>0))return {method,classes:1,breaks:[centre],counts:[present.length],colours:[DIVERGING_RAMP[2]],centre,classOf:finite(()=>0)};
    const step=far/2.5,breaks=[-1.5,-0.5,0.5,1.5,2.5].map(k=>centre+k*step);
    // THE SAME DISTANCE EITHER SIDE IS THE SAME STEP (PR #59's re-review, 2026-12-15): a class below the centre is closed
    // at its far end and one above at its top, so -3 and 3 are each one step from neutral; with "at or below" on both
    // sides, -3 was two.
    const of=(v:number)=>v<breaks[0]!?0:v<breaks[1]!?1:v<=breaks[2]!?2:v<=breaks[3]!?3:4;
    return {method,classes:5,breaks,counts:count(of,5),colours:[...DIVERGING_RAMP],centre,classOf:finite(of)};
  }
  const classes=Math.max(1,Math.min(options.classes??ORDERED_PALETTE.length,present.length));
  const lowest=present[0],highest=present[present.length-1];
  const cut=method==='equal-interval'
    ? Array.from({length:classes},(_,i)=>lowest+(highest-lowest)*(i+1)/classes)
    // The value at each quantile position, taken from the data rather than interpolated, so every
    // break is a number that actually occurs and a reader can find it in the table.
    : Array.from({length:classes},(_,i)=>present[Math.min(present.length-1,
        Math.ceil((i+1)*present.length/classes)-1)]);
  // A BREAK REPEATED IS ONE BREAK. Nine of Germany's 16 Länder have no case in Salmonella's study, so two quantile
  // positions fell on 0 and the key printed "0.00 to 0.00" over an empty class (2026-11-15). Fewer classes, none empty.
  const breaks=cut.filter((b,i)=>i===0||b!==cut[i-1]);
  const colours=orderedSteps(breaks.length,options.ramp);
  const classOf=(value:number|null|undefined)=>{
    if(typeof value!=='number'||!Number.isFinite(value))return null;
    for(let i=0;i<breaks.length;i++)if(value<=breaks[i])return i;
    return breaks.length-1;
  };
  const counts=Array.from({length:breaks.length},()=>0);
  for(const value of present){const at=classOf(value);if(at!==null)counts[at]++;}
  return {method,classes:breaks.length,breaks,counts,colours,classOf,...(breaks.length<cut.length?{merged:true}:{})};
}

/** EACH CLASS IN WORDS: its lowest and highest value, one value where they are the same. Whole numbers, a count of
 *  cases, are labelled in whole numbers: a class above 1 and up to 5 holds 2 to 5, and "1.00 to 5.00" said otherwise. */
export function classRanges(values:readonly number[],breaks:readonly number[],at?:readonly number[]):string[]{
  const whole=values.every(v=>Number.isInteger(v));
  const round=(v:number)=>{const a=Math.abs(v);return Number(a>=100?v.toFixed(0):a>=10?v.toFixed(1):v.toFixed(2)).toLocaleString('en');};
  // AT VALUES GIVEN, each class named by the values that bound it, as given, whatever the data holds.
  if(at?.length){const say=(v:number)=>v.toLocaleString('en',{maximumFractionDigits:6});
    return [`Under ${say(at[0]!)}`,...at.slice(1).map((v,i)=>`${say(at[i]!)} to under ${say(v)}`),`${say(at[at.length-1]!)} or more`];}
  const lowestValue=lowest(values);
  return breaks.map((top,i)=>{
    const low=i===0?lowestValue:whole?Math.floor(breaks[i-1]!)+1:breaks[i-1]!;
    const say=whole?(v:number)=>v.toLocaleString('en'):round;
    return low===top?say(top):`${say(low)} to ${say(top)}`;
  });
}

/** EACH CLASS IN WORDS, from the classes themselves (PR #59's re-review, 2026-12-15): a diverging key starts as far below
 *  its centre as it ends above it, and a class of whole numbers names the whole numbers it holds, low to high, or "none"
 *  where it holds none. Read from breaks alone, a diverging class read "0 to -6" and equal steps "2 to 1.4". */
export function classRangesOf(values:readonly number[],classed:ValueClasses):string[]{
  if(classed.at?.length)return classRanges(values,classed.breaks,classed.at);
  const whole=values.every(v=>Number.isInteger(v)),b=classed.breaks,n=b.length;
  const round=(v:number)=>{const a=Math.abs(v);return Number(a>=100?v.toFixed(0):a>=10?v.toFixed(1):v.toFixed(2)).toLocaleString('en');};
  const say=whole?(v:number)=>v.toLocaleString('en'):round;
  const diverging=classed.method==='diverging'&&n>1;
  const first=diverging?2*classed.centre!-b[n-1]!:lowest(values);
  return b.map((top,i)=>{
    const low=i===0?first:b[i-1]!;
    if(!whole)return low===top?say(top):`${say(low)} to ${say(top)}`;
    // Below a diverging centre a class runs from its low end up to, not including, its top; the neutral class and the
    // first holds both ends; every other runs from above its low end to its top.
    const closedLow=i===0||diverging&&i<=2,openTop=diverging&&i<2;
    const lo=closedLow?Math.ceil(low):Math.floor(low)+1,hi=openTop?Math.ceil(top)-1:Math.floor(top);
    return lo>hi?'none':lo===hi?say(lo):`${say(lo)} to ${say(hi)}`;
  });
}

/** CLASSES THAT HAVE NO ORDER, and are drawn so no reader can rank them.
 *
 *  The practitioner, 2026-10-30, on Snow's exposure map: *"We can probably also shade the
 *  subdistricts categorically whether they are served by either or both companies."*
 *
 *  THE SIBLING OF `classifyValues`, AND DELIBERATELY NOT THE SAME FUNCTION. A value classed by
 *  quantile is a quantity, and the lightness ramp it is drawn in is an instruction to rank. A
 *  water company is not more or less than another water company, and drawing three of them in
 *  three steps of YlGnBu would assert a sequence that does not exist -- the exact misreading
 *  `polygonSvg`'s own comment records a published figure having committed on 2026-10-29. Keeping
 *  them as two functions over two fields is what makes that mistake unavailable rather than
 *  merely discouraged.
 *
 *  THE ORDER OF THE CLASSES IS FIRST APPEARANCE, not alphabetical and not by frequency. A
 *  reader meets them in the order the data presents them, and re-sorting by count would make
 *  the key reorder itself when one sub-district changed hands.
 *
 *  NULL PAST THE PALETTE, which is `categoricalSteps`'s rule and is inherited rather than
 *  re-decided: more classes than distinct hues is not a categorical figure, and repeating a hue
 *  asserts a grouping nobody made -- invisibly, which is what makes it worse than a neutral. */
export interface CategoryClasses {
  /** The distinct class names, in the order they first appear. */
  labels:string[];
  colours:string[];
  /** The class a feature falls in, or null where it carries none: unclassified is not a class,
   *  and a part with no data must not be drawn as though it belonged to the first one. */
  classOf:(category:string|null|undefined)=>number|null;
}
export function classifyCategories(values:(string|null|undefined)[],stated?:Readonly<Record<string,string>>):CategoryClasses|null{
  const seen:string[]=[];
  for(const value of values){
    const said=typeof value==='string'?value.trim():'';
    if(said&&!seen.includes(said))seen.push(said);
  }
  if(!seen.length)return null;
  // COLOURS A STEP STATES FOR ITS OWN CLASSES (2026-12-09), such as Spatial autocorrelation's five labels: each class it
  // names keeps its colour and the order it names them in; a class it does not name takes the next of the palette.
  const named=stated?Object.keys(stated).filter(l=>seen.includes(l)):[];
  const labels=[...named,...seen.filter(l=>!named.includes(l))];
  const rest=categoricalSteps(labels.length-named.length)??[];
  if(labels.length>named.length&&!rest.length)return null;
  const colours=[...named.map(l=>stated![l]!),...rest];
  return {labels,colours,
    classOf:category=>{
      const said=typeof category==='string'?category.trim():'';
      const at=said?labels.indexOf(said):-1;
      return at<0?null:at;
    }};
}

/** WHAT A POLYGON LAYER IS SHADED BY, decided once for the figure, its key and the interactive map.
 *  A category outranks a value: a joined layer a ruleset then classified carries both. Each surface
 *  deciding this for itself is how Nigeria's priority map came to be keyed by zero-dose ranges over
 *  polygons shaded by rule class, 2026-11-02. */
/** The values a polygon layer is classed over: every frame's where it has frames, else each unit's one.
 *
 *  ONE VALUE PER UNIT, NOT PER PART. A joined layer draws every part of a unit and each part carries
 *  the unit's id and value, so classing parts weighted a unit by how many pieces its outline is in.
 *  Bonthe is 83 of the 162 parts of Sierra Leone's 16 districts: its rate filled half the values the
 *  quantiles were cut from, two breaks fell on it, and the key printed "6.72 to 6.72" over an empty
 *  class (2026-11-09). Parts sharing an id count once; a part with no id counts as its own unit, and
 *  two units sharing a name, Streatham's two, are two ids and count twice, as the join reports them. */
export const shadedValues=(features:readonly {id?:string;value?:number|null;frames?:Record<string,number|null>}[]):number[]=>{
  const seen=new Set<string>();
  const units=features.filter(f=>{const id=typeof f.id==='string'?f.id:'';
    if(!id)return true;if(seen.has(id))return false;seen.add(id);return true;});
  return (units.some(f=>f.frames)?units.flatMap(f=>Object.values(f.frames??{})):units.map(f=>f.value))
    .filter((v):v is number=>typeof v==='number'&&Number.isFinite(v));
};

export function polygonShading(features:readonly {id?:string;value?:number|null;category?:string|null;
  frames?:Record<string,number|null>}[],style?:ShadingStyle){
  const ramp=style?.ramp;
  const grouped=classifyCategories(features.map(f=>f.category),style?.categoryColours);
  // A LAYER WITH FRAMES IS CLASSED OVER EVERY FRAME, so the figure, its key and every frame of the
  // interactive map share one set of breaks (experiment 168), and over each unit once, not each part.
  const c=style?.classing;
  return {grouped,classed:grouped?null:classifyValues(shadedValues(features),{ramp,
    ...(c?.by==='equal'?{method:'equal-interval' as const}:c?.by==='at'&&c.at.length?{method:'at' as const,at:c.at}
      :c?.by==='diverging'?{method:'diverging' as const,centre:c.centre}:{})})};
}
/** WHAT THE CLASSES ARE AND WHAT THEIR SHADE SHOWS, in the words the figure's key line and the interactive map's
 *  legend both use, so the two cannot say different things. */
export function classMethodWords(classed:ValueClasses,short=false):string{
  return `${classMethod(classed,short)}${sharedDarkest(classed)?' · the darkest class is shared':''}`;
}
/** WHETHER THE TOP CLASSES ARE ONE SHADE. Past the most colours a scheme has, `orderedSteps` repeats its darkest, so a
 *  map classed in ten where the scheme has nine draws two classes the same. The key has to say so -- a reader cannot
 *  rank what is drawn alike (the manual has said this since 0.65.0; nothing said it on the map until the PR #60
 *  review, 2026-12-16). Read from the colours themselves, so it holds for any scheme. */
const sharedDarkest=(classed:ValueClasses):boolean=>{const c=classed.colours;
  return c.length>1&&c[c.length-1]===c[c.length-2];};
function classMethod(classed:ValueClasses,short:boolean):string{
  const n=classed.classes,say=(v:number)=>v.toLocaleString('en',{maximumFractionDigits:6});
  // ONE CLASS SAID AS ONE (Gemini on PR #59, carried to 0.232): "1 quantile classes", where every value is the same.
  const es=n===1?'':'es';
  switch(classed.method){
    case 'quantile':return short?`${n} quantile class${es} · the shade shows rank`
      :`${n} quantile class${es}, ${classed.merged?'tied values kept in one class':'about equal counts'}, so the shade shows rank`;
    case 'equal-interval':return short?`${n} equal-interval class${es} · the shade shows magnitude`
      :`${n} equal-interval class${es}, equal value spans, so the shade shows magnitude`;
    case 'at':return short?`${n} class${es} at ${classed.at!.map(say).join(', ')}`
      :`${n} class${es} at ${classed.at!.map(say).join(', ')}, as given, a value at one in the class above`;
    case 'diverging':return short?`${n} class${n===1?'':'es'} diverging at ${say(classed.centre!)}`
      :`${n} class${n===1?'':'es'} diverging at ${say(classed.centre!)}, equal steps either side, so the shade shows distance from it`;
  }
}

/** THE RINGS' COLOURS (2026-11-15, the practitioner: "Make the rings red border so it contrasts against black and white
 *  of the sheet map", then "Ok then red and blue rings"): a one-place cluster's outline, red for the most likely and blue
 *  for the rest, both standing out on a black-and-white sheet. */
export const RING_RED='#d7191c',RING_BLUE='#2166ac';
/** THE KEY OF A LAYER SHADED BY CLASS, one entry per mark drawn: a class drawn only as rings keyed as a ring, a ring
 *  among filled ones keyed beside them, and no class named last (2026-11-15). The figure's key and the interactive map's
 *  both read it (2026-11-19: the interactive map keyed Hagelloch's clusters as two filled squares over a red ring, blue
 *  rings and orange discs). Null where the layer is not shaded by class. */
export function groupedKey(features:readonly {category?:string;value?:number;frames?:Record<string,number|null>;ring?:boolean|'secondary'}[],
  style?:ShadingStyle):{label:string;color:string;hollow?:boolean}[]|null{
  const {grouped}=polygonShading(features as Parameters<typeof polygonShading>[0],style);
  if(!grouped)return null;
  const of=(label:string)=>features.filter(f=>f.category?.trim()===label);
  return [...grouped.labels.map((label,i)=>{const these=of(label);
      return these.length&&these.every(f=>f.ring)?{label,color:these.every(f=>f.ring==='secondary')?RING_BLUE:RING_RED,hollow:true}:{label,color:grouped.colours[i]!};}),
    ...grouped.labels.filter(label=>{const these=of(label);return these.some(f=>f.ring==='secondary')&&!these.every(f=>f.ring);})
      .map(label=>({label:`${label} at one place, a blue ring`,color:RING_BLUE,hollow:true})),
    ...(features.some(f=>!f.category?.trim())?[{label:'No class',color:FIGURE_ROLE.unknown}]:[])];
}

/** WALKING-TIME BANDS, ONE COLOUR EACH, SEE-THROUGH (2026-11-27). The practitioner: *"If you look at the John Snow Cholera
 *  notebooks Advanced 1 the isochrone bands have different transparent colors, perhaps we can use the same approach but
 *  using hues from ... matplotlib"*. NB04's plot draws each band in turn with no colour named, `poly_gdf[interval].plot(
 *  ax=ax, alpha=0.2)` over `trip_times = [1, 5, 10, 15]`, so each takes the next colour of matplotlib's default cycle,
 *  tab10: 1 minute blue, 5 orange, 10 green, 15 red. Fieldwork had copied the transparency and not the cycle, so every
 *  band was the first blue. One rule now for Map's plot, its interactive map and every Preview: tab10 by the band's rank
 *  in minutes. The opacity is 0.3, not NB04's 0.2, so a band still shows on a dark Preview; the same everywhere. */
export const MATPLOTLIB_TAB10=['#1f77b4','#ff7f0e','#2ca02c','#d62728','#9467bd','#8c564b','#e377c2','#7f7f7f','#bcbd22','#17becf'] as const;
export const BAND_OPACITY=0.3;
export function bandColour(minutes:number,all:readonly number[]):string{
  const times=[...new Set(all)].sort((a,b)=>a-b);
  return MATPLOTLIB_TAB10[Math.max(0,times.indexOf(minutes))%MATPLOTLIB_TAB10.length]!;
}

/** Points carried by a polygon layer, unless their layer's symbol says otherwise: the palette's observation hue, the one the
 *  figure's key names, so marks and key agree and the colour-blind-safe palette holds. */
export const CARRIED_POINT_COLOUR:string=FIGURE_ROLE.secondary;
/** The travel times of banded features, shortest first. */
export const bandTimes=(features:readonly {minutes?:number}[]):number[]=>[...new Set(features.flatMap(f=>f.minutes===undefined?[]:[f.minutes]))].sort((a,b)=>a-b);
