import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_POINT_LAYERS as MAX_LAYERS} from '../build/point-layers.js';
import {resolveLayerSymbol,layerSymbol,LAYER_SHAPES,MARK_VOCABULARY,orderedSteps,ORDERED_PALETTE,FIGURE_PALETTE,classMethodWords} from '../build/presentation.js';

// "They are both rendered same color when inside the polygon and there is no layer to check or
// uncheck to assess which points come from which source." Hue had been spent on the spatial
// relation, leaving provenance with no channel at all.
test('hue and mark both carry the layer, so neither has to be read alone',()=>{
  const first=layerSymbol(0),second=layerSymbol(1);
  assert.notEqual(first.colour,second.colour,'two sources are two hues');
  // BOTH channels change from the first layer. This assertion used to say the opposite -- that the
  // mark changes only once the hues run out -- which made the first eight layers all circles and
  // left the redundancy unbuilt while the comment claimed it. Two facility sources on one map were
  // reported as indistinguishable on 2026-10-20.
  assert.notEqual(first.shape,second.shape,'and two sources are two marks');
  // Six hues and six marks would repeat the PAIR after six while a map accepts eight layers, so
  // the mark takes an extra step each lap and the hue comes back round on its own.
  assert.equal(layerSymbol(FIGURE_PALETTE.length).colour,first.colour,'the hue laps');
  assert.notEqual(layerSymbol(FIGURE_PALETTE.length).shape,first.shape,'the pair does not');
  const pairs=new Set(Array.from({length:MAX_LAYERS},(_,i)=>{const s=layerSymbol(i);return `${s.colour}/${s.shape}`;}));
  assert.equal(pairs.size,MAX_LAYERS,'every layer a map accepts is a distinct hue-and-mark pair');
});

test('the marks are the standard’s names, not ours',()=>{
  assert.deepEqual([...LAYER_SHAPES],['circle','square','triangle','star','cross','x']);
  assert.match(MARK_VOCABULARY,/opengis\.net\/se\/1\.1\/WellKnownName/);
  assert.ok(!LAYER_SHAPES.includes('diamond'),'diamond is a common extension and not an SE WellKnownName');
});

test('a chosen symbol wins, and says that it was chosen',()=>{
  const derived=resolveLayerSymbol(2);
  // `size` joined hue and mark on 2026-10-25: density is a property of the data, so a figure
  // holding eight pumps across a borough and 250 addresses in four streets needs a radius per
  // layer rather than one default. Reported as marks merging "like a blob on the map".
  assert.deepEqual(derived.chosen,{colour:false,shape:false,size:false});
  assert.equal(derived.size,4,'the default radius, where none was chosen');
  const picked=resolveLayerSymbol(2,{mark:'star'});
  assert.equal(picked.shape,'star');
  assert.equal(picked.colour,derived.colour,'what was not chosen keeps its derived value');
  assert.deepEqual(picked.chosen,{colour:false,shape:true,size:false},
    'because "a star because somebody chose one" and "a star because it is the seventh layer" are different claims');
});

// ColorBrewer, where the variable has an order. The isochrone bands were six hand-written hex
// literals -- a categorical set standing in for a sequence, which a reader cannot rank.
test('an ordered quantity gets an ordered ramp, spread across the scheme',()=>{
  assert.deepEqual(orderedSteps(0),[]);
  assert.deepEqual(orderedSteps(1),[ORDERED_PALETTE[4]],'one band takes the darkest, not the palest');
  assert.deepEqual(orderedSteps(2),[ORDERED_PALETTE[0],ORDERED_PALETTE[4]],'two bands, light and dark');
  assert.deepEqual(orderedSteps(5),[...ORDERED_PALETTE],'five, the default, as before');
});

// BREWER'S OWN COLOURS AT EACH NUMBER OF CLASSES (2026-12-15; the practitioner, "Yes to all", of taking them at three to
// nine): ColorBrewer chose each scheme's colours for its count, so three classes are Brewer's three, not three of five,
// and eight are eight distinct steps, not five with the darkest shared. Past the most the file has, the tail shares.
test('three to nine classes take ColorBrewer\'s colours for that many, and only past those the darkest is shared',async()=>{
  const {COLORBREWER}=await import('../build/presentation.js');
  assert.deepEqual(orderedSteps(3),['#edf8b1','#7fcdbb','#2c7fb8'],'YlGnBu at three, as Brewer gives it');
  assert.deepEqual(orderedSteps(7,'Blues'),[...COLORBREWER.Blues[7]]);
  const eight=orderedSteps(8);
  assert.equal(new Set(eight).size,8,'eight classes, eight colours');
  assert.deepEqual(orderedSteps(9),[...COLORBREWER.YlGnBu[9]]);
  // YlOrRd is in the file at three to eight only, so its ninth class shares its eighth's colour.
  const nine=orderedSteps(9,'YlOrRd');
  assert.deepEqual(nine.slice(0,8),[...COLORBREWER.YlOrRd[8]]);
  assert.equal(nine[8],nine[7]);
  const twelve=orderedSteps(12);
  assert.equal(twelve[11],COLORBREWER.YlGnBu[9][8],'past nine the tail shares the darkest class');
  // Five is each scheme's five exactly, so a map nobody configured is drawn as it was.
  for(const ramp of ['YlGnBu','YlOrRd','Blues'])assert.deepEqual(orderedSteps(5,ramp),[...COLORBREWER[ramp][5]]);
  // viridis is matplotlib's, not Brewer's: unchanged.
  assert.deepEqual(orderedSteps(3,'viridis'),['#440154','#21918c','#fde725']);
});

test('the ordered palette is not the categorical one',()=>{
  for(const hue of ORDERED_PALETTE)assert.ok(!FIGURE_PALETTE.includes(hue),
    'a sequence and a set of categories are different jobs and must not share hues');
});

test('a mark radius is per layer, defaulted, and clamped',async()=>{
  const {resolveLayerSymbol,markRadius,MARK_RADIUS_MIN,MARK_RADIUS_MAX}=await import('../build/presentation.js');
  // One figure holds both densities, which is why this is per layer and not a renderer constant:
  // eight pumps across a borough want a mark a reader can find; 250 addresses in four streets
  // want one small enough to leave gaps. Reported 2026-10-25 as marks merging into a blob.
  assert.equal(resolveLayerSymbol(0,{size:2}).size,2);
  assert.equal(resolveLayerSymbol(0,{size:2}).chosen.size,true);
  assert.equal(resolveLayerSymbol(0).size,4,'default where nothing was chosen');
  assert.equal(resolveLayerSymbol(0).chosen.size,false);
  // Clamped rather than refused: a saved workflow carrying a wild number still draws a figure,
  // and a mark of radius 0 or 400 is not a figure anybody can read.
  assert.equal(markRadius(0),MARK_RADIUS_MIN);
  assert.equal(markRadius(400),MARK_RADIUS_MAX);
  assert.equal(markRadius(Number.NaN),4);
  assert.equal(markRadius(undefined),4);
});


// COLOUR BY CLASS (2026-11-13, MERS's hospitals): every mark one size, coloured by its value's quantile class.
test('a coloured layer draws every mark one size, in its class colour, the highest last',async()=>{
  const {markedPoints,colouredClasses}=await import('../build/point-layers.js');
  const rows=[1,1,3,4,12,80].map((cases,i)=>({id:'h'+i,name:'h'+i,sourceNodeId:'h',coordinates:[i,i],relation:'Inside',attributes:{cases}}));
  rows.push({id:'none',name:'none',sourceNodeId:'h',coordinates:[9,9],relation:'Inside',attributes:{cases:''}});
  const symbols={h:{colour:'#000000',shape:'circle',colourBy:'cases'}};
  const ramp=colouredClasses(rows,symbols).get('h');
  assert.equal(ramp.method,'quantile');
  const svg=markedPoints(rows,c=>c,{esc:String,markPath:(s,x,y,r)=>`r${r}`,symbols});
  assert.deepEqual([...new Set([...svg.matchAll(/d="r([\d.]+)"/g)].map(m=>m[1]))],['7'],'one size');
  assert.ok(svg.indexOf('data-place="h5"')>svg.indexOf('data-place="h0"'),'the highest value drawn last');
  assert.match(svg,/data-place="none"[^]*?fill="#a89b87"/,'no value is drawn neutral');
  assert.match(svg,new RegExp(`data-place="h5"[^]*?fill="${ramp.colours.at(-1)}"`));
});

/** PAST THE MOST A SCHEME HAS, THE DARKEST CLASS IS SHARED, AND THE KEY SAYS SO. The manual and the code's own note
 *  have said this since 0.65.0; nothing said it on the map (PR #60 review, 2026-12-16). A reader seeing ten classes
 *  shaded in nine colours cannot rank the last two, and must be told they are one shade, not two. */
test('the key says when the darkest class is shared, and does not when it is not', () => {
  const ten=orderedSteps(10,'YlGnBu');
  assert.equal(ten[8],ten[9],'YlGnBu has nine, so the tenth repeats the ninth');
  const classed=n=>({method:'quantile',classes:n,breaks:Array.from({length:n},(_,i)=>i+1),
    counts:Array.from({length:n},()=>1),colours:orderedSteps(n,'YlGnBu')});
  assert.match(classMethodWords(classed(10)),/darkest class is shared/);
  assert.match(classMethodWords(classed(10),true),/darkest class is shared/);
  assert.doesNotMatch(classMethodWords(classed(9)),/shared/);
  assert.doesNotMatch(classMethodWords(classed(5)),/shared/);
});
