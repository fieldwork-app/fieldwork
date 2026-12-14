import test from 'node:test';
import assert from 'node:assert/strict';
const inset=await import('../build/map-inset.js');
const {composeInset,boxInside,chooseCorner,niceMetres,outerTangents,focusDiameter,occupancy,placeFrame}=inset;
const {staticBoundaryMap,staticMapFrame}=await import('../build/static-map.js');

// Experiment 213: an enlarged part in a corner of the whole, or the whole small in a corner of the part.
const square=[[[126,34],[130,34],[130,38.5],[126,38.5],[126,34]]];
const hospitals=[[126.98,37.57],[126.99,37.58],[127.0,37.56],[127.01,37.57],[129.07,35.18]];
const output={kind:'spatial-map',boundary:{type:'Polygon',coordinates:square},centers:[],
  rows:hospitals.map((c,i)=>({id:`h${i}`,name:`H${i}`,coordinates:c,status:'NoFlag',sourceNodeId:'hosp'})),
  layerSymbols:{hosp:{colour:'#2b6cb0',shape:'circle',size:5}}};
const box=[126.8,37.4,127.2,37.75];
const drawing=b=>{const f=staticMapFrame(output,b);return {content:staticBoundaryMap(output,null,s=>s,()=>'',{},b),height:f.height,project:f.project,scale:f.scale};};

test('a box inside the map is accepted, one reaching outside it is not',()=>{
  const whole=staticMapFrame(output).bounds;
  assert.equal(boxInside(box,whole),true);
  assert.equal(boxInside([125,37,127,38],whole),false);
  assert.equal(boxInside([127,37,126.5,38],whole),false);
});

test('the inset: the box on the whole, the part in a framed corner, two lines between them, a scale bar',()=>{
  const r=composeInset(drawing(),drawing(box),{box},hospitals);
  assert.equal((r.content.match(/data-inset-box/g)||[]).length,1);
  assert.equal((r.content.match(/data-inset-line/g)||[]).length,2);
  assert.match(r.content,/<svg data-inset-frame [^>]*viewBox="0 0 850 \d+"/);
  assert.match(r.content,/data-inset-scale[\s\S]*?(\d+ km|\d+ m)<\/text>/);
  // The frame never covers the box it enlarges.
  assert.ok(['ne','nw','se','sw'].includes(r.corner));
});

test('marks keep their size, so hospitals that overlap on the whole stand apart in the inset',()=>{
  const whole=drawing(),part=drawing(box);
  const gap=(d)=>{const [a,b]=[d.project(hospitals[0]),d.project(hospitals[1])];return Math.hypot(a[0]-b[0],a[1]-b[1]);};
  assert.ok(gap(whole)<10,`on the whole they are ${gap(whole)} px apart`);
  assert.ok(gap(part)>=10,`in the inset they are ${gap(part)} px apart`);
  // The same mark, measured in both drawings: its width is the same, so the inset enlarges distances, not marks.
  const radius=d=>Number(/data-place="h0"[\s\S]*?<path d="M[^"]*?a([\d.]+),/.exec(d.content)[1]);
  assert.equal(radius(whole),radius(part));assert.equal(radius(part),5);
});

test('the same marks, the same colour, in both frames',()=>{
  const r=composeInset(drawing(),drawing(box),{box},hospitals);
  const [outside,inside]=r.content.split('<svg data-inset-frame');
  assert.ok(outside.includes('#2b6cb0')&&inside.includes('#2b6cb0'));
});

test('the locator: the part is the figure, the whole small in a corner with the box on it, no lines',()=>{
  const part=drawing(box);
  const r=composeInset(drawing(),part,{box,arrange:'locator',corner:'sw'},hospitals);
  assert.equal(r.height,part.height);
  assert.equal(r.corner,'sw');
  const inside=r.content.split('<svg data-inset-frame')[1];
  assert.match(inside,/data-inset-box/);
  assert.equal((r.content.match(/data-inset-line/g)||[]).length,0);
});

test('a corner is chosen where the frame covers fewest points, and never over the box',()=>{
  const points=[[800,20],[790,30],[60,20],[60,270]];
  assert.equal(chooseCorner(points,200,100,295),'se');
  assert.notEqual(chooseCorner([],200,100,295,{x:700,y:10,w:100,h:50}),'ne');
  assert.equal(niceMetres(7300),5000);assert.equal(niceMetres(180),100);
});

test('drawn for a frame a third as wide, the inset\'s marks are drawn three times larger: the same size on the page',async()=>{
  const {insetWidth}=await import('../build/map-inset.js');
  const shrink=850/insetWidth({});
  const radius=content=>Number(/data-place="h0"[\s\S]*?<path d="M[^"]*?a([\d.]+),/.exec(content)[1]);
  const whole=staticBoundaryMap(output,null,s=>s,()=>'',{});
  const part=staticBoundaryMap(output,null,s=>s,()=>'',{},box,shrink);
  assert.ok(Math.abs(radius(part)/shrink-radius(whole))<1e-9);
});

test('a locator\'s box is never under 18 px on the page, however small the part is in the whole',()=>{
  const tiny=[126.98,37.56,126.99,37.57];
  const r=composeInset(drawing(),drawing(tiny),{box:tiny,arrange:'locator'},hospitals);
  const inside=r.content.split('<svg data-inset-frame')[1];
  const width=Number(/data-inset-box x="[^"]+" y="[^"]+" width="([\d.]+)"/.exec(inside)[1]);
  assert.ok(width>=18*3-1e-9,`${width} units, a third-wide frame`);
});

test('A LOCATOR NAMES THE WHOLE: the boundary named in its frame, escaped; an inset, whose frame is the part, does not',()=>{
  const box=[-76.42,43.48,-76.36,43.52];
  const locator=composeInset(drawing(),drawing(box),{box,arrange:'locator'},[],{whole:'New York <State>'});
  assert.match(locator.content,/data-inset-name/);
  assert.match(locator.content,/New York &lt;State&gt;/);
  assert.match(locator.content,/font-size="15"/);
  assert.doesNotMatch(composeInset(drawing(),drawing(box),{box},[],{whole:'New York'}).content,/data-inset-name/);
  assert.doesNotMatch(composeInset(drawing(),drawing(box),{box,arrange:'locator'}).content,/data-inset-name/);
});

// SQUARE FOR OVERVIEW, CIRCLE FOR FOCUS (the practitioner, 2026-11-18).
test('the focus inset is a circle: a circle round the part, the part in a circular frame, joined along the outer tangents',()=>{
  const r=composeInset(drawing(),drawing(box),{box},hospitals,{focus:'Gyeonggi'});
  assert.match(r.content,/<circle data-inset-box /);
  assert.match(r.content,/<circle data-inset-circle /);
  assert.match(r.content,/<clipPath id="focus-[^"]+"><circle /);
  assert.equal((r.content.match(/data-inset-line/g)||[]).length,2);
  assert.match(r.content,/data-inset-name[\s\S]*?Gyeonggi/);
  assert.doesNotMatch(composeInset(drawing(),drawing(box),{box},hospitals).content,/data-inset-name/);
  // The overview stays a square: no circle in it.
  assert.doesNotMatch(composeInset(drawing(),drawing(box),{box,arrange:'locator'}).content,/<circle data-inset/);
});

test('the joining lines touch both circles and do not cross between them',()=>{
  const a={x:100,y:300,r:20},b={x:600,y:120,r:150};
  const lines=outerTangents(a,b);
  assert.equal(lines.length,2);
  for(const [x1,y1,x2,y2] of lines){
    assert.ok(Math.abs(Math.hypot(x1-a.x,y1-a.y)-a.r)<1e-6);
    assert.ok(Math.abs(Math.hypot(x2-b.x,y2-b.y)-b.r)<1e-6);
    // Tangent: each line is at right angles to the radius at both ends.
    const dx=x2-x1,dy=y2-y1;
    assert.ok(Math.abs(dx*(x1-a.x)+dy*(y1-a.y))<1e-6*Math.hypot(dx,dy)*a.r+1e-6);
  }
  assert.deepEqual(outerTangents({x:0,y:0,r:50},{x:5,y:0,r:10}),[]);
});

test('a focus circle is the size chosen, but never more than 40% of the map\'s shorter side, and says when held',()=>{
  assert.deepEqual(focusDiameter({},900),{diameter:283,limited:false});
  assert.deepEqual(focusDiameter({size:'half'},900),{diameter:340,limited:true});
  assert.deepEqual(focusDiameter({size:'half'},500),{diameter:200,limited:true});
  const r=composeInset(drawing(),drawing(box),{box,size:'half'},hospitals);
  const d=Number(/<circle data-inset-circle cx="[\d.]+" cy="[\d.]+" r="([\d.]+)"/.exec(r.content)[1])*2;
  assert.ok(d<=0.4*Math.min(850,r.height)+1,`diameter ${d}, height ${r.height}`);
});

// NEVER OVER WHAT THE MAP REPRESENTS (the practitioner, 2026-11-18).
const rectRing=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
test('an inset is placed where it covers no boundary and no mark',()=>{
  const features={rings:[rectRing(300,100,250,400)],points:[[100,80]]};
  const grid=occupancy(features,600);
  const {frame,band}=placeFrame(200,200,600,grid,true,undefined,[400,300]);
  assert.equal(band,0);
  const overlaps=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
  assert.ok(!overlaps(frame,{x:300,y:100,w:250,h:400}),JSON.stringify(frame));
  assert.ok(!(100>=frame.x&&100<=frame.x+frame.w&&80>=frame.y&&80<=frame.y+frame.h));
});

test('a corner asked for is kept only if it is free; where nothing is free, a band is added below',()=>{
  const free=occupancy({rings:[],points:[]},600);
  assert.deepEqual(placeFrame(200,150,600,free,false,'sw').corner,'sw');
  const full=occupancy({rings:[rectRing(-10,-10,870,620)],points:[[425,300]]},600);
  // A boundary filling the whole figure is the background: its inside does not count.
  assert.equal(placeFrame(200,150,600,full,false,'ne').band,0);
  const crowded=occupancy({rings:[rectRing(20,20,810,560)],points:[]},600);
  const r=placeFrame(200,150,600,crowded,false,'ne',[425,300]);
  assert.ok(r.band>0);assert.equal(r.moved,true);assert.ok(r.frame.y>=600);
});

/** THE INSET WAS ALWAYS OFF (the practitioner, 2026-12-10, of the sea-level map: *"Regardless of how I preview the map,
 *  the inset is always off"*). Three ways, each measured on the Manila facilities and the eight AR6 gauges. */
test('the view taken as the inset keeps its centre where it reaches past the map\'s edge',()=>{
  // Manila is the northern edge of what that map draws: a view centred on it reaches north of the map, and was cut
  // there, so the box's centre moved south of where the practitioner had zoomed.
  const whole=[117.2,5.0,126.5,14.68],view=[120.85,14.45,121.15,14.75];
  const got=inset.insetBoxOf(view,whole);
  assert.deepEqual(got,view);
  assert.equal(typeof inset.insetBoxOf([100,0,101,1],whole),'string','a view outside the map is not an inset');
  assert.equal(typeof inset.insetBoxOf([117,4.9,126.6,14.7],whole),'string','a view of nearly the whole map is not an inset');
});
test('the circle on the map covers the ground the focus circle shows',()=>{
  for(const b of [box,[126.9,37.5,127.0,37.7],[126.5,37.5,127.5,37.6]]){
    const part=drawing(inset.focusBox(b)),whole=drawing();
    const r=composeInset(whole,part,{box:b},hospitals);
    const ring=Number(/<circle data-inset-box [^>]*r="([\d.]+)"/.exec(r.content)[1]);
    // In degrees of latitude: the ring's radius on the whole, and the radius the circular frame shows of the part.
    const onMap=ring/whole.scale,shown=Math.min(850,part.height)/2/part.scale;
    assert.ok(Math.abs(onMap-shown)/shown<0.01,`ring ${onMap.toFixed(4)}° against the inset's ${shown.toFixed(4)}°, box ${b}`);
  }
});
test('the focus circle shows the whole of the view picked, corners included',()=>{
  for(const b of [box,[126.9,37.5,127.0,37.7],[126.5,37.5,127.5,37.6]]){
    const part=drawing(inset.focusBox(b)),radius=Math.min(850,part.height)/2;
    for(const corner of [[b[0],b[1]],[b[0],b[3]],[b[2],b[1]],[b[2],b[3]]]){
      const [x,y]=part.project(corner);
      assert.ok(Math.hypot(x-425,y-part.height/2)<=radius+0.5,`corner ${corner} is ${Math.hypot(x-425,y-part.height/2).toFixed(1)} from the centre, the circle ${radius}`);
    }
  }
});
test('an inset centred on the study area: its centroid at the middle, the whole area inside',()=>{
  // An L-shaped area: its centroid is not the middle of its extent, and an inset centred there would be off its mass.
  const L={type:'Polygon',coordinates:[[[0,0],[4,0],[4,1],[1,1],[1,4],[0,4],[0,0]]]};
  const [cx,cy]=inset.areaCentroid(L);
  assert.ok(Math.abs(cx-9.5/7)<1e-9&&Math.abs(cy-9.5/7)<1e-9,`centroid ${cx},${cy}`);
  const b=inset.boxAroundArea(L);
  assert.ok(Math.abs((b[0]+b[2])/2-cx)<1e-9&&Math.abs((b[1]+b[3])/2-cy)<1e-9,'centred on the centroid');
  assert.ok(b[0]<=0&&b[1]<=0&&b[2]>=4&&b[3]>=4,`holds the whole area: ${b}`);
  // Several parts: weighted by their areas.
  const two={type:'MultiPolygon',coordinates:[[[[0,0],[1,0],[1,1],[0,1],[0,0]]],[[[10,0],[13,0],[13,1],[10,1],[10,0]]]]};
  assert.ok(Math.abs(inset.areaCentroid(two)[0]-(0.5*1+11.5*3)/4)<1e-9);
});
// PR #42 review: parts wound opposite ways cancelled, and a hole wound as its outer ring added area.
test('the centroid holds whichever way a source wound its rings, and a hole is taken out',()=>{
  const ccw=[[0,0],[1,0],[1,1],[0,1],[0,0]],cw=[[10,0],[10,1],[13,1],[13,0],[10,0]];
  const [x,y]=inset.areaCentroid({type:'MultiPolygon',coordinates:[[ccw],[cw]]});
  assert.ok(Math.abs(x-(0.5*1+11.5*3)/4)<1e-9&&Math.abs(y-0.5)<1e-9,`centroid ${x},${y}`);
  // A 4 by 4 square with its left-hand half taken out as a hole wound the same way: what is left centres near x 3.
  const outer=[[0,0],[4,0],[4,4],[0,4],[0,0]],hole=[[0.0001,0.0001],[2,0.0001],[2,3.9999],[0.0001,3.9999],[0.0001,0.0001]];
  const [hx]=inset.areaCentroid({type:'Polygon',coordinates:[outer,hole]});
  assert.ok(Math.abs(hx-3)<1e-3,`with its hole out, centroid at ${hx}`);
  // Far from the origin, a small area keeps its precision.
  const far=[[179.5,-89.5],[179.5001,-89.5],[179.5001,-89.4999],[179.5,-89.4999],[179.5,-89.5]];
  const [fx,fy]=inset.areaCentroid({type:'Polygon',coordinates:[far]});
  assert.ok(Math.abs(fx-179.50005)<1e-9&&Math.abs(fy+89.49995)<1e-9,`${fx},${fy}`);
});

/** THE NAME AND THE SCALE BAR COVER NOTHING IN THE CIRCLE (the label review, 2026-12-14): on the sea-level example's
 *  Manila inset, the name "Manila coastal study area" and the 5 km bar were drawn inside the circle, over hospitals. */
test('the focus inset\'s name sits above its circle and its scale bar below, the bar\'s words at 14 or more',()=>{
  const r=composeInset(drawing(),drawing(box),{box},hospitals,{focus:'Gyeonggi'});
  const circle=/<circle data-inset-circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/.exec(r.content).slice(1).map(Number);
  const [,cy,radius]=circle;
  const nameBox=/<g data-inset-name><rect x="[-\d.]+" y="([-\d.]+)" width="[\d.]+" height="([\d.]+)"/.exec(r.content).slice(1).map(Number);
  assert.ok(nameBox[0]+nameBox[1]<=cy-radius,`the name ends at ${nameBox[0]+nameBox[1]}, the circle starts at ${cy-radius}`);
  const barBox=/<g data-inset-scale><rect x="[-\d.]+" y="([-\d.]+)"/.exec(r.content).slice(1).map(Number);
  assert.ok(barBox[0]>=cy+radius,`the bar starts at ${barBox[0]}, the circle ends at ${cy+radius}`);
  const size=Number(/<g data-inset-scale>[\s\S]*?font-size="([\d.]+)"/.exec(r.content)[1]);
  assert.ok(size>=14,`the bar's words at ${size}`);
});

/** A FOCUS CIRCLE WITH ITS NAME ABOVE AND ITS BAR BELOW IS PLACED AS THAT SHAPE (Gemini's review of PR #51, 2026-12-14):
 *  the block is taller than it is wide, and the check read it as one circle centred in the block, so the name's strip
 *  and the bar's strip went unchecked and either could land on a mark. */
test('a focus block is free only where its name, its circle and its bar all cover nothing',()=>{
  const w=200,top=26,tall=w+top+30,x=850-12-w,y=12;
  const onName=occupancy({rings:[],points:[[x+w/2,y+8]]},600);
  assert.equal(placeFrame(w,tall,600,onName,{top},'ne').moved,true,'a mark under the name moves the block');
  const onBar=occupancy({rings:[],points:[[x+w/2,y+top+w+20]]},600);
  assert.equal(placeFrame(w,tall,600,onBar,{top},'ne').moved,true,'a mark under the scale bar moves the block');
  const besideCircle=occupancy({rings:[],points:[[x+2,y+top+20]]},600);
  assert.equal(placeFrame(w,tall,600,besideCircle,{top},'ne').moved,false,'a mark outside the circle, beside it, does not');
});
test('a long focus name near the edge stays on the page',()=>{
  const long='A study area whose name is long enough to reach past the page';
  const out=composeInset(drawing(),drawing(box),{box,corner:'ne'},[],{focus:long});
  const m=/data-inset-name><rect x="([-\d.]+)" y="[-\d.]+" width="([\d.]+)"/.exec(out.content);
  assert.ok(m,'the name is drawn');
  assert.ok(Number(m[1])>=12&&Number(m[1])+Number(m[2])<=850-12,`the name's box ${m[1]}+${m[2]} is within the page`);
});
