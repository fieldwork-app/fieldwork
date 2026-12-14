/** CONTOUR LINES (experiment 250): marching squares over cell centres, linear crossings, saddles by the mean, a line
 *  stopped at a cell with no value; the levels, the major lines, the shapes; satellite files laid into one raster; and
 *  the figure's lines and labels. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {traceLevel,contourLevels,contourLines,douglasPeucker,chaikin,valueRange} from '../build/contour-lines.js';
import {readSatelliteRaster} from '../build/satellite-raster.js';
import * as mapLines from '../build/map-lines.js';
const {lineLayersSvg,lineKeyLabel,labelPlace}=mapLines,inViewRuns=(...a)=>mapLines.inViewRuns(...a);
import {requiredInputs} from '../build/core.js';

/** A grid of `w` by `h` cells of 1°, its corner at (0, h), values from f(column, row). */
const grid=(w,h,f)=>({width:w,height:h,origin:[0,h],resolution:[1,-1],values:Float64Array.from({length:w*h},(_,i)=>f(i%w,Math.floor(i/w)))});
const centre=(c,r,h)=>[c+0.5,h-r-0.5];

test('a hill gives one closed line around its top',()=>{
  const g=grid(5,5,(c,r)=>4-Math.max(Math.abs(c-2),Math.abs(r-2))*2);
  const lines=traceLevel(g,3);
  assert.equal(lines.length,1);
  const line=lines[0];
  assert.equal(line[0],line[line.length-1],'closed: it ends where it began');
  // Between the top (4) and its neighbours (2), the crossing of 3 is half way.
  for(const [x,y] of line)assert.ok(Math.abs(Math.max(Math.abs(x-2.5),Math.abs(y-2.5))-0.5)<1e-9,`${x},${y} is half way to the neighbours`);
});

test('a ramp is crossed where the level falls between two centres, by linear interpolation',()=>{
  const g=grid(4,3,c=>c*10);   // 0, 10, 20, 30 across
  const [line]=traceLevel(g,15);
  assert.ok(line.every(([x])=>Math.abs(x-centre(1.5,0,3)[0])<1e-9),'every crossing at x = 2, half way between 10 and 20');
  assert.equal(line.length,3,'one position on each row of the three');
  assert.equal(traceLevel(g,40).length,0,'a level above the raster: no line');
});

test('a value exactly at the level counts as above it',()=>{
  const g=grid(3,2,c=>c*10);   // 0, 10, 20
  const [line]=traceLevel(g,10);
  assert.ok(line.every(([x])=>Math.abs(x-1.5)<1e-9),'the line runs through the centres that hold 10');
});

test('a cell with no value stops the line; nothing is filled in',()=>{
  const g=grid(4,5,(c,r)=>c===2&&r===2?NaN:c*10);
  const lines=traceLevel(g,15);
  assert.equal(lines.length,2,'the line is broken at the hole, not drawn across it');
  assert.ok(lines.every(l=>l.every(([,y])=>Math.abs(y-2.5)>0.4)),'no crossing beside the cell with no value');
});

test('a saddle is settled by the mean of its four cells',()=>{
  // Two high corners on one diagonal, two low on the other.
  const high=grid(2,2,(c,r)=>(c===r?10:0)+(c!==r?1:0));   // 10,1 / 1,10: mean 5.5
  const joined=traceLevel(high,5);
  assert.equal(joined.length,2,'two pieces either way');
  const lowMean=grid(2,2,(c,r)=>c===r?6:0);   // 6,0 / 0,6: mean 3, below 5
  const cut=traceLevel(lowMean,5);
  assert.equal(cut.length,2);
  // The mean decides: the same corners with the centre above give lines around the low corners, so the high
  // diagonal is one region; below, lines around the high corners.
  const around=(lines,corner)=>lines.some(l=>l.every(([x,y])=>Math.hypot(x-corner[0],y-corner[1])<=0.5+1e-9));
  assert.ok(around(joined,[1.5,1.5])&&around(joined,[0.5,0.5]),'centre above: the two low corners are cut off');
  assert.ok(around(cut,[0.5,1.5])&&around(cut,[1.5,0.5]),'centre below: the two high corners are cut off');
});

test('the levels run from the base every interval, over the range held',()=>{
  assert.deepEqual(contourLevels(12,260,100,0),[100,200]);
  assert.deepEqual(contourLevels(12,260,100,50),[50,150,250]);
  assert.deepEqual(contourLevels(0,0.35,0.1,0),[0,0.1,0.2,0.3],'decimals kept to the interval');
  assert.deepEqual(contourLevels(0,10,0,0),[],'no interval, no levels');
  assert.deepEqual(valueRange(Float32Array.of(NaN,3,-2,NaN)),{min:-2,max:3});
});

test('every fifth level from the base is a major line, and each line carries its height',()=>{
  const g=grid(30,3,c=>c*10);
  const {layer,counts}=contourLines(g,{interval:20,base:0,majorEvery:5,shape:'traced',unit:'m'});
  assert.equal(counts.levels,15);
  const majors=layer.features.filter(f=>f.properties.major==='yes').map(f=>f.properties.height);
  assert.deepEqual(majors,[100,200]);
  assert.equal(layer.features[0].properties.name,'20 m');
  assert.equal(layer.source,'contours');
  assert.deepEqual(layer.contours,{interval:20,base:0,unit:'m',majorEvery:5,levels:15});
  assert.ok(counts.lengthKm>0);
});

test('typed levels are drawn alone, and none is called major',()=>{
  const g=grid(30,3,c=>c*10);
  const {layer}=contourLines(g,{interval:20,levels:[250,55],majorEvery:5});
  assert.deepEqual(layer.features.map(f=>f.properties.height),[55,250]);
  assert.ok(layer.features.every(f=>f.properties.major==='no'));
  assert.equal(layer.contours.interval,null);
});

test('Douglas-Peucker keeps every position farther than the tolerance, and ends; Chaikin keeps a closed line closed',()=>{
  const zig=Array.from({length:21},(_,i)=>[i,i%2?0.3:0]);
  assert.equal(douglasPeucker(zig,0.5).length,2,'within the tolerance: only the ends');
  assert.equal(douglasPeucker(zig,0.1).length,21,'past it: every position');
  const ring=[[0,0],[1,0],[1,1],[0,1],[0,0]];
  const simple=douglasPeucker(ring,0.01);
  assert.deepEqual(simple[0],simple[simple.length-1],'a closed line stays closed');
  assert.equal(simple.length,5);
  const round=chaikin(ring,2);
  assert.deepEqual(round[0],round[round.length-1]);
  assert.equal(round.length,17,'each round doubles the sides');
  const open=chaikin([[0,0],[1,0],[1,1]],1);
  assert.deepEqual(open[0],[0,0]);assert.deepEqual(open[open.length-1],[1,1]);
});

test('Raster input needs the files only when it reads satellite files',()=>{
  const ports=n=>requiredInputs(n).map(([p])=>p).sort();
  assert.deepEqual(ports({id:'r',type:'raster_input',params:{label:'R'}}),['area']);
  assert.deepEqual(ports({id:'r',type:'raster_input',params:{label:'R',source:'satellite-files'}}),['area','files']);
});

/** Two files of 4 by 4 cells of 1°, side by side, as a catalog search returns them. */
const file=(x0,y0,value,res=[1,-1])=>({getOrigin:()=>[x0,y0],getResolution:()=>res,getWidth:()=>4,getHeight:()=>4,
  readRasters:async({window:[c0,r0,c1,r1]})=>[Float32Array.from({length:(c1-c0)*(r1-r0)},(_,i)=>value(c0+i%(c1-c0),r0+Math.floor(i/(c1-c0))))]});
const item=(id,href)=>({id,datetime:null,bbox:null,platform:null,files:[{key:'data',href}]});
const READER={format:'cog-geographic',projection:'geographic',layers:{surface:{label:'Surface height',variable:'data',column:'h',unit:'m'}},
  scale:1,fill:null,unit:'m',quality:{default:'all-cells',note:''},token:''};
const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});

test('satellite files are laid side by side into one raster over the area, at their own cells',async()=>{
  const files={a:file(0,4,(c,r)=>100+c+10*r),b:file(4,4,(c,r)=>200+c+10*r)};
  const opened=[];
  const read=await readSatelliteRaster([item('A','a'),item('B','b')],READER,'surface',box(2.5,1.5,5.5,3.5),
    async url=>{opened.push(url);return files[url.split('?')[0]];},'tok');
  assert.deepEqual(opened,['a?tok','b?tok']);
  assert.deepEqual([read.width,read.height],[4,3],'columns 2-5, rows 0-2: the window covering the box');
  assert.deepEqual(read.origin,[2,4]);
  assert.deepEqual([...read.values.slice(0,4)],[102,103,200,201],'file A then file B along the first row');
  assert.equal(read.counts.filesReaching,2);
  assert.equal(read.counts.noData,0);
});

test('files with different cell sizes stop the run, naming both; a projected product is not read into a raster',async()=>{
  const files={a:file(0,4,()=>1),b:file(4,4,()=>2,[1.5,-1])};
  await assert.rejects(readSatelliteRaster([item('A','a'),item('B','b')],READER,'surface',box(0,0,8,4),async u=>files[u],null),/resampling, which is not built/);
  await assert.rejects(readSatelliteRaster([item('A','a')],{...READER,projection:'modis-sinusoidal'},'surface',box(0,0,1,1),async u=>files[u],null),/Sample a raster reads them/);
});

test('a part of the area no file reaches has no value, said in the count',async()=>{
  const files={a:file(0,4,()=>5)};
  const read=await readSatelliteRaster([item('A','a')],READER,'surface',box(2,0,6,4),async u=>files[u],null);
  assert.equal(read.width,4);
  assert.equal(read.counts.noData,8,'two columns of four rows past the file');
});

test('on a figure, contours are thin, the major lines thicker and labelled with their height at 14 px or more',()=>{
  const g=grid(40,40,(c,r)=>Math.hypot(c-20,r-20)*-10+300);
  const {layer}=contourLines(g,{interval:20,base:0,majorEvery:5,shape:'traced',unit:'m'});
  const svg=lineLayersSvg([{...layer,sourceNodeId:'c',label:'Contour lines'}],([x,y])=>[x*20,(40-y)*20]);
  assert.match(svg,/data-contour="minor"[^>]*stroke-width="0.8"/);
  assert.match(svg,/data-contour="major"[^>]*stroke-width="1.8"/);
  const labels=[...svg.matchAll(/<text data-contour-label[^>]*font-size="([\d.]+)"[^>]*>(\d+)<\/text>/g)];
  assert.ok(labels.length>=2,'the major lines are labelled');
  assert.ok(labels.every(([,size])=>Number(size)>=14));
  assert.ok(labels.every(([,,h])=>Number(h)%100===0),'only the major lines, every 100 m');
  assert.equal(lineKeyLabel({...layer,label:'Contour lines'}),'Contour lines every 20 m, thicker every 100 m');
});

test('a label sits at the middle of its line, upright',()=>{
  assert.deepEqual(labelPlace([[0,0],[10,0],[20,0]],5),{x:10,y:0,angle:0});
  assert.equal(labelPlace([[20,0],[0,0]],5).angle,0,'drawn right to left, still upright');
  assert.equal(labelPlace([[0,0],[3,0]],5),null,'too short to carry it');
});

test('a line of a million positions, first met in its middle, is joined whole (Rio de Janeiro\'s coast overflowed the stack)',()=>{
  // Three rows: the line runs between rows 1 and 2, except at the middle column, where it rises between rows 0 and 1,
  // so the first piece met is in the middle and the line is extended both ways from it.
  const W=1_000_000,M=W/2;
  const g={width:W,height:3,origin:[0,3],resolution:[1,-1],values:Float64Array.from({length:3*W},(_,i)=>{
    const c=i%W,r=Math.floor(i/W);return r===2?10:r===1&&c===M?10:0;})};
  const lines=traceLevel(g,5);
  assert.equal(lines.length,1);
  assert.ok(lines[0].length>W,'one line across the whole raster');
});

test('smoothed is corners cut once, then simplified: the order measured to keep fewer positions (experiment 250)',async()=>{
  const {shapeLine}=await import('../build/contour-lines.js');
  const stairs=Array.from({length:41},(_,i)=>[i*0.001*(i%2?1:1)+Math.floor(i/2)*0.0005,Math.ceil(i/2)*0.0008]);
  const smoothed=shapeLine(stairs,'smoothed',45,0),expected=douglasPeucker(chaikin(stairs,1),45,...[111_320,110_574]);
  assert.deepEqual(smoothed,expected);
  assert.ok(smoothed.length<stairs.length);
});

// PR #40'S REVIEW (Gemini, 2026-12-09): each test below failed before its fix.
test('where files overlap, a later file\'s fill does not erase an earlier file\'s value',async()=>{
  // B starts one column inside A, and that column of B is fill.
  const files={a:file(0,4,(c,r)=>100+c+10*r),b:file(3,4,c=>c===0?-9999:200+c)};
  const read=await readSatelliteRaster([item('A','a'),item('B','b')],{...READER,fill:-9999},'surface',box(0,0,7,4),async u=>files[u.split('?')[0]],null);
  assert.equal(read.values[3],103,'column 3 keeps A\'s value');
  assert.equal(read.counts.noData,0);
});

test('a small closed line simplified or smoothed stays a ring of four positions or more, not a hairpin',()=>{
  const d=90/111320,g={width:3,height:3,origin:[0,3*d],resolution:[d,-d],values:Float64Array.from({length:9},(_,i)=>i===4?100:0)};
  for(const shape of ['simplified','smoothed']){
    const {layer}=contourLines(g,{interval:0,levels:[60],shape,toleranceM:45});
    assert.equal(layer.features.length,1);
    const c=layer.features[0].geometry.coordinates;
    assert.ok(c.length>=4,`${shape}: ${c.length} positions`);
    assert.deepEqual(c[0],c[c.length-1]);
    assert.equal(new Set(c.slice(0,-1).map(p=>p.join())).size,c.length-1,`${shape}: no position repeated within the ring`);
  }
});

test('whether a layer has a major line is asked once per drawing, not once per line',()=>{
  const g=grid(40,40,(c,r)=>Math.hypot(c-20,r-20));
  const {layer}=contourLines(g,{interval:0,levels:[2,4,6,8,10,12,14,16],shape:'traced'});
  let asked=0;const some=layer.features.some.bind(layer.features);
  layer.features.some=(...a)=>{asked++;return some(...a);};
  lineLayersSvg([{...layer,label:'Contour lines',sourceNodeId:'c'}],([x,y])=>[x*10,y*10],1);
  assert.ok(asked<=2,`asked ${asked} times over ${layer.features.length} lines`);
});

test('a line leaving the view and coming back is two runs, so no label sits on the gap between them',()=>{
  const inside=([x])=>x<3||x>6;
  assert.deepEqual(inViewRuns([[0,0],[1,0],[2,0],[4,0],[5,0],[7,0],[8,0]],inside),[[[0,0],[1,0],[2,0]],[[7,0],[8,0]]]);
});

test('a label\'s text is escaped in the figure',()=>{
  const layer={kind:'lines',source:'contours',label:'C',sourceNodeId:'c',contours:{interval:null,base:0,unit:'m',majorEvery:0,levels:1},
    features:[{type:'Feature',id:'1',properties:{name:'a & <b>',major:'no'},geometry:{type:'LineString',coordinates:Array.from({length:50},(_,i)=>[i,0])}}]};
  const svg=lineLayersSvg([layer],([x,y])=>[x*20,y*20+100],1);
  assert.ok(!svg.includes('a & <b>'),'unescaped');
  assert.ok(svg.includes('a &amp; &lt;b&gt;'));
});

// SEVERAL RASTERS AND LEVELS FROM A TABLE (2026-12-09: eight cities' ground grids; the sea level's contour "from the workflow").
import {nodeInputs} from '../build/core.js';
import {levelsFromColumn,levelColumnsOf} from '../build/contour-levels.js';
import {contourSentence} from '../build/contour-receipt.js';

test('Contour lines takes one raster port per raster, and a table of levels that is not required',()=>{
  const node={id:'c',type:'contour_lines',x:0,y:0,params:{label:'C',interval:10,base:0,majorEvery:5,shape:'traced',toleranceM:0,rasterCount:3}};
  assert.deepEqual(nodeInputs(node),[['raster','raster'],['raster_2','raster'],['raster_3','raster'],['levels','table']]);
  assert.deepEqual(requiredInputs(node).map(([p])=>p),['raster']);
  const sampler={id:'s',type:'sample_raster',x:0,y:0,params:{label:'S',attribute:'a',valueUnit:'',rasterCount:2}};
  assert.deepEqual(nodeInputs(sampler).map(([p])=>p).filter(p=>p.startsWith('raster')),['raster','raster_2']);
});

test('two rasters with different ranges are traced at the same levels, from the range they hold together',()=>{
  const low=grid(4,3,c=>c*10),high=grid(4,3,c=>100+c*10);   // 0 to 30, and 100 to 130
  const range={min:0,max:130};
  const a=contourLines(low,{interval:25,base:0,range,idPrefix:'r1-'}),b=contourLines(high,{interval:25,base:0,range,idPrefix:'r2-'});
  assert.equal(a.counts.levels,b.counts.levels,'one set of levels');
  assert.deepEqual(a.layer.features.map(f=>f.properties.height),[25]);
  assert.deepEqual(b.layer.features.map(f=>f.properties.height),[125]);
  assert.ok([...a.layer.features,...b.layer.features].every(f=>/^r[12]-/.test(f.id)),'ids do not collide across rasters');
  // Its own range, as before, when none is given: 0 to 30 holds the levels 0 and 25.
  assert.equal(contourLines(low,{interval:25,base:0}).counts.levels,2);
  assert.equal(a.counts.levels,6,'0 to 130 every 25: 0, 25, 50, 75, 100, 125');
});

const table=rows=>({kind:'data-table',keys:['site'],valueField:'level_m',rows:rows.map(([site,level_m])=>({key:{site},value:level_m})),
  rowCount:rows.length,missingValueCount:0});

test('levels from a column: each distinct number once, in order; a cell that is not a number is no level',()=>{
  const t=table([['a',2.06],['b',2.06],['c',1.5],['d','']]);
  assert.deepEqual(levelsFromColumn(t,'level_m'),[1.5,2.06]);
  assert.throws(()=>levelsFromColumn(t,'height'),/no column “height”/);
  assert.deepEqual(levelColumnsOf(t),['level_m'],'a text column is not offered');
});

test('the sentence says where the levels came from and that several rasters were traced at the same levels',()=>{
  const p={label:'C',interval:100,base:0,majorEvery:5,shape:'traced',toleranceM:0,levelColumn:'level_m'};
  const c={levels:1,lines:3,closed:1,vertices:9,tracedVertices:9,lengthKm:2,min:-1,max:30};
  const said=contourSentence(p,c,'m',[1/3600,1/3600],{fromColumn:{column:'level_m',table:'“Heights”',levels:[2.06]},rasters:8});
  assert.match(said,/^Contour lines at the level in "level_m" of “Heights”, 2\.06 m: 3 lines/);
  assert.match(said,/The rasters, 8 traced at the same levels, run from -1 to 30 m\./);
  assert.doesNotMatch(said,/major line/,'no major lines when the levels come from a table');
});

/** PR #41's REVIEW, findings 1 and 2. */
import {levelColumnFor} from '../build/contour-levels.js';
import {wideDataTable,declaredWide} from '../build/data-table.js';
import {runContourLines} from '../build/run-raster.js';
const wideLevels=()=>declaredWide(wideDataTable({headers:['city','level_2100'],rows:[['Manila','2.06'],['Cebu','1.9']]},
  {keys:['city'],valueFields:['level_2100'],measureKey:'measure',valueField:'value'}),{keys:['city'],measureKey:'measure'});
test('with no column chosen, the column of levels is the table’s own value column, or its only column of numbers',()=>{
  // A wide table's value field is the melted name "value", which is no column of the table as it reads.
  assert.equal(levelColumnFor(wideLevels()),'level_2100');
  assert.equal(levelColumnFor(table([['a',2.06]])),'level_m','a long table: its value column');
  assert.equal(levelColumnFor(wideLevels(),'other'),'other','a column chosen is kept');
  const two=declaredWide(wideDataTable({headers:['city','low','high'],rows:[['Manila','1','3']]},
    {keys:['city'],valueFields:['low','high'],measureKey:'measure',valueField:'value'}),{keys:['city'],measureKey:'measure'});
  assert.equal(levelColumnFor(two),undefined,'two columns of numbers: one must be chosen');
});
const contourNode=(params={})=>({id:'c',type:'contour_lines',x:0,y:0,params:{label:'C',interval:10,base:0,majorEvery:5,shape:'traced',toleranceM:0,...params}});
const rasterOf=(w,h,f)=>{const g=grid(w,h,f);return {metadata:{width:w,height:h,origin:g.origin,resolution:g.resolution,crs:'EPSG:4326'},values:g.values};};
const contourCtx=(node,levels)=>({node,receipts:[],runId:'r',inputs:{raster:rasterOf(4,3,c=>c*10),...(levels?{levels}:{})},
  workflow:{nodes:[node,{id:'t',type:'table_input',params:{label:'Heights'}}],edges:[{id:'e1',from:'g',to:'c',port:'raster'},...(levels?[{id:'e2',from:'t',to:'c',port:'levels'}]:[])]}});
test('a wide table on levels with no column chosen draws at its only column of numbers',async()=>{
  const out=await runContourLines(contourCtx(contourNode(),declaredWide(wideDataTable({headers:['city','level_2100'],rows:[['Manila','15']]},
    {keys:['city'],valueFields:['level_2100'],measureKey:'measure',valueField:'value'}),{keys:['city'],measureKey:'measure'})));
  assert.deepEqual([...new Set(out.features.map(f=>f.properties.height))],[15]);
});
test('a column holding no number stops the step before anything is traced',{timeout:5000},async()=>{
  const empty=table([['a','']]);
  const started=Date.now();
  // An interval this fine would trace three million levels before the check, as it stood.
  await assert.rejects(runContourLines(contourCtx(contourNode({interval:0.00001}),empty)),/holds no number/);
  assert.ok(Date.now()-started<1000,`stopped in ${Date.now()-started} ms`);
});

/** PR #41's REVIEW, finding 4: several rasters of different cells, or different units, were described by the first's. */
test('several rasters: the sentence gives each raster’s cell size, and says where their units differ',async()=>{
  const p={label:'C',interval:10,base:0,majorEvery:0,shape:'traced',toleranceM:0};
  const c={levels:1,lines:2,closed:0,vertices:4,tracedVertices:4,lengthKm:1,min:0,max:30};
  const said=contourSentence(p,c,'m',[[3/3600,3/3600],[1/3600,1/3600]],{rasters:2});
  assert.match(said,/cells 3″ by 3″ or 1″ by 1″ apart, by raster/);
  assert.match(contourSentence(p,c,'m',[[1/3600,1/3600],[1/3600,1/3600]],{rasters:2}),/cells 1″ by 1″ apart/,'one size said once');
  const mixed=contourSentence(p,c,'m',[[1/3600,1/3600]],{rasters:2,units:['m','ft']});
  assert.match(mixed,/The rasters state different units, m and ft: each is traced at the same numbers in its own unit\./);
  // Through the run: two rasters of different cells.
  const node=contourNode({interval:10});
  const fine=rasterOf(4,3,c=>c*10),coarse={...rasterOf(4,3,c=>c*10),metadata:{...rasterOf(4,3,c=>c*10).metadata,resolution:[2,-2]}};
  const ctx={node,receipts:[],runId:'r',inputs:{raster:fine,raster_2:coarse},
    workflow:{nodes:[node],edges:[{id:'e1',from:'g1',to:'c',port:'raster'},{id:'e2',from:'g2',to:'c',port:'raster_2'}]}};
  node.params.rasterCount=2;
  await runContourLines(ctx);
  assert.match(ctx.receipts[0].method,/by raster/);
});

/** LEVELS FINER THAN TEN DECIMALS ARE KEPT APART (2026-12-14, found with Gemini's review of PR #51): each level was rounded
 *  to at most ten decimals, so an interval of 1e-11 gave the same level ten times over. */
test('an interval finer than ten decimals gives distinct levels, each a step apart',()=>{
  const levels=contourLevels(0,1e-9,1e-11);
  assert.equal(levels.length,101);
  assert.equal(new Set(levels).size,101,'no level repeated');
  assert.ok(Math.abs(levels[1]-1e-11)<1e-24,String(levels[1]));
  // Ordinary intervals still read as typed: 0.1 steps give 0.3, not 0.30000000000000004.
  assert.deepEqual(contourLevels(0,0.35,0.1),[0,0.1,0.2,0.3]);
});
test('levels past where a step count stops growing end the list instead of looping',()=>{
  // From 2^53 on, k + 1 is k, so the level never passes the top and the loop never ended.
  const levels=contourLevels(2**53,2**53+10,1,0);
  assert.ok(levels.length>=1&&levels.length<=11,String(levels.length));
});

/** ASKED BEFORE TRACING PAST THREE SECONDS (the practitioner, 2026-12-14: "Ask when above 1 sec", then "up the 1s to 3s"). The first level traced is
 *  timed and the rest asked about, so nothing is traced twice and a step of one level is never asked about (the gate of
 *  2026-12-14 failed where a probe level was timed on a one-level step). The levels are counted, and made one at a time:
 *  an interval of 1e-11 over 1,000 m stopped with "Invalid array length" before anything was said. */
test('the first level is timed and the rest asked about, without the levels being made first',async()=>{
  const {levelCount,eachLevel,longTraceQuestion,belowCount,NotTraced,ASK_AFTER_MS}=await import('../build/contour-lines.js');
  assert.equal(ASK_AFTER_MS,3000);
  assert.equal(levelCount(12,260,100,0),2);
  assert.equal(levelCount(0,1000,1e-11,0),1e14+1);
  const firstThree=[];for(const level of eachLevel(0,1000,1e-11,0)){firstThree.push(level);if(firstThree.length===3)break;}
  assert.deepEqual(firstThree,[0,1e-11,2e-11],'a hundred trillion levels, begun at once');
  assert.equal(longTraceQuestion(20,99,90000),null,'2.0 seconds left: no question');
  assert.equal(longTraceQuestion(1000,3,90000),null,'3.0 seconds left, not past it: no question');
  assert.equal(longTraceQuestion(5000,0,90000),null,'nothing left: no question, however long the first took');
  assert.equal(longTraceQuestion(40,99,90000),'99 more levels over 90,000 cells: about 4.0 seconds to trace on this device, timed on the first. A larger interval takes less.');
  assert.match(longTraceQuestion(1,1e14,90000),/^100,000,000,000,000 more levels over 90,000 cells: about [\d,]+ hours/);
  assert.equal(belowCount({first:10,last:30,count:3},undefined,0),3,'once a level without bands');
  assert.equal(belowCount({first:10,last:30,count:3},10,0),Math.round(3*(2+4)/2),'a band a step below each level');
  const n=300,values=new Float32Array(n*n);
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)values[r*n+c]=1000-Math.hypot(r-n/2,c-n/2)*1000/(n/2);
  const cone={width:n,height:n,origin:[0,0],resolution:[0.001,0.001],values},range={min:Math.min(...values),max:1000};
  const calls=[];
  const {counts}=contourLines(cone,{interval:100,range,afterFirst:(ms,left)=>calls.push({ms,left})});
  assert.equal(calls.length,1,'asked once, after the first level');
  assert.equal(calls[0].left,counts.levels-1);assert.ok(calls[0].ms>=0);
  assert.equal(counts.levels,contourLevels(range.min,range.max,100,0).length,'counted as the list would be');
  const one=[];contourLines(cone,{interval:100,levels:[500],afterFirst:(ms,left)=>one.push(left)});
  assert.deepEqual(one,[0],'one level: nothing left to ask about');
  let traced=0;
  assert.throws(()=>contourLines(cone,{interval:1e-11,range,afterFirst:(ms,left)=>{traced++;
    const q=longTraceQuestion(ms,left,n*n);if(q)throw new NotTraced(q);}}),
    e=>e instanceof NotTraced&&/^Not traced, as asked\. [\d,]{19} more levels/.test(e.message));
  assert.equal(traced,1,'stopped after the first level');
});
