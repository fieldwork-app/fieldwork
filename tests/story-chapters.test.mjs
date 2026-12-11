import test from 'node:test';
import assert from 'node:assert/strict';
import {readStory,legsInOrder} from '../build/story-map.js';
import {projectOutline,hasOutline} from '../build/outline.js';
import {toStoryMapJS,toTimelineJS,fromStoryMapJS,fromTimelineJS} from '../build/story-interchange.js';

/** A STORY MAP'S PARTS AND CHAPTERS (experiment 253): its outline, a leg played from its other end, and the story
 *  written as StoryMapJS's and TimelineJS's JSON and read back. */
const line=(props,coords)=>({type:'Feature',properties:props,geometry:{type:'LineString',coordinates:coords}});

test('a story map declares its parts in order, and a written introduction fills one', () => {
  assert.equal(hasOutline('story-map'),true);
  const empty=projectOutline(['story-map'],[],{},0);
  assert.deepEqual(empty.slots.map(s=>s.role),
    ['title','storySubtitle','storyIntroduction','conclusion','storyAbout','storyCredits','references']);
  assert.deepEqual(empty.slots.map(s=>s.byTarget['story-map'].heading),
    ['Title','Subtitle','Introduction','Conclusion','About the data and methods','Sources and credits','Works cited']);
  const some=projectOutline(['story-map'],[],{'role:storyIntroduction':'Where and when.'},0);
  assert.equal(some.coverage.find(c=>c.target==='story-map').filled,1);
});

test('a leg named reversed plays from its last point to its first; the others as drawn', () => {
  const lines=[line({pair:'a',by:'road',name:'One'},[[0,0],[1,1]]),line({pair:'b',by:'bus',name:'Two'},[[2,2],[3,3],[4,4]])];
  const legs=legsInOrder(lines,{order:'pair',mode:'by',reversed:['b']});
  assert.deepEqual(legs[0].path,[[0,0],[1,1]]);
  assert.deepEqual(legs[1].path,[[4,4],[3,3],[2,2]]);
});

test('which legs are reversed is kept with the journey; anything else there is dropped', () => {
  const story=readStory({marks:[{id:'m',workflow:'w',node:'n'}],
    journey:{order:'pair',mode:'by',icons:{},reversed:['b','b',3,'']}},['w']);
  assert.deepEqual(story.journey.reversed,['b']);
  assert.equal(readStory({marks:[{id:'m',workflow:'w',node:'n'}],journey:{order:'pair',mode:'by',icons:{}}},['w']).journey.reversed,undefined);
});

const doc={title:'How far did the two people travel?',subtitle:'Leg by leg',byline:'A. Writer',
  introduction:'<p>Ituri and western Uganda, May 2026.</p>',conclusion:'<p>Both travelled 400 to 500 km.</p>',
  about:'<p>Distances along OpenStreetMap roads.</p>',credits:'<p>Kyobe Bosa et al. 2026.</p>',
  chapters:[
    {heading:'Overview',text:'<p>The two reports.</p>',date:'2026-05-15',dateEnd:'2026-05-16',center:[30.5,1.2],zoom:6,legs:[],layers:true},
    {heading:'Case one, by road',text:'<p>Nebbi to Arua.</p>',center:[31.0,2.6],zoom:9,
      legs:[{name:'Nebbi to Arua Airfield',mode:'road',icon:'car'}],layers:true},
    {heading:'A chapter with no map',text:'<p>A table.</p>',legs:[],layers:false},
    {heading:'Both journeys',text:'<p>What they show.</p>',date:'2026-05-17',dateEnd:'2026-05-18',center:[31.5,0.8],zoom:7,legs:[],layers:true}]};

test('a story as StoryMapJS: an overview, a slide per chapter at its view, and what the format cannot hold', () => {
  const {json,lost}=toStoryMapJS(doc);
  const slides=json.storymap.slides;
  assert.equal(slides[0].type,'overview');
  assert.equal(slides[0].text.headline,doc.title);
  assert.match(slides[0].text.text,/Ituri and western Uganda/);
  const chapters=slides.filter(s=>s.fieldwork?.part==='chapter');
  assert.deepEqual(chapters.map(s=>s.text.headline),doc.chapters.map(c=>c.heading));
  assert.deepEqual([chapters[1].location.lat,chapters[1].location.lon,chapters[1].location.zoom],[2.6,31.0,9]);
  // A chapter with no map stands where the one before it stood.
  assert.deepEqual([chapters[2].location.lat,chapters[2].location.lon],[2.6,31.0]);
  assert.match(chapters[0].text.text,/15–16 May 2026/);
  assert.equal(json.storymap.calculate_zoom,false);
  for(const said of [/layers/i,/no map/i,/road/i,/date/i])assert.ok(lost.some(l=>said.test(l)),`lost names ${said}`);
});

test('a story as TimelineJS: a title, an event per dated chapter, and the undated named as left out', () => {
  const {json,lost}=toTimelineJS(doc);
  assert.equal(json.title.text.headline,doc.title);
  assert.deepEqual(json.events.map(e=>e.text.headline),['Overview','Both journeys']);
  assert.deepEqual(json.events[0].start_date,{year:2026,month:5,day:15});
  assert.deepEqual(json.events[0].end_date,{year:2026,month:5,day:16});
  assert.ok(lost.some(l=>/Case one, by road/.test(l)&&/A chapter with no map/.test(l)),'the undated chapters are named');
  assert.ok(lost.some(l=>/map/i.test(l)));
});

test('either file read back gives the same chapters, their notes and their dates', () => {
  const back=fromStoryMapJS(toStoryMapJS(doc).json);
  assert.equal(back.title,doc.title);
  assert.equal(back.introduction,doc.introduction);
  assert.equal(back.conclusion,doc.conclusion);
  assert.deepEqual(back.chapters.map(c=>[c.heading,c.text,c.date,c.dateEnd]),doc.chapters.map(c=>[c.heading,c.text,c.date,c.dateEnd]));
  const line2=fromTimelineJS(toTimelineJS(doc).json);
  assert.equal(line2.title,doc.title);
  assert.deepEqual(line2.chapters.map(c=>[c.heading,c.text,c.date,c.dateEnd]),
    doc.chapters.filter(c=>c.date).map(c=>[c.heading,c.text,c.date,c.dateEnd]));
});

test('a StoryMapJS file made elsewhere is read slide by slide, with nothing of its own invented', () => {
  const read=fromStoryMapJS({storymap:{slides:[{type:'overview',text:{headline:'Elsewhere',text:'<p>Intro</p>'}},
    {location:{lat:1,lon:2,zoom:5},text:{headline:'First',text:'<p>One</p>'}}]}});
  assert.equal(read.title,'Elsewhere');
  assert.deepEqual(read.chapters,[{heading:'First',text:'<p>One</p>',center:[2,1],zoom:5,legs:[],layers:false}]);
  assert.throws(()=>fromStoryMapJS({slides:[]}),/StoryMapJS/);
  assert.throws(()=>fromTimelineJS({title:{}}),/TimelineJS/);
});
