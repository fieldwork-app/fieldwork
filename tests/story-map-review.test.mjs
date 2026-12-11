import test from 'node:test';
import assert from 'node:assert/strict';
import {readStory,legsInOrder,storyDateSaid,placeOf,groundOf} from '../build/story-map.js';
import {toStoryMapJS,toTimelineJS,fromStoryMapJS,fromTimelineJS} from '../build/story-interchange.js';

/** A STORY MAP, FROM PR #42'S REVIEW (2026-12-11): each finding a test that failed before its repair. */
const line=(props,coords)=>({type:'Feature',properties:props,geometry:{type:'LineString',coordinates:coords}});

test('a chapter with every leg unticked plays none, and is read back as none, not as all', () => {
  const story=readStory({marks:[{id:'m',workflow:'w',node:'n',legs:[]}]},['w']);
  assert.deepEqual(story.marks[0].legs,[]);
  const lines=[line({pair:'a'},[[0,0],[1,1]]),line({pair:'b'},[[2,2],[3,3]])];
  assert.deepEqual(legsInOrder(lines,{order:'pair',mode:''},[]),[]);
  // Absent is still every leg.
  assert.equal(legsInOrder(lines,{order:'pair',mode:''}).length,2);
});

test('a range across a new year says both years', () => {
  assert.equal(storyDateSaid('2025-12-28','2026-01-03'),'28 December 2025 – 3 January 2026');
  assert.equal(storyDateSaid('2026-05-17','2026-06-02'),'17 May – 2 June 2026');
});

test('the middle of a chapter with a quarter of a million points is found without overflowing the stack', () => {
  const focus=Array.from({length:250000},(_,i)=>[30+(i%1000)/1000,1+Math.floor(i/1000)/1000]);
  const place=placeOf(focus);
  assert.deepEqual(place.center,[30.4995,1.1245]);
  assert.ok(Number.isInteger(place.zoom));
  assert.equal(placeOf([]),undefined);
});

test('a chapter with no lines or points of its own is fitted to its map\'s ground: the study area, else its areas', () => {
  const box={type:'Polygon',coordinates:[[[30,1],[31,1],[31,2],[30,2],[30,1]]]};
  assert.equal(groundOf({boundary:box}).length,5);
  const polygons={kind:'polygons',features:[{id:'a',geometry:{type:'MultiPolygon',coordinates:[[[[10,10],[11,10],[11,11],[10,10]]]]}}],sites:[]};
  assert.equal(groundOf({polygons}).length,4);
  assert.deepEqual(groundOf({}),[]);
});

test('StoryMapJS read back: a blank or missing place is no place, not 0, 0; a place off the earth is refused', () => {
  const slides=[{type:'overview',text:{headline:'T'}},
    {text:{headline:'Blank'},location:{lon:'',lat:null,zoom:false}},
    {text:{headline:'Off'},location:{lon:500,lat:12,zoom:5}},
    {text:{headline:'As words'},location:{lon:'31.5',lat:'0.8',zoom:'7'}}];
  const doc=fromStoryMapJS({storymap:{slides}});
  assert.equal(doc.chapters[0].center,undefined);
  assert.equal(doc.chapters[0].zoom,undefined);
  assert.equal(doc.chapters[1].center,undefined);
  assert.deepEqual([doc.chapters[2].center,doc.chapters[2].zoom],[[31.5,0.8],7]);
});

test('StoryMapJS read back: a date that is no day, or an end with no start or before it, is dropped', () => {
  const slides=[{type:'overview',text:{headline:'T'}},
    {text:{headline:'Bad'},fieldwork:{part:'chapter',date:'2026-99-99'}},
    {text:{headline:'Feb 30'},fieldwork:{part:'chapter',date:'2026-02-30'}},
    {text:{headline:'End only'},fieldwork:{part:'chapter',dateEnd:'2026-05-02'}},
    {text:{headline:'Backwards'},fieldwork:{part:'chapter',date:'2026-05-02',dateEnd:'2026-05-01'}},
    {text:{headline:'Good'},fieldwork:{part:'chapter',date:'2026-05-01',dateEnd:'2026-05-02'}}];
  const c=fromStoryMapJS({storymap:{slides}}).chapters;
  assert.deepEqual(c.map(x=>[x.date,x.dateEnd]),[[undefined,undefined],[undefined,undefined],[undefined,undefined],
    ['2026-05-02',undefined],['2026-05-01','2026-05-02']]);
});

test('TimelineJS read back: a year alone is the first of January; a blank year is no date, not year 0', () => {
  const events=[{start_date:{year:2026,month:'',day:''},text:{headline:'Year'}},
    {start_date:{year:'',month:5,day:1},text:{headline:'Blank year'}},
    {start_date:{year:2026,month:2,day:30},text:{headline:'No such day'}},
    {start_date:{year:'2025',month:'12'},text:{headline:'Words'}}];
  const c=fromTimelineJS({events}).chapters;
  const by=Object.fromEntries(c.map(x=>[x.heading,x.date]));
  assert.equal(by.Year,'2026-01-01');
  assert.equal(by['Blank year'],undefined);
  assert.equal(by['No such day'],undefined);
  assert.equal(by.Words,'2025-12-01');
});

test('what each format cannot hold: a chapter\'s chart or table, and a map drawn with no place to centre it', () => {
  const doc={title:'T',chapters:[{heading:'A chart',text:'',legs:[],layers:false,figure:true},
    {heading:'Layers, no place',text:'',legs:[],layers:true}]};
  const sm=toStoryMapJS(doc).lost,tl=toTimelineJS(doc).lost;
  assert.ok(sm.some(l=>/chart or table/i.test(l)&&/A chart/.test(l)),'StoryMapJS names the chart left out');
  assert.ok(tl.some(l=>/chart or table/i.test(l)),'TimelineJS names the chart left out');
  assert.ok(tl.some(l=>/no map/i.test(l)),'TimelineJS says the map is not carried, though no chapter has a place');
});
