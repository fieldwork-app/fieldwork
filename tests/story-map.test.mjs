import test from 'node:test';
import assert from 'node:assert/strict';
import {readStory,insertInBuildOrder,moveMark,legsInOrder,lineColumns,columnValues,pointAlong,iconForWord,iconSvg,storyDateSaid,STORY_ICONS,
  groundAcross,placeOf} from '../build/story-map.js';

/** A STORY MAP'S ARITHMETIC (experiment 251): what a project keeps of it, the order its legs are played in, and where
 *  an icon is part of the way along a leg. */
const line=(props,coords)=>({type:'Feature',properties:props,geometry:{type:'LineString',coordinates:coords}});

test('a story is read as the gallery is: what cannot be read is dropped, never coerced', () => {
  const story=readStory({marks:[
    {id:'a',workflow:'w1',node:'map',note:'n1',legs:['c1-1','c1-1',''],date:'2026-05-15',dateEnd:'2026-05-14',view:{lat:1,lng:30,zoom:7}},
    {id:'a',workflow:'w1',node:'again'},
    {id:'b',workflow:'not-in-project',node:'map'},
    {id:'c',workflow:'w1',node:''},
    {id:'d',workflow:'w1',node:'road1',date:'15 May',view:{lat:'1',lng:30,zoom:7}}],
    journey:{order:'point_pair',mode:'point_by',icons:{air:'plane',road:'rocket'}}},['w1']);
  assert.deepEqual(story,{marks:[
    {id:'a',workflow:'w1',node:'map',note:'n1',legs:['c1-1'],date:'2026-05-15',view:{lat:1,lng:30,zoom:7}},
    {id:'d',workflow:'w1',node:'road1'}],
    journey:{order:'point_pair',mode:'point_by',icons:{air:'plane'}}});
  assert.equal(readStory(undefined,['w1']),undefined);
  assert.equal(readStory({marks:[]},['w1']),undefined);
});

test('a new mark goes after the marks built before it, and a moved section keeps its place', () => {
  const rank={'w1/a':0,'w1/b':1,'w1/c':2};
  const r=m=>rank[`${m.workflow}/${m.node}`];
  const m=(id,node)=>({id,workflow:'w1',node});
  let marks=insertInBuildOrder([],m('1','c'),r);
  marks=insertInBuildOrder(marks,m('2','a'),r);
  marks=insertInBuildOrder(marks,m('3','b'),r);
  assert.deepEqual(marks.map(x=>x.id),['2','3','1']);
  // MARKED AGAIN: a second section of the same step goes after the first.
  marks=insertInBuildOrder(marks,m('4','a'),r);
  assert.deepEqual(marks.map(x=>x.id),['2','4','3','1']);
  assert.deepEqual(moveMark(marks,'1',-1).map(x=>x.id),['2','4','1','3']);
  assert.deepEqual(moveMark(marks,'2',-1).map(x=>x.id),['2','4','3','1']);
  assert.deepEqual(moveMark(marks,'1',1).map(x=>x.id),['2','4','3','1']);
});

test('legs are played in the order column’s order, numbers as numbers, and a line with no order is not a leg', () => {
  const features=[
    line({name:'Ntoroko to Nakasero',point_pair:'c2-2',point_by:'bus'},[[30.5,1.0],[32.5,0.3]]),
    line({name:'Nebbi to Arua',point_pair:'c1-1',point_by:'road'},[[31.1,2.5],[30.9,3.0]]),
    line({name:'Arua to Entebbe',point_pair:'c1-10',point_by:'air'},[[30.9,3.0],[32.4,0.04]]),
    line({name:'Arua to Entebbe',point_pair:'c1-2',point_by:'air'},[[30.9,3.0],[32.4,0.04]]),
    line({name:'unordered',point_by:'road'},[[0,0],[1,1]]),
    line({name:'one point',point_pair:'c3-1'},[[0,0]])];
  const legs=legsInOrder(features,{order:'point_pair',mode:'point_by'});
  assert.deepEqual(legs.map(l=>l.order),['c1-1','c1-2','c1-10','c2-2']);
  assert.deepEqual(legs.map(l=>l.mode),['road','air','air','bus']);
  assert.deepEqual(legsInOrder(features,{order:'point_pair',mode:'point_by'},['c2-2','c1-1']).map(l=>l.order),['c1-1','c2-2']);
  // A MULTILINESTRING is one leg, its parts end to end.
  const multi={properties:{o:'1',m:'boat'},geometry:{type:'MultiLineString',coordinates:[[[0,0],[1,0]],[[1,0],[1,1]]]}};
  assert.deepEqual(legsInOrder([multi],{order:'o',mode:'m'})[0].path,[[0,0],[1,0],[1,0],[1,1]]);
  assert.deepEqual(lineColumns(features),['name','point_pair','point_by']);
  assert.deepEqual(columnValues(features,'point_by'),['air','bus','road']);
});

test('a point part of the way along a path, and the path behind it', () => {
  const path=[[0,0],[3,0],[3,4]];
  assert.deepEqual(pointAlong(path,0),{at:[0,0],behind:[[0,0]]});
  assert.deepEqual(pointAlong(path,1).at,[3,4]);
  assert.deepEqual(pointAlong(path,1).behind,path);
  // Seven long, so halfway is 3.5 along: past the corner by a half.
  assert.deepEqual(pointAlong(path,.5),{at:[3,.5],behind:[[0,0],[3,0],[3,.5]]});
  assert.deepEqual(pointAlong(path,2).at,[3,4]);
  assert.deepEqual(pointAlong(path,-1).at,[0,0]);
  assert.deepEqual(pointAlong([[1,1],[1,1]],.5).at,[1,1]);
  assert.throws(()=>pointAlong([],.5));
});

test('an icon is guessed from the value’s own word, and each is drawn in the page', () => {
  assert.equal(iconForWord('chartered flight'),'plane');
  assert.equal(iconForWord('air'),'plane');
  assert.equal(iconForWord('boat'),'boat');
  assert.equal(iconForWord('bus'),'bus');
  assert.equal(iconForWord('road'),'car');
  assert.equal(iconForWord('on foot'),'foot');
  assert.equal(iconForWord('c1-1'),'none');
  for(const icon of STORY_ICONS){const svg=iconSvg(icon);assert.match(svg,/^<svg [^>]*width="28"/);assert.doesNotMatch(svg,/href|url\(/);}
});

test('a section’s date is said as a reader says it', () => {
  assert.equal(storyDateSaid('2026-05-15'),'15 May 2026');
  assert.equal(storyDateSaid('2026-05-17','2026-05-18'),'17–18 May 2026');
  assert.equal(storyDateSaid('2026-05-30','2026-06-02'),'30 May – 2 June 2026');
  assert.equal(storyDateSaid(),'');
});

test('an imported project’s story follows its workflows to the keys they are given here', async () => {
  const {storyUnder}=await import('../build/project-document.js');
  const document={project:{story:{marks:[{id:'a',workflow:'p/w2',node:'map',note:'n'},{id:'b',workflow:'p/w1',node:'road1',legs:['c1-1']},
    {id:'c',workflow:'elsewhere',node:'x'}],journey:{order:'point_pair',mode:'point_leg',icons:{}}}},
    workflows:[{key:'p/w1'},{key:'p/w2'}]};
  assert.deepEqual(storyUnder(document,['q/1','q/2']),{marks:[{id:'a',workflow:'q/2',node:'map',note:'n'},
    {id:'b',workflow:'q/1',node:'road1',legs:['c1-1']}],journey:{order:'point_pair',mode:'point_leg',icons:{}}});
  assert.equal(storyUnder({project:{},workflows:[{key:'p/w1'}]},['q/1']),undefined);
});

/** EXPLORE TRAVELS WITH THE PROJECT (2026-12-12): its notes and the view each keeps. Found when the DRC example's
 *  Explore notes were imported and Explore showed none. A workflow kept for the playback Explore offered until the same
 *  day is not read: Explore is a part of the story, not a way out of it. */
test('an imported project’s Explore keeps its notes and their views', async () => {
  const {storyUnder}=await import('../build/project-document.js');
  const view={lat:2.5,lng:31.2,zoom:9};
  const document={project:{story:{marks:[{id:'a',workflow:'p/w1',node:'map'}],explore:{notes:['e1','e2'],workflow:'p/w2',views:{e2:view,gone:view}}}},
    workflows:[{key:'p/w1'},{key:'p/w2'}]};
  assert.deepEqual(storyUnder(document,['q/1','q/2']),{marks:[{id:'a',workflow:'q/1',node:'map'}],explore:{notes:['e1','e2'],views:{e2:view}}});
  const onlyExplore={project:{story:{marks:[],explore:{notes:['e1']}}},workflows:[{key:'p/w1'}]};
  assert.deepEqual(storyUnder(onlyExplore,['q/1']),{marks:[],explore:{notes:['e1']}});
});

test('the introduction is shown over the ground its chapters draw, not over the points their views are centred on', () => {
  // THE WEST AFRICA EBOLA STORY MAP (the practitioner, 2026-12-16, with a photograph): its introduction opened
  // 3 km above one district of Sierra Leone, with no sight of the three countries the story is about. Its three
  // map chapters each keep a view, centred within 0.3 degrees of each other, and the introduction was fitted to
  // those three centres alone -- a box narrower than a single district -- while each chapter's own ground spans
  // Guinea, Liberia and Sierra Leone. A kept view says where a chapter looks from, never how much it holds.
  const guinea=[[-15,7.2],[-7.6,12.7]],liberia=[[-11.5,4.3],[-7.4,8.6]],sierraLeone=[[-13.3,6.9],[-10.3,10]];
  const sections=[
    {view:{lat:8.5,lng:-10.6,zoom:6},focus:[...guinea,...sierraLeone]},
    {view:{lat:8.5,lng:-10.6,zoom:6},focus:[...liberia,...sierraLeone]},
    {view:{lat:8.35,lng:-10.65,zoom:7},focus:[...guinea,...liberia]},
    {focus:[]},
  ];
  const ground=groundAcross(sections),place=placeOf(ground);
  const west=Math.min(...ground.map(p=>p[0])),east=Math.max(...ground.map(p=>p[0]));
  const south=Math.min(...ground.map(p=>p[1])),north=Math.max(...ground.map(p=>p[1]));
  assert.ok(east-west>7,`the introduction spans ${(east-west).toFixed(2)}° of longitude, too little for three countries`);
  assert.ok(north-south>7,`the introduction spans ${(north-south).toFixed(2)}° of latitude, too little for three countries`);
  assert.ok(place.zoom<=6,`the introduction opens at zoom ${place.zoom}, deeper than the chapters' own zoom 6`);
  // A CHAPTER WITH NO GROUND still places the story by the view it keeps, which is all it has to say.
  assert.deepEqual(groundAcross([{view:{lat:8.5,lng:-10.6,zoom:6},focus:[]}]),[[-10.6,8.5]]);
});
